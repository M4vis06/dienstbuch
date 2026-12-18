/*
  dienste.js – das eigentliche Dienstbuch:
  Dienste eintragen, anzeigen, bearbeiten, löschen und die Anwesenheit abhaken.

  Ein Dienst ist ein Objekt wie dieses:
  {
    id: "d-1734550000000",
    datum: "2026-12-18",
    beginn: "17:00",
    ende: "19:00",
    art: "Übungsdienst",
    thema: "Knoten und Stiche",
    ort: "Gerätehaus",
    ausbilder: ["Mavis Muster", "Tom Beispiel"],  // Namen, mehrere möglich
    bemerkung: "",
    anwesend: ["m-1734...", "m-1735..."]   // ids der anwesenden Mitglieder
  }

  Früher konnte ein Dienst nur EINEN Ausbilder haben, als Text gespeichert
  (z. B. ausbilder: "Mavis Muster"). Die Funktion ausbilderVonDienst()
  macht daraus immer eine Liste, damit alte Dienste weiter funktionieren.
*/

// Gibt die Ausbilder eines Dienstes immer als Liste zurück.
function ausbilderVonDienst(d) {
  if (Array.isArray(d.ausbilder)) return d.ausbilder; // neu: schon eine Liste
  if (d.ausbilder) return [d.ausbilder];              // alt: ein einzelner Name
  return [];                                          // keiner eingetragen
}

// Rechnet aus Beginn und Ende die Dauer in Minuten aus.
function dauerInMinuten(beginn, ende) {
  if (!beginn || !ende) return 0;
  const [bStunde, bMinute] = beginn.split(":").map(Number);
  const [eStunde, eMinute] = ende.split(":").map(Number);
  const minuten = (eStunde * 60 + eMinute) - (bStunde * 60 + bMinute);
  return minuten > 0 ? minuten : 0;
}

// Macht aus 90 Minuten den Text "1:30 h".
function dauerText(minuten) {
  if (!minuten) return "";
  const stunden = Math.floor(minuten / 60);
  const rest = String(minuten % 60).padStart(2, "0");
  return stunden + ":" + rest + " h";
}

// Liest aus den Kästchen, welche Mitglieder gerade angehakt sind.
function angehakteIds() {
  const kaestchen = document.querySelectorAll("#anwesenheit-liste input:checked");
  return Array.from(kaestchen).map(function (k) { return k.value; });
}

// Zählt die Haken und schreibt die Zahl neben "Anwesend".
function anwesendZaehlen() {
  feld("anwesend-anzahl").textContent = angehakteIds().length;
}

// Baut für jedes Mitglied ein Kästchen. "angehakt" ist die Liste der ids,
// die schon einen Haken haben sollen.
function anwesenheitAufbauen(angehakt) {
  const mitglieder = datenLaden().mitglieder.slice().sort(function (a, b) {
    return (a.nachname + a.vorname).localeCompare(b.nachname + b.vorname, "de");
  });

  const liste = feld("anwesenheit-liste");
  liste.innerHTML = "";
  feld("anwesenheit-leer").hidden = mitglieder.length > 0;

  mitglieder.forEach(function (m) {
    const label = document.createElement("label");
    const kaestchen = document.createElement("input");
    kaestchen.type = "checkbox";
    kaestchen.value = m.id;
    kaestchen.checked = angehakt.includes(m.id);
    kaestchen.addEventListener("change", anwesendZaehlen);

    label.appendChild(kaestchen);
    label.append(" " + m.vorname + " " + m.nachname);
    liste.appendChild(label);
  });

  anwesendZaehlen();
}

// Zeichnet beide Dienst-Tabellen neu (neueste zuerst):
// im Bereich "Dienste" mit "Bearbeiten", in der Verwaltung mit "Löschen".
function diensteAnzeigen() {
  const daten = datenLaden();

  // Damit wir zu einer id schnell den Namen finden.
  const namen = {};
  daten.mitglieder.forEach(function (m) {
    namen[m.id] = m.vorname + " " + m.nachname;
  });

  const liste = daten.dienste.slice().sort(function (a, b) {
    return b.datum.localeCompare(a.datum); // b vor a = absteigend
  });

  feld("dienste-anzahl").textContent = liste.length;
  feld("dienste-leer").hidden = liste.length > 0;
  feld("dienste-tabelle").hidden = liste.length === 0;
  feld("verwaltung-dienste-leer").hidden = liste.length > 0;
  feld("verwaltung-dienste-tabelle").hidden = liste.length === 0;

  const ansicht = feld("dienste-zeilen");
  const verwaltung = feld("verwaltung-dienste-zeilen");
  ansicht.innerHTML = "";
  verwaltung.innerHTML = "";

  liste.forEach(function (d) {
    // Bereich "Dienste": nur Bearbeiten
    const zeile = tabellenZeile([
      datumDeutsch(d.datum),
      d.art,
      d.thema,
      ausbilderVonDienst(d).join(", "),
      dauerText(dauerInMinuten(d.beginn, d.ende)),
      d.anwesend.length
    ], [
      { text: "Bearbeiten", beiKlick: function () { dienstBearbeiten(d.id); } }
    ]);

    // Fährt man mit der Maus über die Anzahl, erscheinen die Namen.
    zeile.children[5].title = d.anwesend
      .map(function (id) { return namen[id] || "(gelöschtes Mitglied)"; })
      .join(", ");
    ansicht.appendChild(zeile);

    // Verwaltung: nur Löschen
    verwaltung.appendChild(tabellenZeile([
      datumDeutsch(d.datum),
      d.thema,
      d.anwesend.length
    ], [
      { text: "Löschen", beiKlick: function () { dienstLoeschen(d.id); } }
    ]));
  });
}

