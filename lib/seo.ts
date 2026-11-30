import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { SITE_NAME } from "@/lib/site";

/**
 * canonical + hreflang for a page that exists in every locale.
 * `path` is locale-less ("/blog"); x-default points at the default locale.
 */
export function pageAlternates(locale: string, path = "", query?: string): Metadata["alternates"] {
  const suffix = query ? `?${query}` : "";
  return {
    canonical: `/${locale}${path}${suffix}`,
    languages: {
      ...Object.fromEntries(routing.locales.map((l) => [l, `/${l}${path}${suffix}`])),
      "x-default": `/${routing.defaultLocale}${path}${suffix}`,
    },
  };
}

/** hreflang map for an article and its translations (each lives under its own locale). */
export function articleLanguages(versions: { locale: string; slug: string }[]): Record<string, string> {
  const map: Record<string, string> = Object.fromEntries(versions.map((v) => [v.locale, `/${v.locale}/blog/${v.slug}`]));
  const fallback = map[routing.defaultLocale] ?? Object.values(map)[0];
  if (fallback) map["x-default"] = fallback;
  return map;
}

/** Open Graph fields shared by every page; `url` must be the page's own canonical path. */
export function baseOpenGraph(locale: string, url: string): NonNullable<Metadata["openGraph"]> {
  return {
    type: "website",
    siteName: SITE_NAME,
    url,
    locale: locale === "vi" ? "vi_VN" : "en_US",
    alternateLocale: locale === "vi" ? ["en_US"] : ["vi_VN"],
  };
}

/**
 * canonical + hreflang + og:url for a locale-scoped page.
 * A child segment's `openGraph` replaces the layout's wholesale, so every page sets the full object;
 * otherwise og:url silently stays at the home page and shares collapse onto it.
 */
export function pageMeta(locale: string, path = "", query?: string): Pick<Metadata, "alternates" | "openGraph"> {
  const url = `/${locale}${path}${query ? `?${query}` : ""}`;
  return {
    alternates: pageAlternates(locale, path, query),
    // The overriding openGraph also drops the layout's file-based opengraph-image, so name it again.
    openGraph: { ...baseOpenGraph(locale, url), images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: SITE_NAME }] },
  };
}
