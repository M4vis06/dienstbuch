/*
  verwaltung.js – der Bereich "Verwaltung" (nur für den Jugendwart).

  Früher war die Verwaltung mit einer PIN geschützt. Jetzt meldet sich jede
  Person mit eigenem Konto an (siehe cloud.js), und die Datenbank weiß,
  wer Jugendwart (Admin) ist. Nur Admins sehen das Schloss unten rechts.

  Das Schloss öffnet die Verwaltung, "Schließen" blendet sie wieder aus.
  Das ist nur noch für die Übersicht: Die echte Sperre ist die Datenbank,
  die Betreuern das Löschen und Ändern von Stammdaten gar nicht erlaubt.
*/

let verwaltungOffen = false; // Ist die Verwaltung gerade eingeblendet?

// Wird von app.js und jahresplan.js gefragt.
function verwaltungEntsperrt() {
  return verwaltungOffen && istAdmin();
}

// Verwaltung einblenden: Navigationsknopf zeigen und hinwechseln.
function verwaltungEntsperren() {
  if (!istAdmin()) return;
  verwaltungOffen = true;
  feld("nav-verwaltung").hidden = false;
  bereichZeigen("verwaltung");
}

// Verwaltung wieder ausblenden.
function verwaltungSperren() {
  verwaltungOffen = false;
  feld("nav-verwaltung").hidden = true;
  formularZuruecksetzen();            // halb ausgefüllte Formulare leeren
  ausbilderFormularZuruecksetzen();
  bereichZeigen("mitglieder");
}

// Klick auf das Schloss unten auf der Seite.
feld("verwaltung-oeffnen").addEventListener("click", verwaltungEntsperren);
feld("verwaltung-sperren").addEventListener("click", verwaltungSperren);
