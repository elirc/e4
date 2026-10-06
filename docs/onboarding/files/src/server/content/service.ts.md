# What This File Is For
This is the main content domain service. It is responsible for reading public/admin content, enforcing content-related rules, and writing posts in a way that preserves revisions and audit history.

# Why This File Matters
This is one of the most important files in the repo. It teaches how the codebase wants business logic to be written: normalize input, enforce invariants, branch between demo and database behavior, and keep routes relatively thin.

# Key Exports / Main Units
- `PublicPost`: normalized read shape used by pages and APIs.
- `listPublicPosts(...)`: public read query with filters.
- `getPostBySlug(...)`: public detail lookup.
- `listAdminPosts()`: admin-oriented list query.
- `getAdminPostById(...)`: admin detail lookup including revisions.
- `listRevisions(...)`: revision history lookup.
- `canAccessPost(...)`: access check for content reads.
- `savePost(...)`: the main write path for content changes.

# How It Works
The file does three major jobs:

1. Read shaping
- Queries Prisma or demo data
- Maps database-heavy objects into simpler `PublicPost` objects

2. Policy enforcement
- Uses `createSlug` and `ensureUniqueSlug`
- Uses `canPublish`
- Uses `canTransitionPostState`
- Uses `resolveScheduledStatus`
- Uses `canAccessVisibility`

3. Coordinated writes
- Upserts the post
- Creates a revision
- Records an audit log
- Uses a transaction in database-backed mode

Observed from code:
- Public and admin reads are separated, but still live in one service.
- Revision creation is part of the save path, not a separate optional operation.
- Demo mode and database mode differ in ways that matter:
  - `getPostBySlug` filters `status: "published"` only in database mode (line 220); the dev branch (lines 210-213) returns drafts too.
  - On every save of a published post, dev mode resets `publishedAt` to now (line 337); database mode keeps the original (line 416).
- The publish permission check (line 310) looks at `input.status`. The stored status comes later from `resolveScheduledStatus` (lines 320 and 392), which turns a past-dated `scheduled` into `published`, so a user without `canPublish` can still end up publishing.
- `savePost` never checks who owns the post being edited; `canEditOwnContent` / `canEditAnyContent` from `src/lib/rbac.ts` are not called anywhere.
- In database mode the slug collision check (lines 374-385) runs before the transaction opens (line 387), so two concurrent saves can both pick the same slug and the second fails on the `@unique` constraint.

# How It Connects To Other Files
- Called by home page, post page, admin pages, and API routes.
- Depends on:
  - `src/lib/access.ts`
  - `src/lib/content-state.ts`
  - `src/lib/rbac.ts`
  - `src/lib/slug.ts`
  - `src/server/audit/service.ts`
  - `src/server/dev-store.ts`

# Important Design Choices
- One service owns most content rules:
  simpler for correctness, though it makes the file large.
- Explicit mapping functions:
  useful because UI/API consumers should not depend on raw Prisma shapes.
- Transactional write path:
  appropriate because post state, revision history, and audit trail must stay aligned.
- Demo/database branching inside the same service:
  convenient, but adds cognitive load and drift risk.

# Things A Junior Dev Should Notice
- This file is where "save post" becomes a business process rather than a raw database update.
- The type differences between demo data and Prisma data are real; this file actively smooths them out.
- `resolveScheduledStatus` means "scheduled" is not just a literal form value.
- Slug uniqueness is partly handled in code and should be thought about together with database constraints.

# Code Review Lens
Focus on:
- state transition correctness
- whether access checks happen on every read path that needs them
- write consistency between post, revision, and audit records
- demo-mode parity

Subtle bugs:
- forgetting to exclude the current post when checking slug collisions
- allowing a publish transition for roles that should not have it
- returning a different shape from one read path than another

# Common Change Scenarios
- Add new post metadata:
  inspect read mappers, admin forms, save input types, revision snapshots, and UI rendering.
- Change publish workflow:
  inspect `src/lib/content-state.ts`, admin forms, tests, and any page logic that assumes current states.
- Add author/tag editing:
  inspect both read includes and write behavior, not just one side.

# Suggested Exercises
- Trace one save from form submission to audit log creation.
- Identify which rules are enforced here vs in helper files.
- Suggest one refactor that could shrink this file without scattering domain logic.
