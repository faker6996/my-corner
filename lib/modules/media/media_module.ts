import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { cached, TAGS } from "@/lib/core/cache";
import { sql } from "@/lib/core/db";
import { env } from "@/lib/core/env";
import { badRequest, notFound } from "@/lib/http/errors";

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_WIDTH = 2000;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
const FILE_TYPES: Record<string, string> = { "application/pdf": "pdf" };

// UPLOAD_DIR is a runtime volume, not source: the ignore comments stop Turbopack from tracing the whole project into the build.
const uploadRoot = () => path.resolve(/*turbopackIgnore: true*/ env().UPLOAD_DIR);

export interface StoredMedia {
  url: string;
  mime: string;
  width: number | null;
  height: number | null;
}

/**
 * Persist an upload under UPLOAD_DIR/yyyy/mm. Raster images are resized to at most
 * 2000px wide and re-encoded as WebP (which also strips metadata). PDFs are stored as-is.
 * `limits` tightens the defaults for untrusted uploaders (guest submissions); it can never loosen them.
 */
export async function storeUpload(file: File, limits: { maxBytes?: number; imagesOnly?: boolean } = {}): Promise<StoredMedia> {
  const maxBytes = Math.min(limits.maxBytes ?? MAX_BYTES, MAX_BYTES);
  if (file.size === 0) throw badRequest("Empty file");
  if (file.size > maxBytes) throw badRequest(`File is larger than ${Math.round(maxBytes / 1024 / 1024)} MB`);
  const isImage = IMAGE_TYPES.has(file.type);
  if (!isImage && (limits.imagesOnly || !FILE_TYPES[file.type])) throw badRequest("Unsupported file type");

  const now = new Date();
  const dir = path.join(/*turbopackIgnore: true*/ String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, "0"));
  await mkdir(path.join(/*turbopackIgnore: true*/ uploadRoot(), dir), { recursive: true });

  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer = input;
  let ext = FILE_TYPES[file.type];
  let mime = file.type;
  let width: number | null = null;
  let height: number | null = null;

  if (isImage) {
    const animated = file.type === "image/gif";
    const image = sharp(input, { animated }).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true });
    const { data, info } = await image.webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    output = data;
    ext = "webp";
    mime = "image/webp";
    width = info.width;
    height = info.pageHeight ?? info.height;
  }

  const relative = path.join(/*turbopackIgnore: true*/ dir, `${randomUUID()}.${ext}`);
  await writeFile(path.join(/*turbopackIgnore: true*/ uploadRoot(), relative), output);
  await sql(`INSERT INTO media (path, mime, size_bytes, width, height) VALUES ($1, $2, $3, $4, $5)`, [relative, mime, output.length, width, height]);

  return { url: `/uploads/${relative.split(path.sep).join("/")}`, mime, width, height };
}

const MIME_BY_EXT: Record<string, string> = { webp: "image/webp", pdf: "application/pdf" };

/** Read a stored file; rejects path traversal and unknown extensions. */
export async function readUpload(segments: string[]): Promise<{ body: Buffer; mime: string }> {
  const relative = path.normalize(/*turbopackIgnore: true*/ segments.join("/"));
  const ext = path.extname(relative).slice(1).toLowerCase();
  const full = path.join(/*turbopackIgnore: true*/ uploadRoot(), relative);
  if (!full.startsWith(uploadRoot() + path.sep) || !MIME_BY_EXT[ext]) throw notFound();
  try {
    return { body: await readFile(full), mime: MIME_BY_EXT[ext] };
  } catch {
    throw notFound();
  }
}

/**
 * Stored pixel size of uploaded images, keyed by public URL (/uploads/…).
 * Cached with posts: an article's images only change when the post is saved.
 */
export const imageSizes = cached(
  async (urls: string[]): Promise<Record<string, { width: number; height: number }>> => {
    if (urls.length === 0) return {};
    const paths = urls.map((url) => url.replace(/^\/uploads\//, ""));
    const rows = await sql<{ path: string; width: number; height: number }>(
      `SELECT path, width, height FROM media WHERE path = ANY($1) AND width IS NOT NULL AND height IS NOT NULL`,
      [paths],
    );
    return Object.fromEntries(rows.map((r) => [`/uploads/${r.path}`, { width: r.width, height: r.height }]));
  },
  "media:image-sizes",
  [TAGS.posts],
);
