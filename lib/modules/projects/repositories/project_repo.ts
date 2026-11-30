import "server-only";
import { sql, sqlOne } from "@/lib/core/db";
import type { DocLink, Project, ProjectKind } from "@/lib/models";

interface ProjectRow {
  id: number;
  repo_full_name: string | null;
  title: string;
  description_vi: string | null;
  description_en: string | null;
  kind: ProjectKind;
  cover_url: string | null;
  repo_url: string | null;
  demo_url: string | null;
  docs_url: string | null;
  npm_package: string | null;
  tech: string[];
  is_featured: boolean;
  sort_order: number;
}

interface DocLinkRow {
  id: number;
  title: string;
  description_vi: string | null;
  description_en: string | null;
  url: string;
  npm_package: string | null;
  sort_order: number;
  is_active: boolean;
}

const toProject = (r: ProjectRow): Project => ({
  id: r.id,
  repoFullName: r.repo_full_name,
  title: r.title,
  descriptionVi: r.description_vi,
  descriptionEn: r.description_en,
  kind: r.kind,
  coverUrl: r.cover_url,
  repoUrl: r.repo_url,
  demoUrl: r.demo_url,
  docsUrl: r.docs_url,
  npmPackage: r.npm_package,
  tech: r.tech,
  isFeatured: r.is_featured,
  sortOrder: r.sort_order,
});

const toDocLink = (r: DocLinkRow): DocLink => ({
  id: r.id,
  title: r.title,
  descriptionVi: r.description_vi,
  descriptionEn: r.description_en,
  url: r.url,
  npmPackage: r.npm_package,
  sortOrder: r.sort_order,
  isActive: r.is_active,
});

export type ProjectWrite = Omit<Project, "id">;
export type DocLinkWrite = Omit<DocLink, "id">;

const projectValues = (d: ProjectWrite) => [
  d.repoFullName, d.title, d.descriptionVi, d.descriptionEn, d.kind, d.coverUrl, d.repoUrl, d.demoUrl, d.docsUrl,
  d.npmPackage, d.tech, d.isFeatured, d.sortOrder,
];

const docValues = (d: DocLinkWrite) => [d.title, d.descriptionVi, d.descriptionEn, d.url, d.npmPackage, d.sortOrder, d.isActive];

export const projectRepo = {
  async projects(): Promise<Project[]> {
    return (await sql<ProjectRow>(`SELECT * FROM projects ORDER BY sort_order, title`)).map(toProject);
  },

  async insertProject(d: ProjectWrite): Promise<number> {
    const row = await sqlOne<{ id: number }>(
      `INSERT INTO projects (repo_full_name, title, description_vi, description_en, kind, cover_url, repo_url, demo_url, docs_url,
         npm_package, tech, is_featured, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
      projectValues(d),
    );
    return row!.id;
  },

  async updateProject(id: number, d: ProjectWrite): Promise<boolean> {
    const rows = await sql(
      `UPDATE projects SET repo_full_name = $2, title = $3, description_vi = $4, description_en = $5, kind = $6, cover_url = $7,
         repo_url = $8, demo_url = $9, docs_url = $10, npm_package = $11, tech = $12, is_featured = $13, sort_order = $14
       WHERE id = $1 RETURNING id`,
      [id, ...projectValues(d)],
    );
    return rows.length > 0;
  },

  async deleteProject(id: number): Promise<boolean> {
    return (await sql(`DELETE FROM projects WHERE id = $1 RETURNING id`, [id])).length > 0;
  },

  async hiddenRepos(): Promise<string[]> {
    return (await sql<{ repo_full_name: string }>(`SELECT repo_full_name FROM hidden_repos`)).map((r) => r.repo_full_name);
  },

  async setRepoHidden(fullName: string, hidden: boolean): Promise<void> {
    if (hidden) await sql(`INSERT INTO hidden_repos (repo_full_name) VALUES ($1) ON CONFLICT DO NOTHING`, [fullName]);
    else await sql(`DELETE FROM hidden_repos WHERE repo_full_name = $1`, [fullName]);
  },

  async docLinks(activeOnly: boolean): Promise<DocLink[]> {
    const rows = await sql<DocLinkRow>(`SELECT * FROM doc_links ${activeOnly ? "WHERE is_active" : ""} ORDER BY sort_order, title`);
    return rows.map(toDocLink);
  },

  async insertDocLink(d: DocLinkWrite): Promise<number> {
    const row = await sqlOne<{ id: number }>(
      `INSERT INTO doc_links (title, description_vi, description_en, url, npm_package, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      docValues(d),
    );
    return row!.id;
  },

  async updateDocLink(id: number, d: DocLinkWrite): Promise<boolean> {
    const rows = await sql(
      `UPDATE doc_links SET title = $2, description_vi = $3, description_en = $4, url = $5, npm_package = $6, sort_order = $7,
         is_active = $8 WHERE id = $1 RETURNING id`,
      [id, ...docValues(d)],
    );
    return rows.length > 0;
  },

  async deleteDocLink(id: number): Promise<boolean> {
    return (await sql(`DELETE FROM doc_links WHERE id = $1 RETURNING id`, [id])).length > 0;
  },
};
