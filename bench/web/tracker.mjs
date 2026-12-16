// Does the tracker hold up the page? A small server serves a page that loads the real tracker
// script; the script response and the /e beacon can each be delayed by 3 s. Chromium (Playwright)
// loads the page and reports first contentful paint, DOMContentLoaded and load.
//   node bench/web/tracker.mjs <tracker.js file> [runs]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:http";

const require = createRequire(new URL("../../web/package.json", import.meta.url));
const { chromium } = require("@playwright/test");

const script = readFileSync(process.argv[2]);
const runs = Number(process.argv[3] ?? 10);
let mode = {};
let beacons = 0;

const server = createServer((req, res) => {
  const later = (ms, fn) => setTimeout(fn, ms);
  if (req.url === "/e") {
    beacons++;
    req.resume();
    later(mode.beaconDelay ?? 0, () => res.writeHead(202).end());
  } else if (req.url.startsWith("/s/")) {
    later(mode.scriptDelay ?? 0, () => res.writeHead(200, { "content-type": "text/javascript" }).end(script));
  } else {
    const tag = mode.tracker ? '<script defer src="/s/site.js"></script>' : "";
    res.writeHead(200, { "content-type": "text/html" }).end(`<!doctype html><title>t</title>${tag}<h1>Hello</h1>`);
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();

const median = (v) => {
  const s = [...v].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2;
};
const scenarios = [
  ["no tracker", {}],
  ["tracker", { tracker: true }],
  ["tracker, /e answers after 3 s", { tracker: true, beaconDelay: 3000 }],
  ["tracker, script arrives after 3 s", { tracker: true, scriptDelay: 3000 }],
];
console.log("scenario\truns\tfcp_ms\tdomcontentloaded_ms\tload_ms\tbeacons_received");
for (const [name, m] of scenarios) {
  mode = m;
  beacons = 0;
  const t = { fcp: [], dcl: [], load: [] };
  for (let i = 0; i < runs; i++) {
    const context = await browser.newContext();
    // The tracker ignores automated browsers; hide that for this measurement.
    await context.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length > 0);
    const v = await page.evaluate(() => {
      const n = performance.getEntriesByType("navigation")[0];
      return {
        fcp: performance.getEntriesByName("first-contentful-paint")[0].startTime,
        dcl: n.domContentLoadedEventStart,
        load: n.loadEventStart,
      };
    });
    await page.waitForTimeout(100);
    t.fcp.push(v.fcp);
    t.dcl.push(v.dcl);
    t.load.push(v.load);
    await context.close();
  }
  if (m.tracker && beacons < runs) throw new Error(`${name}: only ${beacons} beacons; the tracker did not run`);
  console.log([name, runs, ...["fcp", "dcl", "load"].map((k) => median(t[k]).toFixed(1)), beacons].join("\t"));
}
await browser.close();
server.closeAllConnections();
server.close();
