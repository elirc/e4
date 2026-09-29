import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/utils";
import { requireStaffUser } from "@/server/auth/service";
import { listAdminPosts } from "@/server/content/service";

export default async function AdminPostsPage() {
  const session = await requireStaffUser();
  const posts = await listAdminPosts();

  return (
    <SiteShell sessionLabel={`${session.name} signed in`}>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Content admin</p>
            <h1 className="mt-3 font-serif text-5xl text-stone-950">Posts and pages</h1>
          </div>
          <Link href="/admin/posts/new" className="rounded-full bg-stone-950 px-5 py-3 font-medium text-stone-50">
            New post
          </Link>
        </div>

        <div className="overflow-hidden rounded-[2rem] border border-stone-300/70 bg-white/75 shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-stone-100 text-stone-600">
              <tr>
                <th className="px-5 py-4 font-medium">Title</th>
                <th className="px-5 py-4 font-medium">Type</th>
                <th className="px-5 py-4 font-medium">Visibility</th>
                <th className="px-5 py-4 font-medium">Published</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id} className="border-t border-stone-200">
                  <td className="px-5 py-4">
                    <Link href={`/admin/posts/${post.id}`} className="font-medium text-stone-900 underline-offset-4 hover:underline">
                      {post.title}
                    </Link>
                  </td>
                  <td className="px-5 py-4"><StatusBadge value={post.type} /></td>
                  <td className="px-5 py-4"><StatusBadge value={post.visibility} tone={post.visibility === "paid" ? "warning" : "neutral"} /></td>
                  <td className="px-5 py-4 text-stone-600">{formatDate(post.publishedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SiteShell>
  );
}
