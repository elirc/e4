import { Queue } from "bullmq";
import { env, isRedisConfigured } from "@/lib/env";

export const QUEUE_NAMES = {
  newsletterDelivery: "newsletter-delivery",
  scheduledPublishing: "scheduled-publishing",
} as const;

const connection = isRedisConfigured ? createRedisConnection() : null;

function createRedisConnection() {
  const url = new URL(env.REDIS_URL!);
  return {
    host: url.hostname,
    port: Number(url.port || "6379"),
    username: url.username || undefined,
    password: url.password || undefined,
    maxRetriesPerRequest: null,
  };
}

export const newsletterQueue = connection
  ? new Queue(QUEUE_NAMES.newsletterDelivery, { connection })
  : null;

export async function queueNewsletterDeliveryJob(input: {
  newsletterId: string;
  recipientId: string;
  dedupeKey: string;
  email: string;
}) {
  if (!newsletterQueue) {
    return;
  }

  await newsletterQueue.add("deliver-newsletter", input, {
    jobId: input.dedupeKey,
    attempts: 5,
    removeOnComplete: 1000,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
  });
}
