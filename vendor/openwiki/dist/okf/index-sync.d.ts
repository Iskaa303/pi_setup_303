import type { BackendProtocolV2 } from "deepagents";
import type { OpenWikiOutputMode } from "../agent/types.js";
import { type IndexLabels } from "./index-labels.js";
/**
 * Report-only signals surfaced after synchronizing indexes, so an operator can
 * see which pages carry code-derived metadata instead of failing the run.
 *
 * Neither signal affects {@link validateOkfFrontmatter} or the OKF repair it
 * feeds; both fields describe metadata quality the deterministic pass leaves
 * as-is by design (see {@link normalizeConceptContent}).
 */
export interface WikiFrontmatterReport {
    /**
     * Wiki-root-relative paths of pages still carrying `openwiki_generated:
     * true` after this pass, meaning their `type`/`title` were code-derived
     * rather than authored.
     */
    generatedPages: string[];
    /**
     * Wiki-root-relative paths of pages indexed without a usable `description`,
     * matching what {@link synchronizeDirectory} actually renders in the index.
     */
    missingDescriptionPages: string[];
}
/**
 * Synchronizes the index for every directory in the configured wiki.
 */
export declare function synchronizeWikiIndexes(backend: BackendProtocolV2, outputMode: OpenWikiOutputMode, labels?: IndexLabels, conceptType?: string): Promise<WikiFrontmatterReport>;
/**
 * Normalizes every concept page's OKF front matter across the wiki, without
 * touching indexes.
 *
 * Runs before the agent so an update operates over an already-conformant wiki:
 * legacy or externally edited pages are migrated to a minimal OKF block (tagged
 * `openwiki_generated`) up front, letting the agent read clean metadata and
 * enrich flagged pages in the same run.
 */
export declare function migrateWikiToOkf(backend: BackendProtocolV2, outputMode: OpenWikiOutputMode, conceptType?: string): Promise<void>;
/**
 * Lists the non-structural Markdown concepts currently present in the wiki.
 *
 * @param backend - Filesystem abstraction rooted at the active wiki target.
 * @param outputMode - Whether the wiki lives at `/` or `/openwiki`.
 * @returns Stable, sorted virtual paths for every concept page.
 */
export declare function listWikiConceptPaths(backend: BackendProtocolV2, outputMode: OpenWikiOutputMode): Promise<string[]>;
