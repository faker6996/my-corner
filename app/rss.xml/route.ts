import { postApp } from "@/lib/modules/posts/applications/post_app";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

export const dynamic = "force-dynamic";

const escape = (value: string) => value.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const [{ items }, site] = await Promise.all([postApp.listPublished({ page: 1, pageSize: 30 }), settingsApp.site("vi")]);

  const entries = items
    .map((post) => {
      const url = absoluteUrl(`/${post.locale}/blog/${post.slug}`);
      return `<item>
  <title>${escape(post.title)}</title>
  <link>${url}</link>
  <guid isPermaLink="true">${url}</guid>
  ${post.publishedAt ? `<pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>` : ""}
  ${post.excerpt ? `<description>${escape(post.excerpt)}</description>` : ""}
  ${post.category ? `<category>${escape(post.category.name)}</category>` : ""}
</item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${escape(`${site.profile.name} · ${SITE_NAME}`)}</title>
  <link>${absoluteUrl("/")}</link>
  <description>${escape(site.profile.headline || "Blog")}</description>
  <atom:link href="${absoluteUrl("/rss.xml")}" rel="self" type="application/rss+xml" />
${entries}
</channel>
</rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}
