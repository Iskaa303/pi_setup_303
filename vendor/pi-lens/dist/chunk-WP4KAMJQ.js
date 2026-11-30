import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  PROJECT_SNAPSHOT_MAX_WARM_ROOTS,
  PROJECT_SNAPSHOT_VERSION,
  SNAPSHOT_PARSE_CACHE_MAX,
  _failedSnapshotPersistKeysForTests,
  _getAuthoritativeSnapshotCacheKeysForTests,
  _projectSnapshotParseCacheRetainsWordIndexForTests,
  _resetProjectSnapshotParseCacheForTests,
  _seedFailedSnapshotPersistForTests,
  _seedSnapshotParseCacheForTests,
  _seedSuccessfulSnapshotPersistForTests,
  _snapshotParseCacheGetForTests,
  _snapshotParseCacheKeysForTests,
  _stripTopLevelJsonKeysForTests,
  _successfulSnapshotPersistGetForTests,
  _successfulSnapshotPersistKeysForTests,
  buildProjectSnapshotFromRuntime,
  flushProjectSnapshotPersistsForTests,
  getLastNarrowParseDigestForTests,
  getProjectSnapshotLegacyPath,
  getProjectSnapshotMetaPath,
  getProjectSnapshotPath,
  getProjectSnapshotPersistErrorForTests,
  getProjectSnapshotPersistStateForTests,
  getProjectSnapshotPersistWorkerHeapStatistics,
  getSnapshotBodyReadCountForTests,
  hydrateRuntimeFromProjectSnapshot,
  hydrateRuntimeFromProjectSnapshotIfIdle,
  isProjectSnapshotFresh,
  isProjectSnapshotMetaStale,
  loadProjectSnapshot,
  loadProjectSnapshotExportsAndRules,
  loadProjectSnapshotWithoutWordIndex,
  readProjectSnapshotMeta,
  refreshProjectSnapshotPersistWorkerHeapStatistics,
  resetLastNarrowParseDigestForTests,
  resetProjectSnapshotPersistWorkerForTests,
  resetSnapshotBodyReadCountForTests,
  runSnapshotPersistExitFlushForTests,
  saveProjectSnapshot,
  saveRuntimeProjectSnapshot,
  setProjectSnapshotGenerationGateForTests,
  setProjectSnapshotPromotionSeamForTests,
  snapshotWorkerEnabled,
  terminateProjectSnapshotPersistWorkerForTests,
  waitForProjectSnapshotPersistsForTests
} from "./chunk-6JUR6LMP.js";
import "./chunk-AWY7VRWZ.js";
import "./chunk-C35YUZM3.js";
import "./chunk-T4Q2PZN6.js";
import "./chunk-2BEMIWEW.js";
import "./chunk-IJYGIDF4.js";
import "./chunk-TQWRH25U.js";
import "./chunk-ORZ3NNEW.js";
import "./chunk-JSJFQQEO.js";
import "./chunk-QYF5S6P6.js";
import "./chunk-KIXC64GU.js";
import "./chunk-HZ3ZUZS5.js";
import "./chunk-ZSIX3SVW.js";
import "./chunk-ERFG4EMH.js";
import "./chunk-YTQRWSZF.js";
import "./chunk-S26LC76R.js";
import "./chunk-Y7RZIGUK.js";
import "./chunk-LJDODBBZ.js";
import "./chunk-MNZQVSCT.js";
import "./chunk-NXL4FFQQ.js";
export {
  PROJECT_SNAPSHOT_MAX_WARM_ROOTS,
  PROJECT_SNAPSHOT_VERSION,
  SNAPSHOT_PARSE_CACHE_MAX,
  _failedSnapshotPersistKeysForTests,
  _getAuthoritativeSnapshotCacheKeysForTests,
  _projectSnapshotParseCacheRetainsWordIndexForTests,
  _resetProjectSnapshotParseCacheForTests,
  _seedFailedSnapshotPersistForTests,
  _seedSnapshotParseCacheForTests,
  _seedSuccessfulSnapshotPersistForTests,
  _snapshotParseCacheGetForTests,
  _snapshotParseCacheKeysForTests,
  _stripTopLevelJsonKeysForTests,
  _successfulSnapshotPersistGetForTests,
  _successfulSnapshotPersistKeysForTests,
  buildProjectSnapshotFromRuntime,
  flushProjectSnapshotPersistsForTests,
  getLastNarrowParseDigestForTests,
  getProjectSnapshotLegacyPath,
  getProjectSnapshotMetaPath,
  getProjectSnapshotPath,
  getProjectSnapshotPersistErrorForTests,
  getProjectSnapshotPersistStateForTests,
  getProjectSnapshotPersistWorkerHeapStatistics,
  getSnapshotBodyReadCountForTests,
  hydrateRuntimeFromProjectSnapshot,
  hydrateRuntimeFromProjectSnapshotIfIdle,
  isProjectSnapshotFresh,
  isProjectSnapshotMetaStale,
  loadProjectSnapshot,
  loadProjectSnapshotExportsAndRules,
  loadProjectSnapshotWithoutWordIndex,
  readProjectSnapshotMeta,
  refreshProjectSnapshotPersistWorkerHeapStatistics,
  resetLastNarrowParseDigestForTests,
  resetProjectSnapshotPersistWorkerForTests,
  resetSnapshotBodyReadCountForTests,
  runSnapshotPersistExitFlushForTests,
  saveProjectSnapshot,
  saveRuntimeProjectSnapshot,
  setProjectSnapshotGenerationGateForTests,
  setProjectSnapshotPromotionSeamForTests,
  snapshotWorkerEnabled,
  terminateProjectSnapshotPersistWorkerForTests,
  waitForProjectSnapshotPersistsForTests
};
