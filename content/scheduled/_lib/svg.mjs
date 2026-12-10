// Shared drawing helpers for blog images: 1680×720, paper/ink/one orange.
export const W = 1680, H = 720;
export const C = { paper: "#F5F4F0", card: "#FBFAF7", ink: "#141414", dim: "#6B6B66", line: "#D9D7D0", sig: "#FF5B1F", dark: "#111111", darkLine: "#2A2A2A", darkText: "#EDEBE6", darkDim: "#8E8C86" };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const MONO = "JetBrains Mono, DejaVu Sans Mono, monospace";
export const SERIF = "DejaVu Serif Condensed, DejaVu Serif, serif";
export const t = (x, y, s, { size = 22, fill = C.ink, font = MONO, weight = 400, anchor = "start", italic = false } = {}) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ""}>${esc(s)}</text>`;
export const rect = (x, y, w, h, { fill = C.card, stroke = C.line, r = 12, sw = 2 } = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const line = (x1, y1, x2, y2, { stroke = C.line, sw = 2, dash = "" } = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const grid = (stroke) => { let g = ""; for (let x = 0; x <= W; x += 40) g += line(x, 0, x, H, { stroke, sw: 1 }); for (let y = 0; y <= H; y += 40) g += line(0, y, W, y, { stroke, sw: 1 }); return g; };
/** Title split in two parts: plain ink + italic accent. */
const title = (x, y, plain, accent, { size = 64, fill, accentFill = C.sig } = {}) =>
  `<text x="${x}" y="${y}" font-family="${SERIF}" font-size="${size}" fill="${fill}" letter-spacing="-1.5">${esc(plain)}${accent ? `<tspan fill="${accentFill}" font-style="italic">${esc(accent)}</tspan>` : ""}</text>`;
export function cover({ eyebrow, eyebrowRest, plain, accent, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${C.dark}"/>${grid("#1A1A1A")}
<text x="80" y="84" font-family="${MONO}" font-size="22"><tspan fill="${C.sig}" font-weight="700">${esc(eyebrow)}</tspan><tspan fill="${C.darkDim}" dx="14">—&#160;${esc(eyebrowRest)}</tspan></text>
${title(80, 170, plain, accent, { fill: C.darkText })}
${body}</svg>`;
}
export function figure({ eyebrow, eyebrowRest, plain, accent, body, footer }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${C.paper}"/>
<text x="80" y="84" font-family="${MONO}" font-size="22"><tspan fill="${C.sig}" font-weight="700">${esc(eyebrow)}</tspan><tspan fill="${C.dim}" dx="14">—&#160;${esc(eyebrowRest)}</tspan></text>
${title(80, 150, plain, accent, { size: 48, fill: C.ink })}
${body}${footer ? t(80, 680, footer, { size: 19, fill: C.dim }) : ""}</svg>`;
}
/** Horizontal bars inside a card. rows: [{label, value, text, hot}] */
export function hbars(x, y, w, rows, { max, dark = false, labelW = 360, rowH = 64, valueW = 230 } = {}) {
  const m = max ?? Math.max(...rows.map((r) => r.value));
  const barW = w - labelW - valueW - 40;
  let s = "";
  rows.forEach((r, i) => {
    const yy = y + i * rowH;
    const fillBg = dark ? "#262626" : "#ECEAE4";
    s += t(x, yy + 30, r.label, { size: 22, fill: dark ? C.darkText : C.ink });
    s += `<rect x="${x + labelW}" y="${yy + 12}" width="${barW}" height="24" rx="12" fill="${fillBg}"/>`;
    s += `<rect x="${x + labelW}" y="${yy + 12}" width="${Math.max(24, (barW * r.value) / m)}" height="24" rx="12" fill="${r.hot ? C.sig : dark ? C.darkText : C.ink}"/>`;
    s += t(x + w, yy + 31, r.text, { size: 22, anchor: "end", fill: r.hot ? C.sig : dark ? C.darkText : C.ink, weight: r.hot ? 700 : 400 });
    if (i < rows.length - 1) s += line(x - 30, yy + rowH - 8, x + w + 30, yy + rowH - 8, { stroke: dark ? C.darkLine : C.line, sw: 1 });
  });
  return s;
}
