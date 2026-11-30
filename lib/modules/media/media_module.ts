import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { sql } from "@/lib/core/db";
import { env } from "@/lib/core/env";
import { badRequest, notFound } from "@/lib/http/errors";

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_WIDTH = 2000;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
const FILE_TYPES: Record<string, string> = { "application/pdf": "pdf" };

const uploadRoot = () => path.resolve(env().UPLOAD_DIR);

export interface StoredMedia {
  url: string;
  mime: string;
  width: number | null;
  height: number | null;
}

/**
 * Persist an upload under UPLOAD_DIR/yyyy/mm. Raster images are resized to at most
 * 2000px wide and re-encoded as WebP (which also strips metadata). PDFs are stored as-is.
 */
export async function storeUpload(file: File): Promise<StoredMedia> {
  if (file.size === 0) throw badRequest("Empty file");
  if (file.size > MAX_BYTES) throw badRequest("File is larger than 8 MB");
  const isImage = IMAGE_TYPES.has(file.type);
  if (!isImage && !FILE_TYPES[file.type]) throw badRequest("Unsupported file type");

  const now = new Date();
  const dir = path.join(String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, "0"));
  await mkdir(path.join(uploadRoot(), dir), { recursive: true });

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

  const relative = path.join(dir, `${randomUUID()}.${ext}`);
  await writeFile(path.join(uploadRoot(), relative), output);
  await sql(`INSERT INTO media (path, mime, size_bytes, width, height) VALUES ($1, $2, $3, $4, $5)`, [relative, mime, output.length, width, height]);

  return { url: `/uploads/${relative.split(path.sep).join("/")}`, mime, width, height };
}

const MIME_BY_EXT: Record<string, string> = { webp: "image/webp", pdf: "application/pdf" };

/** Read a stored file; rejects path traversal and unknown extensions. */
export async function readUpload(segments: string[]): Promise<{ body: Buffer; mime: string }> {
  const relative = path.normalize(segments.join("/"));
  const ext = path.extname(relative).slice(1).toLowerCase();
  const full = path.join(uploadRoot(), relative);
  if (!full.startsWith(uploadRoot() + path.sep) || !MIME_BY_EXT[ext]) throw notFound();
  try {
    return { body: await readFile(full), mime: MIME_BY_EXT[ext] };
  } catch {
    throw notFound();
  }
}
