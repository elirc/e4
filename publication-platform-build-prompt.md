# Publication Platform Build Prompt

## Role
You are a senior full-stack JavaScript engineer. Build a production-ready publication platform for content teams using modern JavaScript/TypeScript technologies.

## Product Goal
Build a publication platform for content teams to write, schedule, publish, monetize, and distribute content through:

- a public content site
- a member system
- a newsletter pipeline

The platform must support editorial workflow, paid access, subscription billing, email delivery, media management, and auditability.

## Required Tech Stack
Use this stack unless a requirement absolutely forces a change:

- Runtime: Node.js 22+
- Language: TypeScript across frontend, backend, workers, and shared types
- Framework: Next.js App Router
- UI: React Server Components where helpful, Client Components only when needed
- Styling: Tailwind CSS with a reusable component layer
- Database: PostgreSQL
- ORM: Prisma
- Background jobs: Redis + BullMQ
- Auth/session layer: secure session cookies plus support for magic-link login and password login
- Billing: Stripe Checkout + Stripe webhooks + Stripe customer portal
- Email: provider abstraction with one concrete provider implementation
- Storage: S3-compatible object storage for media assets
- Validation: Zod on all external inputs
- Testing: Vitest for unit/integration, Playwright for end-to-end
- Observability: structured application logs with request ID and actor ID

## Architecture Direction
Build this as a TypeScript monorepo or a well-structured single app repository with clear separation between:

- `apps/web`: public site, admin UI, authenticated member area, API routes
- `workers`: background jobs for newsletter sending, webhook retries, image processing, scheduled publishing
- `packages/db`: Prisma schema, migrations, seed utilities
- `packages/shared`: shared types, Zod schemas, RBAC helpers, domain enums
- `packages/email`: email templates and provider adapter

If you choose a single repository app, preserve those boundaries as folders/modules.

## High-Level Product Areas
Implement the following bounded contexts:

- Content management
- Editorial workflow
- Public content delivery
- Membership and subscriptions
- Newsletter campaigns and delivery tracking
- Media library
- Settings, domains, and integrations
- Security, audit, and operational reliability

## Core Domain Rules
These rules are mandatory:

1. A post and a page must be a single content model with a `type` enum, not separate primary tables, unless behavior diverges heavily later.
2. Publishing must be state-driven with these states:
   - `draft`
   - `in_review`
   - `scheduled`
   - `published`
   - `archived`
3. Paid access must be enforced at the render layer and the API layer, not only in UI components.
4. Newsletter sends become immutable campaign records once queued.
5. `member` and `subscriber` are separate concepts:
   - `member`: authenticated account with site access
   - `subscriber`: email recipient record
   - one person may be both
6. Revision writes and publish-state transitions must be transactional.
7. Content and members must support soft delete.
8. Newsletter delivery jobs must be idempotent and must not double-send on retry.

## Roles and Permissions
Support these roles:

- `owner`: billing, domain, integrations, destructive admin actions
- `admin`: full publication management except owner-only billing/domain transfer
- `editor`: manage all content and newsletters, publish content
- `author`: manage own content, submit for review, cannot change global settings
- `contributor`: draft-only on own content
- `member`: authenticated reader
- `subscriber`: mailing recipient with no admin access

Enforce RBAC server-side on every admin mutation and privileged read.

## Primary User Flows
Implement these flows:

### Content Authoring
- Rich editor with block-based content
- Markdown fallback/import/export path
- Autosave drafts every 10 to 30 seconds
- Slug generation from title with manual override
- Slug uniqueness validation before save and before publish
- Revisions on every meaningful save
- Feature image selection from media library
- SEO metadata editing
- Visibility controls:
  - `public`
  - `members`
  - `paid`
- Support multiple authors, tags, featured flag, canonical URL, excerpt, and custom template selection

### Editorial Workflow
- Draft review flow:
  - `draft -> in_review -> scheduled|published`
  - `draft -> scheduled|published` is allowed when the role permits skipping review
- Role-aware publish permissions
- Timezone-aware scheduling for publish and unpublish
- If scheduled time is in the past, publish immediately
- Audit logging for create, edit, publish, unpublish, delete, restore

### Public Site
- SSR or ISR for public content routes
- Public routes:
  - `/`
  - `/post/[slug]`
  - `/tag/[slug]`
  - `/author/[slug]`
  - `/page/[slug]`
- Minimum viable search by title, excerpt, and tag
- RSS feeds for:
  - whole site
  - tag
  - author

### Membership and Billing
- Email verification
- Password login and magic-link login
- Plans:
  - free
  - paid monthly
  - paid yearly
- Stripe integration:
  - checkout session creation
  - webhook sync
  - failed payment handling
  - retry-aware downgrade behavior
  - billing portal link
- Access control middleware for member-only and paid-only content
- Member self-service:
  - profile
  - billing portal link
  - unsubscribe
  - delete account

### Newsletter
- Create campaign from a post or custom content
- Segment recipients by:
  - all subscribers
  - free members
  - paid members
  - tag or label filters
