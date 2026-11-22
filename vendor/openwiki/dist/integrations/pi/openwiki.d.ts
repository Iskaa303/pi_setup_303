type JsonSchema = Record<string, unknown>;
type PiToolResult = {
    content: Array<{
        type: "text";
        text: string;
    }>;
    details: unknown;
};
type PiTool = {
    name: string;
    label: string;
    description: string;
    parameters: JsonSchema;
    executionMode: "sequential";
    execute(toolCallId: string, params: unknown, signal?: AbortSignal): Promise<PiToolResult>;
};
type PiApi = {
    registerTool(tool: PiTool): void;
    on(event: "session_shutdown", handler: () => Promise<void>): void;
};
export default function openwiki(pi: PiApi): void;
export {};
