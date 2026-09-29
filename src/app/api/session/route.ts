import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/service";

export async function GET() {
  const session = await getSessionUser();
  return NextResponse.json({ session });
}
