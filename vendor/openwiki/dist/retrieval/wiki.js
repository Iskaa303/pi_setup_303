import { marked } from "marked";
import { ClaimsStore } from "../claims/brains/code/store.js";
import { normalizeWikiPagePath } from "../claims/brains/code/paths.js";
import { parseFrontmatterFields } from "../okf/frontmatter.js";
import { resolveReadableWiki, resolveWikiSearchScope, } from "../linking/wiki-workspaces.js";
/**
 * Shared request and response bounds for repository wiki retrieval.
 *
 * The MCP schemas and transport-independent implementation both consume these
 * values so their validation contracts cannot drift.
 */
export const WIKI_RETRIEVAL_LIMITS = Object.freeze({
    /**
     * Maximum number of characters in a search query.
     */
    queryCharacters: 2_000,
    /**
     * Maximum number of source-path hints accepted by one search.
     */
    sourcePathHints: 20,
    /**
     * Maximum number of characters in one source-path hint.
     */
    sourcePathCharacters: 500,
    /**
     * Maximum number of ranked results returned by one search.
     */
    searchResults: 20,
    /**
     * Default number of ranked results returned by one search.
     */
    defaultSearchResults: 5,
    /**
     * Maximum number of characters in one wiki page path.
     */
    pageCharacters: 1_000,
    /**
     * Maximum number of section anchors accepted by one read.
     */
    sectionAnchors: 20,
    /**
     * Maximum number of characters in one section anchor.
     */
    sectionAnchorCharacters: 500,
    /**
     * Maximum number of characters in a compact search excerpt.
     */
    excerptCharacters: 600,
    /**
     * Maximum number of distinct terms retained from one query.
     */
    queryTerms: 64,
    /**
     * Maximum number of characters in one linked wiki identity.
     */
    wikiIdCharacters: 64,
    /**
     * Maximum number of characters in a workspace ID or display name.
     */
    workspaceReferenceCharacters: 80,
});
/**
 * Low-signal English terms omitted when a query has more specific words.
 */
const STOP_WORDS = new Set("a an and are as at be by can do does for from how i in is it of on or our that the their this to was we what when where which why with your".split(" "));
/**
 * Stable correction guidance for pages outside the public retrieval surface.
 */
const INVALID_WIKI_PAGE_MESSAGE = "Page must be a non-structural Markdown path below openwiki/.";
/**
 * Readable anchor for the heading whose GitHub slug is empty, such as `## 🚀`.
 */
const SYMBOL_ONLY_HEADING_ANCHOR = "section";
/**
 * Expected, caller-correctable retrieval failure.
 */
export class WikiRetrievalError extends Error {
    /**
     * Creates a bounded retrieval error safe to return through the host adapter.
     *
     * @param message - Stable correction guidance for the caller.
     */
    constructor(message) {
        super(message);
        this.name = "WikiRetrievalError";
    }
}
/**
 * Searches authored wiki sections with a checkout-local, in-memory FTS index.
 * Search returns compact orientation; exact prose is retrieved separately.
 *
 * @param root - Canonical absolute Git repository root.
 * @param request - Validated query, source hints, and result limit.
 * @returns Ranked compact section references.
 * @throws {WikiRetrievalError} When request values are invalid.
 */
