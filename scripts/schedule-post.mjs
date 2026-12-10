#!/usr/bin/env node
// Schedule pre-written bilingual posts (docs/EDITORIAL_CALENDAR.md).
//
//   node --env-file=.env scripts/schedule-post.mjs content/scheduled/01-event-loop-lag [more dirs…] [--dry-run] [--update]
//
// Each directory holds meta.json, vi.html, en.html and the images they reference by file name
// (cover + figures, .svg or .png). The script goes through the app's own code paths, not raw SQL:
//   - images → storeUpload() (WebP re-encode, UPLOAD_DIR/yyyy/mm/<uuid>.webp, row in `media`);
//     only the /uploads/… URL ends up in the post HTML, never image bytes;
//   - posts  → bilingualPostInputSchema + postApp.saveBilingual() (sanitise, slug, reading time, translation_key).
// Uploaded URLs are remembered in <dir>/.uploads.json so a re-run never uploads twice.
// A post whose vi slug already exists is skipped, unless --update: then both versions are saved
// again from the files (same ids, same translation_key, images reused from .uploads.json). Files land in the local UPLOAD_DIR:
// copy them to the server's upload storage before the publish date.
import { createRequire, registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Let plain Node load the app's TypeScript: "@/…" alias, extension-less relative imports,
// stubs for the two Next-only modules (no Next cache exists outside the server), and a real
// transpile (Node's type stripping rejects parameter properties, used in lib/http/errors.ts).
const ts = createRequire(import.meta.url)("typescript");
const STUBS = {
  "server-only": "export {};",
  "next/cache": "export const revalidateTag = () => {}; export const unstable_cache = (fn) => fn;",
};
registerHooks({
  resolve(specifier, context, next) {
    if (STUBS[specifier] !== undefined) return { url: `data:text/javascript,${encodeURIComponent(STUBS[specifier])}`, shortCircuit: true };
    const fromTs = context.parentURL?.startsWith(pathToFileURL(root).href) && !context.parentURL.includes("/node_modules/");
    let base = null;
    if (specifier.startsWith("@/")) base = path.join(root, specifier.slice(2));
    else if (fromTs && (specifier.startsWith("./") || specifier.startsWith("../")) && !path.extname(specifier)) {
      base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    }
    if (base) {
      for (const candidate of [`${base}.ts`, path.join(base, "index.ts"), base]) {
        if (existsSync(candidate) && !candidate.endsWith(path.sep)) return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.startsWith("file:") || !url.endsWith(".ts") || url.includes("/node_modules/")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const update = args.includes("--update");
const dirs = args.filter((a) => !a.startsWith("--"));
if (dirs.length === 0) {
  console.error("Usage: node --env-file=.env scripts/schedule-post.mjs <dir> [<dir>…] [--dry-run] [--update]");
  process.exit(2);
}

const { default: sharp } = await import("sharp");
const { storeUpload } = await import("@/lib/modules/media/media_module");
const { postApp } = await import("@/lib/modules/posts/applications/post_app");
const { bilingualPostInputSchema } = await import("@/lib/modules/posts/schemas");
const { taxonomyApp } = await import("@/lib/modules/taxonomy/applications/taxonomy_app");
const { lintPost, lintSummary } = await import("@/lib/editorial/post-lint");
const { sql } = await import("@/lib/core/db");
const { slugify } = await import("@/lib/content/text");

/** Upload one local image through storeUpload(); SVG is rasterised to PNG first (storeUpload accepts raster only). */
async function upload(dir, file, cache) {
  if (cache[file]) return cache[file];
  let bytes = await readFile(path.join(dir, file));
  let type = file.endsWith(".png") ? "image/png" : null;
  if (file.endsWith(".svg")) {
    bytes = await sharp(bytes, { density: 144 }).png().toBuffer();
    type = "image/png";
  }
  if (!type) throw new Error(`${file}: only .svg and .png are supported`);
  const stored = await storeUpload(new File([bytes], file.replace(/\.svg$/, ".png"), { type }));
  cache[file] = stored.url;
  console.log(`  ↑ ${file} → ${stored.url} (${stored.width}×${stored.height})`);
  return stored.url;
}

async function tagIds(names) {
  const existing = await taxonomyApp.adminTags();
  const ids = [];
  for (const name of names) {
    const found = existing.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (found) ids.push(found.id);
    else if (dryRun) console.log(`  + tag "${name}" (would be created)`);
    else ids.push(await taxonomyApp.createTag({ name, slug: slugify(name) }));
  }
  return ids;
}

async function schedule(dir) {
  const meta = JSON.parse(await readFile(path.join(dir, "meta.json"), "utf8"));
  console.log(`\n${dir}  →  ${meta.publishAt}`);
  const [taken] = await sql(`SELECT id FROM posts WHERE slug = $1 AND deleted_at IS NULL`, [meta.vi.slug]);
  const [takenEn] = await sql(`SELECT id FROM posts WHERE slug = $1 AND deleted_at IS NULL`, [meta.en.slug]);
  if (taken && !update) {
    console.log(`  = already exists (post #${taken.id}), skipped`);
    return;
  }

  const html = { vi: await readFile(path.join(dir, "vi.html"), "utf8"), en: await readFile(path.join(dir, "en.html"), "utf8") };
  const referenced = new Set([meta.cover, ...[...`${html.vi}${html.en}`.matchAll(/src="([\w.-]+\.(?:svg|png))"/g)].map((m) => m[1])]);

  // Lint before touching storage: placeholder URLs stand in for the uploads.
  let failed = false;
  for (const locale of ["vi", "en"]) {
    const content = html[locale].replace(/src="([\w.-]+\.(?:svg|png))"/g, 'src="/uploads/lint/$1.webp"');
    const issues = lintPost({ ...meta[locale], content, coverImageUrl: `/uploads/lint/${meta.cover}.webp`, locale, hasTranslation: true });
    const { errors, warnings } = lintSummary(issues);
    console.log(`  lint ${locale}: ${errors} errors, ${warnings} warnings`);
    for (const i of issues) console.log(`    ${i.level} ${i.rule}${i.params ? " " + JSON.stringify(i.params) : ""}`);
    if (errors) failed = true;
  }
  if (failed) throw new Error(`${dir}: fix lint errors first`);
  if (dryRun) return;

  const cacheFile = path.join(dir, ".uploads.json");
  const cache = existsSync(cacheFile) ? JSON.parse(await readFile(cacheFile, "utf8")) : {};
  try {
    for (const file of referenced) await upload(dir, file, cache);
  } finally {
    await writeFile(cacheFile, JSON.stringify(cache, null, 2) + "\n");
  }
  const withUrls = (s) => s.replace(/src="([\w.-]+\.(?:svg|png))"/g, (_, f) => `src="${cache[f]}"`);

  const [category] = await sql(`SELECT id FROM categories WHERE slug = $1`, [meta.category]);
  if (!category) throw new Error(`Unknown category slug "${meta.category}"`);

  const input = bilingualPostInputSchema.parse({
    status: "scheduled",
    publishedAt: meta.publishAt,
    coverImageUrl: cache[meta.cover],
    categoryId: category.id,
    tagIds: await tagIds(meta.tags),
    isFeatured: false,
    allowComments: true,
    vi: { ...meta.vi, id: taken?.id ?? null, content: withUrls(html.vi) },
    en: { ...meta.en, id: takenEn?.id ?? null, content: withUrls(html.en) },
  });
  const [admin] = await sql(`SELECT id FROM users WHERE role = 'admin' AND is_active ORDER BY id LIMIT 1`);
  const saved = await postApp.saveBilingual(input, admin.id);
  console.log(`  ✓ vi #${saved.vi?.id} ${saved.vi?.slug}\n  ✓ en #${saved.en?.id} ${saved.en?.slug}`);
}

try {
  for (const dir of dirs) await schedule(path.resolve(dir));
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
// The app keeps its pg pool open for the server's lifetime; a one-shot script just exits.
process.exit();
