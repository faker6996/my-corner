import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";

/** Cache tags. Admin writes invalidate the matching tags. */
export const TAGS = {
  posts: "posts",
  taxonomy: "taxonomy",
  comments: "comments",
  settings: "settings",
  projects: "projects",
  docs: "docs",
  github: "github",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

/** Memoise an async loader in the Next data cache with tags and a TTL (seconds). */
export function cached<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string, tags: CacheTag[], revalidate = 3600) {
  return unstable_cache(fn, [key], { tags, revalidate });
}

/** Expire tagged data immediately so the admin sees edits on the next public request. */
export function invalidate(...tags: CacheTag[]) {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}
