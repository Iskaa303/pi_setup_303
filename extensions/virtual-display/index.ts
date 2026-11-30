/**
 * virtual-display — a private X screen the agent can do anything in.
 *
 * Starts Xvfb plus a window manager, then runs programs on that screen, looks at
 * it, and drives it with real mouse and keyboard events (xdotool). Nothing here
 * touches the user's own desktop unless the agent explicitly shares the screen
 * back with `action: "share"`, which mirrors it over VNC to a viewer window on
 * the physical display.
 *
 * Follows the tui extension's idiom: every command line comes from logic.ts,
 * spawn the binary, return model-readable text.
 *
 * Binaries come from the Home Manager module (XVFB_BIN, WM_BIN, XDOTOOL_BIN,
 * WMCTRL_BIN, MAGICK_IMPORT_BIN, X11VNC_BIN, VNCVIEWER_BIN) and fall back to
 * PATH names.
 */

import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, appendFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineTool, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import {
  displayEnv,
  clampGeometry,
  displaySocket,
  xdotoolArgs,
  normalizeDisplay,
  parseWindowList,
  screenshotArgs,
  shareArgs,
  wmArgs,
  xvfbArgs,
  type Geometry,
  type InputAction,
} from "./logic.js";

const bin = (name: string, fallback: string): string => process.env[name]?.trim() || fallback;

const BIN = {
  xvfb: () => bin("XVFB_BIN", "Xvfb"),
  wm: () => bin("WM_BIN", "openbox"),
  xdotool: () => bin("XDOTOOL_BIN", "xdotool"),
  wmctrl: () => bin("WMCTRL_BIN", "wmctrl"),
  screenshot: () => bin("MAGICK_IMPORT_BIN", "import"),
  vnc: () => bin("X11VNC_BIN", "x11vnc"),
  viewer: () => bin("VNCVIEWER_BIN", "vncviewer"),
};

const VNC_PORT = 5900;
const START_TIMEOUT_MS = 10_000;
const OUTPUT_CAP = 20_000;

interface Session {
  display: string;
  geometry: Geometry;
  xvfb: ChildProcess;
  wm?: ChildProcess;
  dir: string;
  vnc?: ChildProcess;
}

let session: Session | undefined;

function failure(text: string, details: Record<string, unknown> = {}) {
  return { content: [{ type: "text" as const, text }], details: { error: text, ...details }, isError: true };
}

function text(value: string, details: Record<string, unknown> = {}) {
  return { content: [{ type: "text" as const, text: value }], details };
}

