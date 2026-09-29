import { createHmac, timingSafeEqual } from "node:crypto";

export function createWebhookSignature(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string,
) {
  const expected = createWebhookSignature(payload, secret);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
