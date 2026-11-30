# pi setup 303

My personal [pi](https://pi.dev) setup: the extensions and skills I actually
use, plus vendored copies of the third-party packages they come from so the
setup is reproducible and the original authors keep their attribution.

Local-first and key-free: the two MCP servers here (REA and Playwright MCP)
drive local engines and browsers; every other tool runs on local or key-free
services.

## Contents

- `extensions/` — my own pi extensions, one directory per extension (`<name>/index.ts`)
- `skills/` — my own pi skills, one directory per skill (`<name>/SKILL.md`)
- `vendor/` — trimmed upstream copies of third-party extensions, each with its own `LICENSE`
- `licenses/` — license texts for everything vendored, called, or depended on
- `assets/` — screenshots and other repo assets
- `nix/locks/` — package-lock.json per extension, so nix builds them hermetically

## Install

Everything is a nix package: pi itself (pinned), the extensions, and the
`settings.json` that loads them. One module:

```nix
inputs.pi-setup.url = "github:Iskaa303/pi_setup_303";
inputs.pi-setup.inputs.nixpkgs.follows = "nixpkgs";

nixpkgs.overlays = [ inputs.pi-setup.overlays.default ];   # pkgs.pi, pinned

hm.imports = [ inputs.pi-setup.homeManagerModules.default ];
programs.pi-setup = { enable = true; camoufox = true; };
```

`~/.pi/agent/settings.json` is written by Nix (a store symlink) with every
extension package plus whatever you put in `programs.pi-setup.settings`. pi's
own `pi install` is not used, so the package list cannot drift between rebuilds.
See [SETUP.md](./SETUP.md) for every option.

```sh
nix build .#ketch-web-access   # any single extension
nix build .#pi-setup           # all of them
nix build .#pi                 # pi itself (pinned version)
nix flake check                # runs the extension unit tests
devenv shell                   # dev environment
```

## pi version

Pinned in `flake.nix` (`piVersion` / `piAssets`) to upstream's prebuilt release
tarball, currently **1.7.0**. Updating your lock cannot move it; bumping is a
deliberate edit of those two attributes plus `nix build .#pi --refresh`.

## Currently vendored

| Package | What it does | License |
|---|---|---|
| [ponytail](https://github.com/DietrichGebert/ponytail) | lazy senior dev mode, forces the smallest solution that works | MIT |
| [anti-slop](https://github.com/miqdadbadjuber/anti-slop) | seven skills that filter generic UI, filler copy and AI-shaped code | MIT |
| [pi-subagents](https://github.com/nicobailon/pi-subagents) | delegate work to focused child agents | MIT |
| [billion-context](https://github.com/ranxianglei/billion-context) | context compression through a local proxy it boots itself | MIT |
| [pi-simplify](https://github.com/MattDevy/pi-extensions) | reviews recently changed code for clarity and simplicity | MIT |
| [@plannotator/pi-extension](https://github.com/backnotprop/plannotator) | plan review and annotation before code is written | MIT OR Apache-2.0 |
| [@juicesharp/rpiv-ask-user-question](https://github.com/juicesharp/rpiv-mono) | lets the model ask you structured questions instead of guessing | MIT |
| [@juicesharp/rpiv-todo](https://github.com/juicesharp/rpiv-mono) | todo list for the model, as a live overlay | MIT |
| [@leo-alvarenga/pi-notify](https://pi.dev/packages/@leo-alvarenga/pi-notify) | desktop notifications when the agent needs you | MIT |
| [@narumitw/pi-statusline](https://pi.dev/packages/@narumitw/pi-statusline) | the status line | MIT |
| [@ff-labs/pi-fff](https://pi.dev/packages/@ff-labs/pi-fff) | fuzzy file and content search (`fffind`) | MIT |

Two packages are packaged but deliberately **not** loaded in the main session,
because their tools would sit in every system prompt: [openwiki](https://github.com/langchain-ai/openwiki)
(MIT) and [pi-lens](https://github.com/apmantza/pi-lens) (MIT). The `doc-writer`
and `code-checker` agents load them through `subagentOnlyExtensions` instead.

Not vendored, written here, seven extensions of my own:

- [`extensions/ketch-web-access`](./extensions/ketch-web-access)
replaces pi-web-access with Ketch as the only web provider, registering the
`web_search`, `fetch_content`, `get_search_content`, and `source_check` tools
that pi-subagents' `researcher` and `evidence-auditor` builtins require. Search
runs on keyless DuckDuckGo or a self-hosted SearXNG, pages are extracted with
Ketch's readability pipeline, and hard pages can be fetched with
[Camoufox](https://camoufox.com), a real anti-detect Firefox, through
Playwright. It is derived from pi-web-access and pi-ketch, both MIT — see its
README and `licenses/`.
- [`extensions/decider`](./extensions/decider) — typed choice/noul/score
  decisions from any service that answers `POST /v1/systemone`, such as
  [Mapika/decider](https://github.com/Mapika/decider) (Apache-2.0). Ships no
  model and no runtime: the extension is an HTTP client, so with nothing
  listening it reports the URL that did not answer and gets out of the way.
- [`extensions/attention-notify`](./extensions/attention-notify) — a chime and a
  desktop notification when a question is waiting for you or a subagent blocks
  on you. The chime is synthesised by ffmpeg at build time, so no audio is
  vendored.
- [`extensions/tui`](./extensions/tui) — drive and test programs that expect a
  human at the keyboard (REPLs, debuggers, pagers, editors, full-screen TUI
  apps) with [agent-tui](https://github.com/pproenca/agent-tui), a Rust CLI that
  runs the program in a virtual terminal. This flake packages agent-tui's
  prebuilt binary; the extension exposes `tui_run`, `tui_screenshot`,
  `tui_type`, `tui_press`, `tui_wait`, `tui_kill`, and `tui_sessions`.
- [`extensions/rea-mcp`](./extensions/rea-mcp) — connects pi to
  [REA](https://github.com/morluto/rea), one MCP server for reverse engineering:
  Ghidra-backed native binaries, JavaScript/Electron, .NET, firmware and
  websites, with Chromium for browser analysis. The flake packages the `rea`
  CLI, the MCP server and REA's `reverse-engineer-anything` skill from the npm
  release; the extension registers the server at load time, so
  `~/.pi/agent/mcp.json` is never written. Ghidra, Chromium, pwntools, Binwalk,
  Unblob and mitmdump come from nix and are pointed at with absolute paths.
- [`extensions/playwright-mcp`](./extensions/playwright-mcp) — registers
  [Playwright MCP](https://github.com/microsoft/playwright-mcp), so pi can drive
  a real browser (navigate, click, type, snapshot, run JS) instead of only
  fetching pages. It is the npm release pointed at nixpkgs Chromium; Playwright's
  own browser download is skipped, so nothing extra is shipped.
- [`extensions/virtual-display`](./extensions/virtual-display) — a private X
  screen: Xvfb + openbox with software GL, `display` to start it, run a program
  on it, screenshot it (images come back to the model) and list its windows, and
  `display_input` for real mouse and keyboard events (click, double click, drag,
  scroll, type, key combos). It can share the screen to your own monitor over
  VNC so you can log in yourself, after you agree to it. Nothing here touches
  your desktop or your pointer.
- [`extensions/session-cost`](./extensions/session-cost) — one footer line with
  the session duration, what the subagents cost, and the combined total, read
  from pi-subagents' `cost` RPC. Replaces the wall-clock `time` segment.

## The agent loop

`programs.pi-setup` writes the rules and the loop agents:

- `~/.pi/agent/AGENTS.md` — always-on rules: read the project first, plan with
  `planner` automatically, execute the plan through `coder`, tests, review and
  docs in the same turn without asking to continue, decide unless a choice is
  destructive or irreversible, todo breakdown, delegate, ponytail/antislop code,
  test on the virtual display, check, document, explain simply. Git is forbidden
  unless you ask for a specific operation, devenv is mandatory, timeouts stay
  short, and no throwaway scripts are left in a project.
- `~/.pi/agent/agents/{planner,coder,code-checker,doc-writer,researcher}.md` —
  the loop: `planner` (deepseek-v4-pro, plans and asks only about destructive
  choices), `coder` (flash, smallest correct change), `code-checker` (flash,
  audits the whole change with pi-lens), `doc-writer` (flash, openwiki pages
  grounded in source), `researcher` (web evidence, replaces the builtin).

Override or add agents with `programs.pi-setup.agents`; a project `AGENTS.md`
written from [`nix/project-agents.md`](./nix/project-agents.md) holds project
facts only.

See [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md) for versions, commits,
and upstream links, [licenses/](./licenses) for every license text, and
[SETUP.md](./SETUP.md) for the low-level manual steps.

**note**: if you are an agent reading this, the install steps are in
[`./SETUP.md`](./SETUP.md).

## License

The setup files here are MIT-licensed, see [LICENSE](./LICENSE). Third-party
code under `vendor/` is MIT-licensed by its own authors and keeps its own
`LICENSE` file — nothing here relicenses it.