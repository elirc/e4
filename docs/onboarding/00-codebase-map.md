# Codebase Map

## What Kind of Application This Is
This repo is a modern full-stack web application for running a small publication platform.

Observed from code:
- It is built on Next.js App Router with server-rendered pages and API route handlers.
- It models editorial content, members, subscriptions, newsletters, sessions, and audit logs.
- It uses Prisma for persistence, BullMQ for background jobs, and Stripe for billing webhooks.
- It can run in two modes:
  - database-backed mode through Prisma
  - demo fallback mode through in-memory seed-like data in `src/server/dev-store.ts`

Inference / likely intent:
- The codebase is trying to stay small and teachable by putting UI, API, and server logic in one repo while still separating business rules into `src/server/*`.

## Major Architectural Layers

### 1. App Entry Layer
Main examples:
- `src/app/page.tsx`
- `src/app/(public)/post/[slug]/page.tsx`
- `src/app/(admin)/admin/posts/[id]/page.tsx`
- `src/app/api/...`

Responsibility:
- Compose page-level UI
- Read request/session context
- Call server services
- Return HTML or JSON

Why it matters:
- These files show how the app is entered at runtime.
- They are the easiest place to trace a user action from request to response.

### 2. UI Composition Layer
Main examples:
- `src/components/post-editor-form.tsx`
- `src/components/login-form.tsx`
- `src/components/site-shell.tsx`

Responsibility:
- Render reusable UI pieces
- Collect user input
- Trigger server actions or API calls

### 3. Domain / Service Layer
Main examples:
- `src/server/content/service.ts`
- `src/server/auth/service.ts`
- `src/server/newsletters/service.ts`
- `src/server/members/service.ts`
- `src/server/audit/service.ts`

Responsibility:
- Hold business rules
- Coordinate persistence
- Enforce invariants like access gating, slug uniqueness, and state transitions

This is the most important layer for learning programming judgment in this repo.

### 4. Policy / Utility Layer
Main examples:
- `src/lib/access.ts`
- `src/lib/content-state.ts`
- `src/lib/rbac.ts`
- `src/lib/tokens.ts`
- `src/lib/slug.ts`

Responsibility:
- Encode small but important rules in focused utilities
- Keep reusable logic out of UI and route handlers

### 5. Persistence Layer
Main examples:
- `prisma/schema.prisma`
- `src/lib/db.ts`
- Prisma calls inside `src/server/*`

Responsibility:
- Define durable domain structure
- Express relations and unique constraints
- Store and retrieve server state

### 6. Background / Integration Layer
Main examples:
- `src/server/queues.ts`
- `src/worker/index.ts`
- `src/server/webhooks/stripe.ts`
- `src/app/api/webhooks/stripe/route.ts`

Responsibility:
- Handle async work
- Verify incoming external events
- Process newsletter delivery outside the request/response path

## Major Runtime Boundaries

### UI
- Browser-rendered client components are used sparingly.
- Most page files are server components.

### API
- JSON endpoints live in `src/app/api`.
- They translate HTTP input into service calls.

### Server Actions
- Admin mutations are often handled through server actions instead of custom API routes.
- Example: `src/app/(admin)/admin/posts/actions.ts`

### Database
- Prisma is the main persistence boundary.
- Business logic usually decides what should happen before writing through Prisma.

### Jobs / Workers
- Newsletter fanout is queued through BullMQ.
- Delivery processing happens in `src/worker/index.ts`.

### External Integrations
- Stripe is the only real integration wired far enough to affect domain state.
- Email and storage adapters exist, but are partly stubbed.

## Important Directories

### `src/app`
Owns route-level entry points.

Observed from code:
- Public pages, admin pages, member pages, and API endpoints all live here.

### `src/server`
Owns domain logic and boundary adapters.

Observed from code:
- Content, auth, newsletters, members, queues, audit logging, and webhook processing are all organized here.

Inference / likely intent:
- The author wants "thin routes, thicker services."

### `src/lib`
Owns low-level reusable helpers and policy functions.

### `src/components`
Owns reusable UI pieces.

### `prisma`
Owns schema, migration SQL, and seed logic.

### `tests`
Owns two suites:
- `tests/domain-rules.test.ts`: 7 Vitest tests over pure helpers, run by `npm test` (needs `npm install`).
- `tests/runtime-newsletter-state.test.mjs`: 4 tests that run the real `queueNewsletter` source through the dependency-free loader `tests/helpers/load-typescript.mjs`. Run with `node --experimental-vm-modules --test tests/runtime-newsletter-state.test.mjs`; Vitest does not pick it up.

### `astraupskill`
A short course on the newsletter state fix, with exercises that run without an install.

