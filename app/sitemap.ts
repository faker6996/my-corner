import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const STATIC_PATHS = ["", "/projects", "/blog", "/docs", "/about", "/contact"];

const alternates = (path: string) => ({ languages: Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(`/${l}${path}`)])) });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await postApp.publishedSlugs().catch(() => []);
  const pages = routing.locales.flatMap((locale) =>
    STATIC_PATHS.map((path) => ({
      url: absoluteUrl(`/${locale}${path}`),
      changeFrequency: path === "/blog" || path === "" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "" ? 1 : 0.7,
      alternates: alternates(path),
    })),
  );
  const articles = routing.locales.flatMap((locale) =>
    posts.map((post) => ({
      url: absoluteUrl(`/${locale}/blog/${post.slug}`),
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
      alternates: alternates(`/blog/${post.slug}`),
    })),
  );
  return [...pages, ...articles];
}