export async function searchWiki(root, request) {
    const query = request.query.trim();
    const limit = request.limit ?? WIKI_RETRIEVAL_LIMITS.defaultSearchResults;
    if (!query || query.length > WIKI_RETRIEVAL_LIMITS.queryCharacters) {
        throw new WikiRetrievalError(`Use a non-empty search query of at most ${WIKI_RETRIEVAL_LIMITS.queryCharacters} characters.`);
    }
    if (!Number.isInteger(limit) ||
        limit < 1 ||
        limit > WIKI_RETRIEVAL_LIMITS.searchResults) {
        throw new WikiRetrievalError(`Search limit must be an integer from 1 to ${WIKI_RETRIEVAL_LIMITS.searchResults}.`);
    }
    const paths = (request.paths ?? []).map(normalizeRepositoryPathHint);
    if (paths.length > WIKI_RETRIEVAL_LIMITS.sourcePathHints) {
        throw new WikiRetrievalError(`Search accepts at most ${WIKI_RETRIEVAL_LIMITS.sourcePathHints} source path hints.`);
    }
    if (request.workspace !== undefined &&
        (!request.workspace.trim() ||
            request.workspace.length >
                WIKI_RETRIEVAL_LIMITS.workspaceReferenceCharacters)) {
        throw new WikiRetrievalError("Use a valid workspace ID or name returned by openwiki_list_workspaces.");
    }
    const scope = await resolveWikiSearchScope(root, request.workspace?.trim());
    if (scope.status === "workspace_required")
        return scope;
    const terms = queryTerms(query);
    if (!terms.length) {
        return scope.workspace
            ? {
                results: [],
                workspace: scope.workspace,
                wikis: scope.wikis.map(wikiIdentity),
            }
            : { results: [] };
    }
    const units = [];
    for (const wiki of scope.wikis) {
        const store = new ClaimsStore(wiki.root);
        for (const page of await store.discoverPages()) {
            if (!isRetrievableWikiPage(page))
                continue;
            const markdown = await store.readMarkdown(page);
            units.push(...searchUnits(markdown, page, terms, wiki.id));
        }
    }
    if (!units.length) {
        return scope.workspace
            ? {
                results: [],
                workspace: scope.workspace,
                wikis: scope.wikis.map(wikiIdentity),
            }
            : { results: [] };
    }
    const response = await rankSearchUnits(units, terms, paths, limit, scope.workspace !== undefined);
    return scope.workspace
        ? {
            ...response,
            workspace: scope.workspace,
            wikis: scope.wikis.map(wikiIdentity),
        }
        : response;
}
/**
 * Ranks searchable wiki sections with a checkout-local FTS5 index.
 *
 * The index lives only for this call, so it cannot outlive the Markdown that
 * produced it. Query terms are normalized words and remain bound SQL data.
 *
 * @param units - Searchable page sections.
 * @param terms - Normalized query terms.
 * @param paths - Normalized repository source hints.
 * @param limit - Maximum number of results to return.
 * @param includeWiki - Whether public results need linked wiki identities.
 * @returns Ranked compact section results.
 */
async function rankSearchUnits(units, terms, paths, limit, includeWiki) {
    const { DatabaseSync } = await import("node:sqlite");
    const database = new DatabaseSync(":memory:");
    try {
        database.exec("CREATE VIRTUAL TABLE units USING fts5(title, description, heading, prose, identifiers, tokenize='porter unicode61')");
        const insert = database.prepare("INSERT INTO units(rowid, title, description, heading, prose, identifiers) VALUES (?, ?, ?, ?, ?, ?)");
        units.forEach((unit, index) => insert.run(index + 1, unit.introductionOnly ? "" : normalizeSearchText(unit.title), unit.introductionOnly ? "" : normalizeSearchText(unit.description), normalizeSearchText(unit.heading), normalizeSearchText(unit.prose), unit.introductionOnly ? "" : normalizeSearchText(unit.identifiers)));
        // Only normalized word terms reach MATCH, and each is quoted as data.
        const match = terms.map((term) => `"${term}"`).join(" OR ");
        const ranked = database
            .prepare("SELECT rowid, bm25(units, 8, 4, 6, 1, 3) AS score FROM units WHERE units MATCH ? ORDER BY score, rowid")
            .all(match);
        const matchingRows = database.prepare("SELECT rowid FROM units WHERE units MATCH ?");
        const coverage = new Map();
        for (const term of terms) {
            for (const row of matchingRows.all(`"${term}"`)) {
                const rowid = Number(row.rowid);
                coverage.set(rowid, (coverage.get(rowid) ?? 0) + 1);
            }
        }
        const pathScores = units.map((unit) => pathMatchCount(unit, paths));
        ranked.sort((left, right) => {
            const leftId = Number(left.rowid);
            const rightId = Number(right.rowid);
            return (pathScores[rightId - 1] - pathScores[leftId - 1] ||
                (coverage.get(rightId) ?? 0) - (coverage.get(leftId) ?? 0) ||
                left.score - right.score ||
                leftId - rightId);
        });
        return {
            results: ranked
                .slice(0, limit)
                .map(({ rowid }) => renderSearchResult(units[Number(rowid) - 1], includeWiki)),
        };
    }
    finally {
        database.close();
    }
}
/**
 * Renders one ranked unit as a compact progressive-disclosure result.
 *
 * @param unit - Ranked searchable section.
 * @param includeWiki - Whether to expose the supplying linked wiki.
 * @returns Public search result containing a read-compatible reference.
 */
