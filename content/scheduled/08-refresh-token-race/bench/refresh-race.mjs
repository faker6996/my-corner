import { createRequire } from "node:module";
import { createHash, randomBytes } from "node:crypto";
const require = createRequire("/home/bachtv/Desktop/project/my-corner/package.json");
const pg = require("pg");
const pool = new pg.Pool({ connectionString: "postgres://postgres:exp@127.0.0.1:55432/postgres", max: 10 });
const hash = (t) => createHash("sha256").update(t).digest("hex");
const consume = (h) => pool.query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW() RETURNING user_id`, [h]);
for (const n of [2, 5, 10]) {
  let wins = 0;
  for (let trial = 0; trial < 100; trial++) {
    const token = randomBytes(32).toString("base64url");
    await pool.query(`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (1, $1, NOW() + interval '30 days')`, [hash(token)]);
    const results = await Promise.all(Array.from({ length: n }, () => consume(hash(token))));
    const ok = results.filter((r) => r.rowCount === 1).length;
    if (ok !== 1) console.log("unexpected", ok);
    wins += ok;
  }
  console.log(`${n} concurrent refreshes x 100 trials: successful consumes = ${wins} (exactly one per token), rejected = ${n * 100 - wins}`);
}
await pool.end();
