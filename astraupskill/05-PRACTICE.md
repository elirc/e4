# Practice: find where the two modes disagree

The worked change fixed one rule that held in the database branch but not the development branch. These exercises look for more of the same, using the same dependency-free loader. Each ends with a **Check** you can run on a fresh clone with no `npm install`.

Create `tests/practice.test.mjs` (Vitest ignores `.mjs` files, so this will not disturb `npm test`) and run it from the repo root:

```
node --experimental-vm-modules --test tests/practice.test.mjs
```

Start the file with this setup. It loads real source through `tests/helpers/load-typescript.mjs` and supplies the stubs each module needs. `@/lib/env` is always stubbed with `isDatabaseConfigured: false`, so every service runs its development branch. `slugify` is an npm package, so the content service gets a small stand-in.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Run from the repo root: node --experimental-vm-modules --test tests/practice.test.mjs
const root = process.cwd();
const { loadTypeScript } = await import(pathToFileURL(path.join(root, 'tests/helpers/load-typescript.mjs')).href);
const load = (file, stubs = {}) => loadTypeScript(file, { root, stubs });

// --- shared fixtures -------------------------------------------------------
function newsletterStore(subscribers) {
  return {
    newsletters: [{ id: 'news-1', status: 'draft', recipients: 0, deliveries: { queued: 0 } }],
    subscribers,
  };
}
async function loadNewsletters(devStore, jobs) {
  return load('src/server/newsletters/service.ts', {
    '@/lib/db': { prisma: {} },
    '@/lib/env': { isDatabaseConfigured: false },
    '@/server/auth/service': {},
    '@/server/audit/service': { recordAuditLog: async () => {} },
    '@/server/dev-store': { devStore },
    '@/server/queues': { queueNewsletterDeliveryJob: async (job) => { jobs.push(job); } },
  });
}
function contentStore() {
  const author = { id: 'a1', displayName: 'Ada', slug: 'ada', bio: '' };
  return {
    authors: [author],
    tags: [],
    posts: [
      { id: 'p1', type: 'post', status: 'draft', visibility: 'public', title: 'Unreleased', slug: 'unreleased',
        excerpt: '', contentMarkdown: 'secret plan', publishedAt: null, scheduledFor: null, featured: false,
        authors: [author], tags: [], revisions: [] },
    ],
  };
}
async function loadContent(devStore) {
  return load('src/server/content/service.ts', {
    '@prisma/client': { Prisma: {} },
    '@/lib/db': { prisma: {} },
    '@/lib/env': { isDatabaseConfigured: false },
    '@/server/audit/service': { recordAuditLog: async () => {} },
    '@/server/dev-store': { devStore },
    slugify: { default: (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') },
  });
}
```

Several checks below are **characterization tests**: they pass because they document what the code does today. Writing one before a fix is standard practice — it proves you understand current behavior, and after the fix you invert its assertion into a regression test.

---

## Exercise 1 — Read the post state machine (easy)

**Goal.** Without running anything, use the table in `src/lib/content-state.ts:8-14` to predict four answers: can a `draft` go straight to `published`? Can `archived` go to `published`? Can `published` go back to `scheduled`? Can `scheduled` go to `in_review`?

**Hints.** Load the module with `await load('src/lib/content-state.ts')` — it has no imports, so no stubs. Ignore the special case on lines 21-23 for now; it only matters for `scheduled → published`.

**Check.** One test with four `assert.equal(canTransitionPostState(from, to), expected)` lines passes. Then answer in a comment: is skipping `in_review` a bug or a product decision? (No line of code can tell you; that is the point.)

## Exercise 2 — What does a malformed signature do? (easy-medium)

**Goal.** `verifyWebhookSignature` in `src/server/webhooks/request-signature.ts:7-14` is supposed to answer true or false. Find an input for which it does neither.

**Hints.** Read the Node documentation for `crypto.timingSafeEqual`: what happens when the two buffers have different lengths? The module only imports `node:crypto`, which the loader allows, so no stubs are needed. Errors thrown inside the VM may come from another realm, so check `e.name === 'RangeError'` rather than `instanceof RangeError`.

**Check.** A test passes that asserts: the correct signature → `true`; a same-length wrong signature → `false`; the string `'short'` → throws a `RangeError`.

## Exercise 3 — Two subscribers, one dedupe key (medium)

**Goal.** Show what happens in the development branch when the subscriber list contains `Reader@Example.com` and `reader@example.com`.

**Hints.** Use `newsletterStore([...])` with those two subscribers and an empty `jobs` array, then `queueNewsletter('news-1', { userId: 'staff-1' })`. Compare `store.newsletters[0].recipients`, `jobs.length` and the number of distinct `dedupeKey`s. Then reread `src/server/queues.ts:37` and `prisma/schema.prisma` (`NewsletterDelivery.dedupeKey` is `@unique`): how many emails would actually be attempted with Redis and Postgres connected?

**Check.** A test asserting `recipients === 2`, `jobs.length === 2`, and exactly **one** distinct dedupe key passes.

## Exercise 4 — Do unsubscribes count in dev mode? (medium)

**Goal.** The database branch loads only `unsubscribedAt: null` subscribers (`service.ts:170-174`). Find out whether the development branch does the same.

**Hints.** `POST /api/newsletter/unsubscribe` in dev mode sets `unsubscribedAt` on the `devStore` subscriber (`src/app/api/newsletter/unsubscribe/route.ts:27-37`). Give your store one subscriber with `unsubscribedAt: null` and one with a timestamp, queue, and list the job emails.

**Check.** A test asserting the job emails are `['keep@example.com', 'left@example.com']` passes — both, including the one who unsubscribed. Then write the one-line filter that would make dev match the database branch, and the inverted assertion that would replace this one.

## Exercise 5 — Can a draft be read by slug in dev mode? (medium-hard)

**Goal.** The database version of `getPostBySlug` requires `status: "published"` (`src/server/content/service.ts:220`). Compare the development version (`:210-213`).

**Hints.** Use `contentStore()` (one draft post with slug `unreleased`) and `loadContent`. Then trace which public routes call `getPostBySlug`: `src/app/api/posts/[slug]/route.ts`, `src/app/api/pages/[slug]/route.ts`, and the two public pages. Does `canAccessPost` look at status at all, or only visibility (`:296-301`)?

**Check.** A test asserting `(await getPostBySlug('post', 'unreleased')).status === 'draft'` passes.

## Exercise 6 — Which status does the publish check read? (hard)

**Goal.** `savePost` refuses to publish for users without `canPublish` (`src/server/content/service.ts:310-312`). Then it computes the status actually stored with `resolveScheduledStatus` (`:320`). Determine whether those two lines look at the same value.

**Hints.** `canPublish` allows owner, admin and editor (`src/lib/rbac.ts:15-17`); `requireStaffUser` also admits author and contributor (`src/server/auth/service.ts:170-178`, `src/lib/rbac.ts:31-33`). Build a contributor session object `{ userId, email, name, roles: ['contributor'], isPaid: false }`. First save with `status: 'published'`. Then save with `status: 'scheduled'` and a `scheduledFor` one minute in the past, and look up the stored post in `store.posts`.

**Check.** A test passes that asserts the first save rejects with `/permission to publish/` and the second save stores a post whose status is `'published'`. Write down which variable line 310 should test instead, and note that the database branch (`:387-396`) resolves the status the same way.

## Exercise 7 — Design the outbox (design, no code)

**Goal.** Redesign the database branch of `queueNewsletter` so that a crash or rollback can never leave Redis jobs without delivery rows, and a queue outage can never leave a newsletter stuck in `queued`.

**Hints.** Today jobs are added inside the Prisma transaction (`service.ts:213-218`) and the worker silently skips unknown dedupe keys (`src/worker/index.ts:41-43`). Prisma interactive transactions also have a default timeout (5 seconds), and this one does three sequential round trips per subscriber.

**Check.** Your design states (a) what is written inside the transaction, (b) what process enqueues jobs and when, (c) how that process knows which deliveries still need a job, (d) what status the newsletter has while delivery is in progress and what moves it to `sent`. Compare with [06](06-SOLUTIONS-AND-REVIEW.md#exercise-7).

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
