// Experiment: how a synchronous JSON.stringify of a big payload blocks the event loop.
import http from "node:http";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { Worker } from "node:worker_threads";

const mode = process.argv[2]; // "block" | "worker"
const rows = Array.from({ length: 300_000 }, (_, i) => ({ id: i, title: `Post number ${i}`, tags: ["a", "b", "c"], views: i * 7, createdAt: new Date(1_700_000_000_000 + i * 1000).toISOString() }));

const workerSrc = `
const { parentPort, workerData } = require("node:worker_threads");
const rows = Array.from({ length: workerData }, (_, i) => ({ id: i, title: "Post number " + i, tags: ["a","b","c"], views: i * 7, createdAt: new Date(1700000000000 + i * 1000).toISOString() }));
parentPort.on("message", () => parentPort.postMessage(JSON.stringify(rows)));`;
const worker = mode === "worker" ? new Worker(workerSrc, { eval: true, workerData: rows.length }) : null;
const exportJson = () => worker ? new Promise((r) => { worker.once("message", r); worker.postMessage(1); }) : Promise.resolve(JSON.stringify(rows));

const h = monitorEventLoopDelay({ resolution: 1 });
const server = http.createServer(async (req, res) => {
  if (req.url === "/export") { const body = await exportJson(); res.end(String(body.length)); return; }
  res.end("ok");
});
server.listen(0, async () => {
  const port = server.address().port;
  const get = (p) => new Promise((resolve) => { const t = performance.now(); http.get({ port, path: p, agent: false }, (r) => { r.resume(); r.on("end", () => resolve(performance.now() - t)); }); });
  await get("/export"); // warm up
  h.enable();
  const lat = [];
  const stopAt = performance.now() + 10_000;
  const exporter = (async () => { let n = 0; while (performance.now() < stopAt) { await get("/export"); n++; await new Promise(r => setTimeout(r, 200)); } return n; })();
  const pinger = (async () => { while (performance.now() < stopAt) { lat.push(await get("/health")); await new Promise(r => setTimeout(r, 20)); } })();
  const [n] = await Promise.all([exporter, pinger]);
  h.disable();
  lat.sort((a, b) => a - b);
  const q = (p) => lat[Math.min(lat.length - 1, Math.floor(p * lat.length))].toFixed(1);
  const ms = (v) => (v / 1e6).toFixed(1);
  console.log(JSON.stringify({ mode, exports: n, healthRequests: lat.length, health_p50: q(0.5), health_p99: q(0.99), health_max: lat.at(-1).toFixed(1), eld_p50: ms(h.percentile(50)), eld_p99: ms(h.percentile(99)), eld_max: ms(h.max) }));
  worker?.terminate(); server.close();
});
