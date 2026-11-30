import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  WORD_INDEX_FORMAT_VERSION,
  WORD_INDEX_MAX_BYTES,
  WordIndexQueryError,
  _resetWordIndexBuildGuardForTests,
  buildWordIndex,
  buildWordIndexAsync,
  buildWordIndexQueryFilter,
  centralityFromReverseDeps,
  collectWordIndexDocs,
  countWordIndexPostingEntries,
  deserializeWordIndex,
  estimateWordIndexResidentBytes,
  flushWordIndexPersistsForTests,
  flushWordIndexRecompactionsForTests,
  getLastWordIndexSerializeWork,
  getWordIndexBuildStatus,
  getWordIndexWireBytes,
  isEmptyWordIndexQuery,
  notifyWordIndexPublished,
  parseWordIndexQuery,
  recordPersistedWordIndexWireBytes,
  refreshWordIndexIncrementally,
  releaseWordIndexMemoAtSettle,
  removeWordIndexDocument,
  removeWordIndexDocumentAsync,
  scheduleWordIndexPersist,
  searchWordIndex,
  serializeWordIndex,
  setWordIndexPublishedListener,
  splitIdentifier,
  tokenizeLine,
  triggerBackgroundWordIndexBuild,
  updateWordIndexDocument,
  updateWordIndexDocumentAsync,
  updateWordIndexDocumentForEdit,
  wordIndexKey,
  wordIndexPersistDebounceMs,
  wordIndexPostingHits
} from "./chunk-AWY7VRWZ.js";
import "./chunk-C35YUZM3.js";
import "./chunk-T4Q2PZN6.js";
import "./chunk-JSJFQQEO.js";
import "./chunk-QYF5S6P6.js";
import "./chunk-KIXC64GU.js";
import "./chunk-HZ3ZUZS5.js";
import "./chunk-ZSIX3SVW.js";
import "./chunk-YTQRWSZF.js";
import "./chunk-S26LC76R.js";
import "./chunk-Y7RZIGUK.js";
import "./chunk-MNZQVSCT.js";
import "./chunk-NXL4FFQQ.js";
export {
  WORD_INDEX_FORMAT_VERSION,
  WORD_INDEX_MAX_BYTES,
  WordIndexQueryError,
  _resetWordIndexBuildGuardForTests,
  buildWordIndex,
  buildWordIndexAsync,
  buildWordIndexQueryFilter,
  centralityFromReverseDeps,
  collectWordIndexDocs,
  countWordIndexPostingEntries,
  deserializeWordIndex,
  estimateWordIndexResidentBytes,
  flushWordIndexPersistsForTests,
  flushWordIndexRecompactionsForTests,
  getLastWordIndexSerializeWork,
  getWordIndexBuildStatus,
  getWordIndexWireBytes,
  isEmptyWordIndexQuery,
  notifyWordIndexPublished,
  parseWordIndexQuery,
  recordPersistedWordIndexWireBytes,
  refreshWordIndexIncrementally,
  releaseWordIndexMemoAtSettle,
  removeWordIndexDocument,
  removeWordIndexDocumentAsync,
  scheduleWordIndexPersist,
  searchWordIndex,
  serializeWordIndex,
  setWordIndexPublishedListener,
  splitIdentifier,
  tokenizeLine,
  triggerBackgroundWordIndexBuild,
  updateWordIndexDocument,
  updateWordIndexDocumentAsync,
  updateWordIndexDocumentForEdit,
  wordIndexKey,
  wordIndexPersistDebounceMs,
  wordIndexPostingHits
};
