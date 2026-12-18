-- =====================================================================
-- live.sql – schaltet die Live-Aktualisierung (Supabase "Realtime") ein.
--
-- Einmal ausführen: Supabase → SQL Editor → New query → einfügen → Run.
-- Danach bekommt die App sofort Bescheid, wenn jemand etwas ändert.
-- Die Zugriffsregeln gelten auch hier: Nur Team-Mitglieder erfahren davon.
-- Darf mehrmals ausgeführt werden.
-- =====================================================================

do $$
declare
  tabelle text;
begin
  foreach tabelle in array array['mitglieder', 'ausbilder', 'dienste', 'termine', 'kleidung'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public'
                     and tablename = tabelle) then
      execute format('alter publication supabase_realtime add table public.%I', tabelle);
    end if;
  end loop;
end $$;
