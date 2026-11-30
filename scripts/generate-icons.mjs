#!/usr/bin/env node
// Generate every raster icon from the single source mark (app/icon.svg).
// Usage: node scripts/generate-icons.mjs   (re-run after editing the mark)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const INK = "#141414";
const PAPER = "#F6F4EF";
const SIGNAL = "#FF5B1F";

/** Full-bleed variant (no rounded tile) for platforms that apply their own mask. `inset` = safe-zone padding ratio. */
const bleedSvg = (inset) => {
  const s = 64;
  const k = 1 - inset * 2;
  const o = (s * inset).toFixed(2);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${INK}"/>
  <g transform="translate(${o} ${o}) scale(${k})">
    <path d="M18 46V18h28" stroke="${PAPER}" stroke-width="7" stroke-linecap="square" fill="none"/>
    <circle cx="42" cy="42" r="6" fill="${SIGNAL}"/>
  </g>
</svg>`);
};

const png = (svg, size) => sharp(svg, { density: 512 }).resize(size, size).png().toBuffer();

/** ICO container holding PNG images (supported by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + images.length * 16;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += data.length;
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

async function main() {
  const mark = await readFile(path.join(root, "app/icon.svg"));
  await mkdir(path.join(root, "public/icons"), { recursive: true });

  const icoSizes = [16, 32, 48];
  const icoImages = await Promise.all(icoSizes.map(async (size) => ({ size, data: await png(mark, size) })));
  await writeFile(path.join(root, "app/favicon.ico"), ico(icoImages));

  await writeFile(path.join(root, "app/apple-icon.png"), await png(bleedSvg(0.08), 180));
  await writeFile(path.join(root, "public/icons/icon-192.png"), await png(mark, 192));
  await writeFile(path.join(root, "public/icons/icon-512.png"), await png(mark, 512));
  // Maskable icons keep the mark inside the central 80% safe zone.
  await writeFile(path.join(root, "public/icons/maskable-512.png"), await png(bleedSvg(0.14), 512));

  console.log("✓ app/favicon.ico, app/apple-icon.png, public/icons/*");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
