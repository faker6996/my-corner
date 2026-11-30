import "server-only";
import { sql, sqlOne } from "@/lib/core/db";
import { iso, paginate, Params } from "@/lib/core/mappers";
import type { AdminComment, Comment, CommentStatus, Paginated } from "@/lib/models";

interface CommentRow {
  id: string;
  post_id: number;
  parent_id: string | null;
  author_name: string;
  author_email: string | null;
  content: string;
  status: CommentStatus;
  created_at: Date;
  post_title?: string;
  post_slug?: string;
  total?: string;
}

const toComment = (r: CommentRow): Comment => ({
  id: Number(r.id),
  postId: r.post_id,
  parentId: r.parent_id ? Number(r.parent_id) : null,
  authorName: r.author_name,
  content: r.content,
  status: r.status,
  createdAt: iso(r.created_at)!,
});

const toAdminComment = (r: CommentRow): AdminComment => ({
  ...toComment(r),
  authorEmail: r.author_email,
  postTitle: r.post_title ?? "",
  postSlug: r.post_slug ?? "",
});

export interface CommentWrite {
  postId: number;
  parentId: number | null;
  authorName: string;
  authorEmail: string | null;
  content: string;
  status: CommentStatus;
  visitorHash: string;
}

/** Keep posts.comment_count equal to the number of visible comments. */
const SYNC_COMMENT_COUNT = `UPDATE posts SET comment_count = (SELECT COUNT(*) FROM comments WHERE post_id = $1 AND status = 'visible') WHERE id = $1`;

export const engagementRepo = {
  async visibleComments(postId: number): Promise<Comment[]> {
    const rows = await sql<CommentRow>(
      `SELECT id, post_id, parent_id, author_name, NULL AS author_email, content, status, created_at
       FROM comments WHERE post_id = $1 AND status = 'visible' ORDER BY created_at ASC LIMIT 500`,
      [postId],
    );
    return rows.map(toComment);
  },

  async commentBelongsToPost(commentId: number, postId: number): Promise<boolean> {
    return (await sqlOne(`SELECT 1 FROM comments WHERE id = $1 AND post_id = $2 AND parent_id IS NULL`, [commentId, postId])) !== null;
  },

  async insertComment(data: CommentWrite): Promise<Comment> {
    const row = await sqlOne<CommentRow>(
      `INSERT INTO comments (post_id, parent_id, author_name, author_email, content, status, visitor_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, post_id, parent_id, author_name, author_email, content, status, created_at`,
      [data.postId, data.parentId, data.authorName, data.authorEmail, data.content, data.status, data.visitorHash],
    );
    await sql(SYNC_COMMENT_COUNT, [data.postId]);
    return toComment(row!);
  },

  async adminComments(filter: { page: number; pageSize: number; status?: CommentStatus }): Promise<Paginated<AdminComment>> {
    const params = new Params();
    const where = filter.status ? `WHERE c.status = ${params.add(filter.status)}` : "";
    const limit = params.add(filter.pageSize);
    const offset = params.add((filter.page - 1) * filter.pageSize);
    const rows = await sql<CommentRow>(
      `SELECT c.*, p.title AS post_title, p.slug AS post_slug, COUNT(*) OVER() AS total
       FROM comments c JOIN posts p ON p.id = c.post_id
       ${where} ORDER BY c.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params.values,
    );
    return paginate(rows.map(toAdminComment), Number(rows[0]?.total ?? 0), filter.page, filter.pageSize);
  },

  async setCommentStatus(id: number, status: CommentStatus): Promise<number | null> {
    const row = await sqlOne<{ post_id: number }>(`UPDATE comments SET status = $2 WHERE id = $1 RETURNING post_id`, [id, status]);
    if (row) await sql(SYNC_COMMENT_COUNT, [row.post_id]);
    return row?.post_id ?? null;
  },

  async deleteComment(id: number): Promise<number | null> {
    const row = await sqlOne<{ post_id: number }>(`DELETE FROM comments WHERE id = $1 RETURNING post_id`, [id]);
    if (row) await sql(SYNC_COMMENT_COUNT, [row.post_id]);
    return row?.post_id ?? null;
  },

  /** Toggle a like; returns the new state and count. */
  async toggleLike(postId: number, visitorHash: string): Promise<{ liked: boolean; likeCount: number }> {
    const removed = await sql(`DELETE FROM post_likes WHERE post_id = $1 AND visitor_hash = $2 RETURNING post_id`, [postId, visitorHash]);
    if (!removed.length) {
      await sql(`INSERT INTO post_likes (post_id, visitor_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [postId, visitorHash]);
    }
    const row = await sqlOne<{ like_count: number }>(
      `UPDATE posts SET like_count = (SELECT COUNT(*) FROM post_likes WHERE post_id = $1) WHERE id = $1 RETURNING like_count`,
      [postId],
    );
    return { liked: removed.length === 0, likeCount: row?.like_count ?? 0 };
  },

  async likeState(postId: number, visitorHash: string): Promise<{ liked: boolean; likeCount: number }> {
    const row = await sqlOne<{ like_count: number; liked: boolean }>(
      `SELECT like_count, EXISTS (SELECT 1 FROM post_likes WHERE post_id = $1 AND visitor_hash = $2) AS liked FROM posts WHERE id = $1`,
      [postId, visitorHash],
    );
    return { liked: row?.liked ?? false, likeCount: row?.like_count ?? 0 };
  },

  async recordShare(postId: number, platform: string): Promise<void> {
    await sql(`INSERT INTO post_shares (post_id, platform) VALUES ($1, $2)`, [postId, platform]);
    await sql(`UPDATE posts SET share_count = share_count + 1 WHERE id = $1`, [postId]);
  },
};
