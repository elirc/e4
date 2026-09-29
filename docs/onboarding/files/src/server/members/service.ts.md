# What This File Is For
This file loads member-facing profile and subscription information. It is a small read-oriented service.

# Why This File Matters
It is simple, but it is a good example of how the repo derives UI-facing membership state from deeper relational data.

# Key Exports / Main Units
- `getMemberProfile(...)`: returns a flattened member/account profile for the current session.

# How It Works
Observed from code:
- Uses demo data when the database is not configured.
- In database mode, loads user, roles, member, subscription, and plan.
- Returns a compact shape with:
  - email
  - name
  - roles
  - planCode
  - subscriptionStatus
  - `isPaid`

# How It Connects To Other Files
- Called by `src/app/(member)/account/page.tsx`.
- Depends on auth-derived session identity.
- Uses the same subscription logic pattern seen in the auth service.

# Important Design Choices
- Flattens relational data into UI-ready data:
  good for keeping page components simple.
- Recomputes `isPaid`:
  convenient, but another place where paid-access rules can drift if centralized poorly.

# Things A Junior Dev Should Notice
- The same rule can appear in multiple services if the repo does not yet have one dedicated subscription policy module.
- Small files can still be important if they define what the UI is allowed to assume.

# Code Review Lens
Check:
- whether returned account state matches auth/service expectations
- whether paid-access derivation stays aligned with the rest of the app

Subtle bugs:
- account page showing stale or inconsistent paid status compared with protected content checks

# Common Change Scenarios
- Add billing-portal metadata:
  inspect account page and Stripe integration files.
- Centralize paid-status derivation:
  inspect this file and auth service together.

# Suggested Exercises
- Compare how this file derives `isPaid` with how auth service derives it.
- Decide whether that duplication should remain or be refactored.

# Observed Facts vs Inference
Observed from code:
- This service loads member/account information and computes a flattened profile shape for the account page.

Inference / likely intent:
- The repo prefers pages to render simple, already-shaped account objects rather than relational records.

