import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

export const postInputSchema = z.object({
  title: z.string().trim().min(1).max(255),
  slug: z
    .string()
    .trim()
    .max(200)
    .regex(/^[a-z0-9-]*$/, "Slug may only contain a-z, 0-9 and -")
    .optional()
    .default(""),
  excerpt: optionalText(400),
  content: z.string().max(2_000_000).default(""),
  coverImageUrl: optionalText(500),
  locale: z.enum(["vi", "en"]).default("vi"),
  categoryId: z.number().int().positive().nullable().default(null),
  tagIds: z.array(z.number().int().positive()).max(20).default([]),
  status: z.enum(["draft", "published", "scheduled"]).default("draft"),
  isFeatured: z.boolean().default(false),
  allowComments: z.boolean().default(true),
  seoTitle: optionalText(255),
  seoDescription: optionalText(320),
  publishedAt: z.iso.datetime({ offset: true }).nullable().default(null),
  /** Post in the other locale this one translates; null unlinks. */
  translationOfId: z.number().int().positive().nullable().default(null),
});

export type PostInput = z.infer<typeof postInputSchema>;

const localeDraftSchema = z.object({
  id: z.number().int().positive().nullable().default(null),
  title: z.string().trim().max(255).default(""),
  slug: z
    .string()
    .trim()
    .max(200)
    .regex(/^[a-z0-9-]*$/, "Slug may only contain a-z, 0-9 and -")
    .optional()
    .default(""),
  excerpt: optionalText(400),
  content: z.string().max(2_000_000).default(""),
  seoTitle: optionalText(255),
  seoDescription: optionalText(320),
});

/** Save one or both language versions of an article together, auto-linking translation_key. */
export const bilingualPostInputSchema = z.object({
  status: z.enum(["draft", "published", "scheduled"]).default("draft"),
  publishedAt: z.iso.datetime({ offset: true }).nullable().default(null),
  coverImageUrl: optionalText(500),
  categoryId: z.number().int().positive().nullable().default(null),
  tagIds: z.array(z.number().int().positive()).max(20).default([]),
  isFeatured: z.boolean().default(false),
  allowComments: z.boolean().default(true),
  translationOfId: z.number().int().positive().nullable().default(null),
  vi: localeDraftSchema,
  en: localeDraftSchema,
});

export type BilingualPostInput = z.infer<typeof bilingualPostInputSchema>;

export const adminListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["draft", "published", "scheduled"]).optional(),
  locale: z.enum(["vi", "en"]).optional(),
  q: z.string().trim().max(100).optional(),
});
