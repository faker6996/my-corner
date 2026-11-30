import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLink, PageHeader, SectionHeading } from "@/components/site/primitives";
import { LibrarySpotlight, ProjectCard } from "@/components/site/projects";
import { RepoExplorer } from "@/components/site/repo-explorer";
import type { Locale } from "@/lib/models";
import { projectApp } from "@/lib/modules/projects/applications/project_app";
import { GITHUB_URL } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "projects" });
  return { title: t("title"), description: t("lead"), alternates: { canonical: `/${locale}/projects`, languages: { vi: "/vi/projects", en: "/en/projects" } } };
}

export default async function ProjectsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, showcase] = await Promise.all([getTranslations("projects"), projectApp.showcase(locale)]);
  let index = 0;
  const next = () => String(++index).padStart(2, "0");

  return (
    <>
      <PageHeader label={t("label")} title={t("title")} lead={t("lead")}>
        <div className="mt-8">
          <ArrowLink href={GITHUB_URL} external>
            github.com/faker6996
          </ArrowLink>
        </div>
      </PageHeader>

      {showcase.libraries.length > 0 && (
        <section className="wrap pb-24" aria-labelledby="libraries">
          <SectionHeading index={next()} label={t("librariesLabel")} title={<span id="libraries">{t("librariesTitle")}</span>} />
          <div className="space-y-6">
            {showcase.libraries.map((library) => (
              <LibrarySpotlight key={library.id} library={library} />
            ))}
          </div>
        </section>
      )}

      {showcase.featured.length > 0 && (
        <section className="wrap pb-24" aria-labelledby="featured">
          <SectionHeading index={next()} label={t("featuredLabel")} title={<span id="featured">{t("featuredTitle")}</span>} />
          <div className="grid gap-6 md:grid-cols-2">
            {showcase.featured.map((project, i) => (
              <ProjectCard key={project.id} project={project} index={i} />
            ))}
          </div>
        </section>
      )}

      <section className="wrap pb-32" aria-labelledby="repos">
        <SectionHeading index={next()} label="GitHub" title={<span id="repos">{t("reposTitle")}</span>} />
        {showcase.repos.length > 0 ? <RepoExplorer repos={showcase.repos} /> : <p className="text-muted-foreground">{t("reposUnavailable")}</p>}
      </section>
    </>
  );
}
