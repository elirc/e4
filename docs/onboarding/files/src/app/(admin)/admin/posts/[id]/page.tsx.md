# What This File Is For
This is the admin post editor page. It is a page-level entry point for editing existing content.

# Why This File Matters
It teaches how admin pages in this repo are assembled: authenticate first, load service data, normalize mixed shapes for the UI, and compose a form plus supporting metadata like revisions.

# Key Exports / Main Units
- default `EditPostPage(...)`:
  loads the post, loads revisions, and renders the editor UI.

# How It Works
Observed from code:
- Requires a staff session up front.
- Loads post details and revisions separately.
- Handles shape differences between demo data and Prisma-backed data, especially around date values and optional fields.
- Passes normalized values into `PostEditorForm`.

# How It Connects To Other Files
- Uses `requireStaffUser` from auth service.
- Uses `getAdminPostById` and `listRevisions` from content service.
- Uses `PostEditorForm` for the actual form.

# Important Design Choices
- Keeps this page focused on loading and presentation, not write logic.
- Normalizes data before handing it to the form:
  useful because the form should not care which persistence path produced the data.

# Things A Junior Dev Should Notice
- The `"field" in post` checks are signals that data shape is not perfectly uniform across code paths.
- The revision sidebar is not just UI decoration; it reflects an important domain guarantee.

# Code Review Lens
Focus on:
- auth gating
- date and optional-field normalization
- whether the page leaks too much persistence detail into the form

Subtle bugs:
- assuming a `Date` where a string may arrive
- showing stale or incomplete revision information after service changes

# Common Change Scenarios
- Add new editable metadata:
  inspect content service, form props, form fields, and save action parsing.
- Change revision display:
  inspect revision query shape and whether the domain still guarantees a revision per meaningful save.

# Suggested Exercises
- Explain why this page normalizes `scheduledFor` before passing it into the form.
- Trace where revision data comes from and why it is loaded separately.

# Observed Facts vs Inference
Observed from code:
- The page requires staff access, loads a post and its revisions, normalizes values, and renders the editor form plus metadata.

Inference / likely intent:
- This page is meant to stay thin enough that most editing rules live elsewhere.

