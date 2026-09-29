import { notFound } from "next/navigation";
import { MarkdownContent } from "@/components/markdown-content";
import { SiteShell } from "@/components/site-shell";
import { getSessionUser } from "@/server/auth/service";
import { getPostBySlug } from "@/server/content/service";

export default async function StaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, session] = await Promise.all([params, getSessionUser()]);
  const page = await getPostBySlug("page", slug);

  if (!page) {
    notFound();
  }

  return (
    <SiteShell sessionLabel={session ? `${session.name} signed in` : undefined}>
      <article className="mx-auto max-w-4xl rounded-[2rem] border border-stone-300/70 bg-white/75 p-8 shadow-sm">
        <h1 className="font-serif text-5xl text-stone-950">{page.title}</h1>
        <div className="mt-8">
          <MarkdownContent markdown={page.contentMarkdown} />
        </div>
      </article>
    </SiteShell>
  );
}
