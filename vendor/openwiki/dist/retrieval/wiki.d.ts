import { type WikiWorkspaceRequired, type WikiWorkspaceSummary } from "../linking/wiki-workspaces.js";
/**
 * Shared request and response bounds for repository wiki retrieval.
 *
 * The MCP schemas and transport-independent implementation both consume these
 * values so their validation contracts cannot drift.
 */
export declare const WIKI_RETRIEVAL_LIMITS: Readonly<{
    /**
     * Maximum number of characters in a search query.
     */
    queryCharacters: 2000;
    /**
     * Maximum number of source-path hints accepted by one search.
     */
    sourcePathHints: 20;
    /**
     * Maximum number of characters in one source-path hint.
     */
    sourcePathCharacters: 500;
    /**
     * Maximum number of ranked results returned by one search.
     */
    searchResults: 20;
    /**
     * Default number of ranked results returned by one search.
     */
    defaultSearchResults: 5;
    /**
     * Maximum number of characters in one wiki page path.
     */
    pageCharacters: 1000;
    /**
     * Maximum number of section anchors accepted by one read.
     */
    sectionAnchors: 20;
    /**
     * Maximum number of characters in one section anchor.
     */
    sectionAnchorCharacters: 500;
    /**
     * Maximum number of characters in a compact search excerpt.
     */
    excerptCharacters: 600;
    /**
     * Maximum number of distinct terms retained from one query.
     */
    queryTerms: 64;
    /**
     * Maximum number of characters in one linked wiki identity.
     */
    wikiIdCharacters: 64;
    /**
     * Maximum number of characters in a workspace ID or display name.
     */
    workspaceReferenceCharacters: 80;
}>;
/**
 * Search controls shared by direct callers and the MCP adapter.
 */
export interface WikiSearchRequest {
    /**
     * Natural-language repository question, behavior, or concept.
     */
    query: string;
    /**
     * Optional repository-relative source paths used as ranking hints.
     */
    paths?: readonly string[];
    /**
     * Optional bounded result count.
     */
    limit?: number;
    /**
     * Optional explicit workspace ID or unique name overriding automatic scope.
     */
    workspace?: string;
}
/**
 * One compact search hit whose refs can be passed to
 * {@link readWikiSections}.
 */
export interface WikiSearchResult {
    /**
     * Stable result category reserved for future retrieval kinds.
     */
    kind: "section";
    /**
     * Exact page-and-heading references suitable for `openwiki_read`.
     */
    ref: string[];
    /**
     * Compact orientation text rather than the complete section body.
     */
    content: string;
    /**
     * Linked wiki identity to pass to `openwiki_read`.
     *
     * Omitted when the repository is not part of a linked wiki set.
     */
    wiki?: string;
}
/**
 * One wiki identity searched as part of a linked repository set.
 */
export interface WikiSearchIdentity {
    /**
     * Stable identity accepted by `openwiki_read`.
     */
    id: string;
    /**
     * Human-readable repository name.
     */
    name: string;
}
/**
 * Successful model-free repository wiki search response.
 */
export interface WikiSearchResults {
    /**
     * Ranked compact results in descending relevance order.
     */
    results: WikiSearchResult[];
    /**
     * Selected named workspace, omitted for a standalone wiki.
     */
    workspace?: WikiWorkspaceSummary;
    /**
     * Complete linked wiki inventory searched by this call.
     *
     * Omitted for an ordinary unlinked repository.
     */
    wikis?: WikiSearchIdentity[];
}
/**
 * Complete search response, including structured workspace ambiguity.
 */
export type WikiSearchResponse = WikiSearchResults | WikiWorkspaceRequired;
/**
 * Exact section selection from one search result page.
 */
export interface WikiReadRequest {
    /**
     * Repository-relative wiki page returned by search.
     */
    page: string;
    /**
     * Exact heading anchors returned by search, in desired read order.
     */
    sections: readonly string[];
    /**
     * Linked wiki identity returned by search.
     *
     * Omitted to read the repository where retrieval began.
     */
    wiki?: string;
    /**
     * Whether to include the page's recorded provenance.
     *
     * @default false
     */
    includeProvenance?: boolean;
}
/**
 * One recorded OKF source entry exposed alongside a page read.
 */
export interface WikiProvenanceSource {
    /**
     * Optional author-supplied source identifier.
     */
    id?: string;
    /**
     * Source resource recorded in page frontmatter.
     */
    resource: string;
}
/**
 * One recorded evidence resource and version owned by a page Claim.
 */
export interface WikiProvenanceEvidence {
    /**
     * Stable resolver-owned source identity.
     */
    resource: string;
    /**
     * Opaque resolver-owned version observed when the Claim was established.
     */
    version: string;
}
/**
 * One page Claim reduced to its stable identity and recorded evidence.
 */
export interface WikiProvenanceClaim {
    /**
     * Stable OpenWiki-generated claim identifier.
     */
    id: string;
    /**
     * Recorded evidence references for this Claim.
     */
    evidence: WikiProvenanceEvidence[];
}
/**
 * Recorded page-level provenance without a freshness or verification claim.
 */
export interface WikiProvenance {
    /**
     * Existing OKF frontmatter sources in authored order.
     */
    sources: WikiProvenanceSource[];
    /**
     * Claims persisted for this page with their recorded evidence versions.
     */
    claims: WikiProvenanceClaim[];
}
/**
 * One complete Markdown section returned by a wiki read.
 */
export interface WikiReadSection {
    /**
     * Exact normalized heading anchor.
     */
    section: string;
    /**
     * Complete heading and body, including descendant sections.
     */
    content: string;
}
/**
 * Complete selected sections in request order.
 */
export interface WikiReadResponse {
    /**
     * Normalized repository-relative wiki page.
     */
    page: string;
    /**
     * Complete selected sections in the caller's requested order.
     */
    sections: WikiReadSection[];
    /**
     * Recorded page-level provenance when explicitly requested.
     *
     * Omitted by default so an ordinary section read stays compact.
     */
    provenance?: WikiProvenance;
    /**
     * Linked wiki identity that supplied the page.
     *
     * Omitted when the repository is not linked.
     */
    wiki?: string;
}
/**
 * Expected, caller-correctable retrieval failure.
 */
export declare class WikiRetrievalError extends Error {
    /**
     * Creates a bounded retrieval error safe to return through the host adapter.
     *
     * @param message - Stable correction guidance for the caller.
     */
    constructor(message: string);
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
export declare function searchWiki(root: string, request: WikiSearchRequest): Promise<WikiSearchResponse>;
/**
 * Reads complete heading sections selected from an `openwiki_search` result.
 *
 * @param root - Canonical absolute Git repository root.
 * @param request - Wiki page and exact heading anchors to read.
 * @returns Complete selected sections in request order.
 * @throws {WikiRetrievalError} When the page or section selection is invalid.
 */
export declare function readWikiSections(root: string, request: WikiReadRequest): Promise<WikiReadResponse>;
