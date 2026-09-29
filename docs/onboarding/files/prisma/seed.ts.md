# What This File Is For
This file seeds the database with enough data to make the app usable in development. It is a setup script and a concrete example of how the schema is supposed to be populated.

# Why This File Matters
This file is valuable because it shows the "minimum healthy world" the rest of the app assumes. For a junior developer, it is often easier to understand the domain by seeing one real example inserted end to end.

# Key Exports / Main Units
- `main()`: orchestrates all seed writes.
- `prisma.role.upsert(...)`: creates the role catalog.
- `prisma.plan.upsert(...)`: creates subscription plans.
- user/member/subscription/author/post creation calls:
  show how several tables combine to represent one real staff user and one real post.

# How It Works
The script:
1. creates roles
2. creates plans
3. creates an owner user with a password hash
4. connects that user to a member record and a subscription
5. creates an author profile
6. creates a tag and a published post
7. attaches author and tag relations
8. creates an initial revision
9. creates a subscriber

Observed from code:
- The seed uses `upsert` heavily, which makes rerunning safer.
- The seeded user is both staff and a member-related entity.
- A revision is created explicitly, not implicitly.

# How It Connects To Other Files
- Depends on `prisma/schema.prisma`.
- Produces data consumed by pages and services that use Prisma.
- Mirrors some concepts also represented in `src/server/demo-data.ts` and `src/server/dev-store.ts`.

# Important Design Choices
- `upsert` over raw create:
  reduces local setup friction.
- Seeds a realistic cross-table example instead of only lookup tables:
  good for onboarding and manual testing.
- Creates a revision after post creation:
  reinforces that revision history is part of the domain, not optional garnish.

# Things A Junior Dev Should Notice
- The seed is not just fixtures. It is also documentation of expected relationships.
- Password hashing is done here, which reminds you that auth-sensitive fields should be stored in their final secure form.
- If this script becomes hard to maintain, the domain model may be getting too awkward.

# Code Review Lens
Look for:
- whether the seed still matches the schema
- whether it creates enough connected data to exercise important flows
- whether rerunning is safe

Subtle bugs:
- schema change compiles, but seed silently becomes stale
- seed creates data that violates assumptions in UI or services

# Common Change Scenarios
- Add a new required schema field:
  inspect seed immediately, not as an afterthought.
- Add a new platform role or plan:
  inspect auth, RBAC, and any UI that assumes a fixed list.
- Add a new invariant around posts:
  inspect both the seed and the content service.

# Suggested Exercises
- Explain why the owner user is represented in several related tables.
- Add one additional seed post mentally and list the tables it should touch.
- Identify one seed value that likely exists mainly to support local onboarding.

# Observed Facts vs Inference
Observed from code:
- The seed creates roles, plans, one owner user, one member, one subscription, one author, one post, one revision, and one subscriber.

Inference / likely intent:
- The seed is meant to support both manual exploration and sanity-checking of the major flows.

