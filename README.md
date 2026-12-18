# Dienstbuch Jugendfeuerwehr

Eine einfache Web-App für Dienstbuch und Mitgliederverwaltung.
Nur HTML, CSS und JavaScript, ohne Frameworks und ohne Installation.

## App öffnen

Im Finder doppelt auf `index.html` klicken. Die App öffnet sich im Browser.
Immer denselben Browser benutzen, denn die Daten liegen im Speicher dieses Browsers.

## Dateien

| Datei | Aufgabe |
|---|---|
| `index.html` | Inhalt und Aufbau der Seite (Überschriften, Knöpfe, Bereiche) |
| `css/style.css` | Aussehen im Dark Mode (Farben, Schriften, Abstände) |
| `js/hilfen.js` | Kleine Helfer, die mehrere Dateien brauchen (z. B. Datum auf Deutsch) |
| `js/datumsfeld.js` | Datum und Uhrzeit am Computer schnell tippen (15122026 wird 15.12.2026, 1700 wird 17:00) |
| `js/speicher.js` | Daten im Browser speichern und laden, Backup Export/Import |
| `js/mitglieder.js` | Mitglieder anzeigen und in der Verwaltung pflegen |
| `js/ausbilder.js` | Ausbilder in der Verwaltung pflegen |
| `js/dienste.js` | Dienstbuch: Dienste eintragen, Anwesenheit abhaken, bearbeiten (löschen in der Verwaltung) |
| `js/auswertung.js` | Auswertung: Kennzahlen, Anwesenheit pro Mitglied, Dienste nach Art |
| `js/jahresplan.js` | Jahresplan: Termine nach Monaten, Notizen, Termine aus Datei laden |
| `js/kleiderkammer.js` | Kleidung im Profil anfordern, abhaken, Bestellliste |
| `js/supabase.js` | Fertige Hilfsbibliothek von Supabase (Version 2.120.1), nicht selbst ändern |
| `js/cloud.js` | Anmeldung und Abgleich mit der Online-Datenbank, Offline-Kopie |
| `js/erinnerung.js` | Monatliche Backup-Erinnerung für den Jugendwart |
| `js/verwaltung.js` | Bereich Verwaltung öffnen/schließen (nur Jugendwart) |
| `supabase/` | Datenbank-Aufbau (`datenbank.sql`) und Einrichtungs-Anleitung |
| `js/app.js` | Steuerung: was beim Klicken passiert, z. B. Bereich wechseln |
| `manifest.json` | Name, Farben und Icon der App für den iPhone-Home-Bildschirm |
| `sw.js` | Service Worker: merkt sich die App-Dateien, damit sie offline startet |
| `icons/` | App-Icon (icon.svg ist die Vorlage, die PNG-Bilder sind daraus gemacht) |
| `.gitignore` | Sagt Git, welche Dateien es ignorieren soll |

## Anmeldung und Cloud

Die Daten liegen online bei Supabase (Server in Frankfurt). Jede Person meldet
sich mit E-Mail und Passwort an und sieht dieselben Daten.

- **Jugendwart (Admin):** darf alles. Unten rechts erscheint das Schloss, das die
  Verwaltung öffnet (Mitglieder, Ausbilder, Dienste löschen, Backup laden).
- **Betreuer:** Dienste eintragen und ändern, Anwesenheit, Jahresplan mit
  Notizen, Kleidergrößen. Nichts löschen, keine Stammdaten.
  Das prüft die Datenbank selbst, nicht nur die App.

**Betreuer einladen:** Supabase → Authentication → Users → Add user →
Send invitation. Die Person bekommt eine Mail, legt ihr Passwort fest und ist
automatisch Betreuer. Zum Admin machen: im SQL Editor
`update public.profile set rolle = 'admin' where name = 'ihre@email.de';`

**Ohne Internet:** Die App arbeitet mit ihrer Kopie auf dem Gerät weiter.
Unten steht dann „Offline – wird später gespeichert“. Sobald wieder Netz da
ist, wird alles nachgeschickt.

**Abmelden** entfernt die Daten vom Gerät (sie bleiben in der Cloud).

## Datensicherung

Unten auf der Seite speichert **Backup speichern** eine JSON-Datei.
Eingespielt wird sie in der Verwaltung mit **Backup laden**. Regelmäßig ein Backup machen!

## Auf dem iPhone

Dafür muss die App unter einer https-Adresse erreichbar sein. In Safari die Adresse öffnen,
auf „Teilen“ und dann „Zum Home-Bildschirm“ tippen. Die Daten auf dem iPhone sind getrennt
von denen auf dem Mac. Abgleichen geht mit „Backup speichern“ und „Backup laden“ (z. B. per AirDrop).

Wichtig: Kommt eine neue JavaScript-Datei dazu, muss sie in `sw.js` in die Liste `DATEIEN`.