function renderSearchResult(unit, includeWiki) {
    const heading = unit.heading ? `Section: ${unit.heading}` : "";
    const result = {
        kind: "section",
        ref: [unit.ref],
        content: [unit.title, heading, unit.description, unit.excerpt]
            .filter(Boolean)
            .join("\n"),
    };
    if (includeWiki)
        result.wiki = unit.wiki;
    return result;
}
/**
 * Reads complete heading sections selected from an `openwiki_search` result.
 *
 * @param root - Canonical absolute Git repository root.
 * @param request - Wiki page and exact heading anchors to read.
 * @returns Complete selected sections in request order.
 * @throws {WikiRetrievalError} When the page or section selection is invalid.
 */
export async function readWikiSections(root, request) {
    if (!request.sections.length) {
        throw new WikiRetrievalError("Provide at least one section anchor.");
    }
    if (request.sections.length > WIKI_RETRIEVAL_LIMITS.sectionAnchors) {
        throw new WikiRetrievalError(`Read accepts at most ${WIKI_RETRIEVAL_LIMITS.sectionAnchors} section anchors.`);
    }
    if (request.wiki !== undefined &&
        (!request.wiki.trim() ||
            request.wiki.length > WIKI_RETRIEVAL_LIMITS.wikiIdCharacters)) {
        throw new WikiRetrievalError("Use a valid linked wiki ID returned by search.");
    }
    const selectedWiki = await resolveReadableWiki(root, request.wiki?.trim());
    const normalizedPage = normalizeRetrievableWikiPage(request.page);
    const requested = request.sections.map(normalizeSectionAnchor);
    const store = new ClaimsStore(selectedWiki.root);
    const markdown = await store.readMarkdown(normalizedPage);
    const body = markdownBody(markdown);
    const tokens = marked.lexer(body);
    const available = new Map(headingSections(tokens).map((section) => [section.anchor, section.raw]));
    const missing = requested.filter((section) => !available.has(section));
    if (missing.length) {
        throw new WikiRetrievalError(`Unknown section${missing.length === 1 ? "" : "s"}: ${missing.join(", ")}`);
    }
    const response = {
        page: normalizedPage.slice(1),
        sections: requested.map((section) => ({
            section,
            content: available.get(section),
        })),
    };
    if (request.includeProvenance) {
        response.provenance = await readPageProvenance(store, normalizedPage, markdown);
    }
    if (request.wiki !== undefined)
        response.wiki = selectedWiki.id;
    return response;
}
/**
 * Reads recorded page provenance without resolving or re-verifying evidence.
 *
 * The returned source strings and Claim evidence versions describe what the
 * page and its persisted sidecar recorded. They do not assert that the
 * referenced repository bytes still exist or match, nor that a Claim was
 * semantically verified.
 *
 * @param store - Claims store for the selected repository wiki.
 * @param page - Canonical virtual page path below `/openwiki`.
 * @param markdown - Complete page Markdown already read through the store.
 * @returns Existing frontmatter sources and persisted Claim evidence.
 */