function run(binPath: string, args: string[], options: { env?: NodeJS.ProcessEnv; input?: string; timeoutMs?: number } = {}) {
  return new Promise<{ stdout: string; stderr: string; code: number }>((resolve) => {
    const child = spawn(binPath, args, { env: { ...process.env, ...options.env }, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = options.timeoutMs ? setTimeout(() => child.kill("SIGKILL"), options.timeoutMs) : undefined;
    child.stdout?.on("data", (chunk) => (stdout = cap(stdout + String(chunk))));
    child.stderr?.on("data", (chunk) => (stderr = cap(stderr + String(chunk))));
    child.on("error", (error) => {
      if (timer) clearTimeout(timer);
      resolve({ stdout, stderr: `${stderr}${String(error)}`, code: -1 });
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      resolve({ stdout, stderr, code: code ?? -1 });
    });
    child.stdin?.end(options.input ?? "");
  });
}

function cap(value: string): string {
  return value.length > OUTPUT_CAP ? `${value.slice(0, OUTPUT_CAP)}\n[truncated]` : value;
}

function freeDisplay(): number {
  for (let number = 99; number < 130; number += 1) {
    if (!existsSync(displaySocket(String(number))) && !existsSync(`/tmp/.X${number}-lock`)) return number;
  }
  throw new Error("no free X display number between :99 and :129");
}

async function waitForSocket(display: string): Promise<boolean> {
  const socket = displaySocket(display);
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (existsSync(socket)) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

async function start(requested: Partial<Geometry> & { display?: string | number }): Promise<Session> {
  if (session) return session;
  const geometry = clampGeometry(requested);
  const display = normalizeDisplay(requested.display, freeDisplay());
  const dir = await mkdtemp(join(tmpdir(), "pi-display-"));
  const xvfb = spawn(BIN.xvfb(), xvfbArgs(display, geometry), { stdio: ["ignore", "pipe", "pipe"] });
  let startupLog = "";
  xvfb.stderr?.on("data", (chunk) => (startupLog += String(chunk)));
  xvfb.on("error", (error) => (startupLog += String(error)));
  xvfb.on("exit", () => {
    if (session?.xvfb === xvfb) session = undefined;
  });
  if (!(await waitForSocket(display))) {
    xvfb.kill("SIGKILL");
    throw new Error(`${BIN.xvfb()} did not create ${displaySocket(display)}: ${startupLog.trim() || "no output"}`);
  }
  const wm = spawn(BIN.wm(), wmArgs(), { env: displayEnv(process.env, display), stdio: "ignore" });
  wm.on("error", () => {
    /* a missing window manager is survivable; windows then get no focus */
  });
  session = { display, geometry, xvfb, wm, dir };
  return session;
}

function statusText(current: Session | undefined): string {
  if (!current) return "Virtual display: not running. Use display { action: \"start\" }.";
  return [
    `Virtual display: ${current.display} (${current.geometry.width}x${current.geometry.height}x${current.geometry.depth})`,
    `pid ${current.xvfb.pid}, screenshots and logs in ${current.dir}`,
    current.vnc ? `shared over VNC on localhost:${VNC_PORT}` : "not shared",
  ].join("\n");
}

async function windows(current: Session) {
  const listed = await run(BIN.wmctrl(), ["-l", "-G", "-p"], { env: displayEnv(process.env, current.display) });
  if (listed.code !== 0) return { text: `Could not list windows: ${listed.stderr.trim()}`, windows: [] };
  return { text: listed.stdout.trim() || "No windows are mapped.", windows: parseWindowList(listed.stdout) };
}

async function screenshot(current: Session, input: { path?: string; window?: string; region?: { x: number; y: number; width: number; height: number } }) {
  const path = input.path ?? join(current.dir, `screen-${Date.now()}.png`);
  const shot = await run(BIN.screenshot(), screenshotArgs({ display: current.display, path, window: input.window, region: input.region }), {
    timeoutMs: 30_000,
  });
  if (shot.code !== 0 || !existsSync(path)) {
    return failure(`Screenshot failed (exit ${shot.code}): ${shot.stderr.trim() || shot.stdout.trim()}`);
  }
  const data = (await readFile(path)).toString("base64");
  return {
    content: [
      { type: "text" as const, text: `${current.display} at ${path}` },
      { type: "image" as const, data, mimeType: "image/png" },
    ],
    details: { display: current.display, path },
  };
}

function physicalDisplay(): string {
  return process.env.DISPLAY_PHYSICAL?.trim() || process.env.DISPLAY?.trim() || "";
}

export default function virtualDisplay(pi: ExtensionAPI) {
  pi.registerTool(
    defineTool({
      name: "display",
      description:
        "A private virtual X screen for GUI work and testing: start it, run programs inside it, screenshot it, list its windows, and share it to the user's real screen over VNC when a human has to log in. Everything happens off the user's desktop. Use it for any app with a window, a canvas, or OpenGL (a game client, an Electron app, a GUI installer) instead of guessing from source. Screenshots come back as images.",
      promptSnippet: "display: virtual X screen — start, run a GUI app, screenshot, windows, share to the user",
      promptGuidelines: [
        "Run GUI apps and any visual check on the `display` screen, never on the user's desktop.",
        "Start the display once, then reuse it; `display { action: \"stop\" }` when the test is over.",
        "A blank or app-shell screenshot means the app is still starting or crashed: read its log, do not guess.",
        "Before `share`, ask the user with ask_user_question: it mirrors the virtual screen onto their real monitor.",
      ],
      parameters: Type.Object({
        action: Type.Union(
          [
            Type.Literal("start"),
            Type.Literal("stop"),
            Type.Literal("status"),
            Type.Literal("run"),
            Type.Literal("screenshot"),
            Type.Literal("windows"),
            Type.Literal("share"),
            Type.Literal("unshare"),
          ],
          { description: "start = boot the screen; run = launch a command on it; screenshot = look at it; windows = list mapped windows; share/unshare = mirror it to the user's monitor over VNC." },
        ),
        width: Type.Optional(Type.Number({ description: "Screen width in pixels (default 1600)." })),
        height: Type.Optional(Type.Number({ description: "Screen height in pixels (default 900)." })),
        display: Type.Optional(Type.Number({ description: "Pin a specific X display number, e.g. 99. Defaults to the first free one from 99." })),
        command: Type.Optional(Type.String({ description: "With action run: the program to launch, e.g. \"java\" or \"npm\"." })),
        args: Type.Optional(Type.Array(Type.String(), { description: "With action run: program arguments." })),
        cwd: Type.Optional(Type.String({ description: "With action run: working directory." })),
        env: Type.Optional(Type.Record(Type.String(), Type.String(), { description: "With action run: extra environment variables." })),
        background: Type.Optional(Type.Boolean({ description: "With action run: leave the program running and return its pid plus a log path." })),
        timeoutMs: Type.Optional(Type.Number({ description: "With action run: kill it after this long (default 60000, max 600000)." })),
        path: Type.Optional(Type.String({ description: "With action screenshot: where to write the PNG." })),
        window: Type.Optional(Type.String({ description: "With action screenshot: capture only this window id from action windows." })),
        region: Type.Optional(
          Type.Object({
            x: Type.Number(),
            y: Type.Number(),
            width: Type.Number(),
            height: Type.Number(),
          }),
        ),
      }),
      async execute(_callId, params, signal) {
        try {
          switch (params.action) {
            case "start": {
              const current = await start({ width: params.width, height: params.height, display: params.display });
              return text(`Virtual display ready: ${current.display} ${current.geometry.width}x${current.geometry.height}.`, {
                display: current.display,
                dir: current.dir,
              });
            }
            case "status":
              return text(statusText(session));
            case "stop": {
              if (!session) return text("Virtual display: not running.");
              const stopped = session;
              session = undefined;
              stopped.vnc?.kill("SIGTERM");
              stopped.wm?.kill("SIGTERM");
              stopped.xvfb.kill("SIGTERM");
              return text(`Stopped ${stopped.display}. Screenshots and logs are still in ${stopped.dir}.`);
            }
            case "run": {
              if (!params.command) return failure("action run needs a command");
              const current = await start({ width: params.width, height: params.height, display: params.display });
              if (!params.background) {
                const timeoutMs = Math.min(600_000, Math.max(1_000, params.timeoutMs ?? 60_000));
                const result = await run(params.command, params.args ?? [], {
                  env: displayEnv(process.env, current.display, params.env),
                  input: "",
                  timeoutMs,
                });
                return text(
                  `${params.command} exited ${result.code} on ${current.display}.\n${result.stdout}${result.stderr ? `\nstderr:\n${result.stderr}` : ""}`.trim(),
                  { display: current.display, exitCode: result.code },
                );
              }
              const logPath = join(current.dir, `run-${Date.now()}.log`);
              const child = spawn(params.command, params.args ?? [], {
                cwd: params.cwd ?? process.cwd(),
                env: displayEnv(process.env, current.display, params.env),
                stdio: ["ignore", "pipe", "pipe"],
                detached: true,
              });
              const chunks: string[] = [];
              const capture = (chunk: Buffer) => chunks.push(String(chunk));
              child.stdout?.on("data", capture);
              child.stderr?.on("data", capture);
              child.unref();
              // Attached synchronously: Bun emits the missing-executable 'error'
              // before the first await, and uncaught it takes pi down.
              let spawnError = "";
              let flush: ReturnType<typeof setInterval> | undefined;
              child.on("error", (error) => {
                spawnError = String(error);
                if (flush) clearInterval(flush);
                void appendFile(logPath, `${spawnError}\n`).catch(() => {});
              });
              child.on("exit", () => {
                const pending = chunks.splice(0).join("");
                if (flush) clearInterval(flush);
                void appendFile(logPath, pending).catch(() => {});
              });
              await appendFile(logPath, "");
              flush = setInterval(() => {
                const pending = chunks.splice(0).join("");
                if (pending) void appendFile(logPath, pending).catch(() => {});
              }, 500);
              flush.unref();
              if (child.pid === undefined) return failure(`${params.command} did not start: ${spawnError || "no pid"}`);
              return text(
                `Started ${params.command} on ${current.display} as pid ${child.pid}.\nlog: ${logPath}\nGive a GUI a few seconds, then use action screenshot or windows.`,
                { display: current.display, pid: child.pid, log: logPath },
              );
            }
            case "screenshot": {
              if (!session) return failure("the virtual display is not running; action start first");
              return await screenshot(session, { path: params.path, window: params.window, region: params.region });
            }
            case "windows": {
              if (!session) return failure("the virtual display is not running; action start first");
              const listed = await windows(session);
              return text(listed.text, { windows: listed.windows });
            }
            case "share": {
              if (!session) return failure("the virtual display is not running; action start first");
              if (session.vnc) return text(`Already shared on localhost:${VNC_PORT}.`);
              const physical = physicalDisplay();
              const vnc = spawn(BIN.vnc(), shareArgs(session.display, VNC_PORT), { env: displayEnv(process.env, session.display), stdio: ["ignore", "pipe", "pipe"] });
              let log = "";
              vnc.stderr?.on("data", (chunk) => (log += String(chunk)));
              vnc.on("error", () => {
                /* reported below by the readiness wait */
              });
              const ready = await waitForPort(VNC_PORT);
              session.vnc = vnc;
              if (!ready) {
                vnc.kill("SIGTERM");
                session.vnc = undefined;
                return failure(`x11vnc did not listen on ${VNC_PORT}: ${log.trim().slice(0, 400) || "no output"}`);
              }
              if (!physical) {
                return text(`Shared ${session.display} on localhost:${VNC_PORT}. No DISPLAY is visible from pi, so the user has to open a VNC viewer themselves.`);
              }
              const viewer = spawn(BIN.viewer(), [`localhost:${VNC_PORT}`], {
                env: { ...process.env, DISPLAY: physical },
                stdio: "ignore",
                detached: true,
              });
              viewer.on("error", () => {
                /* no viewer is survivable: x11vnc keeps serving on localhost */
              });
              viewer.unref();
              return text(
                `Shared ${session.display} on localhost:${VNC_PORT}; a viewer window opened on the user's display ${physical}. The user can now log in or take over with a real mouse and keyboard.`,
                { display: session.display, port: VNC_PORT, physical },
              );
            }
            case "unshare": {
              if (!session?.vnc) return text("The display is not shared.");
              session.vnc.kill("SIGTERM");
              session.vnc = undefined;
              return text("Stopped the VNC share.");
            }
          }
        } catch (error) {
          return failure(error instanceof Error ? error.message : String(error));
        }
      },
    }),
  );

  pi.registerTool(
    defineTool({
      name: "display_input",
      description:
        "Move, click, drag, type and scroll on the virtual display with real X input events — the same events a human would send, so games, canvas apps and anything without an accessibility tree respond. Coordinates are screen pixels; read them from a screenshot first.",
      promptSnippet: "display_input: real mouse and keyboard on the virtual display",
      promptGuidelines: [
        "Screenshot before and after every input so you can see what the click did.",
        "Click the window first (or use action key with \"alt+Tab\") if the app does not react: X sends input to the focused window.",
      ],
      parameters: Type.Object({
        action: Type.Union(
          [
            Type.Literal("move"),
            Type.Literal("click"),
            Type.Literal("drag"),
            Type.Literal("type"),
            Type.Literal("key"),
            Type.Literal("scroll"),
            Type.Literal("activate"),
          ],
          { description: "activate raises and focuses a window id from `display { action: \"windows\" }`." },
        ),
        x: Type.Optional(Type.Number({ description: "X coordinate, or the drag start X." })),
        y: Type.Optional(Type.Number({ description: "Y coordinate, or the drag start Y." })),
        toX: Type.Optional(Type.Number({ description: "With action drag: end X." })),
        toY: Type.Optional(Type.Number({ description: "With action drag: end Y." })),
        button: Type.Optional(Type.Number({ description: "Mouse button, 1 = left (default), 2 = middle, 3 = right." })),
        repeat: Type.Optional(Type.Number({ description: "Click count (2 = double click) or key repeat count." })),
        text: Type.Optional(Type.String({ description: "With action type: the literal text to type." })),
        keys: Type.Optional(Type.String({ description: "With action key: an xdotool key combo such as \"Return\", \"ctrl+s\", \"alt+Tab\"." })),
        direction: Type.Optional(Type.Union([Type.Literal("up"), Type.Literal("down")], { description: "With action scroll." })),
        amount: Type.Optional(Type.Number({ description: "With action scroll: wheel clicks (default 3)." })),
        window: Type.Optional(Type.String({ description: "With action activate: window id from action windows." })),
      }),
      async execute(_callId, params) {
        const current = session;
        if (!current) return failure("the virtual display is not running; use display { action: \"start\" } first");
        try {
          if (params.action === "activate") {
            if (!params.window) return failure("action activate needs a window id");
            const raised = await run(BIN.wmctrl(), ["-i", "-a", params.window], { env: displayEnv(process.env, current.display) });
            return raised.code === 0
              ? text(`Focused ${params.window}.`)
              : failure(`Could not focus ${params.window}: ${raised.stderr.trim()}`);
          }
          const input = toInput(params);
          const sent = await run(BIN.xdotool(), xdotoolArgs(input), { env: displayEnv(process.env, current.display), timeoutMs: 30_000 });
          if (sent.code !== 0) return failure(`xdotool failed: ${sent.stderr.trim() || sent.stdout.trim()}`);
          return text(`Sent ${params.action} on ${current.display}.`, { input });
        } catch (error) {
          return failure(error instanceof Error ? error.message : String(error));
        }
      },
    }),
  );

  // A virtual screen left behind on a crash holds a socket and a lock file.
  pi.on("session_shutdown", () => {
    session?.vnc?.kill("SIGTERM");
    session?.wm?.kill("SIGTERM");
    session?.xvfb.kill("SIGTERM");
    session = undefined;
  });
}

function toInput(params: {
  action: string;
  x?: number;
  y?: number;
  toX?: number;
  toY?: number;
  button?: number;
  repeat?: number;
  text?: string;
  keys?: string;
  direction?: "up" | "down";
  amount?: number;
}): InputAction {
  switch (params.action) {
    case "move":
      return { action: "move", x: params.x ?? 0, y: params.y ?? 0 };
    case "click":
      return { action: "click", x: params.x, y: params.y, button: params.button, repeat: params.repeat };
    case "drag":
      return {
        action: "drag",
        from: { x: params.x ?? 0, y: params.y ?? 0 },
        to: { x: params.toX ?? 0, y: params.toY ?? 0 },
        button: params.button,
      };
    case "type":
      return { action: "type", text: params.text ?? "" };
    case "key":
      return { action: "key", keys: params.keys ?? "Return", repeat: params.repeat };
    case "scroll":
      return { action: "scroll", direction: params.direction ?? "down", amount: params.amount, x: params.x, y: params.y };
    default:
      throw new Error(`unsupported input action ${params.action}`);
  }
}

/** x11vnc prints nothing useful on success, so readiness is a socket probe. */
async function waitForPort(port: number): Promise<boolean> {
  const { createConnection } = await import("node:net");
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    const open = await new Promise<boolean>((resolve) => {
      const socket = createConnection({ host: "127.0.0.1", port });
      socket.on("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.on("error", () => resolve(false));
    });
    if (open) return true;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return false;
}

