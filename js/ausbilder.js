/*
  ausbilder.js – die Ausbilder und Betreuer der Jugendfeuerwehr
  anlegen, anzeigen, bearbeiten und löschen (im Bereich "Verwaltung").

  Ein Ausbilder ist ein Objekt wie dieses:
  {
    id: "a-1734550000000",
    vorname: "Mavis",
    nachname: "Muster",
    funktion: "Jugendwart",
    telefon: "0170 7654321"
  }

  Im Dienst-Formular kann man dann einen dieser Ausbilder auswählen.
*/

// Zeichnet die Ausbilder-Tabelle neu.
function ausbilderAnzeigen() {
  const liste = nachNameSortiert(datenLaden().ausbilder);

  feld("ausbilder-leer").hidden = liste.length > 0;
  feld("ausbilder-tabelle").hidden = liste.length === 0;

  const tbody = feld("ausbilder-zeilen");
  tbody.innerHTML = "";

  liste.forEach(function (a) {
    tbody.appendChild(tabellenZeile([a.nachname + ", " + a.vorname, a.funktion, a.telefon], [
      { text: "Bearbeiten", beiKlick: function () { ausbilderBearbeiten(a.id); } },
      { text: "Löschen", beiKlick: function () { ausbilderLoeschen(a.id); } }
    ]));
  });
}

// Formular leeren.
function ausbilderFormularZuruecksetzen() {
  feld("ausbilder-formular").reset();
  feld("ausbilder-id").value = "";
  feld("ausbilder-formular-titel").textContent = "Neuer Ausbilder";
  feld("ausbilder-abbrechen").hidden = true;
}

// Einen Ausbilder ins Formular laden.
function ausbilderBearbeiten(id) {
  const a = datenLaden().ausbilder.find(function (x) { return x.id === id; });
  if (!a) return;

  feld("ausbilder-id").value = a.id;
  feld("ausbilder-vorname").value = a.vorname;
  feld("ausbilder-nachname").value = a.nachname;
  feld("ausbilder-funktion").value = a.funktion;
  feld("ausbilder-telefon").value = a.telefon;

  feld("ausbilder-formular-titel").textContent = "Ausbilder bearbeiten";
  feld("ausbilder-abbrechen").hidden = false;
  feld("ausbilder-formular-titel").scrollIntoView({ behavior: "smooth" });
  feld("ausbilder-vorname").focus();
}

// Einen Ausbilder nach Rückfrage löschen.
// Alte Dienste behalten den Namen, denn dort ist er als Text gespeichert.
function ausbilderLoeschen(id) {
  const daten = datenLaden();
  const a = daten.ausbilder.find(function (x) { return x.id === id; });
  if (!a) return;

  if (!confirm(a.vorname + " " + a.nachname + " wirklich löschen?")) return;

  daten.ausbilder = daten.ausbilder.filter(function (x) { return x.id !== id; });
  datenSpeichern(daten);

  if (feld("ausbilder-id").value === id) ausbilderFormularZuruecksetzen();
  ausbilderAnzeigen();
}

// "Speichern" im Ausbilder-Formular.
feld("ausbilder-formular").addEventListener("submit", function (ereignis) {
  ereignis.preventDefault();

  const daten = datenLaden();
  const id = feld("ausbilder-id").value;

  const ausbilder = {
    id: id || neueId("a"),
    vorname: feld("ausbilder-vorname").value.trim(),
    nachname: feld("ausbilder-nachname").value.trim(),
    funktion: feld("ausbilder-funktion").value.trim(),
    telefon: feld("ausbilder-telefon").value.trim()
  };

  if (id) {
    daten.ausbilder = daten.ausbilder.map(function (x) { return x.id === id ? ausbilder : x; });
  } else {
    daten.ausbilder.push(ausbilder);
  }

  datenSpeichern(daten);
  ausbilderFormularZuruecksetzen();
  ausbilderAnzeigen();
});

feld("ausbilder-abbrechen").addEventListener("click", ausbilderFormularZuruecksetzen);

// Beim Start einmal anzeigen.
ausbilderAnzeigen();
