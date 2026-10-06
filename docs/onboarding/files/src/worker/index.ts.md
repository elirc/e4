# What This File Is For
This is the background worker entry point. It is a process-level entry file that consumes queued newsletter delivery jobs and performs side effects.

# Why This File Matters
This file is one of the clearest examples of asynchronous architecture in the repo. It teaches how the app separates "request accepted" from "side effect completed."

# Key Exports / Main Units
- `start()`: boots the worker.
- BullMQ `Worker(...)` callback:
  the real delivery-processing function.

# How It Works
Observed from code:
- The worker does nothing if Redis is not configured.
- It listens on the newsletter-delivery queue.
- For each job it:
  - loads the delivery row by dedupe key
  - includes the recipient and newsletter snapshot
  - skips rows not in `queued` or `failed`
  - calls the email provider
  - updates the delivery row to `sent`

The main invariant is that the worker should not blindly process any row it sees; it first checks current delivery state.

Gaps visible in the code: the check-then-send-then-update sequence (lines 30-60) does not claim the row first, so two concurrent jobs for the same row could both send (the BullMQ `jobId` makes that unlikely but not impossible after a retry); nothing ever sets a delivery to `failed`, increments `attempts` on failure, or moves the newsletter itself to `sent`. `sendEmail` is a stub that only logs (`src/server/email/provider.ts`).

# How It Connects To Other Files
- Consumes jobs produced by `src/server/queues.ts`.
- Relies on data created by `src/server/newsletters/service.ts`.
- Calls `src/server/email/provider.ts`.
- Writes back to Prisma models from `prisma/schema.prisma`.

# Important Design Choices
- Lookup by dedupe key instead of trusting raw job payload:
  safer because the database remains the current source of truth.
- Skip if status is not `queued` or `failed`:
  important for retry safety and duplicate job tolerance.

# Things A Junior Dev Should Notice
- Async workers should re-check state before side effects.
- The worker uses stored newsletter snapshots rather than rebuilding content dynamically at send time.
- There is limited failure handling here; it updates success, but error paths are still thin.

# Code Review Lens
Focus on:
- idempotency
- state checks before sending
- what happens on provider failure
- whether updates can race or overwrite newer states

Subtle bugs:
- sending twice if status checks are weakened
- marking `sent` even though the provider call partially failed

# Common Change Scenarios
- Add bounce or delivery provider callbacks:
  inspect delivery status model and webhook/event ingestion design.
- Add better failure tracking:
  inspect retry behavior, `lastError`, and how the UI should reflect failures.

# Suggested Exercises
- Explain why the worker fetches by dedupe key instead of sending directly from job payload only.
- Propose one improvement to the error path without changing the core architecture.
