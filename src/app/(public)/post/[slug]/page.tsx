import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkdownContent } from "@/components/markdown-content";
import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/utils";
import { getSessionUser } from "@/server/auth/service";
import { canAccessPost, getPostBySlug } from "@/server/content/service";

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, session] = await Promise.all([params, getSessionUser()]);
  const post = await getPostBySlug("post", slug);

  if (!post) {
    notFound();
  }

  const canAccess = canAccessPost(post, session);

  return (
    <SiteShell sessionLabel={session ? `${session.name} signed in` : undefined}>
      <article className="mx-auto max-w-4xl space-y-8">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <StatusBadge value={post.visibility} tone={post.visibility === "paid" ? "warning" : "neutral"} />
            <span className="text-sm text-stone-500">{formatDate(post.publishedAt)}</span>
          </div>
          <h1 className="font-serif text-5xl leading-tight text-stone-950">{post.title}</h1>
          <p className="text-xl leading-8 text-stone-700">{post.excerpt}</p>
        </div>

        {canAccess ? (
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-8 shadow-sm">
            <MarkdownContent markdown={post.contentMarkdown} />
          </div>
        ) : (
          <div className="rounded-[2rem] border border-amber-200 bg-amber-50 p-8">
            <h2 className="font-serif text-3xl text-amber-950">This story is gated.</h2>
            <p className="mt-3 text-base leading-7 text-amber-900">
              Anonymous readers can only see public content. Sign in or upgrade your membership to unlock this post.
            </p>
            <div className="mt-5 flex gap-3">
              <Link href="/login" className="rounded-full bg-stone-950 px-5 py-3 font-medium text-stone-50">
                Login
              </Link>
              <Link href="/account" className="rounded-full border border-stone-400 px-5 py-3">
                View account
              </Link>
            </div>
          </div>
        )}
      </article>
    </SiteShell>
  );
}
