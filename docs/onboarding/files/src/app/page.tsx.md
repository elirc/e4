# What This File Is For
This is the homepage route. It is a server-rendered page-level entry point for the public site.

# Why This File Matters
It is a high-leverage starting point because it shows the overall app shape without much branching complexity. It teaches how page files in this repo compose services and reusable components.

# Key Exports / Main Units
- default `Home(...)` page component:
  loads session state and public content, then renders the landing page.

# How It Works
Observed from code:
- The page receives `searchParams` as an async value.
- It loads:
  - search query
  - current session
  - public posts
- It renders the shared shell plus:
  - a search form
  - content cards
  - a sidebar explaining core domain ideas

This page is mostly orchestration. It does not hold business rules itself.

# How It Connects To Other Files
- Uses `src/server/auth/service.ts` for session awareness.
- Uses `src/server/content/service.ts` for public content listing.
- Uses UI components such as `SiteShell`, `PostCard`, and `StatusBadge`.

# Important Design Choices
- Server-side data loading:
  simple and consistent with the rest of the repo.
- Reuses the same content service as API and other pages:
  good for reducing drift.

# Things A Junior Dev Should Notice
- This page is a good example of "page as composition layer, not business-logic layer."
- Search here is implemented by feeding the query into the content service, not by filtering only in the UI.

# Code Review Lens
Check:
- whether new page behavior belongs here or in a service
- whether added filters stay aligned with service/query semantics
- whether session-dependent UI accidentally leaks server-only assumptions

# Common Change Scenarios
- Add a new homepage filter:
  inspect the content service first.
- Change homepage layout:
  likely safe, but still check shared shell and card assumptions.

# Suggested Exercises
- Trace the search query from the form to the content service.
- Explain why this page does not enforce access gating itself for each post card.

# Observed Facts vs Inference
Observed from code:
- The homepage loads session state and public posts on the server and renders a search-capable landing page.

Inference / likely intent:
- This file is meant to be a readable example of the repo's preferred page composition style.

