import type { CliCommand } from "./commands.js";
/**
 * Runs the interactive named wiki-workspace manager.
 *
 * @param command - Parsed initial repository-finder location.
 */
export declare function runLinkCommand(command: Extract<CliCommand, {
    kind: "link";
}>): Promise<void>;
/**
 * Runs persistent active-workspace inspection and mutation commands.
 *
 * @param command - Parsed workspace action.
 */
export declare function runWorkspaceCommand(command: Extract<CliCommand, {
    kind: "workspace";
}>): Promise<void>;
