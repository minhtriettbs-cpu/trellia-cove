// Build website tĩnh vào dist/:
//  - thay biến {{...}} từ site.config.json (tên miền, hotline, Zalo, endpoint form…)
//  - mở rộng <img data-img="ten-anh"> thành ảnh responsive (srcset 800px / bản lớn, width/height, alt)
//  - biên dịch Tailwind CSS (minify), sinh robots.txt, sitemap.xml, favicon, ảnh chia sẻ OG
// Chạy: npm run build
import { readFile, writeFile, mkdir, rm, cp, readdir } from "node:fs/promises";
import { execSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";

const cfg = JSON.parse(await readFile("site.config.json", "utf8"));
const SITE_URL = cfg.domain.replace(/\/+$/, "");
const images = JSON.parse(await readFile("src/data/images.json", "utf8"));
const BUILD = Date.now().toString(36);
const DIST = "dist";

await rm(DIST, { recursive: true, force: true });
await mkdir(`${DIST}/assets/css`, { recursive: true });
await cp("src/assets", `${DIST}/assets`, { recursive: true });
for (const f of [".htaccess", "_headers", ".assetsignore"]) {
  try { await cp(`src/${f}`, `${DIST}/${f}`); } catch {}
}

// ---------- JSON-LD & cấu hình cho JS ----------
const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: "Tư vấn căn hộ Trellia Cove Mizuki Park",
    url: `${SITE_URL}/`,
    telephone: `+84${cfg.phone.slice(1)}`,
    image: `${SITE_URL}/assets/img/og-trellia-cove.jpg`,
    areaServed: "TP. Hồ Chí Minh",
    priceRange: "Từ 68 triệu/m²",
  },
  {
    "@context": "https://schema.org",
    "@type": ["Residence", "Place"],
    name: "Căn hộ Trellia Cove – Khu đô thị Mizuki Park",
    description: "3 tháp 20 tầng, 817 căn hộ 2–3 phòng ngủ và 24 nhà phố compound trong khu đô thị Mizuki Park 26ha của Nam Long.",
    address: { "@type": "PostalAddress", streetAddress: "Đại lộ Nguyễn Văn Linh", addressLocality: "Bình Hưng", addressRegion: "TP. Hồ Chí Minh", addressCountry: "VN" },
    image: `${SITE_URL}/assets/img/og-trellia-cove.jpg`,
  },
];
const siteConfig = { phone: cfg.phone, phoneDisplay: cfg.phoneDisplay, zalo: cfg.zalo, formEndpoint: cfg.formEndpoint, popupDelaySeconds: cfg.popupDelaySeconds };
let analytics = "";
if (cfg.gaId)
  analytics += `<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.gaId}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${cfg.gaId}');</script>`;
if (cfg.fbPixelId)
  analytics += `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${cfg.fbPixelId}');fbq('track','PageView');</script>`;

const vars = {
  SITE_URL,
  PHONE: cfg.phone,
  PHONE_DISPLAY: cfg.phoneDisplay,
  ZALO: cfg.zalo,
  YEAR: String(new Date().getFullYear()),
  BUILD,
  SITE_CONFIG: `<script>window.SITE=${JSON.stringify(siteConfig)}</script>`,
  JSON_LD: `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`,
  ANALYTICS: analytics,
};

// ---------- Ảnh responsive ----------
function expandImg(_, name, rest) {
  const im = images[name];
  if (!im) throw new Error(`Không có ảnh: ${name}`);
  const attrs = rest.replace(/\s*\/$/, "");
  const sizes = (attrs.match(/\bsizes="([^"]*)"/) || [])[1] || "100vw";
  const hasAlt = /\balt="/.test(attrs);
  const hasLoading = /\bloading="/.test(attrs);
  const srcset = im.w > 800 ? ` srcset="assets/img/${name}-800.webp 800w, assets/img/${name}.webp ${im.w}w" sizes="${sizes}"` : "";
  const cleaned = attrs.replace(/\bsizes="[^"]*"/, "");
  return `<img src="assets/img/${name}.webp"${srcset} width="${im.w}" height="${im.h}"${hasAlt ? "" : ` alt="${im.alt}"`}${hasLoading ? "" : ' loading="lazy"'} decoding="async"${cleaned}>`;
}

const pages = (await readdir("src")).filter((f) => f.endsWith(".html"));
for (const p of pages) {
  let html = await readFile(`src/${p}`, "utf8");
  html = html.replace(/<img data-img="([^"]+)"([^>]*)>/g, expandImg);
  html = html.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => {
    if (!(k in vars)) throw new Error(`Biến chưa khai báo: ${m} trong ${p}`);
    return vars[k];
  });
  await writeFile(`${DIST}/${p}`, html);
}

// ---------- Tailwind ----------
execSync(`npx tailwindcss -i src/input.css -o ${DIST}/assets/css/style.css --minify`, { stdio: "pipe" });

// ---------- robots, sitemap ----------
const today = new Date().toISOString().slice(0, 10);
await writeFile(`${DIST}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
await writeFile(
  `${DIST}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `  <url><loc>${SITE_URL}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n` +
    `  <url><loc>${SITE_URL}/gioi-thieu</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>\n` +
    `  <url><loc>${SITE_URL}/chinh-sach-bao-mat</loc><lastmod>${today}</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>\n` +
    `</urlset>\n`,
);

// ---------- favicon & ảnh chia sẻ ----------
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1F2B22"/><text x="32" y="44" text-anchor="middle" font-family="Georgia, serif" font-size="36" font-style="italic" fill="#D2B888">T</text><path d="M14 50c6-3 12-3 18 0s12 3 18 0" fill="none" stroke="#C2A271" stroke-width="2.5" stroke-linecap="round"/></svg>`;
await writeFile(`${DIST}/favicon.svg`, iconSvg);
await sharp(Buffer.from(iconSvg)).resize(32, 32).png().toFile(`${DIST}/favicon-32.png`);
await sharp(Buffer.from(iconSvg)).resize(180, 180).png().toFile(`${DIST}/apple-touch-icon.png`);
await sharp(Buffer.from(iconSvg)).resize(48, 48).png().toFile(`${DIST}/favicon.ico.png`);
await cp(`${DIST}/favicon.ico.png`, `${DIST}/favicon.ico`);
await rm(`${DIST}/favicon.ico.png`);
// Ảnh chia sẻ: ảnh nhà phố + dải tối phía dưới + logo Trellia Cove trắng
const ogShade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0.45" stop-color="#062B19" stop-opacity="0"/><stop offset="1" stop-color="#062B19" stop-opacity="0.85"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>`);
const ogLogo = await sharp("src/assets/img/logo/trellia-cove-white.png").resize({ height: 44 }).toBuffer();
await sharp(".cache/raw/nha-pho-3.jpg")
  .resize(1200, 630, { fit: "cover", position: "centre" })
  .composite([{ input: ogShade }, { input: ogLogo, left: 60, top: 540 }])
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(`${DIST}/assets/img/og-trellia-cove.jpg`);

console.log(`✓ Build xong → ${DIST}/ (tên miền: ${SITE_URL}, form: ${cfg.formEndpoint ? "đã cấu hình" : "chưa cấu hình"})`);
