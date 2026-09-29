import { randomUUID } from "node:crypto";
import { Prisma, type PostStatus, type PostType, type PostVisibility } from "@prisma/client";
import { canAccessVisibility } from "@/lib/access";
import { canTransitionPostState, resolveScheduledStatus } from "@/lib/content-state";
import { prisma } from "@/lib/db";
import { canPublish } from "@/lib/rbac";
import { createSlug, ensureUniqueSlug } from "@/lib/slug";
import { isDatabaseConfigured } from "@/lib/env";
import { recordAuditLog } from "@/server/audit/service";
import type { SessionUser } from "@/server/auth/service";
import { devStore } from "@/server/dev-store";

export type PublicPost = {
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
  authors: Array<{ id: string; displayName: string; slug: string; bio?: string | null }>;
  tags: Array<{ id: string; name: string; slug: string }>;
};

export type SavePostInput = {
  id?: string;
  type: PostType;
  title: string;
  slug?: string;
  excerpt?: string;
  contentMarkdown: string;
  visibility: PostVisibility;
  status: PostStatus;
  featured?: boolean;
  canonicalUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  template?: string;
  scheduledFor?: Date | null;
  unpublishAt?: Date | null;
};

function markdownToBlocks(markdown: string) {
  return markdown
    .split("\n\n")
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      if (block.startsWith("## ")) {
        return { type: "heading", level: 2, text: block.replace(/^##\s+/, "") };
      }

      if (block.startsWith("# ")) {
        return { type: "heading", level: 1, text: block.replace(/^#\s+/, "") };
      }

      return { type: "paragraph", text: block };
    });
}

function mapDemoPost(post: (typeof devStore.posts)[number]): PublicPost {
  return {
    id: post.id,
    type: post.type,
    status: post.status,
    visibility: post.visibility,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    contentMarkdown: post.contentMarkdown,
    publishedAt: post.publishedAt,
    scheduledFor: post.scheduledFor,
    featured: post.featured,
    authors: post.authors,
    tags: post.tags,
  };
}

function mapDatabasePost(
  post: Prisma.PostGetPayload<{
    include: {
      authors: { include: { author: true } };
      tags: { include: { tag: true } };
    };
  }>,
): PublicPost {
  return {
    id: post.id,
    type: post.type,
    status: post.status,
    visibility: post.visibility,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? "",
    contentMarkdown: post.contentMarkdown ?? "",
    publishedAt: post.publishedAt?.toISOString() ?? null,
    scheduledFor: post.scheduledFor?.toISOString() ?? null,
    featured: post.featured,
    authors: post.authors.map((entry) => ({
      id: entry.author.id,
      displayName: entry.author.displayName,
      slug: entry.author.slug,
      bio: entry.author.bio,
    })),
    tags: post.tags.map((entry) => ({
      id: entry.tag.id,
      name: entry.tag.name,
      slug: entry.tag.slug,
    })),
  };
}

export async function listPublicPosts(options?: {
  query?: string;
  type?: PostType;
  tagSlug?: string;
  authorSlug?: string;
}) {
  if (!isDatabaseConfigured) {
    return devStore.posts
      .filter((post) => post.status === "published")
      .filter((post) => (options?.type ? post.type === options.type : true))
      .filter((post) =>
        options?.query
          ? [post.title, post.excerpt, ...post.tags.map((tag) => tag.name)]
              .join(" ")
              .toLowerCase()
              .includes(options.query.toLowerCase())
          : true,
      )
      .filter((post) =>
        options?.tagSlug ? post.tags.some((tag) => tag.slug === options.tagSlug) : true,
      )
      .filter((post) =>
        options?.authorSlug
          ? post.authors.some((author) => author.slug === options.authorSlug)
          : true,
      )
      .map(mapDemoPost);
  }

  const posts = await prisma.post.findMany({
    where: {
      deletedAt: null,
      status: "published",
      ...(options?.type ? { type: options.type } : {}),
      ...(options?.query
        ? {
            OR: [
              { title: { contains: options.query, mode: "insensitive" } },
              { excerpt: { contains: options.query, mode: "insensitive" } },
              {
                tags: {
                  some: {
                    tag: {
                      name: { contains: options.query, mode: "insensitive" },
                    },
                  },
                },
              },
            ],
          }
        : {}),
      ...(options?.tagSlug
        ? {
            tags: {
              some: {
                tag: {
                  slug: options.tagSlug,
                },
              },
            },
          }
        : {}),
      ...(options?.authorSlug
        ? {
            authors: {
              some: {
                author: {
                  slug: options.authorSlug,
                },
              },
            },
          }
        : {}),
    },
    include: {
      authors: {
        include: {
          author: true,
        },
      },
      tags: {
        include: {
          tag: true,
        },
      },
    },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
  });

  return posts.map(mapDatabasePost);
}

export async function getPostBySlug(type: PostType, slug: string) {
  if (!isDatabaseConfigured) {
    const post = devStore.posts.find((entry) => entry.type === type && entry.slug === slug);
    return post ? mapDemoPost(post) : null;
  }

  const post = await prisma.post.findFirst({
    where: {
      deletedAt: null,
      type,
      slug,
      status: "published",
    },
    include: {
      authors: { include: { author: true } },
      tags: { include: { tag: true } },
    },
  });

  return post ? mapDatabasePost(post) : null;
}

export async function listAdminPosts() {
  if (!isDatabaseConfigured) {
    return devStore.posts.map(mapDemoPost);
  }

  const posts = await prisma.post.findMany({
    where: { deletedAt: null },
    include: {
      authors: { include: { author: true } },
      tags: { include: { tag: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return posts.map(mapDatabasePost);
}

export async function getAdminPostById(id: string) {
  if (!isDatabaseConfigured) {
    return devStore.posts.find((entry) => entry.id === id) ?? null;
  }

  return prisma.post.findUnique({
    where: { id },
    include: {
      authors: { include: { author: true } },
      tags: { include: { tag: true } },
      revisions: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function listTags() {
  if (!isDatabaseConfigured) {
    return devStore.tags;
  }

  return prisma.tag.findMany({
    orderBy: { name: "asc" },
  });
}

export async function listAuthors() {
  if (!isDatabaseConfigured) {
    return devStore.authors;
  }

  return prisma.author.findMany({
    orderBy: { displayName: "asc" },
  });
}

export async function listRevisions(postId: string) {
  if (!isDatabaseConfigured) {
    return devStore.posts.find((post) => post.id === postId)?.revisions ?? [];
  }

  return prisma.postRevision.findMany({
    where: { postId },
    orderBy: { createdAt: "desc" },
  });
}

export function canAccessPost(post: PublicPost, session: SessionUser | null) {
  return canAccessVisibility(post.visibility, {
    isAuthenticated: Boolean(session),
    isPaid: Boolean(session?.isPaid),
  });
}

export async function savePost(input: SavePostInput, actor: SessionUser) {
  const baseSlug = createSlug(input.slug?.trim() || input.title);

  if (!baseSlug) {
    throw new Error("A post title is required to create a slug.");
  }

  if (input.status === "published" && !canPublish(actor)) {
    throw new Error("You do not have permission to publish content.");
  }

  if (!isDatabaseConfigured) {
    const existingSlugs = devStore.posts
      .filter((post) => (input.id ? post.id !== input.id : true))
      .map((post) => post.slug);

    const uniqueSlug = ensureUniqueSlug(baseSlug, existingSlugs);
    const nextStatus = resolveScheduledStatus(input.status, input.scheduledFor);
    const existing = input.id ? devStore.posts.find((post) => post.id === input.id) : null;

    if (existing && !canTransitionPostState(existing.status, nextStatus, input.scheduledFor)) {
      throw new Error(`Cannot transition a post from ${existing.status} to ${nextStatus}.`);
    }

    const nextId = existing?.id ?? randomUUID();
    const persisted = {
      id: nextId,
      type: input.type,
      status: nextStatus,
      visibility: input.visibility,
      title: input.title,
      slug: uniqueSlug,
      excerpt: input.excerpt ?? "",
      contentMarkdown: input.contentMarkdown,
      publishedAt: nextStatus === "published" ? new Date().toISOString() : null,
      scheduledFor: input.scheduledFor?.toISOString() ?? null,
      featured: Boolean(input.featured),
      authors: existing?.authors ?? [devStore.authors[0]],
      tags: existing?.tags ?? [],
      revisions: [
        {
          id: randomUUID(),
          postId: nextId,
          title: input.title,
          slug: uniqueSlug,
          contentMarkdown: input.contentMarkdown,
          createdAt: new Date().toISOString(),
          note: "Saved from admin editor",
        },
        ...(existing?.revisions ?? []),
      ],
    };

    if (existing) {
      const index = devStore.posts.findIndex((post) => post.id === existing.id);
      devStore.posts[index] = persisted;
    } else {
      devStore.posts.unshift(persisted);
    }

    await recordAuditLog({
      actorId: actor.userId,
      action: existing ? "post.updated" : "post.created",
      resourceType: "post",
      resourceId: nextId,
      diff: input,
    });

    return nextId;
  }

  const existingSlugs = await prisma.post.findMany({
    where: {
      ...(input.id ? { NOT: { id: input.id } } : {}),
      slug: { startsWith: baseSlug },
    },
    select: { slug: true },
  });

  const uniqueSlug = ensureUniqueSlug(
    baseSlug,
    existingSlugs.map((entry) => entry.slug),
  );

  return prisma.$transaction(async (tx) => {
    const existing = input.id
      ? await tx.post.findUnique({ where: { id: input.id } })
      : null;

    const nextStatus = resolveScheduledStatus(input.status, input.scheduledFor);

    if (existing && !canTransitionPostState(existing.status, nextStatus, input.scheduledFor)) {
      throw new Error(`Cannot transition a post from ${existing.status} to ${nextStatus}.`);
    }

    const post = await tx.post.upsert({
      where: { id: input.id ?? "__new_post__" },
      update: {
        type: input.type,
        title: input.title,
        slug: uniqueSlug,
        excerpt: input.excerpt,
        contentMarkdown: input.contentMarkdown,
        contentJson: markdownToBlocks(input.contentMarkdown),
        visibility: input.visibility,
        status: nextStatus,
        featured: Boolean(input.featured),
        canonicalUrl: input.canonicalUrl,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
        template: input.template,
        scheduledFor: input.scheduledFor,
        unpublishAt: input.unpublishAt,
        publishedAt: nextStatus === "published" ? existing?.publishedAt ?? new Date() : null,
        updatedById: actor.userId,
      },
      create: {
        type: input.type,
        title: input.title,
        slug: uniqueSlug,
        excerpt: input.excerpt,
        contentMarkdown: input.contentMarkdown,
        contentJson: markdownToBlocks(input.contentMarkdown),
        visibility: input.visibility,
        status: nextStatus,
        featured: Boolean(input.featured),
        canonicalUrl: input.canonicalUrl,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
        template: input.template,
        scheduledFor: input.scheduledFor,
        unpublishAt: input.unpublishAt,
        publishedAt: nextStatus === "published" ? new Date() : null,
        createdById: actor.userId,
        updatedById: actor.userId,
      },
    });

    await tx.postRevision.create({
      data: {
        postId: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        contentMarkdown: post.contentMarkdown,
        contentJson: post.contentJson ?? Prisma.JsonNull,
        status: post.status,
        visibility: post.visibility,
        editorId: actor.userId,
        note: "Saved from admin editor",
      },
    });

    await recordAuditLog({
      actorId: actor.userId,
      action: existing ? "post.updated" : "post.created",
      resourceType: "post",
      resourceId: post.id,
      diff: input,
    });

    return post.id;
  });
}
