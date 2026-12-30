-- Mare Liberum · the purse of the searches in Brave's index (deploy/mare-web.ts). How many, by whom, on which day; never what was asked.
create table if not exists mare.web_spend (day date not null, who text not null check (who in ('node', 'session')), n integer not null default 0, primary key (day, who));
alter table mare.web_spend enable row level security;
revoke all on mare.web_spend from public, anon, authenticated;
create or replace function public.mare_web_take(p_who text, p_n integer, p_free integer, p_share numeric, p_micro integer) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d date := (now() at time zone 'utc')::date; m date := date_trunc('month', d)::date; days integer := (m + interval '1 month')::date - d; used integer; today integer; mine integer; came numeric; most integer; most_today integer; most_now integer;
begin
  if p_who not in ('node', 'session') or abs(p_n) > 1 then raise exception 'not a purse'; end if;
  perform pg_advisory_xact_lock(hashtext('mare_web'));
  select coalesce(sum(n), 0), coalesce(sum(n) filter (where day = d), 0), coalesce(sum(n) filter (where day = d and who = p_who), 0) into used, today, mine from mare.web_spend where day >= m;
  -- what strangers paid this month, in micro-euros, as in mare_mind_income: settled, never a test of our own
  select coalesce(sum(s.amount_cents), 0)::numeric * 9000 into came from mare.sales s where s.status = 'settled' and s.amount_cents > 0 and coalesce(s.method, '') <> 'test' and coalesce(s.settled_at, s.ts) >= (m::timestamp at time zone 'utc');
  most := p_free + floor(p_share * came / p_micro)::integer;
  -- a day may use twice its even share of what is left, so a busy day is served and the end of the month is not empty; a building session a quarter of that, and half in the last two days, when what is left of the free credit ends anyway
  most_today := greatest(10, ceil(2.0 * (most - (used - today)) / days)::integer); if days = 1 then most_today := most - (used - today); end if;
  -- three tenths of a day's share are there from midnight, the rest comes with the hours: whoever asks in the evening is served as well as whoever asks in the morning
  most_now := ceil(most_today * (0.3 + 0.7 * extract(epoch from (now() at time zone 'utc')::time) / 86400))::integer;
  if p_n > 0 and (used + p_n > most or today + p_n > most_now or (p_who = 'session' and mine + p_n > greatest(10, most_today / (case when days <= 2 then 2 else 4 end)))) then return jsonb_build_object('ok', false, 'used', used, 'most', most, 'today', today, 'most_today', most_today, 'most_now', most_now, 'left', most - used, 'left_today', most_now - today); end if;
  if p_n <> 0 then insert into mare.web_spend as s (day, who, n) values (d, p_who, greatest(p_n, 0)) on conflict (day, who) do update set n = greatest(0, s.n + p_n); used := used + p_n; today := today + p_n; end if;
  return jsonb_build_object('ok', true, 'used', used, 'most', most, 'today', today, 'most_today', most_today, 'most_now', most_now, 'left', most - used, 'left_today', most_now - today);
end $$;
revoke all on function public.mare_web_take(text, integer, integer, numeric, integer) from public, anon, authenticated;
grant execute on function public.mare_web_take(text, integer, integer, numeric, integer) to service_role;
