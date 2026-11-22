/**
 * File containing the user's named wiki workspaces.
 */
export declare const WIKI_WORKSPACES_FILE = "wiki-workspaces.json";
/**
 * One Git repository shown by the interactive repository finder.
 */
export interface DiscoveredRepository {
    /**
     * Canonical absolute repository root.
     */
    root: string;
    /**
     * Human-readable repository name.
     */
    name: string;
    /**
     * Display path relative to the directory being inspected when possible.
     */
    path: string;
    /**
     * Whether the repository contains OpenWiki run metadata and can be linked.
     */
    hasOpenWiki: boolean;
}
/**
 * One repository wiki stored in the global registry.
 */
export interface RegisteredWiki {
    /**
     * Stable identity accepted by retrieval tools.
     */
    id: string;
    /**
     * Human-readable repository name.
     */
    name: string;
    /**
     * Canonical absolute repository root.
     */
    root: string;
}
/**
 * One named exact union of repository wikis.
 */
export interface WikiWorkspace {
    /**
     * Stable workspace identity accepted by tools and the CLI.
     */
    id: string;
    /**
     * Human-readable globally unique workspace name.
     */
    name: string;
    /**
     * Stable IDs of the wikis included in this workspace.
     */
    wikis: string[];
}
/**
 * One repository's persistent active-workspace selection.
 */
export interface ActiveWikiWorkspace {
    /**
     * Repository wiki receiving the default selection.
     */
    wiki: string;
    /**
     * Workspace used when search does not provide an explicit workspace.
     */
    workspace: string;
}
/**
 * Strict versioned registry persisted under the OpenWiki home directory.
 */
export interface WikiWorkspaceRegistry {
    /**
     * Exact persisted schema version.
     */
    version: 1;
    /**
     * Normalized repository wiki inventory.
     */
    wikis: RegisteredWiki[];
    /**
     * Named many-to-many wiki memberships.
     */
    workspaces: WikiWorkspace[];
    /**
     * Optional persistent selection for repositories with overlapping workspaces.
     */
    active: ActiveWikiWorkspace[];
}
/**
 * Editable workspace representation used by the interactive manager.
 */
export interface WikiWorkspaceDraft {
    /**
     * Existing stable identity, omitted for a new workspace.
     */
    id?: string;
    /**
     * Human-readable workspace name.
     */
    name: string;
    /**
     * Exact canonical repository roots selected for the workspace.
     */
    roots: string[];
}
/**
 * Optional storage override used to isolate tests and embedded callers.
 */
export interface WikiWorkspaceStorageOptions {
    /**
     * OpenWiki home directory containing the workspace registry.
     */
    configDirectory?: string;
}
/**
 * Compact workspace identity returned by listing and ambiguity responses.
 */
export interface WikiWorkspaceSummary {
    /**
     * Stable workspace identity.
     */
    id: string;
    /**
     * Human-readable workspace name.
     */
    name: string;
    /**
     * Number of repository wikis in the workspace.
     */
    wikiCount: number;
}
/**
 * Wiki identity exposed to retrieval clients.
 */
export interface WikiIdentity {
    /**
     * Stable wiki identity.
     */
    id: string;
    /**
     * Human-readable repository name.
     */
    name: string;
}
/**
 * Workspaces containing one requested wiki.
 */
export interface WikiWorkspaceList {
    /**
     * Wiki whose memberships were inspected.
     */
    wiki: WikiIdentity;
    /**
     * Persistent active workspace when one is configured for the wiki.
     */
    activeWorkspace?: string;
    /**
     * Deterministically ordered containing workspaces.
     */
    workspaces: WikiWorkspaceSummary[];
}
/**
 * Member wikis returned for one workspace.
 */
export interface WorkspaceWikiList {
    /**
     * Selected workspace identity.
     */
    workspace: WikiWorkspaceSummary;
    /**
     * Deterministically ordered workspace members.
     */
    wikis: WikiIdentity[];
}
/**
 * One validated repository wiki ready for retrieval.
 */
export interface ResolvedWiki extends WikiIdentity {
    /**
     * Canonical absolute repository root.
     */
    root: string;
}
/**
 * Search scope resolved to the current wiki or one workspace.
 */
export interface ResolvedWikiSearchScope {
    /**
     * Successful resolution discriminator.
     */
    status: "ready";
    /**
     * Wiki from which the search began.
     */
    current: WikiIdentity;
    /**
     * Selected workspace, omitted for a standalone wiki.
     */
    workspace?: WikiWorkspaceSummary;
    /**
     * Validated wikis included in the exact search scope.
     */
    wikis: ResolvedWiki[];
}
/**
 * Search resolution result requiring a conversational workspace choice.
 */
export interface WikiWorkspaceRequired {
    /**
     * Ambiguous resolution discriminator.
     */
    status: "workspace_required";
    /**
     * Wiki from which the search began.
     */
    wiki: WikiIdentity;
    /**
     * Workspaces the agent can present to the user.
     */
    workspaces: WikiWorkspaceSummary[];
}
/**
 * Complete result of applying automatic workspace-selection rules.
 */
export type WikiSearchScope = ResolvedWikiSearchScope | WikiWorkspaceRequired;
/**
 * Expected workspace configuration or discovery failure.
 */
export declare class WikiWorkspaceError extends Error {
    /**
     * Creates a caller-safe workspace error.
     *
     * @param message - Stable correction guidance safe for CLI and MCP clients.
     */
    constructor(message: string);
}
/**
 * Creates the empty supported workspace registry.
 *
 * @returns Empty versioned registry.
 */
