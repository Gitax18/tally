#!/usr/bin/env bash
# Phase 5: dashboard query latency and storage at several dataset sizes. Needs `make db` and
# tally_bench (bench/ingest.sh creates it). Empties tally_bench.
#
#   bash bench/query.sh [sizes] [runs]      # default "100000 1000000 10000000" 10
set -euo pipefail
cd "$(dirname "$0")/.."
SIZES=${1:-"100000 1000000 10000000"}
RUNS=${2:-10}
OUT=bench/results/phase5
mkdir -p "$OUT"
PORT=8093
SECRET=bench-api-secret-0123456789abcdef0123456789
DB='postgres://tally:tally@127.0.0.1:5442/tally_bench?sslmode=disable'
BIN=$(mktemp -d)
PID=
trap '[ -n "$PID" ] && kill "$PID" 2>/dev/null; rm -rf "$BIN"' EXIT
go build -o "$BIN/server" ./cmd/server
go build -o "$BIN/query" ./bench/query
HASH=$(printf 'bench-password\n' | "$BIN/server" hash-password)
psql_bench() { docker compose exec -T postgres psql -U tally -d tally_bench -v ON_ERROR_STOP=1 "$@"; }

echo "date: $(date -u +%FT%TZ)  commit: $(git rev-parse --short HEAD)"
psql_bench -Atc "select 'postgres ' || current_setting('server_version') || ', shared_buffers ' || current_setting('shared_buffers') || ', work_mem ' || current_setting('work_mem')"
for n in $SIZES; do
  echo
  echo "== dataset: $n events"
  s=$(date +%s)
  psql_bench -q -v events="$n" < bench/seed.sql > /dev/null
  echo "seeded in $(( $(date +%s) - s )) s"
  psql_bench < bench/sizes.sql | tee "$OUT/sizes-$n.txt"
  DATABASE_URL=$DB API_SECRET=$SECRET ADMIN_PASSWORD_HASH=$HASH PORT=$PORT LISTEN_HOST=127.0.0.1 \
    GEOIP_DOWNLOAD=false LOG_LEVEL=warn "$BIN/server" > "$OUT/server-$n.log" 2>&1 &
  PID=$!
  for _ in $(seq 1 100); do curl -fs "http://127.0.0.1:$PORT/healthz" > /dev/null && break; sleep 0.1; done
  "$BIN/query" -target "http://127.0.0.1:$PORT" -secret "$SECRET" -runs "$RUNS" | tee "$OUT/query-$n.tsv"
  kill -TERM "$PID"; wait "$PID" || true; PID=
done
