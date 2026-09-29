# Worked state fix

Before, dev code used `status !== draft && status !== queued`, then set queued, updated counts, scheduled every subscriber, and audited. Database code already rejected queued.

After, dev code uses the same draft-only guard. First queue still sets status and creates two jobs for two subscribers. A second call throws before mutation and leaves job and audit counts unchanged.

Compare [snapshot](snapshots/src-server-newsletters-service.ts.before) with [current service](../src/server/newsletters/service.ts). The actual test asserts the old divergence is gone.

Diff checkpoint: verify the changed guard is limited to the development branch and does not alter the database transaction.

The first call still computes the same dedupe keys and recipient count. The second call never reaches Promise.all, so no queue helper runs and no audit record is emitted. This preserves existing error text and makes the source change easy to review.
 That ordering is the meaningful correctness property: the guard precedes all queue and audit side effects.

The review expands verification without widening the source patch. Separate fixtures now isolate non-draft and missing cases; the successful case also retries in the same fixture. This combines a realistic sequence with independently runnable rejection checks. The test loads the real normalization helper instead of a lookalike key generator.
