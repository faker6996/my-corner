import { writeFileSync } from "node:fs";
import { cover, figure, hbars, rect, t, line, C } from "../_lib/svg.mjs";
const dir = new URL(".", import.meta.url).pathname;
let b = rect(80, 250, 1520, 380, { fill: "#161616", stroke: C.darkLine });
b += t(114, 300, "1 GiB file → destination at ~200 MB/s · peak RSS", { size: 20, fill: C.darkDim });
b += hbars(114, 340, 1450, [
  { label: "fs.readFile + write", value: 1089, text: "1,089 MB", hot: true },
  { label: "stream, ignore write()", value: 1058, text: "1,058 MB", hot: true },
  { label: "stream.pipeline()", value: 86, text: "86 MB" },
], { dark: true, labelW: 360, valueW: 160, rowH: 80, max: 1150 });
writeFileSync(dir + "cover.svg", cover({ eyebrow: "Node.js", eyebrowRest: "same speed, twelve times the memory", plain: "Let the slow side ", accent: "set the pace", body: b }));
// fig-1: where the bytes pile up
let f = rect(80, 190, 1520, 450);
const box = (x, y, w, label, sub, hot) => rect(x, y, w, 110, { fill: hot ? C.sig : C.card, stroke: hot ? C.sig : C.line }) + t(x + 20, y + 45, label, { size: 22, fill: hot ? "#fff" : C.ink, weight: 700 }) + t(x + 20, y + 82, sub, { size: 18, fill: hot ? "#fff" : C.dim });
f += t(110, 240, "ignoring backpressure", { size: 20, fill: C.dim });
f += box(110, 260, 330, "disk read", "fast: 64 KB chunks", false);
f += box(560, 260, 520, "writable buffer", "grows to ~1 GB, write() → false", true);
f += box(1200, 260, 370, "slow sink", "~200 MB/s", false);
f += line(440, 315, 560, 315, { stroke: C.ink, sw: 3 }) + line(1080, 315, 1200, 315, { stroke: C.ink, sw: 3 });
f += t(110, 450, "with pipeline()", { size: 20, fill: C.dim });
f += box(110, 470, 330, "disk read", "paused when buffer full", false);
f += box(560, 470, 520, "writable buffer", "≤ highWaterMark (64 KB)", false);
f += box(1200, 470, 370, "slow sink", "'drain' → resume", false);
f += line(440, 525, 560, 525, { stroke: C.ink, sw: 3 }) + line(1080, 525, 1200, 525, { stroke: C.ink, sw: 3 });
writeFileSync(dir + "fig-1.svg", figure({ eyebrow: "Backpressure", eyebrowRest: "write() returns false for a reason", plain: "Bytes pile up ", accent: "where nobody waits", body: f }));
