import { scheduler } from "node:timers/promises";
import { AIMessage, AIMessageChunk, ChatMessage, ChatMessageChunk, ToolMessage, collapseToolCallChunks, defaultToolCallParser, } from "@langchain/core/messages";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { createDeepAgent, createFilesystemMiddleware, } from "deepagents";
import { createMiddleware, toolCallLimitMiddleware } from "langchain";
import { z } from "zod";
import { resolveTraceThreadId } from "../config/constants.js";
import { RepositoryRunError } from "../generation/errors.js";
import { beginRepositoryRun, captureRepositoryPageSnapshot, finishRepositoryRun, inspectRepositoryPageClaims, nextRepositoryPage, restoreRepositoryPage, skipRepositoryPage, submitRepositoryPage, submitRepositoryPlan, } from "../generation/repository-run.js";
import { OPENWIKI_PRODUCER_ACTOR } from "../version.js";
import { AGENT_FILESYSTEM_PERMISSIONS, createAgentBackend, } from "./agent-backend.js";
import { OpenWikiLocalShellBackend } from "./docs-only-backend.js";
import { OpenWikiIgnore } from "./openwiki-ignore.js";
import { createRepositoryPagePrompt, createRepositoryPlannerPrompt, } from "./repository-prompts.js";
const PlanPageSchema = z
    .object({
    path: z.string().trim().min(1),
    title: z.string().trim().min(1),
    purpose: z.string().trim().min(1),
    seedPaths: z.array(z.string().trim().min(1)).optional(),
    relatedPages: z.array(z.string().trim().min(1)).optional(),
    instructions: z.array(z.string().trim().min(1)).optional(),
})
    .strict();
const PlanSchema = z
    .object({
    pages: z.array(PlanPageSchema),
    deletePages: z.array(z.string().trim().min(1)).optional(),
})
    .strict();
const ClaimSchema = z
    .object({
    id: z.string().trim().min(1).optional(),
    statement: z.string().trim().min(1),
    evidence: z
        .array(z.object({ resource: z.string().trim().min(1) }).strict())
        .min(1),
})
    .strict();
const ClaimReconciliationSchema = z
    .object({
    confirmedClaimIds: z.array(z.string().trim().min(1)).optional(),
    claims: z.array(ClaimSchema).optional(),
    retractedClaimIds: z.array(z.string().trim().min(1)).optional(),
})
    .strict();
const PLANNER_FILESYSTEM_TOOLS = ["read_file", "ls", "glob", "grep"];
const PAGE_FILESYSTEM_TOOLS = [
    ...PLANNER_FILESYSTEM_TOOLS,
    "write_file",
    "edit_file",
];
const WORKER_TOOL_NAMES = new Set([
    ...PAGE_FILESYSTEM_TOOLS,
    "submit_plan",
    "inspect_claims",
    "submit_page",
]);
// DeepAgents 1.12 adds a general-purpose task tool even when subagents is
// empty. Repository workers are deliberately non-delegating, so remove that
// model-facing capability after all tool-contributing middleware has run.
const NO_DELEGATION_MIDDLEWARE = createMiddleware({
    name: "OpenWikiRepositoryWorkerNoDelegation",
    wrapModelCall: async (request, handler) => {
        const response = await handler({
            ...request,
            tools: request.tools?.filter(({ name }) => name !== "task"),
        });
        return coerceRepositoryWorkerModelResponse(response);
    },
});
// A rejected submission is returned to the model for correction. Weaker models
// can resubmit the same rejected payload hundreds of times, so cap completion
// calls per worker: the planner fails, and a page worker is skipped.
const MAX_SUBMISSIONS_PER_WORKER = 5;
function submissionLimit(toolName) {
    return toolCallLimitMiddleware({
        toolName,
        runLimit: MAX_SUBMISSIONS_PER_WORKER,
        exitBehavior: "error",
    });
}
/**
 * Normalizes provider-streaming aggregates that are assistant output but were
 * typed as generic chat messages because the first OpenAI-compatible SSE delta
 * arrived without `role:"assistant"` (for example reasoning-only first deltas).
 *
 * LangChain validates each wrapModelCall response before the agent node can
 * continue. Coerce only this repository-worker boundary so provider transport
 * handling stays owned by the model client.
 */
