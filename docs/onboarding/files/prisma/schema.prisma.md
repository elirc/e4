# What This File Is For
This is the main data model for the application. It is a schema file, not executable app logic, but it strongly shapes almost every part of the runtime.

# Why This File Matters
This file teaches the domain language of the system. If a junior developer understands this file, they will understand the nouns and relationships that most services and routes are built around.

# Key Exports / Main Units
- `enum RoleKey`: the platform role vocabulary.
- `enum PostStatus`: the editorial workflow state machine vocabulary.
- `enum PostVisibility`: the access-gating vocabulary.
- `model Post`: unified content model for posts and pages.
- `model PostRevision`: historical snapshots of content changes.
- `model Newsletter`, `NewsletterRecipient`, `NewsletterDelivery`: the newsletter fanout model.
- `model Session`: persisted session metadata.
- `model AuditLog`: admin-action audit trail.

# How It Works
The file combines:
- enums for stable domain concepts
- tables for durable state
- relations for ownership and lookup patterns
- unique constraints and indexes for correctness and performance

Observed from code:
- Posts and pages are intentionally combined in `Post` and separated by `PostType`.
- Membership and subscription are different tables.
- Subscribers are separate from members.
- Newsletter delivery is modeled at per-recipient granularity.
- Sessions, invitations, and audit logs are first-class persisted concepts.

The schema is also where important invariants become harder to violate, such as unique slugs, unique user-role pairs, and unique delivery dedupe keys.

# How It Connects To Other Files
- Read and written by Prisma calls across `src/server/*`.
- Seeded by `prisma/seed.ts`.
- Assumed by services like `src/server/content/service.ts` and `src/server/newsletters/service.ts`.
- Used indirectly by page routes and API routes through those services.

# Important Design Choices
- Unified `Post` model:
  Likely chosen to avoid duplicated logic for posts vs pages.
- Separate `Member` and `Subscriber` concepts:
  Good domain choice because authentication and email audience membership are not the same thing.
- Newsletter split into campaign, recipient, and delivery:
  Strong choice for retry safety and observability.
- Audit and session tables:
  Suggest the author wants operational traceability, not just feature completeness.

# Things A Junior Dev Should Notice
- A lot of the application's "why" is encoded here, not just its storage.
- Some tables look simple until you see how they enforce business concepts. `Subscription`, `PostRevision`, and `NewsletterDelivery` are good examples.
- If you change relations or nullability here, you may break service assumptions in many files at once.

# Code Review Lens
Focus on:
- whether the schema matches the real domain
- whether uniqueness constraints back up code assumptions
- whether new relations create hidden write obligations
- whether indexes match important read paths

Easy-to-miss risks:
- adding fields that duplicate derived state without a sync strategy
- weakening constraints that services depend on for correctness

# Common Change Scenarios
- Add a new post visibility mode:
  Inspect `src/lib/access.ts`, page-level gating, API gating, tests, and admin forms.
- Add newsletter delivery states:
  Inspect worker logic, queueing code, UI status rendering, and tests.
- Change user-role or membership behavior:
  Inspect auth service, RBAC helper, and any protected routes.

# Suggested Exercises
- Find three schema choices that reduce duplication in the service layer.
- Trace how `NewsletterDelivery` supports retry-safe sending.
- Identify one place where a database constraint protects against a bug the UI cannot prevent.

# Observed Facts vs Inference
Observed from code:
- Posts and pages share one table.
- Subscribers and members are separate models.
- Newsletter delivery has per-recipient state.

Inference / likely intent:
- The schema is optimized more for clear domain modeling than for maximal normalization purity.
- The author expects the schema to be a teaching artifact, not just a persistence implementation detail.

