import type { HostMcpServerCommand, HostTarget, HostTargetId } from "./types.js";
/**
 * Complete immutable registry of supported host installation targets.
 */
export declare const HOST_TARGETS: {
    readonly bob: {
        readonly id: "bob";
        readonly displayName: "IBM Bob";
        readonly producerActor: "bob";
        readonly user: {
            readonly skillDirectory: ".agents/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".bob/settings/mcp.json";
            };
        };
        readonly project: {
            readonly skillDirectory: ".agents/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".bob/mcp.json";
            };
        };
        readonly documentationUrl: "https://bob.ibm.com/docs/ide/configuration/mcp/understanding-mcp";
    };
    readonly codex: {
        readonly id: "codex";
        readonly displayName: "Codex";
        readonly producerActor: "codex";
        readonly user: {
            readonly skillDirectory: ".agents/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "codex-toml";
                readonly relativePath: ".codex/config.toml";
            };
        };
        readonly project: {
            readonly skillDirectory: ".agents/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "codex-toml";
                readonly relativePath: ".codex/config.toml";
            };
        };
        readonly documentationUrl: "https://learn.chatgpt.com/docs/extend/mcp";
    };
    readonly claude: {
        readonly id: "claude";
        readonly displayName: "Claude Code";
        readonly producerActor: "claude-code";
        readonly user: {
            readonly skillDirectory: ".claude/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".claude.json";
            };
        };
        readonly project: {
            readonly skillDirectory: ".claude/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".mcp.json";
            };
        };
        readonly documentationUrl: "https://docs.anthropic.com/en/docs/claude-code/mcp";
    };
    readonly opencode: {
        readonly id: "opencode";
        readonly displayName: "OpenCode";
        readonly producerActor: "opencode";
        readonly user: {
            readonly skillDirectory: ".config/opencode/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "opencode-json";
                readonly relativePath: ".config/opencode/opencode.jsonc";
            };
        };
        readonly project: {
            readonly skillDirectory: ".opencode/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "opencode-json";
                readonly relativePath: "opencode.jsonc";
            };
        };
        readonly documentationUrl: "https://opencode.ai/docs/mcp-servers/";
    };
    readonly cursor: {
        readonly id: "cursor";
        readonly displayName: "Cursor";
        readonly producerActor: "cursor";
        readonly user: {
            readonly skillDirectory: ".cursor/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".cursor/mcp.json";
            };
        };
        readonly project: {
            readonly skillDirectory: ".cursor/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".cursor/mcp.json";
            };
        };
        readonly documentationUrl: "https://cursor.com/docs/mcp";
    };
    readonly kiro: {
        readonly id: "kiro";
        readonly displayName: "Kiro";
        readonly producerActor: "kiro";
        readonly user: {
            readonly skillDirectory: ".kiro/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".kiro/settings/mcp.json";
            };
        };
        readonly project: {
            readonly skillDirectory: ".kiro/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".kiro/settings/mcp.json";
            };
        };
        readonly documentationUrl: "https://kiro.dev/docs/mcp/configuration/";
    };
    readonly omp: {
        readonly id: "omp";
        readonly displayName: "Oh My Pi";
        readonly producerActor: "omp";
        readonly user: {
            readonly skillDirectory: ".omp/agent/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".omp/agent/mcp.json";
            };
        };
        readonly project: {
            readonly skillDirectory: ".omp/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".omp/mcp.json";
            };
        };
        readonly documentationUrl: "https://omp.sh";
    };
    readonly antigravity: {
        readonly id: "antigravity";
        readonly displayName: "Antigravity CLI";
        readonly producerActor: "antigravity";
        readonly user: {
            readonly skillDirectory: ".gemini/antigravity-cli/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".gemini/config/mcp_config.json";
            };
        };
        readonly project: {
            readonly skillDirectory: ".agents/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".agents/mcp_config.json";
            };
        };
        readonly documentationUrl: "https://antigravity.google/docs/mcp?tab=cli";
    };
    readonly copilot: {
        readonly id: "copilot";
        readonly displayName: "GitHub Copilot CLI";
        readonly producerActor: "copilot";
        readonly user: {
            readonly skillDirectory: ".copilot/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".copilot/mcp-config.json";
            };
        };
        readonly project: {
            readonly skillDirectory: ".github/skills/openwiki";
            readonly mcpConfig: {
                readonly kind: "json";
                readonly relativePath: ".github/mcp.json";
            };
        };
        readonly documentationUrl: "https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers";
    };
};
/**
 * Resolves a host registry entry from untrusted CLI text.
 *
 * @param id - Candidate host identifier.
 * @returns Matching host target, or `undefined` when unsupported.
 */
export declare function getHostTarget(id: string): HostTarget | undefined;
/**
 * Lists supported host targets in registry order.
 *
 * @returns Independent array of host registry entries.
 */
export declare function listHostTargets(): HostTarget[];
/**
 * Creates the default managed MCP command for one host.
 *
 * @param target - Stable host identifier passed to the MCP process.
 * @returns Portable executable invocation used by published installations.
 */
export declare function defaultMcpServerCommand(target: HostTargetId): HostMcpServerCommand;
