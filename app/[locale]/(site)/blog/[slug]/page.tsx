import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ArticleBody } from "@/components/blog/article-body";
import { Comments } from "@/components/blog/comments";
import { PostActions } from "@/components/blog/post-actions";
import { PostRow } from "@/components/blog/post-card";
import { MobileTableOfContents, TableOfContents } from "@/components/blog/toc";
import { ViewTracker } from "@/components/blog/view-tracker";
import { ArticleJsonLd, BreadcrumbJsonLd } from "@/components/site/json-ld";
import { SectionHeading } from "@/components/site/primitives";
import { CoverImage } from "@/components/ui/cover-image";
import { Link } from "@/i18n/navigation";
import { articleImageUrls, renderArticle } from "@/lib/content/render";
import type { Locale } from "@/lib/models";
import { imageSizes } from "@/lib/modules/media/media_module";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";
import { articleLanguages } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

type Props = { params: Promise<{ locale: Locale; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await postApp.getPublishedBySlug(slug);
  if (!post) return {};
  const description = post.seoDescription ?? post.excerpt ?? undefined;
  const [translations, site] = await Promise.all([postApp.translations(post), settingsApp.site(post.locale)]);
  const languages = articleLanguages([post, ...translations]);
  const author = post.guestAuthorName ?? site.profile.name;
  return {
    title: post.seoTitle ?? post.title,
    description,
    alternates: { canonical: `/${post.locale}/blog/${post.slug}`, languages },
    authors: [{ name: author }],
    keywords: post.tags.map((t) => t.name),
    openGraph: {
      type: "article",
      url: `/${post.locale}/blog/${post.slug}`,
      locale: post.locale === "vi" ? "vi_VN" : "en_US",
      authors: [author],
      section: post.category?.name,
      title: post.seoTitle ?? post.title,
      description,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      tags: post.tags.map((t) => t.name),
      ...(post.coverImageUrl ? { images: [{ url: post.coverImageUrl, alt: post.title }] } : {}),
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = await postApp.getPublishedBySlug(slug);
  if (!post) notFound();

  // Switching language on an article lands on its translation when one exists.
  const translations = await postApp.translations(post);
  const inPageLocale = translations.find((tr) => tr.locale === locale);
  if (post.locale !== locale && inPageLocale) redirect(`/${locale}/blog/${inPageLocale.slug}`);

  const [t, format, related, site, sizes] = await Promise.all([
    getTranslations("blog"),
    getFormatter(),
    postApp.related(post),
    settingsApp.site(locale),
    imageSizes(articleImageUrls(post.content)),
  ]);
  const otherLanguage = translations.find((tr) => tr.locale !== post.locale);
  // Figure labels follow the article's own language, not the page locale.
  const { html, toc } = renderArticle(post.content, { figureLabel: post.locale === "vi" ? "Hình" : "Figure", imageSizes: sizes });
  const url = absoluteUrl(`/${post.locale}/blog/${post.slug}`);

  return (
    <article>
      <ArticleJsonLd post={post} authorName={post.guestAuthorName ?? site.profile.name} authorIsOwner={!post.guestAuthorName} url={url} />
      <BreadcrumbJsonLd
        items={[
          { name: t("label"), url: absoluteUrl(`/${post.locale}/blog`) },
          ...(post.category ? [{ name: post.category.name, url: absoluteUrl(`/${post.locale}/blog/category/${post.category.slug}`) }] : []),
          { name: post.title, url },
        ]}
      />
      <ViewTracker postId={post.id} />

      <header className="wrap pb-10 pt-16 md:pt-24" data-enter>
        <p className="eyebrow mb-6 flex flex-wrap gap-x-3 gap-y-1" style={{ "--i": 0 } as React.CSSProperties}>
          <Link href="/blog" className="link-draw">
            {t("label")}
          </Link>
          {post.category && (
            <>
              <span aria-hidden>/</span>
              <Link href={`/blog/category/${post.category.slug}`} className="link-draw">
                {post.category.name}
              </Link>
            </>
          )}
        </p>
        <h1 className="display max-w-5xl text-5xl md:text-7xl" style={{ "--i": 1 } as React.CSSProperties}>
          {post.title}
        </h1>
        {post.excerpt && (
          <p className="mt-6 max-w-3xl text-xl text-muted-foreground" style={{ "--i": 2 } as React.CSSProperties}>
            {post.excerpt}
          </p>
        )}
        <p className="eyebrow mt-8 flex flex-wrap gap-x-4 gap-y-1" style={{ "--i": 3 } as React.CSSProperties}>
          <span>{post.guestAuthorName ? t("guestByline", { name: post.guestAuthorName }) : site.profile.name}</span>
          {post.publishedAt && <time dateTime={post.publishedAt}>{format.dateTime(new Date(post.publishedAt), { dateStyle: "long" })}</time>}
          <span>{t("readingTime", { minutes: post.readingMinutes })}</span>
          {otherLanguage && (
            <Link href={`/blog/${otherLanguage.slug}`} locale={otherLanguage.locale} className="link-draw text-signal-ink" hrefLang={otherLanguage.locale}>
              {t("readIn", { language: otherLanguage.locale })}
            </Link>
          )}
        </p>
      </header>

      {post.coverImageUrl && (
        <div className="wrap mb-14">
          <div className="relative aspect-21/9 overflow-hidden rounded-lg border border-line bg-muted">
            <CoverImage src={post.coverImageUrl} alt={post.title} fill priority sizes="(min-width: 1200px) 1120px, 100vw" className="object-cover" />
          </div>
        </div>
      )}

      <div className="wrap grid gap-12 pb-20 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          {toc.length > 1 && <MobileTableOfContents items={toc} />}
          <ArticleBody html={html} />

          {post.tags.length > 0 && (
            <ul className="mt-12 flex flex-wrap gap-2" aria-label={t("tags")}>
              {post.tags.map((tag) => (
                <li key={tag.id}>
                  <Link
                    href={`/blog/tag/${tag.slug}`}
                    className="inline-flex min-h-9 items-center rounded-full border border-line px-3 font-mono text-xs text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                  >
                    #{tag.slug}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-10 border-t border-line pt-6">
            <PostActions postId={post.id} title={post.title} url={url} initialLikes={post.likeCount} />
          </div>
        </div>

        {toc.length > 1 && (
          <aside className="hidden lg:col-span-3 lg:col-start-10 lg:block">
            <TableOfContents items={toc} />
          </aside>
        )}
      </div>

      <section className="wrap pb-20" aria-labelledby="comments">
        <div className="lg:w-2/3">
          <Comments postId={post.id} allowComments={post.allowComments} />
        </div>
      </section>

      {related.length > 0 && (
        <section className="wrap pb-32" aria-labelledby="related">
          <SectionHeading index="—" label={t("relatedLabel")} title={<span id="related">{t("relatedTitle")}</span>} />
          <div className="border-b border-line">
            {related.map((item) => (
              <PostRow key={item.id} post={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
