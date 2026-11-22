/**
 * Pure argument and environment builders for the virtual display.
 *
 * Every command line the extension runs is assembled here so it can be tested
 * without starting an X server.
 */

export interface Geometry {
  width: number;
  height: number;
  depth: number;
}

export const DEFAULT_GEOMETRY: Geometry = { width: 1600, height: 900, depth: 24 };

// Xvfb refuses less than 8 bit depth, and a 16k-wide screen costs more memory
// than any test needs.
const MIN_SIDE = 320;
const MAX_SIDE = 8192;

export function clampGeometry(input: Partial<Geometry> = {}): Geometry {
  const side = (value: number | undefined, fallback: number) =>
    Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(value ?? fallback)));
  const depth = [8, 15, 16, 24, 32].includes(input.depth ?? 0) ? (input.depth as number) : DEFAULT_GEOMETRY.depth;
  return {
    width: side(input.width, DEFAULT_GEOMETRY.width),
    height: side(input.height, DEFAULT_GEOMETRY.height),
    depth,
  };
}

export function displaySocket(display: string): string {
  return `/tmp/.X11-unix/X${display.replace(/^:/, "")}`;
}

export function normalizeDisplay(display: string | number | undefined, fallback: number): string {
  if (display === undefined) return `:${fallback}`;
  const raw = String(display).replace(/^:/, "");
  const number = Number(raw);
  return Number.isInteger(number) && number > 0 ? `:${number}` : `:${fallback}`;
}

/**
 * Xvfb arguments. GLX and render are what make OpenGL apps (a Minecraft client,
 * any Java LWJGL game, Blender-adjacent tooling) work on llvmpipe instead of
 * dying with "no GL context".
 */
export function xvfbArgs(display: string, geometry: Geometry): string[] {
  return [
    display,
    "-screen",
    "0",
    `${geometry.width}x${geometry.height}x${geometry.depth}`,
    "+extension",
    "GLX",
    "+extension",
    "RANDR",
    "+extension",
    "RENDER",
    "-nolisten",
    "tcp",
    "-noreset",
  ];
}

/**
 * A window manager is not optional: without one, no window ever gets focus.
 * Openbox with no arguments is the whole configuration — passing a config
 * file it cannot parse opens an error dialog on the very screen under test.
 */
export function wmArgs(): string[] {
  return [];
}

/**
 * Environment a client inside the virtual display gets.
 *
 * Software GL on purpose: the virtual screen has no GPU, and llvmpipe is the
 * only renderer that gives a game or an Electron app a usable context. The
 * version overrides are what old engines (Minecraft <= 1.16 asks for 2.1/3.2)
 * check before they agree to start.
 */
export function childEnv(display: string, overrides: Record<string, string> = {}): Record<string, string> {
  return {
    DISPLAY: display,
    XDG_SESSION_TYPE: "x11",
    GDK_BACKEND: "x11",
    SDL_VIDEODRIVER: "x11",
    LIBGL_ALWAYS_SOFTWARE: "1",
    GALLIUM_DRIVER: "llvmpipe",
    MESA_GL_VERSION_OVERRIDE: "4.5",
    MESA_GLSL_VERSION_OVERRIDE: "450",
    QT_QPA_PLATFORM: "xcb",
    GTK_A11Y: "none",
    NO_AT_BRIDGE: "1",
    ...overrides,
  };
}

export interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The full environment for anything launched on the virtual screen.
 *
 * WAYLAND_DISPLAY is deleted rather than blanked: a GTK/Qt/SDL client that
 * still sees it connects to the user's own compositor, and x11vnc refuses to
 * serve at all when it thinks it is on Wayland — an empty value counts as set.
 */
export function displayEnv(base: NodeJS.ProcessEnv, display: string, overrides: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...base, ...childEnv(display, overrides) };
  delete env.WAYLAND_DISPLAY;
  delete env.WAYLAND_SOCKET;
  return env;
}

export function isRegion(value: Partial<Region> | undefined): value is Region {
  return Boolean(
    value && value.width && value.height && value.width > 0 && value.height > 0 && value.x !== undefined && value.y !== undefined,
  );
}

/**
 * Screenshot arguments: the whole root window, one window, or a region of it.
 * Images are capped at 1600px on the long side so a 4K virtual screen does not
 * cost the model a fortune in image tokens.
 */
