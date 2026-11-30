import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  GRAPH_PERSIST_MAX_ELEMENTS_DEFAULT,
  REVIEW_GRAPH_VERSION,
  _getReviewGraphCacheStateForTests,
  _getReviewGraphRebuildCountersForTests,
  _getReviewGraphWorkspaceCacheKeysForTests,
  _getReviewGraphWorkspaceGraphForTests,
  _persistedCoverageForTests,
  _readReviewGraphCheckpointForTests,
  _resetCwdWorktreeMismatchLogForTests,
  _resetReviewGraphBuildAttemptsForTests,
  _resetReviewGraphExtractorCacheForTests,
  _resetReviewGraphRebuildCountersForTests,
  _resetReviewGraphSizeSkipTtlForTests,
  _resetReviewGraphSizeSkipVerdictsForTests,
  _resetReviewGraphSourcePathMemoForTests,
  _resetReviewGraphStageSweepForTests,
  _setLastGraphBuildInfoForTests,
  _setReviewGraphBuildGateForTests,
  _setReviewGraphEntryBudgetForTests,
  _setReviewGraphEntryCounterForTests,
  _setReviewGraphWorkspaceEntryForTests,
  _setSessionReviewGraphFactForTests,
  buildOrUpdateGraph,
  captureReviewGraphStructuralIr,
  clearGraphCache,
  clearReviewGraphWorkspaceCache,
  estimateReviewGraphStoreBytes,
  extractSymbolsAndRefsFromGraph,
  flushReviewGraphPersist,
  flushReviewGraphPersistsForExitForTests,
  flushReviewGraphPersistsForTests,
  formatReviewGraphRevisionDriftNote,
  getCachedReviewGraph,
  getCheckpointOffloadCountForTests,
  getGraphBuildInfoForGraph,
  getGraphImportChanges,
  getGraphSourceFiles,
  getLastGraphBuildInfo,
  getLastReviewGraphBuildAttempt,
  getReviewGraphCacheIdentity,
  getReviewGraphPersistWorkerHeapStatistics,
  getReviewGraphRevisionDrift,
  getReviewGraphSizeSkipVerdict,
  getReviewGraphWorkerFallbackReasonForTests,
  getReviewGraphWorkspaceCacheSnapshot,
  graphBuildInfoIsTrustworthy,
  graphCheckpointMinIntervalMs,
  graphPersistDebounceMs,
  graphWasmTrapDetail,
  isGraphBuildInFlight,
  isReviewGraphMigrationNeeded,
  mapKindToTreeSitterLanguage,
  refreshReviewGraphPersistWorkerHeapStatistics,
  resetReviewGraphPersistWorkerForTests,
  reviewGraphCachePath,
  seqFastpathEnabled,
  terminateReviewGraphPersistWorkerForTests,
  waitForReviewGraphPersistsForTests
} from "./chunk-L2YKUB2B.js";
import "./chunk-3MED75HT.js";
import "./chunk-PKLB2XJL.js";
import "./chunk-EQ5NALIN.js";
import "./chunk-3KE66V2T.js";
import "./chunk-XFZZQLEZ.js";
import "./chunk-XIMYZ3JA.js";
import "./chunk-OJIZ64FD.js";
import "./chunk-GUV42MXY.js";
import "./chunk-5YQNMUHO.js";
import "./chunk-5W3R6LFT.js";
import "./chunk-I5D3QZCJ.js";
import "./chunk-BHKPQ2ND.js";
import "./chunk-4A2SGAXD.js";
import "./chunk-OTLFVD4R.js";
import "./chunk-Z54ZSOBZ.js";
import "./chunk-JQOW35GN.js";
import "./chunk-6HWVI6MI.js";
import "./chunk-GLIUVMXI.js";
import "./chunk-6JUR6LMP.js";
import "./chunk-AWY7VRWZ.js";
import "./chunk-C35YUZM3.js";
import "./chunk-T4Q2PZN6.js";
import "./chunk-S52RCR54.js";
import "./chunk-2APSZHHI.js";
import "./chunk-JN5MSHJ3.js";
import "./chunk-CIA7X2PZ.js";
import "./chunk-2BEMIWEW.js";
import "./chunk-IJYGIDF4.js";
import "./chunk-4DQA2IHL.js";
import "./chunk-VOLD4JAH.js";
import "./chunk-IORE4LYE.js";
import "./chunk-Z2ENTKOI.js";
import "./chunk-O7DDJSJ7.js";
import "./chunk-2WJRTKUF.js";
import "./chunk-AZ6PKBA7.js";
import "./chunk-27ODEKUK.js";
import "./chunk-X4K37U5L.js";
import "./chunk-UKK4JQ53.js";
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
import "./chunk-DZ6JBREH.js";
import "./chunk-MNZQVSCT.js";
import "./chunk-NXL4FFQQ.js";
export {
  GRAPH_PERSIST_MAX_ELEMENTS_DEFAULT,
  REVIEW_GRAPH_VERSION,
  _getReviewGraphCacheStateForTests,
  _getReviewGraphRebuildCountersForTests,
  _getReviewGraphWorkspaceCacheKeysForTests,
  _getReviewGraphWorkspaceGraphForTests,
  _persistedCoverageForTests,
  _readReviewGraphCheckpointForTests,
  _resetCwdWorktreeMismatchLogForTests,
  _resetReviewGraphBuildAttemptsForTests,
  _resetReviewGraphExtractorCacheForTests,
  _resetReviewGraphRebuildCountersForTests,
  _resetReviewGraphSizeSkipTtlForTests,
  _resetReviewGraphSizeSkipVerdictsForTests,
  _resetReviewGraphSourcePathMemoForTests,
  _resetReviewGraphStageSweepForTests,
  _setLastGraphBuildInfoForTests,
  _setReviewGraphBuildGateForTests,
  _setReviewGraphEntryBudgetForTests,
  _setReviewGraphEntryCounterForTests,
  _setReviewGraphWorkspaceEntryForTests,
  _setSessionReviewGraphFactForTests,
  buildOrUpdateGraph,
  captureReviewGraphStructuralIr,
  clearGraphCache,
  clearReviewGraphWorkspaceCache,
  estimateReviewGraphStoreBytes,
  extractSymbolsAndRefsFromGraph,
  flushReviewGraphPersist,
  flushReviewGraphPersistsForExitForTests,
  flushReviewGraphPersistsForTests,
  formatReviewGraphRevisionDriftNote,
  getCachedReviewGraph,
  getCheckpointOffloadCountForTests,
  getGraphBuildInfoForGraph,
  getGraphImportChanges,
  getGraphSourceFiles,
  getLastGraphBuildInfo,
  getLastReviewGraphBuildAttempt,
  getReviewGraphCacheIdentity,
  getReviewGraphPersistWorkerHeapStatistics,
  getReviewGraphRevisionDrift,
  getReviewGraphSizeSkipVerdict,
  getReviewGraphWorkerFallbackReasonForTests,
  getReviewGraphWorkspaceCacheSnapshot,
  graphBuildInfoIsTrustworthy,
  graphCheckpointMinIntervalMs,
  graphPersistDebounceMs,
  graphWasmTrapDetail,
  isGraphBuildInFlight,
  isReviewGraphMigrationNeeded,
  mapKindToTreeSitterLanguage,
  refreshReviewGraphPersistWorkerHeapStatistics,
  resetReviewGraphPersistWorkerForTests,
  reviewGraphCachePath,
  seqFastpathEnabled,
  terminateReviewGraphPersistWorkerForTests,
  waitForReviewGraphPersistsForTests
};
