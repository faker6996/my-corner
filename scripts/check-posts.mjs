#!/usr/bin/env node
// Run the editorial rules (lib/editorial/post-lint.ts, docs/WRITING_GUIDE.md) on every post.
// Usage: npm run posts:check            (exit code 1 when any post has an error)
import pg from "pg";
import { lintPost, lintSummary } from "../lib/editorial/post-lint.ts";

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
}

main()
  .catch((error) => {
    console.error(`✗ ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => client.end());
