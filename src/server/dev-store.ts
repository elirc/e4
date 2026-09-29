import { demoAuthors, demoMember, demoNewsletter, demoPosts, demoTags } from "@/server/demo-data";

type DevRevision = {
  id: string;
  postId: string;
  title: string;
  slug: string;
  contentMarkdown: string;
  createdAt: string;
  note?: string;
};

type DevNewsletter = typeof demoNewsletter & {
  htmlSnapshot: string;
  textSnapshot: string;
  sourcePostId?: string | null;
};

type DevSubscriber = {
  id: string;
  email: string;
  labels: string[];
  unsubscribedAt: string | null;
};

export const devStore = {
  posts: demoPosts.map((post) => ({
    ...post,
    revisions: [
      {
        id: `revision_${post.id}`,
        postId: post.id,
        title: post.title,
        slug: post.slug,
        contentMarkdown: post.contentMarkdown,
        createdAt: post.publishedAt ?? new Date().toISOString(),
        note: "Seed revision",
      },
    ] satisfies DevRevision[],
  })),
  tags: [...demoTags],
  authors: [...demoAuthors],
  member: demoMember,
  subscribers: [
    { id: "sub_1", email: "reader@example.com", labels: ["seed"], unsubscribedAt: null },
    { id: "sub_2", email: "paid@example.com", labels: ["paid"], unsubscribedAt: null },
  ] satisfies DevSubscriber[],
  newsletters: [
    {
      ...demoNewsletter,
      htmlSnapshot: "<h1>Northstar weekly brief</h1><p>Seed campaign</p>",
      textSnapshot: "Northstar weekly brief\n\nSeed campaign",
      sourcePostId: "post_1",
    } satisfies DevNewsletter,
  ] satisfies DevNewsletter[],
  auditLogs: [] as Array<{
    id: string;
    actorId?: string;
    action: string;
    resourceType: string;
    resourceId: string;
    createdAt: string;
  }>,
};
