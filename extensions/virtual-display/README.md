# virtual-display

A private X screen for the agent: `Xvfb` plus a window manager, with real mouse
and keyboard events, screenshots, and a VNC share you can take over.

Nothing here touches your desktop. Every command targets the virtual display,
whose pointer and focus are its own, so the agent can click, drag, type and
screenshot all day while you keep working.

| Tool | What it does |
|---|---|
| `display { action: "start" }` | boot the screen (default 1600x900x24, first free display from `:99`) |
| `display { action: "run" }` | run a program on it; `background: true` returns a pid and a log path |
| `display { action: "screenshot" }` | PNG of the root window, one window, or a region — returned as an image |
| `display { action: "windows" }` | mapped windows: id, pid, geometry, title |
| `display { action: "share" }` | x11vnc on `localhost:5900` + a viewer on your display, for logging in yourself |
| `display { action: "stop" }` | tear it all down |
| `display_input` | `move`, `click`, `drag`, `type`, `key`, `scroll`, `activate` |

## Why it works with GUI apps and games

- `LIBGL_ALWAYS_SOFTWARE=1` on llvmpipe with `MESA_GL_VERSION_OVERRIDE=4.5`: a
  Java/LWJGL game or an Electron app gets a usable OpenGL context.
- A window manager (openbox) always runs, so a window can take focus. Without
  one, keystrokes go nowhere.
- `WAYLAND_DISPLAY` is deleted from the child environment, not blanked: a GTK,
  Qt or SDL client that still sees it connects to the user's real compositor.
- Drags are interpolated into eight motion events; a canvas or a pointer-locked
  game ignores one teleporting `mousemove`.

## Sharing to the user's monitor

`display { action: "share" }` starts x11vnc on `localhost:5900` and opens a
viewer on the user's `DISPLAY`, so they can log in, solve a captcha, or take over
with their own mouse. The extension's guidelines require asking the user first —
it puts their session on the screen they are looking at.

## Requirements

Binaries come from the Home Manager module (`programs.pi-setup.virtualDisplay`):
`XVFB_BIN`, `WM_BIN`, `XDOTOOL_BIN`, `WMCTRL_BIN`, `MAGICK_IMPORT_BIN`,
`X11VNC_BIN`, `VNCVIEWER_BIN`. On a plain `devenv shell` the nixpkgs names on
`PATH` are used instead.

## Tests

`node --experimental-strip-types --test test/*.test.ts` covers the argument and
environment builders. `nix flake check` runs the same suite.
