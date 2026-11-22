# <project name>

Project facts only. The always-on rules (work loop, git ban, devenv, virtual
display, size discipline) live in `~/.pi/agent/AGENTS.md` and are not repeated
here.

## What this is

One paragraph: what the project does, who runs it, what "working" means.

## Layout

| Path | What lives there |
|---|---|
| `src/` | |
| `test/` | |

## Commands

All commands run through devenv.

```sh
devenv shell                 # enter the project environment
devenv test                  # the test command
devenv up                    # the dev server, if there is one
```

## Conventions

Naming, error handling, logging, and the one pattern a newcomer would get wrong.

## Gotchas

Traps that cost time: generated files, ordering constraints, flaky tests, secrets
that must stay out of logs.
