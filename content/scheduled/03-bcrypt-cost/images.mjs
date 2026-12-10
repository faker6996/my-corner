import { writeFileSync } from "node:fs";
import { cover, figure, hbars, rect, t, line, C } from "../_lib/svg.mjs";
const dir = new URL(".", import.meta.url).pathname;
let b = rect(80, 250, 1520, 380, { fill: "#161616", stroke: C.darkLine });
b += t(114, 300, "bcrypt.hash(password, cost)  ·  Node 24.19  ·  bcrypt 6.0.0  ·  i5-11400", { size: 20, fill: C.darkDim });
b += hbars(114, 330, 1450, [
  { label: "cost 10", value: 46, text: "46 ms" }, { label: "cost 11", value: 91, text: "91 ms" },
  { label: "cost 12", value: 182, text: "182 ms", hot: true }, { label: "cost 13", value: 368, text: "368 ms" }, { label: "cost 14", value: 722, text: "722 ms" },
], { dark: true, labelW: 180, valueW: 120, rowH: 56 });
writeFileSync(dir + "cover.svg", cover({ eyebrow: "Security", eyebrowRest: "every +1 doubles the work", plain: "Pick the bcrypt cost ", accent: "with a stopwatch", body: b }));
let f = rect(80, 190, 740, 450) + rect(860, 190, 740, 450);
f += t(110, 235, "unknown email returns early", { size: 20, fill: C.dim });
f += hbars(110, 270, 680, [{ label: "known email", value: 180.7, text: "180.7 ms" }, { label: "unknown email", value: 0.5, text: "0.00 ms", hot: true }], { max: 190, labelW: 220, valueW: 120, rowH: 80 });
f += t(110, 470, "→ response time tells an attacker", { size: 20, fill: C.sig }); f += t(110, 500, "  which emails have an account", { size: 20, fill: C.sig });
f += t(890, 235, "compare against DUMMY_HASH", { size: 20, fill: C.dim });
f += hbars(890, 270, 680, [{ label: "known email", value: 181.1, text: "181.1 ms" }, { label: "unknown email", value: 180.8, text: "180.8 ms" }], { max: 190, labelW: 220, valueW: 120, rowH: 80 });
f += t(890, 470, "→ both paths do one cost-12 compare", { size: 20, fill: C.ink });
writeFileSync(dir + "fig-1.svg", figure({ eyebrow: "Timing", eyebrowRest: "median of 15 failed logins", plain: "A dummy hash ", accent: "evens out the timing", body: f }));
let g = rect(80, 190, 1520, 450);
g += t(110, 235, "N concurrent bcrypt.compare (cost 12) · default UV_THREADPOOL_SIZE = 4", { size: 20, fill: C.dim });
g += hbars(110, 270, 1460, [
  { label: "1 at once", value: 181, text: "181 ms" }, { label: "4 at once", value: 190, text: "190 ms" },
  { label: "8 at once", value: 372, text: "372 ms", hot: true }, { label: "16 at once", value: 747, text: "747 ms", hot: true },
], { labelW: 220, valueW: 140, rowH: 80 });
writeFileSync(dir + "fig-2.svg", figure({ eyebrow: "Thread pool", eyebrowRest: "four workers by default", plain: "The fifth login ", accent: "waits in line", body: g }));
