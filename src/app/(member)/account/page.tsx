import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { requireSessionUser } from "@/server/auth/service";
import { getMemberProfile } from "@/server/members/service";

export default async function AccountPage() {
  const session = await requireSessionUser();
  const profile = await getMemberProfile(session);

  return (
    <SiteShell sessionLabel={`${session.name} signed in`}>
      <div className="mx-auto max-w-4xl rounded-[2rem] border border-stone-300/70 bg-white/75 p-8 shadow-sm">
        <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Member account</p>
        <h1 className="mt-4 font-serif text-5xl text-stone-950">{profile?.name}</h1>
        <p className="mt-2 text-lg text-stone-700">{profile?.email}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <StatusBadge value={profile?.planCode ?? "free"} tone={profile?.isPaid ? "success" : "neutral"} />
          <StatusBadge value={profile?.subscriptionStatus ?? "inactive"} tone={profile?.isPaid ? "success" : "warning"} />
          {(profile?.roles ?? []).map((role) => (
            <StatusBadge key={role} value={role} />
          ))}
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-[1.5rem] bg-stone-100 p-5">
            <h2 className="font-semibold text-stone-900">Profile</h2>
            <p className="mt-2 text-sm leading-7 text-stone-700">Authenticated member identity with site access.</p>
          </div>
          <div className="rounded-[1.5rem] bg-stone-100 p-5">
            <h2 className="font-semibold text-stone-900">Billing</h2>
            <p className="mt-2 text-sm leading-7 text-stone-700">Stripe billing portal integration is ready for provider wiring.</p>
          </div>
          <div className="rounded-[1.5rem] bg-stone-100 p-5">
            <h2 className="font-semibold text-stone-900">Privacy</h2>
            <p className="mt-2 text-sm leading-7 text-stone-700">Account deletion and unsubscribe hooks belong here.</p>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
