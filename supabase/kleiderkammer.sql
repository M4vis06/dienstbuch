-- =====================================================================
-- kleiderkammer.sql – ergänzt die Datenbank um die Tabelle "kleidung".
--
-- Einmal ausführen: Supabase → SQL Editor → New query → diesen Inhalt
-- einfügen → Run. (Ist auch schon in datenbank.sql enthalten.)
--
-- Regeln: Das Team darf Kleidung anfordern und abhaken, nur der Admin löscht.
-- =====================================================================

create table if not exists public.kleidung (
  id               text primary key,
  "mitgliedId"     text not null default '',
  artikel          text not null default '',
  groesse          text not null default '',
  bemerkung        text not null default '',
  "angefordertAm"  text not null default '',
  erledigt         boolean not null default false,
  "ausgegebenAm"   text not null default '',
  zurueckgegeben   boolean not null default false,
  geaendert_am     timestamptz not null default now()
);

drop trigger if exists zeit on public.kleidung;
create trigger zeit before update on public.kleidung for each row execute function public.zeit_merken();

revoke all on public.kleidung from anon;
grant select, insert, update, delete on public.kleidung to authenticated;
alter table public.kleidung enable row level security;

drop policy if exists "Team liest" on public.kleidung;
create policy "Team liest" on public.kleidung for select to authenticated using (public.ist_team());
drop policy if exists "Team legt an" on public.kleidung;
create policy "Team legt an" on public.kleidung for insert to authenticated with check (public.ist_team());
drop policy if exists "Team ändert" on public.kleidung;
create policy "Team ändert" on public.kleidung for update to authenticated using (public.ist_team());
drop policy if exists "Admin löscht" on public.kleidung;
create policy "Admin löscht" on public.kleidung for delete to authenticated using (public.ist_admin());

-- Nachtrag: Haken "Alte Kleidung zurückgegeben".
-- (Wer die Tabelle schon angelegt hat, bekommt die Spalte hiermit dazu.)
alter table public.kleidung add column if not exists zurueckgegeben boolean not null default false;
