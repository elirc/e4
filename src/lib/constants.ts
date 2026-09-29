export const APP_NAME = "Northstar Publish";
export const SESSION_COOKIE = "northstar_session";
export const MAGIC_LINK_PURPOSE = "magic-link";
export const INVITE_PURPOSE = "invite";
export const UNSUBSCRIBE_PURPOSE = "unsubscribe";

export const ROLE_ORDER = [
  "owner",
  "admin",
  "editor",
  "author",
  "contributor",
  "member",
] as const;

export const POST_STATUSES = [
  "draft",
  "in_review",
  "scheduled",
  "published",
  "archived",
] as const;

export const VISIBILITY_OPTIONS = ["public", "members", "paid"] as const;
