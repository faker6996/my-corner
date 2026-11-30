import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Download } from "lucide-react";
import { CoverImage } from "@/components/ui/cover-image";
import { ProfilePageJsonLd } from "@/components/site/json-ld";
import { ArrowLink, ButtonLink, PageHeader, SectionHeading } from "@/components/site/primitives";
import { makeExcerpt } from "@/lib/content/text";
import type { Locale } from "@/lib/models";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";
import { absoluteUrl } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const [t, site] = await Promise.all([getTranslations({ locale, namespace: "about" }), settingsApp.site(locale)]);
  // The intro entered in /admin describes the person; the layout's site-wide description does not.
  const description = site.profile.intro ? makeExcerpt(site.profile.intro, 160) : undefined;
  return { title: t("title"), ...(description ? { description } : {}), ...pageMeta(locale, "/about") };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, site] = await Promise.all([getTranslations("about"), settingsApp.site(locale)]);
  const { profile, skills, experience, contact } = site;
  let index = 0;
  const next = () => String(++index).padStart(2, "0");

  return (
    <>
      <ProfilePageJsonLd site={site} url={absoluteUrl(`/${locale}/about`)} />
      <PageHeader label={t("label")} title={profile.name} lead={profile.headline || undefined}>
        {contact.cvUrl && (
          <div className="mt-8">
            <ButtonLink href={contact.cvUrl} external>
              <Download className="size-4" aria-hidden /> {t("downloadCv")}
            </ButtonLink>
          </div>
        )}
      </PageHeader>

      <section className="wrap grid gap-12 pb-24 md:grid-cols-12">
        {contact.avatarUrl && (
          <div className="relative aspect-4/5 overflow-hidden rounded-lg border border-line bg-muted md:col-span-4">
            <CoverImage src={contact.avatarUrl} alt={profile.name} fill sizes="(min-width: 768px) 380px, 100vw" className="object-cover" priority />
          </div>
        )}
        <div className={contact.avatarUrl ? "md:col-span-7 md:col-start-6" : "md:col-span-8"}>
          {profile.bio ? (
            <div className="space-y-5 text-lg leading-relaxed text-ink-soft">
              {profile.bio.split(/\n{2,}/).map((paragraph, i) => (
                <p key={i} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-lg text-muted-foreground">{profile.intro || t("bioEmpty")}</p>
          )}
          <dl className="mt-10 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
            {profile.location && (
              <div>
                <dt className="eyebrow">{t("location")}</dt>
                <dd className="mt-1">{profile.location}</dd>
              </div>
            )}
            {contact.email && (
              <div>
                <dt className="eyebrow">{t("email")}</dt>
                <dd className="mt-1">
                  <a href={`mailto:${contact.email}`} className="link-draw">
                    {contact.email}
                  </a>
                </dd>
              </div>
            )}
            {contact.socials.map((social) => (
              <div key={social.url}>
                <dt className="eyebrow">{social.label}</dt>
                <dd className="mt-1">
                  <ArrowLink href={social.url} external className="min-h-0">
                    {social.url.replace(/^https?:\/\/(www\.)?/, "")}
                  </ArrowLink>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {experience.items.length > 0 && (
        <section className="wrap pb-24" aria-labelledby="experience">
          <SectionHeading index={next()} label={t("experienceLabel")} title={<span id="experience">{t("experienceTitle")}</span>} />
          <ol>
            {experience.items.map((item, i) => (
              <li key={i} className="grid gap-2 border-t border-line py-8 md:grid-cols-12 md:gap-8">
                <p className="eyebrow md:col-span-3">{item.period}</p>
                <div className="md:col-span-9">
                  <h3 className="text-xl font-medium">
                    {item.role}
                    {item.company && (
                      <>
                        {" "}
                        <span className="text-muted-foreground">·</span>{" "}
                        {item.url ? (
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="link-draw">
                            {item.company}
                          </a>
                        ) : (
                          item.company
                        )}
                      </>
                    )}
                  </h3>
                  {item.description && <p className="mt-2 max-w-2xl whitespace-pre-line text-muted-foreground">{item.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {skills.groups.length > 0 && (
        <section className="wrap pb-32" aria-labelledby="skills">
          <SectionHeading index={next()} label={t("skillsLabel")} title={<span id="skills">{t("skillsTitle")}</span>} />
          <dl className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {skills.groups.map((group) => (
              <div key={group.title} className="border-t border-line pt-4">
                <dt className="eyebrow mb-3">{group.title}</dt>
                <dd>
                  <ul className="flex flex-wrap gap-x-4 gap-y-2">
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
