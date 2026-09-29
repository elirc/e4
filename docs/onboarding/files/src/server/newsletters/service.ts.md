# What This File Is For
This is the newsletter domain service. It handles newsletter listing, campaign creation, queueing, recipient creation, and delivery dedupe setup.

# Why This File Matters
This file is important because it shows how the codebase models asynchronous fanout work safely. It teaches the difference between creating a campaign record and actually delivering messages to individual recipients.

# Key Exports / Main Units
- `SaveNewsletterInput`: input contract for creating campaigns.
- `NewsletterSummary`: simplified list shape for admin UI.
- `listNewsletters()`: returns newsletter summaries.
- `createNewsletter(...)`: creates a draft campaign.
- `queueNewsletter(...)`: freezes the campaign into queued work and creates recipient/delivery records.

# How It Works
Important flow:
1. draft campaign is created
2. queueing checks that the newsletter exists and is in a valid state
3. subscribers are selected
4. recipient rows are upserted
5. delivery rows are upserted with dedupe keys
6. queue jobs are created
7. audit log is recorded

Observed from code:
- Queueing behaves differently in demo mode and database mode, but both honor the same high-level idea.
- Database mode only allows queueing from `draft`.
- Recipient and delivery rows are distinct.
- Dedupe keys are derived by a helper instead of being hand-built at each call site.

# How It Connects To Other Files
- Called by admin newsletter actions.
- Uses `src/server/queues.ts` to enqueue jobs.
- Uses `src/server/newsletters/idempotency.ts` for dedupe-key construction.
- Uses `src/server/audit/service.ts` for traceability.
- Feeds the worker in `src/worker/index.ts`.

# Important Design Choices
- Separate create vs queue operations:
  good because campaigns are mutable before queueing and effectively immutable after.
- Per-recipient upsert:
  good for idempotency and retriable fanout.
- Queueing inside a transaction for DB work:
  reasonable, but worth thinking about when queue side effects happen relative to DB commits.

# Things A Junior Dev Should Notice
- "Queue campaign" is not just a status update; it expands one campaign into many recipient/delivery records.
- The subtle part is not sending email. It is keeping state consistent when work retries or partially fails.
- Demo mode is simpler and may not reveal all production edge cases.

# Code Review Lens
Reviewers should check:
- status gating before queueing
- dedupe-key consistency
- subscriber selection correctness
- whether recipient and delivery creation remain idempotent

Subtle bugs:
- accidentally allowing re-queue from a non-draft state
- using different email normalization in different places
- forgetting that unsubscribed users should be excluded

# Common Change Scenarios
- Add segment filters:
  inspect subscriber selection, recipient snapshots, admin form fields, and tests.
- Add more delivery states:
  inspect worker logic, UI status rendering, and schema enums.
- Change queueing behavior:
  inspect both queue creation and database upsert logic together.

# Suggested Exercises
- Explain why the schema needs both `NewsletterRecipient` and `NewsletterDelivery`.
- Trace one recipient from queueing to worker processing.
- Identify one place where a duplicate-send bug could appear if the dedupe key were removed.

# Observed Facts vs Inference
Observed from code:
- The service creates draft newsletters, queues draft newsletters, creates recipient rows, creates delivery rows, and enqueues jobs.

Inference / likely intent:
- The author is aiming for "safe enough" async behavior without introducing a much larger job orchestration system.

