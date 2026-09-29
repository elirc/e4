# Map newsletter CRUD

The admin action calls create and queue functions. queueNewsletter branches on isDatabaseConfigured. Dev mutation finds a newsletter, changes status, sets recipient counts, schedules jobs, and audits. Database mutation reads, checks draft, updates in a transaction, upserts recipients and deliveries, queues jobs, and audits.

The bug was a state boundary only in the dev path. [service source](../src/server/newsletters/service.ts) and [runtime test](../tests/runtime-newsletter-state.test.mjs) show the exact branches.

Trace exercise: list status read, guard, mutation, jobs, audit. Answer: a queued status must fail before jobs and audit.

The actual caller is the admin newsletters action; the reviewed source search did not find a worker calling queueNewsletter. Its queue helper uses the dedupe key as BullMQ jobId when Redis exists, but returns without enqueueing when Redis is unavailable. This distinction matters for a local learning app: changing a row to queued does not establish that an email will be sent. Follow [the helper](../src/server/queues.ts) and separate service state, queue acceptance and worker delivery on your diagram. The root suite executes the actual dedupe helper and substitutes the queue boundary.
