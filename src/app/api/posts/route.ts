import { NextResponse } from "next/server";
import { listPublicPosts } from "@/server/content/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? undefined;
  const posts = await listPublicPosts({ type: "post", query });
  return NextResponse.json({ posts });
}
