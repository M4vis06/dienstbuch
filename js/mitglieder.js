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
    jf1: "2023-05-20",          // Jugendflamme Stufe 1, Datum der Abnahme
    jf2: "",                    // leer = noch nicht erworben
    jf3: "",
    leistungsspange: "",
    hose: "152",
    jacke: "158",
    handschuhe: "7",
    bemerkung: ""
  }

  Ältere Mitglieder haben die Felder für Abzeichen und Größen noch nicht.
  Deshalb steht unten oft  m.hose || ""  – das heißt: "m.hose, oder leer,
  falls es das Feld nicht gibt".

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

// Speichert nur die drei Kleidergrößen eines Mitglieds.
// Das geht ohne PIN, direkt im aufgeklappten Profil.
function groessenSpeichern(id, hose, jacke, handschuhe) {
  const daten = datenLaden();
  const m = daten.mitglieder.find(function (x) { return x.id === id; });
  if (!m) return;

  m.hose = hose.trim();
  m.jacke = jacke.trim();
  m.handschuhe = handschuhe.trim();
  datenSpeichern(daten);
}

// Baut ein Eingabefeld mit Überschrift für die Größen im Profil.
function groessenFeld(titel, wert) {
  const label = document.createElement("label");
  label.className = "profil-titel";
  label.textContent = titel;
  const eingabe = document.createElement("input");
  eingabe.type = "text";
  eingabe.value = wert || "";
  label.appendChild(eingabe);
  return { label: label, eingabe: eingabe };
}

// Baut die aufklappbare Profil-Zeile mit allen Angaben eines Mitglieds.
function profilZeile(m) {
  const zeile = document.createElement("tr");
  zeile.className = "profil-zeile";
  zeile.hidden = true; // erst beim Klick sichtbar

  const zelle = document.createElement("td");
  zelle.colSpan = 3; // über alle drei Spalten der Tabelle
  zeile.appendChild(zelle);

  // Jeder Eintrag: [Überschrift, Wert]
  const angaben = [
    ["Geburtsdatum", datumDeutsch(m.geburtsdatum)],
    ["Eintritt", datumDeutsch(m.eintritt)],
    ["Telefon (Eltern)", m.telefon],
    ["Jugendflamme 1", datumDeutsch(m.jf1 || "")],
    ["Jugendflamme 2", datumDeutsch(m.jf2 || "")],
    ["Jugendflamme 3", datumDeutsch(m.jf3 || "")],
    ["Leistungsspange", datumDeutsch(m.leistungsspange || "")],
    ["Bemerkung", m.bemerkung]
  ];

  const raster = document.createElement("div");
  raster.className = "profil";
  angaben.forEach(function (angabe) {
    const kasten = document.createElement("div");
    const titel = document.createElement("div");
    titel.className = "profil-titel";
    titel.textContent = angabe[0];
    const wert = document.createElement("div");
    wert.textContent = angabe[1] || "–";
    kasten.appendChild(titel);
    kasten.appendChild(wert);
    raster.appendChild(kasten);
  });
  zelle.appendChild(raster);

  // ----- Kleidergrößen: hier kann man sie ohne PIN ändern -----
  const groessen = document.createElement("div");
  groessen.className = "profil-groessen";

  const hose = groessenFeld("Hose", m.hose);
  const jacke = groessenFeld("Jacke", m.jacke);
  const handschuhe = groessenFeld("Handschuhe", m.handschuhe);

  const knopf = document.createElement("button");
  knopf.textContent = "Größen speichern";
  knopf.className = "knopf-haupt";

  const meldung = document.createElement("span");
  meldung.className = "leise";

  knopf.addEventListener("click", function () {
    groessenSpeichern(m.id, hose.eingabe.value, jacke.eingabe.value, handschuhe.eingabe.value);
    meldung.textContent = "Gespeichert ✓";
    // Nach 2 Sekunden (2000 Millisekunden) verschwindet die Meldung wieder.
    setTimeout(function () { meldung.textContent = ""; }, 2000);
  });

  groessen.appendChild(hose.label);
  groessen.appendChild(jacke.label);
  groessen.appendChild(handschuhe.label);
  groessen.appendChild(knopf);
  groessen.appendChild(meldung);
  zelle.appendChild(groessen);

  // ----- Kleiderkammer: Kleidung anfordern und abhaken (kleiderkammer.js) -----
  zelle.appendChild(kleidungImProfil(m, {
    hose: hose.eingabe,
    jacke: jacke.eingabe,
    handschuhe: handschuhe.eingabe
  }));

  return zeile;
}

// Zeichnet beide Mitglieder-Tabellen neu: die einfache Liste im Bereich
// "Mitglieder" und die Liste mit Knöpfen in der Verwaltung.
function mitgliederAnzeigen() {
  const liste = nachNameSortiert(datenLaden().mitglieder);

  feld("mitglieder-anzahl").textContent = liste.length;
  feld("mitglieder-leer").hidden = liste.length > 0;
  feld("mitglieder-tabelle").hidden = liste.length === 0;
  feld("mitglieder-tipp").hidden = liste.length === 0;
  feld("verwaltung-mitglieder-tabelle").hidden = liste.length === 0;

  const ansicht = feld("mitglieder-zeilen");
  const verwaltung = feld("verwaltung-mitglieder-zeilen");
  // Welche Profile sind gerade aufgeklappt? Nach dem Neuzeichnen wieder öffnen
  // (wichtig, wenn Änderungen anderer Betreuer live hereinkommen).
  const offeneProfile = [];
  ansicht.querySelectorAll(".profil-zeile:not([hidden])").forEach(function (p) {
    offeneProfile.push(p.dataset.id);
  });

  ansicht.innerHTML = "";    // alte Zeilen entfernen
  verwaltung.innerHTML = "";

  liste.forEach(function (m) {
    const name = m.nachname + ", " + m.vorname;
    const alter = alterBerechnen(m.geburtsdatum);

    // Nur zum Ansehen: ohne Knöpfe. Ein Klick klappt das Profil auf und zu.
    const zeile = tabellenZeile([name, alter, m.telefon]);
    const profil = profilZeile(m);
    profil.dataset.id = m.id;
    if (offeneProfile.indexOf(m.id) >= 0) profil.hidden = false;
    zeile.className = "klickbar" + (profil.hidden ? "" : " offen");
    zeile.addEventListener("click", function () {
      profil.hidden = !profil.hidden;
      zeile.classList.toggle("offen", !profil.hidden);
    });
    ansicht.appendChild(zeile);
    ansicht.appendChild(profil);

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
  feld("mitglied-jf1").value = m.jf1 || "";
  feld("mitglied-jf2").value = m.jf2 || "";
  feld("mitglied-jf3").value = m.jf3 || "";
  feld("mitglied-leistungsspange").value = m.leistungsspange || "";
  feld("mitglied-hose").value = m.hose || "";
  feld("mitglied-jacke").value = m.jacke || "";
  feld("mitglied-handschuhe").value = m.handschuhe || "";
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
    jf1: feld("mitglied-jf1").value,
    jf2: feld("mitglied-jf2").value,
    jf3: feld("mitglied-jf3").value,
    leistungsspange: feld("mitglied-leistungsspange").value,
    hose: feld("mitglied-hose").value.trim(),
    jacke: feld("mitglied-jacke").value.trim(),
    handschuhe: feld("mitglied-handschuhe").value.trim(),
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
