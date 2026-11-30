import { z } from "zod";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

const url = z
  .union([z.literal(""), z.string().trim().url().max(500)])
  .nullish()
  .transform((v) => v || null);

export const projectInputSchema = z.object({
  repoFullName: z
    .union([z.literal(""), z.string().trim().regex(/^[\w.-]+\/[\w.-]+$/, "Use owner/repo")])
    .nullish()
    .transform((v) => v || null),
  title: z.string().trim().min(1).max(200),
  descriptionVi: text(600),
  descriptionEn: text(600),
  kind: z.enum(["project", "library", "tool"]).default("project"),
  coverUrl: text(500),
  repoUrl: url,
  demoUrl: url,
  docsUrl: url,
  npmPackage: text(200),
  tech: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  isFeatured: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const docLinkInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  descriptionVi: text(600),
  descriptionEn: text(600),
  url: z.string().trim().url().max(500),
  npmPackage: text(200),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const repoVisibilitySchema = z.object({
  fullName: z.string().trim().regex(/^[\w.-]+\/[\w.-]+$/),
  hidden: z.boolean(),
});

export type ProjectInput = z.infer<typeof projectInputSchema>;
export type DocLinkInput = z.infer<typeof docLinkInputSchema>;
