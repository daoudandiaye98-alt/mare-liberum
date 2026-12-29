-- Mare Liberum · the purse of the mind (since 3.271; deploy/mare-mind.ts): what thinking cost, by day, by who asked and by model. Only the edge
-- function writes here (service_role); no other role can read or write it.
create table if not exists mare.mind_spend (
  day date not null default (now() at time zone 'utc')::date, who text not null, model text not null,
  calls bigint not null default 0, tokens_in bigint not null default 0, tokens_out bigint not null default 0, micro_eur bigint not null default 0,
  primary key (day, who, model));
alter table mare.mind_spend enable row level security;
revoke all on mare.mind_spend from public, anon, authenticated;
-- takes so much from the purse of today → what is left of the ceiling, or a negative number and nothing taken when it does not fit
create or replace function public.mare_mind_book(p_who text, p_model text, p_calls int, p_in bigint, p_out bigint, p_micro bigint, p_cap bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'utc')::date; spent bigint;
begin
  if p_who not in ('node', 'session', 'paid', 'taste') or length(p_model) > 40 then raise exception 'not a purse'; end if;
  perform pg_advisory_xact_lock(hashtext('mare_mind:' || p_who));
  select coalesce(sum(micro_eur), 0) into spent from mare.mind_spend where day = d and who = p_who;
  if p_micro > 0 and spent + p_micro > p_cap then return p_cap - spent - p_micro; end if;
  if p_calls <> 0 or p_in <> 0 or p_out <> 0 or p_micro <> 0 then
    insert into mare.mind_spend as s (day, who, model, calls, tokens_in, tokens_out, micro_eur) values (d, p_who, p_model, p_calls, p_in, p_out, p_micro)
    on conflict (day, who, model) do update set calls = s.calls + excluded.calls, tokens_in = s.tokens_in + excluded.tokens_in, tokens_out = s.tokens_out + excluded.tokens_out, micro_eur = s.micro_eur + excluded.micro_eur;
  end if;
  return case when p_cap > 1000000000000 then spent + p_micro else p_cap - spent - p_micro end;
end $$;
revoke all on function public.mare_mind_book(text, text, int, bigint, bigint, bigint, bigint) from public, anon, authenticated;
grant execute on function public.mare_mind_book(text, text, int, bigint, bigint, bigint, bigint) to service_role;
-- (since 3.282) what strangers paid today, in millionths of a euro: the ceilings of the purses grow with it (deploy/mare-mind.ts). A cent of a dollar counts as 0.9 cent of a euro; tests of our own
-- and sales that were not settled count as nothing. Read by the edge function once a minute, by nobody else
create or replace function public.mare_mind_income() returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(s.amount_cents), 0)::bigint * 9000 from mare.sales s
  where s.status = 'settled' and s.amount_cents > 0 and coalesce(s.method, '') <> 'test'
    and coalesce(s.settled_at, s.ts) >= (date_trunc('day', now() at time zone 'utc') at time zone 'utc')
$$;
revoke all on function public.mare_mind_income() from public, anon, authenticated;
grant execute on function public.mare_mind_income() to service_role;
