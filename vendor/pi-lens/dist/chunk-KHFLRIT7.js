import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  MAX_MEASURED_BYTES,
  measureFile
} from "./chunk-2PWZ7TYM.js";
import "./chunk-5W3R6LFT.js";
import {
  isComplexityLanguageId,
  isComplexitySupportedFile,
  resolveTreeSitterLanguage,
  walk,
  withTreeSitterRoot
} from "./chunk-OTLFVD4R.js";
import "./chunk-Z54ZSOBZ.js";
import "./chunk-JQOW35GN.js";
import "./chunk-T4Q2PZN6.js";
import "./chunk-CIA7X2PZ.js";
import "./chunk-2WJRTKUF.js";
import "./chunk-ORZ3NNEW.js";
import "./chunk-KIXC64GU.js";
import "./chunk-HZ3ZUZS5.js";
import "./chunk-ZSIX3SVW.js";
import "./chunk-ERFG4EMH.js";
import {
  createSubsystemLogger
} from "./chunk-YTQRWSZF.js";
import "./chunk-S26LC76R.js";
import "./chunk-Y7RZIGUK.js";
import "./chunk-LJDODBBZ.js";
import "./chunk-MNZQVSCT.js";
import "./chunk-NXL4FFQQ.js";

// dist/clients/complexity-client.js
import * as fs from "node:fs";
import * as path from "node:path";
var COMMENT_TYPES = /* @__PURE__ */ new Set(["comment", "line_comment", "block_comment"]);
function countTryCatch(root) {
  let count = 0;
  walk(root, (n) => {
    if (n.type === "try_statement")
      count++;
  });
  return count;
}
function countLines(content, root) {
  const lines = content.split(/\r?\n/);
  const commentLineSet = /* @__PURE__ */ new Set();
  walk(root, (n) => {
    if (COMMENT_TYPES.has(n.type)) {
      for (let l = n.startPosition.row; l <= n.endPosition.row; l++) {
        commentLineSet.add(l);
      }
    }
  });
  const codeLines = lines.filter((line, i) => {
    if (line.trim().length === 0)
      return false;
    if (!commentLineSet.has(i))
      return true;
    const stripped = line.replace(/\/\/.*$/, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/#.*$/, "").trim();
    return stripped.length > 0;
  }).length;
  return { codeLines, commentLines: commentLineSet.size };
}
var AI_COMMENT_PATTERNS = [
  /(?:🔍|✅|📝|🔧|🐛|⚠️|🚀|💡|🎯|📌|🏷️|🔑|🏗️|🧪|🗑️|🔄|♻️|📋|🔖|📊|💬|🔥|💎|⭐|🌟|🎨|🛠️)/u,
  /(?:\/\/|#)\s*(Initialize|Setup|Clean up|Create|Define|Check if|Handle|Process|Validate|Return|Get|Set|Add|Remove|Update|Fetch)\b/i,
  /(?:\/\/|#)\s*(This function|This method|This code|Here we|Now we)\b/i,
  /\/\*\*?\s*(Overview|Summary|Description|Example|Usage)\s*\*?\//i
];
function countAICommentPatterns(sourceText) {
  let count = 0;
  for (const line of sourceText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*") || trimmed.startsWith("#")) {
      for (const pattern of AI_COMMENT_PATTERNS) {
        if (pattern.test(line)) {
          count++;
          break;
        }
      }
    }
  }
  return count;
}
function calculateCodeEntropy(sourceText) {
  const tokens = sourceText.replace(/\/\/.*/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/["'`][^"'`]*["'`]/g, "STR").replace(/\b\d+(\.\d+)?\b/g, "NUM").split(/[\s\n\r\t,;:()[\]{}=<>!&|+\-*/%^~?]+/).filter((t) => t.length > 0);
  if (tokens.length === 0)
    return 0;
  const freq = /* @__PURE__ */ new Map();
  for (const token of tokens)
    freq.set(token, (freq.get(token) || 0) + 1);
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / tokens.length;
    if (p > 0)
      entropy -= p * Math.log2(p);
  }
  return entropy;
}
function calculateMaintainabilityIndex(cyclomatic, loc, comments) {
  if (loc === 0)
    return 100;
  const lnLOC = Math.log(loc);
  let mi = (171 - 0.23 * cyclomatic - 16.2 * lnLOC) * 100 / 171;
  const commentBonus = Math.min(10, comments / loc * 50);
  mi += commentBonus;
  return Math.max(0, Math.min(100, mi));
}
function countSingleUseFunctions(functions) {
  return functions.filter((f) => f.length < 10 && f.cyclomatic <= 2 && /^(get|set|check|is|has|validate|format|parse|convert|create|make)/i.test(f.name)).length;
}
var ComplexityClient = class {
  log;
  constructor(verbose = false) {
    this.log = verbose ? createSubsystemLogger("complexity") : () => {
    };
  }
  /** True if the file's grammar has a complexity node mapping.
   *
   * Delegates to the module-free predicate in `tree-sitter-shared.ts`: the
   * same question is asked by `handleToolCallImpl` BEFORE the analyzer
   * bootstrap is loaded (#2467), and two copies of it would be two answers. */
  isSupportedFile(filePath) {
    return isComplexitySupportedFile(filePath);
  }
  /** Analyze complexity metrics for a file (null if unsupported / unparseable). */
  async analyzeFile(filePath) {
    const absolutePath = path.resolve(filePath);
    const languageId = resolveTreeSitterLanguage(absolutePath);
    if (!languageId || !isComplexityLanguageId(languageId))
      return null;
    let content;
    try {
      if (!fs.existsSync(absolutePath))
        return null;
      content = fs.readFileSync(absolutePath, "utf-8");
    } catch (err) {
      this.log(`Read error for ${filePath}: ${err.message}`);
      return null;
    }
    try {
      const parsed = await withTreeSitterRoot(absolutePath, content, (root) => this.computeMetrics(absolutePath, content, root, languageId), "complexity");
      return parsed.parsed ? parsed.value : null;
    } catch (err) {
      this.log(`Analysis error for ${filePath}: ${err.message}`);
      return null;
    }
  }
  computeMetrics(absolutePath, content, root, languageId) {
    const { codeLines, commentLines } = countLines(content, root);
    const keyFunctions = Buffer.byteLength(content, "utf-8") <= MAX_MEASURED_BYTES;
    const file = measureFile(root, languageId, keyFunctions);
    const functions = file.functions.map((f) => ({
      name: f.name,
      line: f.line,
      length: f.length,
      cyclomatic: f.cyclomatic - 1,
      cognitive: f.cognitive,
      nestingDepth: f.nesting
    }));
    const funcStats = this.aggregateFunctionStats(functions);
    return {
      filePath: path.relative(process.cwd(), absolutePath),
      maxNestingDepth: file.nesting,
      avgFunctionLength: funcStats.avgLength,
      maxFunctionLength: funcStats.maxLength,
      functionCount: functions.length,
      cyclomaticComplexity: funcStats.avgCyclomatic,
      maxCyclomaticComplexity: funcStats.maxCyclomatic,
      cognitiveComplexity: file.cognitive,
      maintainabilityIndex: Math.round(calculateMaintainabilityIndex(funcStats.avgCyclomatic, codeLines, commentLines) * 10) / 10,
      linesOfCode: codeLines,
      commentLines,
      codeEntropy: Math.round(calculateCodeEntropy(content) * 100) / 100,
      maxParamsInFunction: Math.max(0, ...file.functions.map((f) => f.parameters)),
      aiCommentPatterns: countAICommentPatterns(content),
      singleUseFunctions: countSingleUseFunctions(functions),
      tryCatchCount: countTryCatch(root),
      functions,
      measuredFunctions: keyFunctions ? file.functions : void 0
    };
  }
  aggregateFunctionStats(functions) {
    if (functions.length === 0) {
      return { avgLength: 0, maxLength: 0, avgCyclomatic: 1, maxCyclomatic: 1 };
    }
    const lengths = functions.map((f) => f.length);
    const cyclomatics = functions.map((f) => f.cyclomatic);
    const sum = (arr) => arr.reduce((a, b) => a + b, 0);
    return {
      avgLength: Math.round(sum(lengths) / lengths.length),
      maxLength: Math.max(...lengths),
      avgCyclomatic: Math.max(1, Math.round(sum(cyclomatics) / cyclomatics.length)),
      maxCyclomatic: Math.max(1, Math.max(...cyclomatics))
    };
  }
};
export {
  ComplexityClient
};
