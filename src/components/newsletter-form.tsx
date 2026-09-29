import { createNewsletterAction } from "@/app/(admin)/admin/newsletters/actions";

export function NewsletterForm() {
  return (
    <form action={createNewsletterAction} className="space-y-6 rounded-[2rem] border border-stone-300 bg-white/70 p-6">
      <div className="grid gap-6 md:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Campaign name</span>
          <input name="name" required className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Subject</span>
          <input name="subject" required className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3" />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Preview text</span>
          <input name="previewText" className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Segment</span>
          <select name="segmentType" defaultValue="all_subscribers" className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3">
            <option value="all_subscribers">All subscribers</option>
            <option value="free_members">Free members</option>
            <option value="paid_members">Paid members</option>
          </select>
        </label>
      </div>

      <label className="space-y-2">
        <span className="text-sm font-medium text-stone-700">HTML snapshot</span>
        <textarea
          name="htmlSnapshot"
          rows={8}
          required
          defaultValue="<h1>Weekly Brief</h1><p>Campaign body</p>"
          className="w-full rounded-[1.5rem] border border-stone-300 bg-stone-950 px-4 py-4 font-mono text-sm text-stone-50"
        />
      </label>

      <label className="space-y-2">
        <span className="text-sm font-medium text-stone-700">Text snapshot</span>
        <textarea
          name="textSnapshot"
          rows={6}
          required
          defaultValue={"Weekly Brief\n\nCampaign body"}
          className="w-full rounded-[1.5rem] border border-stone-300 bg-white px-4 py-4 font-mono text-sm"
        />
      </label>

      <button className="rounded-full bg-stone-950 px-5 py-3 font-medium text-stone-50">
        Create campaign
      </button>
    </form>
  );
}
