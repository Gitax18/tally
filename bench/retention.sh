#!/usr/bin/env bash
# Phase 5: retention job timing and its effect on concurrent ingest. Run AFTER bench/query.sh,
# which leaves the 10M dataset (plus an empty ingest site) in tally_bench. Deletes rows.
#
#   bash bench/retention.sh [rps]     # default 400
set -euo pipefail
cd "$(dirname "$0")/.."
RPS=${1:-400}
OUT=bench/results/phase5
mkdir -p "$OUT"
JSON="$OUT/retention-ingest.jsonl"
rm -f "$JSON"
PORT=8093
BASE=http://127.0.0.1:$PORT
SECRET=bench-api-secret-0123456789abcdef0123456789
DB='postgres://tally:tally@127.0.0.1:5442/tally_bench?sslmode=disable'
BIN=$(mktemp -d)
PID=
trap '[ -n "$PID" ] && kill "$PID" 2>/dev/null; rm -rf "$BIN"' EXIT
go build -o "$BIN/server" ./cmd/server
go build -o "$BIN/loadgen" ./bench/loadgen
go build -o "$BIN/retention" ./bench/retention
HASH=$(printf 'bench-password\n' | "$BIN/server" hash-password)

echo "date: $(date -u +%FT%TZ)  commit: $(git rev-parse --short HEAD)"
docker compose exec -T postgres psql -U tally -d tally_bench -At < bench/sizes.sql
echo "== retention alone"
for days in 1 30; do
  for i in 1 2 3; do echo "alone run $i $("$BIN/retention" -db "$DB" -days "$days")"; done
done

start_server() {
  DATABASE_URL=$DB API_SECRET=$SECRET ADMIN_PASSWORD_HASH=$HASH PORT=$PORT LISTEN_HOST=127.0.0.1 \
    TRUST_PROXY=true GEOIP_DOWNLOAD=false LOG_LEVEL=warn "$BIN/server" > "$OUT/server-retention.log" 2>&1 &
  PID=$!
  for _ in $(seq 1 100); do curl -fs "$BASE/healthz" > /dev/null && break; sleep 0.1; done
}
load() { # label
  "$BIN/loadgen" -target "$BASE" -site ingestsite -secret "$SECRET" -db "$DB" -pid "$PID" \
    -steps "$RPS" -step 40s -label "$1" -out "$JSON" | tail -1
}
echo "== ingest at $RPS req/s for 40 s: baseline, then with a 30-day retention delete starting at 10 s"
for i in 1 2 3; do
  start_server; echo "baseline $i"; load "baseline$i"; kill -TERM "$PID"; wait "$PID" || true; PID=
  start_server
  ( sleep 12; echo "  delete $("$BIN/retention" -db "$DB" -days 30)" > "$BIN/del.txt" ) &
  DEL=$!
  echo "with delete $i"; load "delete$i"; wait "$DEL"; cat "$BIN/del.txt"
  kill -TERM "$PID"; wait "$PID" || true; PID=
done
