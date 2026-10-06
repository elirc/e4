# State guards, dedupe keys and atomicity

Three mechanisms in `queueNewsletter` look like they all "prevent duplicate sends". They solve different problems and fail in different ways.

## 1. The state guard decides whether preparation may run

Draft is mutable input; `queued` is a committed send plan. The guard (`src/server/newsletters/service.ts:129` in development mode, `:166` in database mode) is the only thing that stops a second click from re-running the whole preparation: recipient counting, job creation and auditing. It must run **before** any side effect. In both branches it does: the dev branch mutates at `:133`, after the guard at `:129-131`.

Because the guard lives in the service, not the server action, every caller gets it. Keep it there. A UI that hides the "Queue" button for non-drafts is a convenience, not a rule.

Note the two branches still throw different messages for the same rule (`"Only draft newsletters can be queued."` vs `"Queued newsletters are immutable and cannot be re-queued from a mutable state."`). Neither is mapped to an HTTP status; the server action just lets the error propagate. Retrying an already-queued newsletter is a state conflict (409 in a JSON API), while a missing ID is a lookup failure (404). Keeping those distinct matters once an API wraps this service.

## 2. The dedupe key stops duplicate *deliveries*, not duplicate *work*

`createNewsletterDeliveryDedupeKey` (`src/server/newsletters/idempotency.ts:5`) trims and lowercases the email. It is used three ways:

- as the `NewsletterDelivery.dedupeKey` (unique in `prisma/schema.prisma`, model at line 385), so the database upsert at `service.ts:202-211` cannot create two delivery rows;
- as the BullMQ `jobId` (`src/server/queues.ts:37`), so Redis refuses a second job with the same ID while the first is retained;
- by the worker to find the delivery row (`src/worker/index.ts:30-31`).

Before the fix, a second dev-mode call still mutated status, recomputed counts, called the queue adapter for every subscriber and wrote a second audit entry. Downstream dedupe would have hidden the duplicate emails but not the duplicate work or the misleading audit trail. That is why "dedupe exists" is not an answer to "is this idempotent?".

One subtlety: the key normalizes the email but the job payload keeps the original string (`service.ts:142-143`). Two subscriber rows that differ only by case collapse to one key — exercise 3 in [05](05-PRACTICE.md) makes this concrete.

## 3. Atomicity decides what is left behind when something fails

In the development branch, status and counts are assigned *before* the `await Promise.all(...)`. If the queue adapter rejects, the newsletter stays `queued`, some jobs may already be accepted, and no audit is written. The guard then refuses every retry. The fixed code did not change this; `tests/runtime-newsletter-state.test.mjs:31-35` documents it as a known limitation.

The database branch is not truly atomic either. It enqueues BullMQ jobs *inside* the Prisma interactive transaction (`service.ts:213-218`). If a later subscriber's upsert fails and the transaction rolls back, jobs already added to Redis remain. Their worker will find no delivery row and silently return (`src/worker/index.ts:41-43`), so no email goes out — but the system now has orphan jobs and no record of the attempt. The standard fix is an outbox: write delivery rows in the transaction, and let a separate process enqueue them after commit.

## Which test proves which property

| Property | Proven by |
|---|---|
| Guard runs before side effects | `runtime-newsletter-state.test.mjs:25-27` (state, jobs and audits unchanged for queued/sent/failed) |
| Retry is refused after success | `:18-24`, final line |
| Dedupe key normalization | `:21` (payload with `' A@example.test '` → key `news-1:a@example.test`), and `domain-rules.test.ts:48-54` |
| Failure leaves partial state | `:31-35` |
| Database transaction behavior | nothing — no test runs Prisma |

## Source excerpt

From [src/server/newsletters/service.ts](../src/server/newsletters/service.ts) (lines 176-220, abridged).

```ts
  await prisma.$transaction(async (tx) => {
    await tx.newsletter.update({ where: { id: newsletterId }, data: { status: "queued", queuedAt: new Date() } });

    for (const subscriber of subscribers) {
      const recipient = await tx.newsletterRecipient.upsert({ /* newsletterId_email */ });
      await tx.newsletterDelivery.upsert({ /* dedupeKey */ });
      await queueNewsletterDeliveryJob({ newsletterId, recipientId: recipient.id, /* dedupeKey, email */ });
    }
  });
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
