import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  normalizeHostToolPath,
  normalizeMapKey,
  relativeInside,
  toPosix,
  walkUpDirs
} from "./chunk-6MWX2J5H.js";

// dist/clients/dispatch/runner-context.js
import * as fs from "node:fs";
import * as path from "node:path";
function resolveAgainstAncestors(cwd, filePath) {
  filePath = normalizeHostToolPath(filePath);
  if (path.isAbsolute(filePath)) {
    return filePath;
  }
  const normalizedRelative = toPosix(filePath);
  const cwdBaseName = toPosix(path.basename(path.resolve(cwd)));
  if (cwdBaseName && (normalizedRelative === cwdBaseName || normalizedRelative.startsWith(`${cwdBaseName}/`))) {
    const trimmedRelative = normalizedRelative === cwdBaseName ? "" : normalizedRelative.slice(cwdBaseName.length + 1);
    const trimmedCandidate = trimmedRelative ? path.resolve(cwd, trimmedRelative) : path.resolve(cwd);
    if (fs.existsSync(trimmedCandidate)) {
      return trimmedCandidate;
    }
  }
  const directCandidate = path.resolve(cwd, filePath);
  if (fs.existsSync(directCandidate)) {
    return directCandidate;
  }
  for (const dir of walkUpDirs(cwd)) {
    const candidate = path.resolve(dir, filePath);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return directCandidate;
}
function resolveRunnerPath(cwd, filePath) {
  return normalizeMapKey(resolveAgainstAncestors(cwd, filePath));
}
function toRunnerDisplayPath(cwd, filePath) {
  const cwdKey = normalizeMapKey(path.resolve(cwd));
  const fileKey = resolveRunnerPath(cwd, filePath);
  return relativeInside(cwdKey, fileKey) || fileKey;
}

export {
  resolveRunnerPath,
  toRunnerDisplayPath
};
