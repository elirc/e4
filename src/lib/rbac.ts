import type { RoleKey } from "@prisma/client";

export type SessionLike = {
  roles: RoleKey[];
};

export function hasAnyRole(session: SessionLike | null, roles: RoleKey[]) {
  if (!session) {
    return false;
  }

  return roles.some((role) => session.roles.includes(role));
}

export function canPublish(session: SessionLike | null) {
  return hasAnyRole(session, ["owner", "admin", "editor"]);
}

export function canEditAnyContent(session: SessionLike | null) {
  return hasAnyRole(session, ["owner", "admin", "editor"]);
}

export function canEditOwnContent(session: SessionLike | null) {
  return hasAnyRole(session, ["owner", "admin", "editor", "author", "contributor"]);
}

export function isOwner(session: SessionLike | null) {
  return hasAnyRole(session, ["owner"]);
}

export function isStaff(session: SessionLike | null) {
  return hasAnyRole(session, ["owner", "admin", "editor", "author", "contributor"]);
}