function coerceRepositoryWorkerModelResponse(response) {
    const candidate = response;
    if (AIMessage.isInstance(candidate)) {
        return candidate;
    }
    if (ChatMessageChunk.isInstance(candidate) &&
        isGenericAssistantModelResponse(candidate)) {
        const rawToolCalls = getOpenAiRawToolCalls(candidate.additional_kwargs);
        const toolCallFields = rawToolCalls === null
            ? {}
            : collapseToolCallChunks(rawToolCalls.map(toToolCallChunk));
        return new AIMessageChunk({
            content: candidate.content,
            additional_kwargs: candidate.additional_kwargs,
            response_metadata: candidate.response_metadata,
            id: candidate.id,
            name: candidate.name,
            ...toolCallFields,
        });
    }
    if (ChatMessage.isInstance(candidate) &&
        isGenericAssistantModelResponse(candidate)) {
        const rawToolCalls = getOpenAiRawToolCalls(candidate.additional_kwargs);
        const toolCallFields = rawToolCalls === null ? {} : parseRawOpenAiToolCalls(rawToolCalls);
        return new AIMessage({
            content: candidate.content,
            additional_kwargs: candidate.additional_kwargs,
            response_metadata: candidate.response_metadata,
            id: candidate.id,
            name: candidate.name,
            ...toolCallFields,
        });
    }
    return response;
}
function isGenericAssistantModelResponse(response) {
    return response.role === undefined || response.role === "assistant";
}
function getOpenAiRawToolCalls(additionalKwargs) {
    const rawToolCalls = additionalKwargs?.tool_calls;
    if (!Array.isArray(rawToolCalls)) {
        return null;
    }
    return rawToolCalls.filter(isRecord);
}
function parseRawOpenAiToolCalls(rawToolCalls) {
    const [toolCalls, invalidToolCalls] = defaultToolCallParser(rawToolCalls);
    return {
        invalid_tool_calls: invalidToolCalls,
        tool_calls: toolCalls,
    };
}
function toToolCallChunk(rawToolCall) {
    const rawFunction = rawToolCall.function;
    const functionFields = isRecord(rawFunction) ? rawFunction : {};
    return {
        id: typeof rawToolCall.id === "string" ? rawToolCall.id : undefined,
        index: typeof rawToolCall.index === "number" ? rawToolCall.index : undefined,
        name: typeof functionFields.name === "string" ? functionFields.name : undefined,
        args: typeof functionFields.arguments === "string"
            ? functionFields.arguments
            : undefined,
        type: "tool_call_chunk",
    };
}
/**
 * Converts a bounded submission rejection into a failed tool result.
 *
 * @param toolName - Completion tool that rejected the model payload.
 * @param error - Repository lifecycle error returned to the worker.
 * @param retry - Concrete next-step instruction shown to the worker.
 * @param toolCallId - LangChain identifier for the active tool call.
 * @returns Error-status tool message that keeps the worker loop active.
 */
