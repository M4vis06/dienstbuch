# Supabase einrichten – Schritt für Schritt

Supabase ist der Online-Dienst, in dem später die Daten liegen, damit alle
Betreuer dieselben Daten sehen. Diese Schritte machst du einmal.
Dauer: etwa 15 Minuten.

## 1. Konto anlegen
1. Öffne https://supabase.com und klicke auf **Start your project**.
2. Melde dich an, am einfachsten mit **Continue with GitHub** (dein Konto M4vis06).

## 2. Projekt erstellen
1. Klicke auf **New project**.
2. **Name:** `dienstbuch`
3. **Database Password:** Klicke auf „Generate a password“ und speichere es
   sicher (z. B. im iPhone-Schlüsselbund). Du brauchst es selten, aber
   **schick es niemandem, auch mir nicht.**
4. **Region:** `Central EU (Frankfurt)` – wichtig für den Datenschutz.
5. **Plan:** Free. Dann **Create new project** und 1–2 Minuten warten.

## 3. Datenbank aufbauen
1. Links im Menü **SQL Editor** öffnen, dann **New query**.
2. Den kompletten Inhalt der Datei `supabase/datenbank.sql` hineinkopieren.
3. Unten rechts auf **Run** klicken.
4. Es sollte „Success. No rows returned“ erscheinen. Bei einer roten
   Fehlermeldung: Text kopieren und mir schicken.

## 4. Dich als Nutzerin anlegen
1. Links **Authentication** → **Sign In / Providers**: den Schalter
   **Allow new users to sign up** ausschalten und speichern.
   So kann sich niemand Fremdes selbst ein Konto machen. Betreuer lädst du ein.
2. **Authentication** → **Users** → **Add user** → **Create new user**:
   deine E-Mail und ein Passwort eintragen, **Auto Confirm User** anhaken.
3. Zurück in den **SQL Editor**, neue Abfrage, und das hier ausführen
   (deine E-Mail-Adresse einsetzen):

   ```sql
   insert into public.profile (user_id, name, rolle)
   select id, email, 'admin' from auth.users where email = 'DEINE-EMAIL@beispiel.de'
   on conflict (user_id) do update set rolle = 'admin';
   ```
   Ergebnis „Success“ heißt: Du bist Admin.

## 5. Adresse der App eintragen
**Authentication** → **URL Configuration** → **Site URL**:
`https://m4vis06.github.io/dienstbuch/` eintragen und speichern.

## 6. Zwei Angaben an Claude schicken
**Project Settings** (Zahnrad) → **API Keys** bzw. **Data API**:
- **Project URL**, sieht aus wie `https://abcdefgh.supabase.co`
- **Publishable key**, beginnt mit `sb_publishable_...`

Diese beiden sind öffentlich und dürfen in die App. Sie öffnen allein keine
Daten, denn die Zugriffsregeln verlangen immer eine Anmeldung.

**Niemals weitergeben:** den **Secret key** (`sb_secret_...`) und das
Datenbank-Passwort.

## Gut zu wissen
- Im kostenlosen Tarif pausiert Supabase ein Projekt, wenn es eine Woche
  lang gar nicht benutzt wurde. Mit einem Klick auf „Restore“ läuft es wieder,
  die Daten bleiben erhalten. Bei regelmäßigen Diensten passiert das kaum.
- Betreuer einladen: **Authentication** → **Users** → **Add user** →
  **Send invitation**. Sie bekommen automatisch die Rolle „Betreuer“.
