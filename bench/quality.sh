#!/usr/bin/env bash
# Phase 2: quality metrics. Needs the local Postgres (`make db`); the integration tests use the
# tally_test database and are skipped without TEST_DATABASE_URL.
#
#   bash bench/quality.sh [runs]      # default 3 runs of the Go suite
#
# Writes raw output to bench/results/phase2/ and prints a summary.
set -euo pipefail
cd "$(dirname "$0")/.."
RUNS=${1:-3}
OUT=bench/results/phase2
mkdir -p "$OUT"
export TEST_DATABASE_URL=${TEST_DATABASE_URL:-postgres://tally:tally@127.0.0.1:5442/tally_test?sslmode=disable}

echo "date: $(date -u +%FT%TZ)  commit: $(git rev-parse --short HEAD)"
echo "postgres: $(docker compose exec -T postgres psql -U tally -d tally -Atc 'show server_version')"
echo

# --- Go tests: race + coverage, -p 1 as the Makefile and CI do (tests share one database) ---
for i in $(seq 1 "$RUNS"); do
  start=$(python3 -c 'import time; print(time.time())')
  go test -race -count=1 -p 1 -cover -coverprofile="$OUT/cover.$i.out" -json ./... > "$OUT/gotest.$i.json" || true
  end=$(python3 -c 'import time; print(time.time())')
  python3 - "$OUT/gotest.$i.json" "$start" "$end" <<'EOF'
import json, sys, collections
f, start, end = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
c = collections.Counter(); top = collections.Counter()
for line in open(f):
    try: e = json.loads(line)
    except ValueError: continue
    if e.get("Test") and e.get("Action") in ("pass", "fail", "skip"):
        c[e["Action"]] += 1
        if "/" not in e["Test"]: top[e["Action"]] += 1
print(f"run wall={end-start:.1f}s  tests+subtests: pass={c['pass']} fail={c['fail']} skip={c['skip']}  "
      f"top-level: pass={top['pass']} fail={top['fail']} skip={top['skip']}")
EOF
done
echo

echo "per-package coverage (run 1):"
python3 - "$OUT/gotest.1.json" <<'EOF'
import json, sys, re
rows = {}
for line in open(sys.argv[1]):
    try: e = json.loads(line)
    except ValueError: continue
    out = e.get("Output", "")
    m = re.search(r"coverage: ([\d.]+)% of statements", out)
    if m: rows[e["Package"]] = float(m.group(1))
    elif "[no test files]" in out: rows.setdefault(e["Package"], None)
for p, v in sorted(rows.items(), key=lambda kv: (kv[1] is None, kv[1] if kv[1] is not None else 0)):
    print(f"  {p.replace('github.com/Gitax18/tally/', ''):30s} {'no tests' if v is None else f'{v:.1f}%'}")
EOF
echo "overall (statement-weighted over every package in the profile, run 1):"
go tool cover -func="$OUT/cover.1.out" | tail -1
echo

echo "library vs entrypoint coverage, per-package (run 1):"
python3 bench/coverage.py "$OUT/cover.1.out"
echo "cross-package coverage (-coverpkg=./...: a line counts if ANY package's tests run it):"
go test -race -count=1 -p 1 -coverpkg=./... -coverprofile="$OUT/cover.crosspkg.out" ./... > /dev/null 2>&1 || true
python3 bench/coverage.py "$OUT/cover.crosspkg.out"
echo

echo "warm-cache wall time, plain output (the CI command plus -cover):"
for i in $(seq 1 "$RUNS"); do
  s=$(python3 -c 'import time; print(time.time())')
  go test -race -count=1 -p 1 -cover ./... > /dev/null 2>&1 || true
  python3 -c "import time; print(f'  run $i: {time.time()-$s:.1f}s')"
done
echo

echo "skipped tests (run 1):"
jq -r 'select(.Action=="skip" and .Test) | "  \(.Package | sub("github.com/Gitax18/tally/";""))  \(.Test)"' "$OUT/gotest.1.json" || true
echo

# --- static analysis ---
echo "go vet:";        go vet ./... > "$OUT/vet.txt" 2>&1 && echo "  clean" || { echo "  FINDINGS"; cat "$OUT/vet.txt"; }
echo "golangci-lint $(golangci-lint version --short 2>/dev/null || golangci-lint --version | awk '{print $4}'):"
golangci-lint run ./... > "$OUT/golangci.txt" 2>&1 && echo "  clean (0 issues)" || { echo "  FINDINGS"; tail -20 "$OUT/golangci.txt"; }
echo

# --- web ---
cd web
echo "pnpm lint:";      pnpm -s lint      > "../$OUT/web-lint.txt" 2>&1      && echo "  clean" || { echo "  FAILED"; tail -20 "../$OUT/web-lint.txt"; }
echo "pnpm typecheck:"; pnpm -s typecheck > "../$OUT/web-typecheck.txt" 2>&1 && echo "  clean" || { echo "  FAILED"; tail -20 "../$OUT/web-typecheck.txt"; }
echo "pnpm test (vitest):"
pnpm -s test > "../$OUT/web-test.txt" 2>&1 || true
grep -E 'Tests|Test Files|Duration' "../$OUT/web-test.txt" | sed 's/^/  /'
