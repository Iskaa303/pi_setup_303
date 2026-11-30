import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  getProjectDataDir
} from "./chunk-ORZ3NNEW.js";
import "./chunk-KIXC64GU.js";
import "./chunk-ZSIX3SVW.js";
import "./chunk-ERFG4EMH.js";
import "./chunk-YTQRWSZF.js";
import "./chunk-S26LC76R.js";
import {
  redactSecrets
} from "./chunk-Y7RZIGUK.js";
import "./chunk-LJDODBBZ.js";
import "./chunk-MNZQVSCT.js";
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
