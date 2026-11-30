import { z } from "zod";

export const commentInputSchema = z.object({
  authorName: z.string().trim().min(2).max(80),
  authorEmail: z
    .union([z.literal(""), z.string().trim().email().max(150)])
    .optional()
    .transform((v) => v || null),
  content: z.string().trim().min(2).max(2000),
  parentId: z.number().int().positive().nullable().default(null),
  /** Honeypot: real users never fill this hidden field. */
  website: z.string().max(0).optional(),
});

export const shareInputSchema = z.object({
  platform: z.enum(["facebook", "x", "linkedin", "copy"]),
});

export const commentStatusSchema = z.object({
  status: z.enum(["visible", "hidden", "spam"]),
});

export const adminCommentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(30),
  status: z.enum(["visible", "hidden", "spam"]).optional(),
});

export type CommentInput = z.infer<typeof commentInputSchema>;
