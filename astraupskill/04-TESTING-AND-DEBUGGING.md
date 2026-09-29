# Debug state parity

Run `node --experimental-vm-modules --test tests/runtime-newsletter-state.test.mjs`. The loader executes production service bytes with the actual dedupe helper and explicit db, env, store, audit and queue contracts.

Debug status before side effects. A weak test that starts with queued cannot prove first queue. The successful fixture starts draft, records two jobs and one audit, then retries; other cases use fresh fixtures.

Use [test](../tests/runtime-newsletter-state.test.mjs) and [accepted evidence](evidence/crud-b04-astra-runtime.log). No live Prisma, worker, or Redis behavior is claimed.

Debug checkpoint: inspect job and audit counters after the second call, not only the thrown message.

The fake dev store is populated with two subscribers, which makes a successful queue observable. Empty subscriber fixtures would let a broken retry pass with zero job assertions. The test therefore checks both positive work and negative repeat behavior.
 The source snapshot provides the before state for a focused diff review. The command remains dependency-free and portable. The explicit subscriber fixture makes successful scheduling countable and protects against vacuous assertions.

The accepted four cases cover successful payloads and retry, a non-draft status matrix, missing lookup and queue failure. Each fixture is independent. For the failure case both subscriber jobs are attempted by Promise.all, audit is skipped and status stays queued. The test records this existing limitation rather than asserting a rollback that the service does not implement.
