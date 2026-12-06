// Tải font Google (Cormorant Garamond + Be Vietnam Pro) về host chung website (không phụ thuộc Google Fonts)
// Kết quả: src/assets/fonts/*.woff2 và src/fonts.css (được import trong src/input.css)
// Chạy 1 lần: node scripts/fetch-fonts.mjs
import { writeFile, mkdir } from "node:fs/promises";

const CSS_URL =
  "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const KEEP = new Set(["vietnamese", "latin-ext", "latin"]);

await mkdir("src/assets/fonts", { recursive: true });
const css = await (await fetch(CSS_URL, { headers: { "User-Agent": UA } })).text();
const blocks = [...css.matchAll(/\/\*\s*([a-z-]+)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g)];
let out = "/* Font tự host – sinh bởi scripts/fetch-fonts.mjs */\n";
let n = 0;
for (const [, subset, body] of blocks) {
  if (!KEEP.has(subset)) continue;
  const family = body.match(/font-family:\s*'([^']+)'/)[1];
  const style = body.match(/font-style:\s*(\w+)/)[1];
  const weight = body.match(/font-weight:\s*(\d+)/)[1];
  const url = body.match(/url\((https:[^)]+\.woff2)\)/)[1];
  const range = body.match(/unicode-range:\s*([^;]+);/)[1];
  const file = `${family.toLowerCase().replace(/\s+/g, "-")}-${weight}${style === "italic" ? "i" : ""}-${subset}.woff2`;
  const buf = Buffer.from(await (await fetch(url, { headers: { "User-Agent": UA } })).arrayBuffer());
  await writeFile(`src/assets/fonts/${file}`, buf);
  // Font nội dung: "optional" để không xô lệch trang khi font tải xong; font tiêu đề: "swap"
  const display = family === "Be Vietnam Pro" ? "optional" : "swap";
  out += `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};font-display:${display};src:url("../fonts/${file}") format("woff2");unicode-range:${range};}\n`;
  n++;
  console.log(`✓ ${file} ${Math.round(buf.length / 1024)}KB`);
}
await writeFile("src/fonts.css", out);
console.log(`\nĐã tải ${n} file font → src/assets/fonts/, khai báo trong src/fonts.css`);
