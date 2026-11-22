import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  BUILTIN_SERVER_RUNNER_COVERS,
  getServersForFileWithConfig,
  isAuxiliary,
  resolveAnalysisRootPath
} from "./chunk-YIEHUKX2.js";
import {
  emitBounded
} from "./chunk-AB26NAHA.js";
import {
  resolvePackagePath
} from "./chunk-2DWNYVUN.js";
import {
  loadProjectSnapshotWithoutWordIndex
} from "./chunk-MET776XM.js";
import {
  skipped
} from "./chunk-2APSZHHI.js";
import {
  ensureTool,
  findManagedToolBinary,
  getInstallAttempt,
  getLastEnsureResolutionSource,
  getToolInstallStrategy,
  isSpawnableCommand,
  logSessionStart,
  resetPathWalkMemo
} from "./chunk-YOMLAKU6.js";
import {
  hasToolConfig,
  resolveToolCwd,
  toolConfigDirs
} from "./chunk-T2D2WWP6.js";
import {
  findGlobalBinary,
  findLocalBinAt,
  findLocalBinUpwards,
  isLocalBinTrustRefusal,
  localBinPath
} from "./chunk-25CAONWT.js";
import {
  createAvailabilityProbeFlight,
  probeToolAsync
} from "./chunk-WWZLT6AM.js";
import {
  normalizeToml
} from "./chunk-DKXIUGNA.js";
import {
  classifyProbeFailure,
  createAvailabilityLatch,
  describeInstallAttempt,
  describeProbeEvidence,
  isLatchingOutcome,
  logAvailabilityDecision,
  startHostStallSampler
} from "./chunk-LDPY22FS.js";
import {
  NODE_MODULES_BIN_DIRS,
  PROJECT_BIN_DIR_WINDOWS_EXT,
  VENDOR_BIN_DIRS,
  VENV_BIN_DIRS,
  createGenerationSource,
  getGlobalPiLensDir,
  isInSpawnTimeoutCooldown,
  resolveWindowsCommandForEnvironment,
  safeSpawnAsync
} from "./chunk-M3QGXGY4.js";
import {
  PathKeyedMap
} from "./chunk-N2U644ZW.js";
import {
  TERRAGRUNT_FILENAMES,
  isJstsFactFile
} from "./chunk-SL4G67AP.js";
import {
  getProjectTrustGeneration,
  getProjectTrustState
} from "./chunk-EKQDQPX6.js";
import {
  compareOrdinal,
  incrementDegradationCount,
  recordDegradationOnce
} from "./chunk-P7EV5ISR.js";
import {
  isToolInstallDisabled,
  logLatency
} from "./chunk-HUWW77QY.js";
import {
  isUnderDir,
  normalizeEphemeralMapKey,
  normalizeMapKey,
  relativeInside,
  walkUpDirs
} from "./chunk-6MWX2J5H.js";

// dist/clients/dispatch/runners/utils/runner-helpers.js
import * as fs2 from "node:fs";
import * as path2 from "node:path";
import { delimiter, resolve as resolveCommandPath } from "node:path";

