import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { signToken } from "@/lib/tokens";
import { devStore } from "@/server/dev-store";

const schema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
});

export async function POST(request: Request) {
  const json = await request.json();
  const parsed = schema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscription payload." }, { status: 400 });
  }

  if (!isDatabaseConfigured) {
    const existing = devStore.subscribers.find((subscriber) => subscriber.email === parsed.data.email);

    if (!existing) {
      devStore.subscribers.push({
        id: randomUUID(),
        email: parsed.data.email,
        labels: ["subscriber"],
        unsubscribedAt: null,
      });
    }

    const token = await signToken({ email: parsed.data.email, purpose: "unsubscribe" }, "365d");
    return NextResponse.json({ ok: true, unsubscribeToken: token });
  }

  await prisma.subscriber.upsert({
    where: { email: parsed.data.email },
    update: {
      name: parsed.data.name,
      unsubscribedAt: null,
    },
    create: {
      email: parsed.data.email,
      name: parsed.data.name,
    },
  });

  const token = await signToken({ email: parsed.data.email, purpose: "unsubscribe" }, "365d");
  return NextResponse.json({ ok: true, unsubscribeToken: token });
}
