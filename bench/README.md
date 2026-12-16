# bench/

Scripts that measure Tally. Every number in `RESULTS.md` comes from one of these commands.
Run them from the repository root.

| Phase | What | Command | Needs |
|---|---|---|---|
| 1 | Static facts: lines of code, tests, endpoints, schema, tracker size, binary size | `bash bench/static.sh` | Go, git |
| 2 | Tests (race + coverage, 3 runs), vet, golangci-lint, web lint/typecheck/vitest | `make db && bash bench/quality.sh 3` | Go, Docker, golangci-lint, pnpm, jq, python3 |
| 3 | Ingest load test: 3 passes of stepped open-loop load on `POST /e`; latency, queue, drops, CPU, RSS | `bash bench/ingest.sh 3 50,100,250,500,1000,2000,4000,8000 60s` (~30 min) | Go, Docker, python3 |
| 3 | Rate limiter (one IP) and goroutine counts | `bash bench/extras.sh 3` | Go, Docker, python3 |
| 3 | Diagnostic: writer with `synchronous_commit=off` (benchmark DB only) | see RESULTS.md, Phase 3 | |
| 4 | Shutdown under load, restart recovery, midnight rollover, visitor IDs, hash collisions | `bash bench/correctness.sh 3` (~7 min; run `bench/ingest.sh` once first to create `tally_bench`) | Go, Docker |
| 5 | Storage and dashboard query latency at 100K / 1M / 10M events | `bash bench/query.sh` | Go, Docker (~3 GB) |
| 5 | Per-request times of a 10M 12-month page load against the 15 s client timeout | `bash bench/pageload.sh` | Go, Docker |
| 5 | Retention delete timing, alone and during ingest (after `query.sh`) | `bash bench/retention.sh` | Go, Docker |
| 6 | Build size, first-load JS, Lighthouse, tracker overhead | `bash bench/web.sh` | Go, Docker, pnpm (`web/` installed), Playwright Chromium, Google Chrome |

Raw output of each run is in `bench/results/`. Server logs, goroutine dumps, per-test JSON, coverage
profiles and Lighthouse reports are not committed (`bench/.gitignore`); the scripts regenerate them.

`bench/coverage.py <coverprofile>` splits statement coverage into library code and entrypoints/tooling.
`bench/summarize.py <jsonl>` prints the per-step median/range table from a load-test run.
`bench/loadgen` is the load generator (`go run ./bench/loadgen -h`).
