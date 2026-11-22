import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);

// dist/clients/dispatch/types.js
function spanOverlapsModifiedRanges(startLine, endLine, ranges) {
  if (!ranges || ranges.length === 0)
    return true;
  return ranges.some((r) => startLine <= r.end && endLine >= r.start);
}
function semanticFor(severity) {
  return severity === "error" ? "blocking" : "warning";
}
var unchecked = (reason, surface = {}) => ({
  checked: false,
  reason,
  ...surface
});
var verdictUncheckedReason = (verdict) => verdict === void 0 ? "the answering pi-lens server did not report whether a check completed \u2014 restart it if it predates this build" : verdict.checked ? void 0 : verdict.reason;
var recordedUnchecked = (verdict) => verdict.checked ? void 0 : {
  reason: verdict.reason,
  ...verdict.inapplicable && { inapplicable: true }
};
function checkedVerdict(tier, rows) {
  const [first, ...rest] = rows.filter((row) => row.inconclusive !== true && hasUsableResult(row)).map((row) => row.runnerId);
  if (first === void 0)
    return void 0;
  const completed = [first, ...rest];
  return { checked: true, tier, runnerIds: completed };
}
function cleanVerdict(evidence) {
  return evidence.findings === 0 && evidence.scope > 0 && evidence.proven === evidence.scope;
}
function emptyDispatchResult(verdict) {
  return {
    diagnostics: [],
    blockers: [],
    warnings: [],
    baselineWarningCount: 0,
    fixed: [],
    resolvedCount: 0,
    output: "",
    blockerOutput: "",
    hasBlockers: false,
    verdict
  };
}
var IN_FLIGHT_REASON = "the primary check is still running (findings arrive at turn end if it lands)";
var NO_ANALYZER_REASON = "no analyzer handles this file type";
var NO_SERVER_REASON = "no language server handles this file";
var noPrimaryCheckerReason = (lspEnabled) => `no primary checker is enabled for this kind${lspEnabled ? "" : " (--no-lsp turns off its language server)"}`;
var RUNNER_SKIP_REASONS = [
  "no-files-matched",
  "configured-non-biome-linter",
  "dialect-unsupported",
  "covered-by-primary",
  "disabled-by-config",
  "not-enabled",
  "not-installed",
  "install-disabled",
  "not-configured",
  "not-preferred",
  "probe-incomplete",
  "probe-rejected",
  "trust-refused",
  "runtime-missing"
];
var VERDICT_SKIP_REASONS = [
  "no-files-matched",
  "configured-non-biome-linter",
  "dialect-unsupported",
  "covered-by-primary",
  "disabled-by-config"
];
var TOOL_UNUSABLE_SKIP_REASONS = [
  "not-installed",
  "install-disabled",
  "probe-incomplete",
  "probe-rejected",
  "trust-refused",
  "runtime-missing"
];
var SKIP_REASON_PHRASE = {
  "no-files-matched": "no file matched",
  "configured-non-biome-linter": "the project is configured for another linter",
  "dialect-unsupported": "its tool does not support this file's dialect",
  "covered-by-primary": "the primary language server covers this file",
  "disabled-by-config": "disabled in config by dispatch.disabledRunners",
  "not-enabled": "not enabled",
  "not-installed": "not installed",
  "install-disabled": "not installed, and the managed install is off (PI_LENS_DISABLE_TOOL_INSTALL=1)",
  "not-configured": "not configured",
  "not-preferred": "the project's lint policy prefers another tool",
  "probe-incomplete": "its availability probe did not finish",
  // The binary may be a runtime the tool needs (Java for SpotBugs), not the
  // tool itself, so the phrase does not say the tool was found.
  "probe-rejected": "a binary it runs was found but rejected its version probe",
  "trust-refused": "the project's own binary was refused (pi project trust is not granted)",
  "runtime-missing": "a runtime it needs is not installed"
};
var NOT_APPLICABLE_SKIP_REASONS = [
  "no-files-matched",
  "configured-non-biome-linter",
  "dialect-unsupported",
  "not-enabled",
  "not-configured",
  "not-preferred"
];
function isNotApplicableSkipReason(value) {
  return NOT_APPLICABLE_SKIP_REASONS.some((reason) => reason === value);
}
function isRunnerSkipReason(value) {
  return RUNNER_SKIP_REASONS.some((reason) => reason === value);
}
var RUNNER_CLAIM_SOURCES = ["declared", "builtin-fact"];
function isRunnerClaimSource(value) {
  return RUNNER_CLAIM_SOURCES.some((source) => source === value);
}
var BLOCKING_DIAGNOSTICS_FAILURE_KIND = "blocking_diagnostics";
function findingsResult(diagnostics, verdict) {
  if (verdict.status === "failed") {
    return {
      ...verdict,
      diagnostics,
      failureKind: BLOCKING_DIAGNOSTICS_FAILURE_KIND
    };
  }
  return { ...verdict, diagnostics };
}
function faultResult(fault, diagnostic) {
  return {
    status: "failed",
    diagnostics: [
      {
        ...diagnostic,
        severity: "warning",
        semantic: "warning",
        runnerFault: true
      }
    ],
    semantic: "warning",
    failureKind: fault.kind,
    failureMessage: fault.failureMessage.slice(0, 200)
  };
}
function faultSkip(fault) {
  return {
    status: "skipped",
    diagnostics: [],
    semantic: "none",
    skipFault: fault
  };
}
function skipped(reason) {
  return {
    status: "skipped",
    diagnostics: [],
    semantic: "none",
    skipReason: reason
  };
}
function hasUsableResult(result) {
  return result.status === "succeeded" || result.status === "failed" && result.failureKind === BLOCKING_DIAGNOSTICS_FAILURE_KIND;
}
function reachedNoVerdict(result) {
  if (result.inconclusive === true)
    return true;
  switch (result.status) {
    case "failed":
      return !hasUsableResult(result);
    case "deferred":
      return true;
    case "skipped":
      return !VERDICT_SKIP_REASONS.some((reason) => reason === result.skipReason);
    case "succeeded":
    default:
      return false;
  }
}

export {
  spanOverlapsModifiedRanges,
  semanticFor,
  unchecked,
  verdictUncheckedReason,
  recordedUnchecked,
  checkedVerdict,
  cleanVerdict,
  emptyDispatchResult,
  IN_FLIGHT_REASON,
  NO_ANALYZER_REASON,
  NO_SERVER_REASON,
  noPrimaryCheckerReason,
  TOOL_UNUSABLE_SKIP_REASONS,
  SKIP_REASON_PHRASE,
  isNotApplicableSkipReason,
  isRunnerSkipReason,
  isRunnerClaimSource,
  findingsResult,
  faultResult,
  faultSkip,
  skipped,
  hasUsableResult,
  reachedNoVerdict
};
