import "server-only";
import { z } from "zod";
import { sql, sqlOne } from "@/lib/core/db";
import { env } from "@/lib/core/env";
import { sendMail } from "@/lib/core/mail";
import { iso, paginate, Params } from "@/lib/core/mappers";
import { notFound } from "@/lib/http/errors";
import type { ContactMessage, MessageStatus, Paginated } from "@/lib/models";

// ---- Schemas -------------------------------------------------------------------

export const contactInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  subject: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => v || null),
  message: z.string().trim().min(10).max(5000),
  /** Honeypot */
  website: z.string().max(0).optional(),
});

export const messageStatusSchema = z.object({ status: z.enum(["new", "read", "archived", "spam"]) });

export const messagesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(30),
  status: z.enum(["new", "read", "archived", "spam"]).optional(),
});

export type ContactInput = z.infer<typeof contactInputSchema>;

// ---- Repository ----------------------------------------------------------------

interface MessageRow {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  status: MessageStatus;
  created_at: Date;
  total?: string;
}

const toMessage = (r: MessageRow): ContactMessage => ({
  id: Number(r.id),
  name: r.name,
  email: r.email,
  subject: r.subject,
  message: r.message,
  status: r.status,
  createdAt: iso(r.created_at)!,
});

const contactRepo = {
  async insert(input: ContactInput, visitorHash: string): Promise<void> {
    await sql(`INSERT INTO contact_messages (name, email, subject, message, visitor_hash) VALUES ($1, $2, $3, $4, $5)`, [
      input.name, input.email, input.subject, input.message, visitorHash,
    ]);
  },

  async list(filter: z.infer<typeof messagesQuerySchema>): Promise<Paginated<ContactMessage>> {
    const params = new Params();
    const where = filter.status ? `WHERE status = ${params.add(filter.status)}` : "";
    const limit = params.add(filter.pageSize);
    const offset = params.add((filter.page - 1) * filter.pageSize);
    const rows = await sql<MessageRow>(
      `SELECT *, COUNT(*) OVER() AS total FROM contact_messages ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params.values,
    );
    return paginate(rows.map(toMessage), Number(rows[0]?.total ?? 0), filter.page, filter.pageSize);
  },

  async setStatus(id: number, status: MessageStatus): Promise<boolean> {
    return (await sqlOne(`UPDATE contact_messages SET status = $2 WHERE id = $1 RETURNING id`, [id, status])) !== null;
  },

  async remove(id: number): Promise<boolean> {
    return (await sqlOne(`DELETE FROM contact_messages WHERE id = $1 RETURNING id`, [id])) !== null;
  },
};

// ---- Application ---------------------------------------------------------------

export const contactApp = {
  /** Store the message, then notify the owner by email when SMTP is configured. */
  async submit(input: ContactInput, visitorHash: string): Promise<void> {
    await contactRepo.insert(input, visitorHash);
    const to = env().CONTACT_TO_EMAIL;
    if (to) {
      await sendMail({
        to,
        replyTo: input.email,
        subject: `[my-corner] ${input.subject ?? `Tin nhắn từ ${input.name}`}`,
        text: `${input.name} <${input.email}>\n\n${input.message}`,
      });
    }
  },

  list: contactRepo.list,

  async setStatus(id: number, status: MessageStatus) {
    if (!(await contactRepo.setStatus(id, status))) throw notFound("Message not found");
  },

  async remove(id: number) {
    if (!(await contactRepo.remove(id))) throw notFound("Message not found");
  },
};
