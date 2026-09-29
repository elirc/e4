import { hashSync } from "bcryptjs";
import { PrismaClient, RoleKey } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const roles = [
    [RoleKey.owner, "Owner"],
    [RoleKey.admin, "Admin"],
    [RoleKey.editor, "Editor"],
    [RoleKey.author, "Author"],
    [RoleKey.contributor, "Contributor"],
    [RoleKey.member, "Member"],
  ] as const;

  for (const [key, name] of roles) {
    await prisma.role.upsert({
      where: { key },
      update: { name },
      create: { key, name, description: `${name} platform role` },
    });
  }

  const freePlan = await prisma.plan.upsert({
    where: { code: "free" },
    update: {},
    create: { code: "free", name: "Free", interval: "free", priceCents: 0 },
  });

  await prisma.plan.upsert({
    where: { code: "paid-monthly" },
    update: {},
    create: {
      code: "paid-monthly",
      name: "Paid Monthly",
      interval: "monthly",
      priceCents: 1200,
    },
  });

  await prisma.plan.upsert({
    where: { code: "paid-yearly" },
    update: {},
    create: {
      code: "paid-yearly",
      name: "Paid Yearly",
      interval: "yearly",
      priceCents: 12000,
    },
  });

  const owner = await prisma.user.upsert({
    where: { email: "owner@example.com" },
    update: {},
    create: {
      email: "owner@example.com",
      name: "Site Owner",
      slug: "site-owner",
      bio: "Primary administrator account for local development.",
      emailVerifiedAt: new Date(),
      passwordHash: hashSync("owner-demo-password", 10),
    },
  });

  const ownerRole = await prisma.role.findUniqueOrThrow({
    where: { key: RoleKey.owner },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: owner.id,
        roleId: ownerRole.id,
      },
    },
    update: {},
    create: { userId: owner.id, roleId: ownerRole.id },
  });

  const member = await prisma.member.upsert({
    where: { userId: owner.id },
    update: {},
    create: {
      userId: owner.id,
      status: "active",
      verifiedAt: new Date(),
      marketingOptIn: true,
    },
  });

  await prisma.subscription.upsert({
    where: { memberId: member.id },
    update: {},
    create: {
      memberId: member.id,
      planId: freePlan.id,
      status: "active",
    },
  });

  const author = await prisma.author.upsert({
    where: { userId: owner.id },
    update: {},
    create: {
      userId: owner.id,
      displayName: owner.name ?? "Site Owner",
      slug: "site-owner",
      bio: owner.bio,
    },
  });

  const tag = await prisma.tag.upsert({
    where: { slug: "product" },
    update: {},
    create: {
      name: "Product",
      slug: "product",
      description: "Product strategy and platform updates.",
    },
  });

  const post = await prisma.post.upsert({
    where: { slug: "welcome-to-the-publication-platform" },
    update: {},
    create: {
      type: "post",
      status: "published",
      visibility: "public",
      title: "Welcome to the Publication Platform",
      slug: "welcome-to-the-publication-platform",
      excerpt: "A starter post seeded into the local development environment.",
      contentMarkdown:
        "## Local seed content\n\nThis publication platform is ready for you to extend.",
      contentJson: [
        { type: "heading", level: 2, text: "Local seed content" },
        {
          type: "paragraph",
          text: "This publication platform is ready for you to extend.",
        },
      ],
      seoTitle: "Welcome",
      seoDescription: "Seeded local development content",
      publishedAt: new Date(),
      createdById: owner.id,
      updatedById: owner.id,
    },
  });

  await prisma.postAuthor.upsert({
    where: {
      postId_authorId: {
        postId: post.id,
        authorId: author.id,
      },
    },
    update: {},
    create: {
      postId: post.id,
      authorId: author.id,
    },
  });

  await prisma.postTag.upsert({
    where: {
      postId_tagId: {
        postId: post.id,
        tagId: tag.id,
      },
    },
    update: {},
    create: {
      postId: post.id,
      tagId: tag.id,
    },
  });

  await prisma.postRevision.create({
    data: {
      postId: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      contentMarkdown: post.contentMarkdown,
      contentJson: post.contentJson ?? [],
      status: post.status,
      visibility: post.visibility,
      editorId: owner.id,
      note: "Initial seed revision",
    },
  });

  await prisma.subscriber.upsert({
    where: { email: "reader@example.com" },
    update: {},
    create: {
      email: "reader@example.com",
      name: "Reader",
      labels: ["seed", "product"],
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
