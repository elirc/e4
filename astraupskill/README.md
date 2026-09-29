# Newsletter state course

This course follows queueNewsletter in src/server/newsletters/service.ts. The database branch permits only draft status, but the development branch also accepted queued and could enqueue the same newsletter again. The fix aligns both branches.

The runtime fixture uses the actual TypeScript service, a devStore, queue and audit doubles, and four cases covering success/retry, non-draft states, missing ID and queue failure.

Use [service](../src/server/newsletters/service.ts), [test](../tests/runtime-newsletter-state.test.mjs), [loader](../tests/helpers/load-typescript.mjs), and [snapshot](snapshots/src-server-newsletters-service.ts.before). Limits: no live Prisma or Redis.

Orientation checkpoint: compare dev and database branches before accepting the parity claim.

A junior learner should compare the two branches side by side, then predict how a retry changes job and audit counts. The important tradeoff is compatibility: draft remains queueable, queued becomes a terminal handoff, and no infrastructure dependency is introduced by the fix.
 The handoff records exact files, command, numeric count, and mocked limits so a reviewer can reproduce the lesson. Root review can follow this boundary without installing the full application.

The expanded four-case lab includes a failed queue handoff. Treat it as a lesson in partial effects: local state changes can precede an external operation, and state parity alone does not make those operations atomic. This is a useful progression from basic CRUD guards to service-boundary and recovery design.
