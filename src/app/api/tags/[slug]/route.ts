import { NextResponse } from "next/server";
import { listPublicPosts, listTags } from "@/server/content/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const [tags, posts] = await Promise.all([
    listTags(),
    listPublicPosts({ tagSlug: slug }),
  ]);
  const tag = tags.find((entry) => entry.slug === slug);

  if (!tag) {
    return NextResponse.json({ error: "Tag not found." }, { status: 404 });
  }

  return NextResponse.json({ tag, posts });
}