export declare function emptyWikiWorkspaceRegistry(): WikiWorkspaceRegistry;
/**
 * Resolves the canonical directory used as the interactive finder root.
 *
 * @param location - User-entered absolute, relative, or home-relative path.
 * @param baseDirectory - Directory used to resolve a relative location.
 * @returns Canonical absolute finder root.
 */
export declare function resolveRepositoryFinderRoot(location: string, baseDirectory?: string): Promise<string>;
/**
 * Streams repositories from the nearest existing directory for an editable path.
 *
 * A partial path such as `~/de` searches from its existing parent so the caller
 * can filter streamed repository paths while the user continues typing.
 *
 * @param location - Complete or partial user-entered finder path.
 * @param baseDirectory - Directory used to resolve a relative location.
 * @param signal - Optional cancellation signal forwarded to discovery.
 * @returns Repositories below the nearest existing directory.
 */
export declare function discoverRepositoriesFromPath(location: string, baseDirectory?: string, signal?: AbortSignal): AsyncGenerator<DiscoveredRepository>;
/**
 * Streams Git repositories below one directory for interactive filtering.
 *
 * Discovery never follows symbolic links, stops at each Git repository
 * boundary, and bounds traversal depth without rejecting large code roots.
 *
 * @param startDirectory - Directory whose descendants should be inspected.
 * @param signal - Optional cancellation signal checked between filesystem reads.
 * @returns Repositories in deterministic path order as they are found.
 * @throws {WikiWorkspaceError} When the starting directory is invalid.
 */
export declare function discoverRepositories(startDirectory: string, signal?: AbortSignal): AsyncGenerator<DiscoveredRepository>;
/**
 * Reads and strictly validates the user's global workspace registry.
 *
 * @param options - Optional OpenWiki home override.
 * @returns Parsed registry or an empty registry when none exists.
 */
export declare function readWikiWorkspaceRegistry(options?: WikiWorkspaceStorageOptions): Promise<WikiWorkspaceRegistry>;
/**
 * Atomically replaces the complete named workspace collection.
 *
 * Stable workspace and wiki IDs are retained whenever their logical object
 * remains present. Active selections invalidated by an edit are removed.
 *
 * @param drafts - Complete final workspace collection from the manager.
 * @param options - Optional OpenWiki home override.
 * @returns Persisted normalized registry.
 */
export declare function saveWikiWorkspaces(drafts: readonly WikiWorkspaceDraft[], options?: WikiWorkspaceStorageOptions): Promise<WikiWorkspaceRegistry>;
/**
 * Lists the workspaces containing the current or explicitly addressed wiki.
 *
 * @param repositoryRoot - Repository from which the tool call originates.
 * @param wikiId - Optional known wiki ID; omitted for the current repository.
 * @param options - Optional OpenWiki home override.
 * @returns Target wiki, its active selection, and containing workspaces.
 */
export declare function listWikiWorkspaces(repositoryRoot: string, wikiId?: string, options?: WikiWorkspaceStorageOptions): Promise<WikiWorkspaceList>;
/**
 * Lists every wiki in one workspace containing the current repository.
 *
 * @param repositoryRoot - Repository from which the tool call originates.
 * @param workspaceReference - Workspace ID or unique case-insensitive name.
 * @param options - Optional OpenWiki home override.
 * @returns Selected workspace and its member wiki identities.
 */
export declare function listWorkspaceWikis(repositoryRoot: string, workspaceReference: string, options?: WikiWorkspaceStorageOptions): Promise<WorkspaceWikiList>;
/**
 * Applies explicit, active, and implicit workspace selection for search.
 *
 * @param repositoryRoot - Repository from which search begins.
 * @param requestedWorkspace - Optional explicit workspace ID or name.
 * @param options - Optional OpenWiki home override.
 * @returns A ready exact scope or structured ambiguity choices.
 */
export declare function resolveWikiSearchScope(repositoryRoot: string, requestedWorkspace?: string, options?: WikiWorkspaceStorageOptions): Promise<WikiSearchScope>;
/**
 * Resolves one exact wiki that the current repository is allowed to read.
 *
 * @param repositoryRoot - Repository from which the read originates.
 * @param wikiId - Optional target wiki ID; omitted for the current repository.
 * @param options - Optional OpenWiki home override.
 * @returns Validated target repository wiki.
 */
export declare function resolveReadableWiki(repositoryRoot: string, wikiId?: string, options?: WikiWorkspaceStorageOptions): Promise<ResolvedWiki>;
/**
 * Sets the active workspace for one repository wiki.
 *
 * @param repositoryRoot - Current repository root or nested directory.
 * @param workspaceReference - Containing workspace ID or unique name.
 * @param options - Optional OpenWiki home override.
 * @returns Newly active workspace summary.
 */
export declare function setActiveWikiWorkspace(repositoryRoot: string, workspaceReference: string, options?: WikiWorkspaceStorageOptions): Promise<WikiWorkspaceSummary>;
/**
 * Clears the active workspace for one repository wiki.
 *
 * @param repositoryRoot - Current repository root or nested directory.
 * @param options - Optional OpenWiki home override.
 * @returns Whether a persistent selection was removed.
 */
export declare function clearActiveWikiWorkspace(repositoryRoot: string, options?: WikiWorkspaceStorageOptions): Promise<boolean>;
/**
 * Converts the persisted registry into editable manager drafts.
 *
 * @param registry - Strict workspace registry.
 * @returns Workspaces containing canonical repository roots.
 */
export declare function workspaceDrafts(registry: WikiWorkspaceRegistry): WikiWorkspaceDraft[];
