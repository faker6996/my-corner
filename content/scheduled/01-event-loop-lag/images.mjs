import { writeFileSync } from "node:fs";
import { cover, figure, hbars, rect, t, line, C } from "../_lib/svg.mjs";
const dir = new URL(".", import.meta.url).pathname;
// Cover: a timeline of /health latencies with one stall.
let body = rect(80, 250, 1520, 380, { fill: "#161616", stroke: C.darkLine });
body += t(114, 300, "GET /health  ·  every 20 ms  ·  while /export runs JSON.stringify(35 MB)", { size: 20, fill: C.darkDim });
const pts = [1.3,1.2,1.4,1.3,1.2,104.7,1.5,1.3,1.2,1.4,1.3,1.2,1.3,110.9,1.4,1.2,1.3,1.4,1.2,1.3,102.3,1.3,1.2,1.4];
pts.forEach((v, i) => { const h = Math.max(6, v * 2.2); const x = 120 + i * 60; body += `<rect x="${x}" y="${580 - h}" width="34" height="${h}" rx="4" fill="${v > 50 ? C.sig : C.darkText}"/>`; if (v > 50) body += t(x + 17, 580 - h - 14, `${Math.round(v)} ms`, { size: 18, fill: C.sig, anchor: "middle" }); });
body += line(110, 590, 1570, 590, { stroke: C.darkLine });
body += t(1566, 300, "event loop max 118 ms", { size: 20, fill: C.sig, anchor: "end" });
writeFileSync(dir + "cover.svg", cover({ eyebrow: "Node.js", eyebrowRest: "one thread, many requests", plain: "When the event loop ", accent: "stops answering", body }));
// Figure 1: block vs worker.
let f = rect(80, 200, 740, 420) + rect(860, 200, 740, 420);
f += t(110, 245, "event loop delay, max (ms)", { size: 20, fill: C.dim });
f += hbars(110, 275, 680, [
  { label: "main · run 1", value: 118.7, text: "118.7", hot: true },
  { label: "main · run 2", value: 125.9, text: "125.9", hot: true },
  { label: "worker · run 1", value: 35.6, text: "35.6" },
  { label: "worker · run 2", value: 25.6, text: "25.6" },
], { max: 130, labelW: 230, valueW: 90 });
f += t(890, 245, "/health requests served in 10 s", { size: 20, fill: C.dim });
f += hbars(890, 275, 680, [
  { label: "main · run 1", value: 297, text: "297", hot: true },
  { label: "main · run 2", value: 303, text: "303", hot: true },
  { label: "worker · run 1", value: 438, text: "438" },
  { label: "worker · run 2", value: 445, text: "445" },
], { max: 460, labelW: 230, valueW: 90 });
writeFileSync(dir + "fig-1.svg", figure({ eyebrow: "Measured", eyebrowRest: "Node 24.19 · i5-11400 · two runs each", plain: "Same work, ", accent: "different thread", body: f, footer: "JSON.stringify of 300,000 rows (35 MB) every 200 ms · histogram resolution 10 ms" }));
// Figure 2: why p99 lies at 1 ms resolution.
let g = rect(80, 200, 1520, 420);
g += t(110, 250, "monitorEventLoopDelay({ resolution: 1 })  ·  ~10,000 samples in 10 s", { size: 20, fill: C.dim });
for (let i = 0; i < 100; i++) { const stall = i === 31 || i === 72; const h = stall ? 230 : 8 + ((i * 37) % 7); g += `<rect x="${120 + i * 14.6}" y="${560 - h}" width="9" height="${h}" rx="2" fill="${stall ? C.sig : C.ink}"/>`; }
g += line(110, 340, 1570, 340, { stroke: C.sig, dash: "8 8" });
g += t(1566, 330, "max  ≈ 118–176 ms", { size: 20, fill: C.sig, anchor: "end" });
g += line(110, 548, 1570, 548, { stroke: C.dim, dash: "4 6" });
g += t(1566, 590, "p99  ≈ 2 ms  (stalls are < 1% of samples)", { size: 20, fill: C.ink, anchor: "end" });
writeFileSync(dir + "fig-2.svg", figure({ eyebrow: "Percentiles", eyebrowRest: "a sample per tick, not per request", plain: "A few stalls ", accent: "vanish from p99", body: g, footer: "Illustration of the measured shape: p99 1.6–2.1 ms while max stayed 118–176 ms across three runs" }));
