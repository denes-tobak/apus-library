-- Global POC limit across all authenticated sessions and server instances.
-- No photos, recognition results or user data are stored here.
begin;

create table if not exists public.book_scanner_poc_quota (
  singleton boolean primary key default true check (singleton),
  total_requests integer not null default 0 check (total_requests >= 0),
  utc_day date not null default ((now() at time zone 'UTC')::date),
  daily_requests integer not null default 0 check (daily_requests >= 0)
);

alter table public.book_scanner_poc_quota enable row level security;
revoke all on public.book_scanner_poc_quota from public, anon, authenticated;
insert into public.book_scanner_poc_quota (singleton)
values (true) on conflict (singleton) do nothing;

create or replace function public.reserve_book_scan()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (pg_catalog.now() at time zone 'UTC')::date;
  reserved boolean;
begin
  if auth.uid() is null then
    return false;
  end if;

  -- Atomic conditional row update. Concurrent requests recheck the condition
  -- after obtaining the row lock. No client-supplied limits or counter reset.
  update public.book_scanner_poc_quota
  set total_requests = total_requests + 1,
      daily_requests = case when utc_day = today then daily_requests + 1 else 1 end,
      utc_day = today
  where singleton = true
    and total_requests < 20
    and (utc_day < today or (utc_day = today and daily_requests < 10))
  returning true into reserved;

  return coalesce(reserved, false);
end;
$$;

revoke all on function public.reserve_book_scan() from public, anon, authenticated;
grant execute on function public.reserve_book_scan() to authenticated;
commit;
