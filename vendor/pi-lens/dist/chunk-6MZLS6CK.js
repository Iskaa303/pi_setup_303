import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  getProjectDataDir
} from "./chunk-M3QGXGY4.js";
import "./chunk-N2U644ZW.js";
import "./chunk-DLGJYQML.js";
import "./chunk-EKQDQPX6.js";
import "./chunk-P7EV5ISR.js";
import "./chunk-S26LC76R.js";
import {
  redactSecrets
} from "./chunk-HUWW77QY.js";
import "./chunk-LJDODBBZ.js";
import "./chunk-6MWX2J5H.js";
import "./chunk-NXL4FFQQ.js";

// dist/clients/fix-worklog.js
import * as fs from "node:fs";
import * as path from "node:path";
function getWorklogPath(cwd) {
  return path.join(getProjectDataDir(cwd), "worklog.jsonl");
}
function appendToWorklog(cwd, diagnostics, autoFixed, identity) {
  if (diagnostics.length === 0)
    return;
  const worklogPath = getWorklogPath(cwd);
  try {
    fs.mkdirSync(path.dirname(worklogPath), { recursive: true });
    const timestamp = (/* @__PURE__ */ new Date()).toISOString();
    const model = identity?.model?.trim() || void 0;
    const provider = identity?.provider?.trim() || void 0;
    const lines = diagnostics.map((d) => {
      const entry = {
        timestamp,
        filePath: d.filePath,
        rule: d.rule ?? d.id ?? "unknown",
        tool: d.tool,
        message: d.message,
        line: d.line ?? 1,
        column: d.column,
        fixable: d.fixable ?? false,
        fixSuggestion: d.fixSuggestion,
        autoFixed,
        model,
        provider
      };
      return JSON.stringify(entry);
    }).join("\n") + "\n";
    fs.appendFileSync(worklogPath, redactSecrets(lines), "utf8");
  } catch {
  }
}
function readWorklog(cwd) {
  const worklogPath = getWorklogPath(cwd);
  try {
    const raw = fs.readFileSync(worklogPath, "utf8");
    return raw.split(/\r?\n/).filter(Boolean).flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}
export {
  appendToWorklog,
  getWorklogPath,
  readWorklog
};
