import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { requireStaffUser } from "@/server/auth/service";
import { listAdminPosts } from "@/server/content/service";
import { listNewsletters } from "@/server/newsletters/service";

export default async function AdminDashboardPage() {
  const session = await requireStaffUser();
  const [posts, newsletters] = await Promise.all([listAdminPosts(), listNewsletters()]);

  return (
    <SiteShell sessionLabel={`${session.name} signed in`}>
      <div className="space-y-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-6">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Content</p>
            <p className="mt-4 font-serif text-5xl text-stone-950">{posts.length}</p>
            <p className="mt-3 text-sm text-stone-700">Drafts, scheduled posts, published posts, and pages all live here.</p>
          </div>
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-6">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Campaigns</p>
            <p className="mt-4 font-serif text-5xl text-stone-950">{newsletters.length}</p>
            <p className="mt-3 text-sm text-stone-700">Immutable newsletter records after queueing.</p>
          </div>
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-6">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Access</p>
            <div className="mt-4 flex gap-3">
              <StatusBadge value={session.isPaid ? "paid member" : "free member"} tone={session.isPaid ? "success" : "warning"} />
            </div>
            <p className="mt-3 text-sm text-stone-700">Your current session can exercise admin and member flows.</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Link href="/admin/posts" className="rounded-[2rem] border border-stone-300/70 bg-stone-950 p-6 text-stone-50">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-400">Editorial</p>
            <h2 className="mt-4 font-serif text-4xl">Manage posts and pages</h2>
          </Link>
          <Link href="/admin/newsletters" className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-6">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Distribution</p>
            <h2 className="mt-4 font-serif text-4xl text-stone-950">Queue and inspect campaigns</h2>
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
