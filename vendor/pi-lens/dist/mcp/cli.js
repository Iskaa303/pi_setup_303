#!/usr/bin/env node
import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  buildOrUpdateGraph,
  flushReviewGraphPersist,
  getGraphBuildInfoForGraph,
  getLastGraphBuildInfo,
  getLastReviewGraphBuildAttempt,
  graphWasmTrapDetail,
  reviewGraphCachePath
} from "../chunk-W2JPGW7Q.js";
import "../chunk-3MED75HT.js";
import "../chunk-PKLB2XJL.js";
import "../chunk-EXHSWN3P.js";
import "../chunk-35UJUF27.js";
import "../chunk-XIMYZ3JA.js";
import "../chunk-YIEHUKX2.js";
import "../chunk-J7VNGHLN.js";
import "../chunk-AB26NAHA.js";
import "../chunk-5HVDD7IA.js";
import "../chunk-B2QO7GHY.js";
import "../chunk-5W3R6LFT.js";
import "../chunk-S7KUDW73.js";
import "../chunk-KSQJBGRO.js";
import "../chunk-H6DNTQ4V.js";
import {
  isTreeSitterWasmAborted
} from "../chunk-4GLSO2EM.js";
import "../chunk-Z54ZSOBZ.js";
import "../chunk-2DWNYVUN.js";
import "../chunk-6HWVI6MI.js";
import "../chunk-HMXWZUQW.js";
import "../chunk-MET776XM.js";
import "../chunk-BQ72NQQM.js";
import "../chunk-BYIEU4E4.js";
import "../chunk-NAACKIKT.js";
import "../chunk-6MDWNZ7E.js";
import "../chunk-2APSZHHI.js";
import "../chunk-62PIU4TO.js";
import "../chunk-2BEMIWEW.js";
import "../chunk-IJYGIDF4.js";
import "../chunk-YOMLAKU6.js";
import "../chunk-T2D2WWP6.js";
import "../chunk-25CAONWT.js";
import "../chunk-WWZLT6AM.js";
import "../chunk-DKXIUGNA.js";
import "../chunk-LDPY22FS.js";
import "../chunk-HOWHAKXO.js";
import "../chunk-WJ7GY5WJ.js";
import "../chunk-WA6U2URH.js";
import "../chunk-TABDCX35.js";
import "../chunk-TQWRH25U.js";
import "../chunk-UYXV5NIS.js";
import "../chunk-M3QGXGY4.js";
import "../chunk-GIK6VUCY.js";
import "../chunk-QYF5S6P6.js";
import "../chunk-N2U644ZW.js";
import "../chunk-SL4G67AP.js";
import "../chunk-DLGJYQML.js";
import "../chunk-CIA7X2PZ.js";
import {
  setProjectTrustState
} from "../chunk-EKQDQPX6.js";
import {
  logExtension
} from "../chunk-P7EV5ISR.js";
import "../chunk-S26LC76R.js";
import "../chunk-HUWW77QY.js";
import "../chunk-LJDODBBZ.js";
import {
  FactStore
} from "../chunk-NHHS5T52.js";
import "../chunk-6MWX2J5H.js";
import "../chunk-NXL4FFQQ.js";

