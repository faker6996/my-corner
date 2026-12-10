import { createReadStream, promises as fs } from "node:fs";
import { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createHash } from "node:crypto";

const mode = process.argv[2];
const FILE = "big.bin";
// A destination slower than the disk, like a client on a slow network: ~200 MB/s.
const slowSink = () => new Writable({ highWaterMark: 64 * 1024, write(chunk, _enc, cb) { hash.update(chunk); setTimeout(cb, Math.ceil(chunk.length / (200 * 1024))); } });
const hash = createHash("sha256");
let peak = 0; const timer = setInterval(() => { peak = Math.max(peak, process.memoryUsage().rss); }, 20);
const t = performance.now();

if (mode === "readFile") {
  const buf = await fs.readFile(FILE);
  const sink = slowSink();
  for (let i = 0; i < buf.length; i += 64 * 1024) sink.write(buf.subarray(i, i + 64 * 1024));
  await new Promise((r) => sink.end(r));
} else if (mode === "ignore-backpressure") {
  const sink = slowSink();
  await new Promise((resolve) => {
    createReadStream(FILE).on("data", (chunk) => sink.write(chunk)) // return value ignored
      .on("end", () => sink.end(resolve));
  });
} else if (mode === "pipeline") {
  await pipeline(createReadStream(FILE), slowSink());
}
clearInterval(timer);
peak = Math.max(peak, process.memoryUsage().rss);
console.log(`${mode.padEnd(20)} peak RSS ${(peak / 1024 / 1024).toFixed(0)} MB  maxRSS ${(process.resourceUsage().maxRSS / 1024).toFixed(0)} MB  time ${((performance.now() - t) / 1000).toFixed(1)} s  sha ${hash.digest("hex").slice(0, 12)}`);
