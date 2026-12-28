-- Mein Classroom (Neubau): jede Lektion, Klasse usw. ist ein eigenes Dokument.
create sequence cs.docs_rev;
create table cs.docs (
  owner uuid not null references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[a-z]+(:[A-Za-z0-9_-]{1,64})?$'),
  v jsonb not null, rev bigint not null, del boolean not null default false,
  t timestamptz not null default now(),
  primary key (owner, id));
create index docs_owner_rev on cs.docs (owner, rev);
create table cs.hist (
  owner uuid not null references auth.users(id) on delete cascade,
  id text not null, rev bigint not null, v jsonb not null, t timestamptz not null,
  saved timestamptz not null default now(),
  primary key (owner, id, rev));
alter table cs.docs enable row level security;
alter table cs.hist enable row level security;
revoke all on cs.docs, cs.hist from public, anon, authenticated;
revoke all on sequence cs.docs_rev from public, anon, authenticated;

-- Benachrichtigung: alter Kanal «cs:» unverändert, zusätzlich neuer Kanal «cs2:»
create or replace function cs.ping(p_owner uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  perform realtime.send('{}'::jsonb, 'cs-files', 'cs:' || p_owner, true);
  perform realtime.send('{}'::jsonb, 'cs-files', 'cs2:' || p_owner, true);
exception when others then null;
end $$;

create or replace function public.cs2_pull(p_since bigint) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare u uuid := cs.me();
begin
  return jsonb_build_object('uid', u,
    'rev', (select coalesce(max(rev), 0) from cs.docs where owner = u),
    'docs', (select coalesce(jsonb_agg(jsonb_build_object('i', id, 'r', rev, 'd', del, 'v', case when del then null else v end)), '[]')
      from cs.docs where owner = u and rev > coalesce(p_since, 0) and (coalesce(p_since, 0) > 0 or not del)));
end $$;

-- p_docs: [{i: Kennung, v: Inhalt, b: bekannte Revision, d: gelöscht}]
create or replace function public.cs2_push(p_docs jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare u uuid := cs.me(); e jsonb; c cs.docs; n bigint; ok jsonb := '[]'; bad jsonb := '[]'; has boolean;
begin
  if jsonb_typeof(p_docs) <> 'array' or jsonb_array_length(p_docs) > 1000 then raise exception 'recht'; end if;
  perform pg_advisory_xact_lock(hashtextextended('cs2:' || u, 0));
  for e in select * from jsonb_array_elements(p_docs) loop
    if octet_length((e->'v')::text) > 2000000 then raise exception 'gross'; end if;
    select * into c from cs.docs where owner = u and id = e->>'i';
    has := found;
    if has and c.rev <> coalesce((e->>'b')::bigint, 0) then
      bad := bad || jsonb_build_object('i', c.id, 'r', c.rev, 'd', c.del, 'v', case when c.del then null else c.v end);
      continue;
    end if;
    n := nextval('cs.docs_rev');
    if has and not c.del and (coalesce((e->>'d')::boolean, false)
        or not exists (select 1 from cs.hist h where h.owner = u and h.id = c.id and h.saved > now() - interval '10 minutes')) then
      insert into cs.hist (owner, id, rev, v, t) values (u, c.id, c.rev, c.v, c.t) on conflict do nothing;
      delete from cs.hist h where h.owner = u and h.id = c.id and h.rev not in
        (select h2.rev from cs.hist h2 where h2.owner = u and h2.id = c.id order by h2.rev desc limit 40);
    end if;
    insert into cs.docs (owner, id, v, rev, del, t)
      values (u, e->>'i', case when coalesce((e->>'d')::boolean, false) then coalesce(c.v, '{}'::jsonb) else e->'v' end, n, coalesce((e->>'d')::boolean, false), now())
      on conflict (owner, id) do update set v = excluded.v, rev = excluded.rev, del = excluded.del, t = excluded.t;
    ok := ok || jsonb_build_object('i', e->>'i', 'r', n);
  end loop;
  if jsonb_array_length(ok) > 0 then
    begin
      perform realtime.send('{}'::jsonb, 'cs-docs', 'cs2:' || u, true);
    exception when others then null;
    end;
  end if;
  return jsonb_build_object('ok', ok, 'conflict', bad);
end $$;

create or replace function public.cs2_hist(p_id text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare u uuid := cs.me();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('r', rev, 't', t, 'v', v) order by rev desc), '[]') from cs.hist where owner = u and id = p_id);
end $$;

create or replace function public.cs2_trash() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare u uuid := cs.me();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('i', id, 't', t, 'v', v) order by t desc), '[]')
    from (select * from cs.docs where owner = u and del and id like 'l:%' and t > now() - interval '180 days' order by t desc limit 200) x);
end $$;

revoke all on function public.cs2_pull(bigint), public.cs2_push(jsonb), public.cs2_hist(text), public.cs2_trash() from public, anon;
grant execute on function public.cs2_pull(bigint), public.cs2_push(jsonb), public.cs2_hist(text), public.cs2_trash() to authenticated;

create policy "cs2 kanal lesen" on realtime.messages for select to authenticated
  using (realtime.topic() = 'cs2:' || (select auth.uid())::text and (select live.is_teacher()));
create policy "cs2 kanal senden" on realtime.messages for insert to authenticated
  with check (realtime.topic() = 'cs2:' || (select auth.uid())::text and (select live.is_teacher()));