async function readPageProvenance(store, page, markdown) {
    const fields = parseFrontmatterFields(markdown) ?? {};
    const persisted = await store.loadPage(page);
    return {
        sources: provenanceSources(fields),
        claims: (persisted?.claims ?? []).map(({ id, evidence }) => ({
            id,
            evidence: evidence.map(({ resource, version }) => ({
                resource,
                version,
            })),
        })),
    };
}
/**
 * Removes a validated repository root from one public search identity.
 *
 * @param wiki - Resolved repository wiki.
 * @returns Client-facing stable ID and name.
 */
function wikiIdentity(wiki) {
    return { id: wiki.id, name: wiki.name };
}
/**
 * Converts one authored wiki page into independently searchable sections.
 *
 * @param markdown - Complete wiki page Markdown.
 * @param page - Canonical virtual page path.
 * @param terms - Normalized query terms used for excerpt selection.
 * @param wiki - Identity of the repository wiki supplying the page.
 * @returns Searchable introduction and H2 sections, or a page-level H1 fallback.
 */
function searchUnits(markdown, page, terms, wiki) {
    const fields = parseFrontmatterFields(markdown) ?? {};
    if (fields.status === "deprecated")
        return [];
    const body = markdownBody(markdown);
    if (!body)
        return [];
    const relativePage = page.slice(1);
    const title = stringField(fields.title) ?? relativePage;
    const description = stringField(fields.description) ?? "";
    const tags = stringArray(fields.tags);
    const sourcePaths = sourceResources(fields).map(repositoryPathFromResource);
    const tokens = marked.lexer(body);
    const headings = headingSections(tokens);
    const sections = headings.filter(({ depth, heading }) => depth === 2 &&
        !/^(related (pages|reading|links)|see also|navigation)$/iu.test(heading.trim()));
    const firstH1 = headings.find(({ depth }) => depth === 1);
    const pageTokens = firstH1 ? marked.lexer(firstH1.raw) : [];
    const introductionTokens = pageTokens.slice(0, firstLevelTwoIndex(pageTokens));
    const introduction = introductionTokens
        .filter((token) => token.type !== "heading")
        .map((token) => token.raw)
        .join("");
    const context = {
        relativePage,
        title,
        description,
        identifiers: [relativePage, ...tags, ...sourcePaths].join(" "),
        sourcePaths,
        terms,
    };
    if (sections.length) {
        const units = sections.map((section) => createSearchUnit(section, context, wiki));
        if (firstH1 && introduction.trim()) {
            units.unshift({
                ...createSearchUnit({ ...firstH1, raw: introduction }, context, wiki),
                introductionOnly: true,
            });
        }
        return units;
    }
    if (firstH1) {
        return [createSearchUnit({ ...firstH1, raw: body }, context, wiki)];
    }
    return [];
}
/**
 * Creates one searchable unit from a parsed heading and page-level context.
 *
 * @param section - Parsed heading section.
 * @param context - Metadata shared by the page.
 * @param wiki - Identity of the repository wiki supplying the section.
 * @returns Searchable section representation.
 */
function createSearchUnit(section, context, wiki) {
    return {
        ref: `${context.relativePage}#${section.anchor}`,
        title: context.title,
        description: context.description,
        heading: section.depth === 1 ? "" : section.heading,
        prose: section.raw,
        introductionOnly: false,
        identifiers: context.identifiers,
        sourcePaths: context.sourcePaths,
        excerpt: relevantExcerpt(section.raw, context.terms),
        wiki,
    };
}
/**
 * Parses every heading using duplicate anchors compatible with GitHub slugs.
 *
 * @param tokens - Tokenized Markdown page body.
 * @returns Parsed headings with descendant-bounded raw Markdown.
 */
