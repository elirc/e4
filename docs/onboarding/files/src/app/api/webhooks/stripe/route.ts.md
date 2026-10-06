# What This File Is For
This is the HTTP entry point for Stripe webhooks. It is a controller/boundary file for external billing events.

# Why This File Matters
It teaches how the repo handles external input that should not be trusted by default. It is also a clean example of a route that mainly validates transport concerns and delegates processing.

# Key Exports / Main Units
- `POST(request)`: reads the raw request body, checks the Stripe signature header, verifies the event, and passes it to the Stripe service.

# How It Works
Observed from code:
- The route expects the `stripe-signature` header.
- It reads the body as raw text, not parsed JSON.
- It delegates verification and event processing to `src/server/webhooks/stripe.ts`.
- It returns 400 on missing signature or on *any* thrown error, including database failures inside `processStripeEvent`, and echoes the error message (lines 17-21). Internal failures should be 5xx so the sender retries.
- No event ID is recorded, although `prisma/schema.prisma` defines a `WebhookEvent` model with `@@unique([provider, externalId])` for exactly that purpose.

# How It Connects To Other Files
- Uses `verifyStripeWebhook` and `processStripeEvent`.
- Indirectly affects subscription records and therefore paid access.

# Important Design Choices
- Uses raw request text:
  correct for signature verification, since parsed JSON can break signature matching.
- Keeps the route thin:
  good separation between HTTP concerns and business/integration logic.

# Things A Junior Dev Should Notice
- Webhook routes often need different request handling than ordinary JSON routes.
- A route like this should be reviewed as security-sensitive even if it looks short.

# Code Review Lens
Check:
- raw-body handling
- signature requirement
- whether errors leak too much or too little
- whether processing is safe to retry

Subtle bugs:
- switching to `request.json()` and accidentally breaking signature verification
- swallowing processing failures and claiming success

# Common Change Scenarios
- Add event persistence or observability:
  inspect the webhook service and schema together.
- Support more Stripe event types:
  keep the route thin and extend the service instead.

# Suggested Exercises
- Explain why this route reads `request.text()` instead of `request.json()`.
- Trace the effect of a `customer.subscription.updated` event from here to paid access logic.
