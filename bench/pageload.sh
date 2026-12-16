#!/usr/bin/env bash
# Phase 5: per-request times when a 12-month dashboard page load sends its 15 requests at once,
# compared with the web client's 15 s timeout (web/src/lib/api.ts). Empties tally_bench.
#
#   bash bench/pageload.sh [events] [runs]     # default 10000000 3 (plus one warm-up)
set -euo pipefail
cd "$(dirname "$0")/.."
N=${1:-10000000}
RUNS=${2:-3}
PORT=8093
SECRET=bench-api-secret-0123456789abcdef0123456789
DB='postgres://tally:tally@127.0.0.1:5442/tally_bench?sslmode=disable'
BIN=$(mktemp -d)
PID=
trap '[ -n "$PID" ] && kill "$PID" 2>/dev/null; rm -rf "$BIN"' EXIT
go build -o "$BIN/server" ./cmd/server
HASH=$(printf 'bench-password\n' | "$BIN/server" hash-password)
docker compose exec -T postgres psql -U tally -d tally_bench -q -v events="$N" < bench/seed.sql > /dev/null
DATABASE_URL=$DB API_SECRET=$SECRET ADMIN_PASSWORD_HASH=$HASH PORT=$PORT LISTEN_HOST=127.0.0.1 \
  GEOIP_DOWNLOAD=false LOG_LEVEL=warn "$BIN/server" > "$BIN/server.log" 2>&1 &
PID=$!
for _ in $(seq 1 100); do curl -fs "http://127.0.0.1:$PORT/healthz" > /dev/null && break; sleep 0.1; done
base="http://127.0.0.1:$PORT/v1/sites/seedsite01"
reqs="summary?period=12mo timeseries?period=12mo realtime"
for d in source referrer utm_source utm_medium utm_campaign page entry_page exit_page country browser os device; do
  reqs="$reqs breakdown?period=12mo&dimension=$d&limit=10"
done
echo "date: $(date -u +%FT%TZ)  commit: $(git rev-parse --short HEAD)  events: $N"
for run in $(seq 0 "$RUNS"); do
  waits=""
  for r in $reqs; do
    curl -s -o /dev/null -w "$run %{http_code} %{time_total} $r\n" -H "Authorization: Bearer $SECRET" "$base/$r" >> "$BIN/times" &
    waits="$waits $!"
  done
  wait $waits
done
for run in $(seq 1 "$RUNS"); do # run 0 is the warm-up
  awk -v r="$run" '$1 == r { n++; if ($2 != 200) bad++; if ($3 > 15) over++; if ($3 > max) { max = $3; slow = $4 } }
    END { printf "run %d: %d requests, %d not 200, %d over 15 s, slowest %.1f s (%s)\n", r, n, bad, over, max, slow }' "$BIN/times"
done
echo; echo "per request, run 1 (s):"; awk '$1 == 1 { printf "  %6.1f  %s\n", $3, $4 }' "$BIN/times" | sort -rn
