#!/usr/bin/env bash
# Phase 3: ingest load test. Needs the local Postgres (`make db`).
#
#   bash bench/ingest.sh [passes] [steps] [step-duration]
#   bash bench/ingest.sh 3 50,100,250,500,1000,2000 60s
#
# Each pass: empty the benchmark database (tally_bench), start a fresh server built from this
# commit, create one site (domain bench.example), run bench/loadgen through the steps, then
# SIGTERM the server. The server runs with TRUST_PROXY=true so each simulated visitor's
# X-Forwarded-For address gets its own rate-limit budget, and GEOIP_DOWNLOAD=false (no network).
set -euo pipefail
cd "$(dirname "$0")/.."
PASSES=${1:-3}
STEPS=${2:-50,100,250,500,1000,2000}
STEP=${3:-60s}
OUT=bench/results/phase3
mkdir -p "$OUT"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
JSON="$OUT/ingest-$STAMP.jsonl"

PORT=8091
BASE=http://127.0.0.1:$PORT
SECRET=bench-api-secret-0123456789abcdef0123456789
DB_ADMIN='postgres://tally:tally@127.0.0.1:5442/tally?sslmode=disable'
DB='postgres://tally:tally@127.0.0.1:5442/tally_bench?sslmode=disable'

BIN=$(mktemp -d)
trap 'rm -rf "$BIN"' EXIT
go build -o "$BIN/server" ./cmd/server
go build -o "$BIN/loadgen" ./bench/loadgen
HASH=$(printf 'bench-password\n' | "$BIN/server" hash-password)

psql_admin() { docker compose exec -T postgres psql -U tally -d tally -v ON_ERROR_STOP=1 -Atc "$1"; }
psql_bench() { docker compose exec -T postgres psql -U tally -d tally_bench -v ON_ERROR_STOP=1 -Atc "$1"; }
if [ -z "$(psql_admin "SELECT 1 FROM pg_database WHERE datname = 'tally_bench'")" ]; then
  psql_admin "CREATE DATABASE tally_bench"
fi
DATABASE_URL=$DB go run ./cmd/migrate up > /dev/null

echo "date: $(date -u +%FT%TZ)  commit: $(git rev-parse --short HEAD)  passes: $PASSES  steps: $STEPS x $STEP"
echo "postgres: $(psql_bench 'show server_version')  output: $JSON"

for pass in $(seq 1 "$PASSES"); do
  psql_bench "TRUNCATE events, sessions, salts, sites RESTART IDENTITY CASCADE" > /dev/null
  psql_bench "SELECT pg_stat_reset()" > /dev/null
  LOG="$OUT/server-$STAMP-pass$pass.log"
  DATABASE_URL=$DB API_SECRET=$SECRET ADMIN_PASSWORD_HASH=$HASH PORT=$PORT LISTEN_HOST=127.0.0.1 \
    TRUST_PROXY=true GEOIP_DOWNLOAD=false LOG_LEVEL=warn "$BIN/server" > "$LOG" 2>&1 &
  PID=$!
  for _ in $(seq 1 100); do curl -fs "$BASE/healthz" > /dev/null && break; sleep 0.1; done
  SITE=$(curl -fsS -X POST "$BASE/v1/sites" -H "Authorization: Bearer $SECRET" -H 'Content-Type: application/json' \
    -d '{"name":"bench","domain":"bench.example","timezone":"UTC"}' | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')
  sleep 5
  echo
  echo "== pass $pass  (server pid $PID, site $SITE, idle RSS $(( $(ps -o rss= -p $PID) / 1024 )) MiB)"
  "$BIN/loadgen" -target "$BASE" -site "$SITE" -secret "$SECRET" -db "$DB" -pid "$PID" \
    -steps "$STEPS" -step "$STEP" -engage "${ENGAGE:-0.1}" -label "pass$pass" -out "$JSON"
  kill -TERM "$PID"
  wait "$PID" || echo "server exited with $?"
done
