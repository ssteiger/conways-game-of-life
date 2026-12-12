-- The activity-logs page and the my-app Logger were removed, so nothing reads
-- or writes public.logs any more.
drop table if exists public.logs;
