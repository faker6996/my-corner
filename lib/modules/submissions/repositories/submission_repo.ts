import "server-only";
import { sql, sqlOne, type Executor } from "@/lib/core/db";
import { iso, paginate, Params } from "@/lib/core/mappers";
import type { Locale, Paginated, Submission, SubmissionStatus } from "@/lib/models";
import type { SubmissionsQuery } from "../schemas";

interface SubmissionRow {
  id: string;
  author_name: string;
  author_email: string;
  title: string;
  excerpt: string | null;
  content: string;
  locale: Locale;
  status: SubmissionStatus;
  review_note: string | null;
  post_id: number | null;
  post_slug: string | null;
  created_at: Date;
  reviewed_at: Date | null;
  total?: string;
}

const COLUMNS = `s.id, s.author_name, s.author_email, s.title, s.excerpt, s.content, s.locale, s.status, s.review_note,
  s.post_id, p.slug AS post_slug, s.created_at, s.reviewed_at`;

const toSubmission = (r: SubmissionRow): Submission => ({
  id: Number(r.id),
  authorName: r.author_name,
  authorEmail: r.author_email,
  title: r.title,
  excerpt: r.excerpt,
  content: r.content,
  locale: r.locale,
  status: r.status,
  reviewNote: r.review_note,
  postId: r.post_id,
  postSlug: r.post_slug,
  createdAt: iso(r.created_at)!,
  reviewedAt: iso(r.reviewed_at),
});

export interface SubmissionWrite {
  authorName: string;
  authorEmail: string;
  title: string;
  excerpt: string | null;
  content: string;
  locale: Locale;
}

export const submissionRepo = {
  async insert(data: SubmissionWrite, visitorHash: string): Promise<number> {
    const row = await sqlOne<{ id: string }>(
      `INSERT INTO submissions (author_name, author_email, title, excerpt, content, locale, visitor_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [data.authorName, data.authorEmail, data.title, data.excerpt, data.content, data.locale, visitorHash],
    );
    return Number(row!.id);
  },

  async list(filter: SubmissionsQuery): Promise<Paginated<Submission>> {
    const params = new Params();
    const where = filter.status ? `WHERE s.status = ${params.add(filter.status)}` : "";
    const limit = params.add(filter.pageSize);
    const offset = params.add((filter.page - 1) * filter.pageSize);
    const rows = await sql<SubmissionRow>(
      `SELECT ${COLUMNS}, COUNT(*) OVER() AS total
       FROM submissions s LEFT JOIN posts p ON p.id = s.post_id
       ${where} ORDER BY s.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params.values,
    );
    return paginate(rows.map(toSubmission), Number(rows[0]?.total ?? 0), filter.page, filter.pageSize);
  },

  async findById(id: number, db?: Executor): Promise<Submission | null> {
    const row = await sqlOne<SubmissionRow>(
      `SELECT ${COLUMNS} FROM submissions s LEFT JOIN posts p ON p.id = s.post_id WHERE s.id = $1`,
      [id],
      db,
    );
    return row ? toSubmission(row) : null;
  },

  /** Lock the row so two admins approving at once cannot create two posts. */
  async lockPending(id: number, db: Executor): Promise<boolean> {
    return (await sqlOne(`SELECT 1 FROM submissions WHERE id = $1 AND status = 'pending' FOR UPDATE`, [id], db)) !== null;
  },

  async setReviewed(id: number, status: SubmissionStatus, fields: { note?: string | null; postId?: number | null }, db?: Executor): Promise<void> {
    await sql(
      `UPDATE submissions SET status = $2, review_note = COALESCE($3, review_note), post_id = COALESCE($4, post_id), reviewed_at = NOW()
       WHERE id = $1`,
      [id, status, fields.note ?? null, fields.postId ?? null],
      db,
    );
  },

  async remove(id: number): Promise<boolean> {
    return (await sqlOne(`DELETE FROM submissions WHERE id = $1 RETURNING id`, [id])) !== null;
  },
};
