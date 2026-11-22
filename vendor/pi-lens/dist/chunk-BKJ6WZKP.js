import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  classifyProbeFailure,
  installRetryDelayMs
} from "./chunk-LDPY22FS.js";
import {
  safeSpawnAsync
} from "./chunk-M3QGXGY4.js";
import {
  assertInstallAllowed
} from "./chunk-EKQDQPX6.js";
import {
  logExtension,
  recordDegradationOnce
} from "./chunk-P7EV5ISR.js";
import {
  isToolInstallDisabled
} from "./chunk-HUWW77QY.js";
import {
  normalizeMapKey
} from "./chunk-6MWX2J5H.js";

// dist/clients/dispatch/collect-later-tier.js
var COLLECT_LATER_THRESHOLD_MS = 5e3;
var slowRunners = /* @__PURE__ */ new Map();
function runnerFlightKey(projectRoot, runnerId) {
  return `${normalizeMapKey(projectRoot)}\0${runnerId}`;
}
function classifyObservedRunner(projectRoot, runnerId, dispatch) {
  const runnerKey = runnerFlightKey(projectRoot, runnerId);
  const flight = flights.get(runnerKey);
  return slowRunners.has(runnerKey) || flight !== void 0 && (flight.owner === void 0 || flight.owner !== dispatch) ? "collect-later" : "inline";
}
function observeRunnerLatency(options) {
  const normalizedProjectRoot = normalizeMapKey(options.projectRoot);
  const runnerKey = runnerFlightKey(normalizedProjectRoot, options.runnerId);
  if (options.timedOut === true || options.durationMs > COLLECT_LATER_THRESHOLD_MS) {
    slowRunners.set(runnerKey, {
      projectRoot: normalizedProjectRoot,
      runnerId: options.runnerId
    });
    return "collect-later";
  }
  slowRunners.delete(runnerKey);
  return "inline";
}
var flights = /* @__PURE__ */ new Map();
var DROPPED_BY_RESET = {
  status: "skipped",
  diagnostics: [],
  semantic: "none"
};
function runCollectLater(options) {
  const flightKey = runnerFlightKey(options.projectRoot, options.runnerId);
  const flight = flights.get(flightKey);
  if (flight) {
    const fileKey = normalizeMapKey(options.filePath);
    const queued = flight.queued.get(fileKey);
    if (queued) {
      queued.start = options.start;
      return { promise: queued.promise, coalesced: true };
    }
    const slot = {
      start: options.start,
      promise: Promise.allSettled([flight.tail]).then(() => startQueued(flightKey, flight, fileKey, slot))
    };
    flight.queued.set(fileKey, slot);
    chain(flightKey, flight, slot.promise);
    return { promise: slot.promise, coalesced: true };
  }
  const promise = options.start();
  holdFlight(flightKey, promise);
  return { promise, coalesced: false };
}
function holdFlight(flightKey, promise, owner) {
  const held = flights.get(flightKey);
  if (held) {
    chain(flightKey, held, Promise.allSettled([held.tail, promise]));
    return;
  }
  const started = { tail: promise, queued: /* @__PURE__ */ new Map(), owner };
  flights.set(flightKey, started);
  chain(flightKey, started, promise);
}
function flightTail(flightKey) {
  return flights.get(flightKey)?.tail;
}
function startQueued(flightKey, flight, fileKey, slot) {
  if (flights.get(flightKey) !== flight)
    return DROPPED_BY_RESET;
  flight.queued.delete(fileKey);
  return slot.start();
}
function chain(flightKey, flight, run) {
  flight.tail = run;
  void Promise.allSettled([run]).then(() => {
    if (flight.tail === run && flights.get(flightKey) === flight)
      flights.delete(flightKey);
  });
}
function resetObservedRunnerLatency() {
  slowRunners.clear();
  flights.clear();
}

