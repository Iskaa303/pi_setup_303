import { z } from "zod";
import type { ProtocolTool } from "./protocol.js";
/**
 * Strict schema for compact repository wiki search.
 */
export declare const SearchInput: z.ZodObject<{
    root: z.ZodString;
    query: z.ZodString;
    paths: z.ZodOptional<z.ZodArray<z.ZodString>>;
    limit: z.ZodOptional<z.ZodNumber>;
    workspace: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * Strict schema for listing workspaces containing one wiki.
 */
export declare const ListWorkspacesInput: z.ZodObject<{
    root: z.ZodString;
    wiki: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * Strict schema for listing member wikis in one workspace.
 */
export declare const ListWikisInput: z.ZodObject<{
    root: z.ZodString;
    workspace: z.ZodString;
}, z.core.$strict>;
/**
 * Strict schema for exact section reads from search references.
 */
export declare const ReadInput: z.ZodObject<{
    root: z.ZodString;
    page: z.ZodString;
    sections: z.ZodArray<z.ZodString>;
    wiki: z.ZodOptional<z.ZodString>;
    includeProvenance: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
/**
 * Creates read-only repository memory tools independent of generation sessions.
 *
 * @returns Ordered search and exact-section read tool definitions.
 */
export declare function createRetrievalTools(): ProtocolTool[];
