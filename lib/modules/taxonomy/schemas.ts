import { z } from "zod";

const slug = z
  .string()
  .trim()
  .max(120)
  .regex(/^[a-z0-9-]*$/, "Slug may only contain a-z, 0-9 and -")
  .optional()
  .default("");

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug,
  description: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((v) => v || null),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const tagInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  slug,
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type TagInput = z.infer<typeof tagInputSchema>;
