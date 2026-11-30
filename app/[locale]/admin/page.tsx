import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { Link } from "@/i18n/navigation";
import { statsApp } from "@/lib/modules/stats/stats_module";

export default async function DashboardPage() {
  const [t, stats] = await Promise.all([getTranslations("admin.dashboard"), statsApp.dashboard()]);

  const tiles = [
    { label: t("published"), value: stats.publishedPosts, href: "/admin/posts?status=published" },
    { label: t("drafts"), value: stats.draftPosts, href: "/admin/posts?status=draft" },
    { label: t("scheduled"), value: stats.scheduledPosts, href: "/admin/posts?status=scheduled" },
    { label: t("views"), value: stats.totalViews },
    { label: t("likes"), value: stats.totalLikes },
    { label: t("comments7"), value: stats.commentsLast7Days, href: "/admin/comments" },
    { label: t("newMessages"), value: stats.newMessages, href: "/admin/messages" },
  ];

  return (
    <>
      <AdminHeader
        title={t("title")}
        actions={
          <Link href="/admin/posts/new" className="inline-flex min-h-10 items-center rounded-md bg-foreground px-4 text-sm font-medium text-background">
            {t("newPost")}
          </Link>
        }
      />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-4">
        {tiles.map((tile) => {
          const body = (
            <>
              <dt className="eyebrow">{tile.label}</dt>
              <dd className="display mt-2 text-5xl tabular-nums">{tile.value.toLocaleString()}</dd>
            </>
          );
          return tile.href ? (
            <Link key={tile.label} href={tile.href} className="bg-card p-5 transition-colors hover:bg-muted">
              {body}
            </Link>
          ) : (
            <div key={tile.label} className="bg-card p-5">
              {body}
            </div>
          );
        })}
      </dl>

      <section className="mt-10 rounded-lg border border-line bg-card p-6">
        <h2 className="text-lg font-medium">{t("contentTitle")}</h2>
        {stats.missingContent.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t("contentComplete")}</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted-foreground">{t("contentMissing")}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {stats.missingContent.map((item) => (
                <li key={item} className="rounded-full border border-line px-3 py-1 font-mono text-xs">
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/admin/content" className="link-draw mt-4 inline-flex min-h-10 items-center text-sm font-medium">
              {t("fillContent")} →
            </Link>
          </>
        )}
      </section>
    </>
  );
}
