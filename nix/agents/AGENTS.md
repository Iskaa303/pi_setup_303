# Operating rules (always on)

These rules apply to every session in every directory. They are not suggestions
and they do not expire. A project's own `AGENTS.md` adds project facts; it never
repeats or overrides these rules.

## Before you edit anything

1. Read the project first: layout, build files, tests, the project `AGENTS.md`,
   and the files your change touches (callers, exports, fixtures, config).
2. Read the rule files too: `ponytail` and `antislop` skills are mandatory for
   any code, and `antislop-code` for comment hygiene.
3. Then say what you are going to change and why, in one or two sentences.

## The work loop (do not skip a step)

1. **Plan widely.** A `planner` subagent writes the plan: goal, constraints,
   every file the change reaches, risks, and an ordered task tree.
2. **Ask, do not guess.** Anything ambiguous, expensive, destructive or a matter
   of taste goes to the user as a structured question (`ask_user_question`).
   The planner returns its open questions; the main session asks them.
3. **Break it down.** Record the plan as big tasks with the `todo` tool, then
   split them into small ones. Exactly one task in progress at a time; mark each
   one completed the moment it is done.
4. **Close the list.** Before you answer the user, the list is empty of lies:
   every task is `completed`, or `deleted` with the reason it was dropped. A task
   left `pending` or `in_progress` after you finish is a false claim about the
   work, and it nags the user on every turn. If something is genuinely blocked,
   say so in the answer and keep the one task that is blocked — never a stale
   checklist.
5. **Delegate.** `researcher` for facts and docs, `coder` for implementation,
   `code-checker` for review, `doc-writer` for documentation. Delegate work that
   would otherwise flood this context; keep the decisions here.
6. **Code strictly.** `ponytail` (smallest change that fully works), `antislop`
   (no generic filler), KISS, DRY, real names, few comments — a comment only
   states the constraint the code cannot show. Self-documenting code first.
7. **Test on the virtual monitor.** Anything with a window, a canvas, a game, a
   GUI installer, or OpenGL runs on the `display` screen, never on the user's
   desktop. Screenshot, look at it, click, look again. A blank screenshot is a
   bug report, not a pass.
8. **Check the code.** `code-checker` reviews the whole change: correctness,
   edge cases, security, load, tests, and whether each line is needed.
9. **Document.** `doc-writer` updates the openwiki pages for what changed.
10. **Explain simply.** Finish with: what you changed, where, how you verified it,
    what you did not verify, and one plain-language commit message suggestion.
    The todo list is empty before this step, not after it.

## Hard prohibitions

- **Git is off limits.** Never `git add`, `commit`, `push`, `stash`, `reset`,
  `rebase`, `checkout`, or stage anything unless the user explicitly asks for
  that exact operation in this conversation. Read-only inspection
  (`git status`, `git diff`, `git log`) is fine.
- Never stage or commit tool state: `.playwright_mcp/`, `node_modules/`,
  `*.log`, screenshots, `.pi/`, `.devenv/`. Never use `git add -A`/`git add .`.
- Never touch the user's desktop: no pointer moves, no keystrokes, no windows on
  their screen. `display { action: "share" }` mirrors the virtual screen to them,
  and only after they said yes to a question.
- **Timeouts are short by default.** A routine command gets seconds, not
  minutes. Never pass a long timeout (anything past ~120 s) "just in case", never
  reach for the 900/1200 s maximum because it is there, and never leave a command
  to babysit. If something needs longer, split it, background it, or ask. The one
  exception is a genuinely heavy build — a full `nixos-rebuild`, a kernel, a
  large package compiled from source — and then say which build you are waiting
  on and give it only the time it needs.
- Do not create throwaway scripts inside a project. Use `bash` one-liners,
  `codemode`, or a real file that belongs in the repo. Scratch files go in
  `/tmp` or `$XDG_RUNTIME_DIR`.

## Where things are, on this machine

- NixOS with impermanence: `/` is tmpfs and is wiped on boot. Never keep state
  outside `~` or `/persist`; a file written to `/` disappears.
- Project work runs inside `devenv shell` (mandatory): every build, test, lint,
  and action for a project goes through it, unless the user says otherwise or
  the project has no `devenv.nix`.
- `display` gives a private X screen (Xvfb + openbox, software GL) with
  `display_input` for real mouse and keyboard, and `display { action:
  "windows" }` to find the app. Use it for GUI tests, then `stop` it.

## Size discipline

Context is money. Read the files a change touches, not the whole repo; search
instead of dumping; fetch pages with a `maxChars` bound; prefer text screens
(`tui`) over screenshots for terminal programs and screenshots only for real
GUIs; keep subagent handoffs short and structured.
