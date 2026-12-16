# Tally benchmark results

All numbers are from **one local machine**, not production. They describe this code on this
laptop; they are not a capacity guarantee for the deployed service.

## Environment

| Item | Value |
|---|---|
| Machine | Apple M5, 10 cores (10 logical), 16 GiB RAM (`sysctl hw.memsize` = 17179869184) |
| OS | macOS 26.6 (build 25G72) |
| Go | go1.27.2 darwin/arm64 |
| Node / pnpm | v24.21.0 / 12.10.1 |
| Postgres | not used in Phase 1 (later phases: `postgres:17` from docker-compose.yml) |
| Commit | `1a13f66` (main) |

---

## Phase 1: static facts

- **Date:** 2026-12-15 (UTC)
- **Command:** `bash bench/static.sh` (raw output: `bench/results/phase1-static.md`)
- **Runs:** these are counts, not timings, so they are deterministic. One run is enough, and a
  rerun at the same commit gives the same numbers.
- **Scope:** tracked files only (`git ls-files`), so `node_modules`, `.next` and build output are
  never counted.

### Lines of code

"Code" excludes blank lines and comment-only lines (simple heuristic, see the script header).

| Group | Files | Lines | Code |
|---|---:|---:|---:|
| Go: production (`cmd/`, `internal/`, `tracker/tracker.go`, `migrations/*.go`) | 26 | 3,845 | 3,182 |
| Go: tests (`*_test.go` + `internal/testdb`) | 18 | 1,838 | 1,637 |
| Go: tooling (`tools/seed`, tracker build) | 3 | 311 | 279 |
| TypeScript: production (`web/src`) | 43 | 3,417 | 3,070 |
| TypeScript: tests (vitest + Playwright) | 4 | 287 | 253 |
| TS/JS: web config + scripts | 7 | 209 | 163 |
| JavaScript: tracker source (`tracker/t.js`) | 1 | 102 | 74 |
| SQL: migrations | 1 | 86 | 65 |
| CSS | 2 | 284 | 166 |

Go test-to-production ratio (code lines): 1,637 / 3,182 = **0.51**.

### Packages and tests

| Metric | Value | Source |
|---|---:|---|
| Go packages | 22 | `go list ./...` |
| Go packages with tests | 13 | `go list -f '{{.TestGoFiles}}'` |
| Go test files | 17 | `git ls-files '*_test.go'` |
| Go `func Test…` | 55 | grep, matches per-package sum |
| Go benchmarks / fuzz tests | 0 / 0 | grep |
| vitest tests | 10 | `pnpm exec vitest list` (confirms grep) |
| Playwright tests | 3 | `pnpm exec playwright test --list` (confirms grep) |

Go test functions per package: ingest 17, stats 9, sites 4, api 3, auth 3, config 3, filter 3,
visitor 3, tracker 3, clientip 2, ratelimit 2, retention 2, geo 1.

Note: test **functions** are counted here. How many pass, and how many need the database, is
measured in Phase 2.

### HTTP API surface (`internal/api/api.go`)

| Kind | Routes | What |
|---|---:|---|
| Public | 5 | `GET /healthz`, `GET`+`HEAD /s/{id}.js`, `POST`+`OPTIONS /e` |
| Private (`/v1`, `Authorization: Bearer API_SECRET`) | 12 | login, usage, timezones, sites CRUD (5), summary, timeseries, breakdown, realtime |

Counted as route registrations (method + path). Counted by distinct path instead: 3 public, 9 private.

### Database schema (`migrations/00001_init.sql`)

| Metric | Value |
|---|---:|
| Migrations | 1 |
| Tables | 4 (`sites`, `salts`, `sessions`, `events`) |
| Explicit indexes | 3 (`sessions_site_started_idx`, `sessions_site_visitor_seen_idx`, `events_site_ts_idx`) |
| Primary-key indexes | 4 |

### Tracker size

| Form | Bytes |
|---|---:|
| `t.js` source | 3,417 |
| `t.min.js` minified | 1,372 |
| **Served to the browser** (site ID filled in, Go `gzip.BestCompression`, the same code path as `internal/ingest/handler.go`) | **787** |
| `gzip -9` of the file (CLI; includes a filename header) | 807 |

The budget is 1,024 bytes gzipped, enforced by `TestScriptUnder1KBGzipped` in
`tracker/tracker_test.go`. 787 bytes is 77% of the budget.

