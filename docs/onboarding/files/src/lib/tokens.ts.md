# What This File Is For
This file is a focused token utility module. It signs and verifies tokens and hashes raw tokens before storing them.

# Why This File Matters
It teaches a valuable boundary rule: cryptographic token handling should live in one place, not be improvised throughout routes and services.

# Key Exports / Main Units
- `hashToken(...)`: hashes token strings for safer storage.
- `signToken(...)`: signs a token payload with an expiry.
- `verifyToken(...)`: verifies and decodes a signed token.

# How It Works
Observed from code:
- The secret comes from `SESSION_SECRET`.
- Tokens are signed with `HS256`.
- Verification returns payload data typed at the call site.
- Raw tokens can be hashed before they are persisted in the `sessions` table. `issueSessionToken` writes that hash, but `getSessionUser` never reads it back, so the table cannot be used to revoke a session.
- `SESSION_SECRET` falls back to the literal `"dev-session-secret-change-me"` (`src/lib/env.ts:13`, and again in the parse-failure fallback at lines 29-36). Nothing refuses to run in production with that default.
- The same secret signs session, magic-link and unsubscribe tokens; each consumer must check the `purpose` claim (the magic-link and unsubscribe routes do).

# How It Connects To Other Files
- Used heavily by `src/server/auth/service.ts`.
- Used by unsubscribe and magic-link routes.
- Depends on environment loading from `src/lib/env.ts`.

# Important Design Choices
- Centralized token handling:
  reduces the risk of mismatched signing and verification logic.
- Token hashing helper:
  shows awareness that stored token material should be treated carefully.

# Things A Junior Dev Should Notice
- TypeScript generics on `verifyToken` do not replace runtime validation of the payload shape.
- If the secret changes, every existing token becomes invalid.
- A signed token is only as trustworthy as the code that decides what claims go into it.

# Code Review Lens
Check:
- expiry handling
- secret source
- whether callers validate purpose-sensitive claims like `purpose`

Subtle bugs:
- trusting a verified token without checking whether it is the right kind of token
- changing token payload structure without updating callers

# Common Change Scenarios
- Add a new signed link type:
  inspect all routes that verify tokens and make sure `purpose` is enforced.
- Change session claims:
  inspect both encode and decode call sites.

# Suggested Exercises
- Find two different token use cases in the repo and compare their claim shapes.
- Explain why `verifyToken<T>()` is helpful but not sufficient by itself.
