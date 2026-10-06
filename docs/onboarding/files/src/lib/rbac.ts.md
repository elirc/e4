# What This File Is For
This file holds reusable role-based access control helpers.

# Why This File Matters
It teaches how a small set of composable permission predicates can keep route and service code readable. Even though the file is short, it influences many trust decisions.

# Key Exports / Main Units
- `hasAnyRole(...)`: generic role membership check.
- `canPublish(...)`: publishing permission.
- `canEditAnyContent(...)`: broad editing permission.
- `canEditOwnContent(...)`: broader editing predicate that includes author/contributor.
- `isOwner(...)`: owner-only check.
- `isStaff(...)`: staff access check.

# How It Works
Observed from code:
- Each predicate is just a thin wrapper over `hasAnyRole`.
- The role lists are hard-coded in the helper, not read dynamically from config.
- Only `canPublish` (in `src/server/content/service.ts:310`) and `isStaff` (in `requireStaffUser`, `src/server/auth/service.ts:173`) are called by application code. `canEditAnyContent`, `canEditOwnContent` and `isOwner` have no callers, so no ownership rule is enforced on edits today.

# How It Connects To Other Files
- Used by `src/server/auth/service.ts`.
- Used by `src/server/content/service.ts`.
- Indirectly shapes protected pages and actions.

# Important Design Choices
- Centralized named predicates:
  better than sprinkling raw role arrays across the app.
- Hard-coded role groupings:
  simple, but changes require careful review everywhere those semantics matter.

# Things A Junior Dev Should Notice
- Authorization helpers should express intent, not only mechanism.
- `canEditOwnContent` exists, but the current content service does not appear to use ownership-aware editing rules deeply yet.

# Code Review Lens
Check:
- whether new role logic belongs in a named predicate
- whether route and service checks use the same semantics

Subtle bugs:
- changing a role grouping here and unintentionally widening access in several features at once

# Common Change Scenarios
- Add a new staff role:
  inspect every predicate here plus route guards and UI affordances.
- Tighten publishing permissions:
  inspect save paths and admin surfaces.

# Suggested Exercises
- List which helpers are used in the auth service vs content service.
- Identify one place where ownership-aware rules might need more implementation work.
