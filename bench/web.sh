#!/usr/bin/env bash
# Phase 6: dashboard build size, first-load JS, Lighthouse, and tracker overhead. Needs `make db`,
# tally_bench (bench/ingest.sh creates it; it is emptied and seeded with 100K events), pnpm
# dependencies in web/, Playwright's Chromium, and Google Chrome for Lighthouse.
#
#   bash bench/web.sh [lighthouse-runs]     # default 3
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
RUNS=${1:-3}
OUT=$ROOT/bench/results/phase6
mkdir -p "$OUT/lighthouse"
export API_URL=http://127.0.0.1:8093
export API_SECRET=bench-api-secret-0123456789abcdef0123456789
export SESSION_SECRET=bench-session-secret-0123456789abcdef
export LANDING_PAGE=true NEXT_TELEMETRY_DISABLED=1
DB='postgres://tally:tally@127.0.0.1:5442/tally_bench?sslmode=disable'
BIN=$(mktemp -d)
API= WEB=
trap '[ -n "$API" ] && kill "$API" 2>/dev/null; [ -n "$WEB" ] && kill "$WEB" 2>/dev/null; rm -rf "$BIN"' EXIT

echo "date: $(date -u +%FT%TZ)  commit: $(git rev-parse --short HEAD)"
go build -o "$BIN/server" ./cmd/server
HASH=$(printf 'bench-password\n' | "$BIN/server" hash-password)
docker compose exec -T postgres psql -U tally -d tally_bench -q -v events=100000 < bench/seed.sql > /dev/null
DATABASE_URL=$DB ADMIN_PASSWORD_HASH=$HASH PORT=8093 LISTEN_HOST=127.0.0.1 GEOIP_DOWNLOAD=false LOG_LEVEL=warn \
  "$BIN/server" > "$BIN/api.log" 2>&1 &
API=$!
for _ in $(seq 1 100); do curl -fs "$API_URL/healthz" > /dev/null && break; sleep 0.1; done

echo; echo "== production build"
(cd web && pnpm -s build) > "$OUT/build.txt" 2>&1
grep -E 'Next\.js|Compiled|○|ƒ|├|└|┌' "$OUT/build.txt" || tail -20 "$OUT/build.txt"
echo ".next/static: $(find web/.next/static -type f -name '*.js' | wc -l | tr -d ' ') JS files, $(find web/.next/static -type f -name '*.js' -exec cat {} + | wc -c | tr -d ' ') bytes; all static assets $(find web/.next/static -type f -exec cat {} + | wc -c | tr -d ' ') bytes"
(cd web && exec ./node_modules/.bin/next start --hostname 127.0.0.1 --port 3010) > "$BIN/web.log" 2>&1 &
WEB=$!
for _ in $(seq 1 100); do curl -fs http://127.0.0.1:3010/login > /dev/null && break; sleep 0.2; done
COOKIE=$(cd web && node --input-type=module -e '
  import { SignJWT } from "jose";
  const now = Math.floor(Date.now() / 1000);
  console.log(await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setIssuer("tally-dashboard").setSubject("admin")
    .setIssuedAt(now).setExpirationTime(now + 3600).sign(new TextEncoder().encode(process.env.SESSION_SECRET)));')

echo; echo "== first-load JavaScript"
node bench/web/firstload.mjs http://127.0.0.1:3010 "$COOKIE" seedsite01 | tee "$OUT/firstload.tsv"

echo; echo "== tracker"
# The test page is on 127.0.0.1, which the tracker ignores unless the site is a local one, so
# switch on the script's "local site" argument (what the server sends for a localhost site).
curl -fsS "$API_URL/s/seedsite01.js" | sed 's/"seedsite01","0")/"seedsite01","1")/' > "$BIN/tracker.js"
grep -q '"seedsite01","1")' "$BIN/tracker.js"
node bench/web/tracker.mjs "$BIN/tracker.js" 10 | tee "$OUT/tracker.tsv"

echo; echo "== Lighthouse performance ($RUNS runs each)"
if [ -d "/Applications/Google Chrome.app" ]; then
  for page in "landing /" "dashboard /sites/seedsite01?period=30d"; do
    set -- $page
    for preset in mobile desktop; do
      for i in $(seq 1 "$RUNS"); do
        args=(--quiet --only-categories=performance --output=json "--output-path=$OUT/lighthouse/$1-$preset-$i.json"
          "--chrome-flags=--headless=new")
        [ "$preset" = desktop ] && args+=(--preset=desktop)
        [ "$1" = dashboard ] && args+=("--extra-headers={\"Cookie\":\"tally_session=$COOKIE\"}")
        (cd "$BIN" && pnpm dlx lighthouse@13 "http://127.0.0.1:3010$2" "${args[@]}") > "$BIN/lh.log" 2>&1 || { tail -5 "$BIN/lh.log"; exit 1; }
      done
      python3 - "$OUT/lighthouse" "$1" "$preset" <<'PY'
import glob, json, statistics as st, sys
d, page, preset = sys.argv[1:]
rs = [json.load(open(f)) for f in sorted(glob.glob(f"{d}/{page}-{preset}-*.json"))]
def med(f): v = [f(r) for r in rs]; return f"{st.median(v):.0f} ({min(v):.0f}-{max(v):.0f})"
a = lambda k: lambda r: r["audits"][k]["numericValue"]
print(f"{page:9s} {preset:7s} lighthouse {rs[0]['lighthouseVersion']}  score {med(lambda r: 100*r['categories']['performance']['score'])}"
      f"  FCP ms {med(a('first-contentful-paint'))}  LCP ms {med(a('largest-contentful-paint'))}  TBT ms {med(a('total-blocking-time'))}"
      f"  final url {rs[0]['finalDisplayedUrl']}")
PY
    done
  done
else
  echo "skipped: no Google Chrome"
fi
