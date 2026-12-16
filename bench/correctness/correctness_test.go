//go:build bench

// Package correctness runs Phase 4 checks that need a controlled clock: the real ingest HTTP
// handler, the real worker, the real site and salt stores and a real Postgres, wired as in
// cmd/server, except that the handler's clock (Handler.Now, an existing field) is set by the
// test. Nothing in the application is changed.
//
//	TEST_DATABASE_URL=postgres://tally:tally@127.0.0.1:5442/tally_bench?sslmode=disable \
//	  go test -tags bench -count=1 -v ./bench/correctness
//
// The build tag keeps these out of `go test ./...`. The database is truncated.
package correctness

import (
	"context"
	"crypto/rand"
	"fmt"
	"io"
	"log/slog"
	mrand "math/rand/v2"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Gitax18/tally/internal/clientip"
	"github.com/Gitax18/tally/internal/geo"
	"github.com/Gitax18/tally/internal/ingest"
	"github.com/Gitax18/tally/internal/ratelimit"
	"github.com/Gitax18/tally/internal/sites"
	"github.com/Gitax18/tally/internal/testdb"
	"github.com/Gitax18/tally/internal/visitor"
)

var quiet = slog.New(slog.NewTextHandler(io.Discard, nil))

var userAgents = []string{
	"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
	"Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
	"Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0",
}

// rig is the ingest path as cmd/server wires it, with a settable clock.
type rig struct {
	pool    *pgxpool.Pool
	h       *ingest.Handler
	w       *ingest.Worker
	c       *ingest.Counters
	now     time.Time
	siteIDs map[string]string // domain -> id
}

func newRig(t *testing.T, domains ...string) *rig {
	t.Helper()
	pool := testdb.New(t)
	ctx := context.Background()
	store := sites.NewStore(pool, quiet)
	r := &rig{pool: pool, c: &ingest.Counters{}, siteIDs: map[string]string{}}
	for _, d := range domains {
		s, err := store.Create(ctx, d, d, "UTC")
		if err != nil {
			t.Fatal(err)
		}
		r.siteIDs[d] = s.ID
	}
	r.w = ingest.NewWorker(pool, quiet, r.c, 100_000, nil)
	r.h = &ingest.Handler{
		Sites: store, Salts: visitor.NewSalts(pool), Geo: &geo.DB{}, Queue: r.w,
		IPs:     clientip.Resolver{TrustProxy: true},
		Limiter: ratelimit.New(30, 10*time.Second), Counters: r.c, Logger: quiet,
		Now: func() time.Time { return r.now },
	}
	go r.w.Run(context.WithoutCancel(ctx))
	return r
}

// pageview sends one tracker request through the real handler at the rig's clock.
func (r *rig) pageview(t *testing.T, domain string, v int, path string, at time.Time) {
	t.Helper()
	r.now = at
	body := fmt.Sprintf(`{"s":%q,"n":"pageview","u":"https://%s%s","r":"","w":1440}`, r.siteIDs[domain], domain, path)
	req := httptest.NewRequest(http.MethodPost, "/e", strings.NewReader(body))
	req.Header.Set("User-Agent", userAgents[v%len(userAgents)])
	req.Header.Set("X-Forwarded-For", ip(v).String())
	rec := httptest.NewRecorder()
	r.h.Event(rec, req)
	if rec.Code != http.StatusAccepted {
		t.Fatalf("visitor %d: status %d %s", v, rec.Code, rec.Body.String())
	}
}

// drain waits until the worker has stored everything accepted so far.
func (r *rig) drain(t *testing.T) {
	t.Helper()
	deadline := time.Now().Add(2 * time.Minute)
	for r.w.Len() > 0 || r.c.Stored.Load()+r.c.Failed.Load() < r.c.Accepted.Load() {
		if time.Now().After(deadline) {
			t.Fatal("worker did not drain")
		}
		time.Sleep(10 * time.Millisecond)
	}
	if f := r.c.Failed.Load(); f != 0 {
		t.Fatalf("%d writes failed", f)
	}
}

