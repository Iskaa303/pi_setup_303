import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  createAvailabilityProbeFlight,
  probeToolAsync
} from "./chunk-WWZLT6AM.js";
import {
  classifyFinderFailure,
  createAvailabilityLatch,
  isTransientDecision,
  logAvailabilityDecision,
  startHostStallSampler
} from "./chunk-LDPY22FS.js";
import {
  registerBackgroundWriteDrain
} from "./chunk-UYXV5NIS.js";
import {
  NODE_MODULES_BIN_DIRS,
  createGenerationSource,
  isUntrustedProjectPath,
  projectLocalBinDirs,
  recordProjectCommandRefusal,
  safeSpawnAsync
} from "./chunk-M3QGXGY4.js";
import {
  getProjectTrustState,
  withDeadline
} from "./chunk-EKQDQPX6.js";
import {
  logExtension,
  recordDegradationOnce
} from "./chunk-P7EV5ISR.js";
import {
  isAtOrAboveHomeDir,
  isUnderDir,
  realpathOrResolve,
  walkUpDirs
} from "./chunk-6MWX2J5H.js";

// dist/clients/package-manager.js
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { resolve as resolvePath } from "node:path";
var PREFERENCE = [
  "npm",
  "pnpm",
  "yarn",
  "bun"
];
var packageManagerProbeFlights = createAvailabilityProbeFlight();
function onWindows() {
  return process.platform === "win32";
}
function isNodePackageManager(value) {
  return value === "npm" || value === "pnpm" || value === "yarn" || value === "bun";
}
function detectNodePackageManager(targetPath) {
  if (fs.existsSync(path.join(targetPath, "bun.lockb")) || fs.existsSync(path.join(targetPath, "bun.lock"))) {
    return "bun";
  }
  if (fs.existsSync(path.join(targetPath, "pnpm-lock.yaml"))) {
    return "pnpm";
  }
  if (fs.existsSync(path.join(targetPath, "yarn.lock"))) {
    return "yarn";
  }
  if (fs.existsSync(path.join(targetPath, "package-lock.json"))) {
    return "npm";
  }
  return readPackageManagerField(targetPath);
}
function readPackageManagerField(targetPath) {
  try {
    const pkgPath = path.join(targetPath, "package.json");
    if (!fs.existsSync(pkgPath))
      return void 0;
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    if (typeof pkg.packageManager !== "string")
      return void 0;
    const name = pkg.packageManager.split("@")[0].trim().toLowerCase();
    return isNodePackageManager(name) ? name : void 0;
  } catch {
    return void 0;
  }
}
var PROBE_TIMEOUT_MS = 5e3;
var availabilityLatches = /* @__PURE__ */ new Map();
function getLatch(pm) {
  let latch = availabilityLatches.get(pm);
  if (!latch) {
    latch = createAvailabilityLatch();
    availabilityLatches.set(pm, latch);
  }
  return latch;
}
async function probeAvailability(pm) {
  const latch = getLatch(pm);
  const startedAt = Date.now();
  const finder = onWindows() ? "where" : "which";
  const sampler = startHostStallSampler();
  let result;
  let hostStallMs;
  try {
    result = await probeToolAsync(finder, [pm], { timeout: PROBE_TIMEOUT_MS });
  } finally {
    hostStallMs = sampler.stop();
  }
  const elapsedMs = Date.now() - startedAt;
  if (result.status === 0 && !result.error) {
    latch.noteAvailable();
    logAvailabilityDecision({
      tool: pm,
      verdict: "available",
      outcome: "success",
      cause: "ok",
      elapsedMs,
      latched: true,
      hostStallMs,
      budgetMs: PROBE_TIMEOUT_MS,
      classifiedBy: "probe"
    });
    return true;
  }
  const { outcome, cause, evidence, forced } = classifyFinderFailure(result, {
    hostStallMs
  });
  const retryAfterMs = latch.noteUnavailable(outcome, cause);
  logAvailabilityDecision({
    tool: pm,
    verdict: "unavailable",
    outcome,
    cause,
    elapsedMs,
    latched: outcome !== "transient",
    hostStallMs,
    ...retryAfterMs > 0 && { retryAfterMs },
    budgetMs: PROBE_TIMEOUT_MS,
    classifiedBy: forced ? "caller" : "probe",
    evidence
  });
  return false;
}
function isAvailable(pm, onTransient) {
  const latch = getLatch(pm);
  const reportIfTransient = (result) => {
    if (!result && isTransientDecision({ outcome: latch.getOutcome() })) {
      onTransient?.();
    }
    return result;
  };
  const memo = latch.read();
  if (memo !== null)
    return Promise.resolve(reportIfTransient(memo));
  const shared = packageManagerProbeFlights.run(`package-manager:${pm}`, () => probeAvailability(pm));
  return shared.promise.then(reportIfTransient);
}
function _resetPackageManagerCache() {
  packageManagerCacheGeneration.bump();
  availabilityLatches.clear();
  packageManagerProbeFlights.clear();
  globalBinDirCache.clear();
  globalBinDirProbeFlights.clear();
}
async function resolveNodePackageManager(cwd = process.cwd()) {
  const declared = detectNodePackageManager(cwd);
  if (declared && await isAvailable(declared)) {
    return declared;
  }
  for (const pm of PREFERENCE) {
    if (await isAvailable(pm))
      return pm;
  }
  return "npm";
}
function pmBinary(pm) {
  if (!onWindows())
    return pm;
  return pm === "bun" ? "bun.exe" : `${pm}.cmd`;
}
function runScriptArgs(script) {
  return ["run", script];
}
function installArgs(pm, pkg, options = {}) {
  const args = [pm === "npm" ? "install" : "add"];
  if (options.ignoreScripts)
    args.push("--ignore-scripts");
  if (options.legacyPeerDeps && pm === "npm")
    args.push("--legacy-peer-deps");
  args.push(pkg);
  return args;
}
function updateArgs(pm, pkg, options = {}) {
  const args = [pm === "yarn" ? "upgrade" : "update"];
  if (options.ignoreScripts)
    args.push("--ignore-scripts");
  args.push(pkg);
  return args;
}
var globalBinDirCache = /* @__PURE__ */ new Map();
var packageManagerCacheGeneration = createGenerationSource("package-manager-global-bin");
var globalBinDirProbeFlights = createAvailabilityProbeFlight();
async function globalBinDirsFor(pm) {
  const scoped = getProjectTrustState() !== "trusted";
  const key = `${scoped ? "scoped" : "trusted"}:${pm}`;
  const cached = globalBinDirCache.get(key);
  if (cached)
    return cached;
  const generation = packageManagerCacheGeneration.capture();
  const shared = globalBinDirProbeFlights.run(key, () => probeGlobalBinDirs(pm, key, generation));
  return shared.promise;
}
async function probeGlobalBinDirs(pm, key, generation) {
  if (pm === "bun") {
    const base = process.env.BUN_INSTALL || path.join(os.homedir(), ".bun");
    const dirs2 = [path.join(base, "bin")];
    generation.guardedWrite(key, () => {
      globalBinDirCache.set(key, dirs2);
    });
    return dirs2;
  }
  const query = pm === "npm" ? ["config", "get", "prefix"] : pm === "pnpm" ? ["bin", "-g"] : ["global", "bin"];
  const res = await safeSpawnAsync(pmBinary(pm), query, {
    timeout: 5e3,
    cwd: os.homedir()
  });
  if (res.status !== 0 || res.error)
    return [];
  const out = res.stdout.trim();
  if (!out)
    return [];
  const dirs = pm === "npm" ? [onWindows() ? out : path.join(out, "bin")] : [out];
  generation.guardedWrite(key, () => {
    globalBinDirCache.set(key, dirs);
  });
  return dirs;
}
async function allAvailableGlobalBinDirs(onTransient) {
  const dirs = [];
  const seen = /* @__PURE__ */ new Set();
  for (const pm of PREFERENCE) {
    if (!await isAvailable(pm, onTransient))
      continue;
    for (const dir of await globalBinDirsFor(pm)) {
      const normalized = path.resolve(os.homedir(), dir);
      if (seen.has(normalized))
        continue;
      seen.add(normalized);
      dirs.push(normalized);
    }
  }
  return dirs;
}
var primesRunning = 0;
var primesSettled = Promise.resolve();
var PRIME_SETTLE_BOUND_MS = 1e4;
function settlePrimedGlobalBinDirsForTests() {
  return withDeadline(primesSettled, {
    ms: PRIME_SETTLE_BOUND_MS,
    onTimeout: "undefined"
  }).then(() => primesRunning > 0 ? "global-bin-dir prime still running after the bounded wait" : void 0);
}
registerBackgroundWriteDrain(settlePrimedGlobalBinDirsForTests);
async function findGlobalBinary(command, windowsExt = ".cmd") {
  const candidates = onWindows() ? [`${command}${windowsExt}`, `${command}.exe`, command] : [command];
  try {
    for (const binDir of await allAvailableGlobalBinDirs()) {
      for (const name of candidates) {
        const full = path.join(binDir, name);
        if (!fs.existsSync(full))
          continue;
        if (isUntrustedProjectPath(full)) {
          recordProjectCommandRefusal(full);
          continue;
        }
        return full;
      }
    }
  } catch {
  }
  return void 0;
}
function isLocalBinTrustRefusal(value) {
  return typeof value === "object" && value !== null && value.kind === "refused-by-trust";
}
function localBinPath(value) {
  return typeof value === "string" ? value : void 0;
}
function refuseLocalBin(tool, root) {
  const trust = getProjectTrustState();
  const resolvedRoot = resolvePath(root);
  const subject = `project-local-binary:${resolvedRoot}:${tool}`;
  if (recordDegradationOnce({
    kind: "trust-refusal",
    subject,
    reason: `project-local binary refused: pi project trust is ${trust}`
  })) {
    logExtension({
      subsystem: "project-trust",
      level: "warn",
      message: "project-local binary refused: mark the project trusted in pi or upgrade pi",
      metadata: { tool, root: resolvedRoot, trust }
    });
  }
  return { kind: "refused-by-trust", tool, root: resolvedRoot, trust };
}
function isProjectLocalBinPath(resolvedCommand, cwd) {
  for (const binDir of projectLocalBinDirs(cwd)) {
    if (isUnderDir(resolvedCommand, binDir))
      return true;
  }
  return false;
}
function commandSearchReachesProject(cwd) {
  const posix = process.platform !== "win32";
  return (process.env.PATH ?? "").split(path.delimiter).some((entry) => entry === "" ? posix : !path.isAbsolute(entry) || isUnderDir(entry, cwd) || isProjectLocalBinPath(entry, cwd));
}
function* matchesInDir(dir, tools, binDirs, windowsExt, binDirWindowsExt, isWindows) {
  const extsByDir = binDirs.map((binDir) => isWindows ? [
    ...new Set([binDirWindowsExt?.[binDir], windowsExt].flatMap((ext) => ext ? [ext] : []))
  ] : []);
  const rounds = Math.max(0, ...extsByDir.map((exts) => exts.length));
  for (const tool of tools) {
    const candidates = [];
    for (let round = 0; round < rounds; round++) {
      for (const [i, binDir] of binDirs.entries()) {
        const ext = extsByDir[i]?.[round];
        if (ext !== void 0)
          candidates.push([binDir, tool + ext]);
      }
    }
    for (const binDir of binDirs)
      candidates.push([binDir, tool]);
    for (const [binDir, name] of candidates) {
      const full = path.join(dir, binDir, name);
      if (fs.existsSync(full))
        yield full;
    }
  }
}
function* localBinMatches(tools, startDir, options) {
  const { windowsExt = ".cmd", homeDir = os.homedir(), binDirs = NODE_MODULES_BIN_DIRS, binDirWindowsExt, isWindows = onWindows(), ceiling = true } = options;
  const home = ceiling ? realpathOrResolve(homeDir) : homeDir;
  let startIsReal;
  for (const dir of walkUpDirs(startDir, { spelling: true })) {
    startIsReal ??= ceiling && realpathOrResolve(dir) === dir;
    if (ceiling && isAtOrAboveHomeDir(startIsReal ? dir : realpathOrResolve(dir), home))
      return;
    yield* matchesInDir(dir, tools, binDirs, windowsExt, binDirWindowsExt, isWindows);
  }
}
function findLocalBinUpwards(tool, startDir, options = {}) {
  const match = localBinMatches([tool], startDir, options).next().value;
  if (match === void 0 || options.ceiling === false)
    return match;
  if (getProjectTrustState() !== "trusted")
    return refuseLocalBin(tool, startDir);
  return match;
}
function findLocalBinsAt(tools, dir, options = {}) {
  const { windowsExt = ".cmd", binDirs = NODE_MODULES_BIN_DIRS, binDirWindowsExt, isWindows = onWindows() } = options;
  const matches = [
    ...matchesInDir(path.resolve(dir), tools, binDirs, windowsExt, binDirWindowsExt, isWindows)
  ];
  if (matches.length === 0 || getProjectTrustState() === "trusted")
    return matches;
  return [refuseLocalBin(tools.join(","), dir)];
}
function findLocalBinAt(tool, dir, options = {}) {
  const match = findLocalBinsAt([tool], dir, options)[0];
  return match;
}
async function findNodeToolBinary(tool, cwd, windowsExt = ".cmd") {
  return localBinPath(findLocalBinUpwards(tool, cwd, { windowsExt })) ?? await findGlobalBinary(tool, windowsExt);
}

export {
  _resetPackageManagerCache,
  resolveNodePackageManager,
  pmBinary,
  runScriptArgs,
  installArgs,
  updateArgs,
  allAvailableGlobalBinDirs,
  findGlobalBinary,
  isLocalBinTrustRefusal,
  localBinPath,
  isProjectLocalBinPath,
  commandSearchReachesProject,
  findLocalBinUpwards,
  findLocalBinsAt,
  findLocalBinAt,
  findNodeToolBinary
};
