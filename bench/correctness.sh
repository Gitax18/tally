#!/usr/bin/env bash
# Phase 4: correctness under stress. Needs `make db` and tally_bench (bench/ingest.sh creates it).
#
#   bash bench/correctness.sh [runs]
#
# Shutdown scenarios (real server binary, SIGTERM while still sending):
#   A  1000 pageviews/s; SIGTERM after 10 s, default SHUTDOWN_TIMEOUT (25 s)
#   B  1500 pageviews/s; SIGTERM once the queue holds >= 8000 events (limit 10,000), default timeout
#   C  as B, but SHUTDOWN_TIMEOUT=5s, too short to drain: expected loss, which must be accounted for
# Restart: 2000 visitors, server restarted between their first and second pageview.
# Midnight rollover, visitor IDs and hash collisions: go test -tags bench ./bench/correctness
set -euo pipefail
cd "$(dirname "$0")/.."
RUNS=${1:-3}
OUT=bench/results/phase4
mkdir -p "$OUT"
DB='postgres://tally:tally@127.0.0.1:5442/tally_bench?sslmode=disable'
BIN=$(mktemp -d)
trap 'rm -rf "$BIN"' EXIT
go build -o "$BIN/server" ./cmd/server
go build -o "$BIN/shutdown" ./bench/shutdown
HASH=$(printf 'bench-password\n' | "$BIN/server" hash-password)
echo "date: $(date -u +%FT%TZ)  commit: $(git rev-parse --short HEAD)"
sd() { "$BIN/shutdown" -server "$BIN/server" -db "$DB" -hash "$HASH" "$@"; }
for i in $(seq 1 "$RUNS"); do
  echo "A$i $(sd -mode shutdown -after 10s -log "$OUT/server-A$i.log")"
  echo "B$i $(sd -mode shutdown -rps 1500 -queue 8000 -log "$OUT/server-B$i.log")"
  echo "C$i $(sd -mode shutdown -rps 1500 -queue 8000 -timeout 5s -log "$OUT/server-C$i.log")"
  echo "R$i $(sd -mode restart -visitors 2000 -log "$OUT/server-R$i.log")"
done
TEST_DATABASE_URL=$DB go test -tags bench -count=1 -v ./bench/correctness 2>&1 | grep -vE '^=== RUN'
