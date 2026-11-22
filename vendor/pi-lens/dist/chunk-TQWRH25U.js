import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);

// dist/clients/json-cache-read.js
import * as fs from "node:fs";
import { promises as fsPromises } from "node:fs";
function readJsonCache(path, validate, onError) {
  try {
    const parsed = JSON.parse(fs.readFileSync(path, "utf-8"));
    return validate(parsed);
  } catch (err) {
    try {
      onError?.(err);
    } catch {
    }
    return void 0;
  }
}
async function readJsonCacheAsync(path, validate, onError) {
  try {
    const raw = await fsPromises.readFile(path, "utf-8");
    const parsed = JSON.parse(raw);
    return validate(parsed);
  } catch (err) {
    try {
      onError?.(err);
    } catch {
    }
    return void 0;
  }
}

export {
  readJsonCache,
  readJsonCacheAsync
};
