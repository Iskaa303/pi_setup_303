import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  normalizeMapKey
} from "./chunk-MNZQVSCT.js";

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

export {
  COLLECT_LATER_THRESHOLD_MS,
  runnerFlightKey,
  classifyObservedRunner,
  observeRunnerLatency,
  runCollectLater,
  holdFlight,
  flightTail,
  resetObservedRunnerLatency
};
