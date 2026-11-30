import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  EXCLUDED_DIRS,
  getExcludedDirGlobs,
  listNestedLinkedWorktreeRoots
} from "./chunk-ORZ3NNEW.js";
import {
  escapeRegExp
} from "./chunk-YTQRWSZF.js";
import {
  realpathOrResolve,
  relativeInside
} from "./chunk-MNZQVSCT.js";

// dist/clients/scratch-tree-policy.js
import { relative, resolve } from "node:path";
function nestedWorktreeOffsets(cwd) {
  const base = realpathOrResolve(cwd);
  return listNestedLinkedWorktreeRoots(cwd).map((root) => relative(base, root));
}
function literalExcludedDirNames() {
  return EXCLUDED_DIRS.filter((name) => !name.includes("*") && !name.includes("?"));
}
function getScratchTreeGlobPatterns() {
  return getExcludedDirGlobs();
}
function getScratchTreeDirNames() {
  return literalExcludedDirNames();
}
function escapeFnmatchLiteral(text) {
  return text.replace(/[*?[]/g, (ch) => `[${ch}]`);
}
function getScratchTreeFnmatchPatterns(root, extraDirNames = []) {
  const prefix = escapeFnmatchLiteral(realpathOrResolve(root)).replace(/,/g, "?").replace(/[/\\]+$/, "");
  return [...literalExcludedDirNames(), ...extraDirNames].flatMap((name) => [
    `${prefix}/${name}/*`,
    `${prefix}/*/${name}/*`
  ]);
}
var SECRETS_LANE_SCRATCH_DIR_NAMES = [
  // pi-ecosystem / coding-agent data + cache directories.
  ".pi",
  // The same agent's rebranded config dir (#3112) — pi's config-dir name is
  // `pkg.piConfig?.configDir || ".pi"`, so `.omp/agent/sessions` is the very
  // history `.pi/agent/sessions` holds. Without it the secrets lane READS a
  // project-local session history and can report a key a user pasted into a
  // transcript as a blocking first-party leak.
  ".omp",
  ".pi-lens",
  ".claude",
  ".codex",
  ".agents",
  ".worktrees",
  ".rescue",
  ".gstack",
  ".superpowers",
  ".guardrails",
  ".playwright-cli",
  ".playwright-mcp",
  // git's own internal object storage — binary/compressed, not readable
  // source; a byte-regex scan of it produces garbage, not real findings.
  ".git",
  // Vendored/installed npm packages — third-party noise, not a first-party
  // leak surface (unlike `vendor`/`third_party`, which are vendored SOURCE
  // a project can carry an upstream leak in and stays in scope).
  "node_modules",
  // Generic build/package-manager CACHES — regenerated from source on every
  // build/install, never a place a human commits a credential on purpose.
  // Deliberately excludes build OUTPUT (`dist`/`build`/`out`/`target`/
  // `coverage`) — a bundler/compiler CAN bake a real secret into output.
  ".turbo",
  ".cache",
  ".parcel-cache",
  ".svelte-kit",
  ".nuxt",
  ".yarn",
  ".pnpm-store",
  ".gradle",
  ".next",
  ".ruff_cache",
  ".tox",
  ".pytest_cache",
  "venv",
  ".venv",
  "__pycache__"
];
function rootPathRegexSource(root) {
  const segments = resolve(root).split(/[/\\]/);
  while (segments.length > 1 && segments[segments.length - 1] === "") {
    segments.pop();
  }
  return segments.map(escapeRegExp).join("[/\\\\]");
}
function getSecretsLaneAllowlistPaths(root) {
  const anchor = rootPathRegexSource(root);
  return SECRETS_LANE_SCRATCH_DIR_NAMES.map((name) => {
    const escaped = escapeRegExp(name);
    return `^${anchor}[/\\\\](?:.*[/\\\\])?${escaped}(?:[/\\\\].*)?$`;
  });
}
function isUnderSecretsLaneScratchTree(file, root) {
  const absolute = resolve(root, file);
  const rel = relativeInside(root, absolute) ?? relativeInside(realpathOrResolve(root), realpathOrResolve(absolute));
  if (rel === void 0)
    return false;
  const names = new Set(SECRETS_LANE_SCRATCH_DIR_NAMES.map((n) => n.toLowerCase()));
  return rel.split("/").filter(Boolean).some((segment) => names.has(segment.toLowerCase()));
}

export {
  nestedWorktreeOffsets,
  getScratchTreeGlobPatterns,
  getScratchTreeDirNames,
  escapeFnmatchLiteral,
  getScratchTreeFnmatchPatterns,
  rootPathRegexSource,
  getSecretsLaneAllowlistPaths,
  isUnderSecretsLaneScratchTree
};
