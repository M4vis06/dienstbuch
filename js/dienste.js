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
    ausbilder: "Mavis",
    bemerkung: "",
    anwesend: ["m-1734...", "m-1735..."]   // ids der anwesenden Mitglieder
  }
*/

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

// Zeichnet die Tabelle mit allen Diensten neu (neueste zuerst).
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

  const tbody = feld("dienste-zeilen");
  tbody.innerHTML = "";

  liste.forEach(function (d) {
    const zeile = document.createElement("tr");

    [
      datumDeutsch(d.datum),
      d.art,
      d.thema,
      dauerText(dauerInMinuten(d.beginn, d.ende)),
      d.anwesend.length
    ].forEach(function (inhalt) {
      const zelle = document.createElement("td");
      zelle.textContent = inhalt;
      zeile.appendChild(zelle);
    });

    // Fährt man mit der Maus über die Anzahl, erscheinen die Namen.
    const anwesendZelle = zeile.children[4];
    anwesendZelle.title = d.anwesend
      .map(function (id) { return namen[id] || "(gelöschtes Mitglied)"; })
      .join(", ");

    const aktionen = document.createElement("td");
    aktionen.className = "aktionen";

    const bearbeiten = document.createElement("button");
    bearbeiten.textContent = "Bearbeiten";
    bearbeiten.className = "knopf-klein";
    bearbeiten.addEventListener("click", function () {
      dienstBearbeiten(d.id);
    });

    const loeschen = document.createElement("button");
    loeschen.textContent = "Löschen";
    loeschen.className = "knopf-klein";
    loeschen.addEventListener("click", function () {
      dienstLoeschen(d.id);
    });

    aktionen.appendChild(bearbeiten);
    aktionen.append(" ");
    aktionen.appendChild(loeschen);
    zeile.appendChild(aktionen);

    tbody.appendChild(zeile);
  });
}

// Füllt die Ausbilder-Auswahl mit den Ausbildern aus der Verwaltung.
// "gewaehlt" ist der Name, der ausgewählt sein soll.
function ausbilderAuswahlAufbauen(gewaehlt) {
  const auswahl = feld("dienst-ausbilder");
  auswahl.innerHTML = "";

  // Namen aller Ausbilder, z. B. ["Mavis Muster", "Tom Beispiel"]
  const namen = nachNameSortiert(datenLaden().ausbilder).map(function (a) {
    return a.vorname + " " + a.nachname;
  });

  // Ein alter Dienst kann einen Namen haben, den es in der Liste nicht mehr
  // gibt (Ausbilder gelöscht). Dann nehmen wir ihn trotzdem auf, damit er
  // beim Speichern nicht verloren geht.
  if (gewaehlt && !namen.includes(gewaehlt)) {
    namen.push(gewaehlt);
  }

  // Erste Möglichkeit: kein Ausbilder
  const leer = document.createElement("option");
  leer.value = "";
  leer.textContent = namen.length ? "– bitte wählen –" : "– erst in der Verwaltung anlegen –";
  auswahl.appendChild(leer);

  namen.forEach(function (name) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    auswahl.appendChild(option);
  });

  auswahl.value = gewaehlt || "";
}

// Formular leeren. Das Datum wird auf heute gesetzt, das spart Tipparbeit.
function dienstFormularZuruecksetzen() {
  feld("dienst-formular").reset();
  feld("dienst-id").value = "";
  feld("dienst-datum").value = heuteAlsText();
  feld("dienst-formular-titel").textContent = "Neuer Dienst";
  feld("dienst-abbrechen").hidden = true;
  ausbilderAuswahlAufbauen("");
  anwesenheitAufbauen([]);
}

// Einen Dienst ins Formular laden.
function dienstBearbeiten(id) {
  const d = datenLaden().dienste.find(function (x) { return x.id === id; });
  if (!d) return;

  feld("dienst-id").value = d.id;
  feld("dienst-datum").value = d.datum;
  feld("dienst-beginn").value = d.beginn;
  feld("dienst-ende").value = d.ende;
  feld("dienst-art").value = d.art;
  feld("dienst-thema").value = d.thema;
  feld("dienst-ort").value = d.ort;
  ausbilderAuswahlAufbauen(d.ausbilder);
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
    art: feld("dienst-art").value,
    thema: feld("dienst-thema").value.trim(),
    ort: feld("dienst-ort").value.trim(),
    ausbilder: feld("dienst-ausbilder").value,
    bemerkung: feld("dienst-bemerkung").value.trim(),
    anwesend: angehakteIds().concat(alteGeloeschte)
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
  ausbilderAuswahlAufbauen(feld("dienst-ausbilder").value);
  anwesenheitAufbauen(angehakteIds());
  diensteAnzeigen();
}

// Beim Start einmal alles anzeigen.
dienstFormularZuruecksetzen();
diensteAnzeigen();