function createSubmissionRejection(toolName, error, retry, toolCallId) {
    if (!toolCallId) {
        throw new Error(`${toolName} rejection requires an active tool call id.`);
    }
    return new ToolMessage({
        name: toolName,
        tool_call_id: toolCallId,
        status: "error",
        content: JSON.stringify({
            status: "rejected",
            code: error.code,
            message: error.message,
            retry,
        }),
    });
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
export async function runNativeRepositoryGeneration(options) {
    const begun = await beginNativeRepositoryRun(options);
    if (!("run" in begun)) {
        options.onEvent?.({ type: "repository_progress", stage: "noop" });
        return { skipped: true };
    }
    const { run, view } = begun;
    if (run.state.phase === "planning") {
        options.onEvent?.({
            type: "repository_progress",
            stage: "planning",
            resumed: view.resumed,
        });
        await runPlanningAgent(run, view, options.model, run.state.planningContext, options.onEvent);
    }
    const skippedPageSnapshots = await runPendingPageAgents(run, options.model, options.onEvent, view, options.pageConcurrency ?? 1, options.workerStartStaggerMs ?? DEFAULT_WORKER_START_STAGGER_MS);
    options.onEvent?.({
        type: "repository_progress",
        stage: "finalizing",
        resumed: view.resumed,
        pageCount: run.state.plan?.pages.length,
    });
    const result = await finishRepositoryRun(run, {
        skippedPageSnapshots,
        onEvent: options.onEvent,
    });
    if (result.sourceChanged) {
        options.onEvent?.({
            type: "text",
            source: "main",
            text: "Repository source changed while OpenWiki was running. The wiki was finalized without advancing its source checkpoint; run openwiki --update to reconcile the changes.\n",
        });
    }
    return result.sourceChanged
        ? { skipped: false, sourceChanged: true }
        : { skipped: false };
}
/**
 * Begins or reconstructs the durable lifecycle with a stable producer actor.
 *
 * @param options - Native runner options preserved across source-drift replans.
 * @returns Active or strict no-op begin result.
 */
async function beginNativeRepositoryRun(options) {
    return beginRepositoryRun({
        root: options.root,
        mode: options.mode,
        language: options.language ?? undefined,
        force: options.force,
        planningContext: options.planningContext ?? undefined,
        actor: {
            producerActor: OPENWIKI_PRODUCER_ACTOR,
            metadataModel: options.modelId,
        },
    });
}
/**
 * Runs one bounded planner that must submit a durable plan.
 *
 * @param run - Active durable repository run.
 * @param view - Current host-facing planning context.
 * @param model - Initialized model used only for this worker.
 * @param planningContext - Actual user and connector planning context.
 * @param onEvent - Optional bounded worker event consumer.
 */
async function runPlanningAgent(run, view, model, planningContext, onEvent) {
    const ignore = await OpenWikiIgnore.load(run.root);
    const wikiBackend = new OpenWikiLocalShellBackend({
        docsOnly: true,
        writableWikiPages: [],
        openWikiIgnore: ignore,
        maxOutputBytes: 100_000,
        outputMode: "repository",
        rootDir: run.root,
        timeout: 120,
        virtualMode: true,
    });
    let submitted = false;
    const submitPlanTool = new DynamicStructuredTool({
        name: "submit_plan",
        description: "Submit the final canonical OpenWiki page plan. This is the only completion action for planning.",
        schema: PlanSchema,
        func: async (input, _runManager, config) => {
            try {
                const result = await submitRepositoryPlan(run, input);
                submitted = true;
                return JSON.stringify(result);
            }
            catch (error) {
                if (error instanceof RepositoryRunError &&
                    error.code === "invalid_input") {
                    return createSubmissionRejection("submit_plan", error, "Correct the plan and call submit_plan again.", config?.toolCall
                        ?.id);
                }
                if (error instanceof RepositoryRunError &&
                    error.code === "invalid_state" &&
                    submitted &&
                    run.state.plan) {
                    return createSubmissionRejection("submit_plan", error, "A plan is already installed. Stop planning and do not call submit_plan again.", config?.toolCall
                        ?.id);
                }
                throw error;
            }
        },
    });
    const backend = createAgentBackend(wikiBackend);
    const agent = createDeepAgent({
        name: PLANNER_AGENT_NAME,
        model,
        tools: [submitPlanTool],
        backend,
        middleware: [
            createFilesystemMiddleware({
                backend,
                permissions: AGENT_FILESYSTEM_PERMISSIONS,
                tools: PLANNER_FILESYSTEM_TOOLS,
            }),
            submissionLimit("submit_plan"),
            NO_DELEGATION_MIDDLEWARE,
        ],
        skills: ["/skills/"],
        subagents: [],
        permissions: AGENT_FILESYSTEM_PERMISSIONS,
        systemPrompt: createRepositoryPlannerPrompt(view, planningContext),
    });
    await streamWorkerTools(agent, [{ role: "user", content: "Plan this repository wiki now." }], resolveTraceThreadId(run.state.runId), onEvent);
    if (!submitted || !run.state.plan) {
        throw new Error("Repository planning worker exited without submit_plan.");
    }
}
/** The planner's trace name in LangSmith (otherwise the graph default, "LangGraph"). */
export const PLANNER_AGENT_NAME = "planning agent";
/**
 * A page worker's trace name in LangSmith: the page it owns, so a run's thread
 * reads as one planner and one worker per page.
 *
 * @param page - Canonical page path, such as `/openwiki/coverage/forms/ho-3.md`.
 */
export function workerAgentName(page) {
    return `worker agent: ${page.replace(/^\/openwiki\//u, "").replace(/\.md$/u, "")}`;
}
const QUICKSTART_PAGE_PATH = "/openwiki/quickstart.md";
const DEFAULT_WORKER_START_STAGGER_MS = 1_000;
/**
 * Runs every remaining page job with fresh bounded workers, up to
 * `pageConcurrency` at a time.
 *
 * Every page except quickstart is documented first. With one worker the
 * queue order already places quickstart last; with several, it is held back
 * explicitly so its task-routing map links to pages that already exist. A
 * fatal submission error stops new work, lets in-flight workers submit or
 * skip, and is rethrown before finish so the run never finalizes with
 * pending jobs.
 *
 * @param run - Active run containing the persisted queue.
 * @param model - Initialized model reused across fresh workers.
 * @param onEvent - Optional lifecycle and tool-event consumer.
 * @param view - Begin view used to retain resume state in progress events.
 * @param pageConcurrency - Maximum workers running at once.
 * @param workerStartStaggerMs - Per-slot delay for the first wave of starts.
 * @returns Snapshots of every page skipped during this pass.
 */
async function runPendingPageAgents(run, model, onEvent, view, pageConcurrency, workerStartStaggerMs) {
    const size = Math.max(1, Math.floor(pageConcurrency));
    const pool = {
        concurrent: size > 1,
        claimed: new Set(),
        acquiring: Promise.resolve(),
        inFlight: [],
        size,
        fatal: null,
        skipped: [],
    };
    const pages = run.state.plan?.pages ?? [];
    const heldBack = new Set(pool.concurrent
        ? pages
            .filter(({ path }) => path === QUICKSTART_PAGE_PATH)
            .map(({ id }) => id)
        : []);
    await runWorkerLoops(run, model, onEvent, view, pool, heldBack, workerStartStaggerMs);
    if (!pool.fatal && heldBack.size > 0) {
        pool.size = 1;
        await runWorkerLoops(run, model, onEvent, view, pool, new Set(), 0);
    }
    if (pool.fatal)
        throw pool.fatal.error;
    return pool.skipped;
}
/**
 * Runs `pool.size` worker loops to completion over the jobs not held back.
 */
async function runWorkerLoops(run, model, onEvent, view, pool, heldBack, workerStartStaggerMs) {
    await Promise.all(Array.from({ length: pool.size }, (_, slot) => runWorkerLoop(slot, run, model, onEvent, view, pool, heldBack, workerStartStaggerMs)));
}
/**
 * One worker slot: claims the next unowned pending job, documents it with a
 * fresh agent, and repeats until the queue is drained, a fatal error is
 * recorded, or the live pool size no longer includes this slot.
 */
async function runWorkerLoop(slot, run, model, onEvent, view, pool, heldBack, workerStartStaggerMs) {
    if (slot > 0 && workerStartStaggerMs > 0) {
        await scheduler.wait(slot * workerStartStaggerMs);
    }
    while (!pool.fatal && slot < pool.size) {
        const next = await acquireNextJob(run, pool, heldBack);
        // Another worker can fail fatally while this loop waits for serialized job
        // acquisition. Do not start model work for that newly claimed page.
        if (pool.fatal || slot >= pool.size)
            return;
        if (next.status === "complete")
            return;
        pool.inFlight.push(next.job.path);
        emitGeneratingProgress(run, view, pool, next.job.path, onEvent);
        let outcome;
        try {
            outcome = await runPageAgent(run, next.job, model, onEvent);
        }
        catch (error) {
            pool.fatal ??= { error };
            removeInFlightPage(pool, next.job.path);
            return;
        }
        removeInFlightPage(pool, next.job.path);
        if (outcome.status === "skipped") {
            pool.skipped.push(outcome.snapshot);
            if (pool.size > 1 && isRateLimitError(outcome.error)) {
                pool.size -= 1;
                onEvent?.({
                    type: "text",
                    source: "main",
                    text: `Reduced page concurrency to ${pool.size} after a provider rate limit while documenting ${next.job.path}.\n`,
                });
            }
        }
        if (pool.concurrent && pool.inFlight.length > 0) {
            emitGeneratingProgress(run, view, pool, pool.inFlight.at(-1), onEvent);
        }
    }
}
/**
 * Selects and claims the next unowned pending job, one loop at a time.
 *
 * @param run - Active run containing the persisted queue.
 * @param pool - Shared worker bookkeeping holding the claim set.
 * @param heldBack - Job ids deferred to a later pass.
 * @returns The claimed job with its worker context, or queue completion.
 */
function acquireNextJob(run, pool, heldBack) {
    const acquisition = pool.acquiring.then(async () => {
        const next = await nextRepositoryPage(run, {
            exclude: new Set([...pool.claimed, ...heldBack]),
        });
        if (next.status === "pending")
            pool.claimed.add(next.job.id);
        return next;
    });
    pool.acquiring = acquisition.then(() => undefined, () => undefined);
    return acquisition;
}
function removeInFlightPage(pool, page) {
    const index = pool.inFlight.indexOf(page);
    if (index >= 0)
        pool.inFlight.splice(index, 1);
}
/**
 * Emits generating-stage progress for the focused page.
 *
 * A single worker emits exactly the historical shape. A concurrent pool adds
 * the completed count and the in-flight page list so consumers can render the
 * run without pretending one queue position describes it.
 */
function emitGeneratingProgress(run, view, pool, focusPage, onEvent) {
    const pages = run.state.plan?.pages ?? [];
    const pageIndex = pages.findIndex(({ path }) => path === focusPage) + 1;
    onEvent?.({
        type: "repository_progress",
        stage: "generating",
        resumed: view.resumed,
        page: focusPage,
        pageIndex,
        pageCount: pages.length,
        ...(pool.concurrent
            ? {
                completedCount: pages.filter(({ status }) => status !== "pending")
                    .length,
                inFlightPages: [...pool.inFlight],
            }
            : {}),
    });
}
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
export function isRateLimitError(error) {
    const seen = new Set();
    let candidate = error;
    while (isRecord(candidate) && !seen.has(candidate)) {
        seen.add(candidate);
        const status = candidate.status ?? candidate.statusCode;
        if (status === 429 || candidate.code === 429)
            return true;
        if (candidate.name === "ThrottlingException")
            return true;
        if (isRecord(candidate.$metadata) &&
            candidate.$metadata.httpStatusCode === 429) {
            return true;
        }
        if (typeof candidate.code === "string" &&
            /rate.?limit/iu.test(candidate.code)) {
            return true;
        }
        if (typeof candidate.message === "string" &&
            /\b429\b|rate.?limit|too many requests/iu.test(candidate.message)) {
            return true;
        }
        candidate = candidate.cause;
    }
    return false;
}
/** Worker attempts per pending page before it is given up on. */
const PAGE_WORKER_ATTEMPT_LIMIT = 2;
/**
 * Runs one page job with a fresh bounded worker per attempt, retrying a worker
 * that exits without submitting once before the page is skipped.
 *
 * @param run - Active durable repository run.
 * @param job - Pending page job owned by this worker.
 * @param model - Initialized model reused across attempts.
 * @param onEvent - Optional bounded worker event consumer.
 * @returns Whether the page was submitted, or the snapshot restored on skip.
 */
async function runPageAgent(run, job, model, onEvent) {
    const snapshot = await captureRepositoryPageSnapshot(run, job.id);
    let skipped = { status: "skipped", snapshot };
    for (let attempt = 1; attempt <= PAGE_WORKER_ATTEMPT_LIMIT; attempt += 1) {
        const outcome = await runPageWorkerAttempt(run, job, snapshot, model, onEvent);
        if (outcome.status === "submitted")
            return outcome;
        skipped = outcome;
        // A rate limit means the provider is asking for less traffic, so it is
        // surfaced to the pool immediately instead of being retried at once.
        if (attempt >= PAGE_WORKER_ATTEMPT_LIMIT ||
            isRateLimitError(outcome.error)) {
            break;
        }
        // A worker that exits without submitting never banked its page edits, so
        // reset the page and its Claims to the pre-run snapshot before the retry.
        // Both attempts then start from the same state.
        await restoreRepositoryPage(run, snapshot);
    }
    await skipRepositoryPage(run, snapshot);
    emitDeferredPageWarning(job.path, onEvent);
    return skipped;
}
/**
 * Runs one bounded worker attempt for the current page job.
 *
 * @param run - Active durable repository run.
 * @param job - Pending page job owned by this worker.
 * @param snapshot - Page state captured before the first attempt.
 * @param model - Initialized model used only for this attempt.
 * @param onEvent - Optional bounded worker event consumer.
 * @returns Whether this attempt submitted the page, or its skip outcome.
 */
async function runPageWorkerAttempt(run, job, snapshot, model, onEvent) {
    const ignore = await OpenWikiIgnore.load(run.root);
    const wikiBackend = new OpenWikiLocalShellBackend({
        docsOnly: true,
        writableWikiPages: [job.path],
        openWikiIgnore: ignore,
        maxOutputBytes: 100_000,
        outputMode: "repository",
        rootDir: run.root,
        timeout: 120,
        virtualMode: true,
    });
    let submitted = false;
    let fatalSubmissionFailure = false;
    const inspectClaimsTool = new DynamicStructuredTool({
        name: "inspect_claims",
        description: "Return this page's complete current Claim set without opaque evidence versions. Use only before intentionally revising or removing otherwise-current content; stale or unresolved Claims already appear in the assignment.",
        schema: z.object({}).strict(),
        func: () => Promise.resolve(JSON.stringify(inspectRepositoryPageClaims(run, job.id))),
    });
    const submitPageTool = new DynamicStructuredTool({
        name: "submit_page",
        description: "Complete the assigned page after writing it. Submit only sparse Claim decisions: confirmedClaimIds for rechecked issue Claims kept unchanged, claims for revisions/additions, and retractedClaimIds for removals. Other current Claims are retained automatically. Evidence must use repo://<repository-relative-path>, optionally with #Lx-Ly.",
        schema: ClaimReconciliationSchema,
        func: async (reconciliation, _runManager, config) => {
            if (submitted) {
                throw new Error("submit_page was already called for this page worker.");
            }
            try {
                const result = await submitRepositoryPage(run, {
                    jobId: job.id,
                    ...reconciliation,
                });
                submitted = true;
                return JSON.stringify(result);
            }
            catch (error) {
                if (error instanceof RepositoryRunError &&
                    error.code === "invalid_input") {
                    return createSubmissionRejection("submit_page", error, "Correct the assigned page or sparse Claim decisions and call submit_page again.", config?.toolCall
                        ?.id);
                }
                fatalSubmissionFailure = true;
                throw error;
            }
        },
    });
    const backend = createAgentBackend(wikiBackend);
    const agent = createDeepAgent({
        name: workerAgentName(job.path),
        model,
        tools: [inspectClaimsTool, submitPageTool],
        backend,
        middleware: [
            createFilesystemMiddleware({
                backend,
                permissions: AGENT_FILESYSTEM_PERMISSIONS,
                tools: PAGE_FILESYSTEM_TOOLS,
            }),
            submissionLimit("submit_page"),
            NO_DELEGATION_MIDDLEWARE,
        ],
        skills: ["/skills/"],
        subagents: [],
        permissions: AGENT_FILESYSTEM_PERMISSIONS,
        systemPrompt: createRepositoryPagePrompt(job, run.state.plan?.pages ?? [], run.state.language),
    });
    try {
        await streamWorkerTools(agent, [
            {
                role: "user",
                content: "Research and document the assigned page, then submit it.",
            },
        ], resolveTraceThreadId(run.state.runId), onEvent, job.path);
    }
    catch (error) {
        if (submitted)
            return { status: "submitted" };
        // A fatal submission failure is not retried: the store itself is refusing,
        // so a second attempt would fail the same way and the run should stop.
        if (fatalSubmissionFailure)
            throw error;
        return { status: "skipped", snapshot, error };
    }
    if (submitted)
        return { status: "submitted" };
    return { status: "skipped", snapshot };
}
function emitDeferredPageWarning(page, onEvent) {
    onEvent?.({
        type: "text",
        source: "main",
        text: `${page} was restored after its worker exited without submitting. It was skipped for this update and will be reconsidered on the next update.\n`,
    });
}
/**
 * Streams only bounded worker tool lifecycle events, never worker narration.
 *
 * @param agent - Fresh planner or page agent.
 * @param messages - Single worker instruction message.
 * @param traceThreadId - LangSmith thread shared by every worker of this run.
 * @param onEvent - Optional CLI event consumer.
 * @param page - Canonical page owned by a page worker, tagged onto its events.
 */
async function streamWorkerTools(agent, messages, traceThreadId, onEvent, page) {
    // LangGraph copies `configurable.thread_id` into every run's metadata, which
    // is what LangSmith groups a thread by. Safe to share across concurrent
    // workers only because they have no checkpointer.
    const stream = await agent.stream({ messages }, {
        streamMode: ["tools"],
        subgraphs: true,
        configurable: { thread_id: traceThreadId },
    });
    for await (const chunk of stream) {
        const event = parseWorkerToolEvent(chunk);
        if (!event)
            continue;
        onEvent?.(page !== undefined &&
            (event.type === "tool_start" || event.type === "tool_end")
            ? { ...event, page }
            : event);
        await scheduler.yield();
    }
}
/**
 * Normalizes a DeepAgents tools-stream chunk from an approved worker tool.
 *
 * @param chunk - Unknown streamed graph chunk.
 * @returns Bounded tool lifecycle event or `null` for narration/unknown tools.
 */
export function parseWorkerToolEvent(chunk) {
    if (!Array.isArray(chunk) ||
        chunk.length !== 3 ||
        chunk[1] !== "tools" ||
        !isRecord(chunk[2])) {
        return null;
    }
    const payload = chunk[2];
    const name = typeof payload.name === "string" ? payload.name : "";
    if (!WORKER_TOOL_NAMES.has(name))
        return null;
    const id = typeof payload.toolCallId === "string" ? payload.toolCallId : name;
    if (payload.event === "on_tool_start") {
        return {
            type: "tool_start",
            call: name,
            id,
            input: payload.input,
            name,
        };
    }
    if (payload.event === "on_tool_end" || payload.event === "on_tool_error") {
        return {
            type: "tool_end",
            id,
            name,
            status: payload.event === "on_tool_error" ? "error" : "finished",
        };
    }
    return null;
}
/**
 * Narrows an unknown value to an object with string keys.
 *
 * @param value - Unknown candidate value.
 * @returns Whether the value is a non-array object.
 */
function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}
