\timing off
SELECT version();
ALTER SYSTEM SET autovacuum = off; SELECT pg_reload_conf();
DROP TABLE IF EXISTS posts_counter;
CREATE TABLE posts_counter (id int PRIMARY KEY, title text, view_count int NOT NULL DEFAULT 0);
INSERT INTO posts_counter SELECT g, 'Post number ' || g, 0 FROM generate_series(1, 100000) g;
ANALYZE posts_counter;
SELECT 'after insert' step, pg_size_pretty(pg_relation_size('posts_counter')) heap, pg_size_pretty(pg_indexes_size('posts_counter')) idx, n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname='posts_counter';
DO $$ BEGIN FOR i IN 1..5 LOOP UPDATE posts_counter SET view_count = view_count + 1; END LOOP; END $$;
SELECT pg_sleep(1);
SELECT 'after 5 full updates' step, pg_size_pretty(pg_relation_size('posts_counter')) heap, pg_size_pretty(pg_indexes_size('posts_counter')) idx, n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname='posts_counter';
\timing on
SELECT count(*) FROM posts_counter;
\timing off
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT count(*) FROM posts_counter;
VACUUM (VERBOSE) posts_counter;
SELECT pg_sleep(1);
SELECT 'after VACUUM' step, pg_size_pretty(pg_relation_size('posts_counter')) heap, pg_size_pretty(pg_indexes_size('posts_counter')) idx, n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname='posts_counter';
UPDATE posts_counter SET view_count = view_count + 1;
SELECT 'one more update after VACUUM' step, pg_size_pretty(pg_relation_size('posts_counter')) heap;
VACUUM FULL posts_counter;
SELECT 'after VACUUM FULL' step, pg_size_pretty(pg_relation_size('posts_counter')) heap, pg_size_pretty(pg_indexes_size('posts_counter')) idx;
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT count(*) FROM posts_counter;
-- long transaction holds back cleanup
SELECT 'xmin horizon demo' step;
