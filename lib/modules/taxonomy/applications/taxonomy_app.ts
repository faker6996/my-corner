import "server-only";
import { cached, invalidate, TAGS } from "@/lib/core/cache";
import { isUniqueViolation } from "@/lib/core/db";
import { slugify } from "@/lib/content/text";
import { conflict, notFound } from "@/lib/http/errors";
import { taxonomyRepo } from "../repositories/taxonomy_repo";
import type { CategoryInput, TagInput } from "../schemas";

/** Translate a unique-constraint failure into a 409 the admin UI can show. */
async function guardUnique<T>(op: () => Promise<T>): Promise<T> {
  try {
    return await op();
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict("Slug already exists");
    throw error;
  }
}

const categoriesCached = cached(() => taxonomyRepo.categories(), "taxonomy:categories", [TAGS.taxonomy, TAGS.posts]);
const tagsCached = cached(() => taxonomyRepo.tags(), "taxonomy:tags", [TAGS.taxonomy, TAGS.posts]);
const categoryBySlugCached = cached((slug: string) => taxonomyRepo.categoryBySlug(slug), "taxonomy:category", [TAGS.taxonomy]);
const tagBySlugCached = cached((slug: string) => taxonomyRepo.tagBySlug(slug), "taxonomy:tag", [TAGS.taxonomy]);

export const taxonomyApp = {
  categories: () => categoriesCached(),
  tags: () => tagsCached(),
  categoryBySlug: (slug: string) => categoryBySlugCached(slug),
  tagBySlug: (slug: string) => tagBySlugCached(slug),

  /** Uncached lists for the admin UI. */
  adminCategories: () => taxonomyRepo.categories(),
  adminTags: () => taxonomyRepo.tags(),

  async createCategory(input: CategoryInput) {
    const id = await guardUnique(() => taxonomyRepo.insertCategory({ ...input, slug: slugify(input.slug || input.name) }));
    invalidate(TAGS.taxonomy);
    return id;
  },

  async updateCategory(id: number, input: CategoryInput) {
    const found = await guardUnique(() => taxonomyRepo.updateCategory(id, { ...input, slug: slugify(input.slug || input.name) }));
    if (!found) throw notFound("Category not found");
    invalidate(TAGS.taxonomy, TAGS.posts);
  },

  async deleteCategory(id: number) {
    if (!(await taxonomyRepo.deleteCategory(id))) throw notFound("Category not found");
    invalidate(TAGS.taxonomy, TAGS.posts);
  },

  async createTag(input: TagInput) {
    const id = await guardUnique(() => taxonomyRepo.insertTag(input.name, slugify(input.slug || input.name)));
    invalidate(TAGS.taxonomy);
    return id;
  },

  async updateTag(id: number, input: TagInput) {
    const found = await guardUnique(() => taxonomyRepo.updateTag(id, input.name, slugify(input.slug || input.name)));
    if (!found) throw notFound("Tag not found");
    invalidate(TAGS.taxonomy, TAGS.posts);
  },

  async deleteTag(id: number) {
    if (!(await taxonomyRepo.deleteTag(id))) throw notFound("Tag not found");
    invalidate(TAGS.taxonomy, TAGS.posts);
  },
};
