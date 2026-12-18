/*
  mitglieder.js – alles rund um die Mitglieder:
  anzeigen (Bereich "Mitglieder") und pflegen (Bereich "Verwaltung").

  Ein Mitglied ist ein Objekt wie dieses:
  {
    id: "m-1734550000000",
    vorname: "Lena",
    nachname: "Muster",
    geburtsdatum: "2013-04-02",
    eintritt: "2022-09-01",
    telefon: "0170 1234567",
    bemerkung: ""
  }

  Hinweis zum Löschen: Ein gelöschtes Mitglied verschwindet nur aus der
  Mitgliederliste. In alten Diensten bleibt es als "gelöschtes Mitglied"
  gezählt, damit die Anwesenheitszahlen im Dienstbuch stimmen.
*/

// Rechnet aus einem Geburtsdatum ("2013-04-02") das Alter in Jahren aus.
function alterBerechnen(geburtsdatum) {
  if (!geburtsdatum) return "";
  const geburt = new Date(geburtsdatum);
  const heute = new Date();
  let alter = heute.getFullYear() - geburt.getFullYear();
  // Hatte die Person dieses Jahr noch nicht Geburtstag? Dann ein Jahr weniger.
  const nochKeinGeburtstag =
    heute.getMonth() < geburt.getMonth() ||
    (heute.getMonth() === geburt.getMonth() && heute.getDate() < geburt.getDate());
  if (nochKeinGeburtstag) alter = alter - 1;
  return alter;
}

// Zeichnet beide Mitglieder-Tabellen neu: die einfache Liste im Bereich
// "Mitglieder" und die Liste mit Knöpfen in der Verwaltung.
function mitgliederAnzeigen() {
  const liste = nachNameSortiert(datenLaden().mitglieder);

  feld("mitglieder-anzahl").textContent = liste.length;
  feld("mitglieder-leer").hidden = liste.length > 0;
  feld("mitglieder-tabelle").hidden = liste.length === 0;
  feld("verwaltung-mitglieder-tabelle").hidden = liste.length === 0;

  const ansicht = feld("mitglieder-zeilen");
  const verwaltung = feld("verwaltung-mitglieder-zeilen");
  ansicht.innerHTML = "";    // alte Zeilen entfernen
  verwaltung.innerHTML = "";

  liste.forEach(function (m) {
    const name = m.nachname + ", " + m.vorname;
    const alter = alterBerechnen(m.geburtsdatum);

    // Nur zum Ansehen: ohne Knöpfe
    ansicht.appendChild(tabellenZeile([name, alter, datumDeutsch(m.eintritt), m.telefon]));

    // In der Verwaltung: mit Knöpfen zum Bearbeiten und Löschen
    verwaltung.appendChild(tabellenZeile([name, alter, m.telefon], [
      { text: "Bearbeiten", beiKlick: function () { mitgliedBearbeiten(m.id); } },
      { text: "Löschen", beiKlick: function () { mitgliedLoeschen(m.id); } }
    ]));
  });
}

// Formular leeren und wieder auf "Neues Mitglied" stellen.
function formularZuruecksetzen() {
  feld("mitglied-formular").reset();
  feld("mitglied-id").value = "";
  feld("mitglied-formular-titel").textContent = "Neues Mitglied";
  feld("mitglied-abbrechen").hidden = true;
}

// Die Daten eines Mitglieds ins Formular laden, damit man sie ändern kann.
function mitgliedBearbeiten(id) {
  const m = datenLaden().mitglieder.find(function (x) { return x.id === id; });
  if (!m) return;

  feld("mitglied-id").value = m.id;
  feld("mitglied-vorname").value = m.vorname;
  feld("mitglied-nachname").value = m.nachname;
  feld("mitglied-geburtsdatum").value = m.geburtsdatum;
  feld("mitglied-eintritt").value = m.eintritt;
  feld("mitglied-telefon").value = m.telefon;
  feld("mitglied-bemerkung").value = m.bemerkung;

  feld("mitglied-formular-titel").textContent = "Mitglied bearbeiten";
  feld("mitglied-abbrechen").hidden = false;
  feld("mitglied-formular-titel").scrollIntoView({ behavior: "smooth" });
  feld("mitglied-vorname").focus();
}

// Ein Mitglied nach Rückfrage löschen.
function mitgliedLoeschen(id) {
  const daten = datenLaden();
  const m = daten.mitglieder.find(function (x) { return x.id === id; });
  if (!m) return;

  if (!confirm(m.vorname + " " + m.nachname + " wirklich löschen?")) return;

  // Alle behalten, außer dem einen mit dieser id.
  daten.mitglieder = daten.mitglieder.filter(function (x) { return x.id !== id; });
  datenSpeichern(daten);

  // Falls genau dieses Mitglied gerade im Formular war: Formular leeren.
  if (feld("mitglied-id").value === id) formularZuruecksetzen();
  mitgliederAnzeigen();
}

// Wird aufgerufen, wenn man im Formular auf "Speichern" klickt.
feld("mitglied-formular").addEventListener("submit", function (ereignis) {
  ereignis.preventDefault(); // verhindert, dass die Seite neu lädt

  const daten = datenLaden();
  const id = feld("mitglied-id").value;

  // Die Werte aus dem Formular einsammeln (trim() entfernt Leerzeichen am Rand).
  const mitglied = {
    id: id || neueId("m"), // neue id, wenn noch keine da ist
    vorname: feld("mitglied-vorname").value.trim(),
    nachname: feld("mitglied-nachname").value.trim(),
    geburtsdatum: feld("mitglied-geburtsdatum").value,
    eintritt: feld("mitglied-eintritt").value,
    telefon: feld("mitglied-telefon").value.trim(),
    bemerkung: feld("mitglied-bemerkung").value.trim()
  };

  if (id) {
    // Bearbeiten: das alte Mitglied in der Liste ersetzen.
    daten.mitglieder = daten.mitglieder.map(function (x) {
      return x.id === id ? mitglied : x;
    });
  } else {
    // Neu: hinten an die Liste anhängen.
    daten.mitglieder.push(mitglied);
  }

  datenSpeichern(daten);
  formularZuruecksetzen();
  mitgliederAnzeigen();
});

feld("mitglied-abbrechen").addEventListener("click", formularZuruecksetzen);

// Beim Start einmal die Liste anzeigen.
mitgliederAnzeigen();
