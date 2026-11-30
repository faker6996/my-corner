import type { CSSProperties } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PostRow } from "@/components/blog/post-card";
import { CopyCommand } from "@/components/site/copy-command";
import { ArrowLink, ButtonLink, EmptyState, SectionHeading } from "@/components/site/primitives";
import { LibrarySpotlight, ProjectCard, RepoCard } from "@/components/site/projects";
import { PersonJsonLd } from "@/components/site/json-ld";
import { WordHighlight } from "@/components/site/word-highlight";
import type { Locale } from "@/lib/models";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { projectApp } from "@/lib/modules/projects/applications/project_app";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";
import { UNDERVERSE_NPM } from "@/lib/site";
import { formatNumber } from "@/lib/utils";

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, site, showcase, latest] = await Promise.all([
    getTranslations("home"),
    settingsApp.site(locale),
    projectApp.showcase(locale),
    postApp.listPublished({ locale, page: 1, pageSize: 3 }),
  ]);

  const { profile, skills } = site;
  const underverse = showcase.libraries.find((l) => l.npmPackage === UNDERVERSE_NPM) ?? showcase.libraries[0];
  const featured = showcase.featured.slice(0, 4);
  // The hero already presents Underverse; other libraries and featured work go below,
  // falling back to the latest public repositories until projects are curated in /admin.
  const otherLibraries = showcase.libraries.filter((l) => l !== underverse);
  const recentRepos = featured.length ? [] : showcase.repos.filter((r) => !r.isArchived).slice(0, 6);

  return (
    <>
      <PersonJsonLd site={site} />

      {/* Hero ------------------------------------------------------------- */}
      <section className="wrap grid min-h-[calc(100dvh-4rem)] content-center gap-12 py-16 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-7" data-enter>
          <p className="eyebrow mb-8" style={stagger(0)}>
            {profile.name}
            {profile.location && ` — ${profile.location}`}
          </p>
          <h1 className="display text-[clamp(3rem,7.4vw,6.5rem)] tracking-[-0.025em]" style={stagger(1)}>
            {profile.headline || t("heroFallback")}
            <span className="cursor" aria-hidden />
          </h1>
          <p className="mt-8 max-w-xl text-lg text-muted-foreground md:text-xl" style={stagger(2)}>
            {profile.intro || t("introFallback")}
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row" style={stagger(3)}>
            <ButtonLink href="/projects">{t("ctaProjects")}</ButtonLink>
            <ButtonLink href="/blog" variant="secondary">
              {t("ctaBlog")}
            </ButtonLink>
          </div>
          {profile.availability && (
            <p className="mt-8 inline-flex items-center gap-2 text-sm text-muted-foreground" style={stagger(4)}>
              <span aria-hidden className="size-2 rounded-full bg-success" />
              {profile.availability}
            </p>
          )}
        </div>

        {underverse && (
          <aside className="min-w-0 lg:col-span-5 lg:self-center" data-enter aria-label="Underverse UI">
            <div className="rounded-lg border border-line bg-card p-6 shadow-sm md:p-8" style={stagger(3)}>
              <div className="flex items-baseline justify-between gap-4">
                <p className="font-mono text-sm">{underverse.title}</p>
                {underverse.npm && <p className="eyebrow">v{underverse.npm.version}</p>}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{t("libraryLine")}</p>
              <div className="mt-6">
                <CopyCommand command={`npm i ${underverse.npmPackage}`} />
              </div>
              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-6">
                <div>
                  <dt className="eyebrow">{t("statComponents")}</dt>
                  <dd className="display mt-1 text-4xl">60+</dd>
                </div>
                <div>
                  <dt className="eyebrow">{t("statDownloads")}</dt>
                  <dd className="display mt-1 text-4xl">
                    {underverse.npm?.monthlyDownloads != null ? formatNumber(underverse.npm.monthlyDownloads, locale) : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow">{t("statRepos")}</dt>
                  <dd className="display mt-1 text-4xl">{showcase.repos.length || "—"}</dd>
                </div>
              </dl>
              {underverse.docsUrl && (
                <div className="mt-6">
                  <ArrowLink href={underverse.docsUrl} external>
                    {t("readDocs")}
                  </ArrowLink>
                </div>
              )}
            </div>
          </aside>
        )}
      </section>

      {/* Statement: the page's one dealt moment (word-highlight) ------------- */}
      <section className="border-t border-line" aria-label={t("statementLabel")}>
        <div className="wrap flex flex-col justify-center py-20 md:min-h-[80dvh] md:py-24">
          <p className="eyebrow mb-10">
            <span className="text-signal-ink">—</span> {t("statementLabel")}
          </p>
          <WordHighlight text={t("statement")} className="display max-w-5xl text-[clamp(2.4rem,5.2vw,4.75rem)] leading-[1.06]" />
        </div>
      </section>

      {/* Work ------------------------------------------------------------- */}
      <section className="wrap section-y" aria-labelledby="work">
        <SectionHeading
          index="01"
          label={t("workLabel")}
          title={<span id="work">{t("workTitle")}</span>}
          action={{ href: "/projects", label: t("workAll") }}
        />
        <div className="space-y-6">
          {otherLibraries.map((library) => (
            <LibrarySpotlight key={library.id} library={library} />
          ))}
          {featured.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2">
              {featured.map((project, i) => (
                <ProjectCard key={project.id} project={project} index={i} />
              ))}
            </div>
          )}
          {recentRepos.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recentRepos.map((repo) => (
                <RepoCard key={repo.fullName} repo={repo} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Writing ---------------------------------------------------------- */}
      <section className="wrap section-b" aria-labelledby="writing">
        <SectionHeading
          index="02"
          label={t("writingLabel")}
          title={<span id="writing">{t("writingTitle")}</span>}
          action={latest.total > 0 ? { href: "/blog", label: t("writingAll") } : undefined}
        />
        {latest.items.length > 0 ? (
          <div className="border-b border-line">
            {latest.items.map((post, i) => (
              <PostRow key={post.id} post={post} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState title={t("writingEmpty")} />
        )}
      </section>

      {/* About ------------------------------------------------------------ */}
      {(profile.bio || skills.groups.length > 0) && (
        <section className="wrap section-b" aria-labelledby="about">
          <SectionHeading index="03" label={t("aboutLabel")} title={<span id="about">{t("aboutTitle")}</span>} action={{ href: "/about", label: t("aboutMore") }} />
          <div className="grid gap-12 md:grid-cols-12">
            {/* First paragraph only: line-clamp on multi-paragraph pre-line text cuts mid-sentence. */}
            {profile.bio && <p className="whitespace-pre-line text-lg text-muted-foreground md:col-span-6">{profile.bio.split(/\n{2,}/)[0]}</p>}
            {skills.groups.length > 0 && (
              <dl className="grid gap-6 sm:grid-cols-2 md:col-span-6">
                {skills.groups.slice(0, 4).map((group) => (
                  <div key={group.title}>
                    <dt className="eyebrow mb-2">{group.title}</dt>
                    <dd className="text-sm leading-relaxed">{group.items.join(" · ")}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      )}

    </>
  );
}
