import "server-only";
import { cached, invalidate, TAGS } from "@/lib/core/cache";
import { transaction } from "@/lib/core/db";
import { makeExcerpt, readingMinutes, slugify } from "@/lib/content/text";
import { sanitizeArticleHtml } from "@/lib/content/render";
import { AppError, notFound } from "@/lib/http/errors";
import type { Post } from "@/lib/models";
import { postRepo, type AdminListFilter, type PostWrite, type PublicListFilter } from "../repositories/post_repo";
import type { PostInput } from "../schemas";

async function uniqueSlug(input: string, title: string, exceptId?: number): Promise<string> {
  const base = slugify(input || title) || "post";
  if (!(await postRepo.slugTaken(base, exceptId))) return base;
  for (let i = 2; i < 100; i++) {
    const candidate = `${base}-${i}`;
    if (!(await postRepo.slugTaken(candidate, exceptId))) return candidate;
  }
  throw new AppError("CONFLICT", "Could not generate a unique slug");
}

function resolvePublishedAt(input: PostInput, existing?: Post): Date | null {
  if (input.status === "draft") return input.publishedAt ? new Date(input.publishedAt) : null;
  if (input.status === "scheduled") {
    if (!input.publishedAt) throw new AppError("VALIDATION", "A scheduled post needs a publish date");
    return new Date(input.publishedAt);
  }
  if (input.publishedAt) return new Date(input.publishedAt);
  return existing?.publishedAt ? new Date(existing.publishedAt) : new Date();
}

async function toWrite(input: PostInput, existing?: Post): Promise<PostWrite> {
  // Stored HTML is sanitised once on write; rendering sanitises again as defence in depth.
  const content = sanitizeArticleHtml(input.content);
  return {
    title: input.title,
    slug: await uniqueSlug(input.slug, input.title, existing?.id),
    excerpt: input.excerpt ?? (content ? makeExcerpt(content) : null),
    content,
    coverImageUrl: input.coverImageUrl,
    locale: input.locale,
    categoryId: input.categoryId,
    status: input.status,
    isFeatured: input.isFeatured,
    allowComments: input.allowComments,
    readingMinutes: readingMinutes(content),
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    publishedAt: resolvePublishedAt(input, existing),
  };
}

// ---- Public reads (cached, invalidated on admin writes) -----------------------

const listPublicCached = cached((filter: PublicListFilter) => postRepo.listPublic(filter), "posts:list", [TAGS.posts]);
const bySlugCached = cached((slug: string) => postRepo.findPublicBySlug(slug), "posts:slug", [TAGS.posts]);
const relatedCached = cached(
  (post: Pick<Post, "id" | "category" | "tags">, limit: number) => postRepo.related(post, limit),
  "posts:related",
  [TAGS.posts],
);
const slugsCached = cached(() => postRepo.publicSlugs(), "posts:slugs", [TAGS.posts]);

export const postApp = {
  listPublished: (filter: PublicListFilter) => listPublicCached(filter),

  async getPublishedBySlug(slug: string): Promise<Post | null> {
    return bySlugCached(slug);
  },

  related: (post: Post, limit = 3) => relatedCached({ id: post.id, category: post.category, tags: post.tags }, limit),

  publishedSlugs: () => slugsCached(),

  recordView: (id: number) => postRepo.incrementViews(id),

  // ---- Admin -----------------------------------------------------------------

  listForAdmin: (filter: AdminListFilter) => postRepo.listAdmin(filter),

  async getForAdmin(id: number): Promise<Post> {
    const post = await postRepo.findById(id);
    if (!post) throw notFound("Post not found");
    return post;
  },

  async create(input: PostInput, authorId: number): Promise<Post> {
    const data = await toWrite(input);
    const id = await transaction(async (db) => {
      const newId = await postRepo.insert(data, authorId, db);
      await postRepo.replaceTags(newId, input.tagIds, db);
      return newId;
    });
    invalidate(TAGS.posts, TAGS.taxonomy);
    return this.getForAdmin(id);
  },

  async update(id: number, input: PostInput): Promise<Post> {
    const existing = await this.getForAdmin(id);
    const data = await toWrite(input, existing);
    await transaction(async (db) => {
      await postRepo.update(id, data, db);
      await postRepo.replaceTags(id, input.tagIds, db);
    });
    invalidate(TAGS.posts, TAGS.taxonomy);
    return this.getForAdmin(id);
  },

  async remove(id: number): Promise<void> {
    if (!(await postRepo.softDelete(id))) throw notFound("Post not found");
    invalidate(TAGS.posts, TAGS.taxonomy);
  },
};
