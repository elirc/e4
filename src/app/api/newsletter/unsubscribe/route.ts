import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { verifyToken } from "@/lib/tokens";
import { devStore } from "@/server/dev-store";

const schema = z.object({
  token: z.string().min(1),
});

export async function POST(request: Request) {
  const json = await request.json();
  const parsed = schema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid unsubscribe request." }, { status: 400 });
  }

  try {
    const payload = await verifyToken<Record<string, string>>(parsed.data.token);

    if (payload.purpose !== "unsubscribe" || !payload.email) {
      throw new Error("Invalid token.");
    }

    if (!isDatabaseConfigured) {
      const subscriber = devStore.subscribers.find((entry) => entry.email === payload.email) as
        | { unsubscribedAt: string | null }
        | undefined;

      if (subscriber) {
        subscriber.unsubscribedAt = new Date().toISOString();
      }

      return NextResponse.json({ ok: true });
    }

    await prisma.subscriber.update({
      where: { email: payload.email },
      data: {
        unsubscribedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid or expired unsubscribe token." }, { status: 400 });
  }
}