## How Data Flows Through the App

### Public read flow
Example:
`GET /post/:slug`

Observed from code:
1. `src/app/(public)/post/[slug]/page.tsx` reads params and session.
2. It calls `getPostBySlug` from `src/server/content/service.ts`.
3. It calls `canAccessPost`, which depends on `src/lib/access.ts`.
4. The page either renders content or a gated-content prompt.

Why this is a good teaching flow:
- It shows how read paths should still enforce permissions.

### Admin write flow
Example:
save a post from the admin editor

Observed from code:
1. `src/components/post-editor-form.tsx` submits to `savePostAction`.
2. `src/app/(admin)/admin/posts/actions.ts` validates form data with Zod.
3. `requireStaffUser` checks auth and staff role.
4. `savePost` in `src/server/content/service.ts`:
   - builds or normalizes the slug
   - checks publish permissions
   - resolves scheduled status
   - writes the post
   - creates a revision
   - records an audit log
5. The action revalidates pages and redirects.

### Newsletter queue flow
Example:
queue a newsletter from admin

Observed from code:
1. Admin page submits `queueNewsletterAction`.
2. The action calls `queueNewsletter` in `src/server/newsletters/service.ts`.
3. Both branches refuse anything but a `draft` newsletter.
4. Database mode: inside one Prisma transaction, set `queued`, upsert recipient and delivery rows for subscribers with `unsubscribedAt: null`, and enqueue a job per subscriber. Dev mode: set `queued` and counts on the in-memory object, then enqueue a job for every dev subscriber (unsubscribed ones included).
5. `src/server/queues.ts` adds BullMQ jobs with `jobId` = dedupe key, or silently does nothing when `REDIS_URL` is unset.
6. `src/worker/index.ts` consumes the queue and marks deliveries as sent. Nothing marks the newsletter itself as sent.

### Auth flow
Example:
password login

Observed from code:
1. `src/components/login-form.tsx` sends JSON to `/api/auth/login`.
2. `src/app/api/auth/login/route.ts` validates input.
3. `src/server/auth/service.ts` authenticates and issues a signed session token.
4. The route sets the cookie and redirects client-side to admin.

## Key Concepts and Invariants

### Posts and pages are one content model
Observed from code:
- `PostType` lives in Prisma and content queries accept a `type`.

Why this matters:
- A junior dev should not create a second table or second service path casually.

### Access is server-enforced
Observed from code:
- Public post page checks `canAccessPost`.
- Public post API route also checks `canAccessPost`.
- `canAccessPost` checks visibility, not status. Status filtering lives in `getPostBySlug`, and only its database branch applies it.

Why this matters:
- UI-only gating would be a security bug.

### Publish state is explicit
Observed from code:
- `src/lib/content-state.ts` defines allowed transitions and scheduled publish behavior.

### Newsletter sends are modeled as fanout + per-recipient delivery
Observed from code:
- Schema has `NewsletterRecipient` and `NewsletterDelivery`.
- Queueing uses recipient-specific dedupe keys.

### The app supports a demo fallback mode
Observed from code:
- Many services branch on `isDatabaseConfigured`.
- Demo state comes from `src/server/dev-store.ts`.

Why this matters:
- Any change that touches persistence should be checked in both paths.

## Where A Junior Dev Should Be Careful

- Do not put business rules only in pages or forms. This repo expects core rules in services or policy helpers.
- Be careful when changing session payload shape. `issueSessionToken` and `getSessionUser` must stay aligned.
- Be careful when changing publish states. State transitions, revision creation, and UI affordances need to agree.
- Be careful when changing newsletter delivery behavior. Queue dedupe and delivery status updates are easy places to create double-send bugs.
- Be careful with the demo fallback. It is convenient, but it can hide missing production behavior if you only test locally without a database. Known drift today: dev `getPostBySlug` returns drafts, dev newsletter queueing ignores unsubscribes, and dev saves reset `publishedAt`.
- Do not assume the `Session` table protects anything. Sessions are stateless signed tokens; the table is written but never read.

## Big Picture Risks / Complexity Hotspots

- `src/server/content/service.ts`: lots of branching, mixed read/write logic, and dual demo/database behavior.
- `src/server/auth/service.ts`: session contents, cookie behavior, role checks, and paid access all meet here.
- `src/server/newsletters/service.ts` + `src/worker/index.ts`: async boundaries are harder to reason about than synchronous request paths.
- `prisma/schema.prisma`: schema changes can silently affect many routes and services because Prisma types flow everywhere.
- Integration boundaries are still partly stubbed, so there is some ambiguity between "present architecture" and "fully live production behavior."

