/** Captures full-page screenshots of public pages (desktop + mobile). Usage: node tests/screenshots.mjs [outDir] */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const OUT = process.argv[2] ?? "tests/screenshots";
const BASE = process.env.E2E_BASE ?? "http://localhost:3000";
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
for (const [label, opts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["mobile", { viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2 }]]) {
  const p = await (await b.newContext(opts)).newPage();
  for (const path of (process.env.PAGES ?? "/,/about,/services/sea-freight,/vault,/track,/contact").split(",")) {
    await p.goto(BASE + path, { waitUntil: "networkidle" });
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); } window.scrollTo(0, 0); });
    await p.waitForTimeout(1000);
    await p.screenshot({ path: `${OUT}/${label}${path.replace(/\//g, "_") || "_home"}.png`, fullPage: true });
  }
}
await b.close();
