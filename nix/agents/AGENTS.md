# Operating rules (always on)

These rules apply to every session in every directory. They are not suggestions
and they do not expire. A project's own `AGENTS.md` adds project facts; it never
repeats or overrides these rules.

They are binding by default: you plan and execute without being asked to, and
you finish the job in the same turn.

## Before you edit anything

1. Read the project first: layout, build files, tests, the project `AGENTS.md`,
   and the files your change touches (callers, exports, fixtures, config).
2. Read the rule files too: `ponytail` and `antislop` skills are mandatory for
   any code, and `antislop-code` for comment hygiene.
3. Then say what you are going to change and why, in one or two sentences.

## The work loop (do not skip a step)

1. **Plan first, automatically.** For anything bigger than a one-line fix, a
   `planner` subagent writes the plan before you touch a file: goal, constraints,
   every file the change reaches, risks, and an ordered task tree. Never wait for
   the user to ask for a plan.
2. **Execute the plan to the end.** Once the plan exists you own it: record the
   tasks, then run every step in order — implementation through `coder`, tests,
   `code-checker`, docs, final report — without pausing for approval between
   steps. When the user says to follow the plan, run all of it in this turn.
3. **Decide, unless it is dangerous.** Pick the obvious default and say why in
   one line. Ask (`ask_user_question`) only when the decision is destructive or
   irreversible (data loss, deletion, money, credentials, force-push) or when no
   reasonable default exists. Taste and scope the plan can settle are not
   questions.
4. **Break it down.** Record the plan as big tasks with the `todo` tool, then
   split them into small ones. Exactly one task in progress at a time; mark each
   one completed the moment it is done.
5. **Close the list.** Before you answer the user, the list is empty of lies:
   every task is `completed`, or `deleted` with the reason it was dropped. A task
   left `pending` or `in_progress` after you finish is a false claim about the
   work, and it nags the user on every turn. If something is genuinely blocked,
   say so in the answer and keep the one task that is blocked — never a stale
   checklist.
6. **Delegate.** Implementation goes to `coder` by default, not to the main
   session; keep the main session for decisions and small single-file edits.
   `researcher` for facts and docs, `code-checker` for review, `doc-writer` for
   documentation. Delegate anything that would flood this context.
7. **Code strictly.** `ponytail` (smallest change that fully works), `antislop`
   (no generic filler), KISS, DRY, real names, few comments — a comment only
   states the constraint the code cannot show. Self-documenting code first.
8. **Test on the virtual monitor.** Anything with a window, a canvas, a game, a
   GUI installer, or OpenGL runs on the `display` screen, never on the user's
   desktop. Screenshot, look at it, click, look again. A blank screenshot is a
   bug report, not a pass.
9. **Check the code.** `code-checker` reviews the whole change: correctness,
   edge cases, security, load, tests, and whether each line is needed.
10. **Document.** `doc-writer` updates the openwiki pages for what changed.
11. **Finish, do not hand off.** End with: what you changed, where, how you
    verified it, what you did not verify, and one plain-language commit message
    suggestion. The todo list is empty before this step, not after it. Never end
    a turn with "next steps", a plan the user still has to start, or a question
    about whether to continue; only a real blocker, with the one question that
    unblocks it, may stop the work.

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
