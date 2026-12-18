/*
  mitglieder.js – alles rund um die Mitgliederliste:
  anlegen, anzeigen, bearbeiten und löschen.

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
*/

// Kurzform, um ein Element auf der Seite über seine id zu finden.
function feld(id) {
  return document.getElementById(id);
}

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

// Macht aus "2022-09-01" das deutsche Format "01.09.2022".
function datumDeutsch(datum) {
  if (!datum) return "";
  const teile = datum.split("-"); // ["2022", "09", "01"]
  return teile[2] + "." + teile[1] + "." + teile[0];
}

// Zeichnet die Tabelle mit allen Mitgliedern neu.
function mitgliederAnzeigen() {
  const daten = datenLaden();

  // Nach Nachname, dann Vorname sortieren.
  const liste = daten.mitglieder.slice().sort(function (a, b) {
    return (a.nachname + a.vorname).localeCompare(b.nachname + b.vorname, "de");
  });

  feld("mitglieder-anzahl").textContent = liste.length;
  feld("mitglieder-leer").hidden = liste.length > 0;
  feld("mitglieder-tabelle").hidden = liste.length === 0;

  const tbody = feld("mitglieder-zeilen");
  tbody.innerHTML = ""; // alte Zeilen entfernen

  liste.forEach(function (m) {
    const zeile = document.createElement("tr");

    // Jede Zelle einzeln mit textContent füllen. Das ist sicher, auch wenn
    // jemand seltsame Zeichen wie < oder > in einen Namen schreibt.
    [
      m.nachname + ", " + m.vorname,
      alterBerechnen(m.geburtsdatum),
      datumDeutsch(m.eintritt),
      m.telefon
    ].forEach(function (inhalt) {
      const zelle = document.createElement("td");
      zelle.textContent = inhalt;
      zeile.appendChild(zelle);
    });

    // Letzte Zelle: Knöpfe zum Bearbeiten und Löschen.
    const aktionen = document.createElement("td");
    aktionen.className = "aktionen";

    const bearbeiten = document.createElement("button");
    bearbeiten.textContent = "Bearbeiten";
    bearbeiten.className = "knopf-klein";
    bearbeiten.addEventListener("click", function () {
      mitgliedBearbeiten(m.id);
    });

    const loeschen = document.createElement("button");
    loeschen.textContent = "Löschen";
    loeschen.className = "knopf-klein";
    loeschen.addEventListener("click", function () {
      mitgliedLoeschen(m.id);
    });

    aktionen.appendChild(bearbeiten);
    aktionen.append(" ");
    aktionen.appendChild(loeschen);
    zeile.appendChild(aktionen);

    tbody.appendChild(zeile);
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
    id: id || "m-" + Date.now(), // neue id, wenn noch keine da ist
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
