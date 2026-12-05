// Captures the README screenshots from a running local stack with seeded data:
//
//   make db migrate seed run      # Go service on :8090 with the Demo site
//   make web-dev                  # or `pnpm build && pnpm start` with the same env
//   node scripts/screenshots.mjs  # writes ../docs/screenshots/*.png
//
// The full dashboard is also copied to the landing page (src/components/landing/dashboard.png).
// Run the seed shortly before, so the live visitor count is not zero.
//
// DASHBOARD_URL and ADMIN_PASSWORD default to the Makefile's development values.
import { copyFile, mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.DASHBOARD_URL ?? "http://127.0.0.1:3010";
const password = process.env.ADMIN_PASSWORD ?? "tally-dev-password";
const out = new URL("../../docs/screenshots/", import.meta.url).pathname;
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1280, height: 900 },
  deviceScaleFactor: 2,
});
await page.goto(`${base}/login`);
await page.getByLabel("Password").fill(password);
await page.getByRole("button", { name: "Sign in" }).click();
await page.getByRole("heading", { name: "Sites" }).waitFor();

const demo = page.getByRole("link", { name: /demo\.example/ });
const href = await demo.getAttribute("href");
await page.screenshot({ path: `${out}/sites.png` });

await page.goto(`${base}${href}?period=30d`);
await page.getByTestId("value-visitors").waitFor();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/dashboard.png`, fullPage: true });
await copyFile(
  `${out}/dashboard.png`,
  new URL("../src/components/landing/dashboard.png", import.meta.url).pathname,
);

await page.goto(`${base}${href}?period=30d&f=source:Hacker News&metric=pageviews`);
await page.getByTestId("value-visitors").waitFor();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/dashboard-filtered.png` });

await page.goto(`${base}${href}?period=30d`);
await page.getByTestId("panel-pages").getByRole("button", { name: "Details" }).click();
await page.getByRole("dialog").getByRole("button", { name: "/docs", exact: true }).waitFor();
await page.screenshot({ path: `${out}/details.png` });

await browser.close();
console.log(`screenshots in ${out}`);
