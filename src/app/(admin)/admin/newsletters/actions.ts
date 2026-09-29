"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaffUser } from "@/server/auth/service";
import { createNewsletter, queueNewsletter } from "@/server/newsletters/service";

const createNewsletterSchema = z.object({
  name: z.string().min(1),
  subject: z.string().min(1),
  previewText: z.string().optional(),
  htmlSnapshot: z.string().min(1),
  textSnapshot: z.string().min(1),
  segmentType: z.string().min(1),
});

export async function createNewsletterAction(formData: FormData) {
  const actor = await requireStaffUser();
  const parsed = createNewsletterSchema.parse({
    name: formData.get("name"),
    subject: formData.get("subject"),
    previewText: formData.get("previewText") || undefined,
    htmlSnapshot: formData.get("htmlSnapshot"),
    textSnapshot: formData.get("textSnapshot"),
    segmentType: formData.get("segmentType"),
  });

  await createNewsletter(parsed, actor);
  revalidatePath("/admin/newsletters");
  redirect("/admin/newsletters");
}

export async function queueNewsletterAction(formData: FormData) {
  const actor = await requireStaffUser();
  const newsletterId = z.string().min(1).parse(formData.get("newsletterId"));
  await queueNewsletter(newsletterId, actor);
  revalidatePath("/admin/newsletters");
}
