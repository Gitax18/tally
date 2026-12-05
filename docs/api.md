# API

Everything the dashboard shows comes from a small JSON API on the service. Send
`Authorization: Bearer $API_SECRET` with every request.

| Method and path | Returns |
|---|---|
| `GET /v1/sites` | Every site |
| `POST /v1/sites` | A new site, from `name`, `domain` and `timezone` |
| `GET` `PATCH` `DELETE /v1/sites/{id}` | One site |
| `GET /v1/sites/{id}/summary` | The six metrics, the previous period's, and the change |
| `GET /v1/sites/{id}/timeseries` | Every metric per bucket (`interval`: `hour`, `day`, `month`), with the previous period |
| `GET /v1/sites/{id}/breakdown` | Top values of a `dimension`, with `limit` (1 to 1000) and `search` |
| `GET /v1/sites/{id}/realtime` | Visitors in the last 5 minutes |
| `GET /v1/usage` | Database size against `DB_LIMIT_MB`, and ingest counters |
| `GET /v1/timezones` | The time zones a site can use |

The stats endpoints take a `period` (`today`, `yesterday`, `7d`, `30d`, `month`, `last_month`,
`12mo`, or `custom` with `from` and `to` as `YYYY-MM-DD`) and optional `filters` such as
`source:Google,country:IN`, with each value URL-encoded. Filterable dimensions are `source`,
`referrer`, `utm_source`, `utm_medium`, `utm_campaign`, `page`, `entry_page`, `exit_page`,
`country`, `browser`, `os`, `device` and `hostname`.

```sh
curl -s -H "Authorization: Bearer $API_SECRET" \
  "https://a.example.com/v1/sites/k3j9x2a0bq/summary?period=30d"
```

```json
{
  "period": { "name": "30d", "from": "2026-10-28T00:00:00+01:00", "to": "2026-11-27T00:00:00+01:00" },
  "current": {
    "visitors": 3413, "visits": 4001, "pageviews": 8443,
    "views_per_visit": 2.11, "bounce_rate": 46.7, "visit_duration": 70.8
  },
  "change": { "visitors": 35.8, "visits": 35.4, "pageviews": 35.3, "bounce_rate": -1 }
}
```

The response above is shortened. Durations are in seconds, rates in percent, and the bounce rate's
change in percentage points.
