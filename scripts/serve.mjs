// Server tĩnh xem thử thư mục dist/ (giả lập hosting Apache: index.html, 404.html, gzip)
// Chạy: node scripts/serve-out.mjs [cổng]
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";

const ROOT = path.resolve("dist");
const PORT = Number(process.argv[2] || 4000);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".webmanifest": "application/manifest+json",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

async function resolve(urlPath) {
  let p = path.join(ROOT, decodeURIComponent(urlPath));
  if (!p.startsWith(ROOT)) return null;
  try {
    const s = await stat(p);
    if (s.isDirectory()) p = path.join(p, "index.html");
    await stat(p);
    return p;
  } catch {
    // Giống Cloudflare: /gioi-thieu → gioi-thieu.html
    try {
      await stat(p + ".html");
      return p + ".html";
    } catch {
      return null;
    }
  }
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    // Thư mục thật thì thêm "/" cuối (vd: /assets → /assets/); trang .html không đuôi giữ nguyên
    if (!path.extname(url.pathname) && !url.pathname.endsWith("/")) {
      try {
        if ((await stat(path.join(ROOT, decodeURIComponent(url.pathname)))).isDirectory()) {
          res.writeHead(301, { Location: url.pathname + "/" + url.search });
          return res.end();
        }
      } catch {}
    }
    let file = await resolve(url.pathname);
    let status = 200;
    if (!file) {
      file = path.join(ROOT, "404.html");
      status = 404;
    }
    let body = await readFile(file);
    const ext = path.extname(file);
    const headers = { "Content-Type": TYPES[ext] || "application/octet-stream" };
    headers["Cache-Control"] = ext === ".html" ? "no-cache" : "public, max-age=31536000, immutable";
    if (/text|javascript|json|xml|manifest/.test(headers["Content-Type"]) && /gzip/.test(req.headers["accept-encoding"] || "")) {
      body = gzipSync(body);
      headers["Content-Encoding"] = "gzip";
    }
    res.writeHead(status, headers);
    res.end(body);
  })
  .listen(PORT, () => console.log(`Đang phục vụ dist/ tại http://localhost:${PORT}`));
