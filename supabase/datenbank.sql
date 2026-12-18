-- =====================================================================
-- datenbank.sql – baut die Datenbank für das Dienstbuch bei Supabase auf.
--
-- So benutzt du die Datei:
--   Supabase öffnen → dein Projekt → links "SQL Editor" → "New query"
--   → den ganzen Inhalt dieser Datei hineinkopieren → "Run".
-- Die Datei darf mehrmals ausgeführt werden, sie richtet sich nur neu ein.
--
-- Was hier passiert:
--   1. Tabellen anlegen – eine pro Datenart, genau wie in der App
--      (mitglieder, ausbilder, dienste, termine).
--   2. Tabelle "profile": wer sich anmelden darf und mit welcher Rolle.
--   3. Zugriffsregeln (Row Level Security): Die Datenbank selbst prüft
--      bei JEDER Anfrage, wer fragt und was diese Person darf.
--
-- Rollen:
--   admin    = Jugendwart: darf alles.
--   betreuer = Dienste eintragen und ändern, Termine und Notizen im
--              Jahresplan, Kleidergrößen. Nichts löschen, keine Stammdaten.
--
-- Daten stehen als Text in derselben Form wie in der App
-- (z. B. Datum "2027-01-15", leer = ""). So bleibt die App einfach.
-- =====================================================================


-- ---------- 1. Tabellen ----------------------------------------------

create table if not exists public.profile (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name    text not null default '',
  rolle   text not null default 'betreuer' check (rolle in ('admin', 'betreuer'))
);

create table if not exists public.mitglieder (
  id              text primary key,
  vorname         text not null default '',
  nachname        text not null default '',
  geburtsdatum    text not null default '',
  eintritt        text not null default '',
  telefon         text not null default '',
  jf1             text not null default '',
  jf2             text not null default '',
  jf3             text not null default '',
  leistungsspange text not null default '',
  hose            text not null default '',
  jacke           text not null default '',
  handschuhe      text not null default '',
  bemerkung       text not null default '',
  geaendert_am    timestamptz not null default now()
);

create table if not exists public.ausbilder (
  id           text primary key,
  vorname      text not null default '',
  nachname     text not null default '',
  funktion     text not null default '',
  telefon      text not null default '',
  geaendert_am timestamptz not null default now()
);

create table if not exists public.dienste (
  id           text primary key,
  datum        text not null default '',
  beginn       text not null default '',
  ende         text not null default '',
  art          text not null default '',
  thema        text not null default '',
  ort          text not null default '',
  ausbilder    jsonb not null default '[]',  -- Liste von Ausbilder-ids
  bemerkung    text not null default '',
  anwesend     jsonb not null default '[]',  -- Liste von Mitglieder-ids
  "terminId"   text not null default '',
  geaendert_am timestamptz not null default now()
);

create table if not exists public.termine (
  id             text primary key,
  datum          text not null default '',
  bis            text not null default '',
  beginn         text not null default '',
  ende           text not null default '',
  titel          text not null default '',
  "faelltAus"    boolean not null default false,
  notiz          text not null default '',
  geaendert_am   timestamptz not null default now()
);


-- ---------- 2. Hilfsfunktionen ---------------------------------------

-- Ist die angemeldete Person Admin? (wird in den Regeln unten benutzt)
create or replace function public.ist_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profile
                 where user_id = auth.uid() and rolle = 'admin');
$$;

-- Hat die angemeldete Person überhaupt ein Profil (= wurde eingeladen)?
create or replace function public.ist_team()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profile where user_id = auth.uid());
$$;

