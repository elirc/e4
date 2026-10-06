# Solutions and review

Part one gives a reference solution for each exercise in [05-PRACTICE](05-PRACTICE.md). Paste them below the setup block from 05. The setup plus these six tests were run from the repo root with no `node_modules` and all six passed. Part two reviews the wider codebase the way a senior reviewer would after approving the newsletter fix.

## Part one: solutions

### Exercise 1

```js
test('ex1: the post state machine allows skipping review but not resurrecting archived posts', async () => {
  const { canTransitionPostState } = await load('src/lib/content-state.ts');
  assert.equal(canTransitionPostState('draft', 'published'), true);
  assert.equal(canTransitionPostState('archived', 'published'), false);
  assert.equal(canTransitionPostState('published', 'scheduled'), false);
  assert.equal(canTransitionPostState('scheduled', 'in_review'), false);
});
```

`draft → published` is in the table, so `in_review` is optional. Whether that is right depends on whether the publication requires editorial review; the code cannot answer it. The special case at `content-state.ts:21-23` is redundant today, because `scheduled → published` is already in the table at line 11.

### Exercise 2

```js
test('ex2: a wrong-length signature throws instead of returning false', async () => {
  const { createWebhookSignature, verifyWebhookSignature } = await load('src/server/webhooks/request-signature.ts');
  const payload = '{"id":"evt_1"}';
  const good = createWebhookSignature(payload, 'secret');
  assert.equal(verifyWebhookSignature(payload, good, 'secret'), true);
  assert.equal(verifyWebhookSignature(payload, 'f'.repeat(good.length), 'secret'), false);
  assert.throws(() => verifyWebhookSignature(payload, 'short', 'secret'), (e) => e.name === 'RangeError');
});
```

`timingSafeEqual` throws when the buffers differ in length. A caller that wraps verification in `try/catch` and maps errors to 400 is fine; one that treats "threw" as "unexpected" logs a 500 for every malformed header. The usual fix is `if (expected.length !== signature.length) return false;` before the comparison (the length of an HMAC hex digest is not a secret).

### Exercise 3

```js
test('ex3: subscribers differing only by case share one delivery dedupe key', async () => {
  const jobs = [];
  const store = newsletterStore([
    { id: 's1', email: 'Reader@Example.com' },
    { id: 's2', email: 'reader@example.com' },
  ]);
  const { queueNewsletter } = await loadNewsletters(store, jobs);
  await queueNewsletter('news-1', { userId: 'staff-1' });
  assert.equal(store.newsletters[0].recipients, 2);
  assert.equal(jobs.length, 2);
  assert.equal(new Set(jobs.map((j) => j.dedupeKey)).size, 1);
});
```

With the real infrastructure, `NewsletterRecipient` is unique on `[newsletterId, email]` with the *raw* email, so two recipient rows are created, but `NewsletterDelivery.dedupeKey` is unique on the *normalized* key, so the second delivery upsert hits the existing row (`update: {}`) and the second recipient has no delivery of its own. BullMQ refuses the second job ID. One email is attempted, while `recipients` says two. The root cause is upstream: subscriber emails are stored without normalization (`src/app/api/newsletter/subscribe/route.ts:23-48` compares and stores them as typed).

### Exercise 4

```js
test('ex4: dev-mode queueing ignores unsubscribedAt (the database branch filters it)', async () => {
  const jobs = [];
  const store = newsletterStore([
    { id: 's1', email: 'keep@example.com', unsubscribedAt: null },
    { id: 's2', email: 'left@example.com', unsubscribedAt: '2026-09-01T00:00:00.000Z' },
  ]);
  const { queueNewsletter } = await loadNewsletters(store, jobs);
  await queueNewsletter('news-1', { userId: 'staff-1' });
  assert.deepEqual(jobs.map((j) => j.email), ['keep@example.com', 'left@example.com']);
});
```

The fix is `const recipients = devStore.subscribers.filter((s) => !s.unsubscribedAt);`, used for the counts on `service.ts:134-135` and the `map` on `:138`. The inverted regression assertion is `['keep@example.com']`. This is the same class of bug as the worked change: a rule present in one branch and missing in the other.

### Exercise 5

