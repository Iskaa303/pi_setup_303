// Run: node --experimental-strip-types --test test/*.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  childEnv,
  clampGeometry,
  displayEnv,
  displaySocket,
  xdotoolArgs,
  normalizeDisplay,
  parseWindowList,
  screenshotArgs,
  shareArgs,
  wmArgs,
  xvfbArgs,
} from "../logic.ts";

test("geometry is clamped to something Xvfb accepts", () => {
  assert.deepEqual(clampGeometry(), { width: 1600, height: 900, depth: 24 });
  assert.deepEqual(clampGeometry({ width: 100, height: 99999, depth: 16 }), { width: 320, height: 8192, depth: 16 });
  assert.equal(clampGeometry({ depth: 7 }).depth, 24, "an unsupported depth falls back");
  assert.equal(clampGeometry({ width: 1280.6 }).width, 1281);
});

test("display names are normalized and never blank", () => {
  assert.equal(normalizeDisplay(undefined, 99), ":99");
  assert.equal(normalizeDisplay(":105", 99), ":105");
  assert.equal(normalizeDisplay(110, 99), ":110");
  assert.equal(normalizeDisplay("nonsense", 99), ":99");
  assert.equal(displaySocket(":99"), "/tmp/.X11-unix/X99");
});

test("xvfb gets GLX and no TCP listener", () => {
  const args = xvfbArgs(":99", { width: 1600, height: 900, depth: 24 });
  assert.equal(args[0], ":99");
  assert.ok(args.includes("1600x900x24"));
  assert.deepEqual(args.slice(args.indexOf("+extension"), args.indexOf("+extension") + 2), ["+extension", "GLX"]);
  assert.ok(args.includes("-nolisten") && args.includes("tcp"));
  assert.deepEqual(wmArgs(), [], "openbox runs with no arguments: a config file it cannot parse pops an error dialog");
});

test("clients render on llvmpipe with a GL version games accept", () => {
  const env = childEnv(":99", { FOO: "bar" });
  assert.equal(env.DISPLAY, ":99");
  assert.equal(env.LIBGL_ALWAYS_SOFTWARE, "1");
  assert.equal(env.MESA_GL_VERSION_OVERRIDE, "4.5");
  assert.equal(env.FOO, "bar");
  assert.equal(env.GDK_BACKEND, "x11");
  assert.equal(env.SDL_VIDEODRIVER, "x11");
});

test("a Wayland variable is deleted, not blanked", () => {
  const env = displayEnv({ ...process.env, WAYLAND_DISPLAY: "wayland-1", WAYLAND_SOCKET: "7" }, ":99");
  assert.equal(env.WAYLAND_DISPLAY, undefined, "x11vnc treats an empty value as Wayland and refuses to serve");
  assert.equal(env.WAYLAND_SOCKET, undefined);
  assert.equal(env.DISPLAY, ":99");
  assert.equal(env.XDG_SESSION_TYPE, "x11");
});

test("a click can be a double click, at a coordinate, with another button", () => {
  assert.deepEqual(xdotoolArgs({ action: "click" }), ["click", "--repeat", "1", "1"]);
  assert.deepEqual(xdotoolArgs({ action: "click", x: 10, y: 20, button: 3, repeat: 2 }), [
    "mousemove",
    "--sync",
    "10",
    "20",
    "click",
    "--repeat",
    "2",
    "3",
  ]);
  assert.deepEqual(xdotoolArgs({ action: "scroll", direction: "up", amount: 99 }).slice(-3), ["--repeat", "50", "4"]);
});

test("a drag presses, walks the pointer, and releases in one process", () => {
  const args = xdotoolArgs({ action: "drag", from: { x: 0, y: 0 }, to: { x: 80, y: 0 } });
  assert.equal(args[0], "mousemove", "no --display flag: xdotool reads DISPLAY from the environment");
  assert.equal(args.filter((a) => a === "mousemove").length, 9, "start plus 8 interpolated steps");
  assert.equal(args.filter((a) => a === "mousedown").length, 1);
  assert.equal(args.filter((a) => a === "mouseup").length, 1);
  assert.deepEqual(args.slice(-2), ["mouseup", "1"]);
});

test("typing and key combos are literal", () => {
  assert.deepEqual(xdotoolArgs({ action: "type", text: "-n hello" }).slice(-4), ["--delay", "12", "--", "-n hello"]);
  assert.deepEqual(xdotoolArgs({ action: "key", keys: "ctrl+s", repeat: 2 }), [
    "key",
    "--clearmodifiers",
    "ctrl+s",
    "key",
    "--clearmodifiers",
    "ctrl+s",
  ]);
});

test("screenshots cap the long side and can be cropped", () => {
  const full = screenshotArgs({ display: ":99", path: "/tmp/a.png" });
  assert.ok(full.includes("-resize") && full.includes("1600x1600>"));
  assert.ok(full.includes("root"));
  const region = screenshotArgs({ display: ":99", path: "/tmp/a.png", region: { x: 5, y: 6, width: 100, height: 50 } });
  assert.deepEqual(region.slice(region.indexOf("-crop"), region.indexOf("-crop") + 2), ["-crop", "100x50+5+6"]);
  assert.ok(screenshotArgs({ display: ":99", path: "/p.png", window: "0x1" }).includes("0x1"));
});

test("window lines parse into id, pid, geometry and title", () => {
  const parsed = parseWindowList(
    "0x00400007  0 1234  10 20  800 600 host Minecraft 1.21 — mod under test\nnot a window line at all\n",
  );
  assert.deepEqual(parsed, [{ id: "0x00400007", pid: 1234, geometry: "800x600+10+20", title: "Minecraft 1.21 — mod under test" }]);
});

test("VNC sharing stays on localhost", () => {
  const args = shareArgs(":99", 5900);
  assert.ok(args.includes("-localhost"));
  assert.ok(args.includes("-shared"));
  assert.equal(args[args.indexOf("-rfbport") + 1], "5900");
});
