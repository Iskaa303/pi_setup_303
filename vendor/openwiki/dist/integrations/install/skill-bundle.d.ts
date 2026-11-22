import type { HostIntegrationStatus, HostMcpServerCommand, HostTargetId } from "./types.js";
/**
 * Ownership receipt stored inside one installed skill directory.
 */
export interface SkillReceipt {
    /**
     * Package that owns the installed files.
     */
    package: "openwiki";
    /**
     * OpenWiki package version that produced the installation.
     */
    version: string;
    /**
     * Exact MCP server invocation for each host that owns the directory.
     *
     * Hosts such as Codex and IBM Bob read the same skill directory, so one
     * installed skill can have several owners.
     */
    owners: Partial<Record<HostTargetId, HostMcpServerCommand>>;
    /**
     * SHA-256 hashes keyed by installed relative path.
     */
    files: Record<string, string>;
}
/**
 * Deterministic inventory of one canonical or installed skill directory.
 */
export interface SkillInventory {
    /**
     * SHA-256 hashes keyed by portable relative file path.
     */
    files: Record<string, string>;
}
/**
 * Inspection result for one skill destination.
 */
export interface InstallationInspection {
    /**
     * Current ownership and integrity state.
     */
    status: HostIntegrationStatus;
    /**
     * Validated receipt for an intact managed installation, including one owned
     * only by other hosts sharing the directory.
     *
     * @default undefined - the destination is absent or modified.
     */
    receipt?: SkillReceipt;
}
/**
 * Resolves the canonical host skill from a source or built installer module.
 *
 * @param moduleUrl - Source or built installer module URL.
 * @returns Absolute canonical skill bundle path.
 */
export declare function resolveCanonicalSkillBundle(moduleUrl: string): string;
/**
 * Inventories and validates one canonical or installed skill directory.
 *
 * @param directory - Skill directory to inspect.
 * @param allowReceipt - Whether the managed receipt may exist at the root.
 * @returns Deterministic relative-path hash inventory.
 */
export declare function inventorySkill(directory: string, allowReceipt: boolean): Promise<SkillInventory>;
/**
 * Atomically writes a deterministic ownership receipt into a skill directory.
 *
 * A single owner keeps the original one-host receipt shape, so installations
 * that never share a directory are byte-for-byte unchanged.
 *
 * @param directory - Staged or installed skill directory.
 * @param owners - MCP server invocation for each host owning the destination.
 * @param files - Canonical file hashes present in the directory.
 * @param version - OpenWiki version that produced the files.
 */
export declare function writeReceipt(directory: string, owners: Partial<Record<HostTargetId, HostMcpServerCommand>>, files: Record<string, string>, version?: string): Promise<void>;
/**
 * Inspects ownership and exact content integrity for one destination.
 *
 * An intact directory owned only by other hosts reports `not-installed` for
 * this target while still returning its receipt, so the target can join it.
 *
 * @param directory - Host-owned skill destination.
 * @param target - Host whose ownership is being inspected.
 * @returns Absent, intact, or modified state and any valid receipt.
 */
export declare function inspectInstallation(directory: string, target: HostTargetId): Promise<InstallationInspection>;
/**
 * Compares two deterministic file-hash maps.
 *
 * @param left - First inventory.
 * @param right - Second inventory.
 * @returns Whether both contain exactly the same paths and hashes.
 */
export declare function sameFiles(left: Record<string, string>, right: Record<string, string>): boolean;