function headingSections(tokens) {
    const headings = [];
    // GitHub's slugger advances a numeric suffix only until the *candidate* anchor is
    // free, so a heading whose own slug was already taken by an earlier generated
    // suffix keeps probing instead of reusing that anchor. Multiplicity matters because
    // both readWikiSections and searchWiki key sections by anchor: a repeated anchor
    // silently drops one section from the lookup map and hands the surviving search
    // reference the wrong section's body.
    const suffixes = new Map();
    const taken = new Set();
    for (const [index, token] of tokens.entries()) {
        if (token.type !== "heading")
            continue;
        const heading = token;
        const base = headingSlug(heading);
        let anchor = base;
        let suffix = suffixes.get(base) ?? 0;
        while (taken.has(anchor)) {
            suffix += 1;
            anchor = `${base}-${suffix}`;
        }
        suffixes.set(base, suffix);
        taken.add(anchor);
        headings.push({
            anchor,
            depth: heading.depth,
            heading: heading.text,
            index,
        });
    }
    // A symbol-only heading slugs to "", which read rejects; alias it without displacing any GitHub anchor.
    const unaddressable = headings.find(({ anchor }) => !anchor);
    if (unaddressable) {
        let fallback = SYMBOL_ONLY_HEADING_ANCHOR;
        for (let suffix = 1; taken.has(fallback); suffix += 1) {
            fallback = `${SYMBOL_ONLY_HEADING_ANCHOR}-${suffix}`;
        }
        unaddressable.anchor = fallback;
    }
    return headings.map((heading) => {
        let end = heading.index + 1;
        while (end < tokens.length) {
            const next = tokens[end];
            if (next?.type === "heading" &&
                next.depth <= heading.depth) {
                break;
            }
            end += 1;
        }
        return {
            anchor: heading.anchor,
            depth: heading.depth,
            heading: heading.heading,
            raw: tokens
                .slice(heading.index, end)
                .map((token) => token.raw)
                .join("")
                .trim(),
        };
    });
}
/**
 * Finds the first H2 token that begins independently searchable content.
 *
 * @param tokens - Tokenized Markdown page body.
 * @returns H2 token index, or the token count when no H2 exists.
 */
function firstLevelTwoIndex(tokens) {
    const index = tokens.findIndex((token) => token.type === "heading" && token.depth === 2);
    return index === -1 ? tokens.length : index;
}
/**
 * Selects and compacts the section block matching the most query terms.
 *
 * @param raw - Complete raw section Markdown.
 * @param terms - Normalized query terms.
 * @returns Bounded plain-text excerpt.
 */
