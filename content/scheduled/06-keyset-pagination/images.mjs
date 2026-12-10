import { writeFileSync } from "node:fs";
import { cover, figure, hbars, rect, t, line, C } from "../_lib/svg.mjs";
const dir = new URL(".", import.meta.url).pathname;
let b = rect(80, 250, 1520, 380, { fill: "#161616", stroke: C.darkLine });
b += t(114, 300, "ORDER BY published_at DESC, id DESC LIMIT 20 OFFSET n   ·   1,000,000 rows", { size: 20, fill: C.darkDim });
b += hbars(114, 330, 1450, [
  { label: "OFFSET 0", value: 0.04, text: "0.04 ms" }, { label: "OFFSET 100,000", value: 15, text: "~15 ms" },
  { label: "OFFSET 500,000", value: 98, text: "~98 ms" }, { label: "OFFSET 900,000", value: 172, text: "~172 ms", hot: true },
  { label: "keyset (same spot)", value: 0.06, text: "0.06 ms" },
], { dark: true, labelW: 300, valueW: 140, rowH: 56, max: 180 });
writeFileSync(dir + "cover.svg", cover({ eyebrow: "PostgreSQL", eyebrowRest: "pagination at depth", plain: "OFFSET reads everything ", accent: "it skips", body: b }));
let f = rect(80, 190, 1520, 450);
f += t(110, 235, "shared buffers touched to return 20 rows (median run)", { size: 20, fill: C.dim });
f += hbars(110, 270, 1460, [
  { label: "OFFSET 0", value: 5, text: "5" }, { label: "OFFSET 1,000", value: 42, text: "42" },
  { label: "OFFSET 100,000", value: 3722, text: "3,722" }, { label: "OFFSET 500,000", value: 18588, text: "~18,600" },
  { label: "OFFSET 900,000", value: 33454, text: "~33,450", hot: true }, { label: "keyset", value: 4, text: "4" },
], { labelW: 260, valueW: 140, rowH: 58 });
writeFileSync(dir + "fig-1.svg", figure({ eyebrow: "EXPLAIN (ANALYZE, BUFFERS)", eyebrowRest: "PostgreSQL 17.11", plain: "Cost grows with ", accent: "the page number", body: f }));
// fig-2: tie-breaker
let g = rect(80, 190, 1520, 450);
g += t(110, 235, "37 rows share published_at = 2020-04-22 06:00 · page ends at id 100001", { size: 20, fill: C.dim });
for (let i = 0; i < 37; i++) { const id = 100020 - i; const x = 110 + i * 39.5; const onPage = id >= 100001; const skipped = id < 100001; g += `<rect x="${x}" y="300" width="32" height="90" rx="5" fill="${onPage ? C.ink : C.sig}"/>`; }
g += t(110, 430, "ids 100020 … 100001 (previous page)", { size: 19, fill: C.ink });
g += t(870, 430, "ids 100000 … 99984  (17 rows)", { size: 19, fill: C.sig });
g += t(110, 510, "WHERE published_at < '06:00'                    → next page starts at 05:00, 17 rows lost", { size: 20, fill: C.sig });
g += t(110, 560, "WHERE (published_at, id) < ('06:00', 100001)  → next page starts at id 100000", { size: 20, fill: C.ink });
writeFileSync(dir + "fig-2.svg", figure({ eyebrow: "Tie-breaker", eyebrowRest: "timestamps are not unique", plain: "Without the id, ", accent: "rows fall through", body: g }));
