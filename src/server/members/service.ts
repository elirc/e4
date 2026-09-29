import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { devStore } from "@/server/dev-store";
import type { SessionUser } from "@/server/auth/service";

export async function getMemberProfile(session: SessionUser) {
  if (!isDatabaseConfigured) {
    return {
      email: devStore.member.email,
      name: devStore.member.name,
      roles: devStore.member.roles,
      planCode: devStore.member.planCode,
      subscriptionStatus: devStore.member.subscriptionStatus,
      isPaid: devStore.member.isPaid,
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      roles: { include: { role: true } },
      member: {
        include: {
          subscription: {
            include: {
              plan: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  return {
    email: user.email,
    name: user.name ?? user.email,
    roles: user.roles.map((entry) => entry.role.key),
    planCode: user.member?.subscription?.plan.code ?? "free",
    subscriptionStatus: user.member?.subscription?.status ?? "inactive",
    isPaid:
      user.member?.subscription?.status === "active" &&
      user.member.subscription.plan.interval !== "free",
  };
}
