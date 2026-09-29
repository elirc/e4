# What This File Is For
This file contains server actions for admin post mutations. It is an action-boundary file between form submission and domain service logic.

# Why This File Matters
It is a strong teaching example of what this repo expects at a mutation boundary: validate input, enforce auth, call a service, then revalidate and redirect.

# Key Exports / Main Units
- `savePostAction(...)`: validates form data, checks staff auth, saves the post, revalidates pages, and redirects to the editor.

# How It Works
Observed from code:
- Uses Zod to parse the raw `FormData`.
- Converts `scheduledFor` into a `Date | null`.
- Calls `requireStaffUser()` before the write.
- Delegates the real business logic to `savePost(...)`.
- Revalidates relevant paths after mutation.

# How It Connects To Other Files
- Called by `src/components/post-editor-form.tsx`.
- Uses `src/server/auth/service.ts`.
- Uses `src/server/content/service.ts`.
- Redirects back to admin post pages.

# Important Design Choices
- Thin action, thick service:
  a good pattern for maintainability.
- Revalidation is kept at the boundary:
  sensible, because caching concerns belong closer to route behavior than domain logic.

# Things A Junior Dev Should Notice
- The action is responsible for shaping untrusted browser input into typed service input.
- `Boolean(parsed.featured)` is a tiny detail, but it is the kind of thing forms make easy to get wrong.

# Code Review Lens
Reviewers should ask:
- Is every user-controlled field validated?
- Is type conversion explicit?
- Does the action stay thin, or is domain logic starting to leak in?

Subtle bugs:
- wrong `datetime-local` parsing
- forgetting to revalidate affected routes

# Common Change Scenarios
- Add a new form field:
  inspect Zod parsing, service input type, form component, and page rendering.
- Change redirect behavior:
  inspect editor UX and any assumption about path structure.

# Suggested Exercises
- Trace one field, like `scheduledFor`, from form input to saved database value.
- Identify which responsibilities belong here vs in `savePost`.

# Observed Facts vs Inference
Observed from code:
- This action validates form input, requires staff access, calls the content service, revalidates, and redirects.

Inference / likely intent:
- The author wants server actions to be trusted boundaries, not mini-service layers.

