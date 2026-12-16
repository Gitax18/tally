#!/usr/bin/env bash
# Phase 3 extras: rate-limit check and goroutine counts. Needs `make db` and tally_bench
# (created by bench/ingest.sh).
#
#   bash bench/extras.sh [runs]
#
# Rate limit: one IP sends 100 req/s for 30 s. The limiter allows a burst of 30 and refills
# 3 per second, so about 30 + 3*30 = 120 requests should get 202 and the rest 429.
#
# Goroutines: the server is started with GOTRACEBACK=all and sent SIGQUIT, which makes the Go
# runtime print every goroutine's stack and exit. Counting "goroutine N [" headers gives the
# goroutine count without changing the code. Done at idle, and 20 s into a 2000 req/s load.
# "goroutine 0" lines are OS threads' scheduler stacks, not goroutines, and are not counted.
# "app" excludes the Go runtime's own goroutines (GC workers, finalizer, scavenger, ...).
set -euo pipefail
cd "$(dirname "$0")/.."
RUNS=${1:-3}
OUT=bench/results/phase3
mkdir -p "$OUT"
PORT=8091
BASE=http://127.0.0.1:$PORT
SECRET=bench-api-secret-0123456789abcdef0123456789
DB='postgres://tally:tally@127.0.0.1:5442/tally_bench?sslmode=disable'
BIN=$(mktemp -d)
trap 'rm -rf "$BIN"' EXIT
go build -o "$BIN/server" ./cmd/server
go build -o "$BIN/loadgen" ./bench/loadgen
HASH=$(printf 'bench-password\n' | "$BIN/server" hash-password)

start_server() { # $1 = log file; sets PID and SITE
  docker compose exec -T postgres psql -U tally -d tally_bench -Atc "TRUNCATE events, sessions, salts, sites RESTART IDENTITY CASCADE" > /dev/null
  DATABASE_URL=$DB API_SECRET=$SECRET ADMIN_PASSWORD_HASH=$HASH PORT=$PORT LISTEN_HOST=127.0.0.1 \
    TRUST_PROXY=true GEOIP_DOWNLOAD=false LOG_LEVEL=warn GOTRACEBACK=all "$BIN/server" > "$1" 2>&1 &
  PID=$!
  for _ in $(seq 1 100); do curl -fs "$BASE/healthz" > /dev/null && break; sleep 0.1; done
  SITE=$(curl -fsS -X POST "$BASE/v1/sites" -H "Authorization: Bearer $SECRET" -H 'Content-Type: application/json' \
    -d '{"name":"bench","domain":"bench.example","timezone":"UTC"}' | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')
}

count() { # dump file -> "total=N app=M"
  local total app
  total=$(grep -cE '^goroutine [1-9][0-9]* ' "$1" || true)
  app=$(grep -E '^goroutine [1-9][0-9]* ' "$1" | grep -cvE '\[(GC |force gc|finalizer|cleanup wait|GOMAXPROCS|select, locked to thread)' || true)
  echo "total=$total app=$app"
}

echo "date: $(date -u +%FT%TZ)  commit: $(git rev-parse --short HEAD)"
echo
if [ "${SKIP_RATELIMIT:-}" != 1 ]; then
echo "== rate limit: one IP, 100 req/s for 30 s ($RUNS runs)"
for i in $(seq 1 "$RUNS"); do
  start_server "$OUT/extras-ratelimit-$i.log"
  "$BIN/loadgen" -target "$BASE" -site "$SITE" -secret "$SECRET" -db "$DB" -pid "$PID" \
    -same-ip -steps 100 -step 30s -label "ratelimit$i" -out "$OUT/extras-ratelimit.jsonl" | tail -1
  kill -TERM "$PID"; wait "$PID" || true
done
fi

echo
echo "== goroutines ($RUNS runs each)"
for i in $(seq 1 "$RUNS"); do
  start_server "$OUT/extras-goroutines-idle-$i.log"
  sleep 5
  kill -QUIT "$PID"; wait "$PID" || true
  idle=$(count "$OUT/extras-goroutines-idle-$i.log")

  start_server "$OUT/extras-goroutines-load-$i.log"
  "$BIN/loadgen" -target "$BASE" -site "$SITE" -secret "$SECRET" -db "$DB" -pid "$PID" \
    -steps 2000 -step 40s -label "goroutines$i" > /dev/null 2>&1 &
  LG=$!
  sleep 20
  kill -QUIT "$PID"; wait "$PID" || true
  kill "$LG" 2>/dev/null; wait "$LG" 2>/dev/null || true
  load=$(count "$OUT/extras-goroutines-load-$i.log")
  echo "run $i: idle: $idle   at 2000 req/s: $load"
done
