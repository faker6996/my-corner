import { getFormatter, getTranslations } from "next-intl/server";
import { Badge } from "@underverse-ui/underverse";
import { AdminHeader } from "@/components/admin/admin-shell";
import { DeletePostButton } from "@/components/admin/posts/delete-post-button";
import { Link } from "@/i18n/navigation";
import type { PostStatus } from "@/lib/models";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { adminListQuerySchema } from "@/lib/modules/posts/schemas";
import { cn } from "@/lib/utils";

const STATUS_VARIANT: Record<PostStatus, "success" | "warning" | "outline"> = { published: "success", scheduled: "warning", draft: "outline" };

export default async function AdminPostsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const parsed = adminListQuerySchema.safeParse(await searchParams);
  const filter = parsed.success ? parsed.data : { page: 1, pageSize: 20 };
  const [t, ts, format, result] = await Promise.all([
    getTranslations("admin.posts"),
    getTranslations("admin.status"),
    getFormatter(),
    postApp.listForAdmin(filter),
  ]);

  const listHref = (status: PostStatus | undefined, page = 1) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (filter.q) params.set("q", filter.q);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/admin/posts?${qs}` : "/admin/posts";
  };

  return (
    <>
      <AdminHeader
        title={t("title")}
        actions={
          <Link href="/admin/posts/new" className="inline-flex min-h-10 items-center rounded-md bg-foreground px-4 text-sm font-medium text-background">
            {t("new")}
          </Link>
        }
      />

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="flex flex-wrap gap-1" aria-label={t("filter")}>
          {([undefined, "published", "draft", "scheduled"] as const).map((status) => (
            <Link
              key={status ?? "all"}
              href={listHref(status)}
              className={cn(
                "inline-flex min-h-9 items-center rounded-md px-3 text-sm",
                filter.status === status ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {status ? ts(status) : t("all")}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          {filter.status && <input type="hidden" name="status" value={filter.status} />}
          <label htmlFor="post-search" className="sr-only">
            {t("search")}
          </label>
          <input
            id="post-search"
            name="q"
            defaultValue={filter.q}
            placeholder={t("search")}
            className="h-10 w-64 rounded-md border border-line-strong bg-card px-3 text-sm outline-none focus:border-foreground"
          />
        </form>
      </div>

      {result.items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong p-10 text-center text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line text-left">
              <tr className="eyebrow">
                <th className="px-4 py-3 font-normal">{t("colTitle")}</th>
                <th className="px-4 py-3 font-normal">{t("colStatus")}</th>
                <th className="px-4 py-3 font-normal">{t("colDate")}</th>
                <th className="px-4 py-3 text-right font-normal">{t("colStats")}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {result.items.map((post) => (
                <tr key={post.id} className="border-b border-line last:border-0 hover:bg-muted/50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/posts/${post.id}`} className="font-medium hover:underline">
                      {post.title}
                    </Link>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      /{post.slug} · {post.locale.toUpperCase()}
                      {post.category && ` · ${post.category.name}`}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_VARIANT[post.status]} size="sm">
                      {ts(post.status)}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {format.dateTime(new Date(post.publishedAt ?? post.updatedAt), { dateStyle: "medium" })}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                    {post.viewCount} · {post.likeCount} · {post.commentCount}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      {post.status !== "draft" && (
                        <Link href={`/blog/${post.slug}`} target="_blank" className="inline-flex min-h-9 items-center rounded-md px-2 text-sm text-muted-foreground hover:bg-muted">
                          {t("view")}
                        </Link>
                      )}
                      <DeletePostButton id={post.id} title={post.title} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result.totalPages > 1 && (
        <nav className="mt-6 flex items-center justify-between font-mono text-sm" aria-label={t("pagination")}>
          {result.page > 1 ? <Link href={listHref(filter.status, result.page - 1)}>← {t("prev")}</Link> : <span />}
          <span className="text-muted-foreground">
            {result.page} / {result.totalPages}
          </span>
          {result.page < result.totalPages ? <Link href={listHref(filter.status, result.page + 1)}>{t("next")} →</Link> : <span />}
        </nav>
      )}
    </>
  );
}
