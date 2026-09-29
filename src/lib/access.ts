export type Visibility = "public" | "members" | "paid";

export type AccessContext = {
  isAuthenticated: boolean;
  isPaid: boolean;
};

export function canAccessVisibility(
  visibility: Visibility,
  context: AccessContext,
) {
  if (visibility === "public") {
    return true;
  }

  if (visibility === "members") {
    return context.isAuthenticated;
  }

  return context.isAuthenticated && context.isPaid;
}
