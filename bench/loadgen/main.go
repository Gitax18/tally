// Command loadgen is an open-loop load generator for Tally's POST /e.
//
// It sends requests at a fixed rate per step, whatever the server's response time is: each
// request has a scheduled send time, and latency is measured from that time. This avoids
// "coordinated omission", where a slow server makes a closed-loop client send less and the
// slow periods vanish from the statistics.
//
// Each request comes from one of -visitors simulated visitors (a distinct IPv4 address in
// X-Forwarded-For, plus one of four browser user agents). The server must run with
// TRUST_PROXY=true, so that the per-IP rate limit applies per simulated visitor instead of to
// this single client.
//
// While a step runs it samples, from outside the server, without changes to it:
//   - GET /v1/usage every 250 ms: queue length and the ingest counters;
//   - the server's RSS (ps) every second, and its CPU time (ps) at the step's start and end;
//   - the Postgres container's CPU time (cgroup cpu.stat) at the step's start and end;
//   - pg_stat_database commits and the events/sessions row counts.
//
// After each step it waits for the queue to drain (stored+failed == accepted) and reports how
// long that took.
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"math/rand/v2"
	"net/http"
	"os"
	"os/exec"
	"slices"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

var userAgents = []string{
	"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
	"Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
	"Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0",
}

type config struct {
	target, site, secret, dbURL, container, out, label string
	steps                                              []int
	step, drainTimeout                                 time.Duration
	visitors                                           int
	engage                                             float64
	pid                                                int
	sameIP                                             bool
}

type counters struct {
	Accepted    int64 `json:"accepted"`
	Stored      int64 `json:"stored"`
	Dropped     int64 `json:"dropped"`
	Failed      int64 `json:"failed"`
	Bots        int64 `json:"bots"`
	Rejected    int64 `json:"rejected"`
	RateLimited int64 `json:"rate_limited"`
	Orphaned    int64 `json:"orphaned"`
	Queued      int64 `json:"queued"`
}

// StepResult is one line of the JSON output.
type StepResult struct {
	Label         string           `json:"label"`
	TargetRPS     int              `json:"target_rps"`
	DurationS     float64          `json:"duration_s"`
	Scheduled     int64            `json:"scheduled"`
	Completed     int64            `json:"completed"`
	AchievedRPS   float64          `json:"achieved_rps"`
	Status        map[string]int64 `json:"status"`
	ClientErrors  int64            `json:"client_errors"`
	P50ms         float64          `json:"p50_ms"`
	P95ms         float64          `json:"p95_ms"`
	P99ms         float64          `json:"p99_ms"`
	P999ms        float64          `json:"p999_ms"`
	MaxMs         float64          `json:"max_ms"`
	QueuePeak     int64            `json:"queue_peak"`
	Delta         counters         `json:"counters_delta"`
	StoredPerSec  float64          `json:"stored_per_s_during_step"`
	DrainS        float64          `json:"drain_s_after_step"`
	DrainOK       bool             `json:"drained"`
	ServerCPUCore float64          `json:"server_cpu_cores_avg"`
	ServerRSSMaxM float64          `json:"server_rss_max_mib"`
	ServerRSSEndM float64          `json:"server_rss_end_mib"`
	PGCPUCore     float64          `json:"postgres_cpu_cores_avg"`
	LoadgenCPU    float64          `json:"loadgen_cpu_cores_avg"`
	Commits       int64            `json:"pg_commits"`
	EventsRows    int64            `json:"events_rows_added"`
	SessionsRows  int64            `json:"sessions_rows_added"`
}