func ip(v int) netip.Addr { return netip.AddrFrom4([4]byte{10, byte(v >> 16), byte(v >> 8), byte(v)}) }

func count(t *testing.T, pool *pgxpool.Pool, sql string, args ...any) int64 {
	t.Helper()
	var n int64
	if err := pool.QueryRow(context.Background(), sql, args...).Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}

// TestMidnightRollover: N visitors each view 3 pages across 00:00 UTC (gaps of 20 and 10 minutes,
// all within the 30-minute timeout). Each must be one visit, though the visitor ID's salt changes
// at midnight. A control group of M visitors waits 31 minutes across midnight and must be split
// into two visits, which shows the check can detect a split.
func TestMidnightRollover(t *testing.T) {
	const n, control = 5000, 500
	r := newRig(t, "bench.example")
	day := time.Date(2026, 12, 14, 0, 0, 0, 0, time.UTC)
	first := func(v int) time.Time {
		return day.Add(23*time.Hour + 40*time.Minute + time.Duration(v%1200)*time.Second)
	}

	for v := range n + control {
		r.pageview(t, "bench.example", v, fmt.Sprintf("/first/%d", v), first(v))
	}
	for v := range n {
		r.pageview(t, "bench.example", v, "/second", first(v).Add(20*time.Minute)) // crosses 00:00
	}
	for v := n; v < n+control; v++ {
		r.pageview(t, "bench.example", v, "/late", first(v).Add(31*time.Minute)) // timeout
	}
	for v := range n {
		r.pageview(t, "bench.example", v, "/third", first(v).Add(30*time.Minute))
	}
	r.drain(t)

	sessions := count(t, r.pool, `SELECT count(*) FROM sessions WHERE entry_path LIKE '/first/%' AND exit_path = '/third' AND pageviews = 3`)
	crossing := count(t, r.pool, `SELECT count(*) FROM sessions WHERE pageviews = 3 AND started_at < $1 AND last_seen_at >= $1`, day.AddDate(0, 0, 1))
	total := count(t, r.pool, `SELECT count(*) FROM sessions`)
	events := count(t, r.pool, `SELECT count(*) FROM events`)
	lateSplit := count(t, r.pool, `SELECT count(*) FROM sessions WHERE entry_path = '/late'`)
	t.Logf("crossing visitors=%d: one 3-pageview visit for %d, of which spanning 00:00 UTC: %d", n, sessions, crossing)
	t.Logf("control (31-min gap) visitors=%d: second visit started for %d", control, lateSplit)
	t.Logf("total sessions=%d (want %d), events=%d (want %d)", total, n+2*control, events, 3*n+2*control)
	if sessions != n || crossing != n || lateSplit != control || total != n+2*control || events != 3*n+2*control {
		t.Fatal("midnight rollover: mismatch (see log)")
	}
}

