// 200 concurrent requests hit a cache key that has just expired. Count how many reach Postgres.
import { createRequire } from "node:module";
const require = createRequire("/home/bachtv/Desktop/project/my-corner/package.json");
const Redis = require("ioredis"); const pg = require("pg");
const redis = new Redis("redis://127.0.0.1:56379");
const pool = new pg.Pool({ connectionString: "postgres://postgres:exp@127.0.0.1:55432/postgres", max: 20 });
let dbCalls = 0;
// The "expensive" query: a real aggregate over 1M rows (articles table from the pagination test).
const load = async () => { dbCalls++; const { rows } = await pool.query("SELECT count(*)::int AS n, max(published_at) AS last FROM articles"); return rows[0]; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const strategies = {
  async naive(key) {
    const hit = await redis.get(key); if (hit) return JSON.parse(hit);
    const v = await load(); await redis.set(key, JSON.stringify(v), "EX", 60); return v;
  },
  async lock(key) {
    for (;;) {
      const hit = await redis.get(key); if (hit) return JSON.parse(hit);
      if (await redis.set(`${key}:lock`, "1", "PX", 5000, "NX")) {
        try { const v = await load(); await redis.set(key, JSON.stringify(v), "EX", 60); return v; } finally { await redis.del(`${key}:lock`); }
      }
      await sleep(25);
    }
  },
  async swr(key) {
    // value carries a soft expiry; the Redis TTL (hard) is much longer, so a stale copy is usually there.
    const raw = await redis.get(key);
    if (raw) {
      const { v, softExp } = JSON.parse(raw);
      if (Date.now() > softExp && (await redis.set(`${key}:lock`, "1", "PX", 5000, "NX"))) {
        void load().then((nv) => redis.set(key, JSON.stringify({ v: nv, softExp: Date.now() + 60_000 }), "EX", 3600)).finally(() => redis.del(`${key}:lock`));
      }
      return v;
    }
    return strategies.lock(key + ":cold");
  },
};

const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(1);
for (const name of ["naive", "lock", "swr"]) {
  for (let run = 0; run < 3; run++) {
    const key = `stampede:${name}`;
    await redis.del(key, `${key}:lock`);
    if (name === "swr") await redis.set(key, JSON.stringify({ v: await load(), softExp: Date.now() - 1 }), "EX", 3600); // stale copy present
    dbCalls = 0;
    const lat = await Promise.all(Array.from({ length: 200 }, async () => { const t = performance.now(); await strategies[name](key); return performance.now() - t; }));
    await sleep(500);
    lat.sort((a, b) => a - b);
    console.log(`${name.padEnd(5)} run ${run + 1}: db queries=${dbCalls}  p50=${pct(lat, 0.5)}ms  p99=${pct(lat, 0.99)}ms  max=${lat.at(-1).toFixed(1)}ms`);
  }
}
const t = performance.now(); await load(); console.log(`single query alone: ${(performance.now() - t).toFixed(1)}ms`);
await redis.quit(); await pool.end();