export function screenshotArgs(input: {
  display: string;
  path: string;
  window?: string;
  region?: Partial<Region>;
}): string[] {
  const args = ["-display", input.display, "-window", input.window ?? "root"];
  if (isRegion(input.region)) {
    const { width, height, x, y } = input.region;
    args.push("-crop", `${Math.round(width)}x${Math.round(height)}+${Math.round(x)}+${Math.round(y)}`, "+repage");
  }
  args.push("-resize", "1600x1600>", `png:${input.path}`);
  return args;
}

export type InputAction =
  | { action: "move"; x: number; y: number }
  | { action: "click"; x?: number; y?: number; button?: number; repeat?: number }
  | { action: "drag"; from: { x: number; y: number }; to: { x: number; y: number }; button?: number }
  | { action: "type"; text: string; delayMs?: number }
  | { action: "key"; keys: string; repeat?: number }
  | { action: "scroll"; direction: "up" | "down"; amount?: number; x?: number; y?: number };

const WHEEL = { up: 4, down: 5 } as const;

function moveTo(x?: number, y?: number): string[] {
  return x === undefined || y === undefined ? [] : ["mousemove", "--sync", String(Math.round(x)), String(Math.round(y))];
}

/**
 * xdotool chained subcommands: one process, so a drag cannot lose the button.
 * The display comes from DISPLAY in the child environment — xdotool has no
 * --display flag, and every call is made against the virtual screen only, so
 * the user's own pointer and focus are never touched.
 */
export function xdotoolArgs(input: InputAction): string[] {
  switch (input.action) {
    case "move":
      return moveTo(input.x, input.y);
    case "click": {
      const button = String(Math.min(9, Math.max(1, Math.round(input.button ?? 1))));
      const repeat = Math.max(1, Math.round(input.repeat ?? 1));
      return moveTo(input.x, input.y).concat(["click", "--repeat", String(repeat), button]);
    }
    case "drag": {
      const button = String(Math.min(9, Math.max(1, Math.round(input.button ?? 1))));
      return [
        ...moveTo(input.from.x, input.from.y),
        "mousedown",
        button,
        // Intermediate steps: a game with pointer lock or a canvas that samples
        // motion ignores a single teleporting mousemove.
        "mousemove",
        "--sync",
        ...dragPath(input.from, input.to),
        "mouseup",
        button,
      ];
    }
    case "type":
      return ["type", "--clearmodifiers", "--delay", String(Math.max(0, Math.round(input.delayMs ?? 12))), "--", input.text];
    case "key":
      return Array.from({ length: Math.max(1, Math.round(input.repeat ?? 1)) }, () => ["key", "--clearmodifiers", input.keys]).flat();
    case "scroll": {
      const button = String(WHEEL[input.direction]);
      const amount = Math.max(1, Math.min(50, Math.round(input.amount ?? 3)));
      return moveTo(input.x, input.y).concat(["click", "--repeat", String(amount), button]);
    }
  }
}

function dragPath(from: { x: number; y: number }, to: { x: number; y: number }): string[] {
  const steps = 8;
  const points: string[] = [];
  for (let step = 1; step <= steps; step += 1) {
    const x = from.x + ((to.x - from.x) * step) / steps;
    const y = from.y + ((to.y - from.y) * step) / steps;
    points.push(String(Math.round(x)), String(Math.round(y)));
    if (step < steps) points.push("mousemove", "--sync");
  }
  return points;
}

/** `wmctrl -l -G -p` prints: id desktop pid x y w h host title */
export function parseWindowList(stdout: string): Array<{ id: string; pid: number; title: string; geometry: string }> {
  return stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [id = "", , pid = "", x = "", y = "", w = "", h = "", , ...title] = line.split(/\s+/);
      return { id, pid: Number(pid), geometry: `${w}x${h}+${x}+${y}`, title: title.join(" ") };
    })
    .filter((window) => window.id.startsWith("0x"));
}

export function shareArgs(display: string, port: number): string[] {
  return [
    "-display",
    display,
    "-rfbport",
    String(port),
    "-localhost",
    "-nopw",
    "-shared",
    "-noxdamage",
    "-forever",
    "-quiet",
  ];
}