func main() {
	var c config
	var steps string
	flag.StringVar(&c.target, "target", "http://127.0.0.1:8091", "server base URL")
	flag.StringVar(&c.site, "site", "", "site ID (domain bench.example)")
	flag.StringVar(&c.secret, "secret", "", "API_SECRET, for /v1/usage")
	flag.StringVar(&c.dbURL, "db", "", "DATABASE_URL of the benchmark database")
	flag.StringVar(&c.container, "container", "tally-postgres-1", "Postgres container name")
	flag.StringVar(&c.out, "out", "", "append JSON lines here")
	flag.StringVar(&c.label, "label", "", "label written on every result")
	flag.StringVar(&steps, "steps", "50,100,250,500,1000,2000", "comma-separated request rates")
	flag.DurationVar(&c.step, "step", 60*time.Second, "duration of each step")
	flag.DurationVar(&c.drainTimeout, "drain-timeout", 3*time.Minute, "max wait for the queue to drain")
	flag.IntVar(&c.visitors, "visitors", 20000, "simulated visitors (distinct IP addresses)")
	flag.Float64Var(&c.engage, "engage", 0.1, "fraction of requests that are engagement pings")
	flag.IntVar(&c.pid, "pid", 0, "server process ID, for CPU and RSS")
	flag.BoolVar(&c.sameIP, "same-ip", false, "send every request from one IP (rate-limit test)")
	flag.Parse()
	for _, s := range strings.Split(steps, ",") {
		n, err := strconv.Atoi(strings.TrimSpace(s))
		if err != nil || n <= 0 {
			fatal("bad -steps: %q", s)
		}
		c.steps = append(c.steps, n)
	}
	if c.site == "" || c.secret == "" || c.dbURL == "" || c.pid == 0 {
		fatal("-site, -secret, -db and -pid are required")
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, c.dbURL)
	if err != nil {
		fatal("db: %v", err)
	}
	defer pool.Close()

	client := &http.Client{
		Timeout: 30 * time.Second,
		Transport: &http.Transport{
			MaxIdleConns:        4096,
			MaxIdleConnsPerHost: 4096,
			IdleConnTimeout:     90 * time.Second,
		},
	}

	out := io.Discard
	if c.out != "" {
		f, err := os.OpenFile(c.out, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
		if err != nil {
			fatal("%v", err)
		}
		defer func() { _ = f.Close() }()
		out = f
	}

	fmt.Printf("%-6s %8s %8s %7s %7s %7s %7s %8s %7s %8s %7s %7s %6s %6s %6s\n",
		"rps", "sent/s", "2xx", "429", "p50ms", "p95ms", "p99ms", "maxms", "qpeak", "dropped", "store/s", "drainS", "srvCPU", "pgCPU", "rssMiB")
	for _, rps := range c.steps {
		r := runStep(ctx, c, client, pool, rps)
		fmt.Printf("%-6d %8.0f %8d %7d %7.2f %7.2f %7.2f %8.1f %7d %8d %7.0f %7.1f %6.2f %6.2f %6.1f\n",
			r.TargetRPS, r.AchievedRPS, r.Status["202"], r.Status["429"], r.P50ms, r.P95ms, r.P99ms, r.MaxMs,
			r.QueuePeak, r.Delta.Dropped, r.StoredPerSec, r.DrainS, r.ServerCPUCore, r.PGCPUCore, r.ServerRSSMaxM)
		line, _ := json.Marshal(r)
		_, _ = fmt.Fprintln(out, string(line))
	}
}

func runStep(ctx context.Context, c config, client *http.Client, pool *pgxpool.Pool, rps int) StepResult {
	res := StepResult{Label: c.label, TargetRPS: rps, Status: map[string]int64{}}

	before := usage(ctx, client, c)
	srvCPU0 := procCPU(c.pid)
	pgCPU0 := containerCPU(c.container)
	lgCPU0 := selfCPU()
	commits0, events0, sessions0 := pgStats(ctx, pool)

	// Samplers.
	stop := make(chan struct{})
	var samplers sync.WaitGroup
	var queuePeak atomic.Int64
	var rssMax atomic.Int64
	samplers.Add(2)
	go func() {
		defer samplers.Done()
		t := time.NewTicker(250 * time.Millisecond)
		defer t.Stop()
		for {
			select {
			case <-stop:
				return
			case <-t.C:
				if u, ok := tryUsage(ctx, client, c); ok && u.Queued > queuePeak.Load() {
					queuePeak.Store(u.Queued)
				}
			}
		}
	}()
	go func() {
		defer samplers.Done()
		t := time.NewTicker(time.Second)
		defer t.Stop()
		for {
			select {
			case <-stop:
				return
			case <-t.C:
				if kb := procRSSKiB(c.pid); kb > rssMax.Load() {
					rssMax.Store(kb)
				}
			}
		}
	}()

	// Open-loop sender.
	interval := time.Second / time.Duration(rps)
	total := int64(c.step / interval)
	lat := make([]time.Duration, total)
	var completed, clientErrors atomic.Int64
	var statusMu sync.Mutex
	var inflight sync.WaitGroup
	rng := rand.New(rand.NewPCG(uint64(rps), 42)) // #nosec G404 -- fixed seed on purpose: every pass sends the same requests
	start := time.Now()
	for i := int64(0); i < total; i++ {
		sched := start.Add(time.Duration(i) * interval)
		if d := time.Until(sched); d > 0 {
			time.Sleep(d)
		}
		v := rng.IntN(c.visitors)
		if c.sameIP {
			v = 0
		}
		engagement := rng.Float64() < c.engage
		page := rng.IntN(20)
		inflight.Add(1)
		go func(i int64) {
			defer inflight.Done()
			code, err := send(ctx, client, c, v, page, engagement)
			lat[i] = time.Since(sched)
			completed.Add(1)
			if err != nil {
				clientErrors.Add(1)
				return
			}
			statusMu.Lock()
			res.Status[strconv.Itoa(code)]++
			statusMu.Unlock()
		}(i)
	}
	sendEnd := time.Now()
	inflight.Wait()
	elapsed := time.Since(start)

	srvCPU1 := procCPU(c.pid)
	pgCPU1 := containerCPU(c.container)
	lgCPU1 := selfCPU()
	atEnd := usage(ctx, client, c)

	// Drain: wait until every accepted event is stored or failed.
	drainStart := time.Now()
	for {
		u := usage(ctx, client, c)
		if u.Queued == 0 && u.Stored+u.Failed == u.Accepted {
			res.DrainOK = true
			break
		}
		if time.Since(drainStart) > c.drainTimeout {
			break
		}
		time.Sleep(50 * time.Millisecond)
	}
	res.DrainS = time.Since(drainStart).Seconds()
	close(stop)
	samplers.Wait()
	after := usage(ctx, client, c)
	commits1, events1, sessions1 := pgStats(ctx, pool)

	slices.Sort(lat)
	res.DurationS = elapsed.Seconds()
	res.Scheduled = total
	res.Completed = completed.Load()
	res.ClientErrors = clientErrors.Load()
	res.AchievedRPS = float64(total) / sendEnd.Sub(start).Seconds()
	res.P50ms, res.P95ms, res.P99ms, res.P999ms = pct(lat, .50), pct(lat, .95), pct(lat, .99), pct(lat, .999)
	res.MaxMs = ms(lat[len(lat)-1])
	res.QueuePeak = max(queuePeak.Load(), atEnd.Queued)
	res.Delta = diff(after, before)
	res.StoredPerSec = float64(atEnd.Stored-before.Stored) / elapsed.Seconds()
	res.ServerCPUCore = (srvCPU1 - srvCPU0).Seconds() / elapsed.Seconds()
	res.PGCPUCore = (pgCPU1 - pgCPU0).Seconds() / elapsed.Seconds()
	res.LoadgenCPU = (lgCPU1 - lgCPU0).Seconds() / elapsed.Seconds()
	res.ServerRSSMaxM = float64(rssMax.Load()) / 1024
	res.ServerRSSEndM = float64(procRSSKiB(c.pid)) / 1024
	res.Commits = commits1 - commits0
	res.EventsRows = events1 - events0
	res.SessionsRows = sessions1 - sessions0
	return res
}

func send(ctx context.Context, client *http.Client, c config, visitor, page int, engagement bool) (int, error) {
	u := fmt.Sprintf("https://bench.example/page/%d", page)
	var body []byte
	if engagement {
		body = fmt.Appendf(nil, `{"s":%q,"n":"engagement","u":%q,"e":5000}`, c.site, u)
	} else {
		body = fmt.Appendf(nil, `{"s":%q,"n":"pageview","u":%q,"r":"https://www.google.com/","w":1440}`, c.site, u)
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.target+"/e", bytes.NewReader(body))
	if err != nil {
		return 0, err
	}
	req.Header.Set("Content-Type", "text/plain")
	req.Header.Set("User-Agent", userAgents[visitor%len(userAgents)])
	// 10.0.0.0/8 gives each simulated visitor its own address (up to 16M).
	req.Header.Set("X-Forwarded-For", fmt.Sprintf("10.%d.%d.%d", visitor>>16&255, visitor>>8&255, visitor&255))
	resp, err := client.Do(req)
	if err != nil {
		return 0, err
	}
	_, _ = io.Copy(io.Discard, resp.Body)
	_ = resp.Body.Close()
	return resp.StatusCode, nil
}

func tryUsage(ctx context.Context, client *http.Client, c config) (counters, bool) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.target+"/v1/usage", nil)
	if err != nil {
		return counters{}, false
	}
	req.Header.Set("Authorization", "Bearer "+c.secret)
	resp, err := client.Do(req)
	if err != nil {
		return counters{}, false
	}
	defer func() { _ = resp.Body.Close() }()
	var body struct {
		Ingest counters `json:"ingest"`
	}
	if resp.StatusCode != http.StatusOK || json.NewDecoder(resp.Body).Decode(&body) != nil {
		return counters{}, false
	}
	return body.Ingest, true
}

