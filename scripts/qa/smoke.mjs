import { readFile, writeFile, mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const BASE = process.env.QA_BASE_URL || "https://mehubarot.lovable.app";
const OUT_DIR = new URL("./out/", import.meta.url).pathname;

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  const tag = pass ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m";
  console.log(`${tag} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 1800 } });
  const page = await context.newPage();

  // 1. Home reachable
  const resp = await page.goto(BASE, { waitUntil: "networkidle" });
  record("Home responds 200", resp?.status() === 200, `status=${resp?.status()}`);
  await page.screenshot({ path: `${OUT_DIR}home.png` });

  // 2. Canonical tag on home (React Helmet, injected after mount)
  const canonical = await page
    .locator('link[rel="canonical"]')
    .first()
    .getAttribute("href", { timeout: 5000 })
    .catch(() => null);
  record("Home has canonical tag", !!canonical, canonical || "missing");

  // 3. Title + description present, not template defaults
  const title = await page.title();
  const description = await page
    .locator('meta[name="description"]')
    .first()
    .getAttribute("content");
  record(
    "Title is app-specific",
    !!title && !/Lovable App|Vite App/i.test(title),
    title,
  );
  record(
    "Meta description present",
    !!description && !/Lovable Generated Project/i.test(description || ""),
    description?.slice(0, 60),
  );

  // 4. /network route loads
  const netResp = await page.goto(`${BASE}/network`, { waitUntil: "domcontentloaded" });
  record("/network responds 200", netResp?.status() === 200, `status=${netResp?.status()}`);
  await page.screenshot({ path: `${OUT_DIR}network.png` });

  // 5. Console errors during navigation
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" }).catch(() => {});
  record("No uncaught page errors on home", errors.length === 0, errors.join(" | "));

  await browser.close();

  const summary = {
    base: BASE,
    when: new Date().toISOString(),
    total: results.length,
    passed: results.filter((r) => r.pass).length,
    failed: results.filter((r) => !r.pass).length,
    results,
  };
  await writeFile(`${OUT_DIR}summary.json`, JSON.stringify(summary, null, 2));

  console.log(`\n${summary.passed}/${summary.total} passed`);
  process.exit(summary.failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
