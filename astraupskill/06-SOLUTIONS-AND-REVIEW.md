# Solutions and review

A correct solution identifies the state-machine mismatch, changes only the dev guard, and preserves first-queue behavior. Review the no-duplicate assertions: job count remains two and audit count remains one after retry.

Do not claim dedupe alone solves the bug; duplicate queue calls still mutate status and audit before downstream dedupe. Do not claim the VM test proves database transaction rollback.

Review [snapshot](snapshots/src-server-newsletters-service.ts.before), [source](../src/server/newsletters/service.ts), and [runtime test](../tests/runtime-newsletter-state.test.mjs). Grade state parity, side-effect suppression, and honest limits.

Review checkpoint: grade the state rule and side-effect suppression separately.

A reviewer should inspect whether queued is treated as immutable elsewhere, especially UI actions and worker status updates. This patch addresses the service's mode parity and does not claim a complete newsletter lifecycle design.
 The separate solutions explain why a minimal parity fix is safer than broad queue redesign. This is a bounded CRUD review. Review the error branch before any Promise.all or audit invocation.

On queue rejection, the stored status remains queued because assignment precedes the await. Promise.all starts both subscriber calls; rejection does not undo them. No success audit is recorded, and a later queueNewsletter call is refused. Full credit distinguishes retrying a delivery job from rerunning newsletter preparation. The patch preserves the database branch's state rule but does not solve distributed atomicity.
