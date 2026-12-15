#!/usr/bin/env node
// Run the editorial rules (lib/editorial/post-lint.ts, docs/WRITING_GUIDE.md) on every post.
// Usage: npm run posts:check                        (exit code 1 when any post has an error)
//        npm run posts:check -- --check-live[=URL]   also request every /uploads/… image of every post
//                                                    from the live site (default https://bachtv.aistudio.com.vn)
// --check-live exists because schedule-post.mjs writes posts to the shared DB but images only to the
// local UPLOAD_DIR: a post whose images were never synced to the server goes live with broken images.
import { existsSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { lintPost, lintSummary } from "../lib/editorial/post-lint.ts";

const liveArg = process.argv.slice(2).find((a) => a === "--check-live" || a.startsWith("--check-live="));
const liveBase = liveArg ? (liveArg.split("=")[1] || "https://bachtv.aistudio.com.vn").replace(/\/+$/, "") : null;

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  await client.connect();
  const { rows } = await client.query(`
    SELECT p.id, p.locale, p.title, p.excerpt, p.seo_description, p.content, p.cover_image_url, p.status,
           EXISTS (SELECT 1 FROM posts t WHERE t.translation_key = p.translation_key AND t.id <> p.id AND t.deleted_at IS NULL) AS has_translation
    FROM posts p WHERE p.deleted_at IS NULL ORDER BY p.published_at DESC NULLS LAST`);

  let failing = 0;
  for (const r of rows) {
    const issues = lintPost({
      title: r.title,
      excerpt: r.excerpt,
      seoDescription: r.seo_description,
      content: r.content,
      coverImageUrl: r.cover_image_url,
      locale: r.locale,
      hasTranslation: r.has_translation,
    });
    const { errors, warnings } = lintSummary(issues);
    if (errors) failing += 1;
    const mark = errors ? "✗" : warnings ? "!" : "✓";
    console.log(`${mark} #${r.id} [${r.locale}] ${r.title}  (${errors} errors, ${warnings} warnings)`);
    for (const i of issues) console.log(`    ${i.level === "error" ? "error  " : "warning"} ${i.rule}${i.params ? " " + JSON.stringify(i.params) : ""}`);
  }
  console.log(`\n${rows.length} posts, ${failing} with errors`);
  if (failing) process.exitCode = 1;
  if (liveBase) await checkLive(rows);
}

/** Image paths served by app/uploads/[...path]; external images are not ours to sync. */
function uploadPaths(post) {
  const found = [post.cover_image_url, ...[...post.content.matchAll(/src="([^"]+)"/g)].map((m) => m[1])];
  return found.filter((url) => url?.startsWith("/uploads/"));
}

async function checkLive(rows) {
  const owners = new Map();
  for (const r of rows) {
    for (const url of uploadPaths(r)) owners.set(url, [...(owners.get(url) ?? []), r]);
  }
  const urls = [...owners.keys()];
  console.log(`\nChecking ${urls.length} images on ${liveBase} …`);

  const status = new Map();
  const queue = [...urls];
  // A few parallel requests: fast enough for a few hundred images without hammering the server.
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let url = queue.shift(); url; url = queue.shift()) {
        try {
          const res = await fetch(liveBase + url, { method: "GET" });
          await res.body?.cancel();
          status.set(url, res.status);
        } catch (error) {
          status.set(url, error instanceof Error ? error.message : "fetch failed");
        }
      }
    }),
  );

  const missing = urls.filter((url) => status.get(url) !== 200);
  const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");
  for (const url of missing) {
    const local = existsSync(path.join(uploadDir, url.slice("/uploads/".length))) ? "present locally" : "NOT in local UPLOAD_DIR";
    const posts = [...new Set(owners.get(url).map((r) => `#${r.id} ${r.status}`))].join(", ");
    console.log(`✗ ${status.get(url)} ${url}  (${local}; ${posts})`);
  }
  console.log(`${urls.length - missing.length}/${urls.length} images live, ${missing.length} missing`);
  if (missing.length) {
    const months = [...new Set(missing.map((url) => url.split("/").slice(2, 4).join("/")))];
    console.log(`Sync with: ${months.map((m) => `rsync -av --ignore-existing data/uploads/${m}/ ai_dev:/mnt/inf_storage/bachtv/my-corner/uploads/${m}/`).join(" && ")}`);
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(`✗ ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => client.end());
