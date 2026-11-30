import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactForm } from "@/components/site/contact-form";
import { ArrowLink, PageHeader } from "@/components/site/primitives";
import type { Locale } from "@/lib/models";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("title"), description: t("lead"), alternates: { canonical: `/${locale}/contact`, languages: { vi: "/vi/contact", en: "/en/contact" } } };
}

export default async function ContactPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, site] = await Promise.all([getTranslations("contact"), settingsApp.site(locale)]);

  return (
    <>
      <PageHeader label={t("label")} title={t("title")} lead={t("lead")} />
      <section className="wrap grid gap-16 pb-32 md:grid-cols-12">
        <div className="md:col-span-7">
          <ContactForm />
        </div>
        <aside className="space-y-8 md:col-span-4 md:col-start-9">
          {site.contact.email && (
            <div>
              <p className="eyebrow mb-2">{t("emailDirect")}</p>
              <a href={`mailto:${site.contact.email}`} className="link-draw text-lg">
                {site.contact.email}
              </a>
            </div>
          )}
          {site.contact.socials.length > 0 && (
            <div>
              <p className="eyebrow mb-2">{t("elsewhere")}</p>
              <ul>
                {site.contact.socials.map((social) => (
                  <li key={social.url}>
                    <ArrowLink href={social.url} external>
                      {social.label}
                    </ArrowLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </section>
    </>
  );
}
