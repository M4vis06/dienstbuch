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
| `js/mitglieder.js` | Mitglieder anzeigen und in der Verwaltung pflegen |
| `js/ausbilder.js` | Ausbilder in der Verwaltung pflegen |
| `js/dienste.js` | Dienstbuch: Dienste eintragen, Anwesenheit abhaken, bearbeiten (löschen in der Verwaltung) |
| `js/auswertung.js` | Auswertung: Kennzahlen, Anwesenheit pro Mitglied, Dienste nach Art |
| `js/jahresplan.js` | Jahresplan: Termine nach Monaten, Notizen, Termine aus Datei laden |
| `js/verwaltung.js` | PIN-Sperre für den Bereich Verwaltung |
| `js/app.js` | Steuerung: was beim Klicken passiert, z. B. Bereich wechseln |
| `manifest.json` | Name, Farben und Icon der App für den iPhone-Home-Bildschirm |
| `sw.js` | Service Worker: merkt sich die App-Dateien, damit sie offline startet |
| `icons/` | App-Icon (icon.svg ist die Vorlage, die PNG-Bilder sind daraus gemacht) |
| `.gitignore` | Sagt Git, welche Dateien es ignorieren soll |

## Verwaltung (mit PIN)

Unten rechts ist ein kleines Schloss. Beim ersten Klick legst du eine PIN fest,
danach fragt es jedes Mal danach. In der Verwaltung pflegst du Mitglieder und Ausbilder, löschst Dienste
und kannst ein Backup einspielen. Nach dem Neuladen ist sie wieder gesperrt.

Die PIN ist ein Sichtschutz, kein echter Schutz: Wer sich auskennt, kommt
im Browser auch ohne PIN an die Daten.

**PIN vergessen?** In Safari unter „Entwickeln“ die „JavaScript-Konsole“ öffnen
und `localStorage.removeItem("jf-admin-pin")` eingeben. Danach eine neue PIN festlegen.

## Datensicherung

Unten auf der Seite speichert **Backup speichern** eine JSON-Datei.
Eingespielt wird sie in der Verwaltung mit **Backup laden**. Regelmäßig ein Backup machen!

## Auf dem iPhone

Dafür muss die App unter einer https-Adresse erreichbar sein. In Safari die Adresse öffnen,
auf „Teilen“ und dann „Zum Home-Bildschirm“ tippen. Die Daten auf dem iPhone sind getrennt
von denen auf dem Mac. Abgleichen geht mit „Backup speichern“ und „Backup laden“ (z. B. per AirDrop).

Wichtig: Kommt eine neue JavaScript-Datei dazu, muss sie in `sw.js` in die Liste `DATEIEN`.
