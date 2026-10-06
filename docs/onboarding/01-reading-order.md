# Reading Order

## How To Use This Reading Path
This codebase is easiest to learn by moving from:

1. stable domain concepts
2. simple read flows
3. auth and permissions
4. write flows
5. async/integration flows

That order matters because the later files make more sense once you already know the core vocabulary.

## Stage 1: Learn The Core Domain Vocabulary
Read:
- `prisma/schema.prisma`
- `src/lib/access.ts`
- `src/lib/content-state.ts`
- `src/lib/rbac.ts`

Why this stage comes first:
- These files define the nouns and rules the rest of the app assumes.
- If you do not understand roles, post states, and visibility, the service layer will feel arbitrary.

What to learn:
- Which concepts are first-class in the data model
- Which rules are encoded as small policy helpers
- Which invariants are meant to be global

Checkpoint:
- After this stage, you should understand the difference between:
  - post vs page
  - member vs subscriber
  - public vs members vs paid
  - draft vs scheduled vs published

## Stage 2: Learn The Simplest User-Facing Read Path
Read:
- `src/app/page.tsx`
- `src/app/(public)/post/[slug]/page.tsx`
- `src/app/api/posts/[slug]/route.ts`
- `src/server/content/service.ts`

Why this stage comes next:
- Public reads are easier than writes.
- This stage shows how UI and API both reuse the same content rules.

What to learn:
- How pages call services
- How access control is applied on reads
- How data gets normalized for UI/API consumers

Checkpoint:
- After this stage, you should understand how a slug becomes either a page render or a 403/404.

Suggested tracing exercise:
- Trace the path for a paid post viewed by:
  - an anonymous user
  - a logged-in free member
  - a paid member

## Stage 3: Learn Session And Auth Boundaries
Read:
- `src/server/auth/service.ts`
- `src/lib/tokens.ts`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/magic-link/consume/route.ts`
- `src/components/login-form.tsx`

Why this stage comes before admin writes:
- Most admin and member flows depend on session state.
- You need to know where auth is trusted and how roles enter the request context.

What to learn:
- What is inside the signed session token
- Where password auth happens
- Where cookie state is created
- Where role checks happen

Checkpoint:
- After this stage, you should understand how the app decides whether a user is staff and whether they have paid access.

Suggested tracing exercise:
- Trace a password login from browser form submission to cookie creation.

## Stage 4: Learn The Admin Write Path
Read:
- `src/components/post-editor-form.tsx`
- `src/app/(admin)/admin/posts/actions.ts`
- `src/app/(admin)/admin/posts/[id]/page.tsx`
- `src/server/content/service.ts`
- `src/server/audit/service.ts`

Why this stage comes after auth:
- Admin writes only make sense after you know who is allowed to perform them.

What to learn:
- Why Zod validation happens at the action boundary
- Why write logic is centralized in the content service
- How revisions and audit logs are coupled to writes

Checkpoint:
- After this stage, you should understand why saving a post is more than "just update a row."

Suggested tracing exercise:
- Trace one "save content" action all the way to:
  - slug generation
  - status resolution
  - persistence
  - revision creation
  - audit logging

## Stage 5: Learn The Newsletter And Async Flow
Read:
- `src/app/(admin)/admin/newsletters/actions.ts`
- `src/server/newsletters/service.ts`
- `src/server/queues.ts`
- `src/worker/index.ts`

Why this stage is later:
- Async systems are harder because the cause and effect are separated in time and process.

What to learn:
- How queueing differs from immediate writes
- Why dedupe keys matter
- How per-recipient delivery records support retry safety

Checkpoint:
- After this stage, you should understand why newsletters are modeled as campaign + recipients + deliveries instead of one status field.

Suggested tracing exercise:
- Trace what happens after "Queue campaign" is clicked until a delivery row becomes `sent`.

## Stage 6: Learn Persistence And Operational Support
Read:
- `prisma/seed.ts`
- `src/server/dev-store.ts`
- `src/server/members/service.ts`
- `src/server/webhooks/stripe.ts`
- `src/app/api/webhooks/stripe/route.ts`
- `tests/domain-rules.test.ts`
- `tests/runtime-newsletter-state.test.mjs` and `tests/helpers/load-typescript.mjs`

Why this stage is last:
- These files are easier to interpret once the main request flows are already familiar.

What to learn:
- How local/dev behavior differs from database-backed behavior
- How Stripe updates are mapped into local subscription state
- What the authors considered important enough to test directly

Checkpoint:
- After this stage, you should understand the tradeoff between fast local development and production realism in this repo.

Suggested tracing exercises:
- Trace one permission check from session creation to a protected page or API route.
- Trace one webhook event from HTTP entry to subscription update.
- Read the tests and explain which important rules are still not covered. Then run `node --experimental-vm-modules --test tests/runtime-newsletter-state.test.mjs` (no install needed) and expect 4 passing tests.

## Good "Second Pass" Files
Once the main flow makes sense, revisit:
- `src/app/(member)/account/page.tsx`
- `src/server/subscriptions/service.ts`
- `src/app/rss.xml/route.ts`

These are not the best entry points, but they help you refine your mental model.

