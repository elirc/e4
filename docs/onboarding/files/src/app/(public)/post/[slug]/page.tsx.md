# What This File Is For
This is the public post-detail page. It is a server-rendered route entry point for one of the app's most important user flows.

# Why This File Matters
It teaches an essential architectural lesson: access control is enforced on reads, not just on admin writes. It is one of the best files for learning how UI composition and domain policy meet.

# Key Exports / Main Units
- default `PostPage(...)`:
  loads slug + session, fetches the post, checks access, and renders either content or a gate.

# How It Works
Observed from code:
- It fetches the post by slug through the content service.
- It calls `canAccessPost`.
- If the post is missing, it calls `notFound()`.
- If access is denied, it renders a gated-content prompt instead of the content body.

The important branch is not about styling; it is about trusted server-side gating.

# How It Connects To Other Files
- Uses `src/server/content/service.ts` for lookup and access logic.
- Uses `src/server/auth/service.ts` for session state.
- Uses `src/components/markdown-content.tsx` to render content.

# Important Design Choices
- Access check happens in the page after fetching the post:
  simple and readable.
- Content rendering and gating are both server decisions:
  stronger than client-only hiding.

# Things A Junior Dev Should Notice
- This page trusts the service layer for content lookup but still makes the final render decision.
- There is a similar access boundary in the JSON API route; both should stay aligned.
- If you add a new visibility mode, this file probably needs attention.

# Code Review Lens
Focus on:
- 404 vs 403-like behavior
- whether gated content is fully withheld
- whether session assumptions match auth service behavior

Subtle bugs:
- rendering excerpts or metadata that should maybe also be gated
- changing page behavior without updating the equivalent API path

# Common Change Scenarios
- Add richer gated preview behavior:
  inspect access policy and API parity.
- Change post content rendering:
  inspect markdown renderer and content service output shape.

# Suggested Exercises
- Compare this file with `src/app/api/posts/[slug]/route.ts`.
- Explain what data is still visible when access is denied and whether that seems intentional.

# Observed Facts vs Inference
Observed from code:
- The page loads a post by slug and conditionally renders the body based on `canAccessPost`.

Inference / likely intent:
- The codebase wants public HTML and public JSON reads to use the same access rules.

