"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaffUser } from "@/server/auth/service";
import { savePost } from "@/server/content/service";

const savePostSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["post", "page"]),
  title: z.string().min(1),
  slug: z.string().optional(),
  excerpt: z.string().optional(),
  contentMarkdown: z.string().min(1),
  visibility: z.enum(["public", "members", "paid"]),
  status: z.enum(["draft", "in_review", "scheduled", "published", "archived"]),
  featured: z.string().optional(),
  canonicalUrl: z.string().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  scheduledFor: z.string().optional(),
});

export async function savePostAction(formData: FormData) {
  const actor = await requireStaffUser();
  const parsed = savePostSchema.parse({
    id: formData.get("id") || undefined,
    type: formData.get("type"),
    title: formData.get("title"),
    slug: formData.get("slug") || undefined,
    excerpt: formData.get("excerpt") || undefined,
    contentMarkdown: formData.get("contentMarkdown"),
    visibility: formData.get("visibility"),
    status: formData.get("status"),
    featured: formData.get("featured") || undefined,
    canonicalUrl: formData.get("canonicalUrl") || undefined,
    seoTitle: formData.get("seoTitle") || undefined,
    seoDescription: formData.get("seoDescription") || undefined,
    scheduledFor: formData.get("scheduledFor") || undefined,
  });

  const postId = await savePost(
    {
      ...parsed,
      featured: Boolean(parsed.featured),
      scheduledFor: parsed.scheduledFor ? new Date(parsed.scheduledFor) : null,
    },
    actor,
  );

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  redirect(`/admin/posts/${postId}`);
}