```js
test('ex5: dev-mode getPostBySlug returns drafts (the database branch requires published)', async () => {
  const { getPostBySlug } = await loadContent(contentStore());
  const post = await getPostBySlug('post', 'unreleased');
  assert.equal(post?.status, 'draft');
});
```

`canAccessPost` checks visibility only, so in development mode `GET /api/posts/unreleased` returns the draft's full content to anonymous readers. The database branch is correct; the dev branch needs `&& entry.status === "published"` on line 211.

### Exercise 6

```js
test('ex6: the publish check reads the requested status, not the resolved one', async () => {
  const store = contentStore();
  const { savePost } = await loadContent(store);
  const contributor = { userId: 'u2', email: 'c@example.com', name: 'C', roles: ['contributor'], isPaid: false };
  const base = { type: 'post', title: 'Launch', contentMarkdown: 'Body', visibility: 'public' };
  await assert.rejects(savePost({ ...base, status: 'published' }, contributor), /permission to publish/);
  const id = await savePost({ ...base, status: 'scheduled', scheduledFor: new Date(Date.now() - 60_000) }, contributor);
  assert.equal(store.posts.find((p) => p.id === id).status, 'published');
});
```

Line 310 tests `input.status`; it should test the resolved status. Compute `const nextStatus = resolveScheduledStatus(input.status, input.scheduledFor)` once, before the permission check, and test `nextStatus === "published"` — or, more strictly, require `canPublish` for `scheduled` too, since a scheduled post publishes itself later. Both branches share the problem: the database branch resolves status inside the transaction (`:392`) after the same `input.status` check.

### Exercise 7

A reasonable design. Inside the transaction: mark the newsletter `sending` (or keep `queued`), upsert recipients and deliveries with `status: queued`, and nothing else — no Redis calls. After commit, a dispatcher (a BullMQ repeatable job or the worker itself) selects deliveries with `status = queued AND enqueuedAt IS NULL` in batches, adds a job per row with `jobId = dedupeKey`, and sets `enqueuedAt`. Because the job ID is the dedupe key, re-running the dispatcher after a crash is harmless. The worker claims a delivery with a conditional update (`WHERE status IN ('queued','failed')`) before sending, marks `failed` with `lastError` on exception, and when no deliveries remain in `queued`/`failed`, sets the newsletter to `sent`. For large lists, use `createMany` instead of per-row upserts so the transaction does not run into Prisma's default 5-second interactive-transaction timeout.

## Part two: senior review

Each finding was checked against the cited lines. Findings 1, 3 and parts of 6 are also demonstrated by the passing exercise tests.

### 1. Publishing permission can be sidestepped through scheduling (high)

See exercise 6. `src/server/content/service.ts:310` checks `input.status === "published"`; the stored status comes from `resolveScheduledStatus` (`:320`, `:392`), which turns a past-dated `scheduled` into `published`. Any staff role that is not allowed to publish (author, contributor) can still publish. Fix and test as in exercise 6.

### 2. No ownership check on edits (high)

`savePost` updates whichever post `input.id` names (`:321`, `:388-399`), and the ID comes straight from the form (`src/app/(admin)/admin/posts/actions.ts:28`). `canEditOwnContent` and `canEditAnyContent` exist in `src/lib/rbac.ts:19-25` but nothing calls them (`grep -rn canEditOwnContent src` finds only the definition). Any staff session can overwrite any post, including published ones. Fix: load the post, then require `canEditAnyContent(actor)` or authorship via `PostAuthor`.

### 3. Development mode diverges from database mode in three more places (medium)

- `getPostBySlug` returns drafts (`content/service.ts:210-213` vs `:220`) — exercise 5.
- `queueNewsletter` ignores `unsubscribedAt` (`newsletters/service.ts:134-138` vs `:170-174`) — exercise 4.
- `publishedAt` is reset to "now" on every save of a published post in dev (`content/service.ts:337`) but preserved in the database branch (`:416`).

Every one of these means local testing shows behavior production will not have. A shared pure function per rule (e.g. `isPubliclyReadable(post)`, `deliverableSubscribers(list)`) called from both branches prevents the drift structurally.

### 4. Sessions cannot be revoked and go stale (medium)

