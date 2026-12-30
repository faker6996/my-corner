import type { Category } from "@/lib/models";

/** The part of a "blog" translator this needs; keys are category slugs, so they can't be typed statically. */
interface BlogTranslator {
  has: (key: never) => boolean;
  (key: never): string;
}

/**
 * Category names are stored once, in Vietnamese. A locale can override them by slug under
 * blog.categoryNames; anything not listed there keeps the name from the database.
 */
export function categoryName(t: BlogTranslator, category: Pick<Category, "name" | "slug">): string {
  const key = `categoryNames.${category.slug}` as never;
  return t.has(key) ? t(key) : category.name;
}
