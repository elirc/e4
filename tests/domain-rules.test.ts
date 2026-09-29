import { describe, expect, it } from "vitest";
import { canAccessVisibility } from "../src/lib/access";
import { canTransitionPostState, resolveScheduledStatus } from "../src/lib/content-state";
import { ensureUniqueSlug } from "../src/lib/slug";
import { createNewsletterDeliveryDedupeKey } from "../src/server/newsletters/idempotency";
import { memberHasPaidAccess } from "../src/server/subscriptions/service";
import { createWebhookSignature, verifyWebhookSignature } from "../src/server/webhooks/request-signature";

describe("publish state transitions", () => {
  it("allows draft to move into review or scheduled", () => {
    expect(canTransitionPostState("draft", "in_review")).toBe(true);
    expect(canTransitionPostState("draft", "scheduled")).toBe(true);
  });

  it("publishes immediately when a scheduled time is already in the past", () => {
    const past = new Date(Date.now() - 60_000);
    expect(resolveScheduledStatus("scheduled", past)).toBe("published");
  });
});

describe("slug uniqueness", () => {
  it("adds a numeric suffix when collisions exist", () => {
    expect(ensureUniqueSlug("launch-note", ["launch-note", "launch-note-2"])).toBe(
      "launch-note-3",
    );
  });
});

describe("access gating", () => {
  it("blocks paid content for anonymous readers", () => {
    expect(canAccessVisibility("paid", { isAuthenticated: false, isPaid: false })).toBe(false);
  });

  it("allows paid content only for paid members", () => {
    expect(canAccessVisibility("paid", { isAuthenticated: true, isPaid: true })).toBe(true);
    expect(canAccessVisibility("paid", { isAuthenticated: true, isPaid: false })).toBe(false);
  });
});

describe("webhook verification", () => {
  it("accepts a matching HMAC signature", () => {
    const payload = JSON.stringify({ id: "evt_123", type: "subscription.updated" });
    const signature = createWebhookSignature(payload, "secret");
    expect(verifyWebhookSignature(payload, signature, "secret")).toBe(true);
  });
});

describe("newsletter idempotency", () => {
  it("uses a deterministic per-recipient dedupe key", () => {
    expect(
      createNewsletterDeliveryDedupeKey("newsletter_1", "Reader@Example.com"),
    ).toBe("newsletter_1:reader@example.com");
  });
});

describe("subscription downgrade behavior", () => {
  it("removes paid access after a downgrade", () => {
    expect(
      memberHasPaidAccess({
        subscriptionStatus: "active",
        planCode: "paid-yearly",
      }),
    ).toBe(true);

    expect(
      memberHasPaidAccess({
        subscriptionStatus: "past_due",
        planCode: "paid-yearly",
      }),
    ).toBe(false);
  });
});
