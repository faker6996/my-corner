#!/usr/bin/env node
// Create the admin account, or reset its password if the email already exists.
// Usage: npm run admin:create -- --email you@example.com --name "Your Name"
// The password is read from ADMIN_PASSWORD, or generated and printed once.
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import bcrypt from "bcrypt";
import pg from "pg";

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" } } });

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!values.email) throw new Error("Pass --email");

  const generated = !process.env.ADMIN_PASSWORD;
  const password = process.env.ADMIN_PASSWORD ?? randomBytes(15).toString("base64url");
  if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
  if (Buffer.byteLength(password, "utf8") > 72) throw new Error("ADMIN_PASSWORD must be at most 72 bytes (bcrypt ignores the rest)");

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await client.query(
      `INSERT INTO users (email, password_hash, name, role) VALUES (lower($1), $2, $3, 'admin')
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_active = TRUE
       RETURNING id, (xmax = 0) AS created`,
      [values.email, hash, values.name ?? "Admin"],
    );
    await client.query("UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL", [rows[0].id]);
    console.log(`${rows[0].created ? "Created" : "Updated"} admin ${values.email}`);
    if (generated) console.log(`Password (shown once): ${password}`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(`✗ ${error.message}`);
  process.exitCode = 1;
});
