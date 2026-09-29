import { listPublicPosts } from "@/server/content/service";
import { env } from "@/lib/env";

function rssItemXml(input: {
  title: string;
  description: string;
  url: string;
  publishedAt: string | null;
}) {
  return `
    <item>
      <title><![CDATA[${input.title}]]></title>
      <description><![CDATA[${input.description}]]></description>
      <link>${input.url}</link>
      <guid>${input.url}</guid>
      <pubDate>${input.publishedAt ? new Date(input.publishedAt).toUTCString() : new Date().toUTCString()}</pubDate>
    </item>
  `;
}

export async function GET() {
  const posts = await listPublicPosts({ type: "post" });
  const items = posts
    .map((post) =>
      rssItemXml({
        title: post.title,
        description: post.excerpt,
        url: `${env.APP_URL}/post/${post.slug}`,
        publishedAt: post.publishedAt,
      }),
    )
    .join("");

  const rss = `<?xml version="1.0" encoding="UTF-8" ?>
  <rss version="2.0">
    <channel>
      <title>Northstar Publish</title>
      <link>${env.APP_URL}</link>
      <description>Publication feed</description>
      ${items}
    </channel>
  </rss>`;

  return new Response(rss, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
    },
  });
}