`issueSessionToken` signs roles and `isPaid` into a 14-day JWT (`src/server/auth/service.ts:110-121`) and writes a `Session` row with the token hash (`:123-131`). `getSessionUser` (`:136-158`) only verifies the JWT signature; it never reads the `Session` table. Consequences: logout (`src/app/api/auth/logout/route.ts`) only clears the cookie, so a copied token stays valid; removing a role or downgrading a subscription takes effect only when the token expires. The `Session` table is written and never read. Fix: look up `hashToken(token)` in `Session` (with `expiresAt` and a `revokedAt`), and rebuild roles/paid status from the database per request or on a short refresh interval.

### 5. Magic-link sign-in discards the account's real roles and plan (medium)

`src/app/api/auth/magic-link/consume/route.ts:21-27` issues a session with `roles: ["member"]` and `isPaid: false` for every user, regardless of what `buildSessionUserFromDb` would return. A paid member who signs in by magic link loses paid access; a staff user loses admin access. It also redirects to `/admin` (`:29`), which `requireStaffUser` immediately bounces members away from. Fix: rebuild the session user from the database by `payload.sub`.

### 6. Paid-access logic exists twice and the tested copy is unused (medium)

`memberHasPaidAccess` (`src/server/subscriptions/service.ts:1-6`) checks `planCode !== "free"` and is covered by `tests/domain-rules.test.ts:56-71`. Production computes `isPaid` differently, from `plan.interval !== "free"`, in `src/server/auth/service.ts:48-50`, `:104-106` and `src/server/members/service.ts:44-46`. No production code calls `memberHasPaidAccess`. The same is true of `verifyWebhookSignature` (exercise 2): it is tested but the Stripe route uses the Stripe SDK instead. Tests on unused helpers give false confidence; either route production through them or delete them.

### 7. Stripe webhook handling is not idempotent and misreports failures (medium)

- Every exception, including a database outage inside `processStripeEvent`, returns `400` with the raw error message (`src/app/api/webhooks/stripe/route.ts:17-21`). A 400 tells the sender the request was bad; internal failures should be 5xx so the event is retried, and messages should not be echoed.
- `prisma/schema.prisma:437-452` defines `WebhookEvent` with `@@unique([provider, externalId])`, the classic idempotency table, but nothing writes to it. Replayed or out-of-order events are applied blindly.
- Only `customer.subscription.updated` and `.deleted` are handled (`src/server/webhooks/stripe.ts:24`); nothing creates a `Subscription` row, so `updateMany` matches zero rows unless the seed created one.

### 8. Insecure defaults fall through silently (medium)

`SESSION_SECRET` defaults to `"dev-session-secret-change-me"` (`src/lib/env.ts:13`), and if environment parsing fails the module silently substitutes a fallback object with the same secret (`:29-36`). Nothing refuses to start in production with the default, so a misconfigured deploy signs sessions with a publicly known key. Fix: in production, require `SESSION_SECRET` and throw on parse failure.

### 9. Newsletter pipeline gaps (medium)

- Jobs are enqueued inside the database transaction (`newsletters/service.ts:213-218`); see 02 and exercise 7.
- Any staff role, including contributor, can queue a send to every subscriber (`src/app/(admin)/admin/newsletters/actions.ts:35`).
- `segmentType` is stored but never used to select recipients; both branches send to everyone.
- The worker never marks a delivery `failed` and never moves the newsletter to `sent` (`src/worker/index.ts:41-60`); it reads, sends, then updates without claiming the row first.

### 10. Slug uniqueness is checked outside the transaction (low)

`savePost` reads existing slugs (`content/service.ts:374-385`) before opening the transaction at `:387`. Two concurrent saves of "Launch" both compute `launch` and the second fails on `Post.slug @unique` (`prisma/schema.prisma:259`) with an unhandled Prisma error. Also, slugs are unique across both `post` and `page` types even though lookups are per type. Catch the unique-violation and retry with the next suffix.

### Test gaps worth closing

- Nothing tests `savePost` permissions (findings 1 and 2) or any dev/database parity (finding 3); the exercises above are the first.
- The four runtime tests are not part of `npm test` (`vitest.config.ts:6` only includes `*.test.ts`), so CI running `npm test` never executes the newsletter regression test.
- No test touches the database branch, the worker, or the webhook route.

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
