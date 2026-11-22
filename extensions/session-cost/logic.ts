/**
 * Pure formatting for the session-cost status line.
 */

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours}h${String(minutes).padStart(2, "0")}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${total}s`;
}

export function formatCost(usd: number): string {
  return `$${usd.toFixed(usd >= 1 ? 2 : 3)}`;
}

export interface CostReport {
  parent?: number;
  children?: number;
  total?: number;
  unresolved?: number;
}

export interface StatusInput {
  elapsedMs: number;
  parent: number;
  children: number;
  unresolvedChildren?: number;
  available: boolean;
}

/**
 * The footer line: how long the session has run, what the agents cost, and the
 * combined figure. A `≥` marks a total that is missing async children whose
 * receipts could not be read.
 */
export function formatStatus(input: StatusInput): string {
  const parts = [`⏱ ${formatDuration(input.elapsedMs)}`];
  if (!input.available) {
    parts.push(`cost n/a`);
    return parts.join(" │ ");
  }
  const total = input.parent + input.children;
  const approx = (input.unresolvedChildren ?? 0) > 0 ? "≥" : "";
  if (input.children > 0) parts.push(`agents ${formatCost(input.children)}`);
  parts.push(`${approx}${formatCost(total)}`);
  return parts.join(" │ ");
}

/** Reads the `cost` RPC reply shape: { parent, children, childTotal, total }. */
export function readCostReply(reply: unknown): CostReport | undefined {
  const data = (reply as { success?: boolean; data?: Record<string, unknown> } | undefined)?.data;
  if (!data) return undefined;
  const usageCost = (value: unknown): number => {
    const cost = (value as { cost?: unknown } | undefined)?.cost;
    return typeof cost === "number" && Number.isFinite(cost) ? cost : 0;
  };
  const childTotal = data.childTotal ?? data.children;
  return {
    parent: usageCost(data.parent),
    children: usageCost(childTotal),
    total: data.total === undefined ? undefined : usageCost(data.total),
    unresolved: typeof data.unresolvedAsyncChildren === "number" ? data.unresolvedAsyncChildren : 0,
  };
}
