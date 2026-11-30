import { getLocale, getTranslations } from "next-intl/server";
import { Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Category, Paginated, PostSummary, Tag } from "@/lib/models";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/site/primitives";
import { PostRow } from "./post-card";

interface Props {
  basePath: string;
  result: Paginated<PostSummary>;
  categories: Category[];
  tags: Tag[];
  activeCategory?: string;
  activeTag?: string;
  query?: string;
}

function pageHref(basePath: string, page: number, query?: string) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (query) params.set("q", query);
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Shared listing for /blog, /blog/category/[slug] and /blog/tag/[slug]. */
export async function BlogIndex({ basePath, result, categories, tags, activeCategory, activeTag, query }: Props) {
  const [t, locale] = await Promise.all([getTranslations("blog"), getLocale()]);
  const chip = (active: boolean) =>
    cn(
      "inline-flex min-h-9 items-center rounded-full border px-3 text-sm transition-colors",
      active ? "border-foreground bg-foreground text-background" : "border-line text-muted-foreground hover:border-line-strong hover:text-foreground",
    );

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-9">
        {query && <p className="eyebrow mb-6">{t("searchResults", { query, count: result.total })}</p>}
        {result.items.length === 0 ? (
          <EmptyState title={query ? t("noResults") : t("empty")} />
        ) : (
          <div className="border-b border-line">
            {result.items.map((post) => (
              <PostRow key={post.id} post={post} />
            ))}
          </div>
        )}

        {result.totalPages > 1 && (
          <nav aria-label={t("pagination")} className="mt-10 flex items-center justify-between gap-4 font-mono text-sm">
            {result.page > 1 ? (
              <Link href={pageHref(basePath, result.page - 1, query)} className="link-draw inline-flex min-h-11 items-center" rel="prev">
                ← {t("newer")}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">
              {result.page} / {result.totalPages}
            </span>
            {result.page < result.totalPages ? (
              <Link href={pageHref(basePath, result.page + 1, query)} className="link-draw inline-flex min-h-11 items-center" rel="next">
                {t("older")} →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>

      <aside className="space-y-10 lg:col-span-3">
        <form action={`/${locale}/blog`} role="search" className="relative">
          <label htmlFor="blog-search" className="sr-only">
            {t("search")}
          </label>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="blog-search"
            name="q"
            type="search"
            defaultValue={query}
            placeholder={t("search")}
            className="h-11 w-full rounded-md border border-line-strong bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground"
          />
        </form>

        {categories.length > 0 && (
          <nav aria-label={t("categories")}>
            <p className="eyebrow mb-3">{t("categories")}</p>
            <ul className="flex flex-wrap gap-2">
              <li>
                <Link href="/blog" className={chip(!activeCategory && !activeTag)}>
                  {t("all")}
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/blog/category/${c.slug}`} className={chip(activeCategory === c.slug)}>
                    {c.name}
                    {c.postCount ? <span className="ml-1.5 font-mono text-[11px] opacity-60">{c.postCount}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {tags.some((tag) => tag.postCount) && (
          <nav aria-label={t("tags")}>
            <p className="eyebrow mb-3">{t("tags")}</p>
            <ul className="flex flex-wrap gap-x-3 gap-y-1">
              {tags
                .filter((tag) => tag.postCount)
                .map((tag) => (
                  <li key={tag.id}>
                    <Link
                      href={`/blog/tag/${tag.slug}`}
                      className={cn("inline-flex min-h-9 items-center font-mono text-xs", activeTag === tag.slug ? "text-signal-ink" : "text-muted-foreground hover:text-foreground")}
                    >
                      #{tag.slug}
                    </Link>
                  </li>
                ))}
            </ul>
          </nav>
        )}
      </aside>
    </div>
  );
}

export const parsePage = (value: string | string[] | undefined) => Math.max(1, Number.parseInt(String(value ?? "1"), 10) || 1);
