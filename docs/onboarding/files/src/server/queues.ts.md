# What This File Is For
This file defines queue names and the queue client used to enqueue background jobs. It is an adapter/boundary file between application code and BullMQ/Redis.

# Why This File Matters
This file is small, but important. It teaches how the repo tries to centralize infrastructure details so business code does not scatter queue configuration everywhere.

# Key Exports / Main Units
- `QUEUE_NAMES`: canonical queue identifiers.
- `newsletterQueue`: BullMQ queue instance when Redis is configured.
- `queueNewsletterDeliveryJob(...)`: enqueue helper for newsletter delivery work.

# How It Works
Observed from code:
- It derives Redis connection settings from `REDIS_URL`.
- If Redis is not configured, the queue instance is `null`.
- Delivery jobs are added with:
  - a stable `jobId`
  - retry attempts
  - exponential backoff

That `jobId` choice is important because it supports idempotency at the queue layer as well as at the database layer.

# How It Connects To Other Files
- Called by `src/server/newsletters/service.ts`.
- Shares queue naming with `src/worker/index.ts`.
- Depends on environment configuration from `src/lib/env.ts`.

# Important Design Choices
- Central queue name constants:
  avoids string drift between enqueue and consume sides.
- Return early when Redis is missing:
  good for local development, but it can mask missing async behavior if you never test with Redis.

# Things A Junior Dev Should Notice
- This file does not know business rules. It only knows infrastructure details.
- The queue helper accepts already-decided business inputs like `dedupeKey`; it does not invent them.

# Code Review Lens
Focus on:
- stable job IDs
- retry behavior
- accidental queue-name drift
- whether missing Redis should fail loudly or softly for a given feature

# Common Change Scenarios
- Add a new queue:
  inspect both producer and consumer code, not just this file.
- Change retry policy:
  inspect worker idempotency before making retries more aggressive.

# Suggested Exercises
- Explain why `jobId` matters here.
- Identify what would break if queue names were duplicated as raw strings elsewhere.

# Observed Facts vs Inference
Observed from code:
- The file creates a newsletter-delivery queue and enqueues jobs with retries and backoff.

Inference / likely intent:
- The author wants infrastructure details centralized and boring.

