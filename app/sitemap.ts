import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { taxonomyApp } from "@/lib/modules/taxonomy/applications/taxonomy_app";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const STATIC_PATHS = ["", "/projects", "/blog", "/docs", "/about", "/contact", "/write"];

const alternates = (path: string) => ({
  languages: {
    ...Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(`/${l}${path}`)])),
    "x-default": absoluteUrl(`/${routing.defaultLocale}${path}`),
  },
});

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories, tags] = await Promise.all([
    postApp.publishedSlugs().catch(() => []),
    taxonomyApp.categories().catch(() => []),
    taxonomyApp.tags().catch(() => []),
  ]);
  const pages = routing.locales.flatMap((locale) =>
    STATIC_PATHS.map((path) => ({
      url: absoluteUrl(`/${locale}${path}`),
      changeFrequency: path === "/blog" || path === "" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "" ? 1 : 0.7,
      alternates: alternates(path),
    })),
  );
  // Each article lives under its own locale; translations share a translationKey.
  const articles = posts.map((post) => {
    const versions = posts.filter((p) => p.translationKey && p.translationKey === post.translationKey);
    const languages = Object.fromEntries((versions.length ? versions : [post]).map((p) => [p.locale, absoluteUrl(`/${p.locale}/blog/${p.slug}`)]));
    return {
      url: absoluteUrl(`/${post.locale}/blog/${post.slug}`),
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
      alternates: { languages },
    };
  });
  // Only taxonomy pages that list at least one post.
  const taxonomyPaths = [
    ...categories.filter((c) => c.postCount).map((c) => `/blog/category/${c.slug}`),
    ...tags.filter((t) => t.postCount).map((t) => `/blog/tag/${t.slug}`),
  ];
  const taxonomy = routing.locales.flatMap((locale) =>
    taxonomyPaths.map((path) => ({ url: absoluteUrl(`/${locale}${path}`), changeFrequency: "weekly" as const, priority: 0.4, alternates: alternates(path) })),
  );
  return [...pages, ...articles, ...taxonomy];
}
