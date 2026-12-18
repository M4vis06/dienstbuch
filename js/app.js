/*
  app.js – die Steuerung der App.
  Hier steht, was passiert, wenn man auf die Knöpfe klickt.
*/

// Zeigt einen Bereich (z. B. "dienste") und versteckt die anderen.
function bereichZeigen(name) {
  // Die Verwaltung gibt es nur für den Jugendwart, wenn sie geöffnet wurde.
  if (name === "verwaltung" && !verwaltungEntsperrt()) {
    name = "mitglieder";
  }

  // Alle Bereiche durchgehen: nur der gewählte bleibt sichtbar.
  document.querySelectorAll(".bereich").forEach(function (bereich) {
    bereich.hidden = bereich.id !== name;
  });

  // Den passenden Navigationsknopf hervorheben.
  document.querySelectorAll(".nav-knopf").forEach(function (knopf) {
    knopf.classList.toggle("aktiv", knopf.dataset.bereich === name);
  });

  // Beim Wechsel zu den Diensten: Mitglieder-Kästchen und Liste auffrischen.
  if (name === "dienste") {
    diensteAktualisieren();
  }

  // Beim Wechsel zum Jahresplan: neu zeichnen.
  if (name === "jahresplan") {
    jahresplanAnzeigen();
  }

  if (name === "kleiderkammer") {
    kleiderkammerAnzeigen();
  }

  // Beim Wechsel zur Auswertung: mit den aktuellen Daten neu rechnen.
  if (name === "auswertung") {
    auswertungAnzeigen();
  }

  // Merken, welcher Bereich offen war (für das nächste Öffnen).
  // Die Verwaltung merken wir uns nicht, sie ist nach dem Neuladen gesperrt.
  if (name !== "verwaltung") {
    localStorage.setItem("jf-letzter-bereich", name);
  }
}

// Jedem Navigationsknopf sagen, was beim Klick passieren soll.
document.querySelectorAll(".nav-knopf").forEach(function (knopf) {
  knopf.addEventListener("click", function () {
    bereichZeigen(knopf.dataset.bereich);
  });
});

// Export-Knopf
document.getElementById("export-knopf").addEventListener("click", datenExportieren);

// Import (in der Verwaltung): sobald eine Datei ausgewählt wurde, einlesen.
document.getElementById("import-datei").addEventListener("change", function (ereignis) {
  const datei = ereignis.target.files[0];
  if (datei) {
    datenImportieren(datei);
  }
  ereignis.target.value = ""; // damit man dieselbe Datei nochmal wählen kann
});

// Beim Start: den zuletzt geöffneten Bereich zeigen (sonst "mitglieder").
bereichZeigen(localStorage.getItem("jf-letzter-bereich") || "mitglieder");

// Anmeldung prüfen und Daten aus der Cloud holen (siehe cloud.js).
cloudStarten();

// Offline-Speicher (Service Worker) anmelden, damit die App auf dem iPhone
// auch ohne Internet startet. Das klappt nur über eine https-Adresse,
// nicht beim Öffnen per Doppelklick. Dann passiert hier einfach nichts.
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js");
}
