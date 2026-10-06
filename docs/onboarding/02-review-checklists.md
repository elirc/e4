# Review Checklists

These checklists are written for this repo. Where a weakness already exists here, it is named with file:line so you can recognize the pattern; the full review is in `astraupskill/06-SOLUTIONS-AND-REVIEW.md`.

## Business Logic / Services

### What to look for
- Are important rules implemented in the service layer instead of only in pages or forms?
- Does the service preserve key invariants like:
  - access gating
  - slug uniqueness
  - publish-state transitions
  - newsletter immutability after queueing
- Does one function do too many unrelated things?

### Common failure modes
- UI validation exists, but service validation is missing
- A write path updates one table but forgets related records like revisions or audit logs
- Demo-mode behavior and database-mode behavior drift apart

### Good questions to ask
- If another entry point called this service, would the same rules still be enforced?
- What other state must change when this state changes?
- Does this function mix normalization, authorization, and persistence in a risky way?

### Subtle bugs a junior dev might miss
- Publishing a scheduled post immediately because of timezone or past-date edge cases
- Updating a post but forgetting to create a new revision
- Re-queueing a newsletter from a state that should be immutable (fixed in the dev branch of `src/server/newsletters/service.ts:129`)
- Checking permission against the requested value instead of the resolved one: `savePost` checks `input.status` (`src/server/content/service.ts:310`) but stores `resolveScheduledStatus(...)` (`:320`, `:392`)
- A rule present in the database branch but missing from the dev branch (`getPostBySlug` status filter, newsletter unsubscribe filter)

## API Routes / Controllers

### What to look for
- Is request input validated early with Zod or equivalent?
- Does the route delegate meaningful work to services instead of reimplementing business logic?
- Are status codes meaningful and consistent?

### Common failure modes
- Route handler duplicates logic differently from a page/action path
- Authentication or permission checks happen too late
- Error handling leaks too much or too little detail

### Good questions to ask
- Is this route thin enough?
- Does this endpoint enforce the same rules as the HTML page for the same resource?
- What would a malicious caller do with this endpoint?

### Subtle bugs a junior dev might miss
- Returning gated content from JSON while the page version correctly blocks it
- Accepting partially invalid payloads because `safeParse` results are not handled correctly

## Database Schema And Persistence Logic

### What to look for
- Are uniqueness constraints and relations aligned with business rules?
- Does the schema make important concepts explicit instead of burying them in JSON blobs?
- Are writes transactional when multiple records must stay in sync?

### Common failure modes
- Missing unique indexes for values assumed to be unique in code
- Schema changes that break seed data or service assumptions
- Using nullable fields where the domain really expects explicit state

### Good questions to ask
- Which invariants are protected by the database, and which are only protected by code?
- If this relation changes, which service queries break?
- Should this be normalized, or is denormalization intentional?

### Subtle bugs a junior dev might miss
- A slug uniqueness rule enforced in code but not at the database layer
- A delivery model that allows duplicates because dedupe keys are not unique

## Frontend State And UI Behavior

### What to look for
- Does the UI reflect the true server state, or is it assuming too much?
- Are forms sending the exact fields the server expects?
- Are protected screens using server-side auth gates where appropriate?

### Common failure modes
- UI looks right, but the server action receives missing or malformed values
- Client fetch flows do not handle error states well
- The page assumes types that differ between demo and database paths

### Good questions to ask
- If the backend rejects this action, what does the user see?
- Is this component responsible for too much domain knowledge?
- Are there hidden assumptions about string vs `Date` values?

### Subtle bugs a junior dev might miss
- `datetime-local` values being parsed differently than expected
- UI logic assuming an optional field always exists because one data path happened to provide it

## Async Code / Concurrency / Race Conditions

### What to look for
- Are retries safe?
- Are idempotency keys or dedupe keys used consistently?
- Does async work happen inside or outside a transaction for a reason?

### Common failure modes
- Queue jobs created without stable dedupe IDs
- Worker updates status without verifying current status
- Duplicate sends after retries or partial failures

### Good questions to ask
- What happens if this job runs twice?
- What if the queue enqueue succeeds but a later DB write fails, or vice versa?
- What if two admins trigger the same action at nearly the same time?

