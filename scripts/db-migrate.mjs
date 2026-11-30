#!/usr/bin/env node
// Apply database/schema.sql (idempotent), then any database/migrations/NNN_*.sql not yet applied.
// Usage: npm run db:migrate
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const root = path.resolve(import.meta.dirname, "..", "database");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  await client.connect();

  await client.query(await readFile(path.join(root, "schema.sql"), "utf8"));
  console.log("✓ schema.sql");

  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  const applied = new Set((await client.query("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  const files = (await readdir(path.join(root, "migrations")).catch(() => [])).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(root, "migrations", file), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
      console.log(`✓ ${file}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw new Error(`${file}: ${error.message}`);
    }
  }
  console.log("Database is up to date.");
}

main()
  .catch((error) => {
    console.error(`✗ ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => client.end());
