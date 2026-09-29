# What This File Is For
This file is a tiny access-policy helper. It is a policy file, not a UI helper.

# Why This File Matters
Its size is misleading. It encodes one of the system's most important invariants: who can read which visibility level.

# Key Exports / Main Units
- `Visibility`: allowed visibility values.
- `AccessContext`: minimal caller context for a decision.
- `canAccessVisibility(...)`: returns whether the caller can see the content.

# How It Works
Observed from code:
- `public` is always accessible.
- `members` requires authentication.
- `paid` requires authentication plus paid membership.

It is intentionally simple and explicit.

# How It Connects To Other Files
- Used by `src/server/content/service.ts`.
- Affects both page rendering and JSON API behavior.

# Important Design Choices
- Small pure function:
  easy to test and easy to reuse.
- Depends only on minimal context:
  avoids dragging session or database details into callers that only need a decision.

# Things A Junior Dev Should Notice
- Policy files like this are excellent places for shared rules.
- If access logic is copied instead of reused, drift becomes likely.

# Code Review Lens
Focus on:
- whether new visibility modes are handled everywhere
- whether callers are actually using this helper

Subtle bugs:
- adding a new visibility enum value in the schema and forgetting this file

# Common Change Scenarios
- Add a new access tier:
  inspect schema, forms, pages, APIs, and tests.
- Change paid-access definition:
  inspect auth/session derivation as well as this helper.

# Suggested Exercises
- Find every file that relies on this helper.
- Explain why this policy belongs in a helper instead of a page component.

# Observed Facts vs Inference
Observed from code:
- This helper decides content visibility based on authentication and paid state.

Inference / likely intent:
- The repo wants access logic to stay tiny, pure, and reusable.

