import { z } from "zod";

export const submissionInputSchema = z.object({
  authorName: z.string().trim().min(2).max(80),
  authorEmail: z.string().trim().email().max(150),
  title: z.string().trim().min(10).max(255),
  excerpt: z
    .string()
    .trim()
    .max(400)
    .optional()
    .transform((v) => v || null),
  /** Editor HTML; length of the readable text is checked after sanitising. */
  content: z.string().max(500_000),
  locale: z.enum(["vi", "en"]),
  /** Honeypot: real users never fill this hidden field. */
  website: z.string().max(0).optional(),
});

export const submissionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(30),
  status: z.enum(["pending", "approved", "rejected", "spam"]).optional(),
});

export const submissionReviewSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), categoryId: z.number().int().positive().nullable().default(null) }),
  z.object({
    action: z.literal("reject"),
    note: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .transform((v) => v || null),
  }),
  z.object({ action: z.literal("spam") }),
]);

export type SubmissionInput = z.infer<typeof submissionInputSchema>;
export type SubmissionsQuery = z.infer<typeof submissionsQuerySchema>;
export type SubmissionReview = z.infer<typeof submissionReviewSchema>;
