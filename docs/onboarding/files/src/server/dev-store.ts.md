# What This File Is For
This file is an in-memory fallback store used when the database is not configured. It is a development convenience adapter rather than a production data layer.

# Why This File Matters
It matters because many services branch into it. A junior developer who ignores this file may misunderstand why local behavior differs from database-backed behavior.

# Key Exports / Main Units
- `devStore.posts`: in-memory content records with revisions.
- `devStore.member`: demo authenticated user.
- `devStore.subscribers`: in-memory newsletter audience.
- `devStore.newsletters`: in-memory campaign data.
- `devStore.auditLogs`: in-memory audit trail.

# How It Works
Observed from code:
- It starts from `src/server/demo-data.ts`.
- It enriches some records, such as adding revision arrays to posts.
- Services mutate this object directly during demo-mode writes.

This means the file behaves like a process-local fake database.

Seed details that surprise people: the demo newsletter starts in status `queued` (`src/server/demo-data.ts:157`), so the "Queue" action on the seeded campaign is refused; create a new newsletter to exercise queueing. Subscribers carry `unsubscribedAt`, but the dev branch of `queueNewsletter` ignores it.

# How It Connects To Other Files
- Read and written by auth, content, newsletters, audit, and subscription-related flows.
- Paired with `isDatabaseConfigured` checks from `src/lib/env.ts`.

# Important Design Choices
- One shared in-memory object:
  very simple, easy to reason about locally, but not durable or isolated.
- Seed-like starting state:
  good for onboarding and demos.

# Things A Junior Dev Should Notice
- This data disappears between process restarts.
- It can hide missing database behaviors, constraints, and race conditions.
- It is useful, but it is not equivalent to a real repository implementation.

# Code Review Lens
Focus on:
- whether demo mode preserves the same core invariants as database mode
- whether new features accidentally work only in one mode

Subtle bugs:
- a service update fixes the Prisma path but forgets the demo path
- in-memory data shape drifts from persisted data shape

# Common Change Scenarios
- Add a new field to a domain model:
  inspect demo data, dev store, and Prisma-backed mapping together.
- Add a new write path:
  decide whether demo mode should support it or fail clearly.

# Suggested Exercises
- Find one service that branches on `isDatabaseConfigured` and compare both paths.
- List two important things the dev store cannot realistically simulate.
