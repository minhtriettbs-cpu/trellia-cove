// Chạy Lighthouse (mobile) trên bản build tĩnh. Cần server: node scripts/serve-out.mjs 4000
// Chạy: node scripts/lighthouse.mjs [đường dẫn…]
import { chromium } from "playwright";
import lighthouse from "lighthouse";
import { writeFile, mkdir } from "node:fs/promises";

const base = "http://localhost:4100";
const paths = process.argv.slice(2).length ? process.argv.slice(2) : ["/"];
const PORT = 9333;
const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
await mkdir("preview", { recursive: true });

const RUNS = Number(process.env.RUNS || 1);
const rows = [];
for (const p of paths) {
  // Chạy nhiều lần, lấy lần có điểm Performance ở giữa (trung vị) vì kết quả dao động theo tải máy
  const runs = [];
  for (let k = 0; k < RUNS; k++) {
    runs.push(await lighthouse(base + p, { port: PORT, output: ["html", "json"], logLevel: "error", formFactor: "mobile" }));
  }
  runs.sort((a, b) => a.lhr.categories.performance.score - b.lhr.categories.performance.score);
  const res = runs[Math.floor(runs.length / 2)];
  const [html, json] = res.report;
  const name = p === "/" ? "trang-chu" : p.replace(/^\/|\/$/g, "").replace(/\//g, "_");
  await writeFile(`preview/lighthouse-${name}.html`, html);
  await writeFile(`.cache/lh-${name}.json`, json);
  const lhr = res.lhr;
  if (RUNS > 1) console.log(`  ${p} perf các lần: ${runs.map((r) => Math.round(r.lhr.categories.performance.score * 100)).join(", ")}`);
  const s = (k) => Math.round(lhr.categories[k].score * 100);
  rows.push({ trang: p, perf: s("performance"), a11y: s("accessibility"), bp: s("best-practices"), seo: s("seo"),
    LCP: lhr.audits["largest-contentful-paint"].displayValue, CLS: lhr.audits["cumulative-layout-shift"].displayValue, TBT: lhr.audits["total-blocking-time"].displayValue });
  // In các mục chưa đạt
  for (const cat of ["accessibility", "best-practices", "seo"]) {
    for (const ref of lhr.categories[cat].auditRefs) {
      const a = lhr.audits[ref.id];
      if (ref.weight > 0 && a.score !== null && a.score < 1) console.log(`  [${p}] ${cat}: ${a.id} – ${a.title}`);
    }
  }
}
console.table(rows);
await browser.close();
