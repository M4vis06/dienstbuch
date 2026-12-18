-- =====================================================================
-- einstellungen.sql – kleine Tabelle für App-Einstellungen.
-- Zurzeit nur: Datum des letzten Backups (für die Backup-Erinnerung).
--
-- Einmal ausführen: Supabase → SQL Editor → New query → einfügen → Run.
-- Nur Admins dürfen lesen und schreiben.
-- =====================================================================

create table if not exists public.einstellungen (
  schluessel text primary key,
  wert       text not null default ''
);

revoke all on public.einstellungen from anon;
grant select, insert, update on public.einstellungen to authenticated;
alter table public.einstellungen enable row level security;

drop policy if exists "Admin liest" on public.einstellungen;
create policy "Admin liest" on public.einstellungen for select to authenticated using (public.ist_admin());
drop policy if exists "Admin legt an" on public.einstellungen;
create policy "Admin legt an" on public.einstellungen for insert to authenticated with check (public.ist_admin());
drop policy if exists "Admin ändert" on public.einstellungen;
create policy "Admin ändert" on public.einstellungen for update to authenticated using (public.ist_admin());
