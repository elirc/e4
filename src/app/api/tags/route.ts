import { NextResponse } from "next/server";
import { listTags } from "@/server/content/service";

export async function GET() {
  const tags = await listTags();
  return NextResponse.json({ tags });
}
