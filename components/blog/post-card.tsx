import { CoverImage } from "@/components/ui/cover-image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { PostSummary } from "@/lib/models";
import { cn } from "@/lib/utils";

/** Editorial list row: date column, title + excerpt, optional cover on the right. */
export async function PostRow({ post, index }: { post: PostSummary; index?: number }) {
  const [t, format] = await Promise.all([getTranslations("blog"), getFormatter()]);
  return (
    <article className="group relative grid gap-4 border-t border-line py-8 md:grid-cols-12 md:gap-8">
      <div className="eyebrow flex gap-3 md:col-span-2 md:flex-col md:gap-1">
        {index !== undefined && <span className="text-signal-ink">{String(index + 1).padStart(2, "0")}</span>}
        {post.publishedAt && <time dateTime={post.publishedAt}>{format.dateTime(new Date(post.publishedAt), { dateStyle: "medium" })}</time>}
      </div>
      <div className={cn(post.coverImageUrl ? "md:col-span-7" : "md:col-span-10")}>
        <h3 className="display text-3xl md:text-4xl">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">
              {post.title}
            </span>
          </Link>
        </h3>
        {post.excerpt && <p className="mt-3 line-clamp-2 max-w-2xl text-muted-foreground">{post.excerpt}</p>}
        <p className="eyebrow mt-4 flex flex-wrap gap-x-3 gap-y-1">
          {post.category && <span>{post.category.name}</span>}
          <span>{t("readingTime", { minutes: post.readingMinutes })}</span>
          {post.locale === "en" && <span>EN</span>}
        </p>
      </div>
      {post.coverImageUrl && (
        <div className="zoom-frame relative aspect-21/9 rounded-md border border-line md:col-span-3 md:aspect-4/3">
          <CoverImage src={post.coverImageUrl} alt={post.title} fill sizes="(min-width: 768px) 280px, 100vw" className="object-cover" />
        </div>
      )}
    </article>
  );
}