- Queue sends asynchronously
- Track per-campaign and per-recipient states:
  - queued
  - sent
  - delivered
  - bounced
  - complained
  - unsubscribed
- Require signed unsubscribe links
- Preserve campaign immutability after queueing

### Media Library
- Upload image and file assets
- Validate MIME type and file size
- Extract metadata
- Generate responsive image variants
- Prevent hard delete while an asset is referenced, unless forced by an authorized admin

## Data Model
Use these core tables:

- `users`
- `roles`
- `user_roles`
- `members`
- `member_labels`
- `subscriptions`
- `plans`
- `posts`
- `post_revisions`
- `tags`
- `post_tags`
- `authors`
- `post_authors`
- `media_assets`
- `newsletters`
- `newsletter_recipients`
- `newsletter_deliveries`
- `settings`
- `domains`
- `integrations`
- `webhook_events`
- `audit_logs`
- `sessions`
- `invitations`

### Data Modeling Rules
- Keep posts and pages in the same `posts` table with `type = 'post' | 'page'`.
- Do not store newsletter send state only on the `newsletters` row. Delivery state must also exist per recipient.
- Keep authors as either:
  - a public profile wrapper around `users`, or
  - `users` directly with public author fields
- Include soft-delete columns where appropriate, such as `deleted_at`.
- Include `created_at` and `updated_at` on all major domain tables.
- Use explicit enums for content state, visibility, plan interval, newsletter status, and delivery status.

### Suggested Important Fields
At minimum, support fields like:

- `posts`: `id`, `type`, `status`, `visibility`, `title`, `slug`, `excerpt`, `content_json`, `content_markdown`, `seo_title`, `seo_description`, `canonical_url`, `feature_image_id`, `featured`, `template`, `published_at`, `scheduled_for`, `unpublish_at`, `deleted_at`
- `post_revisions`: `post_id`, revision snapshot fields, editor actor, revision note, created timestamp
- `members`: `user_id`, membership status, verification timestamps, marketing preferences
- `subscriptions`: Stripe customer ID, Stripe subscription ID, plan ID, status, current period end, cancellation state
- `newsletters`: source post ID nullable, custom subject, HTML/text body snapshot, status, queued_at, immutable snapshot fields
- `newsletter_recipients`: campaign ID, subscriber/member reference, target email, segmentation metadata snapshot
- `newsletter_deliveries`: recipient row reference, provider message ID, state transitions, retry counters, timestamps
- `media_assets`: storage key, original filename, mime type, byte size, width, height, alt text, metadata JSON
- `audit_logs`: actor ID, action, resource type, resource ID, diff JSON, request ID, occurred timestamp
- `webhook_events`: provider, external event ID, signature status, processing status, payload hash, received timestamp

## API Requirements
Build typed server APIs for both admin and public traffic.

### Admin API
Support:

- auth, invites, roles
- content CRUD
- revision history
- publish, schedule, unpublish, archive, restore
- tags, authors, and media CRUD
- newsletter create, queue, cancel-if-not-yet-queued, status
- member list, detail, update
- subscription status and billing sync
- settings and integrations management

### Public API
Support:

- posts list/detail
- pages detail
- tags list/detail
- authors list/detail
- member session/status
- newsletter subscribe/unsubscribe
- RSS feed endpoints

### Webhooks
Implement inbound and outbound webhook support for:

- `post.published`
- `member.created`
- `subscription.updated`
- `newsletter.sent`
- `newsletter.failed`

Use signed verification for inbound provider webhooks such as Stripe.

## Rendering and App Structure
Use Next.js App Router. Organize routes approximately like:

- `app/(public)/page.tsx`
- `app/(public)/post/[slug]/page.tsx`
- `app/(public)/tag/[slug]/page.tsx`
- `app/(public)/author/[slug]/page.tsx`
- `app/(public)/page/[slug]/page.tsx`
- `app/(auth)/login/page.tsx`
- `app/(auth)/verify/page.tsx`
- `app/(member)/account/page.tsx`
- `app/(admin)/admin/posts/page.tsx`
- `app/(admin)/admin/posts/[id]/page.tsx`
- `app/(admin)/admin/newsletters/page.tsx`
- `app/api/...`

Prefer:

- Server Components for content reads and dashboard pages
- Route Handlers or Server Actions for mutations
- Cache revalidation after content/admin mutations
- ISR for cacheable public content where safe

## Access Control Rules
Enforce content visibility with server-side guards:

- anonymous users can access only `public`
- authenticated members can access `public` and `members`
- paid members can access `public`, `members`, and `paid`

If a member is downgraded during an active session, gated access must be revoked quickly by checking fresh subscription access state on protected reads and on session refresh boundaries.

## Scheduling and Background Processing
Use background jobs for:

- scheduled publish and unpublish
- newsletter queue fanout
- per-recipient newsletter delivery
- webhook retry/reconciliation
- image variant generation

Worker requirements:

