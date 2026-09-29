# Northstar Publish

Northstar Publish is a production-oriented publication platform built with Next.js, React, TypeScript, Prisma, PostgreSQL, Stripe, and BullMQ. It is designed for content teams that need one system for editorial workflow, gated membership content, and newsletter delivery.

## What is included

- Unified content model for posts and pages with a `type` enum
- State-driven publishing: `draft`, `in_review`, `scheduled`, `published`, `archived`
- Public site routes for home, posts, pages, tags, authors, and RSS
- Admin routes for post editing and newsletter campaign management
- Member account route with subscription-aware access state
- Session-based auth with password login and magic-link support
- Newsletter queueing with immutable campaign snapshots and per-recipient dedupe keys
- Prisma schema, seed script, and generated initial SQL migration
- Unit tests covering publish transitions, slug uniqueness, access gating, webhook signature validation, newsletter idempotency, and downgrade behavior
- Demo fallback data when `DATABASE_URL` is not configured

## Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Prisma + PostgreSQL
- BullMQ + Redis
- Stripe
- Vitest

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Create your environment file:

```bash
copy .env.example .env
```

3. If you have PostgreSQL available, run:

```bash
npm run db:push
npm run db:seed
```

4. Start the app:

```bash
npm run dev
```

5. Optional: start the worker in a second terminal when Redis is configured:

```bash
npm run worker
```

## Demo credentials

When no database is configured, the app falls back to demo data and a development login:

- Email: `owner@example.com`
- Password: `owner-demo-password`

## Useful scripts

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm test`
- `npm run db:push`
- `npm run db:migrate:dev`
- `npm run db:seed`
- `npm run db:migrate:diff`
- `npm run worker`

## Important paths

- `prisma/schema.prisma`: primary data model
- `prisma/migrations/0001_init/migration.sql`: generated baseline SQL
- `src/app`: public pages, admin pages, and route handlers
- `src/server`: auth, content, newsletters, queues, subscriptions, and webhook services
- `tests/domain-rules.test.ts`: domain rule coverage
- `publication-platform-build-prompt.md`: original product build brief

## Current implementation notes

- The email provider and object storage layers are intentionally abstracted and stubbed for local development.
- Stripe webhook handling and subscription sync scaffolding are in place, but full billing portal and checkout UI wiring still depend on live Stripe configuration.
- Rich text currently centers on a Markdown-first editing flow with server-side block snapshot generation.
- The leftover `temp-app/` folder from bootstrap is ignored and can be deleted safely.
