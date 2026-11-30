import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  hashContentBytes
} from "./chunk-CIA7X2PZ.js";
import {
  DEFAULT_MAX_OUTPUT_BYTES,
  writeFileAtomic
} from "./chunk-ERFG4EMH.js";
import {
  incrementDegradationCount
} from "./chunk-YTQRWSZF.js";

// dist/clients/mcp/ipc.js
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
var WARM_DIAGNOSTICS_SCHEMA_VERSION = 1;
var WARM_CODE_ACTION_LOOKUP_LIMIT = 6;
function ipcPathForCwd(cwd, platform = process.platform) {
  const hash = workspaceHash(cwd, platform);
  if (platform === "win32") {
    return `\\\\.\\pipe\\pi-lens-mcp-${hash}`;
  }
  return path.join(os.tmpdir(), `pi-lens-mcp-${hash}.sock`);
}
function workspaceHash(cwd, platform = process.platform) {
  const resolved = path.resolve(cwd);
  const root = platform === "win32" || platform === "darwin" ? resolved.toLowerCase() : resolved;
  return crypto.createHash("sha256").update(root).digest("hex").slice(0, 16);
}
function diagnosticsIpcPathForCwd(cwd, pid, platform = process.platform) {
  const base = ipcPathForCwd(cwd, platform);
  if (platform === "win32")
    return `${base}-diagnostics-${pid}`;
  const hash = workspaceHash(cwd, platform);
  return path.join(path.dirname(base), `pi-lens-mcp-${pid}-diagnostics-${hash}.sock`);
}
function boundUnixSocketPath(endpoint, platform = process.platform) {
  const limit = platform === "darwin" ? 104 : platform === "win32" ? 0 : 108;
  const bytes = Buffer.from(endpoint);
  if (limit === 0 || bytes.length <= limit)
    return endpoint;
  return bytes.subarray(0, limit).toString();
}
function boundUnixSocketKeepsIdentity(endpoint, options = {}) {
  const bound = boundUnixSocketPath(endpoint, options.platform);
  if (bound === endpoint)
    return true;
  const token = options.ownerPid === void 0 ? path.posix.basename(endpoint, ".sock") : `pi-lens-mcp-${options.ownerPid}-`;
  return bound.startsWith(path.posix.join(path.posix.dirname(endpoint), token));
}
function unlinkStaleUnixSocket(endpoint, options = {}) {
  if ((options.platform ?? process.platform) === "win32")
    return "absent";
  if (options.ownerPid !== void 0 && !boundUnixSocketKeepsIdentity(endpoint, options))
    return "shared-name";
  const bound = boundUnixSocketPath(endpoint, options.platform);
  try {
    if (!fs.lstatSync(bound).isSocket())
      return "not-a-socket";
    fs.unlinkSync(bound);
    return "unlinked";
  } catch {
    return "absent";
  }
}
function classifyIpcSocketName(name) {
  const workspace = /^pi-lens-mcp-([0-9a-f]{16})\.sock$/.exec(name);
  const workspaceHash2 = workspace?.[1];
  if (workspace && workspaceHash2 !== void 0) {
    return { kind: "workspace", hash: workspaceHash2 };
  }
  const pidScoped = /^pi-lens-mcp-(\d+)-diagnostics-([0-9a-f]{16})\.sock$/.exec(name);
  const pidScopedPid = pidScoped?.[1];
  const pidScopedHash = pidScoped?.[2];
  if (pidScoped && pidScopedPid !== void 0 && pidScopedHash !== void 0) {
    return {
      kind: "pid-scoped",
      pid: Number.parseInt(pidScopedPid, 10),
      hash: pidScopedHash
    };
  }
  return void 0;
}
function probeIpcSocketListener(socketPath, timeoutMs = 250) {
  return new Promise((resolve2) => {
    let settled = false;
    const finish = (value) => {
      if (settled)
        return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      resolve2(value);
    };
    const timer = setTimeout(() => finish("indeterminate"), timeoutMs);
    timer.unref();
    const socket = net.createConnection(socketPath);
    socket.on("connect", () => finish("live"));
    socket.on("error", (cause) => finish(isNoListenerError(cause) ? "dead" : "indeterminate"));
  });
}
function isNoListenerError(error) {
  const code = error?.code;
  return code === "ENOENT" || code === "ECONNREFUSED";
}
function contentHash(content) {
  return hashContentBytes(Buffer.from(content, "utf8"));
}
function requestOverWarmIpc(target, timeoutMs, buildRequest, validate) {
  const { endpoint } = target;
  if (!boundUnixSocketKeepsIdentity(endpoint, target))
    return Promise.resolve({ available: false, reason: "no-listener" });
  return new Promise((resolve2) => {
    let settled = false;
    const finish = (value) => {
      if (settled)
        return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      resolve2(value);
    };
    const deadlineAt = Date.now() + timeoutMs;
    const socket = net.createConnection(boundUnixSocketPath(endpoint));
    socket.setEncoding("utf8");
    const timer = setTimeout(() => finish({ available: false, reason: "timeout" }), timeoutMs);
    timer.unref();
    socket.on("connect", () => {
      socket.write(`${JSON.stringify(buildRequest(deadlineAt))}
`);
    });
    socket.on("data", createWarmIpcLineReader((line) => {
      try {
        const message = JSON.parse(line);
        const result = message.result;
        if (message.error || !result) {
          finish({ available: false, reason: "ipc-error" });
          return;
        }
        const reason = validate(result, deadlineAt);
        if (reason === void 0) {
          finish({ available: true, response: result });
        } else {
          finish({ available: false, reason });
        }
      } catch {
        finish({ available: false, reason: "schema-mismatch" });
      }
    }, {
      label: "warm-diagnostics-reply",
      onOverflow: () => finish({ available: false, reason: "ipc-error" })
    }));
    socket.on("error", (error) => finish({
      available: false,
      reason: isNoListenerError(error) ? "no-listener" : "ipc-error"
    }));
    socket.on("close", () => finish({ available: false, reason: "ipc-error" }));
  });
}
function requestWarmDiagnostics(cwd, incumbentPid, file, content, timeoutMs) {
  const expectedHash = contentHash(content);
  return requestOverWarmIpc({
    endpoint: diagnosticsIpcPathForCwd(cwd, incumbentPid),
    ownerPid: incumbentPid
  }, timeoutMs, (deadlineAt) => ({
    route: "diagnostics",
    version: WARM_DIAGNOSTICS_SCHEMA_VERSION,
    file,
    cwd,
    content,
    contentHash: expectedHash,
    deadlineAt
  }), (result, deadlineAt) => {
    if (result.route !== "diagnostics" || result.version !== WARM_DIAGNOSTICS_SCHEMA_VERSION) {
      return "schema-mismatch";
    }
    if (!result.fresh || result.inconclusive || result.contentHash !== expectedHash || result.servedAt > deadlineAt) {
      return "stale-answer";
    }
    return void 0;
  });
}
function requestWarmCodeActions(cwd, incumbentPid, file, expectedContentHash, ranges, timeoutMs) {
  return requestOverWarmIpc({
    endpoint: diagnosticsIpcPathForCwd(cwd, incumbentPid),
    ownerPid: incumbentPid
  }, timeoutMs, (deadlineAt) => ({
    route: "code-actions",
    version: WARM_DIAGNOSTICS_SCHEMA_VERSION,
    file,
    cwd,
    contentHash: expectedContentHash,
    ranges,
    deadlineAt
  }), (result, deadlineAt) => {
    if (result.route !== "code-actions" || result.version !== WARM_DIAGNOSTICS_SCHEMA_VERSION || !Array.isArray(result.actions) || result.actions.length !== ranges.length || result.actions.some((actions) => !Array.isArray(actions))) {
      return "schema-mismatch";
    }
    if (result.contentHash !== expectedContentHash || result.servedAt > deadlineAt) {
      return "stale-answer";
    }
    return void 0;
  });
}
var WARM_TURN_END_SCHEMA_VERSION = 2;
async function requestWarmTurnEnd(cwd, timeoutMs = 55e3) {
  const startedAt = Date.now();
  const first = await requestOverWarmIpc({ endpoint: ipcPathForCwd(cwd) }, timeoutMs, () => ({
    route: "turn-end",
    version: WARM_TURN_END_SCHEMA_VERSION,
    cwd
  }), (result) => result.route === "turn-end" && result.version === WARM_TURN_END_SCHEMA_VERSION ? void 0 : "schema-mismatch");
  if (!first.available || !first.response.deliveryId)
    return first;
  const remainingMs = timeoutMs - (Date.now() - startedAt);
  if (remainingMs <= 0)
    return { available: false, reason: "timeout" };
  const ack = await requestOverWarmIpc({ endpoint: ipcPathForCwd(cwd) }, remainingMs, () => ({
    route: "turn-end-ack",
    version: WARM_TURN_END_SCHEMA_VERSION,
    cwd,
    deliveryId: first.response.deliveryId
  }), (result) => result.route === "turn-end-ack" && result.acknowledged === true ? void 0 : "ipc-error");
  return ack.available ? { available: true, response: first.response } : { available: false, reason: ack.reason };
}
function turnEndStatusPathForCwd(cwd, platform = process.platform) {
  return path.join(os.tmpdir(), `pi-lens-turn-end-${workspaceHash(cwd, platform)}.json`);
}
function readTurnEndStatus(cwd, platform = process.platform) {
  try {
    const raw = fs.readFileSync(turnEndStatusPathForCwd(cwd, platform), "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object")
      return void 0;
    return {
      ran: typeof parsed.ran === "number" ? parsed.ran : 0,
      skipped: typeof parsed.skipped === "number" ? parsed.skipped : 0,
      failed: typeof parsed.failed === "number" ? parsed.failed : 0,
      lastSkipReason: parsed.lastSkipReason,
      lastRunAt: parsed.lastRunAt,
      lastSkipAt: parsed.lastSkipAt,
      lastFailureOperation: parsed.lastFailureOperation,
      lastFailureReason: parsed.lastFailureReason,
      lastFailureAt: parsed.lastFailureAt
    };
  } catch {
    return void 0;
  }
}
function recordTurnEndOutcome(cwd, outcome, platform = process.platform) {
  try {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const previous = readTurnEndStatus(cwd, platform) ?? {
      ran: 0,
      skipped: 0,
      failed: 0
    };
    let next;
    if ("failed" in outcome) {
      next = {
        ...previous,
        failed: previous.failed + 1,
        lastFailureOperation: outcome.operation,
        lastFailureReason: outcome.reason,
        lastFailureAt: now
      };
    } else {
      next = outcome.ran ? { ...previous, ran: previous.ran + 1, lastRunAt: now } : {
        ...previous,
        skipped: previous.skipped + 1,
        lastSkipReason: outcome.reason,
        lastSkipAt: now
      };
    }
    writeFileAtomic(turnEndStatusPathForCwd(cwd, platform), `${JSON.stringify(next)}
`);
  } catch {
  }
}
function requestWarmAnalyze(cwd, file, timeoutMs = 3e4) {
  const endpoint = ipcPathForCwd(cwd);
  if (!boundUnixSocketKeepsIdentity(endpoint))
    return Promise.resolve(void 0);
  return new Promise((resolve2) => {
    let settled = false;
    const finish = (value) => {
      if (settled)
        return;
      settled = true;
      clearTimeout(timer);
      resolve2(value);
    };
    const socket = net.createConnection(boundUnixSocketPath(endpoint));
    socket.setEncoding("utf8");
    const timer = setTimeout(() => {
      socket.destroy();
      finish(void 0);
    }, timeoutMs);
    timer.unref();
    socket.on("connect", () => {
      const request = { file, cwd };
      socket.write(`${JSON.stringify(request)}
`);
    });
    socket.on("data", createWarmIpcLineReader((line) => {
      try {
        const message = JSON.parse(line);
        finish(message.error ? void 0 : message.result);
      } catch {
        finish(void 0);
      }
      socket.end();
    }, {
      label: "warm-analyze-reply",
      // `finish` here only clears the timer and resolves — unlike
      // `requestOverWarmIpc`'s, which destroys the socket itself — so the
      // peer that misframed would otherwise keep an open connection and
      // keep writing into a reader that ignores it.
      onOverflow: () => {
        socket.destroy();
        finish(void 0);
      }
    }));
    socket.on("error", () => finish(void 0));
    socket.on("close", () => finish(void 0));
  });
}
var MAX_FRAMED_LINE_BYTES = DEFAULT_MAX_OUTPUT_BYTES;
function createWarmIpcLineReader(onLine, options) {
  let buffer = "";
  let bufferedBytes = 0;
  let dispatched = false;
  let resyncing = false;
  const overflow = (frameBytes, awaitingNewline) => {
    buffer = "";
    bufferedBytes = 0;
    resyncing = awaitingNewline;
    if (options.continuous !== true)
      dispatched = true;
    incrementDegradationCount({
      kind: "ipc-frame-overflow",
      subject: options.label,
      reason: `discarded ${awaitingNewline ? "an unterminated" : "a complete"} line at ${frameBytes} bytes (limit ${MAX_FRAMED_LINE_BYTES})`,
      metadata: {
        limitBytes: MAX_FRAMED_LINE_BYTES,
        overflowBytes: frameBytes,
        terminated: !awaitingNewline
      }
    });
    options.onOverflow?.();
  };
  return (chunk) => {
    if (dispatched)
      return;
    let from = 0;
    if (resyncing) {
      const end = chunk.indexOf("\n");
      if (end === -1)
        return;
      resyncing = false;
      from = end + 1;
    }
    let newline = chunk.indexOf("\n", from);
    while (newline !== -1) {
      const segment = chunk.slice(from, newline);
      from = newline + 1;
      const frameBytes = bufferedBytes + Buffer.byteLength(segment);
      if (frameBytes > MAX_FRAMED_LINE_BYTES) {
        overflow(frameBytes, false);
        if (dispatched)
          return;
        newline = chunk.indexOf("\n", from);
        continue;
      }
      const line = buffer + segment;
      buffer = "";
      bufferedBytes = 0;
      if (options.continuous !== true) {
        dispatched = true;
        onLine(line);
        return;
      }
      onLine(line);
      newline = chunk.indexOf("\n", from);
    }
    if (from < chunk.length) {
      const rest = chunk.slice(from);
      buffer += rest;
      bufferedBytes += Buffer.byteLength(rest);
    }
    if (bufferedBytes <= MAX_FRAMED_LINE_BYTES)
      return;
    overflow(bufferedBytes, true);
  };
}
function createWarmIpcRequestQueue() {
  let chain = Promise.resolve();
  return {
    enqueue(work) {
      const next = chain.then(work);
      chain = next.catch(() => void 0);
      return next;
    }
  };
}

export {
  WARM_CODE_ACTION_LOOKUP_LIMIT,
  ipcPathForCwd,
  diagnosticsIpcPathForCwd,
  boundUnixSocketPath,
  boundUnixSocketKeepsIdentity,
  unlinkStaleUnixSocket,
  classifyIpcSocketName,
  probeIpcSocketListener,
  contentHash,
  requestWarmDiagnostics,
  requestWarmCodeActions,
  WARM_TURN_END_SCHEMA_VERSION,
  requestWarmTurnEnd,
  readTurnEndStatus,
  recordTurnEndOutcome,
  requestWarmAnalyze,
  createWarmIpcLineReader,
  createWarmIpcRequestQueue
};
