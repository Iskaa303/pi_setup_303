import type { WikiGraph } from "./graph-types.js";
export type { WikiEdge, WikiGraph, WikiMeta, WikiNode } from "./graph-types.js";
/**
 * A raw frontmatter map: each key is either a scalar string or a string list.
 */
type RawMeta = Record<string, string | string[]>;
/**
 * Split a markdown file's YAML frontmatter from its body. Only the small subset
 * OpenWiki emits (scalars, inline `[a, b]` arrays, and dashed lists) is parsed.
 */
export declare function splitFrontmatter(raw: string): {
    meta: RawMeta;
    body: string;
};
/**
 * First H1 in a markdown body, or undefined when there is none.
 */
export declare function firstHeading(body: string): string | undefined;
/**
 * Turn an absolute wiki file path into a stable node id (relative, no .md).
 */
export declare function toId(wikiRoot: string, fullPath: string): string;
/**
 * Build the in-memory node/edge graph from a wiki directory.
 */
export declare function buildGraph(wikiRoot: string): Promise<WikiGraph>;
