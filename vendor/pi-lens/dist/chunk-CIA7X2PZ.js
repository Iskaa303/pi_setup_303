import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);

// dist/clients/content-stamp.js
import { createHash } from "node:crypto";
import * as fs from "node:fs";
var CONTENT_HASH_MAX_BYTES = 4 * 1024 * 1024;
function hashContentBytes(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function hashFileBytes(filePath) {
  return hashContentBytes(fs.readFileSync(filePath));
}
function stampContentBytes(bytes, mtimeMs) {
  return {
    size: bytes.byteLength,
    mtimeMs,
    ...bytes.byteLength <= CONTENT_HASH_MAX_BYTES ? { sha256: hashContentBytes(bytes) } : {}
  };
}

export {
  CONTENT_HASH_MAX_BYTES,
  hashContentBytes,
  hashFileBytes,
  stampContentBytes
};
