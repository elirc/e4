import { notFound } from "next/navigation";
import { PostEditorForm } from "@/components/post-editor-form";
import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/utils";
import { requireStaffUser } from "@/server/auth/service";
import { getAdminPostById, listRevisions } from "@/server/content/service";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, requireStaffUser()]);
  const post = await getAdminPostById(id);

  if (!post) {
    notFound();
  }

  const revisions = await listRevisions(id);
  const updatedAt = "updatedAt" in post ? post.updatedAt : post.publishedAt ?? null;

  return (
    <SiteShell sessionLabel={`${session.name} signed in`}>
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Editor</p>
            <h1 className="mt-3 font-serif text-5xl text-stone-950">{post.title}</h1>
          </div>
          <PostEditorForm
            post={{
              id: post.id,
              title: post.title,
              slug: post.slug,
              excerpt: post.excerpt ?? "",
              contentMarkdown: post.contentMarkdown ?? "",
              type: post.type,
              visibility: post.visibility,
              status: post.status,
              featured: post.featured,
              scheduledFor:
                post.scheduledFor instanceof Date
                  ? post.scheduledFor.toISOString()
                  : post.scheduledFor ?? null,
              seoTitle: "seoTitle" in post ? post.seoTitle : null,
              seoDescription: "seoDescription" in post ? post.seoDescription : null,
              canonicalUrl: "canonicalUrl" in post ? post.canonicalUrl : null,
            }}
          />
        </div>

        <aside className="space-y-6">
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-6">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Current state</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <StatusBadge value={post.status} tone={post.status === "published" ? "success" : "neutral"} />
              <StatusBadge value={post.visibility} tone={post.visibility === "paid" ? "warning" : "neutral"} />
            </div>
            <p className="mt-4 text-sm text-stone-700">Last updated {formatDate(updatedAt)}</p>
          </div>
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-6">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Revisions</p>
            <div className="mt-5 space-y-4">
              {revisions.map((revision) => (
                <div key={revision.id} className="rounded-[1.5rem] bg-stone-100 p-4">
                  <p className="font-medium text-stone-900">{revision.title}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-stone-500">{formatDate(revision.createdAt)}</p>
                  {"note" in revision && revision.note ? <p className="mt-2 text-sm text-stone-700">{revision.note}</p> : null}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </SiteShell>
  );
}
