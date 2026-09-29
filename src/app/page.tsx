import { PostCard } from "@/components/post-card";
import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { getSessionUser } from "@/server/auth/service";
import { listPublicPosts } from "@/server/content/service";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, session, posts] = await Promise.all([
    searchParams,
    getSessionUser(),
    searchParams.then((params) => listPublicPosts({ query: params.q })),
  ]);

  return (
    <SiteShell sessionLabel={session ? `${session.name} signed in` : undefined}>
      <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/65 p-6 shadow-sm">
            <div className="flex flex-wrap gap-3">
              <StatusBadge value="public site" tone="success" />
              <StatusBadge value="memberships" tone="neutral" />
              <StatusBadge value="newsletters" tone="warning" />
            </div>
            <h1 className="mt-5 font-serif text-5xl leading-tight text-stone-950">
              Publish posts and pages, gate access, and deliver newsletters without splitting the domain model.
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-stone-700">
              This starter app supports a unified content model, role-aware publishing, member and subscriber separation,
              and immutable newsletter campaigns once queued.
            </p>
            <form className="mt-6 flex flex-col gap-3 sm:flex-row">
              <input
                name="q"
                defaultValue={q ?? ""}
                placeholder="Search title, excerpt, or tag"
                className="flex-1 rounded-full border border-stone-300 bg-white px-5 py-3"
              />
              <button className="rounded-full bg-stone-950 px-5 py-3 font-medium text-stone-50">
                Search
              </button>
            </form>
          </div>

          <div className="grid gap-6">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-[2rem] border border-stone-300/70 bg-stone-950 p-6 text-stone-50 shadow-sm">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-400">Operational notes</p>
            <ul className="mt-5 space-y-4 text-sm leading-7 text-stone-300">
              <li>Posts and pages share one table with a `type` enum.</li>
              <li>Paid access is enforced server-side on public reads and API responses.</li>
              <li>Newsletter delivery uses immutable content snapshots and per-recipient rows.</li>
            </ul>
          </div>
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/70 p-6 shadow-sm">
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Demo login</p>
            <p className="mt-3 text-base leading-7 text-stone-700">
              Use <span className="font-mono">owner@example.com</span> with password{" "}
              <span className="font-mono">owner-demo-password</span> when running without a database.
            </p>
          </div>
        </aside>
      </section>
    </SiteShell>
  );
}
