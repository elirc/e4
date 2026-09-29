# What This File Is For
This file defines post state transition rules and scheduled-status resolution. It is a small domain-policy file.

# Why This File Matters
It teaches a core design habit: state machines should be explicit. That is especially important in editorial workflows where "draft," "scheduled," and "published" are not just labels.

# Key Exports / Main Units
- `PostStatus`: the local union type for content states.
- `canTransitionPostState(...)`: checks whether a state transition is allowed.
- `resolveScheduledStatus(...)`: decides whether scheduled content should immediately become published.

# How It Works
Observed from code:
- Allowed transitions are stored in `transitionMap`.
- One special case allows scheduled-to-published when a schedule exists.
- A scheduled time in the past resolves to `published`.

# How It Connects To Other Files
- Used by `src/server/content/service.ts`.
- Indirectly affects admin forms, revision behavior, and tests.

# Important Design Choices
- Explicit transition map:
  easier to review than scattered conditionals.
- Separate "target status" from "resolved final status":
  important for schedule-related behavior.

# Things A Junior Dev Should Notice
- A state transition rule is not the same thing as a UI dropdown option.
- Time-based rules create edge cases that are easy to miss if they are not centralized.

# Code Review Lens
Check:
- whether new states update both the type and the transition map
- whether time handling is still correct
- whether services are bypassing this helper anywhere

Subtle bugs:
- allowing illegal state jumps because a service writes directly
- changing schedule behavior without updating tests

# Common Change Scenarios
- Add a review state:
  inspect transition map, admin UI options, and save service behavior.
- Change scheduling semantics:
  inspect timezone expectations and user-facing messaging.

# Suggested Exercises
- Draw the state graph from this file.
- Find where the service uses both transition checking and status resolution.

# Observed Facts vs Inference
Observed from code:
- This file defines explicit allowed transitions and resolves scheduled content in the past to published.

Inference / likely intent:
- The author wants editorial workflow rules to remain reviewable in one place.

