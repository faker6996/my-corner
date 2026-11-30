import "server-only";
import { cached, invalidate, TAGS } from "@/lib/core/cache";
import { isUniqueViolation } from "@/lib/core/db";
import { fetchGithubRepos } from "@/lib/integrations/github";
import { fetchNpmPackage } from "@/lib/integrations/npm";
import { conflict, notFound } from "@/lib/http/errors";
import type { DocLink, GithubRepo, Locale, NpmPackageInfo, Project } from "@/lib/models";
import { projectRepo } from "../repositories/project_repo";
import type { DocLinkInput, ProjectInput } from "../schemas";

export interface ShowcaseProject extends Project {
  description: string | null;
  repo: GithubRepo | null;
  npm: NpmPackageInfo | null;
}

export interface Showcase {
  featured: ShowcaseProject[];
  libraries: ShowcaseProject[];
  repos: GithubRepo[];
}

export interface DocCard extends DocLink {
  description: string | null;
  npm: NpmPackageInfo | null;
}

const localized = (vi: string | null, en: string | null, locale: Locale) => (locale === "en" ? en || vi : vi || en);

async function buildShowcase(locale: Locale): Promise<Showcase> {
  const [projects, repos, hidden] = await Promise.all([projectRepo.projects(), fetchGithubRepos(), projectRepo.hiddenRepos()]);
  const repoByName = new Map(repos.map((r) => [r.fullName.toLowerCase(), r]));

  const enriched = await Promise.all(
    projects.map(async (p): Promise<ShowcaseProject> => {
      const repo = p.repoFullName ? (repoByName.get(p.repoFullName.toLowerCase()) ?? null) : null;
      return {
        ...p,
        description: localized(p.descriptionVi, p.descriptionEn, locale) ?? repo?.description ?? null,
        repoUrl: p.repoUrl ?? repo?.url ?? null,
        demoUrl: p.demoUrl ?? repo?.homepage ?? null,
        repo,
        npm: p.npmPackage ? await fetchNpmPackage(p.npmPackage) : null,
      };
    }),
  );

  const hiddenSet = new Set(hidden.map((h) => h.toLowerCase()));
  return {
    featured: enriched.filter((p) => p.isFeatured && p.kind !== "library"),
    libraries: enriched.filter((p) => p.kind === "library"),
    repos: repos.filter((r) => !r.isFork && !hiddenSet.has(r.fullName.toLowerCase())),
  };
}

async function buildDocs(locale: Locale): Promise<DocCard[]> {
  const links = await projectRepo.docLinks(true);
  return Promise.all(
    links.map(async (d) => ({
      ...d,
      description: localized(d.descriptionVi, d.descriptionEn, locale),
      npm: d.npmPackage ? await fetchNpmPackage(d.npmPackage) : null,
    })),
  );
}

async function guardUnique<T>(op: () => Promise<T>): Promise<T> {
  try {
    return await op();
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict("This repository is already linked to another project");
    throw error;
  }
}

const showcaseCached = cached(buildShowcase, "projects:showcase", [TAGS.projects, TAGS.github]);
const docsCached = cached(buildDocs, "docs:list", [TAGS.docs]);

export const projectApp = {
  showcase: (locale: Locale) => showcaseCached(locale),
  docs: (locale: Locale) => docsCached(locale),

  // ---- Admin -----------------------------------------------------------------

  listProjects: () => projectRepo.projects(),

  async githubOverview() {
    const [repos, hidden] = await Promise.all([fetchGithubRepos(), projectRepo.hiddenRepos()]);
    const hiddenSet = new Set(hidden.map((h) => h.toLowerCase()));
    return repos.map((r) => ({ ...r, hidden: hiddenSet.has(r.fullName.toLowerCase()) }));
  },

  async setRepoHidden(fullName: string, hidden: boolean) {
    await projectRepo.setRepoHidden(fullName, hidden);
    invalidate(TAGS.projects);
  },

  async createProject(input: ProjectInput) {
    const id = await guardUnique(() => projectRepo.insertProject(input));
    invalidate(TAGS.projects);
    return id;
  },

  async updateProject(id: number, input: ProjectInput) {
    if (!(await guardUnique(() => projectRepo.updateProject(id, input)))) throw notFound("Project not found");
    invalidate(TAGS.projects);
  },

  async deleteProject(id: number) {
    if (!(await projectRepo.deleteProject(id))) throw notFound("Project not found");
    invalidate(TAGS.projects);
  },

  listDocLinks: () => projectRepo.docLinks(false),

  async createDocLink(input: DocLinkInput) {
    const id = await projectRepo.insertDocLink(input);
    invalidate(TAGS.docs);
    return id;
  },

  async updateDocLink(id: number, input: DocLinkInput) {
    if (!(await projectRepo.updateDocLink(id, input))) throw notFound("Doc link not found");
    invalidate(TAGS.docs);
  },

  async deleteDocLink(id: number) {
    if (!(await projectRepo.deleteDocLink(id))) throw notFound("Doc link not found");
    invalidate(TAGS.docs);
  },
};
