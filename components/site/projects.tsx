import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Star } from "lucide-react";
import { CoverImage } from "@/components/ui/cover-image";
import type { GithubRepo } from "@/lib/models";
import type { ShowcaseProject } from "@/lib/modules/projects/applications/project_app";
import { cn, formatNumber } from "@/lib/utils";
import { CopyCommand } from "./copy-command";
import { ArrowLink, Pill } from "./primitives";

// GitHub linguist colours for the languages that appear in the repos.
const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Rust: "#dea584",
  "C#": "#178600",
  Python: "#3572A5",
  "C++": "#f34b7d",
  Ruby: "#701516",
  Astro: "#ff5a03",
  Go: "#00ADD8",
  Java: "#b07219",
  HTML: "#e34c26",
  CSS: "#563d7c",
};

export function LanguageDot({ language }: { language: string | null }) {
  if (!language) return null;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="size-2.5 rounded-full" style={{ background: LANGUAGE_COLORS[language] ?? "var(--muted-ink)" }} />
      {language}
    </span>
  );
}

/** Link label for a docs URL: marketplace listings are named as such instead of "docs". */
function docsLabel(url: string, fallback: string): string {
  return new URL(url).hostname === "marketplace.visualstudio.com" ? "VS Code Marketplace" : fallback;
}

/** Install command: npm for packages, the VS Code CLI for marketplace extensions. */
function installCommand(library: ShowcaseProject): string | null {
  if (library.npmPackage) return `npm i ${library.npmPackage}`;
  const extension = library.docsUrl && new URL(library.docsUrl).searchParams.get("itemName");
  return extension ? `code --install-extension ${extension}` : null;
}

/** Compact card for a public GitHub repository (used when nothing is curated yet). */
export async function RepoCard({ repo }: { repo: GithubRepo }) {
  const format = await getFormatter();
  return (
    <article className="group relative flex flex-col rounded-lg border border-line bg-card p-6 card-lift">
      <div className="eyebrow flex items-center justify-between gap-4">
        <LanguageDot language={repo.language} />
        <time dateTime={repo.pushedAt}>{format.dateTime(new Date(repo.pushedAt), { month: "short", year: "numeric" })}</time>
      </div>
      <h3 className="mt-8 font-mono text-lg">
        <a href={repo.url} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0">
          <span className="link-draw">{repo.name}</span>
        </a>
      </h3>
      {repo.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{repo.description}</p>}
      <div className="eyebrow mt-auto flex gap-4 pt-6">
        <span className="inline-flex items-center gap-1">
          <Star className="size-3" aria-hidden /> {repo.stars}
        </span>
        {repo.license && <span>{repo.license}</span>}
      </div>
    </article>
  );
}

/** Large card for a curated project. */
export async function ProjectCard({ project, index }: { project: ShowcaseProject; index: number }) {
  const t = await getTranslations("projects");
  const href = project.demoUrl ?? project.repoUrl ?? project.docsUrl;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-line bg-card card-lift">
      {project.coverUrl ? (
        <div className="zoom-frame relative aspect-16/10 border-b border-line bg-muted">
          <CoverImage src={project.coverUrl} alt={project.title} fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
        </div>
      ) : (
        // No cover yet: a slim header row instead of an empty picture frame.
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <span className="font-mono text-sm text-muted-foreground">{project.repoFullName ?? project.title}</span>
          <span className="eyebrow text-signal-ink">{String(index + 1).padStart(2, "0")}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <div className="eyebrow mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <LanguageDot language={project.repo?.language ?? null} />
          {project.repo && (
            <span className="inline-flex items-center gap-1">
              <Star className="size-3" aria-hidden /> {project.repo.stars}
            </span>
          )}
          {project.repo?.license && <span>{project.repo.license}</span>}
        </div>
        <h3 className="display text-3xl">
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0">
              {project.title}
            </a>
          ) : (
            project.title
          )}
        </h3>
        {project.description && <p className="mt-3 text-muted-foreground">{project.description}</p>}
        {project.tech.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-1.5">
            {project.tech.map((item) => (
              <Pill key={item}>{item}</Pill>
            ))}
          </div>
        )}
        <div className="relative z-10 mt-auto flex flex-wrap gap-x-5 pt-6">
          {project.repoUrl && (
            <ArrowLink href={project.repoUrl} external>
              {t("source")}
            </ArrowLink>
          )}
          {project.docsUrl && (
            <ArrowLink href={project.docsUrl} external>
              {docsLabel(project.docsUrl, t("docs"))}
            </ArrowLink>
          )}
        </div>
      </div>
    </article>
  );
}

/** Open-source library spotlight with live npm data. */
export async function LibrarySpotlight({ library }: { library: ShowcaseProject }) {
  const [t, locale] = await Promise.all([getTranslations("projects"), getLocale()]);
  return (
    <article className="grid overflow-hidden rounded-lg border border-line bg-card md:grid-cols-12">
      <div className="min-w-0 p-6 md:col-span-7 md:p-10">
        <p className="eyebrow mb-4">{t("library")}</p>
        <h3 className="display text-[2.4rem] leading-none md:text-5xl">{library.title}</h3>
        {library.description && <p className="mt-4 max-w-xl text-muted-foreground md:text-lg">{library.description}</p>}
        <div className="mt-6 flex flex-wrap gap-x-6 md:mt-8">
          {library.docsUrl && (
            <ArrowLink href={library.docsUrl} external>
              {docsLabel(library.docsUrl, t("readDocs"))}
            </ArrowLink>
          )}
          {library.npmPackage && (
            <ArrowLink href={`https://www.npmjs.com/package/${library.npmPackage}`} external>
              npm
            </ArrowLink>
          )}
          {library.repoUrl && (
            <ArrowLink href={library.repoUrl} external>
              GitHub
            </ArrowLink>
          )}
        </div>
      </div>
      {/* Without npm stats there is nothing to push to the bottom: keep tech under the command, not stranded at the far edge. */}
      <div
        className={cn(
          "flex min-w-0 flex-col gap-6 border-t border-line bg-muted p-6 md:gap-8 md:col-span-5 md:border-l md:border-t-0 md:p-10",
          library.npm ? "justify-between" : "justify-start",
        )}
      >
        {installCommand(library) && <CopyCommand command={installCommand(library)!} />}
        <dl className="grid grid-cols-2 gap-6">
          {library.npm && (
            <div>
              <dt className="eyebrow">{t("version")}</dt>
              <dd className="display mt-1 text-3xl md:text-4xl">{library.npm.version}</dd>
            </div>
          )}
          {library.npm?.monthlyDownloads != null && (
            <div>
              <dt className="eyebrow">{t("downloads")}</dt>
              <dd className="display mt-1 text-3xl md:text-4xl">{formatNumber(library.npm.monthlyDownloads, locale)}</dd>
            </div>
          )}
          {library.tech.length > 0 && (
            <div className="col-span-2 flex flex-wrap gap-1.5">
              {library.tech.map((item) => (
                <Pill key={item}>{item}</Pill>
              ))}
            </div>
          )}
        </dl>
      </div>
    </article>
  );
}

