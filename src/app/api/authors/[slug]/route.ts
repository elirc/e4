import { NextResponse } from "next/server";
import { listAuthors, listPublicPosts } from "@/server/content/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const [authors, posts] = await Promise.all([
    listAuthors(),
    listPublicPosts({ authorSlug: slug }),
  ]);
  const author = authors.find((entry) => entry.slug === slug);

  if (!author) {
    return NextResponse.json({ error: "Author not found." }, { status: 404 });
  }

  return NextResponse.json({ author, posts });
}
