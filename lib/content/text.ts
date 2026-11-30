/** URL-safe slug that handles Vietnamese diacritics. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 200);
}

const BLOCK_TAG = /<\/?(p|div|h[1-6]|li|ul|ol|blockquote|pre|tr|td|th|table|figure|figcaption|hr|br)\b[^>]*>/gi;

export function stripHtml(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(BLOCK_TAG, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Reading time at ~220 words per minute, minimum 1. */
export function readingMinutes(html: string): number {
  const words = stripHtml(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** Plain-text excerpt from the prose paragraphs (headings and code are skipped), cut on a word boundary. */
export function makeExcerpt(html: string, maxLength = 180): string {
  const paragraphs = html.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi)?.join(" ") ?? html.replace(/<(pre|h[1-6])\b[\s\S]*?<\/\1>/gi, " ");
  const text = stripHtml(paragraphs);
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : maxLength)}…`;
}
