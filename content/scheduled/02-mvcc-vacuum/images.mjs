import { writeFileSync } from "node:fs";
import { cover, figure, hbars, rect, t, line, C } from "../_lib/svg.mjs";
const dir = new URL(".", import.meta.url).pathname;
// Cover: row versions stacking up.
let b = rect(80, 250, 1520, 380, { fill: "#161616", stroke: C.darkLine });
b += t(114, 300, "UPDATE posts_counter SET view_count = view_count + 1;   -- × 5", { size: 20, fill: C.darkDim });
const vers = ["v0", "v1", "v2", "v3", "v4", "v5"];
vers.forEach((v, i) => { const x = 120 + i * 245; const live = i === 5; b += rect(x, 350, 215, 200, { fill: live ? C.sig : "#1F1F1F", stroke: live ? C.sig : "#333", r: 10 }); b += t(x + 20, 395, `id=42 ${v}`, { size: 22, fill: live ? C.dark : C.darkDim }); b += t(x + 20, 520, live ? "live" : "dead", { size: 26, fill: live ? C.dark : "#5A5A5A", weight: 700 }); b += t(x + 20, 440, `view_count=${i}`, { size: 20, fill: live ? C.dark : "#5A5A5A" }); });
b += t(1566, 300, "5.9 MB → 34 MB", { size: 22, fill: C.sig, anchor: "end", weight: 700 });
writeFileSync(dir + "cover.svg", cover({ eyebrow: "PostgreSQL", eyebrowRest: "MVCC keeps every version until VACUUM", plain: "Every UPDATE ", accent: "writes a new row", body: b }));
// Figure 1: heap size through the experiment.
let f = rect(80, 190, 1520, 450);
f += t(110, 235, "heap size of posts_counter (100,000 rows) · PostgreSQL 17.11 · autovacuum off", { size: 20, fill: C.dim });
f += hbars(110, 260, 1460, [
  { label: "after INSERT", value: 5.74, text: "5,880 kB" },
  { label: "after 5 × UPDATE", value: 34, text: "34 MB · 500,000 dead", hot: true },
  { label: "after VACUUM", value: 34, text: "34 MB · 0 dead", hot: true },
  { label: "+1 UPDATE after VACUUM", value: 34, text: "34 MB (space reused)" },
  { label: "after VACUUM FULL", value: 5.74, text: "5,880 kB" },
], { max: 36, labelW: 380, valueW: 330, rowH: 72 });
writeFileSync(dir + "fig-1.svg", figure({ eyebrow: "Measured", eyebrowRest: "pg_relation_size at each step", plain: "VACUUM frees space ", accent: "for reuse, not for the disk", body: f }));
// Figure 2: a long transaction pins the xmin horizon.
let g = rect(80, 190, 1520, 450);
const y1 = 300, y2 = 420, y3 = 540;
g += t(110, y1 - 40, "session A", { size: 20, fill: C.dim }); g += t(110, y2 - 40, "session B", { size: 20, fill: C.dim }); g += t(110, y3 - 40, "session C", { size: 20, fill: C.dim });
g += `<rect x="300" y="${y1 - 22}" width="900" height="36" rx="8" fill="${C.sig}"/>` + t(320, y1 + 4, "BEGIN REPEATABLE READ; SELECT …   (snapshot held, backend_xmin = 746)", { size: 18, fill: "#fff" });
g += t(1220, y1 + 4, "COMMIT", { size: 20, fill: C.ink, weight: 700 });
g += `<rect x="420" y="${y2 - 22}" width="300" height="36" rx="8" fill="${C.ink}"/>` + t(440, y2 + 4, "UPDATE 100,000 rows", { size: 18, fill: "#fff" });
g += `<rect x="760" y="${y3 - 22}" width="360" height="36" rx="8" fill="${C.ink}"/>` + t(780, y3 + 4, "VACUUM → 0 removed", { size: 18, fill: "#fff" });
g += t(780, y3 + 50, "100,000 dead but not yet removable", { size: 18, fill: C.sig });
g += `<rect x="1300" y="${y3 - 22}" width="280" height="36" rx="8" fill="${C.ink}"/>` + t(1320, y3 + 4, "VACUUM → 100,000", { size: 18, fill: "#fff" });
g += line(1208, 220, 1208, 600, { stroke: C.dim, dash: "6 6" });
writeFileSync(dir + "fig-2.svg", figure({ eyebrow: "Cleanup horizon", eyebrowRest: "one open snapshot is enough", plain: "A long transaction ", accent: "pins dead rows", body: g }));