// dist/mcp/cli.js
import * as fs from "node:fs";
import * as path from "node:path";
process.env.PI_LENS_GRAPH_PERSIST_DEBOUNCE_MS = "3600000";
function cwdArg() {
  const equals = process.argv.find((arg) => arg.startsWith("--cwd="));
  if (equals)
    return equals.slice("--cwd=".length);
  const index = process.argv.indexOf("--cwd");
  if (index >= 0) {
    const value = process.argv[index + 1];
    if (!value || value.startsWith("-"))
      throw new Error("--cwd requires a directory");
    return value;
  }
  return process.cwd();
}
var FAILED = /* @__PURE__ */ Symbol("build-graph-failed");
function fail(reason) {
  process.stderr.write(`pi-lens build-graph failed: ${reason}
`);
  process.exitCode = 1;
  throw FAILED;
}
async function buildGraph() {
  const cwd = path.resolve(cwdArg());
  let stat;
  try {
    stat = fs.statSync(cwd);
  } catch (err) {
    fail(`cannot access cwd ${cwd}: ${err.message}`);
  }
  if (!stat.isDirectory())
    fail(`cwd is not a directory: ${cwd}`);
  const startedAt = Date.now();
  const graph = await buildOrUpdateGraph(cwd, [], new FactStore("mcp-cli"));
  const attempt = getLastReviewGraphBuildAttempt(cwd);
  if (!attempt || attempt.outcome !== "succeeded") {
    fail(attempt?.reason ?? attempt?.outcome ?? "build produced no result");
  }
  const persisted = flushReviewGraphPersist(cwd);
  if (!persisted.ok) {
    const buildInfo = getLastGraphBuildInfo();
    const snapshotPath = reviewGraphCachePath(cwd);
    if (!buildInfo.graphChanged && fs.existsSync(snapshotPath)) {
      const bytes = fs.statSync(snapshotPath).size;
      const durationMs2 = Date.now() - startedAt;
      process.stdout.write(`pi-lens build-graph: snapshot already current (mode=${buildInfo.mode}) files=${graph.fileNodes.size} nodes=${graph.nodes.size} edges=${graph.edges.length} jsonBytes=${bytes} durationMs=${durationMs2}
`);
      return;
    }
    fail(persisted.reason ?? "graph snapshot was not persisted");
  }
  const durationMs = Date.now() - startedAt;
  const coverage = persisted.coverage;
  const wasmTrappedFiles = getGraphBuildInfoForGraph(graph).wasmTrappedFiles ?? 0;
  const wasmAborted = isTreeSitterWasmAborted();
  if (wasmAborted || wasmTrappedFiles > 0) {
    const degraded = wasmAborted ? "review graph degraded \u2014 tree-sitter disabled for this process until restart" : graphWasmTrapDetail(wasmTrappedFiles);
    const recovery = wasmAborted ? "" : "those files were skipped and are re-extracted on the next build; ";
    process.stdout.write(`pi-lens build-graph: ${degraded}; ${recovery}` + (coverage?.partial ? `PARTIAL persist (cap=${coverage.cap} exceeded) persistedNodes=${coverage.persistedNodes}/${coverage.totalNodes} persistedEdges=${coverage.persistedEdges}/${coverage.totalEdges} ` : "") + `files=${graph.fileNodes.size} nodes=${graph.nodes.size} edges=${graph.edges.length} elements=${persisted.elements} jsonBytes=${persisted.bytes} durationMs=${durationMs}
`);
    return;
  }
  if (coverage?.partial) {
    process.stdout.write(`pi-lens build-graph: PARTIAL persist (cap=${coverage.cap} exceeded) files=${graph.fileNodes.size} nodes=${graph.nodes.size} edges=${graph.edges.length} persistedNodes=${coverage.persistedNodes}/${coverage.totalNodes} persistedEdges=${coverage.persistedEdges}/${coverage.totalEdges} elements=${persisted.elements} jsonBytes=${persisted.bytes} durationMs=${durationMs}
`);
    return;
  }
  process.stdout.write(`pi-lens build-graph: files=${graph.fileNodes.size} nodes=${graph.nodes.size} edges=${graph.edges.length} elements=${persisted.elements} jsonBytes=${persisted.bytes} durationMs=${durationMs}
`);
}
async function main() {
  setProjectTrustState("trusted");
  logExtension({
    subsystem: "project-trust",
    level: "debug",
    message: "build-graph: workspace trust belongs to the calling client; pi trust not consulted"
  });
  const command = process.argv[2];
  if (command !== "build-graph") {
    fail("usage: pi-lens build-graph [--cwd <dir>]");
  }
  await buildGraph();
}
main().catch((err) => {
  if (err === FAILED)
    return;
  process.stderr.write(`pi-lens build-graph failed: ${err instanceof Error ? err.message : String(err)}
`);
  process.exitCode = 1;
});
