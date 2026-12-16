// Command retention times the real retention job (retention.Job.Once) on a seeded benchmark
// database. It picks "now" so that exactly the oldest -days days of the seeded site fall outside
// the 24-month retention window, then deletes them.
package main

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"log/slog"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Gitax18/tally/internal/retention"
	"github.com/Gitax18/tally/internal/visitor"
)

const months = 24

func main() {
	url := flag.String("db", "", "DATABASE_URL of the benchmark database (rows are deleted)")
	days := flag.Int("days", 1, "days of the oldest data to expire")
	flag.Parse()
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, *url)
	if err != nil {
		fatal(err)
	}
	defer pool.Close()
	var oldest time.Time
	if err := pool.QueryRow(ctx, `SELECT min(ts) FROM events WHERE site_id = 'seedsite01'`).Scan(&oldest); err != nil {
		fatal(err)
	}
	now := oldest.AddDate(0, 0, *days).AddDate(0, months, 0)
	job := &retention.Job{Pool: pool, Salts: visitor.NewSalts(pool), Months: months,
		Logger: slog.New(slog.NewTextHandler(io.Discard, nil))}
	start := time.Now()
	res, err := job.Once(ctx, now)
	if err != nil {
		fatal(err)
	}
	took := time.Since(start)
	b, _ := json.Marshal(map[string]any{"days": *days, "events": res.Events, "sessions": res.Sessions,
		"seconds": took.Seconds(), "events_per_s": float64(res.Events) / took.Seconds(),
		"started": start.Format(time.RFC3339Nano), "ran": res.Ran})
	fmt.Println(string(b))
}

func fatal(err error) {
	fmt.Fprintln(os.Stderr, "retention:", err)
	os.Exit(1)
}
