import type { PostStatus, PostType, PostVisibility } from "@prisma/client";
import { savePostAction } from "@/app/(admin)/admin/posts/actions";

type EditablePost = {
  id?: string;
  title?: string;
  slug?: string;
  excerpt?: string;
  contentMarkdown?: string;
  type?: PostType;
  visibility?: PostVisibility;
  status?: PostStatus;
  featured?: boolean;
  scheduledFor?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
};

export function PostEditorForm({ post }: { post?: EditablePost | null }) {
  return (
    <form action={savePostAction} className="space-y-6 rounded-[2rem] border border-stone-300 bg-white/70 p-6">
      {post?.id ? <input type="hidden" name="id" value={post.id} /> : null}
      <div className="grid gap-6 md:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Title</span>
          <input
            name="title"
            required
            defaultValue={post?.title}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Slug override</span>
          <input
            name="slug"
            defaultValue={post?.slug ?? ""}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          />
        </label>
      </div>

      <label className="space-y-2">
        <span className="text-sm font-medium text-stone-700">Excerpt</span>
        <textarea
          name="excerpt"
          rows={3}
          defaultValue={post?.excerpt}
          className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
        />
      </label>

      <label className="space-y-2">
        <span className="text-sm font-medium text-stone-700">Markdown content</span>
        <textarea
          name="contentMarkdown"
          rows={14}
          required
          defaultValue={post?.contentMarkdown}
          className="w-full rounded-[1.5rem] border border-stone-300 bg-stone-950 px-4 py-4 font-mono text-sm text-stone-50"
        />
      </label>

      <div className="grid gap-6 md:grid-cols-4">
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Type</span>
          <select
            name="type"
            defaultValue={post?.type ?? "post"}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          >
            <option value="post">Post</option>
            <option value="page">Page</option>
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Visibility</span>
          <select
            name="visibility"
            defaultValue={post?.visibility ?? "public"}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          >
            <option value="public">Public</option>
            <option value="members">Members</option>
            <option value="paid">Paid</option>
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Status</span>
          <select
            name="status"
            defaultValue={post?.status ?? "draft"}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          >
            <option value="draft">Draft</option>
            <option value="in_review">In review</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Scheduled for</span>
          <input
            type="datetime-local"
            name="scheduledFor"
            defaultValue={post?.scheduledFor ? post.scheduledFor.slice(0, 16) : ""}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">SEO title</span>
          <input
            name="seoTitle"
            defaultValue={post?.seoTitle ?? ""}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">SEO description</span>
          <input
            name="seoDescription"
            defaultValue={post?.seoDescription ?? ""}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-700">Canonical URL</span>
          <input
            name="canonicalUrl"
            defaultValue={post?.canonicalUrl ?? ""}
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          />
        </label>
      </div>

      <label className="flex items-center gap-3 text-sm text-stone-700">
        <input type="checkbox" name="featured" defaultChecked={post?.featured} className="size-4 rounded" />
        Feature this entry
      </label>

      <button className="rounded-full bg-stone-950 px-5 py-3 font-medium text-stone-50">
        Save content
      </button>
    </form>
  );
}
