## Lines of code (tracked files, 1a13f66)

| Group | Files | Lines | Code (non-blank, non-comment) |
|---|---:|---:|---:|
| Go: production | 26 | 3845 | 3182 |
| Go: tests (+ testdb helper) | 18 | 1838 | 1637 |
| Go: tooling (seed, tracker build) | 3 | 311 | 279 |
| TypeScript: production (web/src) | 43 | 3417 | 3070 |
| TypeScript: tests (vitest + Playwright) | 4 | 287 | 253 |
| TS/JS: web config + scripts | 7 | 209 | 163 |
| JavaScript: tracker source (t.js) | 1 | 102 | 74 |
| JavaScript: examples (load.js) | 1 | 29 | 22 |
| SQL: migrations | 1 | 86 | 65 |
| SQL: scripts | 1 | 2 | 1 |
| CSS | 2 | 284 | 166 |

## Go packages and tests

| Metric | Value |
|---|---:|
| Go packages (`go list ./...`) | 22 |
| Packages with test files | 13 |
| Test files (`*_test.go`) | 17 |
| Top-level `func Test...` | 55 |
| `t.Run(` call sites (subtests, static count) | 3 |
| `func Benchmark...` | 0 |
| `func Fuzz...` | 0 |

Per package (test functions):

| Package | Test files | func Test |
|---|---:|---:|
| internal/api | 1 | 3 |
| internal/auth | 1 | 3 |
| internal/clientip | 1 | 2 |
| internal/config | 1 | 3 |
| internal/filter | 1 | 3 |
| internal/geo | 1 | 1 |
| internal/ingest | 4 | 17 |
| internal/ratelimit | 1 | 2 |
| internal/retention | 1 | 2 |
| internal/sites | 1 | 4 |
| internal/stats | 2 | 9 |
| internal/visitor | 1 | 3 |
| tracker | 1 | 3 |

## Web tests (static count of test()/it() calls)

| Suite | Files | test()/it() calls |
|---|---:|---:|
| vitest (web/src/**/*.test.ts) | 1 | 10 |
| Playwright (web/e2e/*.spec.ts) | 1 | 3 |

## HTTP endpoints (from internal/api/api.go Router)

| Kind | Route registrations |
|---|---:|
| Public (no auth: /healthz, /s/{id}.js GET+HEAD, /e POST+OPTIONS) | 5 |
| Private (/v1/*, Bearer API_SECRET) | 12 |

## Database schema (migrations/*.sql)

| Metric | Value |
|---|---:|
| Migration files | 1 |
| CREATE TABLE | 4 |
| CREATE INDEX (explicit) | 3 |
| PRIMARY KEY (implicit unique index each) | 4 |

## Tracker size

| Form | Bytes |
|---|---:|
| t.js (source) | 3417 |
| t.min.js (minified, with placeholders) | 1372 |
| t.min.js gzip -9 | 807 |

As served for one site (from the repo's own size test):

```
    tracker_test.go:35: tracker: 1372 bytes minified, 787 bytes gzipped
ok  	github.com/Gitax18/tally/tracker	0.301s
```

## Go binary size (cmd/server, darwin/arm64, go1.27.2)

| Build | Bytes | MiB |
|---|---:|---:|
| server | 19341106 | 18.4 |
| server-stripped | 13318882 | 12.7 |
| migrate | 15295218 | 14.6 |

Docker image: no Dockerfile in the repo (deployed with the Heroku Go buildpack), so not measured.