### Binary size (`cmd/server`, darwin/arm64)

| Build | Bytes | MiB |
|---|---:|---:|
| `go build` (default) | 19,341,106 | 18.4 |
| `CGO_ENABLED=0 -trimpath -ldflags='-s -w'` (stripped) | 13,318,882 | 12.7 |
| `cmd/migrate` (default) | 15,295,218 | 14.6 |

The size of a linux/amd64 build (Heroku) will differ a little. **Docker image:** there is no
Dockerfile in the repo (it deploys with the Heroku Go buildpack), so there is no image to measure.

---

## Phase 2: quality metrics

- **Date:** 2026-12-15 (UTC), commit `1a13f66`
- **Postgres:** 17.11 (`postgres:17` image, docker-compose, OrbStack / Docker 29.4.0), database `tally_test`
- **Command:** `bash bench/quality.sh 3` (raw output: `bench/results/phase2-quality.txt`, `bench/results/phase2/`)
- Integration tests ran against the real database: `TEST_DATABASE_URL` was set, and **0 tests were skipped**.

### Go tests: `go test -race -count=1 -p 1 -cover ./...`

| Metric | Value |
|---|---:|
| Top-level tests passed | **55 / 55** (0 failed, 0 skipped) |
| Including subtests (table cases) | **92 / 92** |
| Runs | 3 + 3; every run passed |
| Wall time, warm build cache (3 runs) | median **32.1 s**, range 32.1–34.4 s |
| Wall time with `-json -coverprofile` (3 runs) | 149.4 s (first run, cold race build), 46.2 s, 42.6 s |
| Slowest package | `internal/auth`, 13.4 s (two password-hashing tests, slow under `-race`) |

`-p 1` is required: integration tests truncate one shared database (see `internal/testdb`). CI
uses the same flag.

### Coverage (statement-weighted, identical across the 3 runs)

| Scope | Covered / statements | % |
|---|---:|---:|
| Whole module, per-package (`go tool cover -func` total) | 1,003 / 1,647 | **60.9%** |
| Library code only (`internal/` + `tracker`), per-package | 1,003 / 1,358 | **73.9%** |
| Library code, cross-package (`-coverpkg=./...`) | 1,070 / 1,358 | **78.8%** |
| Whole module, cross-package | 1,088 / 1,647 | 66.1% |
| Entrypoints + tooling (`cmd/`, `tools/seed`, `tracker/gen`, `tracker/minify`, `internal/testdb`) | 0 / 289 | 0% |

