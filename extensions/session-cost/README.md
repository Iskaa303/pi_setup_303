# session-cost

One footer line: how long this session has been running, what the subagents
cost, and the combined total.

```
⏱ 42m │ agents $0.320 │ $0.420
```

pi's own footer counts the parent session only. Child spend belongs to
pi-subagents, which exposes it as data over its in-process RPC (`cost`), so
this asks for that report on turn boundaries instead of scraping output. It
replaces the wall-clock `time` segment of pi-statusline, which says nothing
about the session.

The line is a footer status, so it renders under pi-statusline's own segments.
`--no-tools` sessions and subagent-free work still get the duration.

| Detail | Behaviour |
|---|---|
| Refresh | `session_start`, `turn_end`, `agent_end`, `agent_settled`, plus a 30 s timer so the duration stays honest during a long turn |
| No pi-subagents | shows `cost n/a` instead of pretending the agent spend is zero |
| Unreadable async children | the total is prefixed `≥`, matching pi-subagents' own lower-bound rule |
| Command | `/session-cost` prints parent, subagents, total and session time |

## Tests

`node --experimental-strip-types --test test/*.test.ts` covers duration and cost
formatting and the RPC reply shape.