// Liest aus den Kästchen, welche Ausbilder gerade angehakt sind (ihre Namen).
function angehakteAusbilder() {
  const kaestchen = document.querySelectorAll("#ausbilder-auswahl input:checked");
  return Array.from(kaestchen).map(function (k) { return k.value; });
}

// Zählt die Haken und schreibt die Zahl neben "Ausbilder".
function ausbilderZaehlen() {
  feld("ausbilder-anzahl").textContent = angehakteAusbilder().length;
}

// Baut für jeden Ausbilder aus der Verwaltung ein Kästchen.
// "gewaehlt" ist die Liste der Namen, die einen Haken haben sollen.
function ausbilderAuswahlAufbauen(gewaehlt) {
  const liste = feld("ausbilder-auswahl");
  liste.innerHTML = "";

  // Namen aller Ausbilder, z. B. ["Mavis Muster", "Tom Beispiel"]
  const namen = nachNameSortiert(datenLaden().ausbilder).map(function (a) {
    return a.vorname + " " + a.nachname;
  });

  // Ein alter Dienst kann Namen haben, die es in der Liste nicht mehr gibt
  // (Ausbilder gelöscht). Die nehmen wir trotzdem auf, damit sie beim
  // Speichern nicht verloren gehen.
  gewaehlt.forEach(function (name) {
    if (!namen.includes(name)) namen.push(name);
  });

  feld("ausbilder-auswahl-leer").hidden = namen.length > 0;

  namen.forEach(function (name) {
    const label = document.createElement("label");
    const kaestchen = document.createElement("input");
    kaestchen.type = "checkbox";
    kaestchen.value = name;
    kaestchen.checked = gewaehlt.includes(name);
    kaestchen.addEventListener("change", ausbilderZaehlen);

    label.appendChild(kaestchen);
    label.append(" " + name);
    liste.appendChild(label);
  });

  ausbilderZaehlen();
}

// Formular leeren. Das Datum wird auf heute gesetzt, das spart Tipparbeit.
function dienstFormularZuruecksetzen() {
  feld("dienst-formular").reset();
  feld("dienst-id").value = "";
  feld("dienst-termin-id").value = "";
  feld("dienst-datum").value = heuteAlsText();
  feld("dienst-formular-titel").textContent = "Neuer Dienst";
  feld("dienst-abbrechen").hidden = true;
  sonstigesUmschalten("dienst-art"); // Textfelder für "Sonstiges" wieder ausblenden
  sonstigesUmschalten("dienst-ort");
  ausbilderAuswahlAufbauen([]);
  anwesenheitAufbauen([]);
}

// Einen Dienst ins Formular laden.
function dienstBearbeiten(id) {
  const d = datenLaden().dienste.find(function (x) { return x.id === id; });
  if (!d) return;

  feld("dienst-id").value = d.id;
  feld("dienst-termin-id").value = d.terminId || "";
  feld("dienst-datum").value = d.datum;
  feld("dienst-beginn").value = d.beginn;
  feld("dienst-ende").value = d.ende;
  auswahlSetzen("dienst-art", d.art);
  feld("dienst-thema").value = d.thema;
  auswahlSetzen("dienst-ort", d.ort);
  ausbilderAuswahlAufbauen(ausbilderVonDienst(d));
  feld("dienst-bemerkung").value = d.bemerkung;
  anwesenheitAufbauen(d.anwesend);

  feld("dienst-formular-titel").textContent = "Dienst bearbeiten";
  feld("dienst-abbrechen").hidden = false;
  feld("dienst-formular-titel").scrollIntoView({ behavior: "smooth" });
}

