-- Rows and on-disk bytes per table (heap+TOAST, indexes, total) and bytes per row.
SELECT t AS table, n AS rows,
       pg_table_size(t::regclass) AS table_bytes, pg_indexes_size(t::regclass) AS index_bytes,
       pg_total_relation_size(t::regclass) AS total_bytes,
       round(pg_total_relation_size(t::regclass)::numeric / nullif(n, 0), 1) AS total_bytes_per_row
FROM (SELECT 'events' AS t, (SELECT count(*) FROM events) AS n
      UNION ALL SELECT 'sessions', (SELECT count(*) FROM sessions)) x;
