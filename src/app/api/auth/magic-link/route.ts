import { NextResponse } from "next/server";
import { z } from "zod";
import { createMagicLink } from "@/server/auth/service";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  const json = await request.json();
  const parsed = schema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email." }, { status: 400 });
  }

  const magicLink = await createMagicLink(parsed.data.email);

  if (!magicLink) {
    return NextResponse.json({ error: "No user found for that email." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, magicLink });
}
