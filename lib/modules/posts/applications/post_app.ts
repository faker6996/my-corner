import "server-only";
import { randomUUID } from "node:crypto";
import { cached, invalidate, TAGS } from "@/lib/core/cache";
import { transaction, type Executor } from "@/lib/core/db";
import { makeExcerpt, readingMinutes, slugify } from "@/lib/content/text";
import { sanitizeArticleHtml } from "@/lib/content/render";
import { AppError, notFound } from "@/lib/http/errors";
import type { Post, PostTranslation } from "@/lib/models";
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

/**
 * Translation link: both posts end up with the same translation_key.
 * The target gets a fresh key when it has none yet.
 */
async function resolveTranslationKey(input: PostInput, db: Executor, selfId?: number): Promise<string | null> {
  if (!input.translationOfId) return null;
  if (input.translationOfId === selfId) throw new AppError("VALIDATION", "A post cannot translate itself");
  const target = await postRepo.findById(input.translationOfId);
  if (!target) throw new AppError("VALIDATION", "Linked translation not found");
  if (target.locale === input.locale) throw new AppError("VALIDATION", "A translation must be in the other language");
  if (target.translationKey) return target.translationKey;
  const key = randomUUID();
  await postRepo.setTranslationKey(target.id, key, db);
  return key;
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
    translationKey: null, // resolved inside the write transaction
  };
}

// ---- Public reads (cached, invalidated on admin writes) -----------------------

const listPublicCached = cached((filter: PublicListFilter) => postRepo.listPublic(filter), "posts:list", [TAGS.posts]);
const bySlugCached = cached((slug: string) => postRepo.findPublicBySlug(slug), "posts:slug", [TAGS.posts]);
const relatedCached = cached(
  (post: Pick<Post, "id" | "locale" | "category" | "tags">, limit: number) => postRepo.related(post, limit),
  "posts:related",
  [TAGS.posts],
);
const translationsCached = cached(
  (key: string, exceptId: number) => postRepo.translations(key, exceptId, true),
  "posts:translations",
  [TAGS.posts],
);
const slugsCached = cached(() => postRepo.publicSlugs(), "posts:slugs", [TAGS.posts]);

export const postApp = {
  listPublished: (filter: PublicListFilter) => listPublicCached(filter),

  async getPublishedBySlug(slug: string): Promise<Post | null> {
    return bySlugCached(slug);
  },

  related: (post: Post, limit = 3) => relatedCached({ id: post.id, locale: post.locale, category: post.category, tags: post.tags }, limit),

  /** Published versions of this article in other languages. */
  translations: (post: Post): Promise<PostTranslation[]> =>
    post.translationKey ? translationsCached(post.translationKey, post.id) : Promise.resolve([]),

  publishedSlugs: () => slugsCached(),

  recordView: (id: number) => postRepo.incrementViews(id),

  // ---- Admin -----------------------------------------------------------------

  listForAdmin: (filter: AdminListFilter) => postRepo.listAdmin(filter),

  async getForAdmin(id: number): Promise<Post> {
    const post = await postRepo.findById(id);
    if (!post) throw notFound("Post not found");
    return post;
  },

  /** Every translation (any status) for the admin editor. */
  translationsForAdmin: (post: Post): Promise<PostTranslation[]> =>
    post.translationKey ? postRepo.translations(post.translationKey, post.id, false) : Promise.resolve([]),

  async create(input: PostInput, authorId: number): Promise<Post> {
    const data = await toWrite(input);
    const id = await transaction(async (db) => {
      data.translationKey = await resolveTranslationKey(input, db);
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
      data.translationKey = await resolveTranslationKey(input, db, id);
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
