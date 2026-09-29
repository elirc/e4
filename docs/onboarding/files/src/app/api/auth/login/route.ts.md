# What This File Is For
This is the password login API route. It is an HTTP entry point for creating a session cookie from user credentials.

# Why This File Matters
It shows the repo's preferred API-route pattern clearly: validate input, call a service, return JSON, set cookies at the boundary.

# Key Exports / Main Units
- `POST(request)`: handles login.
- local `schema`: validates the expected JSON payload.

# How It Works
Observed from code:
- The route parses JSON, then `safeParse`s with Zod.
- It calls `authenticateWithPassword`.
- If auth succeeds, it calls `issueSessionToken`.
- It sets the session cookie on the response.

# How It Connects To Other Files
- Called by `src/components/login-form.tsx`.
- Uses `src/server/auth/service.ts`.
- Uses `SESSION_COOKIE` from constants.

# Important Design Choices
- Cookie writing happens here, not in the auth service:
  that keeps HTTP concerns at the route boundary.
- Uses JSON rather than a form-post action:
  likely because the login form is a small client component.

# Things A Junior Dev Should Notice
- Services decide identity truth; routes decide HTTP response details.
- `safeParse` lets the route return a clean 400 instead of throwing.

# Code Review Lens
Check:
- validation
- cookie flags
- error status codes
- whether any auth logic is duplicating service behavior

Subtle bugs:
- accidentally returning too much information about why login failed
- changing cookie options in a way that weakens security or breaks auth in production

# Common Change Scenarios
- Add rate limiting:
  this route is a likely boundary for it.
- Add more response metadata after login:
  inspect the client login form and any redirect assumptions.

# Suggested Exercises
- Trace the login flow from this route back to the form and forward to a protected page.
- Explain why cookie setting belongs here instead of inside `authenticateWithPassword`.

# Observed Facts vs Inference
Observed from code:
- This route validates credentials, authenticates via the auth service, issues a session token, and sets the session cookie.

Inference / likely intent:
- The route is deliberately minimal to keep auth policy centralized elsewhere.

