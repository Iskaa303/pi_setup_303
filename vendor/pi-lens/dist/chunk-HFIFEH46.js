import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  formatToolFailure
} from "./chunk-QQGZY2BR.js";
import {
  scannerReportParentDir
} from "./chunk-5HVDD7IA.js";
import {
  LEDGER_FIELD_MAX
} from "./chunk-P7EV5ISR.js";

// dist/clients/report-scan.js
import * as fs from "node:fs";
import * as path from "node:path";
function parseReportJson(toolName, raw) {
  try {
    return JSON.parse(raw);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`unreadable ${toolName} report: ${message}`);
  }
}
async function runReportScan(toolName, spec) {
  const scannedAt = (/* @__PURE__ */ new Date()).toISOString();
  const outDir = fs.mkdtempSync(path.join(scannerReportParentDir(), `pi-lens-${toolName}-`));
  const reportPath = path.join(outDir, `${toolName}-report.json`);
  const failed = (failure) => {
    spec.recordFailure?.(failure);
    return spec.fail(failure);
  };
  try {
    const result = await spec.spawn({ outDir, reportPath });
    if (result.error) {
      const message = result.error.message;
      spec.log?.(`Scan error: ${message}`);
      return failed({
        outcome: "spawn-error",
        scannedAt,
        status: result.status,
        signal: result.signal,
        stderr: result.stderr ?? "",
        errorMessage: message,
        ...result.failure ? { spawnFailure: result.failure } : {},
        summary: message.slice(0, LEDGER_FIELD_MAX)
      });
    }
    const stderr = result.stderr ?? "";
    if (!fs.existsSync(reportPath)) {
      if (result.status !== 0) {
        const reason = formatToolFailure({
          tool: toolName,
          status: result.status,
          // A null exit with a signal is only explainable by the signal, and
          // the four report scanners now say it the same way (#5411).
          signal: result.signal ?? null,
          stderr,
          reportMissing: true,
          ...spec.failureFields ? { fields: spec.failureFields() } : {}
        });
        spec.log?.(reason);
        return failed({
          outcome: "no-report",
          scannedAt,
          status: result.status,
          signal: result.signal,
          stderr,
          summary: reason
        });
      }
      return spec.fail({
        outcome: "no-report",
        scannedAt,
        status: result.status,
        signal: result.signal,
        stderr,
        success: true,
        summary: stderr.trim().split("\n")[0] || "no report produced"
      });
    }
    return await spec.parse(fs.readFileSync(reportPath, "utf-8"), scannedAt, {
      status: result.status,
      signal: result.signal
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    spec.log?.(`Scan error: ${message}`);
    const failure = {
      outcome: "crashed",
      scannedAt,
      status: null,
      signal: void 0,
      stderr: "",
      summary: message.slice(0, LEDGER_FIELD_MAX)
    };
    spec.recordFailure?.(failure);
    return spec.fail(failure);
  } finally {
    try {
      fs.rmSync(outDir, { recursive: true, force: true });
    } catch {
    }
  }
}

export {
  parseReportJson,
  runReportScan
};
