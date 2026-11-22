import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import type { RepositoryRunMode } from "../generation/run-state.js";
import type { OpenWikiRunEvent } from "./types.js";
/**
 * Inputs for one native repository-generation command.
 */
export interface NativeRepositoryGenerationOptions {
    /**
     * Absolute Git repository root owned by the run.
     */
    root: string;
    /**
     * Repository generation command to execute or resume.
     */
    mode: RepositoryRunMode;
    /**
     * Requested output language, resolved by the durable lifecycle.
     */
    language?: string | null;
    /**
     * Whether strict update no-op detection must be bypassed.
     */
    force?: boolean;
    /**
     * Actual user and connector context supplied to planning.
     */
    planningContext?: string | null;
    /**
     * Stable model identity written to repository run metadata.
     */
    modelId: string;
    /**
     * Initialized chat model reused by fresh planner and page workers.
     */
    model: BaseChatModel;
    /**
     * Maximum page workers running at once.
     *
     * Each worker still owns exactly one page. With more than one worker the
     * quickstart page is held back until every other page has finished, so its
     * task-routing map links to pages that exist. A worker that fails on a
     * provider rate limit lowers the live limit by one, never below 1.
     *
     * @default 1
     */
    pageConcurrency?: number;
    /**
     * Delay between the first wave of worker starts, per slot, in milliseconds.
     *
     * Spreads the opening model requests of concurrent workers so they do not
     * hit the provider at the same instant. Ignored for a single worker.
     *
     * @default 1000
     */
    workerStartStaggerMs?: number;
    /**
     * Optional lifecycle and bounded worker-tool event consumer.
     */
    onEvent?: (event: OpenWikiRunEvent) => void;
}
/**
 * Observable result of one native repository-generation command.
 */
export interface NativeRepositoryGenerationResult {
    /**
     * Whether strict preflight proved that an update required no generation.
     */
    skipped: boolean;
    /**
     * Whether the repository changed after planning, leaving a later update due.
     */
    sourceChanged?: true;
}
/**
 * Drives the shared lifecycle with one planner and one fresh agent per page.
 *
 * The supplied model is reused, but no repository-generation checkpointer or
 * worker state survives beyond the durable core.
 *
 * @param options - Repository, model, planning context, and event consumer.
 * @returns No-op status and whether a later update remains due to source drift.
 */
export declare function runNativeRepositoryGeneration(options: NativeRepositoryGenerationOptions): Promise<NativeRepositoryGenerationResult>;
/** The planner's trace name in LangSmith (otherwise the graph default, "LangGraph"). */
export declare const PLANNER_AGENT_NAME = "planning agent";
/**
 * A page worker's trace name in LangSmith: the page it owns, so a run's thread
 * reads as one planner and one worker per page.
 *
 * @param page - Canonical page path, such as `/openwiki/coverage/forms/ho-3.md`.
 */
export declare function workerAgentName(page: string): string;
/**
 * Recognizes provider rate limiting in an error raised by a page worker.
 *
 * Checks HTTP 429 status fields, common provider error codes, and message
 * text, following `cause` chains so wrapped SDK errors are recognized too.
 * AWS SDK errors (Bedrock) carry the status in `$metadata.httpStatusCode`, or
 * only the `ThrottlingException` name when the throttle arrives mid-stream,
 * and their token-quota message ("Too many tokens") matches no rate-limit text.
 *
 * @param error - Unknown error thrown by a worker's agent stream.
 * @returns Whether the failure was a rate limit rather than a page problem.
 */
export declare function isRateLimitError(error: unknown): boolean;
/**
 * Normalizes a DeepAgents tools-stream chunk from an approved worker tool.
 *
 * @param chunk - Unknown streamed graph chunk.
 * @returns Bounded tool lifecycle event or `null` for narration/unknown tools.
 */
export declare function parseWorkerToolEvent(chunk: unknown): OpenWikiRunEvent | null;
