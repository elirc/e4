# What This File Is For
This is the JSON API route for fetching one post by slug. It is an API/controller file for public content access.

# Why This File Matters
It is important because it mirrors the public post page's access rules. It teaches that the same business rule must be applied across multiple delivery formats.

# Key Exports / Main Units
- `GET(...)`: loads one post and either returns JSON, 404, or 403.

# How It Works
Observed from code:
- Loads params and session together.
- Fetches the post through the content service.
- Returns 404 if missing.
- Returns 403 if access is denied.
- Returns `{ post }` JSON if allowed.

# How It Connects To Other Files
- Uses `getSessionUser` from auth service.
- Uses `getPostBySlug` and `canAccessPost` from content service.
- Closely related to `src/app/(public)/post/[slug]/page.tsx`.

# Important Design Choices
- Delegates to the same content service as the page:
  good for keeping HTML and JSON behavior aligned.
- Explicit 403 response:
  useful contrast with page rendering, which shows a gating UI instead of a raw status page.

# Things A Junior Dev Should Notice
- This route is a good place to compare transport behavior vs domain behavior.
- The domain rule is the same as the page's rule, but the response style is different because the caller is different.

# Code Review Lens
Check:
- access parity with the page route
- response shape stability
- missing validation or auth drift

Subtle bugs:
- returning more metadata than the page path would reveal
- accidentally loosening access here while tightening it in HTML, or vice versa

# Common Change Scenarios
- Add more post fields to the API:
  inspect whether any of them should remain gated or normalized first.
- Add caching:
  inspect whether session-sensitive access makes caching trickier.

# Suggested Exercises
- Compare the branches in this route with the public post page.
- Decide whether excerpt visibility should always match body visibility.

# Observed Facts vs Inference
Observed from code:
- This route fetches a post by slug and enforces access before returning JSON.

Inference / likely intent:
- The codebase treats API and page reads as two transports over the same domain policy.

