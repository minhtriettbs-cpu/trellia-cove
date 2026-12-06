// Chụp ảnh full-page (ghép từng màn hình) ở các độ rộng → preview/
// Chạy: node scripts/screenshot.mjs [url] [tên] [độ rộng, vd 390,1440]
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const url = process.argv[2] || "http://localhost:4100/";
const tag = process.argv[3] || "trang-chu";
const sizes = (process.argv[4] || "390,1440").split(",").map(Number);
await mkdir("preview", { recursive: true });

const browser = await chromium.launch();
for (const width of sizes) {
  const mobile = width < 768;
  const vh = mobile ? 844 : 900;
  const ctx = await browser.newContext({ viewport: { width, height: vh }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  // Không cho popup tự bật trong lúc chụp
  await page.addInitScript(() => sessionStorage.setItem("tc_popup_shown", "1"));
  await page.goto(url, { waitUntil: "networkidle" });
  // content-visibility làm chiều cao trang thay đổi khi cuộn → tắt khi chụp để ghép ảnh chính xác
  await page.addStyleTag({ content: ".section,.cv{content-visibility:visible!important}" });

  // Cuộn hết trang để tải ảnh lazy + bật hiệu ứng fade-up
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight * 0.6) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in"));
    const imgs = Array.from(document.images);
    imgs.forEach((i) => (i.loading = "eager"));
    await Promise.all(imgs.map((i) => (i.complete && i.naturalWidth ? null : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 15000); }))));
  });
  await page.waitForTimeout(600);

  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const parts = [];
  for (let y = 0, i = 0; y < total; y += vh, i++) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    if (i === 1) {
      // Chỉ giữ header/nút nổi ở màn hình đầu tiên
      await page.addStyleTag({ content: "header, .fixed { visibility: hidden !important; }" });
    }
    await page.waitForTimeout(250);
    const actualY = await page.evaluate(() => window.scrollY);
    const buf = await page.screenshot();
    const offset = y - actualY; // màn cuối: trình duyệt không cuộn quá đáy
    const h = Math.min(vh - offset, total - y);
    if (h <= 0 || offset < 0 || offset >= vh) break;
    parts.push({ input: await sharp(buf).extract({ left: 0, top: offset, width, height: h }).toBuffer(), top: y, left: 0 });
  }
  const file = `preview/${tag}-${mobile ? "mobile" : "desktop"}-${width}.png`;
  await sharp({ create: { width, height: total, channels: 3, background: "#ffffff" } }).composite(parts).png().toFile(file);
  console.log(`✓ ${file}  (${width}×${total}, tràn ngang: ${overflow}px)`);
  await ctx.close();
}
await browser.close();
