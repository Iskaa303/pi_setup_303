import React from "react";
import type { DiscoveredRepository, WikiWorkspaceDraft } from "../../linking/wiki-workspaces.js";
/**
 * Properties accepted by the interactive wiki-workspace manager.
 */
export interface WikiWorkspaceManagerProps {
    /**
     * Complete persisted workspace collection when the manager opens.
     */
    initialWorkspaces: readonly WikiWorkspaceDraft[];
    /**
     * Canonical directory shown as the repository-finder scope.
     */
    finderRoot: string;
    /**
     * Creates one streaming scan for the current editable finder path.
     */
    findRepositories: (finderPath: string, signal: AbortSignal) => AsyncIterable<DiscoveredRepository>;
    /**
     * Receives the complete final workspace collection on Finish.
     */
    onSubmit: (workspaces: WikiWorkspaceDraft[]) => void;
    /**
     * Records an explicit Ctrl-C cancellation before exit.
     */
    onCancel: () => void;
}
/**
 * Interactive manager used by `openwiki link`.
 *
 * @param props - Initial state, discovery callback, and completion callbacks.
 * @returns Ink workspace manager view.
 */
export declare function WikiWorkspaceManager({ initialWorkspaces, finderRoot, findRepositories, onSubmit, onCancel, }: WikiWorkspaceManagerProps): React.JSX.Element;
