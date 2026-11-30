import { connection } from "next/server";
import type { ReactNode } from "react";
import { getLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader, type NavWork, type NavWorkItem } from "@/components/site/site-header";
import type { Locale } from "@/lib/models";
import { projectApp, type ShowcaseProject } from "@/lib/modules/projects/applications/project_app";
import { UNDERVERSE_NPM } from "@/lib/site";

const toItem = (p: ShowcaseProject): NavWorkItem => ({
  title: p.title,
  description: p.description,
  href: p.docsUrl ?? p.repoUrl ?? p.demoUrl ?? "/projects",
  meta: p.npm ? `v${p.npm.version}` : (p.tech[0] ?? null),
});

async function navWork(locale: Locale): Promise<NavWork> {
  const showcase = await projectApp.showcase(locale);
  const underverse = showcase.libraries.find((l) => l.npmPackage === UNDERVERSE_NPM);
  return {
    libraries: showcase.libraries.map(toItem),
    projects: showcase.featured.map(toItem),
    spotlight: underverse
      ? { title: underverse.title, install: `npm i ${UNDERVERSE_NPM}`, version: underverse.npm?.version ?? null, docsUrl: underverse.docsUrl }
      : null,
  };
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  // Render per request (data itself is served from the tagged cache), so builds never need the database.
  await connection();
  const work = await navWork((await getLocale()) as Locale);
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader work={work} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
