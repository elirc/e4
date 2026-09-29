# Practice transitions

Predict draft, queued, and missing newsletter outcomes. For draft, state final status, recipients, job count, and audit count. For queued, state every count after retry. For missing, state whether any lookup-side effect occurs.

Use a fresh fixture for each prediction, then compare with the separate solutions chapter.

Add an exercise comparing database behavior and dev behavior. The desired answer is parity of the guard, while transaction and queue implementation remain separate concerns. Links: [service](../src/server/newsletters/service.ts) and [test](../tests/runtime-newsletter-state.test.mjs).

Before reading the solutions, inject a queue rejection and predict three observations: the newsletter status, the number of attempted jobs and whether audit runs. Then call the function again. Explain why the new guard cannot also serve as a recovery mechanism. Use two points each for guard parity, first-call payloads, normalized keys, failure order and evidence limits. Propose an outbox or explicit recovery workflow as a design exercise, listing what must be committed atomically and what a worker may retry. Do not implement a silent reset to draft without considering already-accepted jobs.