// TestVisitorIDs: for N visitors (distinct IP, 4 user agents) on two sites, compare the stored
// visitor IDs: day 1 10:00 and day 1 11:00 on site A (two visits, 60 min apart), day 1 10:01 on
// site B, and day 2 12:00 on site A.
func TestVisitorIDs(t *testing.T) {
	const n = 10000
	r := newRig(t, "a.example", "b.example")
	d1 := time.Date(2026, 12, 14, 10, 0, 0, 0, time.UTC)
	d2 := d1.AddDate(0, 0, 1).Add(2 * time.Hour)
	for v := range n {
		r.pageview(t, "a.example", v, fmt.Sprintf("/d1a/%d", v), d1)
		r.pageview(t, "b.example", v, fmt.Sprintf("/d1b/%d", v), d1.Add(time.Minute))
	}
	for v := range n {
		r.pageview(t, "a.example", v, fmt.Sprintf("/d1a-later/%d", v), d1.Add(time.Hour))
	}
	for v := range n {
		r.pageview(t, "a.example", v, fmt.Sprintf("/d2a/%d", v), d2)
	}
	r.drain(t)

	ids := map[string]map[int]int64{}
	rows, err := r.pool.Query(context.Background(), `SELECT entry_path, visitor_id FROM sessions`)
	if err != nil {
		t.Fatal(err)
	}
	for rows.Next() {
		var path string
		var id int64
		if err := rows.Scan(&path, &id); err != nil {
			t.Fatal(err)
		}
		var group string
		var v int
		parts := strings.Split(path, "/")
		group = parts[1]
		_, _ = fmt.Sscan(parts[2], &v)
		if ids[group] == nil {
			ids[group] = map[int]int64{}
		}
		ids[group][v] = id
	}
	rows.Close()
	for _, g := range []string{"d1a", "d1a-later", "d1b", "d2a"} {
		if len(ids[g]) != n {
			t.Fatalf("%s: %d visits, want %d", g, len(ids[g]), n)
		}
	}
	var sameDay, crossSite, crossDay int
	for v := range n {
		if ids["d1a"][v] == ids["d1a-later"][v] {
			sameDay++
		}
		if ids["d1a"][v] == ids["d1b"][v] {
			crossSite++
		}
		if ids["d1a"][v] == ids["d2a"][v] {
			crossDay++
		}
	}
	overlap := func(a, b map[int]int64) int {
		set := map[int64]bool{}
		for _, id := range a {
			set[id] = true
		}
		k := 0
		for _, id := range b {
			if set[id] {
				k++
			}
		}
		return k
	}
	distinct := map[int64]bool{}
	for _, id := range ids["d1a"] {
		distinct[id] = true
	}
	t.Logf("visitors=%d", n)
	t.Logf("same IP+UA, same site, same day, 60 min apart: same ID for %d / %d", sameDay, n)
	t.Logf("same IP+UA, different site, same day: same ID for %d / %d; any overlap between the sites' ID sets: %d", crossSite, n, overlap(ids["d1a"], ids["d1b"]))
	t.Logf("same IP+UA, same site, next day: same ID for %d / %d; any overlap between the days' ID sets: %d", crossDay, n, overlap(ids["d1a"], ids["d2a"]))
	t.Logf("distinct IDs among %d visitors on one site and day: %d", n, len(distinct))
	if sameDay != n || crossSite != 0 || crossDay != 0 || len(distinct) != n {
		t.Fatal("visitor ID properties: mismatch (see log)")
	}
}

// TestCollisions hashes N distinct (IP, user agent) inputs for one site and salt, as visitor.Hash
// does in production, and counts IDs that occur more than once. 3 random salts at 1M, 1 at 10M.
func TestCollisions(t *testing.T) {
	for _, tc := range []struct{ n, runs int }{{1_000_000, 3}, {10_000_000, 1}} {
		for run := range tc.runs {
			salt := make([]byte, 32)
			_, _ = rand.Read(salt)
			rng := mrand.New(mrand.NewPCG(uint64(run), uint64(tc.n))) // #nosec G404 -- test data
			seen := make(map[int64]struct{}, tc.n)
			collisions := 0
			start := time.Now()
			for i := range tc.n {
				// Distinct inputs: a unique IPv4 per i (i < 2^32) and a random user agent.
				a := netip.AddrFrom4([4]byte{byte(i >> 24), byte(i >> 16), byte(i >> 8), byte(i)})
				id := visitor.Hash(salt, "abcdefghij", a, userAgents[rng.IntN(len(userAgents))])
				if _, dup := seen[id]; dup {
					collisions++
				}
				seen[id] = struct{}{}
			}
			t.Logf("n=%d run=%d: collisions=%d (%.1fs, %.0f hashes/s)", tc.n, run+1, collisions,
				time.Since(start).Seconds(), float64(tc.n)/time.Since(start).Seconds())
		}
	}
}
