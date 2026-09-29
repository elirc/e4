# Newsletter verification

Command: `node --experimental-vm-modules --test tests/runtime-newsletter-state.test.mjs`. Result: four tests pass. The actual service executes draft success, queued rejection with no duplicate jobs or audit, and missing rejection.

The local loader supplies explicit contracts and the evidence is captured under astraupskill/evidence. [Source](../src/server/newsletters/service.ts), [test](../tests/runtime-newsletter-state.test.mjs), and [snapshot](snapshots/src-server-newsletters-service.ts.before) are linked.

Limits: no live Prisma, transaction, Redis, worker, HTTP, or concurrent retry. The numeric executedTests value is four.

Evidence checkpoint: rerun the command from the staged root and compare the TAP count with results JSON.

The result is a focused service check with four executed tests, not a full release check. Native Vitest, Prisma, Redis, and worker integration remain follow-up work and are named as limitations rather than silently counted.
 Reviewers should compare this record with the JSON result and the local test source. The evidence is stage-local. The TAP output is retained beside the JSON result for independent review.

The accepted label is crud-b04-astra-runtime with four passing named cases. Actual service and dedupe-key source execute; dev store, queue, audit, environment and database are adapters. The failure case explicitly observes queued state after rejection and blocked preparation retry. It is a documented existing limitation, not a durable rollback or delivery test.

## Astra execution evidence

The captured focused production-source suite executed 4 tests: all passed, zero failed and zero skipped. Read the [captured output](evidence/crud-b04-astra-runtime.log) and [exact command and limits](evidence/results.json). Earlier check records remain preserved in the workspace.
