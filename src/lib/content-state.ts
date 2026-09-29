export type PostStatus =
  | "draft"
  | "in_review"
  | "scheduled"
  | "published"
  | "archived";

const transitionMap: Record<PostStatus, PostStatus[]> = {
  draft: ["in_review", "scheduled", "published", "archived"],
  in_review: ["draft", "scheduled", "published", "archived"],
  scheduled: ["draft", "published", "archived"],
  published: ["draft", "archived"],
  archived: ["draft"],
};

export function canTransitionPostState(
  from: PostStatus,
  to: PostStatus,
  scheduledFor?: Date | null,
) {
  if (from === "scheduled" && to === "published" && scheduledFor) {
    return true;
  }

  return transitionMap[from].includes(to);
}

export function resolveScheduledStatus(
  targetStatus: PostStatus,
  scheduledFor?: Date | null,
) {
  if (targetStatus !== "scheduled" || !scheduledFor) {
    return targetStatus;
  }

  return scheduledFor <= new Date() ? "published" : "scheduled";
}
