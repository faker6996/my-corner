import "server-only";
import { sql, sqlOne, type Executor } from "@/lib/core/db";
import { iso, paginate, Params } from "@/lib/core/mappers";
import type { Locale, Paginated, Post, PostStatus, PostSummary, PostTranslation } from "@/lib/models";

const SUMMARY_COLUMNS = `
  p.id, p.title, p.slug, p.excerpt, p.cover_image_url, p.locale, p.status, p.is_featured,
  p.reading_minutes, p.view_count, p.like_count, p.comment_count, p.published_at, p.updated_at, p.translation_key,
  CASE WHEN c.id IS NULL THEN NULL ELSE json_build_object('id', c.id, 'name', c.name, 'slug', c.slug) END AS category,
  COALESCE((
    SELECT json_agg(json_build_object('id', t.id, 'name', t.name, 'slug', t.slug) ORDER BY t.name)
    FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id
  ), '[]'::json) AS tags`;

const DETAIL_COLUMNS = `${SUMMARY_COLUMNS},
  p.content, p.allow_comments, p.share_count, p.seo_title, p.seo_description, p.created_at, p.category_id, p.guest_author_name`;

/** Visible to the public: published, or scheduled and already due. */
const IS_PUBLIC = `p.deleted_at IS NULL AND p.status IN ('published', 'scheduled') AND p.published_at <= NOW()`;

interface SummaryRow {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  locale: Locale;
  status: PostStatus;
  is_featured: boolean;
  reading_minutes: number;
  view_count: number;
  like_count: number;
  comment_count: number;
  published_at: Date | null;
  updated_at: Date;
  translation_key: string | null;
  category: PostSummary["category"];
  tags: PostSummary["tags"];
  total?: string;
}

interface DetailRow extends SummaryRow {
  content: string;
  allow_comments: boolean;
  share_count: number;
  seo_title: string | null;
  seo_description: string | null;
  created_at: Date;
  guest_author_name: string | null;
}

const toSummary = (r: SummaryRow): PostSummary => ({
  id: r.id,
  title: r.title,
  slug: r.slug,
  excerpt: r.excerpt,
  coverImageUrl: r.cover_image_url,
  locale: r.locale,
  status: r.status,
  isFeatured: r.is_featured,
  readingMinutes: r.reading_minutes,
  viewCount: r.view_count,
  likeCount: r.like_count,
  commentCount: r.comment_count,
  publishedAt: iso(r.published_at),
  updatedAt: iso(r.updated_at)!,
  translationKey: r.translation_key,
  category: r.category,
  tags: r.tags,
});

const toPost = (r: DetailRow): Post => ({
  ...toSummary(r),
  content: r.content,
  allowComments: r.allow_comments,
  shareCount: r.share_count,
  seoTitle: r.seo_title,
  seoDescription: r.seo_description,
  createdAt: iso(r.created_at)!,
  guestAuthorName: r.guest_author_name,
});

export interface PublicListFilter {
  locale?: Locale;
  page: number;
  pageSize: number;
  categorySlug?: string;
  tagSlug?: string;
  q?: string;
  featuredOnly?: boolean;
}

export interface AdminListFilter {
  page: number;
  pageSize: number;
  status?: PostStatus;
  locale?: Locale;
  q?: string;
}

export interface PostWrite {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImageUrl: string | null;
  locale: Locale;
  categoryId: number | null;
  status: PostStatus;
  isFeatured: boolean;
  allowComments: boolean;
  readingMinutes: number;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: Date | null;
  translationKey: string | null;
  /** Only written on insert (guest submissions); updates keep whatever byline the post has. */
  guestAuthorName?: string | null;
}

async function list(where: string[], params: Params, page: number, pageSize: number, order: string): Promise<Paginated<PostSummary>> {
  const limit = params.add(pageSize);
  const offset = params.add((page - 1) * pageSize);
  const rows = await sql<SummaryRow>(
    `SELECT ${SUMMARY_COLUMNS}, COUNT(*) OVER() AS total
     FROM posts p LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${where.join(" AND ")}
     ORDER BY ${order}
     LIMIT ${limit} OFFSET ${offset}`,
    params.values,
  );
  return paginate(rows.map(toSummary), Number(rows[0]?.total ?? 0), page, pageSize);
}

