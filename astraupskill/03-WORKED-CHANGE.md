# Worked state fix

## The diff

```
git diff --no-index astraupskill/snapshots/src-server-newsletters-service.ts.before src/server/newsletters/service.ts
```

produces exactly one changed line:

```diff
-    if (newsletter.status !== "draft" && newsletter.status !== "queued") {
+    if (newsletter.status !== "draft") {
```

That line is `service.ts:129`, inside the development branch. The database branch (`:166`) is untouched; it already rejected anything but `draft`.

## Why such a small change is the right size

The bug was a rule mismatch between two storage modes, not a design flaw in queueing. A minimal patch:

- keeps the existing error text, so nothing that matches on it breaks;
- keeps first-queue behavior identical: same status, same counts, same dedupe keys, same single audit record;
- does not touch the transaction, the queue helper or the worker, so the reviewer only has to reason about one predicate.

The larger problems that remain (partial state on queue failure, jobs enqueued inside a transaction) are real, but fixing them belongs in a separate change with its own tests. Mixing them into a parity fix makes both harder to review.

## Behavior before and after

Starting from a draft newsletter with two subscribers:

| Call | Before (snapshot) | After |
|---|---|---|
| 1st | status `queued`, 2 jobs, 1 audit | same |
| 2nd | guard passes again; status reassigned, 2 **more** jobs, 2nd audit | throws `"Only draft newsletters can be queued."`; 0 new jobs, 0 new audits |
| on `sent` / `failed` | throws | throws |

The second call now stops at `:129-131`, before the assignments at `:133-135`, before `Promise.all` at `:137`, and before `recordAuditLog` at `:148`. That ordering is the correctness property: the guard precedes every side effect.

## How the test pins it

`tests/runtime-newsletter-state.test.mjs:18-24` queues once, asserts the exact two job payloads and one audit record, then calls again and asserts the rejection **and** that `jobs.length` is still 2 and `audits.length` still 1. Asserting only the error message would pass even if a regression moved the guard below the `Promise.all`. Lines 25-27 run fresh fixtures for `queued`, `sent` and `failed` and compare a JSON snapshot of the whole store before and after.

To see the test catch the old bug, temporarily restore the `&& newsletter.status !== "queued"` clause and rerun the command from [04](04-TESTING-AND-DEBUGGING.md). Three of the four tests fail: test 1 on the second call (it resolves instead of rejecting), test 2 on the `queued` row, and test 4 on the retry after a queue failure. Only the missing-ID test still passes. (This was checked by running the suite against a scratch copy with the snapshot swapped in.) Revert afterwards.

## Source excerpt

From [src/server/newsletters/service.ts](../src/server/newsletters/service.ts) (lines 121-135).

```ts
export async function queueNewsletter(newsletterId: string, actor: SessionUser) {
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
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
