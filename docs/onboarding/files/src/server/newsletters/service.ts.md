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
- `queueNewsletter` (line 121) branches on `isDatabaseConfigured`. Both branches now allow queueing only from `draft` (dev guard at line 129, database guard at line 166). The dev guard used to accept `queued` too; `astraupskill/03-WORKED-CHANGE.md` walks through that fix.
- The branches still differ: the database branch selects only subscribers with `unsubscribedAt: null` (lines 170-174); the dev branch queues every `devStore.subscribers` entry, including unsubscribed ones (lines 134-138). Neither branch uses `segmentType`.
- In dev mode, status and counts are assigned before `await Promise.all(...)` (lines 133-146). If the queue adapter rejects, the newsletter stays `queued` with no audit record and cannot be retried.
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
  the BullMQ jobs are added inside `prisma.$transaction` (lines 213-218). If the transaction rolls back after some jobs were added, those jobs stay in Redis; the worker then finds no delivery row and silently returns. An outbox (enqueue after commit) avoids this.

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
- forgetting that unsubscribed users should be excluded (the dev branch currently does forget)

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
