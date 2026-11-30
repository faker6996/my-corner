import "server-only";
import hljs from "highlight.js/lib/common";
import { parse, type HTMLElement } from "node-html-parser";
import sanitizeHtml from "sanitize-html";
import { slugify } from "./text";

// Allow-list for HTML produced by UEditor (TipTap). Anything else is dropped.
const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "blockquote", "pre", "code",
    "strong", "b", "em", "i", "u", "s", "del", "mark", "sub", "sup", "span", "a",
    "ul", "ol", "li", "label", "input", "div",
    "table", "colgroup", "col", "thead", "tbody", "tfoot", "tr", "th", "td",
    "img", "figure", "figcaption",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    code: ["class"],
    pre: ["class"],
    span: ["class", "style"],
    p: ["style"],
    h1: ["style"], h2: ["style"], h3: ["style"], h4: ["style"],
    td: ["colspan", "rowspan", "style"],
    th: ["colspan", "rowspan", "style"],
    col: ["style", "width"],
    ul: ["data-type"],
    li: ["data-type", "data-checked"],
    input: ["type", "checked", "disabled"],
    mark: ["style", "data-color"],
    div: ["class"],
  },
  allowedClasses: {
    code: [/^language-[\w-]+$/],
    pre: [/^language-[\w-]+$/],
    span: [/^hljs-[\w-]+$/],
    div: ["tableWrapper"],
  },
  allowedStyles: {
    "*": {
      color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^var\(--[\w-]+\)$/],
      "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^var\(--[\w-]+\)$/],
      "text-align": [/^(left|right|center|justify)$/],
      width: [/^\d+(px|%)$/],
      "min-width": [/^\d+px$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => {
      const external = /^https?:\/\//i.test(attribs.href ?? "");
      return {
        tagName,
        attribs: external ? { ...attribs, target: "_blank", rel: "noopener noreferrer nofollow" } : attribs,
      };
    },
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
    input: (tagName, attribs) => ({ tagName, attribs: { ...attribs, disabled: "disabled" } }),
  },
};

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS);
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface RenderedArticle {
  html: string;
  toc: TocItem[];
}

function highlight(pre: HTMLElement) {
  const code = pre.querySelector("code");
  if (!code) return;
  const langClass = (code.getAttribute("class") ?? "").match(/language-([\w-]+)/)?.[1];
  const source = code.textContent;
  const result = langClass && hljs.getLanguage(langClass) ? hljs.highlight(source, { language: langClass }) : hljs.highlightAuto(source);
  code.set_content(result.value);
  code.setAttribute("class", `hljs language-${result.language ?? langClass ?? "plaintext"}`);
  pre.setAttribute("data-lang", result.language ?? langClass ?? "");
}

/**
 * Sanitise stored HTML, then enhance it for reading:
 * stable heading ids + table of contents, syntax-highlighted code, scrollable tables.
 */
export interface ImageSize {
  width: number;
  height: number;
}

/** Local upload URLs (/uploads/…) referenced by <img> in stored article HTML. */
export function articleImageUrls(html: string): string[] {
  return [...new Set(Array.from(html.matchAll(/<img\b[^>]*\ssrc="(\/uploads\/[^"]+)"/gi), (m) => m[1]))];
}

/** Inline code longer than this may wrap; shorter commands stay on one line (see globals.css). */
const LONG_INLINE_CODE = 32;

export function renderArticle(rawHtml: string, options: { figureLabel?: string; imageSizes?: Record<string, ImageSize> } = {}): RenderedArticle {
  const figureLabel = options.figureLabel ?? "Figure";
  const imageSizes = options.imageSizes ?? {};
  // blockTextElements: {} so <pre><code> is parsed as elements, not raw text.
  const root = parse(sanitizeArticleHtml(rawHtml), { blockTextElements: {} });
  const toc: TocItem[] = [];
  const used = new Map<string, number>();

  for (const heading of root.querySelectorAll("h2, h3")) {
    const text = heading.textContent.trim();
    if (!text) continue;
    const base = slugify(text) || "section";
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    const id = seen ? `${base}-${seen}` : base;
    heading.setAttribute("id", id);
    toc.push({ id, text, level: heading.tagName === "H2" ? 2 : 3 });
  }

  for (const pre of root.querySelectorAll("pre")) {
    highlight(pre);
    const lang = pre.getAttribute("data-lang") ?? "";
    pre.removeAttribute("data-lang");
    pre.replaceWith(`<div class="code-block" data-lang="${escapeHtml(lang)}">${pre.toString()}</div>`);
  }

  // Intrinsic size lets the browser reserve space before the lazy image loads (no layout shift).
  for (const img of root.querySelectorAll("img")) {
    const size = imageSizes[img.getAttribute("src") ?? ""];
    if (size && !img.getAttribute("width")) {
      img.setAttribute("width", String(size.width));
      img.setAttribute("height", String(size.height));
    }
  }

  for (const code of root.querySelectorAll("code")) {
    if (code.parentNode?.tagName !== "PRE" && code.textContent.length > LONG_INLINE_CODE) code.setAttribute("data-long", "");
  }

  // An image with a title becomes a numbered figure; the title is its caption.
  // (title survives editing in UEditor, unlike a hand-written <figure>.)
  let figure = 0;
  for (const img of root.querySelectorAll("img[title]")) {
    const caption = img.getAttribute("title")?.trim();
    if (!caption || img.parentNode?.tagName === "FIGURE") continue;
    figure += 1;
    img.removeAttribute("title");
    const host = img.parentNode?.tagName === "P" && img.parentNode.childNodes.length === 1 ? img.parentNode : img;
    host.replaceWith(`<figure>${img.toString()}<figcaption><span>${escapeHtml(figureLabel)} ${figure}</span> ${escapeHtml(caption)}</figcaption></figure>`);
  }

  for (const table of root.querySelectorAll("table")) {
    if (table.parentNode?.getAttribute?.("class") !== "tableWrapper") {
      table.replaceWith(`<div class="table-scroll">${table.toString()}</div>`);
    }
  }

  return { html: root.toString(), toc };
}
