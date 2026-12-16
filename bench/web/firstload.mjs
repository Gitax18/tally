// First-load JavaScript per route: the <script src> files in the HTML the production server
// returns (excluding nomodule polyfills), with their size on disk and gzipped (level 9).
// Next 16's build output prints no sizes, so this measures them from what a browser would load.
//   node bench/web/firstload.mjs <base URL> <session cookie> <site id>
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const [base, cookie, site] = process.argv.slice(2);
const routes = ["/", "/login", "/sites", "/sites/new", `/sites/${site}`, `/sites/${site}/settings`];
const root = new URL("../../web/.next/", import.meta.url);

console.log("route\tstatus\tscripts\traw_bytes\tgzip_bytes");
for (const route of routes) {
  const headers = route === "/login" || route === "/" ? {} : { cookie: `tally_session=${cookie}` };
  const res = await fetch(base + route, { headers, redirect: "manual" });
  const html = await res.text();
  const srcs = new Set();
  for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) {
    const src = tag.match(/\ssrc="([^"]+)"/)?.[1];
    if (src && !/\snomodule/i.test(tag)) srcs.add(src.split("?")[0]);
  }
  let raw = 0;
  let gz = 0;
  for (const src of srcs) {
    const body = readFileSync(new URL(decodeURIComponent(src.replace(/^\/_next\//, "")), root));
    raw += body.length;
    gz += gzipSync(body, { level: 9 }).length;
  }
  console.log([route.replace(site, "[id]"), res.status, srcs.size, raw, gz].join("\t"));
}
