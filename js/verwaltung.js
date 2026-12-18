/*
  verwaltung.js – die PIN-Sperre für den Bereich "Verwaltung".

  So funktioniert es:
  - Unten rechts auf der Seite ist ein kleines Schloss.
  - Beim allerersten Klick legst du eine PIN fest (zweimal eingeben).
  - Danach fragt das Schloss jedes Mal nach der PIN.
  - Nach dem Neuladen der Seite ist die Verwaltung wieder gesperrt.

  WICHTIG – ehrlich gesagt: Das ist ein Sichtschutz, kein Tresor.
  Die PIN liegt im Browser auf diesem Rechner. Wer sich mit Webseiten
  auskennt, kommt auch ohne PIN an die Daten. Gegen neugierige Blicke
  von Jugendlichen am Rechner reicht es aber gut.

  PIN vergessen? Im Safari-Menü "Entwickeln" > "JavaScript-Konsole" eingeben:
      localStorage.removeItem("jf-admin-pin")
  Danach kann man beim nächsten Klick auf das Schloss eine neue PIN festlegen.
*/

const PIN_SCHLUESSEL = "jf-admin-pin";

let verwaltungOffen = false; // Ist die Verwaltung gerade entsperrt?
let pinSchritt = "";         // "pruefen", "neu" oder "wiederholen"
let ersterPin = "";          // merkt sich die PIN beim Festlegen bis zur Wiederholung

// Wird von app.js gefragt, ob der Bereich "Verwaltung" gezeigt werden darf.
function verwaltungEntsperrt() {
  return verwaltungOffen;
}

// Öffnet das PIN-Fenster für einen bestimmten Schritt.
function pinDialogZeigen(schritt) {
  pinSchritt = schritt;

  const titel = {
    pruefen: "PIN eingeben",
    neu: "PIN festlegen",
    wiederholen: "PIN wiederholen"
  };
  const hinweis = {
    pruefen: "Die Verwaltung ist geschützt.",
    neu: "Wähle eine PIN aus 4 bis 8 Ziffern.",
    wiederholen: "Bitte gib die neue PIN zur Sicherheit noch einmal ein."
  };

  feld("pin-titel").textContent = titel[schritt];
  feld("pin-hinweis").textContent = hinweis[schritt];
  feld("pin-eingabe").value = "";

  const dialog = feld("pin-dialog");
  if (!dialog.open) dialog.showModal(); // showModal() legt das Fenster über die Seite
  feld("pin-eingabe").focus();
}

// Zeigt eine Fehlermeldung im PIN-Fenster (oder versteckt sie bei leerem Text).
function pinFehler(text) {
  feld("pin-fehler").textContent = text;
  feld("pin-fehler").hidden = !text;
}

function pinDialogSchliessen() {
  pinFehler("");
  feld("pin-dialog").close();
}

// Verwaltung öffnen: Navigationsknopf zeigen und hinwechseln.
function verwaltungEntsperren() {
  verwaltungOffen = true;
  feld("nav-verwaltung").hidden = false;
  bereichZeigen("verwaltung");
}

// Verwaltung wieder sperren.
function verwaltungSperren() {
  verwaltungOffen = false;
  feld("nav-verwaltung").hidden = true;
  formularZuruecksetzen();            // halb ausgefüllte Formulare leeren
  ausbilderFormularZuruecksetzen();
  bereichZeigen("mitglieder");
}

// Klick auf das Schloss unten auf der Seite.
feld("verwaltung-oeffnen").addEventListener("click", function () {
  if (verwaltungOffen) {
    bereichZeigen("verwaltung"); // schon offen: einfach hinwechseln
  } else if (localStorage.getItem(PIN_SCHLUESSEL) === null) {
    pinDialogZeigen("neu");      // noch keine PIN: erst eine festlegen
  } else {
    pinDialogZeigen("pruefen");
  }
});

// "OK" im PIN-Fenster.
feld("pin-formular").addEventListener("submit", function (ereignis) {
  ereignis.preventDefault();
  const eingabe = feld("pin-eingabe").value;

  if (pinSchritt === "pruefen") {
    if (eingabe === localStorage.getItem(PIN_SCHLUESSEL)) {
      pinDialogSchliessen();
      verwaltungEntsperren();
    } else {
      pinFehler("Falsche PIN.");
      feld("pin-eingabe").value = "";
    }

  } else if (pinSchritt === "neu") {
    ersterPin = eingabe;
    pinFehler("");
    pinDialogZeigen("wiederholen");

  } else if (pinSchritt === "wiederholen") {
    if (eingabe === ersterPin) {
      localStorage.setItem(PIN_SCHLUESSEL, eingabe);
      pinDialogSchliessen();
      if (verwaltungOffen) {
        alert("Die PIN wurde geändert.");
      } else {
        verwaltungEntsperren();
      }
    } else {
      pinDialogZeigen("neu");
      pinFehler("Die beiden PINs waren unterschiedlich. Bitte noch einmal.");
    }
  }
});

feld("pin-abbrechen").addEventListener("click", pinDialogSchliessen);
feld("pin-aendern").addEventListener("click", function () { pinDialogZeigen("neu"); });
feld("verwaltung-sperren").addEventListener("click", verwaltungSperren);
