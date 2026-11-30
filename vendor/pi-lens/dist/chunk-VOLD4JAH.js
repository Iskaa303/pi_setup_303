import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  hasTomlTable,
  normalizeToml
} from "./chunk-O7DDJSJ7.js";
import {
  rootMarkersForFile
} from "./chunk-AZ6PKBA7.js";
import {
  readJsonCache
} from "./chunk-TQWRH25U.js";
import {
  createGenerationMap,
  createGenerationSource,
  isUntrustedProjectPath,
  recordProjectCommandRefusal
} from "./chunk-ORZ3NNEW.js";
import {
  getDegradationLedgerGeneration,
  logExtension,
  recordDegradationOnce
} from "./chunk-YTQRWSZF.js";
import {
  isRealGitMarker,
  isUnderDir,
  isWindowsPath,
  nameMatchesMarkerGlob,
  normalizeEphemeralMapKey,
  pathsEqual,
  realpathOrResolve,
  toPosix,
  walkUpDirs
} from "./chunk-MNZQVSCT.js";

// dist/clients/tool-config-presence.js
import * as fs2 from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

// dist/clients/dispatch/runners/utils.js
import * as fs from "node:fs";
function readFileContent(filePath) {
  try {
    return fs.readFileSync(filePath, "utf-8");
  } catch {
    return void 0;
  }
}

