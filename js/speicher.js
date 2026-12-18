/*
  speicher.js – alles rund ums Speichern der Daten.

  Die Daten liegen im "localStorage" des Browsers. Das ist ein kleiner
  Speicher, den jede Webseite im Browser bekommt. Er bleibt erhalten,
  auch wenn man den Browser schließt.

  Seit der Cloud-Version ist der localStorage nur noch die Kopie auf dem
  Gerät: cloud.js schickt jede Änderung an die Online-Datenbank.
  Wichtig: Der localStorage gehört zu EINEM Browser auf EINEM Rechner.
  Deshalb gibt es Export/Import als Backup-Datei.
*/

// Unter diesem Namen legen wir unsere Daten im localStorage ab.
const SPEICHER_SCHLUESSEL = "jf-dienstbuch";

// So sehen die Daten aus, wenn noch nichts gespeichert ist.
function leereDaten() {
  return {
    version: 1,
    mitglieder: [], // Liste der Mitglieder
    ausbilder: [],  // Liste der Ausbilder
    dienste: [],    // Liste der Dienste
    termine: [],    // Jahresplan: geplante Termine mit Notizen
    kleidung: []    // Kleiderkammer: angeforderte Kleidung
  };
}

// Daten aus dem localStorage holen.
function datenLaden() {
  const text = localStorage.getItem(SPEICHER_SCHLUESSEL);
  if (text === null) {
    return leereDaten(); // noch nie gespeichert
  }
  const daten = JSON.parse(text); // Text wieder in ein JavaScript-Objekt umwandeln

  // Ältere Daten (und Backups) kennen die Ausbilder und Termine noch nicht.
  // Dann ergänzen wir leere Listen, damit nichts kaputtgeht.
  if (!Array.isArray(daten.ausbilder)) {
    daten.ausbilder = [];
  }
  if (!Array.isArray(daten.kleidung)) {
    daten.kleidung = [];
  }
  if (!Array.isArray(daten.termine)) {
    daten.termine = [];
  }
  return daten;
}

// Daten in den localStorage schreiben.
function datenSpeichern(daten) {
  const text = JSON.stringify(daten); // Objekt in Text umwandeln
  localStorage.setItem(SPEICHER_SCHLUESSEL, text);

  // Merken, dass es Neues für die Cloud gibt, und den Abgleich anstoßen
  // (siehe cloud.js). So landen Änderungen auch bei den anderen Betreuern.
  localStorage.setItem("jf-cloud-ausstehend", "1");
  cloudAbgleichPlanen();
}

// Export: alle Daten als JSON-Datei herunterladen.
function datenExportieren() {
  const daten = datenLaden();
  const text = JSON.stringify(daten, null, 2); // schön eingerückt
  const datei = new Blob([text], { type: "application/json" });

  // Dateiname mit heutigem Datum, z. B. dienstbuch-backup-2026-12-18.json
  const heute = heuteAlsText();

  // Ein unsichtbarer Link, den wir "anklicken", um den Download zu starten.
  const link = document.createElement("a");
  link.href = URL.createObjectURL(datei);
  link.download = "dienstbuch-backup-" + heute + ".json";

  // Merken, wann das letzte Backup war (für die monatliche Erinnerung).
  localStorage.setItem("jf-letztes-backup", heute);
  backupDatumMerken(heute); // auch in der Cloud, für alle Geräte (erinnerung.js)
  link.click();
  URL.revokeObjectURL(link.href);
}

// Import: eine JSON-Datei einlesen und als neue Daten speichern.
function datenImportieren(datei) {
  const leser = new FileReader();

  leser.onload = function () {
    try {
      const daten = JSON.parse(leser.result);

      // Kurze Prüfung, ob die Datei zu unserer App passt.
      if (!Array.isArray(daten.mitglieder) || !Array.isArray(daten.dienste)) {
        alert("Diese Datei ist kein gültiges Dienstbuch-Backup.");
        return;
      }

      const ok = confirm(
        "Achtung: Die aktuellen Daten werden durch das Backup ersetzt. Fortfahren?"
      );
      if (ok) {
        datenSpeichern(daten);
        alert("Backup wurde geladen.");
        location.reload(); // Seite neu laden, damit die neuen Daten erscheinen
      }
    } catch (fehler) {
      alert("Die Datei konnte nicht gelesen werden.");
    }
  };

  leser.readAsText(datei);
}
