import { writeFileSync } from "node:fs";
import { cover, figure, hbars, rect, t, line, C } from "../_lib/svg.mjs";
const dir = new URL(".", import.meta.url).pathname;
let b = rect(80, 250, 1520, 380, { fill: "#161616", stroke: C.darkLine });
b += t(114, 300, "GET stampede:naive → nil   ×200 at the same moment", { size: 20, fill: C.darkDim });
for (let i = 0; i < 200; i++) { const x = 120 + (i % 50) * 29; const y = 350 + Math.floor(i / 50) * 42; b += `<rect x="${x}" y="${y}" width="20" height="28" rx="4" fill="${C.sig}"/>`; }
b += t(114, 560, "→ 200 × SELECT count(*), max(published_at) FROM articles", { size: 22, fill: C.darkText });
b += t(1566, 300, "p99 3.9 s", { size: 22, fill: C.sig, anchor: "end", weight: 700 });
writeFileSync(dir + "cover.svg", cover({ eyebrow: "Redis", eyebrowRest: "one key expires, everyone misses", plain: "The moment a cache key ", accent: "expires", body: b }));
let f = rect(80, 190, 740, 450) + rect(860, 190, 740, 450);
f += t(110, 235, "queries that reached Postgres", { size: 20, fill: C.dim });
f += hbars(110, 270, 680, [{ label: "no lock", value: 200, text: "200", hot: true }, { label: "SET NX lock", value: 1, text: "1" }, { label: "stale-while-rev.", value: 1, text: "1 (background)" }], { max: 200, labelW: 220, valueW: 160, rowH: 90 });
f += t(890, 235, "p99 latency of the 200 requests", { size: 20, fill: C.dim });
f += hbars(890, 270, 680, [{ label: "no lock", value: 3900, text: "3,656–3,969 ms", hot: true }, { label: "SET NX lock", value: 63, text: "61–63 ms" }, { label: "stale-while-rev.", value: 6, text: "3.5–6.2 ms" }], { max: 4000, labelW: 220, valueW: 160, rowH: 90 });
writeFileSync(dir + "fig-1.svg", figure({ eyebrow: "Measured", eyebrowRest: "Redis 7.4 · Postgres 17 · pool max 20 · 3 runs each", plain: "One loader ", accent: "instead of two hundred", body: f, footer: "The query alone takes 48.6 ms. Without a lock, 200 copies queue for 20 pool connections." }));
// fig-2: soft vs hard expiry timeline
let g = rect(80, 190, 1520, 450);
g += line(140, 420, 1540, 420, { stroke: C.ink, sw: 3 });
g += t(140, 460, "write", { size: 20, fill: C.dim }); g += `<circle cx="140" cy="420" r="9" fill="${C.ink}"/>`;
g += `<circle cx="640" cy="420" r="9" fill="${C.sig}"/>` + t(640, 460, "softExp (60 s)", { size: 20, fill: C.sig, anchor: "middle" });
g += `<circle cx="1500" cy="420" r="9" fill="${C.ink}"/>` + t(1500, 460, "Redis TTL (1 h)", { size: 20, fill: C.ink, anchor: "middle" });
g += `<rect x="150" y="300" width="480" height="60" rx="10" fill="${C.ink}"/>` + t(170, 338, "fresh: serve from cache", { size: 20, fill: "#fff" });
g += `<rect x="650" y="300" width="840" height="60" rx="10" fill="${C.sig}"/>` + t(670, 338, "stale: serve old value now, one request refreshes in background", { size: 20, fill: "#fff" });
g += t(150, 540, "Readers never wait for the database while any copy exists.", { size: 22, fill: C.ink });
g += t(150, 580, "Only an empty cache (cold start) falls back to the lock path.", { size: 22, fill: C.dim });
writeFileSync(dir + "fig-2.svg", figure({ eyebrow: "Two expiries", eyebrowRest: "soft in the value, hard in Redis", plain: "Stale-while-revalidate ", accent: "keeps serving", body: g }));
