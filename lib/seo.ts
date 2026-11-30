import type { Metadata } from "next";
import { routing } from "@/i18n/routing";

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
