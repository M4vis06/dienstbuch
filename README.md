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
| `js/speicher.js` | Daten im Browser speichern und laden, Backup Export/Import |
| `js/mitglieder.js` | Mitgliederliste: anlegen, anzeigen, bearbeiten, löschen |
| `js/dienste.js` | Dienstbuch: Dienste eintragen, Anwesenheit abhaken, bearbeiten, löschen |
| `js/app.js` | Steuerung: was beim Klicken passiert, z. B. Bereich wechseln |
| `.gitignore` | Sagt Git, welche Dateien es ignorieren soll |

## Datensicherung

Unten auf der Seite: **Backup speichern** lädt eine JSON-Datei herunter,
**Backup laden** spielt sie wieder ein. Regelmäßig ein Backup machen!
