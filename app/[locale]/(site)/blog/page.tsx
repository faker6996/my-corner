import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BlogIndex, parsePage } from "@/components/blog/blog-index";
import { ArrowLink, PageHeader } from "@/components/site/primitives";
import type { Locale } from "@/lib/models";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { taxonomyApp } from "@/lib/modules/taxonomy/applications/taxonomy_app";

const PAGE_SIZE = 10;

type Props = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ page?: string; q?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ locale }, { q, page }] = await Promise.all([params, searchParams]);
  const pageNumber = parsePage(page);
  const t = await getTranslations({ locale, namespace: "blog" });
  return {
    title: t("title"),
    description: t("lead"),
    // Each paginated page is its own canonical URL; search results are not indexed.
    ...pageMeta(locale, "/blog", pageNumber > 1 ? `page=${pageNumber}` : undefined),
    // Only set when needed: `robots: undefined` would drop the layout's directives (max-image-preview).
    ...(q ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function BlogPage({ params, searchParams }: Props) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const query = sp.q?.trim().slice(0, 100) || undefined;
  const [t, result, categories, tags] = await Promise.all([
    getTranslations("blog"),
    postApp.listPublished({ locale, page: parsePage(sp.page), pageSize: PAGE_SIZE, q: query }),
    taxonomyApp.categories(),
    taxonomyApp.tags(),
  ]);

  return (
    <>
      <PageHeader label={t("label")} title={t("title")} lead={t("lead")}>
        <div className="mt-6">
          <ArrowLink href="/write">{t("writeCta")}</ArrowLink>
        </div>
      </PageHeader>
      <div className="wrap pb-32">
        <BlogIndex basePath="/blog" result={result} categories={categories} tags={tags} query={query} />
      </div>
    </>
  );
}