// dist/clients/tool-policy.js
import * as fs from "node:fs";
import * as path from "node:path";
var FORMATTER_POLICY_BY_EXTENSION = /* @__PURE__ */ new Map([
  [
    ".js",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".jsx",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".mjs",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".cjs",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".ts",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".tsx",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".mts",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".cts",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".py",
    {
      formatterNames: ["black", "ruff"],
      defaultFormatter: "ruff",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".pyi",
    {
      formatterNames: ["black", "ruff"],
      defaultFormatter: "ruff",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".json",
    {
      formatterNames: ["biome", "prettier"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: false,
      gate: "mixed"
    }
  ],
  [
    ".jsonc",
    {
      formatterNames: ["biome", "prettier"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: false,
      gate: "mixed"
    }
  ],
  [
    ".css",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".scss",
    {
      formatterNames: ["biome", "prettier", "oxfmt"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".sass",
    {
      // #1135: no oxfmt (see map header comment).
      formatterNames: ["biome", "prettier"],
      defaultFormatter: "biome",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".less",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".html",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      // HTML commonly carries template markers ({{JS}} embeds, Handlebars,
      // Helm-adjacent Go templates). Prettier reinterprets them as code and
      // corrupts them. Opt in via project prettier config; do not run by default.
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".htm",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".yaml",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      // YAML commonly carries template markers (Helm `{{ .Values.x }}`,
      // Ansible `{{ var }}`). Prettier splits `{{` into `{ {` and reindents
      // embedded templates. Opt in via project prettier config.
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".yml",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".md",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      // Prettier's markdown defaults reflow lines, normalize emphasis (* -> _),
      // and restyle lists. Opt-in via project prettier config; do not run by default.
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".mdx",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".graphql",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".gql",
    {
      formatterNames: ["prettier"],
      defaultFormatter: "prettier",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    // ktfmt is offered alongside ktlint but only wins when the project opts in
    // (hasExplicitFormatterConfig("ktfmt")). ktlint is the default formatter
    // name, yet as a FORMATTER it also waits for its own Spotless config
    // (`defaultWhenUnconfigured: false`): only ktlint's LINT policy is a
    // smart default. #129, #5408
    ".kt",
    {
      formatterNames: ["ktfmt", "ktlint"],
      defaultFormatter: "ktlint",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".kts",
    {
      formatterNames: ["ktfmt", "ktlint"],
      defaultFormatter: "ktlint",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".swift",
    {
      formatterNames: ["swiftformat"],
      defaultFormatter: "swiftformat",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".fs",
    {
      formatterNames: ["fantomas"],
      defaultFormatter: "fantomas",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".fsi",
    {
      formatterNames: ["fantomas"],
      defaultFormatter: "fantomas",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".fsx",
    {
      formatterNames: ["fantomas"],
      defaultFormatter: "fantomas",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".nix",
    {
      formatterNames: ["nixfmt"],
      defaultFormatter: "nixfmt",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".ex",
    {
      formatterNames: ["mix"],
      defaultFormatter: "mix",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".exs",
    {
      formatterNames: ["mix"],
      defaultFormatter: "mix",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".eex",
    {
      formatterNames: ["mix"],
      defaultFormatter: "mix",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".heex",
    {
      formatterNames: ["mix"],
      defaultFormatter: "mix",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".leex",
    {
      formatterNames: ["mix"],
      defaultFormatter: "mix",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".gleam",
    {
      formatterNames: ["gleam"],
      defaultFormatter: "gleam",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".typ",
    {
      formatterNames: ["typstyle"],
      defaultFormatter: "typstyle",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".typc",
    {
      formatterNames: ["typstyle"],
      defaultFormatter: "typstyle",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".c",
    {
      formatterNames: ["clang-format"],
      defaultFormatter: "clang-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".cc",
    {
      formatterNames: ["clang-format"],
      defaultFormatter: "clang-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".cpp",
    {
      formatterNames: ["clang-format"],
      defaultFormatter: "clang-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".cxx",
    {
      formatterNames: ["clang-format"],
      defaultFormatter: "clang-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".h",
    {
      formatterNames: ["clang-format"],
      defaultFormatter: "clang-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".hpp",
    {
      formatterNames: ["clang-format"],
      defaultFormatter: "clang-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".ino",
    {
      formatterNames: ["clang-format"],
      defaultFormatter: "clang-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".php",
    {
      formatterNames: ["php-cs-fixer"],
      defaultFormatter: "php-cs-fixer",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".cs",
    {
      formatterNames: ["csharpier"],
      defaultFormatter: "csharpier",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".lua",
    {
      formatterNames: ["stylua"],
      defaultFormatter: "stylua",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".hs",
    {
      formatterNames: ["ormolu"],
      defaultFormatter: "ormolu",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".lhs",
    {
      formatterNames: ["ormolu"],
      defaultFormatter: "ormolu",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".ml",
    {
      formatterNames: ["ocamlformat"],
      defaultFormatter: "ocamlformat",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".mli",
    {
      formatterNames: ["ocamlformat"],
      defaultFormatter: "ocamlformat",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".go",
    {
      formatterNames: ["gofmt"],
      defaultFormatter: "gofmt",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".rs",
    {
      formatterNames: ["rustfmt"],
      defaultFormatter: "rustfmt",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".sh",
    {
      formatterNames: ["shfmt"],
      defaultFormatter: "shfmt",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".bash",
    {
      formatterNames: ["shfmt"],
      defaultFormatter: "shfmt",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".toml",
    {
      formatterNames: ["taplo"],
      defaultFormatter: "taplo",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".tf",
    {
      formatterNames: ["terraform"],
      defaultFormatter: "terraform",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".tfvars",
    {
      formatterNames: ["terraform"],
      defaultFormatter: "terraform",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".dart",
    {
      formatterNames: ["dart"],
      defaultFormatter: "dart",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".zig",
    {
      formatterNames: ["zig"],
      defaultFormatter: "zig",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".zon",
    {
      formatterNames: ["zig"],
      defaultFormatter: "zig",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ],
  [
    ".java",
    {
      formatterNames: ["google-java-format"],
      defaultFormatter: "google-java-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".clj",
    {
      formatterNames: ["cljfmt"],
      defaultFormatter: "cljfmt",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".cljc",
    {
      formatterNames: ["cljfmt"],
      defaultFormatter: "cljfmt",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".cljs",
    {
      formatterNames: ["cljfmt"],
      defaultFormatter: "cljfmt",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".cmake",
    {
      formatterNames: ["cmake-format"],
      defaultFormatter: "cmake-format",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    }
  ],
  [
    ".ps1",
    {
      formatterNames: ["psscriptanalyzer-format"],
      defaultFormatter: "psscriptanalyzer-format",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".psm1",
    {
      formatterNames: ["psscriptanalyzer-format"],
      defaultFormatter: "psscriptanalyzer-format",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".psd1",
    {
      formatterNames: ["psscriptanalyzer-format"],
      defaultFormatter: "psscriptanalyzer-format",
      defaultWhenUnconfigured: false,
      gate: "smart-default"
    }
  ],
  [
    ".cue",
    {
      formatterNames: ["cue"],
      defaultFormatter: "cue",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    }
  ]
]);
var OXFMT_SUPPORTED_EXTENSIONS = /* @__PURE__ */ new Set([
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".vue",
  ".svelte",
  ".css",
  ".scss",
  ".less",
  ".html",
  ".htm",
  ".json",
  ".jsonc",
  ".yaml",
  ".yml",
  ".md",
  ".mdx",
  ".graphql",
  ".gql",
  ".toml"
]);
FORMATTER_POLICY_BY_EXTENSION.set(".vue", {
  formatterNames: ["prettier"],
  defaultFormatter: "prettier",
  defaultWhenUnconfigured: false,
  gate: "config-first"
});
FORMATTER_POLICY_BY_EXTENSION.set(".svelte", {
  formatterNames: [],
  defaultFormatter: "oxfmt",
  defaultWhenUnconfigured: false,
  gate: "config-first"
});
for (const [ext, policy] of FORMATTER_POLICY_BY_EXTENSION) {
  if (OXFMT_SUPPORTED_EXTENSIONS.has(ext) && !policy.formatterNames.includes("oxfmt")) {
    policy.formatterNames.push("oxfmt");
  }
}
var AUTO_INSTALLABLE_DEFAULT_FORMATTERS = /* @__PURE__ */ new Map([
  ["biome", "biome"],
  ["ruff", "ruff"],
  ["prettier", "prettier"],
  ["shfmt", "shfmt"],
  ["taplo", "taplo"],
  ["ktlint", "ktlint"],
  ["typstyle", "typstyle"]
]);
var TERRAGRUNT_FORMATTER_POLICY = {
  formatterNames: ["terragrunt-hcl"],
  defaultFormatter: "terragrunt-hcl",
  defaultWhenUnconfigured: true,
  gate: "smart-default"
};
var FORMATTER_POLICY_BY_FILENAME = new Map(TERRAGRUNT_FILENAMES.map((name) => [name, TERRAGRUNT_FORMATTER_POLICY]));
function getFormatterPolicyForExtension(ext) {
  return FORMATTER_POLICY_BY_EXTENSION.get(ext.toLowerCase());
}
function getFormatterPolicyForFile(filePath) {
  const byFilename = FORMATTER_POLICY_BY_FILENAME.get(path.basename(filePath).toLowerCase());
  if (byFilename)
    return byFilename;
  return getFormatterPolicyForExtension(path.extname(filePath));
}
function getSmartDefaultFormatterName(filePath) {
  const policy = getFormatterPolicyForFile(filePath);
  if (!policy?.defaultWhenUnconfigured)
    return void 0;
  return policy.defaultFormatter;
}
function getAutoInstallToolIdForFormatter(formatterName) {
  return AUTO_INSTALLABLE_DEFAULT_FORMATTERS.get(formatterName);
}
function getToolExecutionPolicy(toolId) {
  return TOOL_EXECUTION_POLICY.get(toolId);
}
function shouldAutoInstallTool(toolId) {
  return getToolExecutionPolicy(toolId)?.autoInstall ?? false;
}
function getAutofixCapability(toolId) {
  return AUTOFIX_CAPABILITIES.get(toolId);
}
function getToolCommandSpec(toolId) {
  return TOOL_COMMAND_SPECS.get(toolId);
}
var AUTOFIX_CAPABILITIES = /* @__PURE__ */ new Map([
  [
    "biome",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "eslint",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "ruff",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "stylelint",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "sqlfluff",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "rubocop",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "ktlint",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "ktfmt",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "rust-clippy",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "dart-analyze",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "golangci-lint",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "detekt",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "markdownlint",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ],
  [
    "oxlint",
    { toolSupportsFix: true, safePipelineAutofix: true, fixKind: "pipeline" }
  ]
]);
var TOOL_EXECUTION_POLICY = /* @__PURE__ */ new Map([
  // Dispatch/LSP runners use the shared availability/install seam. These
  // managed tools are missing-command repair candidates; probe failures still
  // fail closed before this policy is consulted.
  ["pyright", { configEligibility: "smart-default", autoInstall: true }],
  ["shellcheck", { configEligibility: "smart-default", autoInstall: true }],
  ["shfmt", { configEligibility: "smart-default", autoInstall: true }],
  ["tflint", { configEligibility: "smart-default", autoInstall: true }],
  ["terragrunt", { configEligibility: "smart-default", autoInstall: true }],
  ["trivy", { configEligibility: "config-first", autoInstall: true }],
  ["biome", { configEligibility: "smart-default", autoInstall: true }],
  ["ruff", { configEligibility: "smart-default", autoInstall: true }],
  ["jscpd", { configEligibility: "smart-default", autoInstall: true }],
  ["madge", { configEligibility: "smart-default", autoInstall: true }],
  ["knip", { configEligibility: "smart-default", autoInstall: true }],
  ["ast-grep", { configEligibility: "smart-default", autoInstall: true }],
  ["oxlint", { configEligibility: "smart-default", autoInstall: true }],
  ["stylelint", { configEligibility: "smart-default", autoInstall: true }],
  ["sqlfluff", { configEligibility: "smart-default", autoInstall: true }],
  ["rubocop", { configEligibility: "smart-default", autoInstall: true }],
  ["yamllint", { configEligibility: "smart-default", autoInstall: true }],
  ["actionlint", { configEligibility: "smart-default", autoInstall: true }],
  ["markdownlint", { configEligibility: "smart-default", autoInstall: true }],
  ["mypy", { configEligibility: "config-first", autoInstall: true }],
  ["taplo", { configEligibility: "smart-default", autoInstall: true }],
  ["hadolint", { configEligibility: "smart-default", autoInstall: true }],
  ["helm", { configEligibility: "smart-default", autoInstall: true }],
  ["htmlhint", { configEligibility: "smart-default", autoInstall: true }],
  ["ktlint", { configEligibility: "smart-default", autoInstall: true }],
  // ktfmt is opt-in (a project's explicit formatting choice), so it only runs
  // when its config marker is present — config-first, but auto-installable via
  // the maven-JAR strategy once elected (#129).
  ["ktfmt", { configEligibility: "config-first", autoInstall: true }],
  ["golangci-lint", { configEligibility: "config-first", autoInstall: true }],
  // SpotBugs is opt-in (lens-spotbugs flag) + config-first (needs a Java build
  // descriptor + compiled .class files), auto-installed via the archive
  // strategy when elected (#133).
  ["spotbugs", { configEligibility: "config-first", autoInstall: true }],
  // Opengrep is opt-in (lens-opengrep flag or a discovered rule file) and
  // config-first, but auto-installable via the GitHub single-binary strategy
  // once elected — no login/token required, unlike Semgrep (#111).
  ["opengrep", { configEligibility: "config-first", autoInstall: true }],
  ["phpstan", { configEligibility: "config-first", autoInstall: false }],
  ["eslint", { configEligibility: "config-first", autoInstall: false }],
  ["prettier", { configEligibility: "smart-default", autoInstall: true }],
  ["vale", { configEligibility: "config-first", autoInstall: false }],
  ["swiftlint", { configEligibility: "smart-default", autoInstall: true }],
  // typstyle is the default Typst formatter, so it carries the same
  // smart-default/auto-install row its AUTO_INSTALLABLE_DEFAULT_FORMATTERS
  // entry implies. The formatter path in `clients/formatters.ts` is what
  // installs it; the row exists so the policy table does not disagree with the
  // formatter table about a tool it names (#5418). The row states what already
  // runs, and changes no install decision: whether typstyle should auto-install
  // at all is an open product decision this branch deliberately leaves open.
  ["typstyle", { configEligibility: "smart-default", autoInstall: true }]
]);
var TOOL_COMMAND_SPECS = new Map([
  [
    // No managedToolId: the installer registry has no `eslint` entry (the
    // runner resolves the project's own `node_modules/.bin/eslint` first), so
    // a pointer here named an install path that does not exist (#5418).
    "eslint",
    {
      command: "eslint",
      windowsExt: ".cmd",
      versionArgs: ["--version"]
    }
  ],
  [
    // The installer's pyright is an npm package (`.cmd` on Windows). A pip
    // venv's `Scripts/pyright.exe` is matched through the bin dir's own
    // extension (`PROJECT_BIN_DIR_WINDOWS_EXT`), not this row. Unprobed on
    // Windows (#5410 S1).
    "pyright",
    {
      command: "pyright",
      windowsExt: ".cmd",
      versionArgs: ["--version"],
      managedToolId: "pyright"
    }
  ],
  [
    "stylelint",
    {
      command: "stylelint",
      windowsExt: ".cmd",
      versionArgs: ["--version"],
      managedToolId: "stylelint"
    }
  ],
  [
    "sqlfluff",
    {
      command: "sqlfluff",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "sqlfluff"
    }
  ],
  [
    "oxlint",
    {
      command: "oxlint",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "oxlint"
    }
  ],
  [
    "ruff",
    {
      command: "ruff",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "ruff"
    }
  ],
  [
    "biome",
    {
      command: "biome",
      windowsExt: ".cmd",
      versionArgs: ["--version"],
      managedToolId: "biome"
    }
  ],
  [
    "rubocop",
    {
      command: "rubocop",
      versionArgs: ["--version"],
      managedToolId: "rubocop",
      // A Ruby start is slow; the bundler form's probe had this budget (#5410).
      probeTimeoutMs: 1e4
    }
  ],
  [
    "yamllint",
    {
      command: "yamllint",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "yamllint"
    }
  ],
  [
    "actionlint",
    {
      command: "actionlint",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "actionlint"
    }
  ],
  [
    "markdownlint",
    {
      command: "markdownlint-cli2",
      windowsExt: ".cmd",
      versionArgs: ["--no-globs", "-"],
      managedToolId: "markdownlint"
    }
  ],
  [
    "vale",
    {
      command: "vale",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "vale"
    }
  ],
  [
    "swiftlint",
    {
      command: "swiftlint",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "swiftlint"
    }
  ],
  [
    "mypy",
    {
      command: "mypy",
      versionArgs: ["--version"],
      managedToolId: "mypy"
    }
  ],
  [
    // No managedToolId: no installer entry for `phpstan` exists, so the
    // pointer resolved to nothing (#5418; auto-install stays an open decision).
    "phpstan",
    {
      command: "phpstan",
      windowsExt: ".bat",
      versionArgs: ["--version"]
    }
  ],
  [
    "taplo",
    {
      command: "taplo",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "taplo"
    }
  ],
  [
    "hadolint",
    {
      command: "hadolint",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "hadolint"
    }
  ],
  [
    // helm 4 has no --version flag ("Error: unknown flag: --version", exit 1);
    // the version lives under a subcommand (#4453).
    "helm",
    {
      command: "helm",
      windowsExt: ".exe",
      versionArgs: ["version", "--short"],
      managedToolId: "helm"
    }
  ],
  [
    "trivy",
    {
      command: "trivy",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "trivy"
    }
  ],
  [
    "golangci-lint",
    {
      command: "golangci-lint",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "golangci-lint"
    }
  ],
  // The six install-capable runner tools (#5410 S2). Each `windowsExt` is the
  // one the runner's own checker carried, and each is the installer entry's
  // release launcher (`.exe`); unprobed on Windows. A project's
  // `node_modules/.bin` is matched through that dir's own extension
  // (`PROJECT_BIN_DIR_WINDOWS_EXT`), not these rows. `shfmt`'s row sits with
  // the formatter binaries below.
  [
    "shellcheck",
    {
      command: "shellcheck",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "shellcheck"
    }
  ],
  [
    "tflint",
    {
      command: "tflint",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "tflint"
    }
  ],
  [
    "terragrunt",
    {
      command: "terragrunt",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "terragrunt"
    }
  ],
  [
    // `cue version`: the installer entry's own probe (v0.17.1 exits 0); the CLI
    // has no `--version`. cue has no execution-policy row, so the shared
    // ladder never installs it, as cue-vet never did.
    "cue",
    {
      command: "cue",
      windowsExt: ".exe",
      versionArgs: ["version"],
      managedToolId: "cue"
    }
  ],
  [
    // The spellcheck runner's `typos` CLI. No managedToolId: the installer has
    // `typos-lsp`, a different binary, and no `typos` entry (#5418).
    "typos",
    {
      command: "typos",
      windowsExt: ".exe",
      versionArgs: ["--version"]
    }
  ],
  [
    // No managedToolId: no installer entry for `detekt` exists, and it has no
    // execution-policy row, so nothing installs it (#5410).
    "detekt",
    {
      command: "detekt",
      windowsExt: ".bat",
      versionArgs: ["--version"]
    }
  ],
  [
    // The runtime SpotBugs needs, not a lint tool. The JVM prints its version
    // under `-version`; it has no `--version` flag. No managedToolId: pi-lens
    // never installs a JRE.
    "java",
    {
      command: "java",
      windowsExt: ".exe",
      versionArgs: ["-version"]
    }
  ],
  [
    // Rubocop's bundler form (`bundle exec rubocop`) is available when
    // bundler is. No managedToolId: pi-lens never installs bundler.
    "bundle",
    {
      command: "bundle",
      windowsExt: ".bat",
      versionArgs: ["--version"],
      probeTimeoutMs: 1e4
    }
  ],
  [
    // The archive launcher is `bin/spotbugs`, which prints its version under
    // `-version` and rejects `--version` (installer entry, #133).
    "spotbugs",
    {
      command: "spotbugs",
      windowsExt: ".bat",
      versionArgs: ["-version"],
      managedToolId: "spotbugs"
    }
  ],
  [
    "htmlhint",
    {
      command: "htmlhint",
      windowsExt: ".cmd",
      versionArgs: ["--version"],
      managedToolId: "htmlhint"
    }
  ],
  [
    "ktlint",
    {
      command: "ktlint",
      windowsExt: ".exe",
      versionArgs: ["--version"],
      managedToolId: "ktlint"
    }
  ],
  [
    "prettier",
    {
      command: "prettier",
      windowsExt: ".cmd",
      versionArgs: ["--version"],
      managedToolId: "prettier"
    }
  ],
  // The formatter binaries (#5410): the formatters resolve these through the
  // runners' ladder machinery (version-checked, one latch per cwd), in their
  // own order, PATH before managed (#5492 r2). Each id is also its installer
  // entry and its binary name.
  ...[
    ["shfmt", ".exe"],
    ["typstyle", ".exe"],
    ["ktfmt"],
    ["black", ".exe"],
    ["google-java-format"],
    ["cljfmt", ".exe"],
    ["cmake-format", ".exe"],
    ["stylua", ".cmd"],
    ["oxfmt", ".cmd"],
    ["php-cs-fixer", ".bat"]
  ].map(([id, windowsExt]) => [
    id,
    {
      command: id,
      ...windowsExt !== void 0 && { windowsExt },
      versionArgs: ["--version"],
      managedToolId: id
    }
  ])
]);
function getLinterPolicyForFile(filePath, context = {}) {
  const ext = path.extname(filePath).toLowerCase();
  if (isJstsFactFile(filePath)) {
    const policy = getJstsLintPolicy({
      hasEslintConfig: context.hasEslintConfig,
      hasOxlintConfig: context.hasOxlintConfig,
      hasBiomeConfig: context.hasBiomeConfig
    });
    return {
      runnerNames: ["eslint", "oxlint", "biome-check-json"],
      preferredRunners: policy.preferredRunners,
      defaultRunner: policy.preferredRunners[0],
      defaultWhenUnconfigured: !policy.hasEslintConfig && !policy.hasOxlintConfig,
      gate: policy.hasEslintConfig ? "config-first" : "smart-default"
    };
  }
  if ([".py", ".pyi"].includes(ext)) {
    const preferredRunners = ["ruff-lint"];
    if (context.hasMypyConfig)
      preferredRunners.push("mypy");
    return {
      runnerNames: ["ruff-lint", "mypy"],
      preferredRunners,
      defaultRunner: "ruff-lint",
      defaultWhenUnconfigured: true,
      gate: context.hasMypyConfig ? "mixed" : "smart-default"
    };
  }
  if ([".css", ".scss", ".sass", ".less"].includes(ext)) {
    return {
      runnerNames: ["stylelint"],
      preferredRunners: ["stylelint"],
      defaultRunner: "stylelint",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if (ext === ".sql") {
    return {
      runnerNames: ["sqlfluff"],
      preferredRunners: ["sqlfluff"],
      defaultRunner: "sqlfluff",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".rb", ".rake", ".gemspec", ".ru"].includes(ext)) {
    return {
      runnerNames: ["rubocop"],
      preferredRunners: ["rubocop"],
      defaultRunner: "rubocop",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".yaml", ".yml"].includes(ext)) {
    return {
      runnerNames: ["yamllint"],
      preferredRunners: ["yamllint"],
      defaultRunner: "yamllint",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".md", ".mdx"].includes(ext)) {
    return {
      runnerNames: ["markdownlint"],
      preferredRunners: ["markdownlint"],
      defaultRunner: "markdownlint",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".html", ".htm"].includes(ext)) {
    return {
      runnerNames: ["htmlhint"],
      preferredRunners: ["htmlhint"],
      defaultRunner: "htmlhint",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if (path.basename(filePath).toLowerCase() === "dockerfile") {
    return {
      runnerNames: ["hadolint"],
      preferredRunners: ["hadolint"],
      defaultRunner: "hadolint",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if (TERRAGRUNT_FILENAMES.includes(path.basename(filePath).toLowerCase())) {
    return {
      runnerNames: ["terragrunt"],
      preferredRunners: ["terragrunt"],
      defaultRunner: "terragrunt",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".kt", ".kts"].includes(ext)) {
    const preferredRunners = [];
    if (!context.hasKtfmtConfig)
      preferredRunners.push("ktlint");
    if (context.hasDetektConfig)
      preferredRunners.push("detekt");
    return {
      runnerNames: ["ktlint", "detekt"],
      preferredRunners,
      defaultRunner: preferredRunners[0],
      defaultWhenUnconfigured: true,
      gate: context.hasKtfmtConfig ? "config-first" : context.hasDetektConfig ? "mixed" : "smart-default"
    };
  }
  if (ext === ".toml") {
    return {
      runnerNames: ["taplo"],
      preferredRunners: ["taplo"],
      defaultRunner: "taplo",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if (ext === ".go") {
    return {
      runnerNames: ["golangci-lint"],
      preferredRunners: context.hasGolangciConfig ? ["golangci-lint"] : [],
      defaultRunner: "golangci-lint",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    };
  }
  if (ext === ".php") {
    return {
      runnerNames: ["phpstan"],
      preferredRunners: context.hasPhpstanConfig ? ["phpstan"] : [],
      defaultRunner: "phpstan",
      defaultWhenUnconfigured: false,
      gate: "config-first"
    };
  }
  if (ext === ".rs") {
    return {
      runnerNames: ["rust-clippy"],
      preferredRunners: ["rust-clippy"],
      defaultRunner: "rust-clippy",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".sh", ".bash"].includes(ext)) {
    return {
      runnerNames: ["shellcheck"],
      preferredRunners: ["shellcheck"],
      defaultRunner: "shellcheck",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if (ext === ".fish") {
    return {
      runnerNames: ["fish-indent"],
      preferredRunners: ["fish-indent"],
      defaultRunner: "fish-indent",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".tf", ".tfvars"].includes(ext)) {
    return {
      runnerNames: ["tflint"],
      preferredRunners: ["tflint"],
      defaultRunner: "tflint",
      defaultWhenUnconfigured: true,
      gate: context.hasTflintConfig ? "config-first" : "smart-default"
    };
  }
  if ([".ex", ".exs", ".eex", ".heex", ".leex"].includes(ext)) {
    return {
      runnerNames: ["credo"],
      preferredRunners: ["credo"],
      defaultRunner: "credo",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".c", ".cc", ".cpp", ".cxx", ".h", ".hpp", ".ino"].includes(ext)) {
    return {
      runnerNames: ["cpp-check"],
      preferredRunners: ["cpp-check"],
      defaultRunner: "cpp-check",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if (ext === ".dart") {
    return {
      runnerNames: ["dart-analyze"],
      preferredRunners: ["dart-analyze"],
      defaultRunner: "dart-analyze",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if (ext === ".gleam") {
    return {
      runnerNames: ["gleam-check"],
      preferredRunners: ["gleam-check"],
      defaultRunner: "gleam-check",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if ([".ps1", ".psm1", ".psd1"].includes(ext)) {
    return {
      runnerNames: ["psscriptanalyzer"],
      preferredRunners: ["psscriptanalyzer"],
      defaultRunner: "psscriptanalyzer",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  if (ext === ".prisma") {
    return {
      runnerNames: ["prisma-validate"],
      preferredRunners: ["prisma-validate"],
      defaultRunner: "prisma-validate",
      defaultWhenUnconfigured: true,
      gate: "smart-default"
    };
  }
  return void 0;
}
function getCachedProjectConventions(cwd) {
  const snapshot = loadProjectSnapshotWithoutWordIndex(cwd);
  return snapshot?.conventions;
}
function getLinterPolicyForCwd(filePath, cwd) {
  const context = {
    hasEslintConfig: hasToolConfig("eslint", cwd),
    hasOxlintConfig: hasToolConfig("oxlint", cwd),
    hasBiomeConfig: hasToolConfig("biome", cwd),
    hasStylelintConfig: hasToolConfig("stylelint", cwd),
    hasSqlfluffConfig: hasToolConfig("sqlfluff", cwd),
    hasRubocopConfig: hasToolConfig("rubocop", cwd),
    hasYamllintConfig: hasToolConfig("yamllint", cwd),
    hasMarkdownlintConfig: hasToolConfig("markdownlint", cwd),
    hasGolangciConfig: hasToolConfig("golangci-lint", cwd),
    hasPhpstanConfig: hasToolConfig("phpstan", cwd),
    hasMypyConfig: hasToolConfig("mypy", cwd),
    hasDetektConfig: hasToolConfig("detekt", cwd),
    hasKtfmtConfig: hasKtfmtConfig(cwd),
    // From the file's directory, not cwd: a `.tflint.hcl` in a terraform
    // subdirectory is invisible to an upward walk that starts at the repo root.
    hasTflintConfig: hasToolConfig("tflint", path.dirname(path.resolve(cwd, filePath)))
  };
  const policy = getLinterPolicyForFile(filePath, context);
  if (policy) {
    const conventions = getCachedProjectConventions(cwd);
    if (conventions && conventions.frameworks.length > 0) {
      policy.frameworkHints = conventions.frameworks.map((f) => f.id);
    }
  }
  logLatency({
    type: "phase",
    phase: "linter_selected",
    filePath,
    durationMs: 0,
    metadata: {
      runner: policy?.defaultRunner ?? null,
      gate: policy?.gate ?? null,
      cwd,
      context,
      frameworkHints: policy?.frameworkHints ?? null
    }
  });
  return policy;
}
function findNearestPackageJsonPath(cwd) {
  for (const dir of walkUpDirs(cwd)) {
    const pkgPath = path.join(dir, "package.json");
    if (fs.existsSync(pkgPath))
      return pkgPath;
  }
  return void 0;
}
function hasNearestPackageJsonDependency(cwd, dependencyName) {
  const pkgPath = findNearestPackageJsonPath(cwd);
  if (!pkgPath)
    return false;
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    return Boolean(pkg.dependencies?.[dependencyName] ?? pkg.devDependencies?.[dependencyName]);
  } catch {
  }
  return false;
}
var OXFMT_SVELTE_TOML_TRUE = /^[ \t]*svelte[ \t]*=[ \t]*true[ \t]*$/m;
var TOML_TABLE_HEADING_LINE = /^[ \t]*\[{1,2}[^\]\n]+\]{1,2}[ \t]*$/m;
function tomlTopLevel(content) {
  const normalized = normalizeToml(content);
  const heading = TOML_TABLE_HEADING_LINE.exec(normalized);
  return heading ? normalized.slice(0, heading.index) : normalized;
}
function hasOxfmtSvelteConfig(cwd) {
  if (!hasNearestPackageJsonDependency(cwd, "svelte"))
    return false;
  for (const dir of toolConfigDirs(cwd)) {
    const rcPath = path.join(dir, ".oxfmtrc.json");
    if (fs.existsSync(rcPath)) {
      try {
        const cfg = JSON.parse(fs.readFileSync(rcPath, "utf-8"));
        if (cfg.svelte === true)
          return true;
      } catch {
      }
    }
    const tomlPath = path.join(dir, "oxfmt.toml");
    if (fs.existsSync(tomlPath)) {
      try {
        const content = fs.readFileSync(tomlPath, "utf-8");
        if (OXFMT_SVELTE_TOML_TRUE.test(tomlTopLevel(content)))
          return true;
      } catch {
      }
    }
  }
  return false;
}
function configArgsWithFallback(hasConfig, toolArgs, packageConfigPath) {
  return hasConfig ? [] : [...toolArgs, resolvePackagePath(import.meta.url, packageConfigPath)];
}
function markdownlintConfigArgs(cwd) {
  return configArgsWithFallback(hasToolConfig("markdownlint", cwd), ["--config"], "config/markdownlint/core.json");
}
function optionSafeTargetArg(cwd, filePath) {
  const relative = relativeInside(cwd, filePath);
  if (relative === void 0)
    return filePath;
  return /^[A-Za-z0-9_.]/.test(relative) ? relative : `./${relative}`;
}
function ruffConfigArgs(cwd) {
  return configArgsWithFallback(hasToolConfig("ruff", cwd), ["--config"], "config/ruff/core.toml");
}
function biomeConfigArgs(cwd) {
  if (hasToolConfig("biome", cwd))
    return [];
  return [
    "--config-path=" + resolvePackagePath(import.meta.url, "config/biome/core.jsonc")
  ];
}
var KOTLIN_GRADLE_FILES = [
  "build.gradle.kts",
  "build.gradle",
  "settings.gradle.kts",
  "settings.gradle"
];
var GRADLE_KTLINT_PLUGIN_PATTERN = /(?:id\s*\(\s*|id\s+|apply\s+plugin\s*:\s*)["']org\.jlleitschuh\.gradle\.ktlint["']/g;
var GRADLE_BUILD_LOGIC_DIRS = ["buildSrc", "build-logic"];
var GRADLE_BUILD_LOGIC_EXTENSIONS = [".gradle", ".gradle.kts", ".kt"];
var GRADLE_INCLUDE_BUILD_PATTERN = /\bincludeBuild\s*\(\s*["']([^"']+)["']/g;
var GRADLE_BUILD_LOGIC_SCAN_MAX_ENTRIES = 1e4;
var spotlessKotlinConfigCache = /* @__PURE__ */ new Map();
var spotlessGradleReadCount = 0;
function stripGradleCommentsAndStrings(source, keep) {
  let result = "";
  let state = "code";
  let quote = "";
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (state === "code") {
      if (char === "/" && next === "/") {
        result += "  ";
        index += 1;
        state = "line-comment";
      } else if (char === "/" && next === "*") {
        result += "  ";
        index += 1;
        state = "block-comment";
      } else if (char === '"' || char === "'") {
        result += keep === "strings" ? char : " ";
        quote = char;
        state = "string";
      } else {
        result += char;
      }
      continue;
    }
    if (state === "line-comment") {
      if (char === "\n" || char === "\r") {
        result += char;
        state = "code";
      } else {
        result += " ";
      }
      continue;
    }
    if (state === "block-comment") {
      if (char === "*" && next === "/") {
        result += "  ";
        index += 1;
        state = "code";
      } else {
        result += char === "\n" || char === "\r" ? char : " ";
      }
      continue;
    }
    const blank = (kept) => keep === "strings" ? kept ?? "" : " ";
    if (char === "\\") {
      result += blank(char);
      if (index + 1 < source.length) {
        const escaped = source[index + 1];
        result += escaped === "\n" ? "\n" : blank(escaped);
        index += 1;
      }
    } else if (char === quote) {
      result += blank(char);
      state = "code";
    } else {
      result += char === "\n" || char === "\r" ? char : blank(char);
    }
  }
  return result;
}
var GRADLE_IDENTIFIER_CHAR = /[A-Za-z0-9_$]/;
function gradleBlockNameBefore(source, open) {
  let index = open - 1;
  while (index >= 0 && /\s/.test(source[index]))
    index -= 1;
  const end = index + 1;
  while (index >= 0 && GRADLE_IDENTIFIER_CHAR.test(source[index]))
    index -= 1;
  return source.slice(index + 1, end);
}
function gradleBlockRanges(source) {
  const ranges = [];
  const opens = [];
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === "{") {
      opens.push(index);
      continue;
    }
    if (char !== "}")
      continue;
    const open = opens.pop();
    if (open === void 0)
      continue;
    ranges.push({
      name: gradleBlockNameBefore(source, open),
      start: open + 1,
      end: index
    });
  }
  return ranges.sort((a, b) => a.start - b.start);
}
function namedGradleBlockRanges(source, name) {
  return gradleBlockRanges(source).filter((range) => range.name === name);
}
function namedGradleBlockBodies(source, name) {
  return namedGradleBlockRanges(source, name).map((range) => source.slice(range.start, range.end));
}
function getSpotlessKotlinFormatter(cwd) {
  for (const dir of toolConfigDirs(cwd)) {
    for (const gradle of KOTLIN_GRADLE_FILES) {
      const filePath = path.join(dir, gradle);
      if (!fs.existsSync(filePath))
        continue;
      try {
        const { mtimeMs: mtime, size } = fs.statSync(filePath);
        let config = spotlessKotlinConfigCache.get(filePath);
        if (!config || config.mtime !== mtime || config.size !== size) {
          const source = stripGradleCommentsAndStrings(fs.readFileSync(filePath, "utf-8"));
          spotlessGradleReadCount += 1;
          const kotlinBodies = namedGradleBlockBodies(source, "spotless").flatMap((spotless) => namedGradleBlockBodies(spotless, "kotlin"));
          config = {
            mtime,
            size,
            ktlintConfig: kotlinBodies.some((body) => /\bktlint\s*\(/.test(body)),
            ktfmtConfig: kotlinBodies.some((body) => /\bktfmt\s*\(/.test(body))
          };
          spotlessKotlinConfigCache.set(filePath, config);
        }
        if (config.ktlintConfig)
          return "ktlint";
        if (config.ktfmtConfig)
          return "ktfmt";
      } catch {
      }
    }
  }
  return void 0;
}
function hasKtlintConfig(cwd) {
  return getSpotlessKotlinFormatter(cwd) === "ktlint";
}
function hasGradleKtlintPlugin(cwd) {
  const files = /* @__PURE__ */ new Set();
  const scan = { entries: 0, exceeded: false, indeterminate: false };
  for (const dir of toolConfigDirs(cwd)) {
    for (const gradle of KOTLIN_GRADLE_FILES) {
      const filePath = path.join(dir, gradle);
      if (fs.existsSync(filePath))
        files.add(filePath);
    }
    for (const buildLogicDir of GRADLE_BUILD_LOGIC_DIRS) {
      if (!addGradleBuildLogicFiles(path.join(dir, buildLogicDir), files, scan)) {
        scan.exceeded = true;
      }
    }
    for (const settings of ["settings.gradle.kts", "settings.gradle"]) {
      const settingsPath = path.join(dir, settings);
      if (!fs.existsSync(settingsPath))
        continue;
      try {
        const raw = fs.readFileSync(settingsPath, "utf-8");
        const stripped = stripGradleCommentsAndStrings(raw);
        GRADLE_INCLUDE_BUILD_PATTERN.lastIndex = 0;
        let match;
        while ((match = GRADLE_INCLUDE_BUILD_PATTERN.exec(raw)) !== null) {
          const code = stripped.slice(match.index, match.index + match[0].length);
          const includedBuild = match[1];
          if (includedBuild && /^\s*includeBuild\s*\(\s*/.test(code)) {
            if (!addGradleBuildLogicFiles(path.resolve(dir, includedBuild), files, scan)) {
              scan.exceeded = true;
            }
          }
        }
      } catch {
        scan.indeterminate = true;
      }
    }
  }
  if (scan.exceeded) {
    recordDegradationOnce({
      kind: "gradle-ktlint-scan-budget-exceeded",
      subject: "ktlint:gradle-build-logic",
      reason: `Gradle build-logic ownership scan exceeded its ${GRADLE_BUILD_LOGIC_SCAN_MAX_ENTRIES}-entry budget; ownership cannot be established, so ktlint autofix is declined`
    });
    return { kind: "indeterminate" };
  }
  if (scan.indeterminate)
    return { kind: "indeterminate" };
  for (const filePath of files) {
    try {
      const raw = fs.readFileSync(filePath, "utf-8");
      const stripped = stripGradleCommentsAndStrings(raw);
      GRADLE_KTLINT_PLUGIN_PATTERN.lastIndex = 0;
      let match;
      while ((match = GRADLE_KTLINT_PLUGIN_PATTERN.exec(raw)) !== null) {
        const code = stripped.slice(match.index, match.index + match[0].length);
        if (!/^\s*$/.test(code))
          return { kind: "owned" };
      }
    } catch {
      return { kind: "indeterminate" };
    }
  }
  return { kind: "not-owned" };
}
function addGradleBuildLogicFiles(root, files, scan) {
  if (!fs.existsSync(root))
    return true;
  const pending = [root];
  while (pending.length > 0) {
    const dir = pending.pop();
    if (!dir)
      continue;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      scan.indeterminate = true;
      continue;
    }
    for (const entry of entries) {
      scan.entries += 1;
      if (scan.entries > GRADLE_BUILD_LOGIC_SCAN_MAX_ENTRIES)
        return false;
      const entryPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        pending.push(entryPath);
      } else if (entry.isFile() && GRADLE_BUILD_LOGIC_EXTENSIONS.some((extension) => entry.name.endsWith(extension))) {
        files.add(entryPath);
      }
    }
  }
  return true;
}
function hasKtfmtConfig(cwd) {
  const spotlessFormatter = getSpotlessKotlinFormatter(cwd);
  if (spotlessFormatter)
    return spotlessFormatter === "ktfmt";
  if (hasToolConfig("ktfmt", cwd))
    return true;
  for (const dir of toolConfigDirs(cwd)) {
    for (const gradle of KOTLIN_GRADLE_FILES) {
      const p = path.join(dir, gradle);
      if (fs.existsSync(p)) {
        try {
          if (/ktfmt/i.test(stripGradleCommentsAndStrings(fs.readFileSync(p, "utf-8"), "strings")))
            return true;
        } catch {
        }
      }
    }
  }
  return false;
}
var COMPILED_CLASSES_DIRS = [
  path.join("target", "classes"),
  path.join("build", "classes"),
  path.join("out", "production"),
  path.join("bin", "main")
];
function findCompiledClassesDir(cwd) {
  for (const dir of walkUpDirs(cwd)) {
    for (const rel of COMPILED_CLASSES_DIRS) {
      const candidate = path.join(dir, rel);
      if (fs.existsSync(candidate))
        return candidate;
    }
  }
  return void 0;
}
function getRubocopCommand(cwd) {
  const gemfile = path.join(cwd, "Gemfile");
  if (fs.existsSync(gemfile)) {
    try {
      const content = fs.readFileSync(gemfile, "utf-8");
      if (content.includes("rubocop")) {
        return { cmd: "bundle", args: ["exec", "rubocop"] };
      }
    } catch {
    }
  }
  return { cmd: "rubocop", args: [] };
}
function getPreferredJstsLintRunners(context) {
  if (context.hasEslintConfig)
    return ["eslint"];
  if (context.hasOxlintConfig)
    return ["oxlint"];
  if (context.hasBiomeConfig)
    return ["biome-check-json"];
  return ["oxlint", "biome-check-json"];
}
function getJstsLintPolicy(context) {
  const hasEslint = !!context.hasEslintConfig;
  const hasOxlint = !!context.hasOxlintConfig;
  const hasBiome = !!context.hasBiomeConfig;
  return {
    hasEslintConfig: hasEslint,
    hasOxlintConfig: hasOxlint,
    hasBiomeConfig: hasBiome,
    preferredRunners: getPreferredJstsLintRunners({
      hasEslintConfig: hasEslint,
      hasOxlintConfig: hasOxlint,
      hasBiomeConfig: hasBiome
    }),
    hasExplicitNonBiomeLinter: hasEslint || hasOxlint
  };
}
function getJstsLintPolicyForCwd(cwd) {
  return getJstsLintPolicy({
    hasEslintConfig: hasToolConfig("eslint", cwd),
    hasOxlintConfig: hasToolConfig("oxlint", cwd),
    hasBiomeConfig: hasToolConfig("biome", cwd)
  });
}

// dist/clients/dispatch/runners/utils/runner-helpers.js
function toolAbsentSkip(cwd, tool = {}) {
  const ownVerdict = "verdict" in tool;
  const checker = ownVerdict ? void 0 : tool.checker ?? (tool.id ? toolBinaryChecker(tool.id, "managed-first") ?? void 0 : void 0);
  const verdict = ownVerdict ? tool.verdict : checker?.getVerdict(cwd);
  if (verdict?.outcome === "transient" || verdict?.cause === "bad-cwd")
    return skipped("probe-incomplete");
  if (verdict?.outcome === "non-installable")
    return skipped("probe-rejected");
  if (verdict?.cause === "policy-denied" || tool.trustRefused === true || checker?.projectBinaryRefused?.(cwd) === true)
    return skipped("trust-refused");
  if (tool.runtime === true)
    return skipped("runtime-missing");
  return skipped(isToolInstallDisabled() && tool.id !== void 0 && shouldAutoInstallTool(tool.id) ? "install-disabled" : "not-installed");
}
function lspPrimaryCoversFile(ctx, runnerId) {
  if (ctx.pi?.getFlag?.("no-lsp"))
    return void 0;
  const primary = getServersForFileWithConfig(ctx.filePath).find((s) => !isAuxiliary(s));
  if (!primary)
    return void 0;
  const fact = primary.custom ? void 0 : BUILTIN_SERVER_RUNNER_COVERS.get(primary.id);
  const covers = primary.covers ?? fact?.runnerIds;
  if (!covers?.includes(runnerId))
    return void 0;
  const gateCommands = fact ? fact.gateCommands : primary.custom ? primary.command ? [primary.command] : void 0 : [];
  if (gateCommands === void 0)
    return void 0;
  return {
    serverId: primary.id,
    gateCommands,
    claimSource: fact ? "builtin-fact" : "declared"
  };
}
async function coveringLaneAvailable(ctx, cover) {
  for (const gate of cover.gateCommands) {
    if (!await ctx.hasTool(gate))
      return false;
  }
  return true;
}
function managedNodeToolCandidates(tool) {
  const base = path2.join(getGlobalPiLensDir(), "tools", "node_modules", ".bin", tool);
  return process.platform === "win32" ? [`${base}.cmd`, `${base}.exe`, base] : [base];
}
var managedBinaryVerdicts = /* @__PURE__ */ new Map();
var managedVerifyInFlight = /* @__PURE__ */ new Map();
var MANAGED_VERIFY_TIMEOUT_MS = 5e3;
var MANAGED_VERIFY_COOLDOWN_MS = 6e4;
var MANAGED_VERIFY_COOLDOWN_MAX_MS = 15 * 6e4;
function managedVerifyCooldownMs(attempts) {
  return Math.min(MANAGED_VERIFY_COOLDOWN_MAX_MS, MANAGED_VERIFY_COOLDOWN_MS * 2 ** (attempts - 1));
}
async function runManagedVerification(candidate, stamp, priorAttempts, generation, verificationArgs = ["--version"]) {
  let transient = false;
  let ok;
  try {
    const { verifyToolBinary } = await import("./probes/installer.js");
    ok = await verifyToolBinary(candidate, void 0, () => {
      transient = true;
    }, MANAGED_VERIFY_TIMEOUT_MS, verificationArgs);
  } catch {
    transient = true;
    ok = false;
  }
  if (!ok && transient) {
    const attempts = priorAttempts + 1;
    generation.guardedWrite(stamp, () => {
      managedBinaryVerdicts.set(stamp, {
        verdict: "unverified",
        attempts,
        retryAtMs: Date.now() + managedVerifyCooldownMs(attempts)
      });
    });
    return "unverified";
  }
  generation.guardedWrite(stamp, () => {
    managedBinaryVerdicts.set(stamp, { verdict: ok ? "ok" : "broken" });
  });
  if (!ok) {
    logSessionStart(`dispatch availability: managed shim ${candidate} exists but does not run; falling through to PATH`);
  }
  return ok ? "ok" : "broken";
}
async function verifyManagedCandidate(candidate, verificationArgs = ["--version"]) {
  let stamp;
  try {
    const stat = fs2.statSync(candidate);
    stamp = `${candidate}:${stat.mtimeMs}:${stat.size}`;
  } catch {
    return "absent";
  }
  const memo = managedBinaryVerdicts.get(stamp);
  let priorAttempts = 0;
  if (memo) {
    if (memo.verdict !== "unverified")
      return memo.verdict;
    if (Date.now() < memo.retryAtMs)
      return "unverified";
    priorAttempts = memo.attempts;
  }
  const existing = managedVerifyInFlight.get(stamp);
  if (existing)
    return existing;
  const generation = availabilityGeneration.capture();
  const probe = runManagedVerification(candidate, stamp, priorAttempts, generation, verificationArgs).finally(() => {
    generation.guardedWrite(stamp, () => {
      if (managedVerifyInFlight.get(stamp) === probe) {
        managedVerifyInFlight.delete(stamp);
      }
    });
  });
  managedVerifyInFlight.set(stamp, probe);
  return probe;
}
async function findManagedNodeToolBinary(tool, verificationArgs = ["--version"]) {
  for (const candidate of managedNodeToolCandidates(tool)) {
    const verdict = await verifyManagedCandidate(candidate, verificationArgs);
    if (verdict === "ok" || verdict === "unverified")
      return candidate;
  }
  return null;
}
async function findManagedReleaseBinary(tool, verificationArgs = ["--version"]) {
  const candidate = await findManagedToolBinary(tool);
  if (!candidate)
    return null;
  const verdict = await verifyManagedCandidate(candidate, verificationArgs);
  return verdict === "ok" || verdict === "unverified" ? candidate : null;
}
function resolveAdoptedRootCommand(command, ctx, cwd) {
  const candidates = managedNodeToolCandidates(command);
  let selected = candidates.find((candidate) => candidate && fs2.existsSync(candidate));
  if (!selected) {
    if (process.platform === "win32") {
      selected = resolveWindowsCommandForEnvironment(command, cwd, process.env)?.resolvedPath;
    } else {
      selected = (process.env.PATH ?? "").split(delimiter).map((dir) => resolveCommandPath(cwd, dir, command)).find((candidate) => {
        try {
          fs2.accessSync(candidate, fs2.constants.X_OK);
          return fs2.statSync(candidate).isFile();
        } catch {
          return false;
        }
      });
    }
  }
  if (!selected)
    return null;
  try {
    const binary = fs2.realpathSync.native(selected);
    const session = ctx.projectRoot ?? ctx.cwd;
    const adopted = resolveAnalysisRootPath(ctx.filePath, session);
    if (!adopted)
      return null;
    const roots = [adopted, session].map((root) => fs2.realpathSync.native(root));
    if (roots.some((root) => binary === root || isUnderDir(binary, root) || isUnderDir(selected, root))) {
      emitBounded("adopted_root_binary_refused", `${ctx.filePath}:${command}:${binary}`, {
        filePath: ctx.filePath,
        durationMs: 0,
        metadata: { command, binary }
      }, {
        ledgerKind: "adopted-root-binary-refused",
        risingEdgePer: "identity"
      });
      return null;
    }
    return binary;
  } catch {
    return null;
  }
}
function createVenvFinder(command, windowsExt = "", verificationArgs = ["--version"], allowProjectLocal = true, projectBinDirs = VENV_BIN_DIRS, projectBinDirWindowsExt) {
  return async (cwd) => {
    if (allowProjectLocal) {
      const venvBin = localBinPath(findLocalBinAt(command, cwd, {
        windowsExt,
        binDirs: projectBinDirs,
        binDirWindowsExt: projectBinDirWindowsExt
      }));
      if (venvBin)
        return { path: venvBin, rung: "venv" };
    }
    const managed = await findManagedRung(command, verificationArgs);
    if (managed)
      return managed;
    return { path: command, rung: "path" };
  };
}
async function findManagedRung(command, verificationArgs) {
  const managed = await findManagedNodeToolBinary(command, verificationArgs);
  if (managed)
    return { path: managed, rung: "managed-dir" };
  const release = await findManagedReleaseBinary(command, verificationArgs);
  if (release)
    return { path: release, rung: "managed-release" };
  return null;
}
async function resolveManagedToolClient(options) {
  const probed = await options.probe();
  if (probed.outcome !== "missing")
    return probed;
  if (!shouldAutoInstallTool(options.toolId))
    return probed;
  const state = installStateFor(options.cwd, options.toolId);
  if (state.suppressed)
    return probed;
  const installed = await ensureTool(options.toolId);
  if (!installed) {
    noteInstallFailure(options.toolId, options.cwd);
    return probed;
  }
  const value = await options.acceptInstalled(installed);
  if (value === null) {
    noteInstallFailure(options.toolId, options.cwd);
    return { outcome: "non-installable" };
  }
  noteInstallSuccess(options.toolId, options.cwd);
  return { outcome: "success", value };
}
var REJECTED_OUTPUT_CHARS = 2e3;
async function getManagedToolEnvironment(_toolId, cwd) {
  let env;
  try {
    const { getToolEnvironment } = await import("./probes/installer.js");
    env = await getToolEnvironment();
  } catch {
    env = { ...process.env };
  }
  if (!cwd)
    return env;
  if (getProjectTrustState() !== "trusted")
    return env;
  const separator = process.platform === "win32" ? ";" : ":";
  const currentPath = env.PATH || env.Path || process.env.PATH || "";
  const localBin = path2.join(cwd, "node_modules", ".bin");
  const augmentedPath = `${localBin}${separator}${currentPath}`;
  return {
    ...env,
    PATH: augmentedPath,
    ...process.platform === "win32" ? { Path: augmentedPath } : {}
  };
}
async function discoverManagedTool(toolId) {
  return await ensureTool(toolId, { allowInstall: false }) ?? null;
}
var installAttemptsByCwd = new PathKeyedMap(normalizeMapKey);
var resolveInstallInFlightByCwd = new PathKeyedMap(normalizeEphemeralMapKey);
var correctedAvailabilityByCwd = new PathKeyedMap(normalizeMapKey);
var latchedUnavailableByCwd = new PathKeyedMap(normalizeMapKey);
var availabilityGeneration = createGenerationSource("dispatch-availability");
var getDispatchAvailabilityGeneration = () => availabilityGeneration.current();
var checkerProbeFlights = createAvailabilityProbeFlight({ generation: getDispatchAvailabilityGeneration });
function recordAvailabilityProbeOverrun(tool, key, elapsedMs, budgetMs, failure) {
  if (budgetMs === void 0 || elapsedMs <= budgetMs)
    return;
  if (failure === "timeout" && elapsedMs <= budgetMs * 2)
    return;
  incrementDegradationCount({
    kind: "availability-probe-overrun",
    subject: `${tool}:${key}`,
    reason: `probe took ${Math.round(elapsedMs)}ms; budget was ${Math.round(budgetMs)}ms`
  });
}
function installStateFor(cwd, toolId) {
  let states = installAttemptsByCwd.get(cwd);
  if (!states) {
    states = /* @__PURE__ */ new Map();
    installAttemptsByCwd.set(cwd, states);
  }
  let state = states.get(toolId);
  if (!state) {
    state = { attempts: 0, suppressed: false };
    states.set(toolId, state);
  }
  return state;
}
function noteInstallFailure(toolId, cwd) {
  const state = installStateFor(cwd, toolId);
  state.attempts += 1;
  state.suppressed = true;
  logSessionStart(`dispatch availability ${toolId}: install attempt ${state.attempts} failed; suppressing retries until the next session or a successful install`);
}
function noteInstallSuccess(toolId, cwd) {
  const states = installAttemptsByCwd.get(cwd);
  states?.delete(toolId);
  if (states?.size === 0)
    installAttemptsByCwd.delete(cwd);
}
function hasId(map, cwd, id) {
  return map.get(cwd)?.has(id) ?? false;
}
function addId(map, cwd, id) {
  let ids = map.get(cwd);
  if (!ids) {
    ids = /* @__PURE__ */ new Set();
    map.set(cwd, ids);
  }
  ids.add(id);
}
function deleteIds(map, cwd, ids) {
  const existing = map.get(cwd);
  if (!existing)
    return;
  for (const id of ids)
    existing.delete(id);
  if (existing.size === 0)
    map.delete(cwd);
}
function hasCorrectedAvailability(cwd, toolId) {
  return hasId(correctedAvailabilityByCwd, cwd, toolId);
}
function noteAvailabilityCorrected(cwd, toolId) {
  addId(correctedAvailabilityByCwd, cwd, toolId);
}
function noteLatchedUnavailable(cwd, tool) {
  addId(latchedUnavailableByCwd, cwd, tool);
}
function clearLatchedUnavailable(cwd, ...tools) {
  deleteIds(latchedUnavailableByCwd, cwd, tools);
}
function latchKeysFor(toolId, command) {
  const keys = [toolId];
  if (command)
    keys.push(command, path2.basename(command));
  return keys;
}
function hasLatchedUnavailable(cwd, tools) {
  return tools.some((tool) => hasId(latchedUnavailableByCwd, cwd, tool));
}
function sourceTagForToolId(toolId) {
  switch (getToolInstallStrategy(toolId)) {
    case "npm":
      return "managed-dir";
    case "pip":
      return "pip-user";
    case "github":
      return "github-release";
    case "archive":
      return "archive-dist";
    case "maven":
      return "maven-jar";
    case "gem":
    case void 0:
    default:
      return void 0;
  }
}
function describeManagedResolution(tool, resolution) {
  if (resolution.rung !== "managed-dir" && resolution.rung !== "managed-release") {
    return {};
  }
  const source = sourceTagForToolId(tool);
  return {
    binary: path2.basename(resolution.path),
    ...source !== void 0 && { source }
  };
}
function resolvedTagForAttempt(toolId, attempt) {
  if (attempt?.outcome === "declined" || attempt?.outcome === "skipped") {
    return "declined";
  }
  return getLastEnsureResolutionSource(toolId) === "path" ? "path" : "cache";
}
function emitCompensatingAvailableRow(cwd, toolId, installStartedAt, installedPath, latchKeys) {
  if (hasCorrectedAvailability(cwd, toolId))
    return;
  const correctsLatchedRow = hasLatchedUnavailable(cwd, latchKeys);
  if (correctsLatchedRow) {
    noteAvailabilityCorrected(cwd, toolId);
    clearLatchedUnavailable(cwd, ...latchKeys);
  }
  const attempt = getInstallAttempt(toolId);
  const installEvidence = describeInstallAttempt(attempt);
  const evidence = {
    ...installEvidence,
    binary: path2.basename(installedPath),
    source: sourceTagForToolId(toolId),
    // Set alongside any non-"succeeded" outcome: the path is truthy but
    // nothing ran this call, so it came from an already-known-good answer
    // rather than a fresh attempt (#1612 review F2).
    ...installEvidence.install !== "succeeded" && {
      resolved: resolvedTagForAttempt(toolId, attempt)
    },
    // The whole point of the memo split, on the record: a reader can tell a
    // row that cleared a latched `unavailable` from one that corrected
    // nothing, without re-deriving it from the surrounding rows (#1674
    // review F4).
    correctsLatchedRow
  };
  logAvailabilityDecision({
    tool: toolId,
    verdict: "available",
    outcome: "success",
    cause: "ok",
    elapsedMs: Date.now() - installStartedAt,
    // `checker.reset()`/a fresh probe just cleared whatever cache stood
    // behind this call, so nothing is actually held pinned the instant
    // this row is written — the very next probe starts fresh
    // (#1612 review F3). Writing `true` here would claim a durability
    // this call doesn't have.
    latched: false,
    classifiedBy: "caller",
    evidence
  }, cwd);
}
function resetDispatchAvailabilityState() {
  installAttemptsByCwd.clear();
  resolveInstallInFlightByCwd.clear();
  correctedAvailabilityByCwd.clear();
  latchedUnavailableByCwd.clear();
  managedBinaryVerdicts.clear();
  managedVerifyInFlight.clear();
  resetPathWalkMemo();
  availabilityGeneration.bump();
  checkerProbeFlights.clear();
  cwdProbeFlights.clear();
}
function createAvailabilityChecker(command, windowsExt = "", versionArgs = ["--version"], options = {}) {
  const cacheByCwd = new PathKeyedMap(normalizeEphemeralMapKey);
  const inFlightByCwd = new PathKeyedMap(normalizeEphemeralMapKey);
  let checkerGeneration = availabilityGeneration.current();
  let checkerFlightGeneration = 0;
  const pathFirst = options.order === "path-first";
  const allowProjectLocal = options.allowProjectLocal !== false;
  const pathRung = () => ({ path: command, rung: "path" });
  const projectRung = (cwd) => findLocalBinAt(command, cwd, {
    windowsExt,
    binDirs: options.projectBinDirs ?? VENV_BIN_DIRS,
    binDirWindowsExt: options.projectBinDirWindowsExt
  });
  const findCommand = options.pathOnly ? async () => pathRung() : pathFirst ? async (cwd) => {
    const project = allowProjectLocal ? localBinPath(projectRung(cwd)) : void 0;
    return project ? { path: project, rung: "venv" } : pathRung();
  } : createVenvFinder(command, windowsExt, versionArgs, allowProjectLocal, options.projectBinDirs, options.projectBinDirWindowsExt);
  const findBeyondProject = createVenvFinder(command, windowsExt, versionArgs, false);
  async function nextRung(from, cwd) {
    if (!pathFirst)
      return from === "venv" ? findBeyondProject(cwd) : null;
    if (from === "venv")
      return pathRung();
    if (from === "path")
      return findManagedRung(command, versionArgs);
    return null;
  }
  function ensureCurrentGeneration() {
    if (checkerGeneration === availabilityGeneration.current())
      return;
    cacheByCwd.clear();
    inFlightByCwd.clear();
    checkerGeneration = availabilityGeneration.current();
    checkerFlightGeneration++;
  }
  const reset = () => {
    cacheByCwd.clear();
    inFlightByCwd.clear();
    checkerGeneration = availabilityGeneration.current();
    checkerFlightGeneration++;
  };
  function getCache(cwd) {
    ensureCurrentGeneration();
    const key = path2.resolve(cwd || process.cwd());
    const existing = cacheByCwd.get(key);
    if (existing)
      return existing;
    const created = {
      latch: createAvailabilityLatch(),
      command: null,
      elapsedMs: 0
    };
    cacheByCwd.set(key, created);
    return created;
  }
  function noteDecision(cache, resolvedCwd, verdict, publishes) {
    let retryAfterMs;
    if (publishes) {
      cache.elapsedMs = verdict.elapsedMs;
      cache.rejectedOutput = verdict.available ? void 0 : verdict.rejectedOutput;
      if (verdict.available) {
        if (verdict.command !== void 0)
          cache.command = verdict.command;
        cache.latch.noteAvailable(verdict.cause);
      } else {
        cache.command = null;
        const delay = cache.latch.noteUnavailable(verdict.outcome, verdict.cause);
        if (delay > 0)
          retryAfterMs = delay;
      }
    }
    const latched = publishes && (verdict.available || isLatchingOutcome(verdict.outcome));
    if (publishes) {
      if (!verdict.available && latched) {
        noteLatchedUnavailable(resolvedCwd, command);
      } else if (verdict.available) {
        clearLatchedUnavailable(resolvedCwd, ...latchKeysFor(command));
      }
    }
    logAvailabilityDecision({
      tool: command,
      verdict: verdict.available ? "available" : "unavailable",
      outcome: verdict.outcome,
      cause: verdict.cause,
      elapsedMs: verdict.elapsedMs,
      latched,
      // Every caller passes this (#2209); a direct key, not a conditional
      // spread, keeps it visible to the call-shaped classifiedBy sweep.
      classifiedBy: verdict.classifiedBy,
      ...verdict.evidence !== void 0 && { evidence: verdict.evidence },
      ...verdict.hostStallMs !== void 0 && {
        hostStallMs: verdict.hostStallMs
      },
      ...retryAfterMs !== void 0 && { retryAfterMs },
      budgetMs: options.probeTimeout ?? 5e3
    }, resolvedCwd);
  }
  async function isAvailableAsync(cwd) {
    ensureCurrentGeneration();
    const resolvedCwd = cwd || process.cwd();
    const cache = getCache(resolvedCwd);
    const answer = cache.latch.read();
    if (answer === false)
      return false;
    if (answer === true) {
      if (cache.command && await isSpawnableCommand(cache.command)) {
        return true;
      }
      cache.latch.reset();
      cache.command = null;
    }
    const key = path2.resolve(resolvedCwd);
    const trustGeneration = getProjectTrustGeneration();
    const existing = inFlightByCwd.get(key);
    if (existing?.trustGeneration === trustGeneration)
      return existing.promise;
    if (existing)
      cache.latch.reset();
    const promiseGeneration = checkerGeneration;
    let promise;
    const note = (verdict) => noteDecision(cache, resolvedCwd, verdict, inFlightByCwd.get(key)?.promise === promise);
    promise = (async () => {
      const fastPath = await options.fastPath?.();
      if (fastPath) {
        note({
          available: true,
          command: fastPath,
          outcome: "success",
          cause: "fast-path",
          elapsedMs: 0,
          // Caller-asserted, and justifiably: an on-disk shim IS the tool, so
          // there is no spawn to derive anything from (#1500).
          classifiedBy: "caller"
        });
        return true;
      }
      try {
        const cwdStat = await fs2.promises.stat(resolvedCwd);
        if (!cwdStat.isDirectory()) {
          note({
            available: false,
            outcome: "non-installable",
            cause: "bad-cwd",
            elapsedMs: 0,
            // The workspace is gone. Asserted from a stat, not a probe, and it
            // must never read as "the tool is missing" (#1500).
            classifiedBy: "caller"
          });
          return false;
        }
      } catch {
        note({
          available: false,
          outcome: "non-installable",
          cause: "bad-cwd",
          elapsedMs: 0,
          classifiedBy: "caller"
        });
        return false;
      }
      const resolveStartedAt = Date.now();
      let resolution = await findCommand(resolvedCwd);
      let resolveMs = Date.now() - resolveStartedAt;
      for (; ; ) {
        const cmd = resolution.path;
        if (isInSpawnTimeoutCooldown(cmd)) {
          note({
            available: false,
            outcome: "transient",
            cause: "probe-timeout",
            elapsedMs: 0,
            classifiedBy: "caller",
            evidence: {
              command: cmd,
              status: null
            }
          });
          return false;
        }
        const env = await options.environment?.(resolvedCwd);
        const stallSampler = startHostStallSampler();
        const startedAt = Date.now();
        let result;
        let hostStallMs;
        let probeJoined = false;
        try {
          const shared = checkerProbeFlights.run(`checker:${command}|${versionArgs.join("|")}|${key}|${trustGeneration}|${checkerFlightGeneration}|${windowsExt}|${cmd}|${JSON.stringify(Object.entries(env ?? {}).sort(([a], [b]) => compareOrdinal(a, b)))}`, () => (
            // A bare PATH-only probe goes through the cwd-less probe seam
            // (#2894): nothing it answers is read out of a project.
            options.pathOnly ? probeToolAsync(cmd, versionArgs, {
              timeout: options.probeTimeout ?? 5e3,
              ...env !== void 0 && { env },
              input: ""
            }) : safeSpawnAsync(cmd, versionArgs, {
              timeout: options.probeTimeout ?? 5e3,
              cwd: resolvedCwd,
              env,
              input: ""
            })
          ));
          probeJoined = shared.joined;
          result = await shared.promise;
        } finally {
          hostStallMs = stallSampler.stop();
        }
        const elapsedMs = Date.now() - startedAt;
        recordAvailabilityProbeOverrun(command, resolvedCwd, elapsedMs, options.probeTimeout ?? 5e3, result.failure);
        if (!result.error && result.status === 0) {
          note({
            available: true,
            command: cmd,
            outcome: "success",
            cause: "ok",
            elapsedMs,
            hostStallMs,
            classifiedBy: probeJoined ? "joined" : "probe",
            evidence: {
              ...describeProbeEvidence(result),
              ...describeManagedResolution(command, resolution),
              resolveMs
            }
          });
          return true;
        }
        const { outcome, cause, evidence } = classifyProbeFailure(result, {
          hostStallMs,
          unclassifiedFailureOutcome: options.unclassifiedFailureOutcome
        });
        if (isLatchingOutcome(outcome)) {
          const fallStartedAt = Date.now();
          const next = await nextRung(resolution.rung, resolvedCwd);
          resolveMs += Date.now() - fallStartedAt;
          if (next) {
            resolution = next;
            continue;
          }
        }
        if (result.spawnFailure?.kind === "tool-not-found")
          resetPathWalkMemo();
        note({
          available: false,
          outcome,
          cause,
          elapsedMs,
          hostStallMs,
          classifiedBy: probeJoined ? "joined" : "probe",
          evidence,
          ...cause === "probe-rejected" && {
            rejectedOutput: (result.stderr || result.stdout || "").slice(-REJECTED_OUTPUT_CHARS)
          }
        });
        return false;
      }
    })().finally(() => {
      if (checkerGeneration === promiseGeneration && inFlightByCwd.get(key)?.promise === promise) {
        inFlightByCwd.delete(key);
      }
    });
    inFlightByCwd.set(key, { trustGeneration, promise });
    return promise;
  }
  function getCommand(cwd) {
    ensureCurrentGeneration();
    const cache = getCache(cwd || process.cwd());
    return cache.command;
  }
  function getOutcome(cwd) {
    ensureCurrentGeneration();
    return getCache(cwd || process.cwd()).latch.getOutcome();
  }
  function getVerdict(cwd) {
    ensureCurrentGeneration();
    const { latch, elapsedMs, rejectedOutput } = getCache(cwd || process.cwd());
    const outcome = latch.getOutcome();
    return {
      outcome,
      cause: latch.getCause(),
      elapsedMs,
      latched: outcome === null || isLatchingOutcome(outcome),
      retryAtMs: latch.getRetryAtMs(),
      ...rejectedOutput !== void 0 && { rejectedOutput }
    };
  }
  function projectBinaryRefused(cwd) {
    return !options.pathOnly && allowProjectLocal && isLocalBinTrustRefusal(projectRung(cwd));
  }
  return {
    isAvailableAsync,
    getCommand,
    getOutcome,
    getVerdict,
    projectBinaryRefused,
    reset
  };
}
var cwdProbeFlights = createAvailabilityProbeFlight({
  generation: getDispatchAvailabilityGeneration
});
function createCwdCachedProbe(probe, options) {
  const latchByCwd = new PathKeyedMap(normalizeEphemeralMapKey);
  const inFlightByCwd = new PathKeyedMap(normalizeEphemeralMapKey);
  let probeGeneration = availabilityGeneration.current();
  function clear() {
    latchByCwd.clear();
    inFlightByCwd.clear();
  }
  function ensureCurrentGeneration() {
    if (probeGeneration === availabilityGeneration.current())
      return;
    clear();
    probeGeneration = availabilityGeneration.current();
  }
  function latchFor(key) {
    const existing = latchByCwd.get(key);
    if (existing)
      return existing;
    const created = createAvailabilityLatch();
    latchByCwd.set(key, created);
    return created;
  }
  function note(latch, key, verdict) {
    let retryAfterMs;
    if (verdict.available) {
      latch.noteAvailable(verdict.cause);
    } else {
      const delay = latch.noteUnavailable(verdict.outcome, verdict.cause);
      if (delay > 0)
        retryAfterMs = delay;
    }
    const latched = verdict.available || isLatchingOutcome(verdict.outcome);
    if (!verdict.available && latched) {
      noteLatchedUnavailable(key, options.tool);
    } else if (verdict.available) {
      clearLatchedUnavailable(key, ...latchKeysFor(options.tool));
    }
    logAvailabilityDecision({
      tool: options.tool,
      verdict: verdict.available ? "available" : "unavailable",
      outcome: verdict.outcome,
      cause: verdict.cause,
      elapsedMs: verdict.elapsedMs,
      latched,
      hostStallMs: verdict.hostStallMs,
      ...retryAfterMs !== void 0 && { retryAfterMs },
      ...options.budgetMs !== void 0 && { budgetMs: options.budgetMs },
      // Every verdict here is derived from the probe this seam just ran.
      classifiedBy: verdict.classifiedBy ?? "probe",
      ...verdict.evidence !== void 0 && { evidence: verdict.evidence }
    }, key);
  }
  const run = (cwd) => {
    ensureCurrentGeneration();
    const key = path2.resolve(cwd || process.cwd());
    const latch = latchFor(key);
    const memo = latch.read();
    if (memo !== null)
      return Promise.resolve(memo);
    const existing = inFlightByCwd.get(key);
    if (existing)
      return existing;
    const promiseGeneration = probeGeneration;
    let promise;
    promise = (async () => {
      const stallSampler = startHostStallSampler();
      const startedAt = Date.now();
      let result;
      let thrown;
      let probeJoined = false;
      try {
        const shared = cwdProbeFlights.run(`cwd:${options.tool}|${options.flightKeyComponent ?? ""}|${key}`, () => probe(key));
        probeJoined = shared.joined;
        result = await shared.promise;
      } catch (error) {
        thrown = error;
      }
      const hostStallMs = stallSampler.stop();
      const elapsedMs = Date.now() - startedAt;
      const shape = result ?? {
        error: thrown instanceof Error ? thrown : new Error(String(thrown))
      };
      recordAvailabilityProbeOverrun(options.tool, key, elapsedMs, options.budgetMs, shape.failure);
      if (result && !result.error && result.status === 0) {
        note(latch, key, {
          available: true,
          outcome: "success",
          cause: "ok",
          elapsedMs,
          hostStallMs,
          classifiedBy: probeJoined ? "joined" : "probe",
          evidence: describeProbeEvidence(result, options.tool)
        });
        return true;
      }
      const { outcome, cause, evidence } = classifyProbeFailure(shape, {
        hostStallMs,
        command: options.tool,
        unclassifiedFailureOutcome: options.unclassifiedFailureOutcome
      });
      note(latch, key, {
        available: false,
        outcome,
        cause,
        elapsedMs,
        hostStallMs,
        classifiedBy: probeJoined ? "joined" : "probe",
        evidence
      });
      return false;
    })().finally(() => {
      if (probeGeneration === promiseGeneration && inFlightByCwd.get(key) === promise) {
        inFlightByCwd.delete(key);
      }
    });
    inFlightByCwd.set(key, promise);
    return promise;
  };
  const cached = run;
  cached.getVerdict = (cwd) => {
    ensureCurrentGeneration();
    const latch = latchFor(path2.resolve(cwd || process.cwd()));
    const outcome = latch.getOutcome();
    return {
      outcome,
      cause: latch.getCause(),
      elapsedMs: 0,
      // Read the OUTCOME, never `read()`: `read()` answers `null` both for a
      // cwd that was never probed and for a transient verdict whose cooldown
      // expired, and `!== false` turned both of those into `latched: true` —
      // the opposite of the truth in the expired case.
      latched: outcome !== null && isLatchingOutcome(outcome),
      retryAtMs: latch.getRetryAtMs()
    };
  };
  cached.reset = () => {
    clear();
    probeGeneration = availabilityGeneration.current();
  };
  return cached;
}
function resolveNodeToolCommand(cwd, toolName, windowsExt = ".cmd") {
  const local = localBinPath(findLocalBinAt(toolName, cwd, { windowsExt }));
  if (local)
    return local;
  return toolName;
}
function resolveToolCommand(cwd, toolId) {
  const spec = getToolCommandSpec(toolId);
  if (!spec)
    return null;
  return resolveNodeToolCommand(cwd, spec.command, spec.windowsExt ?? ".cmd");
}
function resolveVendorToolCommand(cwd, toolName, windowsExt = ".bat") {
  return findLocalBinUpwards(toolName, cwd, {
    windowsExt,
    binDirs: VENDOR_BIN_DIRS
  }) ?? null;
}
var toolBinaryCheckers = /* @__PURE__ */ new Map();
function toolBinaryChecker(toolId, order) {
  const key = `${toolId}|${order}`;
  const existing = toolBinaryCheckers.get(key);
  if (existing)
    return existing;
  const spec = getToolCommandSpec(toolId);
  if (!spec)
    return null;
  const checker = createAvailabilityChecker(spec.command, spec.windowsExt ?? "", spec.versionArgs ?? ["--version"], {
    projectBinDirs: [...VENV_BIN_DIRS, ...NODE_MODULES_BIN_DIRS],
    projectBinDirWindowsExt: PROJECT_BIN_DIR_WINDOWS_EXT,
    ...spec.probeTimeoutMs !== void 0 && {
      probeTimeout: spec.probeTimeoutMs
    },
    ...order === "path-only" ? { pathOnly: true } : { order }
  });
  toolBinaryCheckers.set(key, checker);
  return checker;
}
async function resolveToolCommandWithInstallFallback(cwd, toolId) {
  const checker = toolBinaryChecker(toolId, "managed-first");
  if (!checker)
    return null;
  return resolveAvailableOrInstall(checker, getToolCommandSpec(toolId)?.managedToolId ?? toolId, cwd);
}
async function toolOnPath(toolId) {
  const checker = toolBinaryChecker(toolId, "path-only");
  if (!checker)
    return false;
  const trustGeneration = getProjectTrustGeneration();
  const onPath = await checker.isAvailableAsync();
  if (getProjectTrustGeneration() !== trustGeneration)
    return void 0;
  if (onPath)
    return true;
  return checker.getOutcome() === "transient" ? void 0 : false;
}
var UNPROBED_VERDICT = {
  outcome: null,
  cause: null,
  elapsedMs: 0,
  latched: false,
  retryAtMs: 0
};
function toolBinaryVerdict(toolId, cwd) {
  return toolBinaryChecker(toolId, "managed-first")?.getVerdict(cwd) ?? UNPROBED_VERDICT;
}
async function resolveInstalledToolCommand(cwd, toolId) {
  const checker = toolBinaryChecker(toolId, "path-first");
  if (!checker)
    return { command: null };
  if (await checker.isAvailableAsync(cwd)) {
    return { command: checker.getCommand(cwd) };
  }
  const { cause, rejectedOutput } = checker.getVerdict(cwd);
  return cause === "probe-rejected" ? { command: null, rejected: rejectedOutput ?? "" } : { command: null };
}
async function resolveRubocopCommand(form, cwd) {
  if (form.cmd === "bundle") {
    const bundle = await resolveToolCommandWithInstallFallback(cwd, "bundle");
    if (bundle)
      return { cmd: bundle, args: form.args };
  }
  const cmd = await resolveToolCommandWithInstallFallback(cwd, "rubocop");
  return cmd ? { cmd, args: [] } : null;
}
async function resolveAvailableOrInstallUnshared(checker, toolId, cwd) {
  const available = await checker.isAvailableAsync(cwd);
  if (available) {
    return checker.getCommand(cwd);
  }
  if (checker.getOutcome?.(cwd) !== "missing")
    return null;
  if (!shouldAutoInstallTool(toolId))
    return null;
  const state = installStateFor(cwd, toolId);
  if (state.suppressed) {
    return null;
  }
  const installStartedAt = Date.now();
  const installed = await ensureTool(toolId);
  if (installed) {
    noteInstallSuccess(toolId, cwd);
    checker.reset?.();
    noteLatchedUnavailable(cwd, toolId);
    emitCompensatingAvailableRow(cwd, toolId, installStartedAt, installed, latchKeysFor(toolId, checker.getCommand(cwd) ?? void 0));
    return installed;
  }
  noteInstallFailure(toolId, cwd);
  return null;
}
function resolveAvailableOrInstall(checker, toolId, cwd) {
  const key = normalizeEphemeralMapKey(cwd);
  let byTool = resolveInstallInFlightByCwd.get(key);
  if (!byTool) {
    byTool = /* @__PURE__ */ new Map();
    resolveInstallInFlightByCwd.set(key, byTool);
  }
  const existing = byTool.get(toolId);
  if (existing)
    return existing;
  const generation = availabilityGeneration.capture();
  const promise = resolveAvailableOrInstallUnshared(checker, toolId, cwd).finally(() => {
    generation.guardedWrite(`${toolId}@${key}`, () => {
      const current = resolveInstallInFlightByCwd.get(key);
      if (current?.get(toolId) === promise) {
        current.delete(toolId);
        if (current.size === 0)
          resolveInstallInFlightByCwd.delete(key);
      }
    });
  });
  byTool.set(toolId, promise);
  return promise;
}
async function resolveLocalFirstAsync(toolName, cwd, windowsExt = ".cmd") {
  const local = localBinPath(findLocalBinAt(toolName, cwd, { windowsExt }));
  if (local)
    return { cmd: local, args: [] };
  const globalBin = await findGlobalBinary(toolName, windowsExt);
  if (globalBin)
    return { cmd: globalBin, args: [] };
  const globalCheck = await probeToolAsync(toolName, ["--version"], {
    timeout: 3e3
  });
  if (!globalCheck.error && globalCheck.status === 0) {
    return { cmd: toolName, args: [] };
  }
  return { cmd: "npx", args: ["--no", toolName] };
}
function resolveRunnerCwd(ctx, tool) {
  return resolveToolCwd("runner", tool, ctx.filePath, ctx).cwd;
}

export {
  OXFMT_SUPPORTED_EXTENSIONS,
  getFormatterPolicyForFile,
  getSmartDefaultFormatterName,
  getAutoInstallToolIdForFormatter,
  getAutofixCapability,
  getLinterPolicyForCwd,
  hasNearestPackageJsonDependency,
  hasOxfmtSvelteConfig,
  markdownlintConfigArgs,
  optionSafeTargetArg,
  ruffConfigArgs,
  biomeConfigArgs,
  stripGradleCommentsAndStrings,
  gradleBlockRanges,
  hasKtlintConfig,
  hasGradleKtlintPlugin,
  hasKtfmtConfig,
  findCompiledClassesDir,
  getRubocopCommand,
  getJstsLintPolicyForCwd,
  toolAbsentSkip,
  lspPrimaryCoversFile,
  coveringLaneAvailable,
  findManagedNodeToolBinary,
  resolveAdoptedRootCommand,
  createVenvFinder,
  resolveManagedToolClient,
  getManagedToolEnvironment,
  discoverManagedTool,
  getDispatchAvailabilityGeneration,
  recordAvailabilityProbeOverrun,
  resetDispatchAvailabilityState,
  createAvailabilityChecker,
  createCwdCachedProbe,
  resolveNodeToolCommand,
  resolveToolCommand,
  resolveVendorToolCommand,
  resolveToolCommandWithInstallFallback,
  toolOnPath,
  toolBinaryVerdict,
  resolveInstalledToolCommand,
  resolveRubocopCommand,
  resolveAvailableOrInstall,
  resolveLocalFirstAsync,
  resolveRunnerCwd
};