func usage(ctx context.Context, client *http.Client, c config) counters {
	for range 20 {
		if u, ok := tryUsage(ctx, client, c); ok {
			return u
		}
		time.Sleep(100 * time.Millisecond)
	}
	fatal("/v1/usage did not answer")
	return counters{}
}

func diff(a, b counters) counters {
	return counters{
		Accepted: a.Accepted - b.Accepted, Stored: a.Stored - b.Stored, Dropped: a.Dropped - b.Dropped,
		Failed: a.Failed - b.Failed, Bots: a.Bots - b.Bots, Rejected: a.Rejected - b.Rejected,
		RateLimited: a.RateLimited - b.RateLimited, Orphaned: a.Orphaned - b.Orphaned, Queued: a.Queued,
	}
}

func pgStats(ctx context.Context, pool *pgxpool.Pool) (commits, events, sessions int64) {
	err := pool.QueryRow(ctx, `
		SELECT (SELECT xact_commit FROM pg_stat_database WHERE datname = current_database()),
		       (SELECT count(*) FROM events), (SELECT count(*) FROM sessions)`).Scan(&commits, &events, &sessions)
	if err != nil {
		fatal("pg stats: %v", err)
	}
	return
}

// procCPU is the cumulative user+system CPU time of a process, from ps (format [DD-]HH:MM:SS.ss).
func procCPU(pid int) time.Duration {
	out, err := exec.CommandContext(context.Background(), "ps", "-o", "time=", "-p", strconv.Itoa(pid)).Output() // #nosec G204 -- fixed binary, numeric pid
	if err != nil {
		fatal("ps: %v", err)
	}
	return parsePSTime(strings.TrimSpace(string(out)))
}

