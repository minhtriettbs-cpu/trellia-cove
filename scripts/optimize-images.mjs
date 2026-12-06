// Chuyển ảnh gốc (.cache/raw) sang WebP: bản lớn (≤1920px) + bản 800px cho mobile
// Kết quả: src/assets/img/*.webp và src/data/images.json (kích thước + alt dùng khi build)
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const manifest = JSON.parse(await readFile("scripts/image-manifest.json", "utf8"));
const OUT = "src/assets/img";
await mkdir(OUT, { recursive: true });
await mkdir("src/data", { recursive: true });

const index = {};
for (const it of manifest) {
  const src = path.join(".cache/raw", it.raw);
  const hasText = /mat-bang|can-ho-mau|thanh-toan|vi-tri|quy-hoach|tien-ich-noi-khu|dac-quyen|cac-phan-khu/.test(it.name);
  const quality = hasText ? 82 : 72;
  const big = await sharp(src).rotate().resize({ width: 1920, withoutEnlargement: true }).webp({ quality, effort: 6 }).toFile(`${OUT}/${it.name}.webp`);
  const small = await sharp(src).rotate().resize({ width: 800, withoutEnlargement: true }).webp({ quality, effort: 6 }).toFile(`${OUT}/${it.name}-800.webp`);
  index[it.name] = { w: big.width, h: big.height, alt: it.alt };
  console.log(`✓ ${it.name} ${big.width}x${big.height} ${Math.round(big.size / 1024)}KB / ${Math.round(small.size / 1024)}KB`);
}
await writeFile("src/data/images.json", JSON.stringify(index, null, 2));
console.log(`\nĐã xử lý ${manifest.length} ảnh`);
