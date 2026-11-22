/**
 * session-cost — what this session has cost, and how long it has been running.
 *
 * pi's own footer counts the parent session. Subagent spend lives in
 * pi-subagents, which exposes it as data over its in-process RPC (`cost`)
 * instead of in pi's usage totals. This extension asks for that report on turn
 * boundaries and shows one line: session time │ agents │ combined total.
 *
 * With pi-subagents absent the line still shows session time, and says the cost
 * is unavailable rather than pretending it is zero.
 */

import { randomUUID } from "node:crypto";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { formatCost, formatDuration, formatStatus, readCostReply, type CostReport } from "./logic.js";

const STATUS_ID = "session-cost";
const REFRESH_MS = 30_000;
const RPC_TIMEOUT_MS = 4_000;

let startedAt = Date.now();
let latest: CostReport | undefined;

/** Asks pi-subagents for its parent+child accounting. Undefined if it is absent. */
function askCost(pi: ExtensionAPI): Promise<CostReport | undefined> {
  return new Promise((resolve) => {
    const requestId = randomUUID();
    const channel = `subagents:rpc:v1:reply:${requestId}`;
    const done = (value: CostReport | undefined) => {
      clearTimeout(timer);
      pi.events.off?.(channel, handler);
      resolve(value);
    };
    const handler = (reply: unknown) => done(readCostReply(reply));
    const timer = setTimeout(() => done(undefined), RPC_TIMEOUT_MS);
    pi.events.on(channel, handler);
    try {
      pi.events.emit("subagents:rpc:v1:request", { version: 1, requestId, method: "cost", params: {} });
    } catch {
      done(undefined);
    }
  });
}

function paint(ctx: ExtensionContext): void {
  const parent = latest?.parent ?? 0;
  const children = latest?.children ?? 0;
  ctx.ui.setStatus(
    STATUS_ID,
    formatStatus({
      elapsedMs: Date.now() - startedAt,
      parent,
      children,
      unresolvedChildren: latest?.unresolved,
      available: latest !== undefined,
    }),
  );
}

async function refresh(pi: ExtensionAPI, ctx: ExtensionContext): Promise<void> {
  const report = await askCost(pi);
  if (report) latest = report;
  paint(ctx);
}

export default function sessionCost(pi: ExtensionAPI) {
  let timer: NodeJS.Timeout | undefined;

  pi.on("session_start", async (_event, ctx) => {
    startedAt = Date.now();
    latest = undefined;
    paint(ctx);
    timer = setInterval(() => void refresh(pi, ctx), REFRESH_MS);
    timer.unref?.();
    await refresh(pi, ctx);
  });

  // Turn boundaries are the documented moment to ask: the report walks the
  // session branch, so a timer alone would show stale agent spend.
  for (const event of ["turn_end", "agent_end", "agent_settled"] as const) {
    pi.on(event, async (_event, ctx) => {
      await refresh(pi, ctx);
    });
  }

  pi.on("session_shutdown", () => {
    if (timer) clearInterval(timer);
    timer = undefined;
  });

  pi.registerCommand("session-cost", {
    description: "Show session time, parent cost, subagent cost and the combined total",
    handler: async (_args, ctx) => {
      const report = await askCost(pi);
      if (report) latest = report;
      if (!report) {
        ctx.ui.notify(`Session time ${formatDuration(Date.now() - startedAt)} — subagent cost unavailable (pi-subagents not loaded).`, "warning");
        return;
      }
      const unresolved = (report.unresolved ?? 0) > 0 ? ` (${report.unresolved} async children unreadable: lower bound)` : "";
      ctx.ui.notify(
        [
          `Session time: ${formatDuration(Date.now() - startedAt)}`,
          `Parent: ${formatCost(report.parent ?? 0)}`,
          `Subagents: ${formatCost(report.children ?? 0)}`,
          `Total: ${formatCost((report.parent ?? 0) + (report.children ?? 0))}${unresolved}`,
        ].join("\n"),
        "info",
      );
      paint(ctx);
    },
  });
}
