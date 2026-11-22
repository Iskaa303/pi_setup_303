// Run: node --experimental-strip-types --test test/*.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCost, formatDuration, formatStatus, readCostReply } from "../logic.ts";

test("durations read as seconds, minutes, then hours and minutes", () => {
  assert.equal(formatDuration(4_000), "4s");
  assert.equal(formatDuration(59_000), "59s");
  assert.equal(formatDuration(60_000), "1m");
  assert.equal(formatDuration(24 * 60_000 + 30_000), "24m");
  assert.equal(formatDuration(3_600_000), "1h00m");
  assert.equal(formatDuration(3_600_000 + 5 * 60_000), "1h05m");
  assert.equal(formatDuration(-5), "0s");
});

test("cost keeps three decimals under a dollar", () => {
  assert.equal(formatCost(0.0123), "$0.012");
  assert.equal(formatCost(1.2345), "$1.23");
});

test("the status line carries session time, agent spend and the combined total", () => {
  assert.equal(formatStatus({ elapsedMs: 24 * 60_000, parent: 0.1, children: 0.32, available: true }), "⏱ 24m │ agents $0.320 │ $0.420");
  assert.equal(formatStatus({ elapsedMs: 5_000, parent: 0.1, children: 0, available: true }), "⏱ 5s │ $0.100");
});

test("an unreadable async child makes the total a lower bound", () => {
  const text = formatStatus({ elapsedMs: 1_000, parent: 1, children: 2, unresolvedChildren: 2, available: true });
  assert.match(text, /≥\$3\.00/);
});

test("without pi-subagents the line still shows time and says cost is unavailable", () => {
  assert.equal(formatStatus({ elapsedMs: 61_000, parent: 0, children: 0, available: false }), "⏱ 1m │ cost n/a");
});

test("the cost RPC reply shape is read into parent, children and unresolved", () => {
  const report = readCostReply({
    version: 1,
    requestId: "x",
    success: true,
    data: { parent: { cost: 0.25 }, childTotal: { cost: 0.5 }, total: { cost: 0.75 }, unresolvedAsyncChildren: 1 },
  });
  assert.deepEqual(report, { parent: 0.25, children: 0.5, total: 0.75, unresolved: 1 });
  assert.equal(readCostReply({ success: false }), undefined);
  assert.equal(readCostReply(undefined), undefined);
});