-- Wer neu eingeladen wird, bekommt automatisch die Rolle "betreuer".
create or replace function public.neues_profil()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profile (user_id, name)
  values (new.id, coalesce(new.email, ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists profil_anlegen on auth.users;
create trigger profil_anlegen
  after insert on auth.users
  for each row execute function public.neues_profil();

-- Betreuer dürfen bei Mitgliedern NUR die Kleidergrößen ändern.
create or replace function public.nur_groessen_pruefen()
returns trigger
language plpgsql
as $$
begin
  if not public.ist_admin() then
    if (to_jsonb(new) - 'hose' - 'jacke' - 'handschuhe' - 'geaendert_am')
       is distinct from
       (to_jsonb(old) - 'hose' - 'jacke' - 'handschuhe' - 'geaendert_am') then
      raise exception 'Betreuer dürfen bei Mitgliedern nur die Größen ändern.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists nur_groessen on public.mitglieder;
create trigger nur_groessen
  before update on public.mitglieder
  for each row execute function public.nur_groessen_pruefen();

-- Merkt sich bei jeder Änderung die Uhrzeit (für den Abgleich mit dem Handy).
create or replace function public.zeit_merken()
returns trigger
language plpgsql
as $$
begin
  new.geaendert_am = now();
  return new;
end;
$$;

drop trigger if exists zeit on public.mitglieder;
create trigger zeit before update on public.mitglieder for each row execute function public.zeit_merken();
drop trigger if exists zeit on public.ausbilder;
create trigger zeit before update on public.ausbilder for each row execute function public.zeit_merken();
drop trigger if exists zeit on public.dienste;
create trigger zeit before update on public.dienste for each row execute function public.zeit_merken();
drop trigger if exists zeit on public.termine;
create trigger zeit before update on public.termine for each row execute function public.zeit_merken();


-- ---------- 3. Zugriffsregeln ----------------------------------------

-- Nicht angemeldete Besucher dürfen gar nichts.
revoke all on public.profile, public.mitglieder, public.ausbilder,
              public.dienste, public.termine from anon;

-- Angemeldete dürfen grundsätzlich lesen und schreiben ...
grant select, insert, update, delete on public.profile, public.mitglieder,
      public.ausbilder, public.dienste, public.termine to authenticated;

-- ... aber nur so weit, wie die Regeln unten es erlauben.
alter table public.profile    enable row level security;
alter table public.mitglieder enable row level security;
alter table public.ausbilder  enable row level security;
alter table public.dienste    enable row level security;
alter table public.termine    enable row level security;

-- profile: alle im Team sehen, wer dabei ist; nur Admin ändert Rollen.
drop policy if exists "Team liest" on public.profile;
create policy "Team liest" on public.profile for select to authenticated using (public.ist_team());
drop policy if exists "Admin ändert" on public.profile;
create policy "Admin ändert" on public.profile for update to authenticated using (public.ist_admin());
drop policy if exists "Admin löscht" on public.profile;
create policy "Admin löscht" on public.profile for delete to authenticated using (public.ist_admin());

-- mitglieder: Team liest und ändert (Betreuer nur Größen, siehe oben),
-- nur Admin legt an und löscht.
drop policy if exists "Team liest" on public.mitglieder;
create policy "Team liest" on public.mitglieder for select to authenticated using (public.ist_team());
drop policy if exists "Team ändert" on public.mitglieder;
create policy "Team ändert" on public.mitglieder for update to authenticated using (public.ist_team());
drop policy if exists "Admin legt an" on public.mitglieder;
create policy "Admin legt an" on public.mitglieder for insert to authenticated with check (public.ist_admin());
drop policy if exists "Admin löscht" on public.mitglieder;
create policy "Admin löscht" on public.mitglieder for delete to authenticated using (public.ist_admin());

-- ausbilder: Team liest, nur Admin ändert.
drop policy if exists "Team liest" on public.ausbilder;
create policy "Team liest" on public.ausbilder for select to authenticated using (public.ist_team());
drop policy if exists "Admin legt an" on public.ausbilder;
create policy "Admin legt an" on public.ausbilder for insert to authenticated with check (public.ist_admin());
drop policy if exists "Admin ändert" on public.ausbilder;
create policy "Admin ändert" on public.ausbilder for update to authenticated using (public.ist_admin());
drop policy if exists "Admin löscht" on public.ausbilder;
create policy "Admin löscht" on public.ausbilder for delete to authenticated using (public.ist_admin());

-- dienste und termine: Team liest, legt an und ändert; nur Admin löscht.
drop policy if exists "Team liest" on public.dienste;
create policy "Team liest" on public.dienste for select to authenticated using (public.ist_team());
drop policy if exists "Team legt an" on public.dienste;
create policy "Team legt an" on public.dienste for insert to authenticated with check (public.ist_team());
drop policy if exists "Team ändert" on public.dienste;
create policy "Team ändert" on public.dienste for update to authenticated using (public.ist_team());
drop policy if exists "Admin löscht" on public.dienste;
create policy "Admin löscht" on public.dienste for delete to authenticated using (public.ist_admin());

drop policy if exists "Team liest" on public.termine;
create policy "Team liest" on public.termine for select to authenticated using (public.ist_team());
drop policy if exists "Team legt an" on public.termine;
create policy "Team legt an" on public.termine for insert to authenticated with check (public.ist_team());
drop policy if exists "Team ändert" on public.termine;
create policy "Team ändert" on public.termine for update to authenticated using (public.ist_team());
drop policy if exists "Admin löscht" on public.termine;
create policy "Admin löscht" on public.termine for delete to authenticated using (public.ist_admin());



-- ---------- Kleiderkammer (siehe auch kleiderkammer.sql) -------------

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


-- ---------- Live-Aktualisierung (siehe auch live.sql) ---------------

--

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


-- ---------- Einstellungen (siehe auch einstellungen.sql) ------------

--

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


-- ---------- 4. Dich selbst zur Admin machen --------------------------
-- Erst ausführen, NACHDEM du dich in Supabase als Nutzerin angelegt hast
-- (Anleitung Schritt 4). Deine E-Mail-Adresse statt des Beispiels einsetzen,
-- die zwei Striche "--" am Zeilenanfang entfernen und nur diese Zeilen ausführen:
--
-- insert into public.profile (user_id, name, rolle)
-- select id, email, 'admin' from auth.users where email = 'DEINE-EMAIL@beispiel.de'
-- on conflict (user_id) do update set rolle = 'admin';
