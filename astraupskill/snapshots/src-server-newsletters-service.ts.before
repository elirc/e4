import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import type { SessionUser } from "@/server/auth/service";
import { recordAuditLog } from "@/server/audit/service";
import { devStore } from "@/server/dev-store";
import { createNewsletterDeliveryDedupeKey } from "@/server/newsletters/idempotency";
import { queueNewsletterDeliveryJob } from "@/server/queues";

export type SaveNewsletterInput = {
  name: string;
  subject: string;
  previewText?: string;
  htmlSnapshot: string;
  textSnapshot: string;
  segmentType: string;
  sourcePostId?: string;
};

export type NewsletterSummary = {
  id: string;
  name: string;
  subject: string;
  status: string;
  segmentType: string;
  recipients: number;
};

export async function listNewsletters() {
  if (!isDatabaseConfigured) {
    return devStore.newsletters.map((newsletter) => ({
      id: newsletter.id,
      name: newsletter.name,
      subject: newsletter.subject,
      status: newsletter.status,
      segmentType: newsletter.segmentType,
      recipients: newsletter.recipients,
    })) satisfies NewsletterSummary[];
  }

  const newsletters = await prisma.newsletter.findMany({
    include: {
      recipients: {
        include: {
          deliveries: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return newsletters.map((newsletter) => ({
    id: newsletter.id,
    name: newsletter.name,
    subject: newsletter.subject,
    status: newsletter.status,
    segmentType: newsletter.segmentType,
    recipients: newsletter.recipients.length,
  })) satisfies NewsletterSummary[];
}

export async function createNewsletter(input: SaveNewsletterInput, actor: SessionUser) {
  if (!isDatabaseConfigured) {
    const id = randomUUID();
    devStore.newsletters.unshift({
      id,
      name: input.name,
      subject: input.subject,
      status: "draft",
      segmentType: input.segmentType,
      recipients: 0,
      htmlSnapshot: input.htmlSnapshot,
      textSnapshot: input.textSnapshot,
      sourcePostId: input.sourcePostId ?? "",
      deliveries: {
        queued: 0,
        sent: 0,
        delivered: 0,
        bounced: 0,
        complained: 0,
        unsubscribed: 0,
        failed: 0,
      },
    });

    await recordAuditLog({
      actorId: actor.userId,
      action: "newsletter.created",
      resourceType: "newsletter",
      resourceId: id,
      diff: input,
    });

    return id;
  }

  const newsletter = await prisma.newsletter.create({
    data: {
      name: input.name,
      subject: input.subject,
      previewText: input.previewText,
      htmlSnapshot: input.htmlSnapshot,
      textSnapshot: input.textSnapshot,
      segmentType: input.segmentType,
      sourcePostId: input.sourcePostId,
      createdById: actor.userId,
    },
  });

  await recordAuditLog({
    actorId: actor.userId,
    action: "newsletter.created",
    resourceType: "newsletter",
    resourceId: newsletter.id,
    diff: input,
  });

  return newsletter.id;
}

export async function queueNewsletter(newsletterId: string, actor: SessionUser) {
  if (!isDatabaseConfigured) {
    const newsletter = devStore.newsletters.find((entry) => entry.id === newsletterId);

    if (!newsletter) {
      throw new Error("Newsletter not found.");
    }

    if (newsletter.status !== "draft" && newsletter.status !== "queued") {
      throw new Error("Only draft newsletters can be queued.");
    }

    newsletter.status = "queued";
    newsletter.recipients = devStore.subscribers.length;
    newsletter.deliveries.queued = devStore.subscribers.length;

    await Promise.all(
      devStore.subscribers.map((subscriber) =>
        queueNewsletterDeliveryJob({
          newsletterId,
          recipientId: subscriber.id,
          dedupeKey: createNewsletterDeliveryDedupeKey(newsletterId, subscriber.email),
          email: subscriber.email,
        }),
      ),
    );

    await recordAuditLog({
      actorId: actor.userId,
      action: "newsletter.queued",
      resourceType: "newsletter",
      resourceId: newsletterId,
    });

    return newsletter;
  }

  const newsletter = await prisma.newsletter.findUnique({
    where: { id: newsletterId },
  });

  if (!newsletter) {
    throw new Error("Newsletter not found.");
  }

  if (newsletter.status !== "draft") {
    throw new Error("Queued newsletters are immutable and cannot be re-queued from a mutable state.");
  }

  const subscribers = await prisma.subscriber.findMany({
    where: {
      unsubscribedAt: null,
    },
  });

  await prisma.$transaction(async (tx) => {
    await tx.newsletter.update({
      where: { id: newsletterId },
      data: {
        status: "queued",
        queuedAt: new Date(),
      },
    });

    for (const subscriber of subscribers) {
      const recipient = await tx.newsletterRecipient.upsert({
        where: {
          newsletterId_email: {
            newsletterId,
            email: subscriber.email,
          },
        },
        update: {},
        create: {
          newsletterId,
          email: subscriber.email,
          subscriberId: subscriber.id,
          segmentSnapshot: { labels: subscriber.labels ?? [] },
        },
      });

      await tx.newsletterDelivery.upsert({
        where: {
          dedupeKey: createNewsletterDeliveryDedupeKey(newsletterId, subscriber.email),
        },
        update: {},
        create: {
          recipientId: recipient.id,
          dedupeKey: createNewsletterDeliveryDedupeKey(newsletterId, subscriber.email),
        },
      });

      await queueNewsletterDeliveryJob({
        newsletterId,
        recipientId: recipient.id,
        dedupeKey: createNewsletterDeliveryDedupeKey(newsletterId, subscriber.email),
        email: subscriber.email,
      });
    }
  });

  await recordAuditLog({
    actorId: actor.userId,
    action: "newsletter.queued",
    resourceType: "newsletter",
    resourceId: newsletterId,
  });
}
