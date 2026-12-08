-- Mare Liberum · the server's own code source (since 3.160): the public keys that may sign a shipment of code.
-- Applied to the long memory on 08.12.2026 (migration mare_ship_keys). Only the owner of the database writes the keys,
-- himself, in the SQL editor: a session never makes its own key valid. No API role can read or write the table. The server and the node read
-- the keys that are still valid through public.mare_ship_keys(). A session makes its key with `node tools/ship.mjs key`;
-- the owner runs the line it prints; a key is valid for hours, at most seven days.
create schema if not exists mare_ship;
revoke all on schema mare_ship from public, anon, authenticated, service_role;
create table if not exists mare_ship.keys (
  pub text primary key check (pub ~ '^[A-Za-z0-9+/]{43}=$'),
  note text not null default '' check (length(note) <= 200),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  check (expires_at > created_at and expires_at <= created_at + interval '7 days')
);
alter table mare_ship.keys enable row level security;
revoke all on table mare_ship.keys from public, anon, authenticated, service_role;
create or replace function public.mare_ship_keys()
returns table (pub text, expires_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select k.pub, k.expires_at from mare_ship.keys k where k.expires_at > now() order by k.created_at desc limit 20 $$;
revoke all on function public.mare_ship_keys() from public;
grant execute on function public.mare_ship_keys() to anon, authenticated, service_role;
