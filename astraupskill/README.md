# Newsletter state course

This course follows `queueNewsletter` in `src/server/newsletters/service.ts` (line 121). The service has two branches: a database branch (Prisma, lines 158-227) and a development branch that mutates the in-memory `devStore` when `DATABASE_URL` is unset (lines 122-156). The database branch always permitted only `draft` newsletters to be queued. The development branch also accepted `queued`, so calling it twice enqueued every subscriber again and wrote a second audit record. The fix (line 129) makes the development guard draft-only, matching the database branch.

The lesson generalizes beyond one `if`: whenever a service has two storage modes, every rule must hold in both. The practice chapter finds three more places in this repo where the two branches still disagree.

## Running the checks

The repo has two test files and they run differently:

| File | Runner | Needs `npm install`? | Tests |
|---|---|---|---|
| `tests/runtime-newsletter-state.test.mjs` | `node --experimental-vm-modules --test tests/runtime-newsletter-state.test.mjs` | **No** | 4 |
| `tests/domain-rules.test.ts` | `npm test` (Vitest) | Yes | 7 |

`vitest.config.ts` includes only `tests/**/*.test.ts`, so `npm test` does **not** run the `.mjs` runtime test. Run it yourself with the command above; on a fresh clone with no `node_modules` it reports 4 of 4 passing.

The runtime test works without dependencies because `tests/helpers/load-typescript.mjs` reads the real `.ts` source, strips types with Node's built-in `stripTypeScriptTypes`, and evaluates it in a `vm` context. Every external import (Prisma, BullMQ, the env module) must be supplied as an explicit stub, or the loader throws `Unstubbed external dependency`. That makes each test state exactly which boundaries it fakes.

## How the chapters fit together

| Chapter | What you get |
|---|---|
| [01-CODEBASE-MAP](01-CODEBASE-MAP.md) | Caller → service → queue → worker, with file:line for each hop, in both modes |
| [02-CONCEPTS](02-CONCEPTS.md) | State guards vs dedupe keys vs atomicity, and why each needs its own test |
| [03-WORKED-CHANGE](03-WORKED-CHANGE.md) | The one-line fix, read against the snapshot |
| [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) | How the VM loader works and how to debug it |
| [05-PRACTICE](05-PRACTICE.md) | Six exercises with runnable `node --test` checks (no install) |
| [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) | Solution code plus a senior review of the wider codebase |
| [07-TRACE-LAB](07-TRACE-LAB.md) | Step-by-step traces of success, refusal and queue failure |
| [VERIFICATION](VERIFICATION.md) | Recorded evidence and what it does not prove |

The pre-fix service is kept at [snapshots/src-server-newsletters-service.ts.before](snapshots/src-server-newsletters-service.ts.before).

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
