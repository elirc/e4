# Trace newsletter retry

Trace each scenario through `src/server/newsletters/service.ts` (development branch, lines 122-156) with the fixture from `tests/runtime-newsletter-state.test.mjs:7-17`: newsletter `news-1`, subscribers `s1` (`' A@example.test '`) and `s2` (`'b@example.test'`). Write each value down before you look at the next line.

## 1. First call on a draft

| Line | Step | Observable |
|---|---|---|
| 123 | `find` | newsletter found, `status: 'draft'` |
| 129 | guard | passes |
| 133-135 | mutate | `status: 'queued'`, `recipients: 2`, `deliveries.queued: 2` |
| 137-146 | `Promise.all` | two jobs: keys `news-1:a@example.test` and `news-1:b@example.test`; the first job's `email` is still `' A@example.test '` |
| 148-153 | audit | one record: `actorId: 'actor-1'`, `action: 'newsletter.queued'`, `resourceId: 'news-1'` (no `diff`) |
| 155 | return | the same mutated object (the test asserts identity with `assert.equal`, `:19`) |

## 2. Second call on the same newsletter

| Line | Step | Observable |
|---|---|---|
| 123 | `find` | found, `status: 'queued'` |
| 129-131 | guard | throws `"Only draft newsletters can be queued."` |

Jobs stay at 2 and audits at 1. The guard at line 129 is the exact line where the retry stops; nothing from 133 on runs. If you ever see a second audit, either the guard has moved below a side effect or your fixture was not fresh.

## 3. Missing ID

Line 126 throws `"Newsletter not found."` before the guard. Zero jobs, zero audits (`:28-30` of the test).

## 4. Queue rejects

The stub throws `queue unavailable` on every call.

| Line | Step | Observable |
|---|---|---|
| 129 | guard | passes |
| 133-135 | mutate | status already `queued` |
| 137-146 | `Promise.all` | both calls are *started* before the first rejection is observed, so the stub records two jobs; `Promise.all` rejects |
| 148 | audit | never reached |
| — | retry | guard refuses: status is `queued` |

| Scenario | Status after call | Job attempts | Audit calls |
|---|---|---|---|
| First draft call | queued | 2 | 1 |
| Non-draft refusal | unchanged | 0 new | 0 new |
| Missing ID | n/a | 0 | 0 |
| Queue rejects | queued | 2 | 0 |

The last row is deliberately not a success. The newsletter claims to be queued, there is no audit record saying so, and no code path can move it back to `draft`. Adding a `try/catch` that resets the status would not prove that already-accepted jobs were cancelled; with real Redis, the first job may have been accepted before the second failed. Recovery needs its own design (see exercise 7 in [05](05-PRACTICE.md)).

## 5. Mutation lab

Swap in the pre-fix guard (`newsletter.status !== "draft" && newsletter.status !== "queued"`) on a scratch copy and rerun. Predict which tests fail before you run them. Answer, verified by running it: tests 1, 2 and 4 fail; only the missing-ID test passes. Test 4 fails because, with the old guard, the retry after a queue failure is accepted again.

## Source excerpt

From [src/server/newsletters/service.ts](../src/server/newsletters/service.ts) (lines 137-155).

```ts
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

    await recordAuditLog({
      actorId: actor.userId,
      action: "newsletter.queued",
      resourceType: "newsletter",
      resourceId: newsletterId,
    });

    return newsletter;
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
