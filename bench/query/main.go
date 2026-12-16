// Command query times the dashboard's API requests against a running server: each one -runs
// times after one warm-up, plus a whole dashboard page load (the same 15 requests the Next.js
// page sends in parallel). It prints tab-separated: period, request, median, min, max (ms).
package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"slices"
	"sync"
	"time"
)

var dims = []string{"source", "referrer", "utm_source", "utm_medium", "utm_campaign", "page", "entry_page",
	"exit_page", "country", "browser", "os", "device"}

var client = &http.Client{Timeout: 5 * time.Minute, Transport: &http.Transport{MaxIdleConnsPerHost: 32}}

func main() {
	target := flag.String("target", "http://127.0.0.1:8093", "server base URL")
	secret := flag.String("secret", "", "API_SECRET")
	site := flag.String("site", "seedsite01", "site ID")
	runs := flag.Int("runs", 10, "timed runs per request")
	flag.Parse()
	ctx := context.Background()
	base := *target + "/v1/sites/" + *site

	get := func(url string) error {
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
		if err != nil {
			return err
		}
		req.Header.Set("Authorization", "Bearer "+*secret)
		resp, err := client.Do(req)
		if err != nil {
			return err
		}
		defer func() { _ = resp.Body.Close() }()
		if _, err := io.Copy(io.Discard, resp.Body); err != nil {
			return err
		}
		if resp.StatusCode != http.StatusOK {
			return fmt.Errorf("status %d", resp.StatusCode)
		}
		return nil
	}
	measure := func(period, name string, urls ...string) {
		var times []float64
		for i := range *runs + 1 {
			start := time.Now()
			errs := make(chan error, len(urls))
			var wg sync.WaitGroup
			for _, u := range urls {
				wg.Add(1)
				go func() {
					defer wg.Done()
					errs <- get(u)
				}()
			}
			wg.Wait()
			close(errs)
			for err := range errs {
				if err != nil {
					fmt.Printf("%s\t%s\tERROR %v\n", period, name, err)
					return
				}
			}
			if i > 0 { // the first run is the warm-up
				times = append(times, float64(time.Since(start).Microseconds())/1000)
			}
		}
		slices.Sort(times)
		median := (times[(len(times)-1)/2] + times[len(times)/2]) / 2
		fmt.Printf("%s\t%s\t%.1f\t%.1f\t%.1f\n", period, name, median, times[0], times[len(times)-1])
		_ = os.Stdout.Sync()
	}

	measure("-", "realtime", base+"/realtime")
	measure("-", "sites list", *target+"/v1/sites")
	for _, p := range []string{"today", "30d", "12mo"} {
		q := "?period=" + p
		page := []string{base, base + "/summary" + q, base + "/timeseries" + q, base + "/realtime"}
		measure(p, "summary", base+"/summary"+q)
		measure(p, "summary filtered country:US", base+"/summary"+q+"&filters=country:US")
		measure(p, "timeseries", base+"/timeseries"+q)
		for _, d := range dims {
			u := base + "/breakdown" + q + "&dimension=" + d + "&limit=10"
			page = append(page, u)
			measure(p, "breakdown "+d, u)
		}
		measure(p, "PAGE LOAD (all requests in parallel)", page...)
	}
}
