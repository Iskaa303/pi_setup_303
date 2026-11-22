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
} from "./chunk-MET776XM.js";
import "./chunk-BQ72NQQM.js";
import "./chunk-BYIEU4E4.js";
import "./chunk-NAACKIKT.js";
import "./chunk-2BEMIWEW.js";
import "./chunk-IJYGIDF4.js";
import "./chunk-TQWRH25U.js";
import "./chunk-UYXV5NIS.js";
import "./chunk-M3QGXGY4.js";
import "./chunk-GIK6VUCY.js";
import "./chunk-QYF5S6P6.js";
import "./chunk-N2U644ZW.js";
import "./chunk-SL4G67AP.js";
import "./chunk-DLGJYQML.js";
import "./chunk-EKQDQPX6.js";
import "./chunk-P7EV5ISR.js";
import "./chunk-S26LC76R.js";
import "./chunk-HUWW77QY.js";
import "./chunk-LJDODBBZ.js";
import "./chunk-6MWX2J5H.js";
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
