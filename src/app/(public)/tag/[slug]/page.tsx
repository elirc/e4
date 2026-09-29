import { notFound } from "next/navigation";
import { PostCard } from "@/components/post-card";
import { SiteShell } from "@/components/site-shell";
import { getSessionUser } from "@/server/auth/service";
import { listPublicPosts, listTags } from "@/server/content/service";

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, session, tags, posts] = await Promise.all([
    params,
    getSessionUser(),
    listTags(),
    params.then((resolved) => listPublicPosts({ tagSlug: resolved.slug })),
  ]);

  const tag = tags.find((entry) => entry.slug === slug);

  if (!tag) {
    notFound();
  }

  return (
    <SiteShell sessionLabel={session ? `${session.name} signed in` : undefined}>
      <div className="space-y-8">
        <div className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-8 shadow-sm">
          <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Tag archive</p>
          <h1 className="mt-4 font-serif text-5xl text-stone-950">{tag.name}</h1>
          <p className="mt-3 text-lg leading-8 text-stone-700">{tag.description}</p>
        </div>
        <div className="grid gap-6">{posts.map((post) => <PostCard key={post.id} post={post} />)}</div>
      </div>
    </SiteShell>
  );
}
