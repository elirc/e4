import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/service";
import { canAccessPost, getPostBySlug } from "@/server/content/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const [{ slug }, session] = await Promise.all([params, getSessionUser()]);
  const post = await getPostBySlug("post", slug);

  if (!post) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  if (!canAccessPost(post, session)) {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  return NextResponse.json({ post });
}
