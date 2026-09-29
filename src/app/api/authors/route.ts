import { NextResponse } from "next/server";
import { listAuthors } from "@/server/content/service";

export async function GET() {
  const authors = await listAuthors();
  return NextResponse.json({ authors });
}