// dist/clients/dispatch/runners/utils/lazy-installer.js
var LAZY_INSTALL_SPECS = {
  rubocop: { command: "gem", args: ["install", "rubocop", "--no-document"] },
  "rust-clippy": { command: "rustup", args: ["component", "add", "clippy"] },
  rustfmt: { command: "rustup", args: ["component", "add", "rustfmt"] }
};
var LAZY_INSTALL_IGNORES_AMBIENT_SIGNAL = true;
var LAZY_INSTALL_TIMEOUT_MS = 18e4;
var attempts = /* @__PURE__ */ new Map();
function key(cwd, tool) {
  return `${cwd}:${tool}`;
}
function getLazyInstallAttempt(tool, cwd) {
  return attempts.get(key(cwd, tool))?.fact;
}
function resetLazyInstallAttempts() {
  attempts.clear();
}
function suppressionFor(state) {
  if (!state)
    return null;
  if (state.fact.outcome === "succeeded")
    return "succeeded";
  if (state.retryAtMs === 0)
    return "held";
  return Date.now() < state.retryAtMs ? "cooling" : null;
}
var inFlight = /* @__PURE__ */ new Map();
async function runLazyInstall(tool, cwd, spec) {
  if (isToolInstallDisabled()) {
    recordDegradationOnce({
      kind: "install-disabled",
      subject: tool,
      reason: "installation disabled by PI_LENS_DISABLE_TOOL_INSTALL=1"
    });
    return false;
  }
  const k = key(cwd, tool);
  const running = inFlight.get(k);
  if (running)
    return running;
  const previous = attempts.get(k);
  const suppressed = suppressionFor(previous);
  if (suppressed !== null) {
    logExtension({
      subsystem: "install",
      message: `lazy-install ${tool} suppressed (${suppressed})`,
      metadata: {
        tool,
        cwd,
        suppressed,
        outcome: previous?.fact.outcome,
        ...previous?.fact.reason && { reason: previous.fact.reason },
        ...suppressed === "cooling" && {
          retryAfterMs: Math.max(0, (previous?.retryAtMs ?? 0) - Date.now())
        }
      }
    });
    return false;
  }
  const started = performInstall(k, tool, cwd, spec);
  inFlight.set(k, started);
  try {
    return await started;
  } finally {
    inFlight.delete(k);
  }
}
async function performInstall(k, tool, cwd, spec) {
  let result;
  try {
    result = await safeSpawnAsync(spec.command, spec.args, {
      timeout: LAZY_INSTALL_TIMEOUT_MS,
      cwd,
      ...LAZY_INSTALL_IGNORES_AMBIENT_SIGNAL && { ignoreAmbientSignal: true }
    });
  } catch (err) {
    result = {
      stdout: "",
      stderr: err?.message ?? String(err),
      status: null,
      error: err,
      failure: "spawn"
    };
  }
  if (!result.error && result.status === 0) {
    attempts.set(k, {
      fact: { outcome: "succeeded" },
      retryAtMs: 0,
      transientAttempts: 0
    });
    return true;
  }
  const classified = classifyProbeFailure(result, {
    command: spec.command,
    unclassifiedFailureOutcome: "transient"
  });
  const durable = classified.outcome === "missing";
  const reason = (result.error?.message ?? result.stderr ?? `exit ${result.status}`).trim().slice(0, 200);
  const settledPrevious = attempts.get(k);
  const transientAttempts = durable ? 0 : (settledPrevious?.transientAttempts ?? 0) + 1;
  const cooldownMs = durable ? 0 : installRetryDelayMs(transientAttempts);
  const retryAtMs = cooldownMs === 0 ? 0 : Date.now() + cooldownMs;
  attempts.set(k, {
    fact: { outcome: "failed", reason },
    retryAtMs,
    transientAttempts
  });
  logExtension({
    subsystem: "install",
    message: `lazy-install ${tool} failed: ${reason}`,
    metadata: {
      tool,
      cwd,
      command: spec.command,
      cause: classified.cause,
      durable,
      transientAttempts,
      held: retryAtMs === 0,
      ...retryAtMs > 0 && { retryAfterMs: retryAtMs - Date.now() },
      evidence: classified.evidence
    }
  });
  return false;
}
async function tryLazyInstall(tool, cwd) {
  if (!assertInstallAllowed(`runner lazy install: ${tool}`))
    return false;
  return runLazyInstall(tool, cwd, LAZY_INSTALL_SPECS[tool]);
}
async function tryLazyInstallForFormatter(tool, cwd) {
  if (!assertInstallAllowed(`formatter lazy install: ${tool}`))
    return false;
  return runLazyInstall(tool, cwd, LAZY_INSTALL_SPECS[tool]);
}

export {
  COLLECT_LATER_THRESHOLD_MS,
  runnerFlightKey,
  classifyObservedRunner,
  observeRunnerLatency,
  runCollectLater,
  holdFlight,
  flightTail,
  resetObservedRunnerLatency,
  getLazyInstallAttempt,
  resetLazyInstallAttempts,
  tryLazyInstall,
  tryLazyInstallForFormatter
};
