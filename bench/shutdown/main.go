// Command shutdown checks two things against the real server binary and a real Postgres:
//
//  1. Graceful shutdown under load: send pageviews at -rps, SIGTERM the server while it is still
//     sending (at -after, or once the queue holds -queue events), keep sending for 3 more seconds,
//     then compare the 202 responses with the rows in the events table.
//
//  2. Restart in the middle of visits: -visitors visitors each send a pageview of /a and a 4 s
//     engagement ping, the server is restarted, then each sends a pageview of /b, a ping for /b and
//     another ping for /a (whose pageview the new process only knows from the database).
//     Expected: one visit per visitor, 2 pageviews (/a -> /b), 12 s engaged, /a 8 s, /b 4 s,
//     no orphaned pings.
//
//     go run ./bench/shutdown -server <binary> -db <url> -hash <ADMIN_PASSWORD_HASH> -mode shutdown -after 10s
//     go run ./bench/shutdown ... -mode restart -visitors 1000
//
// Only pageviews are sent in shutdown mode, so every 202 that was not a "queue full" drop must
// become exactly one events row.
package main

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	port   = "8092"
	base   = "http://127.0.0.1:" + port
	secret = "bench-api-secret-0123456789abcdef0123456789"
	ua     = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15"
)

type opts struct {
	server, db, hash, mode, timeout, logPath string
	rps, visitors, queue                     int
	after                                    time.Duration
}

// started holds every server process this run started, so fatal can stop them: a failed run must
// not leave a server listening on the port for the next run to talk to.
var started struct {
	sync.Mutex
	procs []*os.Process
}

var client = &http.Client{Timeout: 10 * time.Second, Transport: &http.Transport{MaxIdleConnsPerHost: 1024}}

func main() {
	var o opts
	flag.StringVar(&o.server, "server", "", "server binary")
	flag.StringVar(&o.db, "db", "", "DATABASE_URL (benchmark database; it is emptied)")
	flag.StringVar(&o.hash, "hash", "", "ADMIN_PASSWORD_HASH")
	flag.StringVar(&o.mode, "mode", "shutdown", "shutdown or restart")
	flag.StringVar(&o.timeout, "timeout", "", "SHUTDOWN_TIMEOUT for the server (empty: its default, 25s)")
	flag.StringVar(&o.logPath, "log", "", "write the server's log here")
	flag.IntVar(&o.rps, "rps", 1000, "pageviews per second")
	flag.IntVar(&o.visitors, "visitors", 2000, "simulated visitors")
	flag.IntVar(&o.queue, "queue", 0, "SIGTERM once the queue holds this many events (0: use -after)")
	flag.DurationVar(&o.after, "after", 10*time.Second, "SIGTERM after this long")
	flag.Parse()
	if o.server == "" || o.db == "" || o.hash == "" {
		fatal("-server, -db and -hash are required")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, o.db)
	if err != nil {
		fatal("%v", err)
	}
	defer pool.Close()
	if _, err := pool.Exec(ctx, `TRUNCATE events, sessions, salts, sites RESTART IDENTITY CASCADE`); err != nil {
		fatal("%v", err)
	}
	var out map[string]any
	switch o.mode {
	case "shutdown":
		out = shutdown(ctx, o, pool)
	case "restart":
		out = restart(ctx, o, pool)
	default:
		fatal("unknown -mode %q", o.mode)
	}
	b, _ := json.Marshal(out)
	fmt.Println(string(b))
}

type server struct {
	cmd  *exec.Cmd
	log  *bytes.Buffer
	mu   sync.Mutex
	done chan struct{}
	code int
	exit time.Time
}

func start(ctx context.Context, o opts) *server {
	cmd := exec.CommandContext(ctx, o.server) // #nosec G204 -- binary path from a flag, run on purpose
	cmd.Env = append(os.Environ(),
		"DATABASE_URL="+o.db, "API_SECRET="+secret, "ADMIN_PASSWORD_HASH="+o.hash, "PORT="+port,
		"LISTEN_HOST=127.0.0.1", "TRUST_PROXY=true", "GEOIP_DOWNLOAD=false", "LOG_LEVEL=info")
	if o.timeout != "" {
		cmd.Env = append(cmd.Env, "SHUTDOWN_TIMEOUT="+o.timeout)
	}
	s := &server{cmd: cmd, log: &bytes.Buffer{}, done: make(chan struct{})}
	cmd.Stdout = &lockedWriter{s: s}
	cmd.Stderr = cmd.Stdout
	if err := cmd.Start(); err != nil {
		fatal("start: %v", err)
	}
	started.Lock()
	started.procs = append(started.procs, cmd.Process)
	started.Unlock()
	go func() {
		err := cmd.Wait()
		var exit *exec.ExitError
		if errors.As(err, &exit) {
			s.code = exit.ExitCode()
		}
		s.exit = time.Now()
		close(s.done)
	}()
	for range 100 {
		if resp, err := get(ctx, "/healthz"); err == nil {
			_ = resp.Body.Close()
			return s
		}
		time.Sleep(100 * time.Millisecond)
	}
	fatal("server did not start:\n%s", s.log.String())
	return nil
}