- jobs must be idempotent
- per-recipient delivery must use a unique dedupe key
- partial provider outages must be retryable without duplicate sends
- scheduled posts in the past should publish immediately instead of waiting for the scheduler

## Security Requirements
Implement all of the following:

- RBAC enforced server-side
- CSRF protection for session-authenticated admin routes
- Rate limiting for login, subscribe, and webhook endpoints
- Signed tokens for invite, unsubscribe, password reset, and magic links
- Stripe webhook signature verification
- HTML sanitization for rich content output
- Secure cookies and session rotation
- Password hashing for password-based auth
- Request-scoped audit actor attribution

## Non-Functional Requirements
- Public page p95 under 300ms on warm cache
- Admin list endpoints must be paginated and filterable
- Newsletter sends must be processed in background workers
- No double-send on retry
- Publish and revision writes must be transactional
- Structured logs must include request ID and actor ID

## Edge Cases
Handle these explicitly:

- scheduled post time in the past publishes immediately
- slug collision when restoring archived content
- member downgraded during an active session loses gated access quickly
- Stripe webhooks arrive out of order
- newsletter retry happens after partial provider outage
- media asset delete attempted while asset is referenced by published content
- post is unpublished after a newsletter referencing it is already queued

For the last case, queued newsletters must continue using the immutable campaign snapshot instead of reading live post content.

## Implementation Expectations
Generate a real production-oriented codebase, not a demo. That means:

- typed Prisma schema with migrations
- seed data for roles, plans, and a local dev owner account
- reusable RBAC and policy utilities
- repository/service boundaries for complex flows
- Zod validation schemas for all forms and APIs
- transactional services for publish, revision, and billing sync logic
- background worker setup and queue definitions
- provider abstractions for email and storage
- audit logging hooks on important admin actions
- test factories and deterministic tests

## Suggested Domain Services
Create focused services such as:

- `ContentService`
- `RevisionService`
- `PublishService`
- `SlugService`
- `AccessService`
- `MemberService`
- `SubscriptionService`
- `StripeWebhookService`
- `NewsletterService`
- `NewsletterDeliveryService`
- `MediaService`
- `AuditLogService`

## Suggested Admin UI Areas
Build usable internal screens for:

- dashboard overview
- posts/pages list
- post editor
- revision history
- tags
- authors
- media library
- newsletters and campaign detail
- members
- billing status
- settings and integrations
- audit log viewer

## Testing Requirements
Write tests covering at minimum:

- publish state transitions
- slug uniqueness
- access gating
- webhook verification
- newsletter idempotency
- subscription downgrade behavior

Also include:

- unit tests for domain services
- integration tests for admin and public APIs
- end-to-end tests for the happy path:
  - create post
  - schedule publish
  - publish gated content
  - purchase paid plan
  - access paid content
  - queue newsletter

## Deliverables
Produce:

1. A working application with local development setup
2. Database schema and migrations
3. Seed script
4. Worker process for jobs
5. Test suite
6. Environment variable template
7. README with setup, architecture notes, and deployment steps

## Environment Variables
Expect environment variables like:

- `DATABASE_URL`
- `REDIS_URL`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_FREE`
- `STRIPE_PRICE_MONTHLY`
- `STRIPE_PRICE_YEARLY`
- `APP_URL`
- `SESSION_SECRET`
- `EMAIL_FROM`
- `EMAIL_PROVIDER_API_KEY`
- `S3_BUCKET`
- `S3_REGION`
- `S3_ACCESS_KEY_ID`
- `S3_SECRET_ACCESS_KEY`
- `S3_ENDPOINT`

## Engineering Constraints
- Prefer simple, explicit code over clever abstractions
- Keep domain invariants in services, not only in controllers/forms
- Avoid duplicated authorization logic
- Avoid storing derived access state in too many places unless there is a sync strategy
- Use database constraints and unique indexes where possible
- Do not rely on client-side checks for security-sensitive behavior
- Model newsletter content snapshots explicitly so queued sends are stable

## Definition of Done
The project is done only when all of the following are true:

- staff can create, revise, schedule, publish, and unpublish content
- public site renders posts, pages, tags, and authors correctly
- gated content works for anonymous, free, and paid users
- Stripe subscription lifecycle updates access correctly
- newsletter campaign can be queued and delivered with tracked outcomes
- audit logs exist for important admin actions
- automated tests cover the required edge cases and domain rules

## Build Order
Implement in this order:

1. project bootstrap and database schema
2. auth, sessions, invites, and RBAC
3. content CRUD, revisions, slugs, and publishing workflow
4. public site rendering and access gating
5. membership, plans, Stripe checkout, and webhook sync
6. newsletter campaigns, recipients, delivery tracking, and workers
7. media library and image processing
8. audit logs, settings, integrations, and polish
9. performance tuning, test completion, and deployment docs

## Output Format
When executing this build, provide:

- concise progress updates
- schema and architecture decisions when they affect domain behavior
- code that is runnable locally
- tests alongside the implementation

Do not return only mockups or pseudocode. Build the real application.
