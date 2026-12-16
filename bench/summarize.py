"""Median and range per step from loadgen JSON lines.

    python3 bench/summarize.py bench/results/phase3/ingest-<stamp>.jsonl
"""
import json, sys, statistics, collections
rows = collections.defaultdict(list)
for line in open(sys.argv[1]):
    r = json.loads(line); rows[r["target_rps"]].append(r)
cols = [("p50 ms", lambda r: r["p50_ms"], 2), ("p95 ms", lambda r: r["p95_ms"], 2), ("p99 ms", lambda r: r["p99_ms"], 2),
        ("max ms", lambda r: r["max_ms"], 1),
        ("queue peak", lambda r: r["queue_peak"], 0), ("dropped", lambda r: r["counters_delta"]["dropped"], 0),
        ("drop %", lambda r: 100 * r["counters_delta"]["dropped"] / r["scheduled"], 1),
        ("stored/s", lambda r: r["stored_per_s_during_step"], 0), ("drain s", lambda r: r["drain_s_after_step"], 1),
        ("server CPU cores", lambda r: r["server_cpu_cores_avg"], 2), ("PG CPU cores", lambda r: r["postgres_cpu_cores_avg"], 2),
        ("loadgen CPU cores", lambda r: r["loadgen_cpu_cores_avg"], 2), ("RSS max MiB", lambda r: r["server_rss_max_mib"], 0)]
print("| req/s | n | " + " | ".join(c[0] for c in cols) + " |")
print("|---:|---:|" + "---:|" * len(cols))
for rps in sorted(rows):
    rs = rows[rps]; cells = []
    for _, f, d in cols:
        v = [f(r) for r in rs]; m = statistics.median(v)
        cells.append(f"{m:.{d}f}" + (f" ({min(v):.{d}f}–{max(v):.{d}f})" if min(v) != max(v) else ""))
    print(f"| {rps} | {len(rs)} | " + " | ".join(cells) + " |")
