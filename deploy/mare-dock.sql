-- Mare Liberum · the standing permit of the dock (since 3.222, node/dock.mjs, tools/dock.mjs). It stands on deploy/mare-ship.sql.
-- Until 3.220 the owner of the database wrote every key himself. Here he opens, once and for a time he chooses, a permit;
-- while it is open a session makes its own key for some hours with mare_ship.knock(), and every knock is written down.
-- What it opens is what a session could do at GitHub before: send branches, open changes, deliver main. Whatever it delivers is
-- checked by the updater as before. The permit is the owner's alone: he opens it himself, or says yes to exactly this line:
--   select mare_ship.open_dock(days => 90, hours => 24);      -- sessions may knock for 90 days, a key lives at most 24 hours
--   select mare_ship.close_dock();                            -- at once: the permit ends, and so does every key
-- No API role can call or read any of this.
create table if not exists mare_ship.permit (
  id boolean primary key default true check (id),
  opened_at timestamptz not null default now(),
  until timestamptz not null,
  max_hours int not null default 24 check (max_hours between 1 and 168)
);
create table if not exists mare_ship.knocks (
  at timestamptz not null default now(),
  pub text not null,
  who text not null,
  expires_at timestamptz not null
);
alter table mare_ship.permit enable row level security;
alter table mare_ship.knocks enable row level security;

create or replace function mare_ship.open_dock(days int default 90, hours int default 24)
returns timestamptz language plpgsql set search_path = '' as $$
declare t timestamptz := now() + make_interval(days => least(greatest(days, 1), 366));
begin
  insert into mare_ship.permit (id, until, max_hours) values (true, t, least(greatest(hours, 1), 168))
    on conflict (id) do update set opened_at = now(), until = excluded.until, max_hours = excluded.max_hours;
  return t;
end $$;

create or replace function mare_ship.close_dock()
returns text language plpgsql set search_path = '' as $$
begin
  delete from mare_ship.permit;
  delete from mare_ship.keys;
  return 'closed: no session may knock, and no key is valid';
end $$;

-- a session knocks with its public key (44 characters, the private half never leaves its machine) and gets hours, or an error
create or replace function mare_ship.knock(pub text, who text, hours int default 12)
returns table (key_begins text, valid_until timestamptz) language plpgsql set search_path = '' as $$
declare p mare_ship.permit; t timestamptz; w text := left(regexp_replace(coalesce(who, ''), '[^[:alnum:] ._-]', '', 'g'), 40);
begin
  select * into p from mare_ship.permit where until > now();
  if not found then raise exception 'the dock has no open permit: only the owner opens it (mare_ship.open_dock)'; end if;
  if knock.pub is null or knock.pub !~ '^[A-Za-z0-9+/]{43}=$' then raise exception 'this is not a public key of tools/dock.mjs'; end if;
  if (select count(*) from mare_ship.knocks k where k.at > now() - interval '1 hour') >= 30 then raise exception 'thirty keys in an hour are enough'; end if;
  if exists (select 1 from mare_ship.knocks k where k.pub = knock.pub) then raise exception 'this key knocked before; make a new one'; end if;
  t := least(now() + make_interval(hours => least(greatest(coalesce(knock.hours, 12), 1), p.max_hours)), p.until);
  delete from mare_ship.keys k where k.expires_at <= now();
  insert into mare_ship.keys (pub, note, expires_at) values (knock.pub, 'knock: ' || w, t);
  insert into mare_ship.knocks (pub, who, expires_at) values (knock.pub, w, t);
  delete from mare_ship.knocks k where k.at < now() - interval '400 days';
  return query select left(knock.pub, 8), t;
end $$;

revoke all on table mare_ship.permit, mare_ship.knocks from public, anon, authenticated, service_role;
revoke all on function mare_ship.open_dock(int, int), mare_ship.close_dock(), mare_ship.knock(text, text, int) from public, anon, authenticated, service_role;
