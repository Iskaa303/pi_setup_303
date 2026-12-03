# Setup

This repo is a nix flake. Everything installs through it: no npm install, no
Docker, no copying into `~/.pi`.

```nix
# your flake inputs
pi-setup.url = "github:<you>/pi_setup_303";
```

## Home Manager (the way this setup is used)

This flake packages pi itself, so your config needs **only this input** —
pi-flake is used internally for its option definitions, not by you:

```nix
inputs.pi-setup.url = "github:Iskaa303/pi_setup_303";
inputs.pi-setup.inputs.nixpkgs.follows = "nixpkgs";

hm = {
  disabledModules = [ "programs/pi-coding-agent.nix" ];
  imports = [ inputs.pi-setup.homeManagerModules.default ];

  nixpkgs.overlays = [ inputs.pi-setup.overlays.default ];  # optional: pkgs.pi

  programs.pi-setup = {
    enable = true;
    camoufox = true;          # real-Firefox fetch engine

    settings = {              # merged into ~/.pi/agent/settings.json
      defaultModel = "stealth/ox-alpha";
      defaultProvider = "openrouter";
      theme = "dark";
    };
  };
};
```

| Option | Default | Effect |
|---|---|---|
| `programs.pi-setup.enable` | `false` | turn everything below on |
| `programs.pi-setup.pi` | this flake pinned `packages.pi` | the pi binary |
| `programs.pi-setup.extensions` | every extension package | written into `settings.json` as `packages` |
| `programs.pi-setup.settings` | `{}` | the rest of `settings.json` |
| `programs.pi-setup.ketch` | `pkgs.ketch` | added to `home.packages`, `KETCH_BIN` set |
| `programs.pi-setup.agentTui` | this flake's `agent-tui` | added to `home.packages`, `AGENT_TUI_BIN` set |
| `programs.pi-setup.camoufox` | `false` | `CAMOUFOX_JS` points at the nix-built client |
| `programs.pi-setup.videoTools` | `true` | ffmpeg + yt-dlp on PATH for transcripts and frames |
| `programs.pi-setup.rea` | `true` | package REA, register its MCP server, install its skill |
| `programs.pi-setup.reaGhidra` | `true` | `GHIDRA_INSTALL_DIR` + `JAVA_HOME` for nix Ghidra 12.1.x + JDK 21 |
| `programs.pi-setup.reaBrowser` | `true` | `REA_BROWSER_EXECUTABLE` points at nix Chromium |
| `programs.pi-setup.reaFoundationTools` | `true` | Linux: pwntools, Binwalk, Unblob, mitmdump, prlimit paths |
| `programs.pi-setup.playwright` | `true` | package + register the Playwright MCP server |
| `programs.pi-setup.playwrightHeadless` | `true` | run the Playwright browser headless |
| `programs.pi-setup.virtualDisplay` | `true` | Xvfb + openbox + xdotool + wmctrl + ImageMagick + x11vnc + tigervnc on PATH, wired to the `display` extension |
| `programs.pi-setup.agentsMd` | `true` | write the always-on rules to `~/.pi/agent/AGENTS.md` |
| `programs.pi-setup.agents` | `{}` | extra agent definitions merged over the loop agents |

`~/.pi/agent/settings.json` becomes a symlink into the store:

- `pi install` / `pi remove` will fail (read-only file). Add or drop
  extensions through `programs.pi-setup.extensions` instead.
- pi bookkeeping that writes settings (e.g. `lastChangelogVersion`) is
  silently skipped; everything else (auth.json, models.json, sessions) is
  untouched.
- npm:/git: sources still work — they are pi-managed and listed in
  `packages` alongside the nix paths.

## Packages

Every extension is a nix package with its npm dependencies baked in:

```sh
nix build .#ketch-web-access        # or .#ponytail, .#pi-subagents, .#tui, ...
nix build .#pi-setup                # all of them joined
nix build .#agent-tui               # the TUI driver the tui extension shells out to
nix build .#camoufox-js            # optional real-Firefox engine client
nix build .#rea-agents              # REA CLI + MCP server + skill
nix build .#playwright-mcp-server   # Playwright MCP server
nix flake check                     # runs every extension's unit tests
```