type lockedWriter struct{ s *server }

func (w *lockedWriter) Write(p []byte) (int, error) {
	w.s.mu.Lock()
	defer w.s.mu.Unlock()
	return w.s.log.Write(p)
}

// logField returns a field of the first JSON log line whose msg is msg.
func (s *server) logField(msg, field string) (any, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sc := bufio.NewScanner(bytes.NewReader(s.log.Bytes()))
	for sc.Scan() {
		var m map[string]any
		if json.Unmarshal(sc.Bytes(), &m) == nil && m["msg"] == msg {
			v, ok := m[field]
			return v, ok
		}
	}
	return nil, false
}

func (s *server) saveLog(path string) {
	if path == "" {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	_ = os.WriteFile(path, s.log.Bytes(), 0o600)
}

func createSite(ctx context.Context) string {
	req, _ := http.NewRequestWithContext(ctx, http.MethodPost, base+"/v1/sites",
		strings.NewReader(`{"name":"bench","domain":"bench.example","timezone":"UTC"}`))
	req.Header.Set("Authorization", "Bearer "+secret)
	req.Header.Set("Content-Type", "application/json")
	resp, err := client.Do(req)
	if err != nil {
		fatal("create site: %v", err)
	}
	defer func() { _ = resp.Body.Close() }()
	var site struct{ ID string }
	if err := json.NewDecoder(resp.Body).Decode(&site); err != nil || site.ID == "" {
		fatal("create site: %v", err)
	}
	return site.ID
}

type usage struct {
	Accepted, Stored, Dropped, Failed, Orphaned, Queued int64
}

func getUsage(ctx context.Context) (usage, error) {
	req, _ := http.NewRequestWithContext(ctx, http.MethodGet, base+"/v1/usage", nil)
	req.Header.Set("Authorization", "Bearer "+secret)
	resp, err := client.Do(req)
	if err != nil {
		return usage{}, err
	}
	defer func() { _ = resp.Body.Close() }()
	var body struct{ Ingest usage }
	err = json.NewDecoder(resp.Body).Decode(&body)
	return body.Ingest, err
}

func get(ctx context.Context, path string) (*http.Response, error) {
	req, _ := http.NewRequestWithContext(ctx, http.MethodGet, base+path, nil)
	return client.Do(req)
}

func event(ctx context.Context, site string, visitor int, kind, path string) (int, error) {
	body := fmt.Sprintf(`{"s":%q,"n":%q,"u":"https://bench.example%s","r":"","w":1440,"e":4000}`, site, kind, path)
	req, _ := http.NewRequestWithContext(ctx, http.MethodPost, base+"/e", strings.NewReader(body))
	req.Header.Set("Content-Type", "text/plain")
	req.Header.Set("User-Agent", ua)
	req.Header.Set("X-Forwarded-For", fmt.Sprintf("10.%d.%d.%d", visitor>>16&255, visitor>>8&255, visitor&255))
	resp, err := client.Do(req)
	if err != nil {
		return 0, err
	}
	_, _ = io.Copy(io.Discard, resp.Body)
	_ = resp.Body.Close()
	return resp.StatusCode, nil
}

func shutdown(ctx context.Context, o opts, pool *pgxpool.Pool) map[string]any {
	srv := start(ctx, o)
	site := createSite(ctx)

	var sent, ok202, other, errs atomic.Int64
	stop := make(chan struct{})
	var senders sync.WaitGroup
	senders.Add(1)
	go func() { // open loop: one request every 1/rps, each in its own goroutine
		defer senders.Done()
		interval := time.Second / time.Duration(o.rps)
		begin := time.Now()
		for i := 0; ; i++ {
			select {
			case <-stop:
				return
			default:
			}
			if d := time.Until(begin.Add(time.Duration(i) * interval)); d > 0 {
				time.Sleep(d)
			}
			senders.Add(1)
			sent.Add(1)
			go func(i int) {
				defer senders.Done()
				code, err := event(ctx, site, i%o.visitors, "pageview", fmt.Sprintf("/p/%d", i%20))
				switch {
				case err != nil:
					errs.Add(1)
				case code == http.StatusAccepted:
					ok202.Add(1)
				default:
					other.Add(1)
				}
			}(i)
		}
	}()

	// Wait for the trigger while polling the queue.
	began := time.Now()
	var last usage
	for {
		u, err := getUsage(ctx)
		if err == nil {
			last = u
		}
		if (o.queue > 0 && last.Queued >= int64(o.queue)) || (o.queue == 0 && time.Since(began) >= o.after) {
			break
		}
		if time.Since(began) > 2*time.Minute {
			fatal("trigger not reached; last usage %+v", last)
		}
		time.Sleep(100 * time.Millisecond)
	}
	sigAt := time.Now()
	if err := srv.cmd.Process.Signal(syscall.SIGTERM); err != nil {
		fatal("signal: %v", err)
	}
	time.Sleep(3 * time.Second) // traffic keeps arriving during the shutdown
	close(stop)
	senders.Wait()
	<-srv.done
	exitAfter := srv.exit.Sub(sigAt)
	srv.saveLog(o.logPath)

	var rows int64
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM events`).Scan(&rows); err != nil {
		fatal("%v", err)
	}
	drained, _ := srv.logField("queue drained", "events")
	left, _ := srv.logField("queue did not drain in time", "left")
	return map[string]any{
		"mode": "shutdown", "rps": o.rps, "shutdown_timeout": o.timeout,
		"sigterm_after_s": sigAt.Sub(began).Seconds(), "queue_at_last_poll": last.Queued,
		"dropped_at_last_poll": last.Dropped, "sent": sent.Load(), "status_202": ok202.Load(),
		"status_other": other.Load(), "client_errors": errs.Load(), "events_rows": rows,
		"lost": ok202.Load() - last.Dropped - rows, "log_queue_drained": drained, "log_left": left,
		"exit_code": srv.code, "exit_after_sigterm_s": exitAfter.Seconds(),
	}
}

func restart(ctx context.Context, o opts, pool *pgxpool.Pool) map[string]any {
	srv := start(ctx, o)
	site := createSite(ctx)
	bad := 0
	send := func(kind, path string) {
		var wg sync.WaitGroup
		var n atomic.Int64
		sem := make(chan struct{}, 64)
		for v := range o.visitors {
			wg.Add(1)
			sem <- struct{}{}
			go func() {
				defer wg.Done()
				defer func() { <-sem }()
				if code, err := event(ctx, site, v, kind, path); err != nil || code != http.StatusAccepted {
					n.Add(1)
				}
			}()
		}
		wg.Wait()
		bad += int(n.Load())
	}
	waitDrained := func() usage {
		for {
			u, err := getUsage(ctx)
			if err == nil && u.Queued == 0 && u.Stored+u.Failed == u.Accepted {
				return u
			}
			time.Sleep(50 * time.Millisecond)
		}
	}
	send("pageview", "/a")
	send("engagement", "/a")
	before := waitDrained()
	_ = srv.cmd.Process.Signal(syscall.SIGTERM)
	<-srv.done
	srv.saveLog(o.logPath + ".1")

	restartAt := time.Now()
	srv2 := start(ctx, o)
	restartS := time.Since(restartAt).Seconds()
	send("pageview", "/b")
	send("engagement", "/b")
	send("engagement", "/a") // the /a pageview is not in the new process's memory: found in the database
	after := waitDrained()
	_ = srv2.cmd.Process.Signal(syscall.SIGTERM)
	<-srv2.done
	srv2.saveLog(o.logPath + ".2")

	var sessions, events, twoPV, engagedOK, eventsEngaged int64
	err := pool.QueryRow(ctx, `
		SELECT (SELECT count(*) FROM sessions),
		       (SELECT count(*) FROM events),
		       (SELECT count(*) FROM sessions WHERE pageviews = 2 AND entry_path = '/a' AND exit_path = '/b'),
		       (SELECT count(*) FROM sessions WHERE engaged_ms = 12000),
		       (SELECT count(*) FROM events WHERE (path = '/a' AND engaged_ms = 8000) OR (path = '/b' AND engaged_ms = 4000))`).
		Scan(&sessions, &events, &twoPV, &engagedOK, &eventsEngaged)
	if err != nil {
		fatal("%v", err)
	}
	return map[string]any{
		"mode": "restart", "visitors": o.visitors, "non_202": bad, "restart_to_healthy_s": restartS,
		"sessions": sessions, "duplicate_visits": sessions - int64(o.visitors), "events": events,
		"sessions_with_2_pageviews_a_to_b": twoPV, "sessions_engaged_12000ms": engagedOK,
		"events_with_expected_engagement": eventsEngaged,
		"orphaned_before_restart":         before.Orphaned, "orphaned_after_restart": after.Orphaned,
		"failed": before.Failed + after.Failed,
	}
}

func fatal(format string, args ...any) {
	fmt.Fprintf(os.Stderr, "shutdown: "+format+"\n", args...)
	started.Lock()
	for _, p := range started.procs {
		_ = p.Kill()
	}
	started.Unlock()
	os.Exit(1)
}
