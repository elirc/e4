import type {
  DeliveryStatus,
  NewsletterStatus,
  PlanInterval,
  PostStatus,
  PostType,
  PostVisibility,
  RoleKey,
  SubscriptionStatus,
} from "@prisma/client";

export type DemoAuthor = {
  id: string;
  displayName: string;
  slug: string;
  bio: string;
};

export type DemoTag = {
  id: string;
  name: string;
  slug: string;
  description: string;
};

export type DemoPost = {
  id: string;
  type: PostType;
  status: PostStatus;
  visibility: PostVisibility;
  title: string;
  slug: string;
  excerpt: string;
  contentMarkdown: string;
  publishedAt: string | null;
  scheduledFor: string | null;
  featured: boolean;
  authors: DemoAuthor[];
  tags: DemoTag[];
};

export const demoRoles: RoleKey[] = [
  "owner",
  "admin",
  "editor",
  "author",
  "contributor",
  "member",
];

export const demoPlans: Array<{
  code: string;
  name: string;
  interval: PlanInterval;
  priceCents: number;
}> = [
  { code: "free", name: "Free", interval: "free", priceCents: 0 },
  { code: "paid-monthly", name: "Paid Monthly", interval: "monthly", priceCents: 1200 },
  { code: "paid-yearly", name: "Paid Yearly", interval: "yearly", priceCents: 12000 },
];

export const demoAuthors: DemoAuthor[] = [
  {
    id: "author_1",
    displayName: "Site Owner",
    slug: "site-owner",
    bio: "Editorial lead and publication operator.",
  },
  {
    id: "author_2",
    displayName: "Product Desk",
    slug: "product-desk",
    bio: "Writes about workflow, monetization, and publishing systems.",
  },
];

export const demoTags: DemoTag[] = [
  {
    id: "tag_1",
    name: "Product",
    slug: "product",
    description: "Product strategy and editorial operations.",
  },
  {
    id: "tag_2",
    name: "Newsletter",
    slug: "newsletter",
    description: "Campaigns, segments, and delivery reliability.",
  },
];

export const demoPosts: DemoPost[] = [
  {
    id: "post_1",
    type: "post",
    status: "published",
    visibility: "public",
    title: "Welcome to Northstar Publish",
    slug: "welcome-to-northstar-publish",
    excerpt: "A reference implementation for content operations, memberships, and newsletters.",
    contentMarkdown:
      "## Publication foundation\n\nThis starter codebase supports content, memberships, and newsletters from a single TypeScript application.",
    publishedAt: "2026-03-18T16:00:00.000Z",
    scheduledFor: null,
    featured: true,
    authors: [demoAuthors[0]],
    tags: [demoTags[0]],
  },
  {
    id: "post_2",
    type: "post",
    status: "published",
    visibility: "paid",
    title: "How to Run Idempotent Newsletter Delivery",
    slug: "how-to-run-idempotent-newsletter-delivery",
    excerpt: "A paid deep dive into retry-safe campaign delivery and immutable content snapshots.",
    contentMarkdown:
      "## Delivery semantics\n\nEach recipient gets its own immutable delivery record, allowing retries without accidental double sends.",
    publishedAt: "2026-03-19T09:00:00.000Z",
    scheduledFor: null,
    featured: false,
    authors: [demoAuthors[1]],
    tags: [demoTags[1]],
  },
  {
    id: "page_1",
    type: "page",
    status: "published",
    visibility: "public",
    title: "About",
    slug: "about",
    excerpt: "About this publication platform.",
    contentMarkdown:
      "## About\n\nNorthstar Publish is designed for editorial teams that need reliable content workflows and membership-aware distribution.",
    publishedAt: "2026-03-18T17:00:00.000Z",
    scheduledFor: null,
    featured: false,
    authors: [demoAuthors[0]],
    tags: [],
  },
];

export const demoMember = {
  id: "member_1",
  email: "owner@example.com",
  name: "Site Owner",
  roles: ["owner", "member"] as RoleKey[],
  planCode: "paid-yearly",
  subscriptionStatus: "active" as SubscriptionStatus,
  isPaid: true,
};

export const demoNewsletter = {
  id: "newsletter_1",
  name: "Weekly Brief",
  subject: "Northstar weekly brief",
  status: "queued" as NewsletterStatus,
  segmentType: "all_subscribers",
  recipients: 128,
  deliveries: {
    queued: 128,
    sent: 116,
    delivered: 110,
    bounced: 2,
    complained: 0,
    unsubscribed: 1,
    failed: 0,
  } satisfies Record<DeliveryStatus, number>,
};
