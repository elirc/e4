# What This File Is For
This is the central authentication and session service. It is a domain service that translates users, roles, subscriptions, and signed cookies into a consistent server-side session shape.

# Why This File Matters
This file matters because many trust decisions flow through it. It teaches how auth state is assembled, how paid access is derived, and where redirects happen for protected routes.

# Key Exports / Main Units
- `SessionUser`: the in-app session shape trusted by routes and pages.
- `authenticateWithPassword(...)`: validates password login.
- `issueSessionToken(...)`: creates a signed token and optionally stores a session row.
- `getSessionUser()`: reconstructs session state from the cookie.
- `requireSessionUser()`: redirects if no session exists.
- `requireStaffUser()`: redirects if the session is not staff.
- `createMagicLink(...)`: generates a signed magic-link URL.

# How It Works
The service has two data sources:
- Prisma-backed lookups when a database is configured
- demo fallback values from `src/server/dev-store.ts`

Important control flow:
- Password auth loads the user, roles, member, subscription, and plan.
- Paid access is derived from subscription status plus non-free plan interval.
- Session tokens carry a compact representation of identity, roles, and paid state.
- Route and page guards use `requireSessionUser` or `requireStaffUser` instead of repeating checks.

Observed from code:
- The JWT-like signed token stores role and paid-access state directly, valid for 14 days (lines 110-121).
- Session rows are stored only in database-backed mode (lines 123-131), and `getSessionUser` (lines 136-158) never consults them: it trusts the signed payload. Logout only clears the cookie, and role or subscription changes do not reach an existing session until it expires.
- Paid access is computed here (and in `src/server/members/service.ts`) from `plan.interval !== "free"`; the tested helper `memberHasPaidAccess` in `src/server/subscriptions/service.ts` uses `planCode` instead and is not called by production code.
- In dev mode, password login accepts only `owner@example.com` / `owner-demo-password` (lines 70-76).
- Magic-link creation requires the user to already exist.

# How It Connects To Other Files
- Uses token helpers in `src/lib/tokens.ts`.
- Uses role checks in `src/lib/rbac.ts`.
- Is called by auth route handlers and many protected pages.
- Depends on Prisma client and the schema's user/member/subscription relations.

# Important Design Choices
- Centralized session construction:
  good for consistency across pages and routes.
- Derived `isPaid` field:
  simple for callers, but easy to drift if rules change in only one place.
- Redirecting guard helpers:
  convenient in Next.js pages, but it mixes auth policy with navigation behavior.

# Things A Junior Dev Should Notice
- Session payload shape is duplicated in encode and decode paths. Those must stay aligned.
- `isPaid` is a derived convenience flag, not the source of truth.
- Demo mode and database mode both need maintenance.
- `requireStaffUser` depends on `isStaff`, so role changes can break protected surfaces in many places.

# Code Review Lens
Reviewers should focus on:
- token contents and decoding symmetry
- role correctness
- how paid access is computed
- whether protected routes are using these helpers consistently

Subtle risks:
- changing one field in the token payload and forgetting the corresponding decode logic
- granting a role in one path but not another
- redirect behavior hiding an authorization bug during manual testing

# Common Change Scenarios
- Add more session fields:
  inspect `issueSessionToken`, `getSessionUser`, and every caller that assumes the old shape.
- Change paid-access rules:
  inspect this file, `src/lib/access.ts`, content gating, and member pages.
- Add invite-based onboarding:
  inspect magic-link logic and session issuance.

# Suggested Exercises
- Trace where `isPaid` comes from and list every place that trusts it.
- Explain why this file needs both database mode and demo mode.
- Propose one safer way to avoid drift between token encode and decode logic.
