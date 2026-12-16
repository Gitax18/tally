#!/usr/bin/env bash
# Phase 1: static facts about the repository. Reads only tracked files (git ls-files),
# so untracked or ignored files (node_modules, .next, build output) are never counted.
#
#   bash bench/static.sh            # prints Markdown tables
#
# Line counting: "lines" = physical lines; "code" = lines that are not blank and not
# comment-only (a trimmed line starting with //, /*, *, */, -- or {/*). This is a simple
# heuristic, not a parser: a comment inside a multi-line string would be miscounted.
set -euo pipefail
cd "$(dirname "$0")/.."

count() { # files on stdin -> "files lines code"
  local files=() f
  while IFS= read -r f; do [ -n "$f" ] && files+=("$f"); done
  if [ ${#files[@]} -eq 0 ]; then echo "0 0 0"; return; fi
  awk -v n=${#files[@]} '
    { total++; t=$0; gsub(/^[ \t]+|[ \t]+$/, "", t)
      if (t == "") next
      if (t ~ /^(\/\/|\/\*|\*|\*\/|--|\{\/\*)/) next
      code++ }
    END { printf "%d %d %d\n", n, total, code }' "${files[@]}"
}

sumgrep() { # pattern, then files on stdin -> total matching lines (0 when none)
  local pat=$1; xargs grep -hcE "$pat" 2>/dev/null | awk '{s+=$1} END {print s+0}' || true
}

row() { # label, then a grep -E filter over git ls-files, optional exclude
  local label=$1 include=$2 exclude=${3:-'^$'}
  read -r f l c < <(git ls-files | grep -E "$include" | grep -vE "$exclude" | count)
  printf '| %s | %d | %d | %d |\n' "$label" "$f" "$l" "$c"
}

echo "## Lines of code (tracked files, $(git rev-parse --short HEAD))"
echo
echo "| Group | Files | Lines | Code (non-blank, non-comment) |"
echo "|---|---:|---:|---:|"
# Go: production = cmd/, internal/ (minus the testdb helper), tracker/tracker.go, migrations/*.go
row "Go: production"           '^(cmd|internal|migrations)/.*\.go$|^tracker/tracker\.go$' '_test\.go$|^internal/testdb/'
row "Go: tests (+ testdb helper)" '_test\.go$|^internal/testdb/.*\.go$'
row "Go: tooling (seed, tracker build)" '^(tools|tracker/gen|tracker/minify)/.*\.go$' '_test\.go$'
row "TypeScript: production (web/src)" '^web/src/.*\.(ts|tsx)$' '\.test\.tsx?$|^web/src/test/'
row "TypeScript: tests (vitest + Playwright)" '^web/src/.*\.test\.tsx?$|^web/src/test/|^web/e2e/.*\.(ts|mjs)$'
row "TS/JS: web config + scripts" '^web/[^/]+\.(ts|mjs)$|^web/scripts/'
row "JavaScript: tracker source (t.js)" '^tracker/t\.js$'
row "JavaScript: examples (load.js)" '^examples/.*\.js$'
row "SQL: migrations" '^migrations/.*\.sql$'
row "SQL: scripts" '^scripts/.*\.sql$'
row "CSS" '\.css$'
echo

echo "## Go packages and tests"
echo
pkgs=$(go list ./... | wc -l | tr -d ' ')
pkgs_with_tests=$(go list -f '{{if or .TestGoFiles .XTestGoFiles}}{{.ImportPath}}{{end}}' ./... | grep -c . || true)
test_files=$(git ls-files '*_test.go' | wc -l | tr -d ' ')
test_funcs=$(git ls-files '*_test.go' | sumgrep '^func Test[A-Z_0-9]')
bench_funcs=$(git ls-files '*_test.go' | sumgrep '^func Benchmark')
fuzz_funcs=$(git ls-files '*_test.go' | sumgrep '^func Fuzz')
subtests=$(git ls-files '*_test.go' | xargs grep -hoE '\bt\.Run\(' | wc -l | tr -d ' ')
echo "| Metric | Value |"
echo "|---|---:|"
echo "| Go packages (\`go list ./...\`) | $pkgs |"
echo "| Packages with test files | $pkgs_with_tests |"
echo "| Test files (\`*_test.go\`) | $test_files |"
echo "| Top-level \`func Test...\` | $test_funcs |"
echo "| \`t.Run(\` call sites (subtests, static count) | $subtests |"
echo "| \`func Benchmark...\` | $bench_funcs |"
echo "| \`func Fuzz...\` | $fuzz_funcs |"
echo
echo "Per package (test functions):"
echo
echo "| Package | Test files | func Test |"
echo "|---|---:|---:|"
for d in $(git ls-files '*_test.go' | xargs -n1 dirname | sort -u); do
  nf=$(git ls-files "$d/*_test.go" | wc -l | tr -d ' ')
  nt=$(git ls-files "$d/*_test.go" | sumgrep '^func Test')
  echo "| $d | $nf | $nt |"
done
echo

echo "## Web tests (static count of test()/it() calls)"
echo
vt=$(git ls-files 'web/src/*.test.ts' 'web/src/*.test.tsx' | xargs grep -hoE '^\s*(it|test)(\.each\([^)]*\))?\(' | wc -l | tr -d ' ')
pw=$(git ls-files 'web/e2e/*.spec.ts' | xargs grep -hoE '^\s*test\(' | wc -l | tr -d ' ')
echo "| Suite | Files | test()/it() calls |"
echo "|---|---:|---:|"
echo "| vitest (web/src/**/*.test.ts) | $(git ls-files 'web/src/*.test.ts' 'web/src/*.test.tsx' | wc -l | tr -d ' ') | $vt |"
echo "| Playwright (web/e2e/*.spec.ts) | $(git ls-files 'web/e2e/*.spec.ts' | wc -l | tr -d ' ') | $pw |"
echo

echo "## HTTP endpoints (from internal/api/api.go Router)"
echo
public=$(sed -n '/^func Router/,/r.Route("\/v1"/p' internal/api/api.go | grep -cE '^\s*r\.(Get|Post|Put|Patch|Delete|Head|Options)\(')
private=$(sed -n '/r.Route("\/v1"/,/^\s*})/p' internal/api/api.go | grep -cE '^\s*v1\.(Get|Post|Put|Patch|Delete|Method)\(')
echo "| Kind | Route registrations |"
echo "|---|---:|"
echo "| Public (no auth: /healthz, /s/{id}.js GET+HEAD, /e POST+OPTIONS) | $public |"
echo "| Private (/v1/*, Bearer API_SECRET) | $private |"
echo

echo "## Database schema (migrations/*.sql)"
echo
echo "| Metric | Value |"
echo "|---|---:|"
echo "| Migration files | $(git ls-files 'migrations/*.sql' | wc -l | tr -d ' ') |"
echo "| CREATE TABLE | $(git ls-files 'migrations/*.sql' | sumgrep '^\s*CREATE TABLE') |"
echo "| CREATE INDEX (explicit) | $(git ls-files 'migrations/*.sql' | sumgrep '^\s*CREATE (UNIQUE )?INDEX') |"
echo "| PRIMARY KEY (implicit unique index each) | $(git ls-files 'migrations/*.sql' | sumgrep 'PRIMARY KEY') |"
echo

echo "## Tracker size"
echo
raw=$(wc -c < tracker/t.js | tr -d ' ')
min=$(wc -c < tracker/t.min.js | tr -d ' ')
gz=$(gzip -9 -c tracker/t.min.js | wc -c | tr -d ' ')
echo "| Form | Bytes |"
echo "|---|---:|"
echo "| t.js (source) | $raw |"
echo "| t.min.js (minified, with placeholders) | $min |"
echo "| t.min.js gzip -9 | $gz |"
echo
echo "As served for one site (from the repo's own size test):"
echo
echo '```'
go test -count=1 -run 'TestScriptUnder1KBGzipped' -v ./tracker 2>&1 | grep -E 'tracker:|ok|FAIL'
echo '```'
echo

echo "## Go binary size (cmd/server, $(go env GOOS)/$(go env GOARCH), $(go version | awk '{print $3}'))"
echo
tmp=$(mktemp -d)
go build -o "$tmp/server" ./cmd/server
CGO_ENABLED=0 go build -trimpath -ldflags='-s -w' -o "$tmp/server-stripped" ./cmd/server
go build -o "$tmp/migrate" ./cmd/migrate
echo "| Build | Bytes | MiB |"
echo "|---|---:|---:|"
for b in server server-stripped migrate; do
  s=$(wc -c < "$tmp/$b" | tr -d ' ')
  printf '| %s | %d | %.1f |\n' "$b" "$s" "$(echo "$s/1048576" | bc -l)"
done
rm -rf "$tmp"
echo
echo "Docker image: no Dockerfile in the repo (deployed with the Heroku Go buildpack), so not measured."
