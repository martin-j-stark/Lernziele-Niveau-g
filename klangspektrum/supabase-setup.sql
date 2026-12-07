-- Klangspektrum: Datenbank für Konto & Abgleich
-- In Supabase: SQL Editor → New query → alles einfügen → Run

-- Übungseinträge (Tagebuch)
create table if not exists public.practice_sessions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id      text not null,
  start   bigint not null,
  dur     integer not null,
  cat     text,
  note    text,
  auto    boolean not null default false,
  del     boolean not null default false,
  u       bigint not null,
  primary key (user_id, id)
);
create index if not exists practice_sessions_user_u on public.practice_sessions (user_id, u);

-- Einstellungen pro Person
create table if not exists public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data    jsonb not null default '{}'::jsonb,
  u       bigint not null default 0
);

-- Zugriffsregeln: Jede Person sieht und ändert nur ihre eigenen Daten
alter table public.practice_sessions enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "eigene Eintraege lesen"   on public.practice_sessions;
drop policy if exists "eigene Eintraege anlegen" on public.practice_sessions;
drop policy if exists "eigene Eintraege aendern" on public.practice_sessions;
drop policy if exists "eigene Eintraege loeschen" on public.practice_sessions;
create policy "eigene Eintraege lesen"    on public.practice_sessions for select to authenticated using ((select auth.uid()) = user_id);
create policy "eigene Eintraege anlegen"  on public.practice_sessions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "eigene Eintraege aendern"  on public.practice_sessions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "eigene Eintraege loeschen" on public.practice_sessions for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "eigene Einstellungen lesen"   on public.user_settings;
drop policy if exists "eigene Einstellungen anlegen" on public.user_settings;
drop policy if exists "eigene Einstellungen aendern" on public.user_settings;
create policy "eigene Einstellungen lesen"   on public.user_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "eigene Einstellungen anlegen" on public.user_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "eigene Einstellungen aendern" on public.user_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.practice_sessions to authenticated;
grant select, insert, update on public.user_settings to authenticated;
