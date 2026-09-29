export function memberHasPaidAccess(input: {
  subscriptionStatus: string;
  planCode: string;
}) {
  return input.subscriptionStatus === "active" && input.planCode !== "free";
}
