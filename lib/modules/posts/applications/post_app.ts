import "server-only";
import { randomUUID } from "node:crypto";
import { cached, invalidate, TAGS } from "@/lib/core/cache";
import { transaction, type Executor } from "@/lib/core/db";
import { makeExcerpt, readingMinutes, slugify } from "@/lib/content/text";
import { sanitizeArticleHtml } from "@/lib/content/render";
import { AppError, notFound } from "@/lib/http/errors";
import type { Locale, Post, PostTranslation } from "@/lib/models";
import { postRepo, type AdminListFilter, type PostWrite, type PublicListFilter } from "../repositories/post_repo";
import type { BilingualPostInput, PostInput } from "../schemas";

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

  /**
   * Publish an approved guest submission as a post. Runs inside the caller's transaction so the
   * submission is marked approved atomically; the caller invalidates caches after commit.
   */
  async createGuestPost(
    guest: { title: string; excerpt: string | null; content: string; locale: Locale; categoryId: number | null; authorName: string },
    approvedBy: number,
    db: Executor,
  ): Promise<{ id: number; slug: string }> {
    const data = await toWrite({
      title: guest.title,
      slug: "",
      excerpt: guest.excerpt,
      content: guest.content,
      coverImageUrl: null,
      locale: guest.locale,
      categoryId: guest.categoryId,
      tagIds: [],
      status: "published",
      isFeatured: false,
      allowComments: true,
      seoTitle: null,
      seoDescription: null,
      publishedAt: null,
      translationOfId: null,
    });
    data.guestAuthorName = guest.authorName;
    const id = await postRepo.insert(data, approvedBy, db);
    return { id, slug: data.slug };
  },

  async remove(id: number): Promise<void> {
    if (!(await postRepo.softDelete(id))) throw notFound("Post not found");
    invalidate(TAGS.posts, TAGS.taxonomy);
  },

  /**
   * Create or update one or both language versions (vi + en) atomically.
   * When both versions are present, they are linked automatically via a shared translation_key.
   */
  async saveBilingual(input: BilingualPostInput, authorId: number): Promise<{ vi: Post | null; en: Post | null }> {
    const hasDraft = (d: BilingualPostInput["vi"]) => Boolean(d.id || d.title.trim() || d.content.replace(/<[^>]+>/g, "").trim());
    const useVi = hasDraft(input.vi);
    const useEn = hasDraft(input.en);

    if (!useVi && !useEn) {
      throw new AppError("VALIDATION", "Please enter a title in Vietnamese or English", [
        { path: "vi.title", message: "Title is required" },
      ]);
    }
    if (useVi && !input.vi.title.trim()) {
      throw new AppError("VALIDATION", "Vietnamese version needs a title", [{ path: "vi.title", message: "Title is required" }]);
    }
    if (useEn && !input.en.title.trim()) {
      throw new AppError("VALIDATION", "English version needs a title", [{ path: "en.title", message: "Title is required" }]);
    }

    const existingVi = input.vi.id ? await this.getForAdmin(input.vi.id) : undefined;
    const existingEn = input.en.id ? await this.getForAdmin(input.en.id) : undefined;

    const toSingle = (locale: "vi" | "en", draft: BilingualPostInput["vi"]): PostInput => ({
      title: draft.title.trim(),
      slug: draft.slug,
      excerpt: draft.excerpt,
      content: draft.content,
      coverImageUrl: input.coverImageUrl,
      locale,
      categoryId: input.categoryId,
      tagIds: input.tagIds,
      status: input.status,
      isFeatured: input.isFeatured,
      allowComments: input.allowComments,
      seoTitle: draft.seoTitle,
      seoDescription: draft.seoDescription,
      publishedAt: input.publishedAt,
      translationOfId: input.translationOfId,
    });

    const viWrite = useVi ? await toWrite(toSingle("vi", input.vi), existingVi) : null;
    const enWrite = useEn ? await toWrite(toSingle("en", input.en), existingEn) : null;
    if (viWrite && enWrite && viWrite.slug === enWrite.slug) {
      enWrite.slug = await uniqueSlug(`${enWrite.slug}-en`, input.en.title, existingEn?.id);
    }

    const ids = await transaction(async (db) => {
      let sharedKey: string | null = null;
      if (viWrite && enWrite) {
        sharedKey = existingVi?.translationKey ?? existingEn?.translationKey ?? randomUUID();
      } else if (viWrite) {
        sharedKey = await resolveTranslationKey(toSingle("vi", input.vi), db, existingVi?.id);
      } else if (enWrite) {
        sharedKey = await resolveTranslationKey(toSingle("en", input.en), db, existingEn?.id);
      }

      let viId: number | null = null;
      if (viWrite) {
        viWrite.translationKey = sharedKey;
        if (existingVi) {
          await postRepo.update(existingVi.id, viWrite, db);
          viId = existingVi.id;
        } else {
          viId = await postRepo.insert(viWrite, authorId, db);
        }
        await postRepo.replaceTags(viId, input.tagIds, db);
      }

      let enId: number | null = null;
      if (enWrite) {
        enWrite.translationKey = sharedKey;
        if (existingEn) {
          await postRepo.update(existingEn.id, enWrite, db);
          enId = existingEn.id;
        } else {
          enId = await postRepo.insert(enWrite, authorId, db);
        }
        await postRepo.replaceTags(enId, input.tagIds, db);
      }

      return { viId, enId };
    });

    invalidate(TAGS.posts, TAGS.taxonomy);
    const [vi, en] = await Promise.all([
      ids.viId ? this.getForAdmin(ids.viId) : Promise.resolve(null),
      ids.enId ? this.getForAdmin(ids.enId) : Promise.resolve(null),
    ]);
    return { vi, en };
  },
};
