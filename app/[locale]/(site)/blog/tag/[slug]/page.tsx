import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BlogIndex, parsePage } from "@/components/blog/blog-index";
import { PageHeader } from "@/components/site/primitives";
import type { Locale } from "@/lib/models";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { taxonomyApp } from "@/lib/modules/taxonomy/applications/taxonomy_app";

type Props = { params: Promise<{ locale: Locale; slug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const tag = await taxonomyApp.tagBySlug(slug);
  if (!tag) return {};
  return { title: `#${tag.slug}`, alternates: pageAlternates(locale, `/blog/tag/${slug}`) };
}

export default async function TagPage({ params, searchParams }: Props) {
  const [{ locale, slug }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const tag = await taxonomyApp.tagBySlug(slug);
  if (!tag) notFound();

  const [t, result, categories, tags] = await Promise.all([
    getTranslations("blog"),
    postApp.listPublished({ locale, page: parsePage(sp.page), pageSize: 10, tagSlug: slug }),
    taxonomyApp.categories(),
    taxonomyApp.tags(),
  ]);

  return (
    <>
      <PageHeader label={t("tagLabel")} title={tag.name} />
      <div className="wrap pb-32">
        <BlogIndex basePath={`/blog/tag/${slug}`} result={result} categories={categories} tags={tags} activeTag={slug} />
      </div>
    </>
  );
}