### Subtle bugs a junior dev might miss
- Creating duplicate newsletter deliveries because `email` normalization differs between call sites
- Updating a delivery to `sent` even though another worker already processed it (`src/worker/index.ts:30-60` reads, sends, then updates without claiming)
- Enqueueing external jobs inside a database transaction that may still roll back (`src/server/newsletters/service.ts:213-218`)

## Auth / Permissions / Security-Sensitive Paths

### What to look for
- Are auth checks performed on the server?
- Is role logic centralized and reused?
- Are signed tokens verified before use?
- Are session fields trusted appropriately?

### Common failure modes
- Assuming the browser only shows allowed actions, so server-side checks are skipped
- Changing session payload shape without updating decode logic
- Trusting unsigned or weakly scoped tokens

### Good questions to ask
- Can a non-staff user hit this route directly?
- What happens if someone tampers with a token or sends an expired one?
- Is paid access derived from trusted server state or stale client assumptions?

### Subtle bugs a junior dev might miss
- Magic-link login creating a weaker role set than the real account should have (it does: `src/app/api/auth/magic-link/consume/route.ts:21-27` always issues `roles: ["member"]`, `isPaid: false`)
- A helper that exists but is never called: `canEditOwnContent` / `canEditAnyContent` in `src/lib/rbac.ts` have no callers, so edits have no ownership check
- Sessions that cannot be revoked: `getSessionUser` trusts the signed token and never reads the `Session` table
- Public API route forgetting the same access check the page uses

## Realtime Or Event-Driven Code

Observed from code:
- There is no realtime socket layer here.
- The closest equivalent is event-driven work via queues and webhook handlers.

### What to look for
- Does the event payload get verified?
- Is event processing idempotent?
- Are out-of-order events possible?

### Common failure modes
- Webhook handler assumes event order
- Route verifies receipt but not meaningfully process safety
- Async state transitions overwrite newer state

### Good questions to ask
- What if Stripe sends the same event more than once?
- What if an older event arrives after a newer one?

### Subtle bugs a junior dev might miss
- Mapping all unknown Stripe statuses to one bucket without checking downstream consequences

## Error Handling And Observability

### What to look for
- Are failures explicit, or silently swallowed?
- Are important actions audit-logged?
- Do background tasks leave enough evidence to debug issues?

### Common failure modes
- Returning generic errors where callers need actionable information
- Forgetting audit logs on important admin mutations
- Worker failures updating state incompletely

### Good questions to ask
- If this fails in production, what evidence would we have?
- Is this error recoverable, user-facing, or operational?
- Should this action emit an audit trail?

### Subtle bugs a junior dev might miss
- A service throws before the audit record is written, leaving no trace of an attempted action

## Types, Contracts, And Validation

### What to look for
- Are route/action boundaries validating untrusted input?
- Do type shapes match the real runtime values?
- Are helper functions keeping small but important rules centralized?

### Common failure modes
- Type says a field is always present, but one code path returns `null`
- Validation exists at one boundary but not another
- Contract drift between demo-mode data and Prisma-backed data

### Good questions to ask
- Is this type describing storage shape, transport shape, or UI shape?
- Are we depending on TypeScript where runtime validation is actually needed?

### Subtle bugs a junior dev might miss
- Date objects in one path and ISO strings in another path
- Optional fields becoming required by accident through object spread or inference

## Tests And Missing Test Coverage

### What to look for
- Are the most dangerous invariants covered?
- Do tests prove behavior, not just implementation details?
- Are async and permission-sensitive paths tested?

### Common failure modes
- Only happy paths are tested
- Unit tests exist for helpers, but route/service integration risks are untested
- No tests for demo-mode branching (only `tests/runtime-newsletter-state.test.mjs` exercises one dev branch; nothing compares dev and database behavior)
- A test suite that CI never runs: `npm test` runs Vitest, which ignores the `.mjs` runtime test

### Good questions to ask
- What is the easiest way this change could break production behavior without breaking current tests?
- Does this need a unit test, integration test, or both?
- Are we testing the critical branch or just the easy branch?

### Subtle bugs a junior dev might miss
- Access control helper is tested, but the route forgot to call it
- Helper is tested, but production uses a different copy of the rule (`memberHasPaidAccess` vs the `plan.interval` check in `src/server/auth/service.ts:48-50`)
- State transition helper is tested, but a service bypasses it on one path

