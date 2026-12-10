const bcrypt = require(process.cwd() + "/node_modules/bcrypt");
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
(async () => {
  for (const cost of [10, 11, 12, 13, 14]) {
    const t = [];
    for (let i = 0; i < 7; i++) { const s = performance.now(); await bcrypt.hash("correct horse battery", cost); t.push(performance.now() - s); }
    console.log(`cost ${cost}: median ${pct(t, 0.5).toFixed(0)} ms, max ${Math.max(...t).toFixed(0)} ms`);
  }
  // Login timing: unknown email returns early vs compares against a dummy hash.
  const real = await bcrypt.hash("secret-password", 12);
  const dummy = await bcrypt.hash("dummy", 12);
  const users = { "admin@example.com": real };
  const loginNaive = async (email, pw) => { const h = users[email]; if (!h) return false; return bcrypt.compare(pw, h); };
  const loginDummy = async (email, pw) => { const h = users[email]; const ok = await bcrypt.compare(pw, h ?? dummy); return !!h && ok; };
  for (const [name, fn] of [["naive", loginNaive], ["dummy-hash", loginDummy]]) {
    for (const email of ["admin@example.com", "nobody@example.com"]) {
      const t = []; for (let i = 0; i < 15; i++) { const s = performance.now(); await fn(email, "wrong"); t.push(performance.now() - s); }
      console.log(`${name.padEnd(10)} ${email.padEnd(20)} median ${pct(t, 0.5).toFixed(2)} ms`);
    }
  }
  // Throughput: how many concurrent hashes before the libuv pool (4 threads) queues.
  for (const n of [1, 4, 8, 16]) { const s = performance.now(); await Promise.all(Array.from({ length: n }, () => bcrypt.compare("x", real))); console.log(`${n} concurrent compares (cost 12): ${(performance.now() - s).toFixed(0)} ms`); }
  console.log("UV_THREADPOOL_SIZE", process.env.UV_THREADPOOL_SIZE ?? "default(4)");
})();