func parsePSTime(s string) time.Duration {
	var days float64
	if d, rest, ok := strings.Cut(s, "-"); ok {
		days, _ = strconv.ParseFloat(d, 64)
		s = rest
	}
	parts := strings.Split(s, ":")
	var secs float64
	for _, p := range parts {
		v, _ := strconv.ParseFloat(p, 64)
		secs = secs*60 + v
	}
	return time.Duration((days*86400 + secs) * float64(time.Second))
}

func procRSSKiB(pid int) int64 {
	out, err := exec.CommandContext(context.Background(), "ps", "-o", "rss=", "-p", strconv.Itoa(pid)).Output() // #nosec G204 -- fixed binary, numeric pid
	if err != nil {
		return 0
	}
	n, _ := strconv.ParseInt(strings.TrimSpace(string(out)), 10, 64)
	return n
}

// containerCPU is the container's cumulative CPU time from its cgroup v2 cpu.stat.
func containerCPU(name string) time.Duration {
	out, err := exec.CommandContext(context.Background(), "docker", "exec", name, "cat", "/sys/fs/cgroup/cpu.stat").Output() // #nosec G204 -- fixed binary, flag value
	if err != nil {
		fatal("docker exec: %v", err)
	}
	for _, line := range strings.Split(string(out), "\n") {
		if v, ok := strings.CutPrefix(line, "usage_usec "); ok {
			n, _ := strconv.ParseInt(v, 10, 64)
			return time.Duration(n) * time.Microsecond
		}
	}
	fatal("no usage_usec in cpu.stat")
	return 0
}

func selfCPU() time.Duration {
	var ru syscall.Rusage
	_ = syscall.Getrusage(syscall.RUSAGE_SELF, &ru)
	return time.Duration(ru.Utime.Nano() + ru.Stime.Nano())
}

func pct(sorted []time.Duration, p float64) float64 {
	if len(sorted) == 0 {
		return 0
	}
	i := int(float64(len(sorted)-1) * p)
	return ms(sorted[i])
}

func ms(d time.Duration) float64 { return float64(d.Microseconds()) / 1000 }

func fatal(format string, args ...any) {
	fmt.Fprintf(os.Stderr, "loadgen: "+format+"\n", args...)
	os.Exit(1)
}