// Einen Dienst nach Rückfrage löschen.
function dienstLoeschen(id) {
  const daten = datenLaden();
  const d = daten.dienste.find(function (x) { return x.id === id; });
  if (!d) return;

  if (!confirm("Dienst vom " + datumDeutsch(d.datum) + " (" + d.thema + ") wirklich löschen?")) return;

  daten.dienste = daten.dienste.filter(function (x) { return x.id !== id; });
  datenSpeichern(daten);

  if (feld("dienst-id").value === id) dienstFormularZuruecksetzen();
  diensteAnzeigen();
}

// "Speichern" im Dienst-Formular.
feld("dienst-formular").addEventListener("submit", function (ereignis) {
  ereignis.preventDefault();

  const daten = datenLaden();
  const id = feld("dienst-id").value;

  // Beim Bearbeiten: Haken von inzwischen gelöschten Mitgliedern behalten,
  // denn für sie gibt es kein Kästchen mehr.
  let alteGeloeschte = [];
  if (id) {
    const alt = daten.dienste.find(function (x) { return x.id === id; });
    const vorhandene = daten.mitglieder.map(function (m) { return m.id; });
    alteGeloeschte = alt.anwesend.filter(function (mid) { return !vorhandene.includes(mid); });
  }

  const dienst = {
    id: id || neueId("d"),
    datum: feld("dienst-datum").value,
    beginn: feld("dienst-beginn").value,
    ende: feld("dienst-ende").value,
    art: auswahlWert("dienst-art"),   // bei "Sonstiges" der eingetippte Text
    thema: feld("dienst-thema").value.trim(),
    ort: auswahlWert("dienst-ort"),
    ausbilder: angehakteAusbilder(),
    bemerkung: feld("dienst-bemerkung").value.trim(),
    anwesend: angehakteIds().concat(alteGeloeschte),
    terminId: feld("dienst-termin-id").value   // leer, wenn nicht aus dem Jahresplan
  };

  if (dauerInMinuten(dienst.beginn, dienst.ende) === 0 && dienst.beginn && dienst.ende) {
    alert("Das Ende muss nach dem Beginn liegen.");
    return;
  }

  if (id) {
    daten.dienste = daten.dienste.map(function (x) { return x.id === id ? dienst : x; });
  } else {
    daten.dienste.push(dienst);
  }

  datenSpeichern(daten);
  dienstFormularZuruecksetzen();
  diensteAnzeigen();
});

feld("dienst-abbrechen").addEventListener("click", dienstFormularZuruecksetzen);

// Wählt man bei Art oder Ort etwas anderes aus, Textfeld ein- oder ausblenden.
feld("dienst-art").addEventListener("change", function () { sonstigesUmschalten("dienst-art"); });
feld("dienst-ort").addEventListener("change", function () { sonstigesUmschalten("dienst-ort"); });

feld("alle-anwesend").addEventListener("click", function () {
  document.querySelectorAll("#anwesenheit-liste input").forEach(function (k) { k.checked = true; });
  anwesendZaehlen();
});

feld("keiner-anwesend").addEventListener("click", function () {
  document.querySelectorAll("#anwesenheit-liste input").forEach(function (k) { k.checked = false; });
  anwesendZaehlen();
});

// Wird von app.js aufgerufen, wenn man zum Bereich "Dienste" wechselt.
// So erscheinen neu angelegte Mitglieder und Ausbilder sofort im Formular,
// ohne dass schon gesetzte Haken oder die Auswahl verloren gehen.
function diensteAktualisieren() {
  ausbilderAuswahlAufbauen(angehakteAusbilder());
  anwesenheitAufbauen(angehakteIds());
  diensteAnzeigen();
}

// Beim Start einmal alles anzeigen.
dienstFormularZuruecksetzen();
diensteAnzeigen();

// Wird vom Jahresplan aufgerufen ("Ins Dienstbuch"): wechselt zu den
// Diensten und füllt das Formular mit den Angaben aus dem Termin vor.
function dienstAusTermin(terminId) {
  const t = datenLaden().termine.find(function (x) { return x.id === terminId; });
  if (!t) return;

  bereichZeigen("dienste");
  dienstFormularZuruecksetzen();

  feld("dienst-termin-id").value = t.id;
  feld("dienst-datum").value = t.datum;
  // Uhrzeiten nur übernehmen, wenn sie im Termin stehen (sonst bleiben 17–19 Uhr).
  if (t.beginn) feld("dienst-beginn").value = t.beginn;
  if (t.ende) feld("dienst-ende").value = t.ende;
  // "Dienst" ist kein richtiges Thema, dann bleibt das Feld zum Ausfüllen leer.
  feld("dienst-thema").value = t.titel === "Dienst" ? "" : t.titel;
  feld("dienst-bemerkung").value = t.notiz || "";

  feld("dienst-formular-titel").textContent = "Dienst aus dem Jahresplan eintragen";
  feld("dienst-abbrechen").hidden = false;
  feld("dienst-formular-titel").scrollIntoView({ behavior: "smooth" });
  feld("dienst-thema").focus();
}
