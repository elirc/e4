import { NewsletterForm } from "@/components/newsletter-form";
import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { queueNewsletterAction } from "@/app/(admin)/admin/newsletters/actions";
import { requireStaffUser } from "@/server/auth/service";
import { listNewsletters } from "@/server/newsletters/service";

export default async function AdminNewslettersPage() {
  const session = await requireStaffUser();
  const newsletters = await listNewsletters();

  return (
    <SiteShell sessionLabel={`${session.name} signed in`}>
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Newsletter admin</p>
            <h1 className="mt-3 font-serif text-5xl text-stone-950">Campaigns</h1>
          </div>
          <NewsletterForm />
        </div>

        <div className="space-y-5">
          {newsletters.map((newsletter) => (
            <div key={newsletter.id} className="rounded-[2rem] border border-stone-300/70 bg-white/75 p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-3xl text-stone-950">{newsletter.name}</h2>
                  <p className="mt-1 text-sm text-stone-600">{newsletter.subject}</p>
                </div>
                <StatusBadge value={newsletter.status} tone={newsletter.status === "sent" ? "success" : "warning"} />
              </div>
              <p className="mt-4 text-sm text-stone-700">Segment: {newsletter.segmentType}</p>
              {"recipients" in newsletter ? <p className="mt-1 text-sm text-stone-700">Recipients: {newsletter.recipients}</p> : null}
              <form action={queueNewsletterAction} className="mt-5">
                <input type="hidden" name="newsletterId" value={newsletter.id} />
                <button className="rounded-full border border-stone-400 px-4 py-2 text-sm font-medium text-stone-900">
                  Queue campaign
                </button>
              </form>
            </div>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
