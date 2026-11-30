import "server-only";
import { sql, sqlOne } from "@/lib/core/db";
import type { Category, Tag } from "@/lib/models";

const PUBLIC_POST = `p.deleted_at IS NULL AND p.status IN ('published','scheduled') AND p.published_at <= NOW()`;

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  post_count: string;
}

interface TagRow {
  id: number;
  name: string;
  slug: string;
  post_count: string;
}

const toCategory = (r: CategoryRow): Category => ({
  id: r.id,
  name: r.name,
  slug: r.slug,
  description: r.description,
  sortOrder: r.sort_order,
  postCount: Number(r.post_count),
});

const toTag = (r: TagRow): Tag => ({ id: r.id, name: r.name, slug: r.slug, postCount: Number(r.post_count) });

export interface CategoryWrite {
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
}

export const taxonomyRepo = {
  async categories(): Promise<Category[]> {
    const rows = await sql<CategoryRow>(
      `SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id AND ${PUBLIC_POST}) AS post_count
       FROM categories c ORDER BY c.sort_order, c.name`,
    );
    return rows.map(toCategory);
  },

  async categoryBySlug(slug: string): Promise<Category | null> {
    const row = await sqlOne<CategoryRow>(`SELECT c.*, 0 AS post_count FROM categories c WHERE c.slug = $1`, [slug]);
    return row ? toCategory(row) : null;
  },

  async tags(): Promise<Tag[]> {
    const rows = await sql<TagRow>(
      `SELECT t.*, (SELECT COUNT(*) FROM post_tags pt JOIN posts p ON p.id = pt.post_id WHERE pt.tag_id = t.id AND ${PUBLIC_POST}) AS post_count
       FROM tags t ORDER BY t.name`,
    );
    return rows.map(toTag);
  },

  async tagBySlug(slug: string): Promise<Tag | null> {
    const row = await sqlOne<TagRow>(`SELECT t.*, 0 AS post_count FROM tags t WHERE t.slug = $1`, [slug]);
    return row ? toTag(row) : null;
  },

  async insertCategory(data: CategoryWrite): Promise<number> {
    const row = await sqlOne<{ id: number }>(
      `INSERT INTO categories (name, slug, description, sort_order) VALUES ($1, $2, $3, $4) RETURNING id`,
      [data.name, data.slug, data.description, data.sortOrder],
    );
    return row!.id;
  },

  async updateCategory(id: number, data: CategoryWrite): Promise<boolean> {
    const rows = await sql(`UPDATE categories SET name = $2, slug = $3, description = $4, sort_order = $5 WHERE id = $1 RETURNING id`, [
      id, data.name, data.slug, data.description, data.sortOrder,
    ]);
    return rows.length > 0;
  },

  async deleteCategory(id: number): Promise<boolean> {
    return (await sql(`DELETE FROM categories WHERE id = $1 RETURNING id`, [id])).length > 0;
  },

  async insertTag(name: string, slug: string): Promise<number> {
    const row = await sqlOne<{ id: number }>(`INSERT INTO tags (name, slug) VALUES ($1, $2) RETURNING id`, [name, slug]);
    return row!.id;
  },

  async updateTag(id: number, name: string, slug: string): Promise<boolean> {
    return (await sql(`UPDATE tags SET name = $2, slug = $3 WHERE id = $1 RETURNING id`, [id, name, slug])).length > 0;
  },

  async deleteTag(id: number): Promise<boolean> {
    return (await sql(`DELETE FROM tags WHERE id = $1 RETURNING id`, [id])).length > 0;
  },
};
