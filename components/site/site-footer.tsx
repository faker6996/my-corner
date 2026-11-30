import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/lib/models";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";
import { NAV_ITEMS, UNDERVERSE_DOCS_URL } from "@/lib/site";
import { Wordmark } from "@/components/ui/logo";

export async function SiteFooter() {
  const locale = (await getLocale()) as Locale;
  const [t, nav, site] = await Promise.all([getTranslations("footer"), getTranslations("nav"), settingsApp.site(locale)]);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line">
      <div className="wrap grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="display max-w-md text-4xl md:text-5xl">{t("signoff")}</p>
          {site.contact.email && (
            <a href={`mailto:${site.contact.email}`} className="link-draw mt-6 inline-block font-mono text-sm">
              {site.contact.email}
            </a>
          )}
        </div>

        <nav aria-label={t("siteLinks")} className="md:col-span-3">
          <p className="eyebrow mb-4">{t("site")}</p>
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="link-draw inline-flex min-h-9 items-center text-sm">
                  {nav(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <p className="eyebrow mb-4">{t("elsewhere")}</p>
          <ul className="space-y-1">
            {site.contact.socials.map((social) => (
              <li key={social.url}>
                <a href={social.url} target="_blank" rel="noopener noreferrer me" className="link-draw inline-flex min-h-9 items-center text-sm">
                  {social.label}
                </a>
              </li>
            ))}
            <li>
              <a href={UNDERVERSE_DOCS_URL} target="_blank" rel="noopener noreferrer" className="link-draw inline-flex min-h-9 items-center text-sm">
                Underverse UI
              </a>
            </li>
            <li>
              <a href="/rss.xml" className="link-draw inline-flex min-h-9 items-center text-sm">
                RSS
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="wrap">
        <div className="flex flex-col gap-2 border-t border-line py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} {site.profile.name}
        </p>
        <p className="flex items-center gap-2">
          <Wordmark markOnly className="[&_svg]:size-4" /> {t("builtWith")}
        </p>
        </div>
      </div>
    </footer>
  );
}
