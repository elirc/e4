import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/utils";
import type { PublicPost } from "@/server/content/service";

export function PostCard({ post }: { post: PublicPost }) {
  return (
    <article className="rounded-[2rem] border border-stone-300/70 bg-white/70 p-6 shadow-sm backdrop-blur">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge value={post.visibility} tone={post.visibility === "paid" ? "warning" : "neutral"} />
        <StatusBadge value={post.type} />
        <span className="text-sm text-stone-500">{formatDate(post.publishedAt)}</span>
      </div>
      <h2 className="mt-4 font-serif text-3xl text-stone-950">
        <Link href={post.type === "page" ? `/page/${post.slug}` : `/post/${post.slug}`}>
          {post.title}
        </Link>
      </h2>
      <p className="mt-3 text-base leading-7 text-stone-700">{post.excerpt}</p>
      <div className="mt-5 flex flex-wrap gap-2 text-sm text-stone-600">
        {post.tags.map((tag) => (
          <Link
            key={tag.id}
            href={`/tag/${tag.slug}`}
            className="rounded-full bg-stone-100 px-3 py-1 hover:bg-stone-200"
          >
            #{tag.name}
          </Link>
        ))}
      </div>
    </article>
  );
}
