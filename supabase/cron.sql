-- Run in the Supabase SQL editor after `npm run db:migrate`.
-- Expires available listings older than 30 days, every day at 08:00 UTC (3–4 AM Eastern).
-- Re-running replaces the job with the same name.
create extension if not exists pg_cron;

select cron.schedule(
  'expire-old-listings',
  '0 8 * * *',
  $$
    update public.listings
    set status = 'expired', updated_at = now()
    where status = 'available'
      and created_at < now() - interval '30 days'
  $$
);
