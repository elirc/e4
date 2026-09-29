# What This File Is For
This file is the Stripe webhook integration service. It verifies Stripe events and translates some of them into subscription updates in the local database.

# Why This File Matters
This file matters because it sits at a trust boundary. It teaches how external provider state enters the app and how provider-specific statuses are mapped into local domain statuses.

# Key Exports / Main Units
- `stripe`: configured Stripe client when credentials exist.
- `verifyStripeWebhook(...)`: verifies event signatures.
- `processStripeEvent(...)`: applies supported Stripe subscription updates locally.

# How It Works
Observed from code:
- Verification fails fast if Stripe is not configured.
- Only a narrow set of event types is processed.
- Subscription status is mapped from Stripe's vocabulary into the app's own status values.
- Updates are done via `prisma.subscription.updateMany(...)`.

This means the file is not a full webhook event bus. It is a focused adapter for a small subset of billing events.

# How It Connects To Other Files
- Called by `src/app/api/webhooks/stripe/route.ts`.
- Writes to the schema defined in `prisma/schema.prisma`.
- Influences paid access behavior used by auth and content gating.

# Important Design Choices
- Narrow event support:
  simpler and safer than pretending to support every Stripe event.
- Explicit status mapping:
  good because provider status names should not leak everywhere.

# Things A Junior Dev Should Notice
- External systems rarely match your internal domain exactly. Mapping is part of the job.
- Webhook code should be reviewed with more skepticism than internal-only code.
- `updateMany` is convenient, but you should ask whether multiple matches are really expected.

# Code Review Lens
Check:
- signature verification
- supported event coverage
- correctness of status mapping
- handling of out-of-order or duplicate events

Subtle bugs:
- mapping an unknown provider status to an unsafe default
- updating subscription state without preserving newer truth

# Common Change Scenarios
- Support new Stripe events:
  inspect downstream subscription assumptions, tests, and observability.
- Change subscription status mapping:
  inspect auth and content access logic, not just billing code.

# Suggested Exercises
- List the internal fields affected by Stripe updates.
- Explain one risk of assuming webhook events arrive in order.

# Observed Facts vs Inference
Observed from code:
- This file verifies Stripe signatures and updates local subscriptions for certain subscription events.

Inference / likely intent:
- Billing support is still partial; this adapter looks like a foundation rather than a complete billing subsystem.