// dist/clients/tool-config-presence.js
var TOOL_CONFIG_SPECS = {
  detekt: {
    files: [
      "detekt.yml",
      ".detekt.yml",
      path.join("config", "detekt", "detekt.yml"),
      path.join("detekt", "detekt.yml")
    ]
  },
  // tflint ships built-in rules and runs without config, so `.tflint.hcl` is
  // the project electing it, not a prerequisite. It resolves config from its
  // own working directory and never walks parents, so the runner hands the
  // found file over with `--config`.
  tflint: { files: [".tflint.hcl"] },
  black: {
    tomlTables: [{ file: "pyproject.toml", table: String.raw`tool\.black` }],
    dependency: { names: ["black"], files: ["requirements.txt", "Pipfile"] }
  },
  // Ruff ignores a `pyproject.toml` without `[tool.ruff]` (measured, see
  // `python-environment.ts`), so the table is the evidence.
  ruff: {
    files: ["ruff.toml", ".ruff.toml"],
    tomlTables: [{ file: "pyproject.toml", table: String.raw`tool\.ruff` }]
  },
  sqlfluff: {
    files: [".sqlfluff"],
    tomlTables: [{ file: "pyproject.toml", table: String.raw`tool\.sqlfluff` }],
    iniSections: [
      { file: "setup.cfg", section: "sqlfluff" },
      { file: "tox.ini", section: "sqlfluff" }
    ],
    dependency: {
      names: ["sqlfluff"],
      files: ["requirements.txt", "Pipfile", "pyproject.toml"]
    }
  },
  yamllint: {
    files: [".yamllint", ".yamllint.yml", ".yamllint.yaml"],
    tomlTables: [{ file: "pyproject.toml", table: String.raw`tool\.yamllint` }],
    iniSections: [
      { file: "setup.cfg", section: "yamllint" },
      { file: "tox.ini", section: "yamllint" }
    ],
    dependency: {
      names: ["yamllint"],
      files: ["requirements.txt", "Pipfile", "pyproject.toml"]
    }
  },
  mypy: {
    files: ["mypy.ini", ".mypy.ini"],
    tomlTables: [{ file: "pyproject.toml", table: String.raw`tool\.mypy` }],
    iniSections: [{ file: "setup.cfg", section: "mypy" }]
  },
  // The Mix project descriptor, the evidence credo and `mix compile` need.
  mix: { files: ["mix.exs"], exactDir: true },
  // shfmt's only config source, and the formatters' indentation opt-out.
  editorconfig: { files: [".editorconfig"] },
  // Flat configs resolve like ESLint itself: every ancestor, past an
  // intermediate package.json (#3017, shape 39); the legacy forms keep the
  // per-package boundary.
  eslint: {
    files: [
      "eslint.config.js",
      "eslint.config.mjs",
      "eslint.config.cjs",
      "eslint.config.ts",
      "eslint.config.mts",
      "eslint.config.cts"
    ],
    withinNearestPackage: {
      files: [
        ".eslintrc",
        ".eslintrc.js",
        ".eslintrc.cjs",
        ".eslintrc.json",
        ".eslintrc.yaml",
        ".eslintrc.yml"
      ],
      jsonFields: [{ file: "package.json", field: "eslintConfig" }]
    }
  },
  // `biome.jsonc` is probed first, so it wins where both names sit in one
  // directory. No caller reads the biome match's file; presence is the answer.
  biome: { files: ["biome.jsonc", "biome.json"] },
  stylelint: {
    files: [
      ".stylelintrc",
      ".stylelintrc.json",
      ".stylelintrc.jsonc",
      ".stylelintrc.yaml",
      ".stylelintrc.yml",
      ".stylelintrc.js",
      ".stylelintrc.cjs",
      "stylelint.config.js",
      "stylelint.config.cjs",
      "stylelint.config.mjs"
    ],
    jsonFields: [{ file: "package.json", field: "stylelint" }]
  },
  markdownlint: {
    files: [
      // markdownlint-cli2's built-in config names (keep in sync with the
      // installed CLI's supported configuration file names).
      ".markdownlint-cli2.jsonc",
      ".markdownlint-cli2.yaml",
      ".markdownlint-cli2.yml",
      ".markdownlint-cli2.cjs",
      ".markdownlint-cli2.mjs",
      ".markdownlint.jsonc",
      ".markdownlint.json",
      ".markdownlint.yaml",
      ".markdownlint.yml",
      ".markdownlint.cjs",
      ".markdownlint.mjs",
      // The legacy name, retained for existing policy behaviour even though
      // current markdownlint-cli2 versions do not prefer it.
      ".markdownlintrc"
    ]
  },
  "golangci-lint": {
    files: [
      ".golangci.yml",
      ".golangci.yaml",
      ".golangci.toml",
      ".golangci.json"
    ]
  },
  phpstan: {
    files: ["phpstan.neon", "phpstan.neon.dist", "phpstan.dist.neon"]
  },
  // Vite+ (oxfmt / oxlint through `vp`): its own file, the package as a
  // dependency, or a Vite config importing it.
  vitePlus: {
    files: ["vite-plus.json"],
    dependency: {
      names: ["vite-plus", "@voidzero-dev/vite-plus-core"],
      files: ["package.json"]
    },
    sourceImports: {
      files: [
        "vite.config.ts",
        "vite.config.mts",
        "vite.config.cts",
        "vite.config.js",
        "vite.config.mjs",
        "vite.config.cjs"
      ],
      // The core package is Vite+ too: master matched it by substring.
      modules: ["vite-plus", "@voidzero-dev/vite-plus-core"]
    }
  },
  // SpotBugs and javac ask whether a Maven/Gradle descriptor is in scope.
  javaBuild: {
    files: [
      "pom.xml",
      "build.gradle",
      "build.gradle.kts",
      "settings.gradle",
      "settings.gradle.kts"
    ]
  },
  vale: { files: [".vale.ini"] },
  shellcheck: { files: [".shellcheckrc"] },
  prettier: {
    files: [
      ".prettierrc",
      ".prettierrc.json",
      ".prettierrc.yml",
      ".prettierrc.yaml",
      ".prettierrc.js",
      ".prettierrc.cjs",
      ".prettierrc.mjs",
      "prettier.config.js",
      "prettier.config.cjs",
      "prettier.config.mjs",
      "prettier.config.ts"
    ],
    // The key being there is the election, even as `false` or `null`.
    jsonFields: [{ file: "package.json", field: "prettier", anyValue: true }]
  },
  rubocop: {
    files: [".rubocop.yml", ".rubocop.yaml"],
    dependency: { names: ["rubocop"], files: ["Gemfile"] }
  },
  // `standard` is the gem standardrb ships as.
  standardrb: { dependency: { names: ["standard"], files: ["Gemfile"] } },
  // The published package is `oxfmt`; the scoped name does not exist on npm,
  // and stays for forward-compat.
  oxfmt: {
    files: ["oxfmt.toml", ".oxfmtrc.json"],
    dependency: {
      names: ["oxfmt", "@oxc-project/oxfmt"],
      files: ["package.json"]
    },
    also: ["vitePlus"]
  },
  // Per https://oxc.rs/docs/guide/usage/linter/config.html, oxlint
  // auto-discovers these names (`oxlint.json` is the legacy one). Nearest
  // config by location, so a package.json never bounds the walk (#3017).
  oxlint: {
    files: [
      ".oxlintrc.json",
      ".oxlintrc.jsonc",
      "oxlint.json",
      "oxlint.config.ts",
      "oxlint.config.mts"
    ],
    also: ["vitePlus"]
  },
  "clang-format": { files: [".clang-format", "_clang-format"] },
  "php-cs-fixer": { files: [".php-cs-fixer.php", ".php-cs-fixer.dist.php"] },
  stylua: { files: ["stylua.toml", ".stylua.toml"] },
  ocamlformat: { files: [".ocamlformat"] },
  // google-java-format has no config file of its own: `.editorconfig` is the
  // common Java project signal, `.google-java-format` the explicit marker.
  "google-java-format": { files: [".google-java-format", ".editorconfig"] },
  cljfmt: { files: [".cljfmt.edn", "cljfmt.edn", ".cljfmt"] },
  "cmake-format": {
    files: [
      ".cmake-format",
      ".cmake-format.yaml",
      ".cmake-format.yml",
      ".cmake-format.json",
      ".cmake-format.py",
      "cmake-format.yaml",
      "cmake-format.yml"
    ]
  },
  // The settings file `Invoke-Formatter -Settings` takes (#1572); the runner
  // hands the found file over, so the hit's `file` is the path.
  psscriptanalyzer: {
    files: ["PSScriptAnalyzerSettings.psd1", "ScriptAnalyzerSettings.psd1"]
  },
  csharpier: {
    files: [
      ".csharpierrc",
      ".csharpierrc.json",
      ".csharpierrc.yaml",
      ".csharpierrc.yml"
    ]
  },
  // Ormolu has no general settings file; `.ormolu` carries fixity declarations.
  ormolu: { files: [".ormolu"] },
  taplo: { files: ["taplo.toml", ".taplo.toml"] },
  // `terraform fmt` is unconfigurable; `.terraform.lock.hcl` (written only by
  // `terraform init`) marks a directory the user set up as a Terraform root.
  terraform: { files: [".terraform.lock.hcl"] },
  swiftformat: { files: [".swiftformat"] },
  // Fantomas reads `.editorconfig` (`fsharp_*` keys) and `.fantomasignore`.
  fantomas: { files: [".fantomasignore", ".editorconfig"] },
  // `.formatter.exs` is what `mix format` reads project config from.
  mixFormat: { files: [".formatter.exs"] },
  // ktfmt has no native config file; these are pi-lens opt-in markers. The
  // other ktfmt evidence (a Spotless block, a Gradle mention) is a value read
  // in `tool-policy.ts`, which climbs `toolConfigDirs`.
  ktfmt: { files: [".ktfmt", ".ktfmt.kts"] }
};
function normalizeDistributionName(name) {
  return name.toLowerCase().replace(/[-_.]+/g, "-");
}
var REQUIREMENT_NAME = /^\s*([A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?)\s*(?:\[[^\]]*\])?\s*(?:$|[<>=!~;@(,\s])/;
function requirementName(requirement) {
  const match = REQUIREMENT_NAME.exec(requirement);
  return match ? normalizeDistributionName(match[1] ?? "") : void 0;
}
function requirementsNames(content) {
  const names = [];
  for (const raw of content.replace(/^﻿/, "").split(/\r?\n/)) {
    const line = raw.replace(/(^|\s)#.*$/, "").trim();
    if (line === "" || line.startsWith("-"))
      continue;
    const name = requirementName(line);
    if (name)
      names.push(name);
  }
  return names;
}
var TOML_TABLE_HEADING = /^[ \t]*\[([^[\]]+)\][ \t]*$/;
var TOML_KEY_LINE = /^[ \t]*("[^"]+"|'[^']+'|[A-Za-z0-9_.-]+)[ \t]*=[ \t]*(.*)$/;
function bracketDelta(text) {
  let depth = 0;
  let quote;
  for (const ch of text) {
    if (quote) {
      if (ch === quote)
        quote = void 0;
    } else if (ch === '"' || ch === "'")
      quote = ch;
    else if (ch === "[")
      depth += 1;
    else if (ch === "]")
      depth -= 1;
  }
  return depth;
}
function tomlEntries(content) {
  const entries = [];
  const lines = normalizeToml(content).split("\n");
  let table = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (/^[ \t]*\[\[/.test(line)) {
      table = "";
      continue;
    }
    const heading = TOML_TABLE_HEADING.exec(line);
    if (heading) {
      table = (heading[1] ?? "").replace(/["'\s]/g, "");
      continue;
    }
    const keyLine = TOML_KEY_LINE.exec(line);
    if (!keyLine)
      continue;
    let value = keyLine[2] ?? "";
    let depth = bracketDelta(value);
    while (depth > 0 && i + 1 < lines.length) {
      i += 1;
      value += `
${lines[i] ?? ""}`;
      depth += bracketDelta(lines[i] ?? "");
    }
    entries.push({
      table,
      key: (keyLine[1] ?? "").replace(/^["']|["']$/g, ""),
      value
    });
  }
  return entries;
}
function quotedStrings(value) {
  return [...value.matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'/g)].map((m) => m[1] ?? m[2] ?? "");
}
var POETRY_DEPENDENCY_TABLE = /^tool\.poetry(?:\.group\.[^.]+)?\.(?:dev-)?dependencies$/;
function pyprojectDependencyNames(content) {
  const names = [];
  for (const { table, key, value } of tomlEntries(content)) {
    if (POETRY_DEPENDENCY_TABLE.test(table)) {
      names.push(normalizeDistributionName(key));
    } else if (table === "project" && key === "dependencies" || table === "tool.uv" && key === "dev-dependencies" || table === "project.optional-dependencies" || table === "dependency-groups") {
      for (const text of quotedStrings(value)) {
        const name = requirementName(text);
        if (name)
          names.push(name);
      }
    }
  }
  return names;
}
function gemfileNames(content) {
  return content.split(/\r?\n/).flatMap((line) => {
    const match = /^\s*gem\s*\(?\s*["']([^"']+)["']/.exec(line);
    return match?.[1] ? [match[1]] : [];
  });
}
function pipfileNames(content) {
  return tomlEntries(content).flatMap(({ table, key }) => table === "packages" || table === "dev-packages" ? [normalizeDistributionName(key)] : []);
}
function readPackageJson(file) {
  return readJsonCache(file, (parsed) => typeof parsed === "object" && parsed !== null ? parsed : void 0);
}
function packageJsonNames(file) {
  const pkg = readPackageJson(file);
  if (!pkg)
    return [];
  return ["dependencies", "devDependencies"].flatMap((group) => {
    const table = pkg[group];
    return typeof table === "object" && table !== null ? Object.entries(table).flatMap(([name, spec]) => spec ? [name] : []) : [];
  });
}
function blankJsComments(source) {
  let out = "";
  let quote;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i] ?? "";
    const next = source[i + 1];
    if (quote) {
      out += ch;
      if (ch === "\\")
        out += source[++i] ?? "";
      else if (ch === quote)
        quote = void 0;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      out += ch;
    } else if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n")
        i++;
      out += "\n";
    } else if (ch === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      i = end === -1 ? source.length : end + 1;
      out += " ";
    } else
      out += ch;
  }
  return out;
}
function importsModule(source, modules) {
  const alternation = modules.map((module) => module.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&")).join("|");
  return new RegExp(String.raw`(?:\bfrom|\bimport|\brequire)\s*\(?\s*["'](?:${alternation})(?:/[^"']*)?["']`).test(blankJsComments(source));
}
function dependencyNames(file, candidate) {
  if (file === "package.json")
    return packageJsonNames(candidate);
  const content = readFileContent(candidate);
  if (content === void 0)
    return [];
  switch (file) {
    case "requirements.txt":
      return requirementsNames(content);
    case "Pipfile":
      return pipfileNames(content);
    case "pyproject.toml":
      return pyprojectDependencyNames(content);
    case "Gemfile":
      return gemfileNames(content);
  }
}
function hasIniSection(content, section) {
  return new RegExp(`^[ \\t]*\\[${section}\\][ \\t]*(?:[#;].*)?$`, "m").test(content);
}
function findInDir(spec, dir) {
  for (const name of spec.files ?? []) {
    const candidate = path.join(dir, name);
    if (fs2.existsSync(candidate)) {
      return { file: candidate, dir, source: "file" };
    }
  }
  for (const { file, table } of spec.tomlTables ?? []) {
    const candidate = path.join(dir, file);
    const content = readFileContent(candidate);
    if (content !== void 0 && hasTomlTable(content, table)) {
      return { file: candidate, dir, source: "toml-table" };
    }
  }
  for (const { file, section } of spec.iniSections ?? []) {
    const candidate = path.join(dir, file);
    const content = readFileContent(candidate);
    if (content !== void 0 && hasIniSection(content, section)) {
      return { file: candidate, dir, source: "ini-section" };
    }
  }
  for (const { file, field, anyValue } of spec.jsonFields ?? []) {
    const candidate = path.join(dir, file);
    const pkg = readPackageJson(candidate);
    if (anyValue ? pkg && Object.hasOwn(pkg, field) : pkg?.[field]) {
      return { file: candidate, dir, source: "json-field" };
    }
  }
  if (spec.dependency) {
    for (const file of spec.dependency.files) {
      const wanted = spec.dependency.names;
      const candidate = path.join(dir, file);
      if (dependencyNames(file, candidate).some((name) => wanted.includes(name))) {
        return { file: candidate, dir, source: "dependency" };
      }
    }
  }
  for (const file of spec.sourceImports?.files ?? []) {
    const candidate = path.join(dir, file);
    const content = readFileContent(candidate);
    if (content !== void 0 && importsModule(content, spec.sourceImports?.modules ?? [])) {
      return { file: candidate, dir, source: "import" };
    }
  }
  return void 0;
}
function findToolConfig(tool, startDir, options = {}) {
  const spec = TOOL_CONFIG_SPECS[tool];
  const own = climbForSpec(spec, startDir, options);
  if (own)
    return own;
  for (const other of spec.also ?? []) {
    const hit = findToolConfig(other, startDir, options);
    if (hit)
      return hit;
  }
  return void 0;
}
function* toolConfigDirs(startDir, options = {}) {
  const home = realpathOrResolve(options.homeDir ?? os.homedir());
  const ceiling = options.ceiling === void 0 ? void 0 : realpathOrResolve(options.ceiling);
  for (const dir of walkUpDirs(startDir)) {
    yield dir;
    if (pathsEqual(dir, home))
      return;
    if (ceiling !== void 0 && pathsEqual(dir, ceiling))
      return;
  }
}
function climbForSpec(spec, startDir, options) {
  if (spec.exactDir)
    return findInDir(spec, realpathOrResolve(startDir));
  let pastPackage = false;
  for (const dir of toolConfigDirs(startDir, options)) {
    const hit = findInDir(spec, dir) ?? (spec.withinNearestPackage && !pastPackage ? findInDir(spec.withinNearestPackage, dir) : void 0);
    if (hit)
      return hit;
    if (fs2.existsSync(path.join(dir, "package.json")))
      pastPackage = true;
  }
  return void 0;
}
function hasToolConfig(tool, startDir, options = {}) {
  return findToolConfig(tool, startDir, options) !== void 0;
}

// dist/clients/tool-cwd.js
import * as os2 from "node:os";
import { existsSync as existsSync2, readdirSync } from "node:fs";
import * as path2 from "node:path";
import { basename } from "node:path";
var FORMATTER_MARKERS = {
  biome: ["biome.json", "biome.jsonc", "package.json", ".gitignore"],
  prettier: [
    ".prettierrc",
    ".prettierrc.json",
    ".prettierrc.yaml",
    ".prettierrc.yml",
    ".prettierrc.js",
    ".prettierrc.cjs",
    ".prettierrc.mjs",
    "prettier.config.js",
    "prettier.config.cjs",
    "prettier.config.mjs",
    ".prettierignore",
    "package.json",
    ".gitignore"
  ],
  ruff: ["pyproject.toml", "ruff.toml", ".ruff.toml", ".gitignore"],
  black: ["pyproject.toml", "black.toml", ".black", ".gitignore"],
  "php-cs-fixer": [".php-cs-fixer.php", ".php-cs-fixer.dist.php", ".gitignore"],
  sqlfluff: [".sqlfluff", "pyproject.toml", "setup.cfg", ".gitignore"],
  oxfmt: [
    "oxfmt.toml",
    ".oxfmtrc.json",
    "vite-plus.json",
    "package.json",
    ".gitignore"
  ],
  rustfmt: ["rustfmt.toml", ".rustfmt.toml", "Cargo.toml", ".gitignore"],
  rubocop: [".rubocop.yml", ".rubocop.yaml", ".gitignore"],
  standardrb: [".standard.yml", ".standard.yaml", ".gitignore"],
  "clang-format": [".clang-format", "_clang-format", ".gitignore"],
  stylua: ["stylua.toml", ".stylua.toml", ".gitignore"],
  ocamlformat: [".ocamlformat", ".gitignore"],
  "google-java-format": [".google-java-format", ".editorconfig", ".gitignore"],
  cljfmt: [".cljfmt.edn", "cljfmt.edn", ".cljfmt", ".gitignore"],
  "cmake-format": [
    ".cmake-format",
    ".cmake-format.yaml",
    ".cmake-format.yml",
    ".cmake-format.json",
    ".cmake-format.py",
    "cmake-format.yaml",
    "cmake-format.yml",
    ".editorconfig",
    ".gitignore"
  ],
  "psscriptanalyzer-format": [
    "PSScriptAnalyzerSettings.psd1",
    "ScriptAnalyzerSettings.psd1",
    ".gitignore"
  ],
  csharpier: [
    ".csharpierrc",
    ".csharpierrc.json",
    ".csharpierrc.yaml",
    ".csharpierrc.yml",
    ".gitignore"
  ],
  ormolu: [".ormolu", ".gitignore"],
  taplo: ["taplo.toml", ".taplo.toml", ".gitignore"],
  terraform: [".terraform.lock.hcl", ".gitignore"],
  swiftformat: [".swiftformat", ".gitignore"],
  fantomas: [".fantomasignore", ".editorconfig", ".gitignore"],
  mix: [".formatter.exs", ".gitignore"],
  shfmt: [".editorconfig", ".gitignore"],
  ktlint: [".editorconfig", ".gitignore"],
  ktfmt: [
    ".editorconfig",
    ".ktfmt",
    ".ktfmt.kts",
    "build.gradle",
    "build.gradle.kts",
    "settings.gradle",
    "settings.gradle.kts",
    ".gitignore"
  ],
  typstyle: [".gitignore"]
};
var toolCwdGeneration = createGenerationSource("tool-cwd");
var logged = createGenerationMap("tool-cwd-resolution-log");
function _toolCwdEphemeralKey(parts) {
  return parts.map(normalizeEphemeralMapKey).join("\0");
}
function syncGeneration() {
  if (toolCwdGeneration.current() === getDegradationLedgerGeneration())
    return;
  logged.clear();
  while (toolCwdGeneration.current() < getDegradationLedgerGeneration()) {
    toolCwdGeneration.bump();
  }
}
function walkMarkerRoot(startDir, markers, homeDir) {
  for (const current of walkUpDirs(startDir, { homeDir, maxDepth: 64 })) {
    for (const marker of markers) {
      const slash = toPosix(marker).lastIndexOf("/");
      const parent = slash >= 0 ? marker.slice(0, slash) : "";
      const basename2 = slash >= 0 ? marker.slice(slash + 1) : marker;
      const target = parent ? path2.join(current, ...parent.split("/").filter(Boolean)) : current;
      let found = false;
      if (basename2.includes("*")) {
        try {
          found = readdirSync(target, { withFileTypes: true }).some((entry) => (entry.isFile() || entry.isSymbolicLink()) && nameMatchesMarkerGlob(entry.name, basename2));
        } catch {
          found = false;
        }
      } else {
        found = existsSync2(path2.join(target, basename2));
      }
      if (found)
        return { root: current, marker };
    }
  }
  return { root: null };
}
function findMarkerRoot(startDir, markers, homeDir) {
  syncGeneration();
  return walkMarkerRoot(startDir, markers, homeDir);
}
function markersFor(kind, tool, file, ctx) {
  if (kind === "lsp")
    return ctx.rootMarkers ?? [];
  if (kind === "runner")
    return ctx.rootMarkers ?? rootMarkersForFile(file, tool);
  return FORMATTER_MARKERS[tool] ?? [".gitignore"];
}
function emitResolution(kind, tool, cwd, reason) {
  syncGeneration();
  const key = _toolCwdEphemeralKey([kind, tool, cwd, reason]);
  if (logged.current(key) !== 0)
    return;
  logged.bump(key);
  logExtension({
    subsystem: "tool-cwd",
    level: "debug",
    message: `cwd ${kind} ${tool} cwd=${cwd} reason=${reason}`
  });
}
function logRunnerAdvisoryOnce(ctx, tool, root, message) {
  syncGeneration();
  const key = _toolCwdEphemeralKey(["runner-advisory", tool, root]);
  if (logged.current(key) !== 0)
    return;
  logged.bump(key);
  ctx.log(message, "debug");
}
var CONFIG_ANCHORED_RUNNERS = [
  "oxlint",
  "eslint"
];
function configAnchorOf(tool, fromDir, options) {
  const anchored = CONFIG_ANCHORED_RUNNERS.find((id) => id === tool);
  return anchored ? findToolConfig(anchored, fromDir, options) : void 0;
}
function configCeiling(cwd, projectRoot) {
  if (!projectRoot)
    return cwd;
  return isUnderDir(cwd, projectRoot) ? projectRoot : cwd;
}
function resolveToolCwd(kind, tool, file, ctx) {
  if (ctx.serverRoot) {
    const rootPath = isWindowsPath(ctx.serverRoot) ? path2.win32 : path2;
    const serverRoot = rootPath.resolve(ctx.serverRoot);
    if (!ctx.suppressTelemetry)
      emitResolution(kind, tool, serverRoot, "server-root");
    return { cwd: serverRoot };
  }
  const dispatchRoot = path2.resolve(ctx.cwd ?? process.cwd());
  const absoluteFile = realpathOrResolve(file);
  const fileDir = path2.dirname(absoluteFile);
  const homeDir = ctx.homeDir ?? os2.homedir();
  const homeCeiling = realpathOrResolve(homeDir);
  const insideDispatch = isUnderDir(absoluteFile, dispatchRoot);
  const markers = markersFor(kind, tool, absoluteFile, ctx);
  const markerResult = markers.length ? findMarkerRoot(fileDir, markers, ctx.allowHomeMarker ? path2.parse(homeCeiling).root : homeCeiling) : { root: null };
  const markerRoot = markerResult.root;
  if (markerRoot && (insideDispatch ? isUnderDir(markerRoot, dispatchRoot) : true)) {
    const anchor = kind === "runner" && !ctx.rootMarkers ? configAnchorOf(tool, markerRoot, {
      homeDir,
      ...insideDispatch ? { ceiling: configCeiling(dispatchRoot, ctx.projectRoot) } : {}
    }) : void 0;
    if (anchor && !pathsEqual(anchor.dir, markerRoot) && !pathsEqual(anchor.dir, homeCeiling)) {
      const anchorMarker = basename(anchor.file);
      if (!ctx.suppressTelemetry)
        emitResolution(kind, tool, anchor.dir, `marker:${anchorMarker}`);
      return { cwd: anchor.dir, marker: anchorMarker, packageDir: markerRoot };
    }
    const finalReason = `marker:${markerResult.marker ?? markers[0]}`;
    if (!ctx.suppressTelemetry)
      emitResolution(kind, tool, markerRoot, finalReason);
    return {
      cwd: markerRoot,
      ...markerResult.marker !== void 0 ? { marker: markerResult.marker } : {}
    };
  }
  const memo = ctx.toolCwdMemo;
  if (memo && memo.gitRoot === void 0) {
    const gitResult = findMarkerRoot(fileDir, [".git"], homeCeiling);
    memo.gitRoot = gitResult.root && isRealGitMarker(path2.join(gitResult.root, ".git")) ? gitResult.root : null;
  }
  const gitRoot = memo && memo.gitRoot !== void 0 ? memo.gitRoot : (() => {
    const gitResult = findMarkerRoot(fileDir, [".git"], homeCeiling);
    return gitResult.root && isRealGitMarker(path2.join(gitResult.root, ".git")) ? gitResult.root : null;
  })();
  if (gitRoot && (insideDispatch ? isUnderDir(gitRoot, dispatchRoot) : true)) {
    if (!ctx.suppressTelemetry)
      emitResolution(kind, tool, gitRoot, "git-root");
    return { cwd: gitRoot, marker: ".git" };
  }
  if (insideDispatch) {
    if (kind === "formatter") {
      if (!ctx.suppressTelemetry)
        emitResolution(kind, tool, fileDir, "file-dir-fallback");
      if (!ctx.suppressTelemetry && !isUnderDir(fileDir, homeDir)) {
        recordDegradationOnce({
          kind: "tool-cwd-resolution",
          subject: tool,
          reason: `${kind}:home-cap:${absoluteFile}`
        });
      }
      return { cwd: fileDir };
    }
    if (!ctx.suppressTelemetry)
      emitResolution(kind, tool, dispatchRoot, "dispatch-root");
    return { cwd: dispatchRoot };
  }
  const reason = isUnderDir(fileDir, homeDir) ? "file-dir-fallback" : "home-cap";
  const fallback = isUnderDir(fileDir, homeDir) ? fileDir : homeDir;
  if (!ctx.suppressTelemetry)
    recordDegradationOnce({
      kind: "tool-cwd-resolution",
      subject: tool,
      reason: `${kind}:${reason}:${absoluteFile}`
    });
  if (!ctx.suppressTelemetry)
    emitResolution(kind, tool, fallback, reason);
  return { cwd: fallback };
}
function resolveRunnerCwd(ctx, tool) {
  return resolveToolCwd("runner", tool, ctx.filePath, ctx).cwd;
}
function resolveRunnerCwdWithReason(ctx, tool) {
  return resolveToolCwd("runner", tool, ctx.filePath, ctx);
}

// dist/clients/command-path.js
import { statSync } from "node:fs";
import * as path3 from "node:path";
function findCommandOnPath(command, isWindows) {
  const pathEnv = process.env.PATH || process.env.Path || process.env.path || "";
  const dirs = pathEnv.split(path3.delimiter);
  const names = isWindows ? [command, `${command}.exe`, `${command}.cmd`, `${command}.bat`] : [command];
  for (const dir of dirs) {
    if (!dir)
      continue;
    for (const name of names) {
      const candidate = isWindows ? path3.join(dir, name) : `${dir}${path3.sep}${name}`;
      try {
        const stat = statSync(candidate);
        if (!stat.isFile() || stat.size === 0)
          continue;
        if (isUntrustedProjectPath(candidate)) {
          recordProjectCommandRefusal(candidate);
          continue;
        }
        return candidate;
      } catch {
      }
    }
  }
  return null;
}

export {
  readFileContent,
  findToolConfig,
  toolConfigDirs,
  hasToolConfig,
  logRunnerAdvisoryOnce,
  configCeiling,
  resolveToolCwd,
  resolveRunnerCwd,
  resolveRunnerCwdWithReason,
  findCommandOnPath
};
