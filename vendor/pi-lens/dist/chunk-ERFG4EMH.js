import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  logExtension,
  recordDegradation,
  recordDegradationOnce,
  spawnAbortScope
} from "./chunk-YTQRWSZF.js";
import {
  stagePathFor
} from "./chunk-LJDODBBZ.js";

// dist/clients/deadline-utils.js
function combineAbortSignals(...signals) {
  const live = signals.filter((s) => s !== void 0);
  if (live.length <= 1)
    return live[0];
  if (typeof AbortSignal.any === "function")
    return AbortSignal.any(live);
  const controller = new AbortController();
  for (const s of live) {
    if (s.aborted) {
      controller.abort(s.reason);
      break;
    }
    s.addEventListener("abort", () => controller.abort(s.reason), {
      once: true
    });
  }
  return controller.signal;
}
function untilAborted(work, signal, aborted) {
  if (!signal)
    return work;
  if (signal.aborted)
    return Promise.race([work, Promise.resolve(aborted)]);
  let onAbort;
  const abortedPromise = new Promise((resolve) => {
    onAbort = () => resolve(aborted);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  return Promise.race([work, abortedPromise]).finally(() => {
    if (onAbort)
      signal.removeEventListener("abort", onAbort);
  });
}
function withDeadline(promise, options) {
  const onTimeout = options.onTimeout ?? "reject";
  const onReject = options.onReject ?? "propagate";
  const ms = options.ms ?? (options.deadlineAt !== void 0 ? options.deadlineAt - Date.now() : 0);
  if (ms <= 0) {
    promise.catch(() => {
    });
    return onTimeout === "undefined" ? Promise.resolve(void 0) : Promise.reject(new Error(`Timeout after ${Math.max(0, ms)}ms`));
  }
  const base = onReject === "undefined" ? promise.catch(() => void 0) : promise;
  if (onReject === "propagate")
    promise.catch(() => {
    });
  let timer;
  const timeoutPromise = new Promise((resolve, reject) => {
    timer = setTimeout(() => {
      if (onTimeout === "undefined")
        resolve(void 0);
      else
        reject(new Error(`Timeout after ${ms}ms`));
    }, ms);
  });
  return Promise.race([base, timeoutPromise]).finally(() => {
    if (timer)
      clearTimeout(timer);
  });
}
function withBudget(promise, budgetMs) {
  return withDeadline(promise, { ms: budgetMs, onTimeout: "undefined" });
}
var BOUND_ABORTED = /* @__PURE__ */ Symbol("pi-lens/bounded/aborted");
async function bounded(work, options) {
  const { signal, shutdownSignal, hook, label } = options;
  const ms = Number.isFinite(options.ms) ? Math.max(0, options.ms) : 0;
  const startedAt = Date.now();
  let cause;
  let timer;
  let onCallerAbort;
  let onShutdownAbort;
  const workController = typeof work === "function" ? new AbortController() : void 0;
  const abandoned = new Promise((resolve) => {
    const fire = (reason) => {
      cause ??= reason;
      resolve(BOUND_ABORTED);
      workController?.abort();
    };
    if (signal?.aborted)
      return fire("caller-abort");
    if (shutdownSignal?.aborted)
      return fire("shutdown");
    if (ms <= 0)
      return fire("deadline");
    timer = setTimeout(() => fire("deadline"), ms);
    timer.unref?.();
    onCallerAbort = () => fire("caller-abort");
    signal?.addEventListener("abort", onCallerAbort, { once: true });
    if (shutdownSignal) {
      onShutdownAbort = () => fire("shutdown");
      shutdownSignal.addEventListener("abort", onShutdownAbort, {
        once: true
      });
    }
  });
  const promise = typeof work === "function" && workController ? spawnAbortScope.run(workController.signal, async () => work(workController.signal)) : work;
  const boxed = promise.then((value) => ({ value }));
  void boxed.catch(() => {
  });
  try {
    const settled = await Promise.race([boxed, abandoned]);
    if (settled !== BOUND_ABORTED)
      return settled.value;
    const elapsedMs = Date.now() - startedAt;
    const fired = cause ?? "deadline";
    if (fired === "deadline" || fired === "shutdown") {
      recordDegradationOnce({
        kind: fired === "deadline" ? "hook-await-exceeded" : "hook-await-abandoned",
        subject: `${hook}:${label}`,
        reason: fired === "deadline" ? `exceeded ${ms}ms budget after ${elapsedMs}ms` : `abandoned after ${elapsedMs}ms: session is shutting down (budget ${ms}ms)`,
        metadata: { hook, label, budgetMs: ms, elapsedMs, cause: fired }
      });
    }
    return void 0;
  } finally {
    if (timer !== void 0)
      clearTimeout(timer);
    if (onCallerAbort)
      signal?.removeEventListener("abort", onCallerAbort);
    if (onShutdownAbort) {
      shutdownSignal?.removeEventListener("abort", onShutdownAbort);
    }
  }
}

// dist/clients/hook-budgets.js
var HOOK_WALL_BUDGET_MS = Object.freeze({
  /** Visible startup work; the user is watching a progress line. */
  session_start: 5e3,
  /** Pure bookkeeping — nothing here may await (#2523 contract). */
  turn_start: 0,
  /** Measured p50 3687 ms / p90 14246 ms today. The gap IS the issue. */
  turn_end: 3e3,
  /** Measured p90 10043 ms today, from one unbounded pipeline re-entry. */
  agent_end: 1e3,
  /** The designated place for settled-time sweeps; the widest non-edit budget. */
  agent_settled: 1e4,
  /** Read/Grep/Glob/Bash: must never await analyzer bootstrap (AC5). */
  tool_result_read_only: 500,
  /** The ONLY path the contract lets block the host, and only this long. */
  tool_result_edit: 1e4,
  /** Replacement teardown is synchronous so its successor ordering is preserved (#3881). */
  session_shutdown: 0,
  /** The maintainer amendment permits quit-only sink draining before process exit (#2523). */
  session_shutdown_quit: 500,
  /** Synchronous message contribution; the host is blocked on the answer. */
  context: 0,
  /** Fork bookkeeping; the session is being replaced under it. */
  session_before_fork: 0
});
var HOOK_BUDGET_KEYS = Object.keys(HOOK_WALL_BUDGET_MS);

// dist/clients/project-trust.js
var trustState = "unknown";
var installRefusalWarnings = /* @__PURE__ */ new Set();
var INSTALL_REFUSAL_WARNING_CAP = 200;
var trustGeneration = 0;
function getProjectTrustGeneration() {
  return trustGeneration;
}
function latchProjectTrustState(next) {
  if (next === trustState)
    return;
  trustState = next;
  installRefusalWarnings.clear();
  trustGeneration += 1;
}
function setProjectTrustState(next) {
  const previous = trustState;
  latchProjectTrustState(next);
  if (previous !== next) {
    logExtension({
      subsystem: "project-trust",
      level: "debug",
      message: `project trust state transitioned: ${previous} -> ${next}`,
      metadata: { previous, next }
    });
  }
}
function getProjectTrustState() {
  return trustState;
}
function isToolInstallAllowedByTrust() {
  return trustState !== "untrusted";
}
function assertInstallAllowed(context) {
  if (isToolInstallAllowedByTrust())
    return true;
  recordDegradation({
    kind: "trust-refusal",
    subject: context,
    reason: projectTrustDenialReason() ?? "project trust denied"
  });
  if (!installRefusalWarnings.has(context)) {
    if (installRefusalWarnings.size >= INSTALL_REFUSAL_WARNING_CAP) {
      installRefusalWarnings.clear();
    }
    installRefusalWarnings.add(context);
    logExtension({
      subsystem: "project-trust",
      level: "warn",
      message: `install/materialization blocked: ${context}`,
      metadata: { context, trustState }
    });
  }
  return false;
}
function isLspSpawnAllowedByTrust() {
  return trustState !== "untrusted";
}
function projectTrustDenialReason() {
  return trustState === "untrusted" ? "project is not trusted (host isProjectTrusted() === false)" : void 0;
}
var loadProjectTrustSdk;
async function readAdoptedProjectTrust(root, shutdownSignal) {
  if (!loadProjectTrustSdk)
    return getProjectTrustState();
  try {
    const sdk = await bounded(loadProjectTrustSdk(), {
      ms: HOOK_WALL_BUDGET_MS.tool_result_read_only,
      signal: void 0,
      ...shutdownSignal ? { shutdownSignal } : {},
      hook: "off_hook",
      label: "adopted-project-trust-sdk"
    });
    if (!sdk?.ProjectTrustStore || !sdk.getAgentDir || !sdk.hasTrustRequiringProjectResources || !sdk.SettingsManager) {
      throw new Error("host SDK lacks adopted project trust exports");
    }
    const agentDir = sdk.getAgentDir();
    const saved = new sdk.ProjectTrustStore(agentDir).get(root);
    const trusted = !sdk.hasTrustRequiringProjectResources(root) ? saved ?? true : saved ?? sdk.SettingsManager.create(agentDir, agentDir, {
      projectTrusted: false
    }).getGlobalSettings().defaultProjectTrust === "always";
    return trusted ? "trusted" : "untrusted";
  } catch (trustErr) {
    recordDegradationOnce({
      kind: "lsp-registry-decision",
      subject: `adopted-trust:${root}`,
      reason: `adopted project trust unavailable: ${String(trustErr)}`
    });
    return "untrusted";
  }
}

// dist/clients/atomic-write.js
import * as fs from "node:fs";
function writeFileAtomic(targetPath, data, options) {
  const bestEffort = options?.bestEffort ?? true;
  const tmpPath = stagePathFor(targetPath);
  try {
    fs.writeFileSync(tmpPath, data, {
      encoding: typeof data === "string" ? "utf-8" : void 0,
      mode: options?.mode
    });
    fs.renameSync(tmpPath, targetPath);
  } catch (err) {
    try {
      fs.rmSync(tmpPath, { force: true });
    } catch {
    }
    if (!bestEffort)
      throw err;
  }
}
async function writeFileAtomicAsync(targetPath, data, options) {
  const bestEffort = options?.bestEffort ?? true;
  const tmpPath = stagePathFor(targetPath);
  try {
    await fs.promises.writeFile(tmpPath, data, {
      encoding: typeof data === "string" ? "utf-8" : void 0,
      mode: options?.mode
    });
    await fs.promises.rename(tmpPath, targetPath);
  } catch (err) {
    try {
      await fs.promises.rm(tmpPath, { force: true });
    } catch {
    }
    if (!bestEffort)
      throw err;
  }
}

// dist/clients/spawn-output-cap.js
var DEFAULT_MAX_OUTPUT_BYTES = 32 * 1024 * 1024;
function createBoundedOutputSink(maxBytes = DEFAULT_MAX_OUTPUT_BYTES) {
  let text = "";
  let retained = 0;
  let truncated = false;
  let observed = 0;
  return {
    append(chunk) {
      const part = typeof chunk === "string" ? chunk : chunk.toString();
      const bytes = Buffer.byteLength(part);
      observed += bytes;
      if (retained + bytes <= maxBytes) {
        retained += bytes;
        text += part;
        return;
      }
      truncated = true;
    },
    get text() {
      return text;
    },
    get truncated() {
      return truncated;
    },
    get observedBytes() {
      return observed;
    }
  };
}
function truncatedByOutputCap(result) {
  return result.outputTruncated === true && result.failure !== "timeout" && result.failure !== "aborted";
}
function killedForOutputCap(result) {
  return result.killedForOutputCap === true && result.failure !== "timeout" && result.failure !== "aborted";
}

export {
  combineAbortSignals,
  untilAborted,
  withDeadline,
  withBudget,
  bounded,
  HOOK_WALL_BUDGET_MS,
  getProjectTrustGeneration,
  setProjectTrustState,
  getProjectTrustState,
  isToolInstallAllowedByTrust,
  assertInstallAllowed,
  isLspSpawnAllowedByTrust,
  projectTrustDenialReason,
  readAdoptedProjectTrust,
  writeFileAtomic,
  writeFileAtomicAsync,
  DEFAULT_MAX_OUTPUT_BYTES,
  createBoundedOutputSink,
  truncatedByOutputCap,
  killedForOutputCap
};
