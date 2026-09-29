import { PostEditorForm } from "@/components/post-editor-form";
import { SiteShell } from "@/components/site-shell";
import { requireStaffUser } from "@/server/auth/service";

export default async function NewPostPage() {
  const session = await requireStaffUser();

  return (
    <SiteShell sessionLabel={`${session.name} signed in`}>
      <div className="space-y-6">
        <div>
          <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Editorial</p>
          <h1 className="mt-3 font-serif text-5xl text-stone-950">Create content</h1>
        </div>
        <PostEditorForm />
      </div>
    </SiteShell>
  );
}