function relevantExcerpt(raw, terms) {
    const blocks = marked
        .lexer(raw)
        .filter((token) => token.type !== "heading" && token.raw.trim());
    const best = blocks
        .map((block, index) => ({
        block,
        index,
        score: terms.reduce((score, term) => score +
            (normalizeSearchText(block.raw).toLowerCase().includes(term) ? 1 : 0), 0),
    }))
        .sort((left, right) => right.score - left.score || left.index - right.index)[0]?.block.raw;
    if (!best)
        return "";
    const compact = best
        .replace(/!\[([^\]]*)\]\([^)]*\)/gu, "$1")
        .replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
        .replace(/[`*_>#|]/gu, " ")
        .replace(/\s+/gu, " ")
        .trim();
    if (compact.length <= WIKI_RETRIEVAL_LIMITS.excerptCharacters)
        return compact;
    const shortened = compact.slice(0, WIKI_RETRIEVAL_LIMITS.excerptCharacters + 1);
    const boundary = shortened.lastIndexOf(" ");
    return `${shortened.slice(0, boundary > 0 ? boundary : WIKI_RETRIEVAL_LIMITS.excerptCharacters)}…`;
}
/**
 * Extracts distinct bounded search terms while dropping low-signal words.
 *
 * Stop words remain usable when a query contains no more specific terms.
 *
 * @param query - Validated natural-language search query.
 * @returns Normalized terms safe to quote as FTS data.
 */
function queryTerms(query) {
    const all = [
        ...new Set(normalizeSearchText(query)
            .toLowerCase()
            .match(/[\p{L}\p{N}_]+/gu) ?? []),
    ].slice(0, WIKI_RETRIEVAL_LIMITS.queryTerms);
    const meaningful = all.filter((term) => !STOP_WORDS.has(term));
    return meaningful.length ? meaningful : all;
}
/**
 * Retains exact text while adding searchable camel-case and path components.
 *
 * @param text - Raw title, prose, or identifier text.
 * @returns Text containing both original and split token forms.
 */
function normalizeSearchText(text) {
    return `${text} ${text
        .replace(/([\p{Ll}\d])([\p{Lu}])/gu, "$1 $2")
        .replace(/([\p{Lu}])([\p{Lu}][\p{Ll}])/gu, "$1 $2")
        .replace(/[_./:#-]+/gu, " ")}`;
}
/**
 * Validates and normalizes one repository-relative source-path hint.
 *
 * @param value - Caller-supplied source path.
 * @returns Lowercase slash-normalized path.
 * @throws {WikiRetrievalError} When the path is unsafe or malformed.
 */
function normalizeRepositoryPathHint(value) {
    const normalized = value.trim().replaceAll("\\", "/").replace(/^\.\//u, "");
    if (!normalized ||
        normalized.length > WIKI_RETRIEVAL_LIMITS.sourcePathCharacters ||
        normalized.startsWith("/") ||
        normalized.includes(":") ||
        normalized
            .split("/")
            .some((part) => !part || part === "." || part === "..") ||
        [...normalized].some((character) => character < " " || "*?[]".includes(character))) {
        throw new WikiRetrievalError("Source hints must be repository-relative paths without traversal or globs.");
    }
    return normalized.toLowerCase();
}
/**
 * Converts one repository source URI into a normalized path for ranking.
 *
 * @param value - Frontmatter source beginning with `repo://`.
 * @returns Lowercase repository-relative source path.
 */
function repositoryPathFromResource(value) {
    return value
        .replace(/^repo:\/\//u, "")
        .split("#", 1)[0]
        .replaceAll("\\", "/")
        .replace(/^\.\//u, "")
        .toLowerCase();
}
/**
 * Normalizes a caller-supplied page to the public retrieval subset.
 *
 * @param page - Repository-relative wiki page selected from search.
 * @returns Canonical virtual page path beginning with `/openwiki/`.
 * @throws {WikiRetrievalError} When the path is structural, hidden, or unsafe.
 */
function normalizeRetrievableWikiPage(page) {
    let normalized;
    try {
        normalized = normalizeWikiPagePath(page);
    }
    catch {
        throw new WikiRetrievalError(INVALID_WIKI_PAGE_MESSAGE);
    }
    if (page.trim().length > WIKI_RETRIEVAL_LIMITS.pageCharacters ||
        !isRetrievableWikiPage(normalized)) {
        throw new WikiRetrievalError(INVALID_WIKI_PAGE_MESSAGE);
    }
    return normalized;
}
/**
 * Determines whether a canonical wiki path avoids hidden path segments.
 *
 * @param page - Canonical virtual wiki page path.
 * @returns Whether the page is part of the public retrieval surface.
 */
function isRetrievableWikiPage(page) {
    return !page.split("/").some((segment) => segment.startsWith("."));
}
/**
 * Counts source hints associated with one searchable wiki section.
 *
 * @param unit - Searchable section.
 * @param expectedPaths - Normalized repository source hints.
 * @returns Number of exact or suffix-equivalent source-path matches.
 */
function pathMatchCount(unit, expectedPaths) {
    if (!expectedPaths.length)
        return 0;
    return expectedPaths.filter((expected) => unit.sourcePaths.some((actual) => actual === expected ||
        actual.endsWith(`/${expected}`) ||
        expected.endsWith(`/${actual}`))).length;
}
/**
 * Normalizes one heading anchor selected from a search reference.
 *
 * @param value - Caller-supplied heading anchor.
 * @returns Anchor without an optional leading hash.
 * @throws {WikiRetrievalError} When the anchor contains a path or control data.
 */
function normalizeSectionAnchor(value) {
    const normalized = value.trim().replace(/^#/u, "");
    if (!normalized ||
        normalized.length > WIKI_RETRIEVAL_LIMITS.sectionAnchorCharacters ||
        normalized.includes("#") ||
        normalized.includes("/") ||
        [...normalized].some((character) => character < " ")) {
        throw new WikiRetrievalError("Sections must be heading anchors without a page path.");
    }
    return normalized;
}
/**
 * Produces the GitHub-compatible base anchor for one Markdown heading.
 *
 * Combining marks stay in the anchor, as they do on GitHub, so vowel signs in
 * scripts such as Devanagari or Thai and decomposed accents survive. Emoji
 * variation selectors are still dropped so emoji-only headings keep their
 * readable fallback anchors.
 *
 * @param heading - Parsed Markdown heading.
 * @returns Lowercase anchor before duplicate suffixing.
 */
function headingSlug(heading) {
    return inlineHeadingText(heading.tokens)
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}_\s-]|\p{Variation_Selector}/gu, "")
        .replace(/ /gu, "-");
}
/**
 * Extracts visible heading text without retaining raw HTML tokens.
 *
 * @param tokens - Parsed inline heading tokens.
 * @returns Concatenated textual content used to form an anchor.
 */
function inlineHeadingText(tokens) {
    return tokens
        .map((token) => {
        if (token.type === "html")
            return "";
        if ("tokens" in token && Array.isArray(token.tokens)) {
            return inlineHeadingText(token.tokens);
        }
        if ("text" in token && typeof token.text === "string") {
            return token.text;
        }
        return token.type === "br" ? " " : "";
    })
        .join("");
}
/**
 * Removes optional YAML frontmatter from a complete Markdown page.
 *
 * @param markdown - Complete wiki page Markdown.
 * @returns Trimmed authored Markdown body.
 */
function markdownBody(markdown) {
    return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/u, "").trim();
}
/**
 * Extracts all recorded OKF source entries for public provenance.
 *
 * @param fields - Parsed frontmatter fields.
 * @returns Bounded source identities and resources in authored order.
 */
function provenanceSources(fields) {
    if (!Array.isArray(fields.sources))
        return [];
    return fields.sources.flatMap((value) => {
        if (!value || typeof value !== "object" || Array.isArray(value))
            return [];
        const entry = value;
        const resource = stringField(entry.resource);
        if (!resource)
            return [];
        const id = stringField(entry.id);
        return [{ ...(id ? { id } : {}), resource }];
    });
}
/**
 * Extracts repository source URIs from parsed OKF frontmatter.
 *
 * @param fields - Parsed frontmatter fields.
 * @returns Repository source URIs in authored order.
 */
function sourceResources(fields) {
    if (!Array.isArray(fields.sources))
        return [];
    return fields.sources.flatMap((value) => {
        if (!value || typeof value !== "object" || Array.isArray(value))
            return [];
        const resource = value.resource;
        return typeof resource === "string" && resource.startsWith("repo://")
            ? [resource]
            : [];
    });
}
/**
 * Narrows a frontmatter field to a non-empty trimmed string.
 *
 * @param value - Unknown parsed frontmatter value.
 * @returns Trimmed string, or `undefined` for any other value.
 */
function stringField(value) {
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
/**
 * Narrows a frontmatter field to its string array members.
 *
 * @param value - Unknown parsed frontmatter value.
 * @returns String members in their original order.
 */
function stringArray(value) {
    return Array.isArray(value)
        ? value.filter((item) => typeof item === "string")
        : [];
}
