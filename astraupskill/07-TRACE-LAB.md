# Trace newsletter retry

Trace first call: draft lookup, guard pass, status queued, recipient count two, two queue jobs, one audit. Trace second call: queued lookup, guard throw, zero jobs and zero audit. Trace missing: null lookup, not-found throw, zero effects.

Mutation lab restores queued acceptance and reruns; the retry test fails on error expectation and counts. This makes a concrete regression trace.

Use [service](../src/server/newsletters/service.ts), [queue helper](../src/server/queues.ts), [audit](../src/server/audit/service.ts), and [test](../tests/runtime-newsletter-state.test.mjs). Limits remain mocked.

Trace checkpoint: mark the exact line where the retry stops before queue and audit.

The trace also records the audit actor and resource ID on the first call. On retry, the thrown error is the only observable result. If an audit appears twice, the guard is after a side effect or the fixture is not reset.
 Use the captured TAP output to validate each stop point rather than relying on a diagram alone. Each transition is observable.

Add a failure row:

| Scenario | Status after call | Job attempts | Audit calls |
|---|---|---|---|
| First draft call | queued | Two | One |
| Non-draft refusal | Unchanged | Zero new | Zero new |
| Queue rejects | queued | Two | Zero |

The last row is deliberately not a success. Trace the await after the in-memory assignments and explain why adding a catch alone cannot prove that previously accepted jobs were cancelled.
