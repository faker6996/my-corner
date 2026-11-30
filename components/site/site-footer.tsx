import { getLocale, getTranslations } from "next-intl/server";
import { Wordmark } from "@/components/ui/logo";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/lib/models";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";
import { NAV_ITEMS, UNDERVERSE_DOCS_URL } from "@/lib/site";
import { CloseRow } from "./close-row";

const footerLink = "link-draw inline-flex min-h-11 items-center text-sm md:min-h-9 text-background/80 hover:text-background";

/** footer.closing on the inverse ground: the close row, then the statement footer. */
export async function SiteFooter() {
  const locale = (await getLocale()) as Locale;
  const [t, nav, home, site] = await Promise.all([getTranslations("footer"), getTranslations("nav"), getTranslations("home"), settingsApp.site(locale)]);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-foreground text-background">
      <CloseRow label={t("closeLabel")} title={home("contactTitle")} line={t("closeLine")} cta={home("contactCta")} />

      <div className="wrap">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 border-t border-background/15 py-14 md:grid-cols-12 md:py-16">
          <div className="col-span-2 md:col-span-6">
            <p className="display max-w-md text-4xl md:text-5xl">{t("signoff")}</p>
            {site.contact.email && (
              <a href={`mailto:${site.contact.email}`} className="link-draw mt-6 inline-block break-all font-mono text-sm text-background/80">
                {site.contact.email}
              </a>
            )}
          </div>

          <nav aria-label={t("siteLinks")} className="md:col-span-3">
            <p className="eyebrow mb-4 !text-background/50">{t("site")}</p>
            <ul className="md:space-y-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className={footerLink}>
                    {nav(item.key)}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/write" className={footerLink}>
                  {nav("write")}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="md:col-span-3">
            <p className="eyebrow mb-4 !text-background/50">{t("elsewhere")}</p>
            <ul className="md:space-y-1">
              {site.contact.socials.map((social) => (
                <li key={social.url}>
                  <a href={social.url} target="_blank" rel="noopener noreferrer me" className={footerLink}>
                    {social.label}
                  </a>
                </li>
              ))}
              <li>
                <a href={UNDERVERSE_DOCS_URL} target="_blank" rel="noopener noreferrer" className={footerLink}>
                  Underverse UI
                </a>
              </li>
              <li>
                <a href="/rss.xml" className={footerLink}>
                  RSS
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-background/15 py-6 text-xs text-background/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.profile.name}
          </p>
          <p className="flex items-center gap-2">
            <Wordmark markOnly className="[&_svg]:size-4 [&_rect]:fill-[var(--background)] [&_path]:stroke-[var(--foreground)]" /> {t("builtWith")}
          </p>
        </div>
      </div>
    </footer>
  );
}
