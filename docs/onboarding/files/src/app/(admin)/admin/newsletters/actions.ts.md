# What This File Is For
This file contains admin server actions for newsletter creation and queueing.

# Why This File Matters
It is a compact example of how this repo handles async-related mutations at the boundary: validate first, require staff auth, then delegate to the newsletter service.

# Key Exports / Main Units
- `createNewsletterAction(...)`: validates and creates a draft campaign.
- `queueNewsletterAction(...)`: validates the newsletter ID and queues the campaign.

# How It Works
Observed from code:
- Uses Zod to validate raw form values.
- Requires staff access for both actions.
- Delegates all campaign rules to `src/server/newsletters/service.ts`.
- Revalidates the newsletters admin page after changes.

# How It Connects To Other Files
- Called by the newsletters admin page and form component.
- Uses auth service and newsletter service.

# Important Design Choices
- Separate create and queue actions:
  matches the domain split between mutable draft and queued campaign.
- Boundary-level validation:
  keeps raw form handling out of the service layer.

# Things A Junior Dev Should Notice
- Queueing is a meaningful transition, not a cosmetic toggle.
- `queueNewsletterAction` is tiny because the real complexity belongs in the service.

# Code Review Lens
Check:
- whether actions stay thin
- whether queueing requires the right authorization
- whether page revalidation happens in the right places

Subtle bugs:
- allowing queue requests with malformed IDs
- moving queue-only rules into the UI and forgetting the server boundary

# Common Change Scenarios
- Add more segmentation inputs:
  inspect form, action validation, service logic, and queue recipient selection.
- Add "cancel before queue" behavior:
  inspect newsletter state transitions and admin UI assumptions.

# Suggested Exercises
- Compare this action file with the posts action file. What is similar and what is different?
- Explain why queueing deserves its own action instead of sharing the create action.

# Observed Facts vs Inference
Observed from code:
- This file validates newsletter admin form input, requires staff access, and calls newsletter service methods.

Inference / likely intent:
- The action pattern is intentionally consistent across admin mutation flows.

