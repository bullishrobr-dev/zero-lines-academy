-- ═════════════════════════════════════════════════════════════════════════════
--  THE DAILY REMINDER
--
--  One notification a day, "Carol is waiting for you", to the sellers who asked
--  for it and have not opened the app yet that day.
--
--  Run it after schema.sql, all of it at once: pasted into the SQL Editor it either
--  all goes in or none of it does. Safe to run more than once, and it touches
--  nothing that was there before.
--
--  How it fits together:
--    1. The phone gets an address from Apple, Google or Mozilla that only makes
--       that one phone buzz, and save_reminder() keeps it with the hour.
--    2. Once an hour the job at the bottom of this file knocks on the function
--       in supabase/functions/daily-reminder.
--    3. The function asks claim_reminders() who is due and knocks on each phone.
--       The knock is EMPTY. The phone writes the message itself, from a list the
--       app left there, so no name and no text ever goes through Apple or Google.
--
--  Nobody can read these tables with the key that ships in the app. Not a
--  manager, not an admin: who wants a reminder and when is the seller's business.
-- ═════════════════════════════════════════════════════════════════════════════

create table if not exists public.reminders (
  -- Only the services that phones really use. The function posts to whatever is
  -- in here, so it must never be somebody's own server.
  endpoint    text primary key check (
                length(endpoint) <= 1024 and
                endpoint ~ '^https://([a-z0-9-]+\.)+(googleapis\.com|google\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'
              ),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  -- Shop time. Andorra and Gibraltar keep the same clock.
  hour        smallint not null check (hour between 8 and 21),
  -- The last day they opened the app: no reminder on a day they already came.
  seen_on     date not null,
  sent_on     date,
  -- How many in a row were ignored. See claim_reminders().
  unanswered  smallint not null default 0,
  -- When this phone was last in somebody's hand.
  used_at     timestamptz not null default now()
);
create index if not exists reminders_user_idx on public.reminders (user_id);

-- The pair of keys that proves to Apple and Google that a knock is ours. The
-- function makes them the first time it runs, so nobody ever types, sends or
-- commits the private one. There is one row, or none yet.
create table if not exists public.push_keys (
  only_one     boolean primary key default true check (only_one),
  public_key   text not null,
  private_key  jsonb not null
);

alter table public.reminders enable row level security;
alter table public.push_keys enable row level security;
revoke all on public.reminders, public.push_keys from public, anon, authenticated;
grant select, insert, delete on public.push_keys to service_role;
grant select, delete on public.reminders to service_role;

create or replace function public.shop_now()
returns timestamp language sql stable set search_path = '' as $$
  select now() at time zone 'Europe/Madrid';
$$;

-- ── What the app may do ─────────────────────────────────────────────────────

-- The public half. Null until the function has run once, and the app offers no
-- reminder while it is null.
create or replace function public.push_key()
returns text language sql stable security definer set search_path = '' as $$
  select public_key from public.push_keys;
$$;

-- "Remind this phone at this hour", and also "I am here": the app calls it once
-- a day when it opens. A phone belongs to whoever used it last.
create or replace function public.save_reminder(p_endpoint text, p_hour int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;

  insert into public.reminders as r (endpoint, user_id, hour, seen_on)
  values (p_endpoint, auth.uid(), p_hour, public.shop_now()::date)
  on conflict (endpoint) do update
     set user_id = excluded.user_id, hour = excluded.hour, used_at = now();

  -- They are here, so none of their phones needs to say anything today.
  update public.reminders
     set seen_on = public.shop_now()::date, unanswered = 0
   where user_id = auth.uid();

  -- Nobody has more than a few. The one not used for longest goes.
  delete from public.reminders
   where endpoint in (
     select endpoint from public.reminders
      where user_id = auth.uid() and endpoint <> p_endpoint
      order by used_at desc, endpoint offset 9);
end;
$$;

create or replace function public.drop_reminder(p_endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.reminders where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- ── What only the function may do ───────────────────────────────────────────

-- Who is due right now, each of them handed out once a day and no more, however
-- often this is called. That is what makes it safe for the function to be open:
-- calling it again sends nothing.
--
-- It also covers the hour before, in case a run was missed, but nothing goes out
-- after ten at night. And whoever has done something in the app today, on any phone,
-- has been here today.
--
-- A reminder nobody answers is a nag. After three in a row it is one a week,
-- after eight it stops. Opening the app starts it again.
create or replace function public.claim_reminders()
returns setof text language sql security definer set search_path = '' as $$
  with t as (
    select n::date as today, extract(hour from n)::int as hour from public.shop_now() n
  )
  update public.reminders r
     set sent_on = t.today, unanswered = r.unanswered + 1
    from t
   where r.hour in (t.hour, t.hour - 1)
     and t.hour < 22
     and r.seen_on < t.today
     -- Somebody with two phones gets it on the one they used last, and only there.
     and not exists (select 1 from public.reminders later
                      where later.user_id = r.user_id
                        and (later.used_at, later.endpoint) > (r.used_at, r.endpoint))
     and not exists (select 1 from public.stats s
                      where s.user_id = r.user_id and s.last_active_date = t.today)
     and (r.sent_on is null or r.sent_on < t.today)
     and (r.unanswered < 3 or (r.unanswered < 8 and r.sent_on <= t.today - 7))
  returning r.endpoint;
$$;

revoke all on function public.push_key(), public.save_reminder(text, int),
  public.drop_reminder(text), public.claim_reminders(), public.shop_now()
  from public, anon, authenticated;
grant execute on function public.push_key(), public.save_reminder(text, int),
  public.drop_reminder(text) to authenticated;
grant execute on function public.claim_reminders() to service_role;

-- ── The clock ───────────────────────────────────────────────────────────────
-- Every hour, on the hour. No key in the call, because the function needs none.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('daily-reminder', '0 * * * *', $job$
  select net.http_post(
    url := 'https://cwlrmwajxbtjhqnbeghe.supabase.co/functions/v1/daily-reminder',
    timeout_milliseconds := 60000);
$job$);

-- To switch it all off again:
--   select cron.unschedule('daily-reminder');