## Development

[devenv](https://devenv.sh) drives this repo; `devenv.nix` reuses the packages
from `flake.nix`, so the dev environment and your NixOS config install the same
builds.

```sh
devenv shell                       # ketch, agent-tui, ffmpeg, yt-dlp, gh, camoufox libraries
devenv test                        # extension unit tests
devenv package                     # build the extension from this checkout
devenv run link-pi-extension       # copy it into ~/.pi/agent/extensions
```

`nix develop` still exists as a fallback if you have no devenv, but nothing
depends on it.

| Package | Runtime deps it ships |
|---|---|
| `ketch-web-access` | none (peer deps come from pi itself) |
| `tui` | none; drives the `agent-tui` binary instead of npm |
| `rea-mcp` | none; registers the `rea-agents` package as an MCP server at load |
| `playwright-mcp` | none; registers the `playwright-mcp-server` package as an MCP server at load |
| `ponytail` | none |
| `pi-subagents` | acorn, jiti, undici, yaml |
| `pi-blackhole` | built with tsup during the build (`dist/` is not in the repo) |
| `rpiv-ask-user-question`, `rpiv-todo` | `@juicesharp/rpiv-config`, typebox |
| `pi-notify` | `@leo-alvarenga/pi-ext-core` and its deps |
| `pi-statusline` | `@narumitw/pi-tui-kit` and its deps |

## Camoufox's browser is a cache, not a package

`packages.camoufox-js` provides the *client* (the playwright-core wrapper) from
the nix store. The browser itself is a ~660 MB download that camoufox-js puts in
`$XDG_CACHE_HOME/camoufox`, and it is **not** a nix package — so on an
impermanence setup a reboot deletes it and `fetch_content {engine: "camoufox"}`
quietly falls back to Ketch's Chromium.

Preserve it, beside `.cache/ketch`:

```nix
preservation.preserveAt."/persist".users.<you>.directories = [
  ".cache/ketch"
  ".cache/camoufox"   # ~660MB; re-fetch with: npx camoufox-js fetch
];
```

Until it is preserved, `ketch_browser {action: "status"}` reports "the browser
binary is missing from ~/.cache/camoufox" and suggests `npx camoufox-js fetch`
— deliberately not `npm install camoufox-js`, which would shadow the nix client
with a second, divergent copy.

## REA

`programs.pi-setup.rea` packages [REA](https://github.com/morluto/rea)
(`rea-agents`, MIT) — a CLI and local MCP server for reverse engineering — and
installs its `reverse-engineer-anything` skill under `~/.agents/skills`, which
pi discovers. `extensions/rea-mcp` registers the server when pi loads, so
`~/.pi/agent/mcp.json` is never touched, and setting
`programs.pi-setup.rea = false` turns the whole thing off.

Provider paths always come from nix, never from `PATH`, because REA rejects
relative tool configuration:

| Option | Environment it fills in |
|---|---|
| `reaGhidra` | `GHIDRA_INSTALL_DIR`, `JAVA_HOME` (Ghidra 12.1.x + JDK 21 from nixpkgs) |
| `reaBrowser` | `REA_BROWSER_EXECUTABLE` (+ `REA_BROWSER_NO_SANDBOX` on Linux) |
| `reaFoundationTools` | `REA_PWNTOOLS_PYTHON`, `REA_BINWALK_COMMAND`, `REA_UNBLOB_COMMAND`, `REA_MITMDUMP_COMMAND`, the `prlimit`s |

The same variables are exported to your login shell, so `rea doctor` and the
CLI work outside pi too. Hopper is commercial and stays bring-your-own: set
`HOPPER_LAUNCHER_PATH` yourself if you have it. Ghidra covers native analysis
without it.

## Playwright MCP

`programs.pi-setup.playwright` packages
[Playwright MCP](https://github.com/microsoft/playwright-mcp) (`@playwright/mcp`,
Apache-2.0) and registers it from `extensions/playwright-mcp`. It gives pi a real
browser: navigate, click, type, read the page, screenshot, run JS. That is a
different job from `ketch-web-access` (fetching a page as Markdown) and REA
(passive observation of a page that is already open).

Playwright's own browser download is disabled at build time (`--ignore-scripts`).
On Linux the server is launched with `--executable-path` pointing at nixpkgs
Chromium and `--no-sandbox` (the store has no setuid helper), and it is
exported to your shell as `PLAYWRIGHT_MCP_BIN` + `PLAYWRIGHT_CHROMIUM`. On macOS
nixpkgs builds no Chromium, so Playwright falls back to the `chrome` channel —
install Google Chrome, or set `PLAYWRIGHT_MCP_EXECUTABLE_PATH` yourself.
`playwrightHeadless = false` shows the browser on a machine with a display.

## Decider

`extensions/decider` is an HTTP client and nothing else. It POSTs typed questions to
`${DECIDER_URL:-http://127.0.0.1:8137}/v1/systemone` and renders the probabilities it
gets back. There is no model, no weights and no runtime in this repo: if that URL
answers, `system_one_decide` works, and when it does not, the tool says so and gets
out of the way. No `/decider` command, no on/off state, no permission prompt — there
is nothing here to switch off.

| variable | default | meaning |
|---|---|---|
| `DECIDER_URL` | `http://127.0.0.1:8137` | where the service lives |
| `DECIDER_PATH` | `/v1/systemone` | endpoint |
| `DECIDER_MODEL` | `decider` | model name sent in the request |
| `DECIDER_THRESHOLD` | `0.8` | below this an answer is flagged `escalate` |

Any server that answers the contract works, including
[Mapika/decider](https://github.com/Mapika/decider)'s own `decider.serve`:

```
POST /v1/systemone
{"state": "<text>", "questions": {"<id>": {"type": "choice", "instructions": "...",
                                        "criteria": {"<option>": "<description>"}}}}
→ {"answers": {"<id>": {"type": "choice", "choice": "<option>", "confidence": 0.8,
                         "probabilities": {"<option>": 0.8, ...}}}}
```

`score` answers carry a level plus a `legend` of level → description; `noul` answers
return the probability directly.

Build the model yourself as its own package. Two notes from doing it once: the Hub
repo is a git repo holding `model.safetensors` through LFS, so `fetchgit` needs
`fetchLFS = true` or you get pointer files; and CUDA torch is unfree, so it wants its
own `config.allowUnfree = true` nixpkgs import rather than `nixos.config.allowUnfree`.
Sizes for reference: [decider-0.8b](https://huggingface.co/Mapika/decider-0.8b) 1.4 GB,
[decider-2b](https://huggingface.co/Mapika/decider-2b) 3.8 GB (the authors' default for
routing and judgments), decider-4b 8.4 GB bf16, which does not fit an 8 GB laptop card.

## Subagents and extensions

Two things make the packages cooperate:

- `settings.json` lists the `~/.pi/agent/extensions/<name>` symlink paths,
  not only store paths. pi resolves both routes to the same real path and loads
  each extension once, but pi-subagents only discovers agents that ship inside
  a package by reading `settings.json` — never the extensions directory.
- `settings.subagents.defaultSubagentOnlyExtensions` is set to the
  `ketch-web-access` path: foreground children do not inherit the parent's
  extensions, so the web tools have to be passed across the hop.

`programs.pi-setup.researcher` is an agent definition written to
`~/.pi/agent/agents/researcher.md`. User agents outrank package agents and
builtins, so it is the `researcher` pi-subagents resolves: a short prompt
instead of a long doctrine, with the depth work left to the model. Set it to
`null` to drop the override.

`programs.pi-setup.subagents` is merged under those defaults.

To wire up a new extension the same way:

1. Add it to `extensionSpecs` in `flake.nix` (with `lock` and `depsHash` if it
   has npm deps; `./nix/pin-hashes.sh <name>` prints them).
2. If it ships `pi.subagents.agents`, nothing else is needed — the symlink plus
   the settings entry is what pi-subagents reads.
3. If its prompts name providers `ketch-web-access` lacks, add an alias to
   `PROVIDER_ALIASES` in the web extension so the value resolves instead of
   being rejected.

## billion-context's log must not reach the terminal

billion-context writes every engine line to
`$XDG_STATE_HOME/billion-context/bili.log` (default
`~/.local/state/billion-context/bili.log`) **and** to `process.stderr` unless
its own mute is on — and that mute only exists inside the in-process engine.
pi's stderr is the tty the TUI draws on, so any other bili process (a spawned
proxy, an adopted instance, a child) paints raw timestamped lines over the
interface. `flake.nix` patches the logger to skip stderr while it is a
terminal: the log file still gets every line, and a pipe or a file still gets
them too, so `pi 2>&1`, `pi -p` and scripts keep the diagnostics. 0.1.218
ships one copy of the logger per adapter bundle, so the patch rewrites all of
them and fails the build if a copy is left behind after a bump.

On an impermanence host `~/.local/state` is on the tmpfs root, so point the
log at persistent storage with `ACP_LOG_FILE` (this machine: `/etc/nixos`
sets it to `/var/log/billion-context/bili.log`).

## Changing dependencies

Lockfiles live in `nix/locks/`, not in the vendored trees. After editing a
vendored `package.json`:

```sh
# 1. regenerate the lock for that package
cp -a vendor/pi-subagents /tmp/x && (cd /tmp/x && rm -f pnpm-lock.yaml && npm install --package-lock-only)
cp /tmp/x/package-lock.json nix/locks/pi-subagents.json
# 2. npm omits `integrity` for some nested deps; fill those in
./nix/fix-lock-integrity.sh nix/locks/pi-subagents.json
# 3. re-pin the build hashes
./nix/pin-hashes.sh
```

## External tools

| Tool | Needed for | Where it comes from |
|---|---|---|
| `ketch` | all web access | `packages.ketch`, put in `home.packages` |
| `agent-tui` | the `tui` extension (REPLs, debuggers, TUI apps) | `packages.agent-tui`, put in `home.packages` |
| `camoufox-js` | `fetch_content {engine: "camoufox"}` | `packages.camoufox-js` + `npx camoufox-js fetch` once |
| `ffmpeg`, `yt-dlp` | video transcripts and frames | `devenv shell`, or add to your config |
| `gh` or `git` | cloning GitHub repos | any |

Camoufox's Firefox binary is a ~660MB download into
`$XDG_CACHE_HOME/camoufox`, done once with `npx camoufox-js fetch`. On NixOS it
also needs the Firefox shared libraries, which the module puts on
`LD_LIBRARY_PATH` for you.

`ketch` is `pkgs.ketch` from nixpkgs (your own overlay shadows it if you
build it); override with `programs.pi-setup.ketch` to pin something else.

`agent-tui` is built here (`packages.agent-tui`) from upstream's prebuilt
release binary; override with `programs.pi-setup.agentTui` to pin something
else.

## Virtual display

`programs.pi-setup.virtualDisplay` installs the X tooling and points the
`extensions/virtual-display` extension at it. The agent gets a private screen it
can do anything in:

```
display { action: "start", width: 1600, height: 900 }   # Xvfb + openbox, random free display from :99
display { action: "run", command: "java", args: ["-jar", "client.jar"], background: true }
display { action: "windows" }                            # id, pid, geometry, title
display { action: "screenshot", window: "0x400007" }     # comes back as an image
display_input { action: "click", x: 320, y: 240 }
display_input { action: "drag", x: 10, y: 10, toX: 400, toY: 300 }
display_input { action: "type", text: "hello" } / { action: "key", keys: "Return" }
display { action: "share" }    # only after the user agreed: x11vnc + viewer on their monitor
display { action: "stop" }
```

Two details that make it usable for games and Electron apps: clients run with
`LIBGL_ALWAYS_SOFTWARE=1` on llvmpipe with `MESA_GL_VERSION_OVERRIDE=4.5`, and
`WAYLAND_DISPLAY` is *deleted* from their environment so a GTK/Qt/SDL client
cannot escape to your real compositor (an empty value is not enough: x11vnc
treats it as Wayland and refuses to serve). Input goes to the virtual screen only
— `xdotool` runs with `DISPLAY` set to it, so your own pointer and focus never
move.

`share` is the "move it to my monitor" path: x11vnc serves the virtual screen on
`localhost:5900` and a viewer opens on your display, so you can log in, complete a
captcha, or take over with a real mouse. The agent is told to ask you first.

## Windows that a Wayland session hides

Ketch's bundled Chromium is launched from the store and links `libdrm`, `libgbm`
and `expat`, which NixOS does not put on any default path. Without them
`fetch_content { mode: "browser" }` fails with
`error while loading shared libraries: libdrm.so.2` while `ketch doctor` still
reports the browser as `ok`, because it only checks that the binary exists. The
Home Manager module puts the full browser library set (see `lib.browserLibs`) on
`LD_LIBRARY_PATH`, which fixes it for both Ketch's Chromium and Camoufox.

## Models

All of them come from **OpenCode Go** (`opencode-go`), not OpenRouter: same
models, one account, unprefixed ids. Cheapest models that still hold up for
agentic work, at OpenCode Go's per-million-token prices:

| Use | Model | In / out |
|---|---|---|
| default, coder, code-checker, researcher, doc-writer | `deepseek-v4.1-flash` | $0.15 / $0.60 |
| planner (pinned in its frontmatter) | `deepseek-v4-pro` | $0.66 / $1.98 |

Both have a 1M context, 384k max output, tool calling and reasoning. The planner
gets the pro model because a plan is short and mistakes there are expensive; the
implementers and reviewers stay on flash, where the output volume actually is.
Set `defaultProvider`/`defaultModel` in `programs.pi-setup.settings` and
`subagents.defaultProvider`/`defaultModel` under `settings.subagents` to move the
whole stack.

Note: pi asks the provider for the model's maximum output (384k here). A key with
a small credit limit answers `402 ... more credits, or fewer max_tokens` before
the prompt is even read, which is a provider limit, not a model problem.

## Bumping pi

pi is pinned to `piVersion` in `flake.nix` using upstream prebuilt release
tarballs, so nothing moves on its own:

```sh
$EDITOR flake.nix          # change piVersion, put placeholder hashes in piAssets
nix build .#pi --refresh  # copy the four got: hashes back
```

## Licenses

`licenses/vendor/` holds the licenses of the code copied into this repo,
`licenses/tools/` the ones for the programs called at runtime (pi, ketch,
camoufox, playwright-core). `THIRD-PARTY-NOTICES.md` is the index.

## pi-subagents and ketch-web-access

`researcher` and `evidence-auditor` declare `web_search, fetch_content,
get_search_content, source_check` and refuse to run without them. Foreground
children do **not** inherit the parent's extensions, so if you use those
builtins, add to `~/.pi/agent/settings.json`:

```json
{
  "subagents": {
    "defaultSubagentOnlyExtensions": [
      "/nix/store/<hash>-pi-extension-ketch-web-access-0.0.0/index.ts"
    ]
  }
}
```

```sh
nix eval --raw .#ketch-web-access   # prints the store path to paste
```

## Repository layout

- `flake.nix` — pi, the extension packages, the Home Manager module, checks
- `devenv.nix` — development environment (`devenv shell`, `devenv test`)
- `nix/locks/` — package-lock.json per extension with npm dependencies
- `nix/pi.nix` — the pinned pi build
- `licenses/` — collected license texts (see `THIRD-PARTY-NOTICES.md`)
- `extensions/ketch-web-access/` — my web extension (see its README)
- `vendor/` — upstream copies, each with its own LICENSE
