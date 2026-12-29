-- Mare Liberum · the long memory, page by page, for the copy of the night (node/ark.mjs, since 3.272). Only who knows the secret of the node reads it, as with mare_mem_get.
create or replace function public.mare_mem_dump(secret text, after text default '', n integer default 400)
returns table(k text, v jsonb, at timestamptz, exp timestamptz) language plpgsql stable security definer set search_path to '' as $$
begin
  if not exists (select 1 from mare.keys kk where kk.name = 'writer' and kk.hash = encode(sha256(convert_to(coalesce(secret, ''), 'UTF8')), 'hex')) then
    raise exception 'not allowed';
  end if;
  return query select m.k, m.v, m.at, m.exp from mare.mem m where m.k > coalesce(after, '') and (m.exp is null or m.exp > now()) order by m.k limit least(greatest(coalesce(n, 400), 1), 500);
end $$;
revoke all on function public.mare_mem_dump(text, text, integer) from public;
grant execute on function public.mare_mem_dump(text, text, integer) to anon, authenticated, service_role;
