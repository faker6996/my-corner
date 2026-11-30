// Editorial rules for blog posts (docs/WRITING_GUIDE.md), as code.
// Pure and dependency-free: used by the admin editor (browser) and scripts/check-posts.mjs (Node).

export type LintLevel = "error" | "warning";

export interface LintIssue {
  level: LintLevel;
  /** Stable rule id; UI messages live under messages admin.lint.<rule>. */
  rule: LintRule;
  /** Values interpolated into the message. */
  params?: Record<string, string | number>;
}

export type LintRule =
  | "title-length"
  | "title-generic"
  | "excerpt-missing"
  | "excerpt-length"
  | "seo-length"
  | "cover-missing"
  | "cover-repeated"
  | "opening-missing"
  | "roadmap-missing"
  | "headings-few"
  | "heading-generic"
  | "lessons-missing"
  | "retro-missing"
  | "image-alt"
  | "image-caption"
  | "code-language"
  | "references-missing"
  | "paragraph-long"
  | "translation-missing";

export interface PostDraft {
  title: string;
  excerpt: string | null;
  seoDescription: string | null;
  content: string;
  coverImageUrl: string | null;
  locale: "vi" | "en";
  /** True when the post is linked to its other-language version. */
  hasTranslation: boolean;
}

// ---- Vocabulary -----------------------------------------------------------------

const GENERIC_TITLE = /^(tìm hiểu( về)?|giới thiệu( về)?|introduction to|an introduction|getting started with)\b/i;

/** Label-style headings that say nothing about the finding (guide: "H2 is a finding or decision"). */
const GENERIC_HEADINGS = new Set(
  [
    "giới thiệu", "bối cảnh", "tổng quan", "triển khai", "kết quả", "kết luận", "tóm tắt", "phần 1", "phần 2",
    "introduction", "background", "overview", "implementation", "results", "conclusion", "summary", "part 1", "part 2",
  ],
);

const ROADMAP_HEADINGS = /^(trong bài này|bài này gồm|in this (post|article)|what (this post|we) cover)/i;
const LESSON_HEADINGS = /^(điều rút ra|bài học|những gì (chúng tôi|tôi|mình) học được|what (we|i) learned|lessons( learned)?|takeaways)/i;
const RETRO_HEADINGS = /^(nếu làm lại|điều sẽ làm khác|what (we|i)'?d (change|do differently)|if (we|i) did it again)/i;
const REFERENCE_HEADINGS = /^(tài liệu tham khảo|tham khảo|references|further reading|đọc tiếp)/i;

// ---- Tiny HTML helpers (regex-based: good enough for linting stored editor output) ----

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const all = (html: string, re: RegExp) => Array.from(html.matchAll(re));
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i"))?.[1] ?? null;
const normalise = (heading: string) => heading.toLowerCase().replace(/[.:!?]+$/, "").trim();

/** Rough sentence count that ignores code, URLs and abbreviations well enough for a warning. */
const sentences = (paragraph: string) => (text(paragraph).match(/[^.!?…]+[.!?…]+(\s|$)/g) ?? []).length;

// ---- Rules ----------------------------------------------------------------------

export function lintPost(post: PostDraft): LintIssue[] {
  const issues: LintIssue[] = [];
  const add = (level: LintLevel, rule: LintRule, params?: LintIssue["params"]) => issues.push({ level, rule, params });
  const html = post.content ?? "";

  // Title
  const titleLength = post.title.trim().length;
  if (titleLength < 20 || titleLength > 95) add("warning", "title-length", { length: titleLength });
  if (GENERIC_TITLE.test(post.title.trim())) add("warning", "title-generic");

  // Excerpt and SEO
  const excerpt = post.excerpt?.trim() ?? "";
  if (!excerpt) add("error", "excerpt-missing");
  else if (excerpt.length < 80 || excerpt.length > 320) add("warning", "excerpt-length", { length: excerpt.length });
  const seo = post.seoDescription?.trim() ?? "";
  if (seo.length < 120 || seo.length > 170) add("warning", "seo-length", { length: seo.length });

  // Cover
  if (!post.coverImageUrl) add("warning", "cover-missing");
  else if (html.includes(`src="${post.coverImageUrl}"`)) add("error", "cover-repeated");

  // Opening: prose before the first H2, plus a roadmap
  const firstH2 = html.search(/<h2[\s>]/i);
  const intro = firstH2 === -1 ? html : html.slice(0, firstH2);
  if (!/<p[\s>]/i.test(intro) || text(intro).length < 120) add("error", "opening-missing");

  const h2s = all(html, /<h2[^>]*>([\s\S]*?)<\/h2>/gi).map((m) => text(m[1]));
  const hasRoadmap = h2s.some((h) => ROADMAP_HEADINGS.test(h)) || /<(p|strong)[^>]*>\s*(<strong>)?\s*(trong bài này|in this (post|article))/i.test(intro);
  if (!hasRoadmap) add("warning", "roadmap-missing");

  // Headings
  const bodyHeadings = h2s.filter((h) => !ROADMAP_HEADINGS.test(h) && !REFERENCE_HEADINGS.test(h));
  if (bodyHeadings.length < 3) add("error", "headings-few", { count: bodyHeadings.length });
  for (const heading of h2s) {
    if (GENERIC_HEADINGS.has(normalise(heading))) add("warning", "heading-generic", { heading });
  }
  if (!h2s.some((h) => LESSON_HEADINGS.test(h))) add("warning", "lessons-missing");
  if (!h2s.some((h) => RETRO_HEADINGS.test(h))) add("warning", "retro-missing");

  // Images
  for (const [tag] of all(html, /<img\b[^>]*>/gi)) {
    const src = attr(tag, "src") ?? "";
    if (!attr(tag, "alt")?.trim()) add("error", "image-alt", { src });
    if (!attr(tag, "title")?.trim()) add("warning", "image-caption", { src });
  }

  // Code blocks need a language for highlighting
  const untagged = all(html, /<pre[^>]*>\s*<code([^>]*)>/gi).filter((m) => !/language-[\w-]+/.test(m[1])).length;
  if (untagged) add("warning", "code-language", { count: untagged });

  // References
  if (!h2s.some((h) => REFERENCE_HEADINGS.test(h)) && !/<a\s[^>]*href="https?:\/\//i.test(html)) add("warning", "references-missing");

  // Paragraph length
  // `<p(?:\s[^>]*)?>` so <pre> blocks are not mistaken for paragraphs.
  const longParagraphs = all(html, /<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi).filter((m) => sentences(m[1]) > 5).length;
  if (longParagraphs) add("warning", "paragraph-long", { count: longParagraphs });

  // Bilingual
  if (!post.hasTranslation) add("warning", "translation-missing", { locale: post.locale === "vi" ? "en" : "vi" });

  return issues;
}

/** Errors block a "ready" verdict; warnings are advice. */
export const lintSummary = (issues: LintIssue[]) => ({
  errors: issues.filter((i) => i.level === "error").length,
  warnings: issues.filter((i) => i.level === "warning").length,
});