export const postRepo = {
  listPublic(filter: PublicListFilter) {
    const params = new Params();
    const where = [IS_PUBLIC];
    if (filter.locale) where.push(`p.locale = ${params.add(filter.locale)}`);
    if (filter.featuredOnly) where.push("p.is_featured");
    if (filter.categorySlug) where.push(`c.slug = ${params.add(filter.categorySlug)}`);
    if (filter.tagSlug) {
      where.push(`EXISTS (SELECT 1 FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id AND t.slug = ${params.add(filter.tagSlug)})`);
    }
    if (filter.q) {
      const q = params.add(`%${filter.q}%`);
      where.push(`(p.title ILIKE ${q} OR p.excerpt ILIKE ${q} OR p.content ILIKE ${q})`);
    }
    return list(where, params, filter.page, filter.pageSize, "p.published_at DESC");
  },

  listAdmin(filter: AdminListFilter) {
    const params = new Params();
    const where = ["p.deleted_at IS NULL"];
    if (filter.status) where.push(`p.status = ${params.add(filter.status)}`);
    if (filter.locale) where.push(`p.locale = ${params.add(filter.locale)}`);
    if (filter.q) where.push(`p.title ILIKE ${params.add(`%${filter.q}%`)}`);
    return list(where, params, filter.page, filter.pageSize, "p.updated_at DESC");
  },

  async findPublicBySlug(slug: string): Promise<Post | null> {
    const row = await sqlOne<DetailRow>(
      `SELECT ${DETAIL_COLUMNS} FROM posts p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = $1 AND ${IS_PUBLIC}`,
      [slug],
    );
    return row ? toPost(row) : null;
  },

  async findById(id: number): Promise<Post | null> {
    const row = await sqlOne<DetailRow>(
      `SELECT ${DETAIL_COLUMNS} FROM posts p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = $1 AND p.deleted_at IS NULL`,
      [id],
    );
    return row ? toPost(row) : null;
  },

  async related(post: Pick<Post, "id" | "locale" | "category" | "tags">, limit: number): Promise<PostSummary[]> {
    const rows = await sql<SummaryRow>(
      `SELECT ${SUMMARY_COLUMNS},
         (CASE WHEN p.category_id = $2 THEN 2 ELSE 0 END)
         + (SELECT COUNT(*) FROM post_tags pt WHERE pt.post_id = p.id AND pt.tag_id = ANY($3::int[])) AS score
       FROM posts p LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${IS_PUBLIC} AND p.id <> $1 AND p.locale = $5
       ORDER BY score DESC, p.published_at DESC
       LIMIT $4`,
      [post.id, post.category?.id ?? null, post.tags.map((t) => t.id), limit, post.locale],
    );
    return rows.map(toSummary);
  },

  async publicSlugs(): Promise<{ slug: string; locale: Locale; translationKey: string | null; updatedAt: string }[]> {
    const rows = await sql<{ slug: string; locale: Locale; translation_key: string | null; updated_at: Date }>(
      `SELECT p.slug, p.locale, p.translation_key, p.updated_at FROM posts p WHERE ${IS_PUBLIC} ORDER BY p.published_at DESC`,
    );
    return rows.map((r) => ({ slug: r.slug, locale: r.locale, translationKey: r.translation_key, updatedAt: iso(r.updated_at)! }));
  },

  /** Other-language versions sharing `key`. Public callers pass publicOnly. */
  async translations(key: string, exceptId: number, publicOnly: boolean): Promise<PostTranslation[]> {
    const rows = await sql<{ id: number; locale: Locale; slug: string; title: string; status: PostStatus }>(
      `SELECT p.id, p.locale, p.slug, p.title, p.status FROM posts p
       WHERE p.translation_key = $1 AND p.id <> $2 AND ${publicOnly ? IS_PUBLIC : "p.deleted_at IS NULL"}
       ORDER BY p.locale`,
      [key, exceptId],
    );
    return rows;
  },

  async setTranslationKey(id: number, key: string, db: Executor): Promise<void> {
    await sql(`UPDATE posts SET translation_key = $2 WHERE id = $1`, [id, key], db);
  },

  async slugTaken(slug: string, exceptId?: number): Promise<boolean> {
    const row = await sqlOne(`SELECT 1 FROM posts WHERE slug = $1 AND ($2::int IS NULL OR id <> $2)`, [slug, exceptId ?? null]);
    return row !== null;
  },

  async insert(data: PostWrite, authorId: number, db: Executor): Promise<number> {
    const row = await sqlOne<{ id: number }>(
      `INSERT INTO posts (title, slug, excerpt, content, cover_image_url, locale, category_id, status, is_featured,
         allow_comments, reading_minutes, seo_title, seo_description, published_at, author_id, translation_key, guest_author_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       RETURNING id`,
      [data.title, data.slug, data.excerpt, data.content, data.coverImageUrl, data.locale, data.categoryId, data.status, data.isFeatured,
        data.allowComments, data.readingMinutes, data.seoTitle, data.seoDescription, data.publishedAt, authorId, data.translationKey,
        data.guestAuthorName ?? null],
      db,
    );
    return row!.id;
  },

  async update(id: number, data: PostWrite, db: Executor): Promise<void> {
    await sql(
      `UPDATE posts SET title = $2, slug = $3, excerpt = $4, content = $5, cover_image_url = $6, locale = $7, category_id = $8,
         status = $9, is_featured = $10, allow_comments = $11, reading_minutes = $12, seo_title = $13, seo_description = $14,
         published_at = $15, translation_key = $16
       WHERE id = $1 AND deleted_at IS NULL`,
      [id, data.title, data.slug, data.excerpt, data.content, data.coverImageUrl, data.locale, data.categoryId, data.status,
        data.isFeatured, data.allowComments, data.readingMinutes, data.seoTitle, data.seoDescription, data.publishedAt, data.translationKey],
      db,
    );
  },

  async replaceTags(postId: number, tagIds: number[], db: Executor): Promise<void> {
    await sql(`DELETE FROM post_tags WHERE post_id = $1`, [postId], db);
    if (tagIds.length) {
      await sql(`INSERT INTO post_tags (post_id, tag_id) SELECT $1, UNNEST($2::int[]) ON CONFLICT DO NOTHING`, [postId, tagIds], db);
    }
  },

  async softDelete(id: number): Promise<boolean> {
    const rows = await sql(`UPDATE posts SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`, [id]);
    return rows.length > 0;
  },

  async incrementViews(id: number): Promise<void> {
    await sql(`UPDATE posts SET view_count = view_count + 1 WHERE id = $1`, [id]);
  },

  async isPublicAndOpen(id: number): Promise<{ allowComments: boolean } | null> {
    const row = await sqlOne<{ allow_comments: boolean }>(`SELECT p.allow_comments FROM posts p WHERE p.id = $1 AND ${IS_PUBLIC}`, [id]);
    return row ? { allowComments: row.allow_comments } : null;
  },
};
