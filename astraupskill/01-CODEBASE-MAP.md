# Map the newsletter path

## Caller to worker, hop by hop

| Hop | File:line | What happens |
|---|---|---|
| Admin page | `src/app/(admin)/admin/newsletters/page.tsx` | Lists newsletters and renders a form bound to `queueNewsletterAction` |
| Server action | `src/app/(admin)/admin/newsletters/actions.ts:34-39` | `requireStaffUser()`, then Zod-parses `newsletterId` and calls `queueNewsletter(newsletterId, actor)` |
| Service | `src/server/newsletters/service.ts:121` | Branches on `isDatabaseConfigured` (from `src/lib/env.ts:38`, true when `DATABASE_URL` is set) |
| Dedupe key | `src/server/newsletters/idempotency.ts:5` | `` `${newsletterId}:${email.trim().toLowerCase()}` `` |
| Queue | `src/server/queues.ts:26-45` | If Redis is not configured, **returns without doing anything** (`:32-34`). Otherwise adds a BullMQ job with `jobId: dedupeKey` and 5 attempts |
| Worker | `src/worker/index.ts:22-63` | Looks up the `NewsletterDelivery` by dedupe key, skips unless `queued`/`failed`, calls `sendEmail`, marks `sent` |
| Email | `src/server/email/provider.ts:9-15` | Logs and returns a fake ID; no vendor SDK is wired |

The only caller of `queueNewsletter` is the server action; no worker or route calls it.

## Development branch (`service.ts:122-156`)

1. Find the newsletter in `devStore.newsletters` → `"Newsletter not found."` if absent (`:123-127`).
2. Guard: only `draft` (`:129-131`).
3. Mutate in memory: `status = "queued"`, `recipients` and `deliveries.queued` = number of subscribers (`:133-135`).
4. `Promise.all` over **every** `devStore.subscribers` entry, one `queueNewsletterDeliveryJob` each (`:137-146`).
5. Audit `newsletter.queued` (`:148-153`) and return the mutated object.

## Database branch (`service.ts:158-227`)

1. `findUnique`, not-found check, draft-only guard with a different message (`:158-168`).
2. Load subscribers with `unsubscribedAt: null` (`:170-174`) — note the development branch has no such filter.
3. One interactive `prisma.$transaction` (`:176-220`): set `queued` + `queuedAt`, then for each subscriber upsert a `NewsletterRecipient` (unique on `[newsletterId, email]`), upsert a `NewsletterDelivery` (unique on `dedupeKey`), and **enqueue the BullMQ job inside the transaction** (`:213-218`).
4. Audit after the transaction (`:222-227`). Returns `undefined`, while the development branch returns the newsletter.

## Separating three kinds of "queued"

Draw these as three boxes on your diagram:

- **Service state**: the newsletter row/object says `queued`.
- **Queue acceptance**: BullMQ accepted a job. Without `REDIS_URL` this never happens, even though the service reports success.
- **Delivery**: the worker sent an email and set the delivery row to `sent`. Nothing ever moves the *newsletter* itself to `sent`; only delivery rows change.

A local run without Redis therefore shows "queued" newsletters that will never be sent. That is expected in this demo, not a bug in your trace.

## Source excerpt

From [src/server/newsletters/service.ts](../src/server/newsletters/service.ts) (lines 122-146).

```ts
  if (!isDatabaseConfigured) {
    const newsletter = devStore.newsletters.find((entry) => entry.id === newsletterId);

    if (!newsletter) {
      throw new Error("Newsletter not found.");
    }

    if (newsletter.status !== "draft") {
      throw new Error("Only draft newsletters can be queued.");
    }

    newsletter.status = "queued";
    newsletter.recipients = devStore.subscribers.length;
    newsletter.deliveries.queued = devStore.subscribers.length;

    await Promise.all(
      devStore.subscribers.map((subscriber) =>
        queueNewsletterDeliveryJob({
          newsletterId,
          recipientId: subscriber.id,
          dedupeKey: createNewsletterDeliveryDedupeKey(newsletterId, subscriber.email),
          email: subscriber.email,
        }),
      ),
    );
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
