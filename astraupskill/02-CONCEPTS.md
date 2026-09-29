# State transition concepts

Draft is mutable input; queued is a committed send plan. Accepting queued as an input transition creates duplicate work even if downstream dedupe keys prevent duplicate rows. API state rules should match across dev and database modes.

The fix changes one condition from draft-or-queued to draft-only. It does not alter recipient snapshots, dedupe keys, or transaction design.

Review [idempotency](../src/server/newsletters/idempotency.ts), [queue service](../src/server/queues.ts), and [service](../src/server/newsletters/service.ts). The test proves sequencing, not Redis delivery.

Concept checkpoint: identify the legal transition from draft to queued and why queued is no longer mutable input.

A state transition is a CRUD contract, not a UI label. The service owns the transition because the admin action calls it. Keeping the same guard in dev and database modes prevents local demonstrations from promising behavior production rejects.
 This distinction also guides API errors: retry is a state conflict, while missing is a lookup failure.

Dedupe keys and state guards solve different problems. The real helper trims and lowercases email for the key, while the job retains the original email payload. A successful queue adapter proves only that a call was attempted with these values. It cannot prove delivery, and a rejection after state mutation leaves recovery work for another operation.
