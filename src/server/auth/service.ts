import { compareSync } from "bcryptjs";
import type { RoleKey } from "@prisma/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { env, isDatabaseConfigured } from "@/lib/env";
import { hashToken, signToken, verifyToken } from "@/lib/tokens";
import { isStaff } from "@/lib/rbac";
import { devStore } from "@/server/dev-store";

export type SessionUser = {
  userId: string;
  email: string;
  name: string;
  roles: RoleKey[];
  memberId?: string;
  isPaid: boolean;
};

async function buildSessionUserFromDb(email: string): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({
    where: { email },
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
    userId: user.id,
    email: user.email,
    name: user.name ?? user.email,
    roles: user.roles.map((entry) => entry.role.key),
    memberId: user.member?.id,
    isPaid:
      user.member?.subscription?.status === "active" &&
      user.member.subscription.plan.interval !== "free",
  };
}

async function buildSessionUserFromDemo(email: string): Promise<SessionUser | null> {
  if (email !== devStore.member.email) {
    return null;
  }

  return {
    userId: devStore.member.id,
    email: devStore.member.email,
    name: devStore.member.name,
    roles: devStore.member.roles,
    memberId: devStore.member.id,
    isPaid: devStore.member.isPaid,
  };
}

export async function authenticateWithPassword(email: string, password: string) {
  if (!isDatabaseConfigured) {
    if (email === "owner@example.com" && password === "owner-demo-password") {
      return buildSessionUserFromDemo(email);
    }

    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email },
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

  if (!user?.passwordHash || !compareSync(password, user.passwordHash)) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email,
    name: user.name ?? user.email,
    roles: user.roles.map((entry) => entry.role.key),
    memberId: user.member?.id,
    isPaid:
      user.member?.subscription?.status === "active" &&
      user.member.subscription.plan.interval !== "free",
  } satisfies SessionUser;
}

export async function issueSessionToken(user: SessionUser) {
  const token = await signToken(
    {
      sub: user.userId,
      email: user.email,
      name: user.name,
      roles: JSON.stringify(user.roles),
      memberId: user.memberId ?? "",
      isPaid: String(user.isPaid),
    },
    "14d",
  );

  if (isDatabaseConfigured) {
    await prisma.session.create({
      data: {
        userId: user.userId,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    });
  }

  return token;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE)?.value;

  if (!sessionToken) {
    return null;
  }

  try {
    const payload = await verifyToken<Record<string, string>>(sessionToken);

    return {
      userId: payload.sub ?? "",
      email: payload.email ?? "",
      name: payload.name ?? payload.email ?? "",
      roles: JSON.parse(payload.roles ?? "[]") as RoleKey[],
      memberId: payload.memberId || undefined,
      isPaid: payload.isPaid === "true",
    };
  } catch {
    return null;
  }
}

export async function requireSessionUser() {
  const session = await getSessionUser();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function requireStaffUser() {
  const session = await requireSessionUser();

  if (!isStaff(session)) {
    redirect("/");
  }

  return session;
}

export async function createMagicLink(email: string) {
  const user = isDatabaseConfigured
    ? await buildSessionUserFromDb(email)
    : await buildSessionUserFromDemo(email);

  if (!user) {
    return null;
  }

  const token = await signToken(
    {
      sub: user.userId,
      email: user.email,
      purpose: "magic-link",
    },
    "30m",
  );

  return `${env.APP_URL}/api/auth/magic-link/consume?token=${encodeURIComponent(token)}`;
}
