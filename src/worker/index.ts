import { Worker } from "bullmq";
import { prisma } from "@/lib/db";
import { env, isRedisConfigured } from "@/lib/env";
import { sendEmail } from "@/server/email/provider";
import { QUEUE_NAMES } from "@/server/queues";

async function start() {
  if (!isRedisConfigured) {
    console.info("Redis is not configured. Worker is idle.");
    return;
  }

  const url = new URL(env.REDIS_URL!);
  const connection = {
    host: url.hostname,
    port: Number(url.port || "6379"),
    username: url.username || undefined,
    password: url.password || undefined,
    maxRetriesPerRequest: null,
  };

  new Worker(
    QUEUE_NAMES.newsletterDelivery,
    async (job) => {
      const payload = job.data as {
        email: string;
        dedupeKey: string;
      };

      const delivery = await prisma.newsletterDelivery.findUnique({
        where: { dedupeKey: payload.dedupeKey },
        include: {
          recipient: {
            include: {
              newsletter: true,
            },
          },
        },
      });

      if (!delivery || (delivery.status !== "queued" && delivery.status !== "failed")) {
        return;
      }

      const result = await sendEmail({
        to: payload.email,
        subject: delivery.recipient.newsletter.subject,
        html: delivery.recipient.newsletter.htmlSnapshot,
        text: delivery.recipient.newsletter.textSnapshot,
      });

      await prisma.newsletterDelivery.update({
        where: { id: delivery.id },
        data: {
          status: "sent",
          attempts: { increment: 1 },
          providerMessageId: result.id,
          sentAt: new Date(),
        },
      });
    },
    { connection },
  );

  console.info("Worker started.");
}

void start();
