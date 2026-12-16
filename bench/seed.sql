-- Synthetic dataset for Phase 5. Run with psql -v events=N against the BENCHMARK database only:
-- it empties every table. N pageview events (±1%) for one site, spread evenly in time over the
-- last 730 days (the 24-month retention default), inserted in time order as ingest would.
-- Visits have 1 to 9 pageviews (mean about 2.1); about 15% share a visitor ID with a neighbour.
-- Rows are written once, never updated, so tables are more compact than after real ingest.
\set ON_ERROR_STOP on
SET work_mem = '256MB';
SET synchronous_commit = off;
SELECT setseed(0.42);
TRUNCATE events, sessions, salts, sites RESTART IDENTITY CASCADE;
INSERT INTO sites (id, name, domain, timezone, last_event_at) VALUES
  ('seedsite01', 'Seeded', 'seed.example', 'Europe/Berlin', now()),
  ('ingestsite', 'Ingest', 'bench.example', 'UTC', NULL);

CREATE TEMP TABLE s AS
SELECT g::bigint AS id,
       now() - interval '730 days' * (1 - g::float8 / n) - interval '6 minutes' AS started_at,
       hashtextextended(floor(g * 0.85)::text, 0) AS visitor_id,
       -- geometric: another pageview with probability 0.52, at most 9
       least(9, 1 + floor(ln(1 - random()) / ln(0.52))::int) AS pv,
       (ARRAY['','','','Google','Google','GitHub','Hacker News','Reddit','DuckDuckGo','Bing','newsletter','chatgpt.com'])[1 + floor(random()*12)::int] AS source,
       (ARRAY['','','','google.com','google.com','github.com','news.ycombinator.com','reddit.com','duckduckgo.com','bing.com','t.co','lobste.rs'])[1 + floor(random()*12)::int] AS referrer,
       (ARRAY['','','','','','','','','newsletter','chatgpt.com'])[1 + floor(random()*10)::int] AS utm_source,
       (ARRAY['','','','','','','','','email','social'])[1 + floor(random()*10)::int] AS utm_medium,
       (ARRAY['','','','','','','','','november','launch'])[1 + floor(random()*10)::int] AS utm_campaign,
       (ARRAY['US','US','US','US','US','IN','IN','DE','DE','GB','CA','FR','NL','BR','JP','AU','SE','PL',''])[1 + floor(random()*19)::int] AS country,
       (ARRAY['Chrome','Chrome','Chrome','Chrome','Safari','Safari','Safari','Firefox','Edge','Samsung Browser'])[1 + floor(random()*10)::int] AS browser,
       (ARRAY['Windows','Windows','macOS','macOS','iOS','iOS','Android','Linux'])[1 + floor(random()*8)::int] AS os,
       (ARRAY['Desktop','Desktop','Desktop','Mobile','Mobile','Tablet'])[1 + floor(random()*6)::int] AS device
FROM (SELECT round(:events / 2.079)::bigint AS n) c, generate_series(1, c.n) g;

CREATE TEMP TABLE e AS
SELECT s.id AS session_id, k, s.started_at + (k - 1) * interval '40 seconds' AS ts,
       -- 500 distinct paths, skewed towards the low numbers
       '/p/' || floor(power(random(), 3) * 500)::int AS path,
       CASE WHEN random() < 0.8 THEN (random() * 60000)::bigint ELSE 0 END AS engaged_ms
FROM s, generate_series(1, s.pv) k;
CREATE INDEX ON e (session_id, k);
ANALYZE s; ANALYZE e;

INSERT INTO sessions (id, site_id, visitor_id, started_at, last_seen_at, pageviews, engaged_ms, entry_path, exit_path,
                      hostname, source, referrer, utm_source, utm_medium, utm_campaign, country, browser, os, device)
OVERRIDING SYSTEM VALUE
SELECT s.id, 'seedsite01', s.visitor_id, s.started_at, a.last_ts, s.pv, a.engaged, a.entry_path, a.exit_path,
       'seed.example', s.source, s.referrer, s.utm_source, s.utm_medium, s.utm_campaign, s.country, s.browser, s.os, s.device
FROM s JOIN (
  SELECT session_id, max(ts) AS last_ts, sum(engaged_ms) AS engaged,
         (array_agg(path ORDER BY k))[1] AS entry_path, (array_agg(path ORDER BY k DESC))[1] AS exit_path
  FROM e GROUP BY session_id) a ON a.session_id = s.id
ORDER BY s.started_at;

INSERT INTO events (site_id, session_id, visitor_id, ts, name, path, engaged_ms, hostname, source, referrer,
                    utm_source, utm_medium, utm_campaign, country, browser, os, device)
SELECT 'seedsite01', s.id, s.visitor_id, e.ts, 'pageview', e.path, e.engaged_ms, 'seed.example', s.source, s.referrer,
       s.utm_source, s.utm_medium, s.utm_campaign, s.country, s.browser, s.os, s.device
FROM e JOIN s ON s.id = e.session_id
ORDER BY e.ts;

SELECT setval(pg_get_serial_sequence('sessions', 'id'), (SELECT max(id) FROM sessions));
VACUUM (ANALYZE) events;
VACUUM (ANALYZE) sessions;