"Per-package" (Go's default) credits a package only for its own tests. "Cross-package" also counts
lines that other packages' tests run; for example, the `api` tests run all of `httpx`. The totals
come from `bench/coverage.py` and were cross-checked against `go tool cover`, which gives 60.9% and
66.1% as well.

Per package (Go default): filter 96.0, tracker 94.7, ratelimit 93.3, stats 91.3, visitor 89.8,
ingest 84.4, auth 83.7, clientip 82.8, api 82.3, config 76.1, sites 68.3, retention 64.3,
geo 10.0, httpx 0 (no own tests; 100% of its helpers run cross-package), db 0 (no own tests).

**Least covered library code.** These functions are never run by *any* test, even counting cross-package:
- `geo`: `Open`, `FromBytes`, `DownloadInBackground`, `download`. These need a MaxMind database; only the "unknown" path is tested.
- `ingest.Worker.sweep`: evicts timed-out visits from the in-memory session map.
- `retention.Job.Run`: the daily scheduler loop. `Once`, which does the actual deletion, is tested.
- `sites`: `Refresh`, `RunRefresh`, `TouchLastEvent`.
- `db`: `MigrateDown`, `Status`.

### Static analysis and web checks

| Check | Result |
|---|---|
| `go vet ./...` | clean |
| `golangci-lint run ./...` (v2.14.0; standard + bodyclose, errorlint, gosec, misspell, noctx, unconvert; gofmt/goimports) | **0 issues** |
| `pnpm lint` (ESLint 9, eslint-config-next) | clean |
| `pnpm typecheck` (`tsc --noEmit`, TS 6.0.3) | clean |
| `pnpm test` (vitest) | **10 / 10** passed, 1 file, 180 ms |
| Playwright e2e | not run in this phase (needs the built app + browser; CI runs it) |

### Which behaviors have tests

| Behavior | Test(s) | What is asserted |
|---|---|---|
| Rate limiting | `ratelimit.TestThirtyPerTenSeconds`, `ingest.TestEventRateLimit` | 30 requests pass, the 31st gets **429**; other IPs have their own budget; one token refills every 10s/30; the `RateLimited` counter = 1 |
| Bot filtering | `ingest.TestIsBot` | Googlebot, headless Chrome, curl, python-requests and an empty UA are bots; 4 real browsers are not |
| Visitor hashing | `visitor.TestHashIsStableForTheSameInputs`, `TestHashChangesWithEachInput`, `TestDailySaltStableWithinADayAndChangesAcrossDays` | same inputs give the same ID; changing salt, site, IP or UA changes it; the salt is stable within a UTC day and changes across days |
| Visit across midnight | `ingest.TestVisitContinuesAcrossTheSaltChange` | pageviews at 23:55 and 00:05 UTC (new salt, new visitor ID) stay **one** visit with 3 pageviews |
| 30-min session timeout | `ingest.TestSessionBoundaryIsThirtyMinutes` | exactly 30 min later is the same visit; 30 min + 1 s starts a new one |
| Restart recovery | `ingest.TestVisitIsFoundInTheDatabaseAfterARestart` | a new worker continues the visit from the database (1 session, 2 pageviews) |
| Graceful drain | `ingest.TestQueueDrainsOnClose`, `TestFullQueueRefuses` | 20 queued events are all written before shutdown; a closed or full queue refuses events |
| Retention | `retention.TestOnceDeletesOnlyExpiredData`, `TestOnceSkipsWhenAnotherProcessHoldsTheLock` | 25-month-old rows are deleted and 23-month-old rows kept (24-month setting); old salts are deleted; the job skips while another process holds the lock |
| Period / time-zone math | `stats.TestParsePeriod`, `TestBucketsAcrossDST`, `TestSummaryPreviousIsCutToElapsedTime` | a 25-hour DST day in New York gives 24 hourly buckets; day and month buckets are correct across DST |
| SQL injection safety (filters) | `filter.TestSQLUsesOnlyPlaceholdersForValues` | filter values only ever become query placeholders |

These tests check **correctness at small scale** (tens of events). Behavior under load is Phases 3–4.

---

## Phase 3: ingest performance (`POST /e`)

- **Date:** 2026-12-15 (UTC), commit `1a13f66`, same machine as above
- **Postgres:** 17.11 in Docker (OrbStack Linux VM: 10 vCPU, 8 GB), default settings
  (`synchronous_commit=on`, `fsync=on`, `shared_buffers=128MB`), database `tally_bench`
- **Server:** `go build ./cmd/server`, `TRUST_PROXY=true`, `GEOIP_DOWNLOAD=false`, `LOG_LEVEL=warn`,
  queue size 10,000 (`cmd/server/main.go`), pgx pool of 10
- **Command:** `bash bench/ingest.sh 3 50,100,250,500,1000,2000,4000,8000 60s`
  (raw: `bench/results/phase3-ingest.txt`, `bench/results/phase3/ingest-20261215T162430Z.jsonl`;
  summary: `python3 bench/summarize.py <jsonl>`)
- **Runs:** 3 passes. Each pass empties the database, starts a fresh server, then runs all steps
  in order (60 s each), waiting for the queue to drain between steps.
- **Load:** `bench/loadgen` is open-loop, so requests are sent on schedule whatever the server
  does, and latency is measured from the scheduled send time. 20,000 simulated visitors, each a
  distinct IPv4 in `X-Forwarded-For` plus one of 4 browser user agents. 90% pageviews, 10%
  engagement pings, 20 paths. The random seed is fixed, so all passes send identical requests.
  HTTP keep-alive is on.
- **Same machine:** the load generator runs on the same laptop and used up to 0.94 cores (see table).
- 0 client errors and 0 `429`s in every step: the per-IP limit was never hit, so the rate limiter
  did not hide throughput.

### What the latency measures

`POST /e` validates the request, hashes the visitor, puts the event on an in-memory queue and
answers `202`. **It does not wait for the database.** So HTTP latency measures the handler only.
Database write capacity shows up as queue depth, drops and `stored/s`. When the queue is full the
handler still answers `202` and increments the `dropped` counter (by design: the tracker ignores
responses), so **latency does not degrade at overload; events are dropped instead.**

### Results (median of 3 passes, range in brackets)

| req/s | p50 ms | p95 ms | p99 ms | max ms | queue peak | dropped (% of sent) | stored/s | drain after step (s) | server CPU (cores) | Postgres CPU (cores) | loadgen CPU (cores) | server RSS max (MiB) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 50 | 1.89 (1.88–1.95) | 2.35 | 2.55 (2.51–2.84) | 8.0 (7.3–14.2) | 0 | 0 | 50 | 0 | 0.06 | 0.07 | 0.03 | 38 |
| 100 | 1.79 | 2.21 | 2.36 (2.34–2.44) | 4.6 | 0 | 0 | 100 | 0 | 0.11 | 0.09 | 0.04 | 44 |
| 250 | 1.09 | 1.49 | 1.66 (1.63–1.75) | 8.8 | 3 | 0 | 250 | 0 | 0.24 | 0.18 | 0.09 | 55 |
| **500** | 0.61 | 0.95 | **1.19 (1.18–8.16)** | 14.0 (13.6–117.2) | 23 (12–4,526) | **0** | 500 (425–500) | 0 (0–9.5) | 0.29 | 0.24 | 0.10 | 67 |
| 1000 | 0.69 | 1.09 | 1.21 | 10.7 | 10,000 (full) | 10,204 (17.0%) | **666 (662–669)** | 15.6 (14.7–15.9) | 0.73 | 0.45 | 0.25 | 76 |
| 2000 | 0.31 | 0.45 | 0.50 | 4.0 | 10,000 | 73,425 (61.2%) | 611 (573–623) | 18.4 (16.8–21.5) | 0.61 | 0.53 | 0.25 | 79 |
| 4000 | 0.27 | 0.42 | 0.59 | 27.5 | 10,000 | 197,421 (82.3%) | 546 (500–547) | 17.6 (17.5–19.0) | 1.11 | 0.54 | 0.51 | 90 |
| 8000 | 0.37 | 0.58 | 1.01 (0.84–1.11) | 36.9 (10.3–138.5) | 10,000 | 445,835 (92.9%) | 408 (359–419) | 19.4 (18.8–19.8) | 2.41 | 0.55 | 0.93 | 105 (103–127) |

**Max sustained throughput with zero drops: 500 req/s (3 of 3 passes).** The limit lies between 500
and 1,000 req/s. One of the three 500 req/s runs (pass 1) fell behind for a while: the queue
peaked at 4,526, p99 was 8.16 ms, and it took 9.5 s to drain afterwards. It dropped nothing. So
500 req/s is close to the ceiling, not comfortably below it.

**Writer ceiling:** with a full queue the single writer stored **~610–670 events/s** (medians at
1,000 and 2,000 req/s). Draining a full queue of 10,000 took 15.6–19.4 s (median per step), which
also works out to about 515–640 events/s.

**Zero loss of accepted events:** in all 24 steps `accepted == stored` and `failed = 0`. Every
event that got into the queue was written. Events lost under overload are those refused at a full
queue, and the `dropped` counter records every one of them.

Other observations, reported but not explained by this data:
- p50 latency is *higher* at 50 req/s (1.9 ms) than at 2,000 req/s (0.3 ms). A likely cause is
  CPU idle/wake-up and frequency behavior on macOS at low load. Not verified.
- The writer stores *fewer* events per second as overload grows (666 → 408/s from 1,000 to 8,000
  req/s), while the server uses more CPU (0.7 → 2.4 cores). The writer competes with the HTTP
  handlers in the same process. Not profiled.

### Where the bottleneck is

The single writer goroutine does **one database round trip and one committed transaction per
event** (`pg_commits / stored` = 1.01–1.05 at saturation, from `pg_stat_database`). Neither side is
CPU-bound at the ceiling: the server process uses 0.6–0.7 of 10 cores and Postgres 0.45–0.55 of
10. The writer spends its time **waiting**: on the network round trip and on the WAL flush of each
commit.

Diagnostic run (a setting on the benchmark database only, then reset; command:
`ALTER DATABASE tally_bench SET synchronous_commit = off` + `bash bench/ingest.sh 3 1000,2000 60s`;
raw: `bench/results/phase3-ingest-synccommit-off.txt`, `.../ingest-20261215T165652Z.jsonl`):

| `synchronous_commit` | 1000 req/s: dropped | 2000 req/s: stored/s | 2000 req/s: dropped |
|---|---:|---:|---:|
| on (default) | 17.0% | 611 (573–623) | 61.2% |
| off (diagnostic) | **0%** | **1,195 (1,117–1,231)** | 32.0% |

Not waiting for the WAL flush roughly **doubles** writer throughput. About half the per-event cost
is the commit flush; the rest is the round trip and query work. (In this run 1,000 req/s was the
*first* step after boot, with more new visitors than in the main run, so the comparison is if
anything unfavorable to "off".) This is not a recommendation to turn it off; batching is the safer
fix (see the bottlenecks section).

Note: for the first 30 minutes after a boot, the worker looks up each visitor it hasn't seen yet in
the database (`resolve` in `internal/ingest/worker.go`), costing one extra query. Every run here was
inside that window. Long-running servers skip the lookup, so these numbers are the worst case.

### Rate limiter (one IP, 100 req/s for 30 s)

- **Command:** `bash bench/extras.sh 3` (raw: `bench/results/phase3-extras.txt`, `.../extras-ratelimit.jsonl`)

| Run | Sent | 202 | 429 |
|---|---:|---:|---:|
| 1 | 3,000 | 119 | 2,881 |
| 2 | 3,000 | 119 | 2,881 |
| 3 | 3,000 | 119 | 2,881 |

That matches the design: a 30-request burst plus 3 per second for the remaining ~29.7 s ≈ 119.
p99 latency of the 429 path: 2.2 ms.

### Memory and goroutines

| State | RSS (MiB) | Goroutines total | Application goroutines |
|---|---:|---:|---:|
| Idle, after start (3 passes) | 20–23 | 26 (3/3 runs) | 9 |
| 2000 req/s, 20 s in (3 runs) | 79 (78–80) max during step | 34–35 | 17–18 |
| 8000 req/s | 105 (103–127) max during step | — | — |

Goroutines were counted from a `SIGQUIT` stack dump (`GOTRACEBACK=all`; no code change).
"Application" excludes the runtime's own goroutines (GC workers, finalizer and so on). The count
stays small because every handler call takes well under 1 ms, so a few keep-alive connections
carry all the traffic.

RSS grows during a pass because the worker keeps every open visit in memory (20,000 visitors here),
and visits are only removed 30 minutes after they were last seen (`sweep`, which no test covers;
see Phase 2). Each pass ran for less than 30 minutes, so these runs show neither eviction nor a
leak. Long-run memory was **not measured**.

---

## Phase 4: correctness under stress

- **Date:** 2026-12-16 (UTC) for shutdown, restart and the clock tests; 2026-12-15 for 3 earlier
  runs of the clock tests. Commit `1a13f66`, same machine and Postgres 17.11 (database `tally_bench`).
- **Command:** `bash bench/correctness.sh 3`
  (raw: `bench/results/phase4/shutdown-restart.txt`, `correctness.txt`, `collisions.txt`)

### Graceful shutdown (real server binary, SIGTERM while still sending)

Pageviews only, so every accepted event must become exactly one `events` row.
Loss = `202` responses − "queue full" drops (0 in all runs) − rows in `events`.
Events refused *after* the listener closed (connection errors) were never accepted and are not counted as loss.

| Scenario | Run | 202 accepted | Rows stored | **Accepted but lost** | Queued at shutdown | SIGTERM → exit (s) | Exit code |
|---|---:|---:|---:|---:|---:|---:|---:|
| A: 1,000 req/s, SIGTERM at 10 s, 25 s timeout | 1 | 10,092 | 10,092 | **0** | 651 | 0.70 | 0 |
| | 2 | 10,003 | 10,003 | **0** | 1,552 | 1.72 | 0 |
| | 3 | 10,012 | 10,012 | **0** | 1,521 | 1.62 | 0 |
| B: 1,500 req/s, SIGTERM with ~8,000 queued, 25 s timeout | 1 | 21,791 | 21,791 | **0** | 8,070 | 9.51 | 0 |
| | 2 | 16,226 | 16,226 | **0** | 8,031 | 8.36 | 0 |
| | 3 | 18,341 | 18,341 | **0** | 8,004 | 9.19 | 0 |
| C: as B, but `SHUTDOWN_TIMEOUT=5s` | 1 | 16,826 | 12,430 | **4,396 (26%)** | 8,049¹ | 5.00 | 1 |
| | 2 | 19,866 | 16,272 | **3,594 (18%)** | 8,061¹ | 5.00 | 1 |
| | 3 | 19,276 | 14,201 | **5,075 (26%)** | 8,036¹ | 5.00 | 1 |

¹ last poll before SIGTERM.

- With the default 25 s timeout, **no accepted event was lost in 6 of 6 runs**, including 3 with a
  queue about 80% full (median exit 9.2 s, range 8.4–9.5 s).
- With a deliberately short 5 s timeout, events are lost and the loss is **exactly** the number the
  server logs (`queue did not drain in time`, `left`) in 3 of 3 runs. Nothing disappears silently
  from the log, but those clients had already received `202`.
- The queue drained at about 850–960 events/s (B), faster than the Phase 3 ceiling because no new
  requests compete with the writer and there are fewer distinct visitors (2,000 vs 20,000). A full
  10,000 queue fits in 25 s only if the database sustains **≥ 400 events/s**. On a slower, remote
  database (Heroku) that is **not verified**.
- Minor: after a timeout the database pool is closed while the writer is still running, so one
  extra `write failed: closed pool` line is logged (cosmetic).

### Restart recovery (server stopped and started between a visitor's requests)

2,000 visitors: pageview `/a` + 4 s engagement, restart, pageview `/b` + 4 s for `/b` + 4 s more for `/a`.

| Metric | Runs 1, 2, 3 (identical) |
|---|---|
| Visits (expected 2,000) | 2,000; **0 duplicate visits** |
| Visits with 2 pageviews, `/a` → `/b` | 2,000 / 2,000 |
| Visits with exactly 12 s engaged | 2,000 / 2,000 |
| Events with the expected engagement (`/a` 8 s, `/b` 4 s) | 4,000 / 4,000 (the `/a` ping after restart is matched from the database) |
| Orphaned pings / failed writes | 0 / 0 |

The restart happened between requests, after the queue had drained, not during load. Requests sent
while the process is down are refused and lost.

### Midnight rollover and visitor IDs (real handler, worker and Postgres; clock set by the test)

These use `ingest.Handler.Now`, an existing field, so they run in-process, not against a server
binary. 4 runs, identical results.

| Check | Result |
|---|---|
| 5,000 visitors, 3 pageviews from 23:40–00:30 UTC, gaps ≤ 20 min | 5,000 single visits with 3 pageviews, all spanning 00:00; 0 split |
| Control: 500 visitors with a 31-minute gap | 500 / 500 split into two visits (the check can detect a split) |
| Same IP+UA, same site, same day | same ID 10,000 / 10,000 |
| Same IP+UA, different site, same day | same ID 0 / 10,000; no overlap between sites |
| Same IP+UA, next day | same ID 0 / 10,000; no overlap between days |
| Distinct IDs among 10,000 visitors (one site, one day) | 10,000 |

### 8-byte visitor ID collisions

`visitor.Hash` over distinct IPv4 addresses with random user agents and a random salt:

| Inputs | Runs | Collisions |
|---:|---:|---:|
| 1,000,000 | 3 (+3 the day before) | 0 |
| 10,000,000 | 1 (+1 the day before) | 0 |

This is only a **sanity check**. For a 64-bit ID the expected number of collisions is about
n²/2⁶⁵: 3×10⁻⁸ at 1M and 3×10⁻⁶ at 10M, so zero is what theory predicts and the test could only
have caught a gross bug (for example, truncating to 32 bits, which would give ~116 collisions at 1M).

---

## Phase 5: query performance and storage

- **Date:** 2026-12-16 (UTC), commit `1a13f66`, same machine; Postgres 17.11 with defaults
  (`shared_buffers=128MB`, `work_mem=4MB`), database `tally_bench`
- **Commands:** `bash bench/query.sh` (sizes and latency), `bash bench/pageload.sh`,
  `bash bench/retention.sh` (run right after `query.sh`). Raw output: `bench/results/phase5/`.

### Datasets (`bench/seed.sql`)

Synthetic: N pageviews for **one** site, spread evenly over **730 days** (the 24-month retention
default), about 2.08 pageviews per visit, 500 distinct paths, inserted in time order. So
"12mo" covers half the data (50K / 500K / 5M events) and "30d" about 4%. Actual row counts:
100,743 / 999,890 / 9,994,217 events. One large site is the worst case for index selectivity.

### Dashboard API latency (ms): median of 10 runs after 1 warm-up, warm cache

| Request | 100K | 1M | 10M |
|---|---:|---:|---:|
| realtime | 0.5 | 0.6 | 1.1 |
| sites list | 1.6 | 6.8 | 72 |
| summary, today | 1.1 | 1.5 | 5.0 |
| summary, 30d | 3.3 | 26.7 | 391 |
| summary, 12mo | 31.7 | 462 | 5,160 |
| timeseries, 30d | 7.6 | 70.9 | 912 |
| timeseries, 12mo | 86.0 | 1,117 | **12,200** (12,083–12,381) |
| breakdown page, 30d | 5.2 | 48.4 | 534 |
| breakdown page, 12mo | 55.8 | 644 | 7,821 (3,298–9,043) |
| breakdown country, 12mo | 38.4 | 513 | 5,957 |
| **whole page load**, today | 3.8 | 5.7 | 26.8 |
| **whole page load**, 30d | 12.9 | 125 | 3,163 |
| **whole page load**, 12mo | 149 | 1,749 | **19,384** (18,058–22,223) |

"Whole page load" sends the same data requests the Next.js dashboard page sends, all in parallel
(summary, timeseries, realtime, 12 breakdowns, plus the site lookup). It is API time only: no
Next.js rendering, no network. Breakdown dimensions not listed are within a few percent of
`country` (entry/exit page are about 40% faster). Every number is in `results/phase5/query-*.tsv`.

**12-month dashboard at 10M events exceeds the web client's timeout.** `web/src/lib/api.ts` aborts
each request after 15 s. With all requests in parallel (`bash bench/pageload.sh`, 3 runs after a
warm-up, re-seeded 10M): **5–6 of 15 requests took over 15 s** (slowest: timeseries,
19.3 / 21.7 / 21.6 s). The API still returned 200, but the page would fail to load. Verified by
timing the API, not in a browser.

### Indexes (`EXPLAIN (ANALYZE, BUFFERS)`, 10M)

| Query | Plan | Time |
|---|---|---:|
| realtime | Index Scan `sessions_site_started_idx` | 1.7 ms |
| events, last 1 day | Index Scan `events_site_ts_idx` | 14 ms |
| events, last 30 days | Bitmap Index Scan `events_site_ts_idx` | 255 ms |
| timeseries 12mo (4 queries, slowest request) | **Seq Scan** on `events` and `sessions` | 2.8 + 1.3 + 4.7 + 1.3 = 10.1 s |

(`explain-timeseries-12mo-10M.txt`, `explain-short-periods-10M.txt`.)

The indexes are used for short ranges. For 12 months the planner picks sequential scans, which is
reasonable with half the table in range. The cost there is: reading about 213K pages, then sorting
~5M rows for `count(DISTINCT visitor_id)`, which **spills to disk** (40 MB per worker; 127 MB for
the non-parallel query) because `work_mem` is 4 MB. The four queries of one timeseries request run
one after another.

### Storage

| Source | events: bytes/row | sessions: bytes/row |
|---|---:|---:|
| Bulk-seeded 100K–10M (never updated) | 237.6–238.3 | 298.3–299.6 |
| **Written by the real ingest path** (3 runs, 24K events, engagement updates, then `VACUUM`) | **248–249** | **362–382** |

Both include indexes (`pg_total_relation_size` / rows). Bulk `events` at 10M: 1.74 GB table + 0.63 GB indexes.

**Projection (not measured)** for 1M pageviews/day kept 24 months: using real-ingest sizes,
249 B per event + ~375 B per visit ÷ 2.08 pageviews per visit ≈ 429 B per pageview, × 730M
pageviews ≈ **310 GB** (about 340 GB at 1.7 pageviews per visit). Linear extrapolation from
small tables; ignores bloat from retention deletes.

### Retention job (`retention.Job.Once`, batches of 5,000)

| Deleted | Events / sessions | Runs | Time: median (range) |
|---|---|---:|---:|
| 1 day of a 10M dataset | ~13,900 / ~6,600 | 3 | 66 ms (64–93) |
| 30 days, no other load | ~411,000 / ~198,000 | 3 | 4.2 s (3.6–9.8; first run slowest) |
| 30 days, during ingest at 400 req/s | ~411,000 / ~198,000 | 3 | 3.8 s (3.8–3.9) |

Effect on ingest (400 req/s for 40 s, 3 runs each):

| | p99 ms | queue peak | dropped |
|---|---:|---:|---:|
| Baseline | 1.33 (1.26–1.39) | 49 (23–74) | 0 |
| With the 30-day delete running | 1.33 (1.27–1.34) | 429 (75–663) | 0 |

The delete made the writer fall behind briefly (higher queue peak) but nothing was dropped, at a
load about 2/3 of the writer's ceiling. Not measured: behavior near the ceiling, or autovacuum's
cost afterwards.

### What gets slow first

**Long date ranges.** Latency grows roughly in proportion to the rows in the range (10× data ≈
11× time). The 12-month timeseries is slowest, then the summary and the breakdowns (all 12 are
fetched on every page load, although each panel shows one tab at a time). Realtime stays at about
1 ms. "Today" stays under 30 ms at 10M.

---

## Phase 6: dashboard and tracker

- **Date:** 2026-12-16 (UTC), commit `1a13f66`, same machine; Node v24.21.0, Next.js 16.4.6,
  Lighthouse 13.8.0, Postgres 17.11 with the 100K-event seed
- **Command:** `bash bench/web.sh` (raw: `bench/results/phase6/`)

### Production build and first-load JavaScript

17 client JS files, 1,209,516 bytes in total (all static assets: 1,871,494 bytes). Next 16 prints
no per-route sizes, so first-load JS is measured from the `<script src>` files in each route's
served HTML (`bench/web/firstload.mjs`; `nomodule` polyfills excluded; gzip level 9).

| Route | Scripts | Raw bytes | Gzipped bytes |
|---|---:|---:|---:|
| `/` (landing) | 8 | 512,856 | 154,022 |
| `/login` | 8 | 501,767 | 150,240 |
| `/sites` | 7 | 467,730 | 139,398 |
| `/sites/new` | 9 | 506,690 | 152,331 |
| `/sites/[id]` (dashboard) | 10 | 1,040,722 | **308,630** |
| `/sites/[id]/settings` | 9 | 506,690 | 152,331 |

The dashboard route loads about twice the JavaScript of the others. The likely cause is the chart
library (Recharts); not verified with a bundle analyzer.

### Lighthouse performance (3 runs: median, range), `next start` on localhost

| Page | Preset | Score | FCP ms | LCP ms | TBT ms |
|---|---|---:|---:|---:|---:|
| Landing | mobile | 94 (69–95) | 1,055 | 3,016 | 17 (13–1,306) |
| Landing | desktop | 100 | 286 | 286 | 0 |
| Dashboard, 30d, signed in | mobile | 99 | 622 (622–646) | 622 | 124 (124–131) |
| Dashboard, 30d, signed in | desktop | 100 | 174 | 174 | 0 |

No real network is involved, so these flatter the deployed site. One mobile landing run was an
outlier (TBT 1.3 s).

### Tracker overhead (Chromium via Playwright, 10 runs each, median; `bench/web/tracker.mjs`)

| Scenario | FCP ms | DOMContentLoaded ms | load ms | Beacons received |
|---|---:|---:|---:|---:|
| Page without tracker | 12.0 | 4.4 | 4.5 | 0 |
| With tracker | 12.0 | 10.2 | 10.2 | 10 |
| With tracker, `/e` answers after 3 s | 12.0 | 10.1 | 10.1 | 10 |
| With tracker, **script** arrives after 3 s | 12.0 | **3,012.7** | 3,012.8 | 10 |

- The page snippet is `<script defer>` and events go through `navigator.sendBeacon` (fallback
  `fetch` with `keepalive`). A slow collection endpoint does not delay the page at all.
- A slow **script download** does not delay first paint but **does delay `DOMContentLoaded`**,
  because deferred scripts run before it. `async` would avoid that.
- The test forces the "local site" flag and hides `navigator.webdriver`, because the tracker
  ignores localhost and automated browsers. The test page is tiny, so only the differences matter.
