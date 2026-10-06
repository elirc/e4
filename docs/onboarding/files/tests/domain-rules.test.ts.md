# What This File Is For
This file is the main unit test suite for the domain rules. It is a test file that checks small but important invariants directly.

# Why This File Matters
This file matters because it reveals what the author considered risky enough to lock down with tests. For a junior developer, tests are one of the best ways to learn "what must never break."

# Key Exports / Main Units
- publish transition tests
- slug uniqueness test
- access gating tests
- webhook signature verification test
- newsletter idempotency test
- subscription downgrade test

# How It Works
Observed from code:
- Seven Vitest tests in six `describe` blocks, run by `npm test` (needs `npm install`).
- A second suite, `tests/runtime-newsletter-state.test.mjs` (4 tests), runs the real newsletter service through `tests/helpers/load-typescript.mjs` with no install: `node --experimental-vm-modules --test tests/runtime-newsletter-state.test.mjs`. Vitest does not run it (`vitest.config.ts` includes only `*.test.ts`).
- Two of the helpers tested here are not used by production code: `memberHasPaidAccess` (session code computes paid access separately) and `verifyWebhookSignature` (the Stripe route uses the Stripe SDK).
- The tests focus on pure helpers and small rule functions.
- They do not try to spin up the full app.
- The coverage centers on correctness of domain rules rather than UI rendering.

# How It Connects To Other Files
- Exercises helpers from:
  - `src/lib/access.ts`
  - `src/lib/content-state.ts`
  - `src/lib/slug.ts`
  - `src/server/newsletters/idempotency.ts`
  - `src/server/subscriptions/service.ts`
  - `src/server/webhooks/request-signature.ts`

# Important Design Choices
- Unit-level focus:
  fast and stable, though it leaves some integration risk uncovered.
- Domain-rule emphasis:
  a good sign that correctness is being defined at the rule layer.

# Things A Junior Dev Should Notice
- These tests tell you which rules are worth extracting into small pure functions.
- Passing tests here does not prove that every route remembers to call those helpers.

# Code Review Lens
Ask:
- what critical rule changed?
- is there a new branch that should get a test here?
- is integration coverage still missing somewhere more important?

Subtle bugs:
- helper test still passes, but a service or route bypasses the helper

# Common Change Scenarios
- Add new publish states:
  update tests here first or alongside the code.
- Change paid-access rules:
  update both helper tests and any route/service tests that depend on them.

# Suggested Exercises
- Identify one important rule that is tested here but still needs higher-level integration coverage.
- Add a test idea for demo-mode vs database-mode parity.
