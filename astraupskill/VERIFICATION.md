# Newsletter verification

## Recorded evidence

Recorded 2026-09-22. Command:

```
node --experimental-vm-modules --test tests/runtime-newsletter-state.test.mjs
```

Result: 4 tests, 4 passed, 0 failed, 0 skipped, exit code 0. The four named cases are draft success plus refused retry, the non-draft status matrix, missing ID, and queue failure. The record is [evidence/results.json](evidence/results.json) (`"executedTests": 4`), which also lists the limits below.

`results.json` names a log file, `crud-b04-astra-runtime.log`, but that log was never committed to this repository; only the JSON record is. Its `cwd` field is the machine path where the command originally ran, not a path in this repo.

## What this proves

- The real `queueNewsletter` source and the real dedupe-key helper execute; the dev store, queue, audit, environment and database modules are explicit stubs.
- In development mode, a non-draft newsletter is refused before any state change, job or audit.
- A queue failure leaves the newsletter `queued` with no audit and blocks retry. This is recorded as an existing limitation, not a rollback.

## What it does not prove

No Prisma, transaction, Redis, worker, HTTP, or concurrent-retry behavior is exercised. The database branch of `queueNewsletter` is not executed by any test. `npm test` (Vitest, 7 tests in `tests/domain-rules.test.ts`) was not part of this evidence and does not include the runtime test (`vitest.config.ts:6`).

**Status note (2026-10-06).** Re-run on a fresh clone with no `node_modules`: the command above reported 4 of 4 passing. A mutation check (the snapshot's pre-fix service swapped into a scratch copy) made tests 1, 2 and 4 fail, confirming the suite detects the original bug. The six practice checks in [06](06-SOLUTIONS-AND-REVIEW.md), extracted from the chapter text and run the same way, passed 6 of 6. `npm test` was not run (it needs an install).

Source: [service](../src/server/newsletters/service.ts), [test](../tests/runtime-newsletter-state.test.mjs), [loader](../tests/helpers/load-typescript.mjs), [snapshot](snapshots/src-server-newsletters-service.ts.before).

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
