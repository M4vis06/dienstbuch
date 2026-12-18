/*
  kleiderkammer.js – benötigte Kleidung anfordern und als ausgegeben abhaken.

  So funktioniert es:
  - Im Mitgliederprofil (auf den Namen klicken) gibt es den Knopf
    "Kleidung anfordern". Dort trägt man ein, was in welcher Größe gebraucht wird.
  - Ist das Teil herausgegeben, hakt man es ab. Bei Hose, Jacke und
    Handschuhen wird dabei auch die Größe im Profil auf die neue Größe gesetzt.
  - Der Bereich "Kleiderkammer" zeigt alles Offene auf einen Blick, mit einer
    Bestellliste (was in welcher Größe wie oft gebraucht wird).

  Eine Anfrage ist ein Objekt wie dieses:
  {
    id: "k-1734550000000",
    mitgliedId: "m-1734550000000",
    artikel: "Jacke",
    groesse: "158",
    bemerkung: "Reißverschluss kaputt",
    angefordertAm: "2026-12-18",
    erledigt: false,          // true = herausgegeben
    ausgegebenAm: ""          // Datum der Ausgabe
  }
*/

const ARTIKEL = ["Hose", "Jacke", "Handschuhe", "Helm", "Stiefel", "T-Shirt", "Pullover", "Sonstiges"];

// Diese Artikel haben ein eigenes Größenfeld im Profil.
const GROESSEN_FELD = { "Hose": "hose", "Jacke": "jacke", "Handschuhe": "handschuhe" };

// Neue Anfrage speichern.
function kleidungAnfordern(mitgliedId, artikel, groesse, bemerkung) {
  const daten = datenLaden();
  daten.kleidung.push({
    id: neueId("k"),
    mitgliedId: mitgliedId,
    artikel: artikel,
    groesse: groesse.trim(),
    bemerkung: bemerkung.trim(),
    angefordertAm: heuteAlsText(),
    erledigt: false,
    ausgegebenAm: ""
  });
  datenSpeichern(daten);
}

// Abhaken (ausgegeben) oder Haken wieder entfernen.
function kleidungAbhaken(id, ausgegeben) {
  const daten = datenLaden();
  const k = daten.kleidung.find(function (x) { return x.id === id; });
  if (!k) return;
  k.erledigt = ausgegeben;
  k.ausgegebenAm = ausgegeben ? heuteAlsText() : "";

  // Herausgegeben: neue Größe gleich ins Profil übernehmen.
  const feldName = GROESSEN_FELD[k.artikel];
  const m = daten.mitglieder.find(function (x) { return x.id === k.mitgliedId; });
  if (ausgegeben && feldName && m && k.groesse) {
    m[feldName] = k.groesse;
  }
  datenSpeichern(daten);
}

// Löschen (nur in der Verwaltung).
function kleidungLoeschen(id) {
  if (!confirm("Diese Anfrage wirklich löschen?")) return;
  const daten = datenLaden();
  daten.kleidung = daten.kleidung.filter(function (x) { return x.id !== id; });
  datenSpeichern(daten);
  kleiderkammerAnzeigen();
}

// Kurzer Text für eine Anfrage, z. B. "Jacke · Gr. 158 · angefordert 18.12.2026"
function kleidungText(k) {
  let text = k.artikel + (k.groesse ? " · Gr. " + k.groesse : "");
  text += k.erledigt ? " · ausgegeben " + datumDeutsch(k.ausgegebenAm)
                     : " · angefordert " + datumDeutsch(k.angefordertAm);
  if (k.bemerkung) text += " · " + k.bemerkung;
  return text;
}

// Ein Kästchen zum Abhaken mit Text daneben.
function kleidungHaken(k, nachher) {
  const label = document.createElement("label");
  label.className = "haken kleidung-eintrag" + (k.erledigt ? " erledigt" : "");
  const kaestchen = document.createElement("input");
  kaestchen.type = "checkbox";
  kaestchen.checked = !!k.erledigt;
  kaestchen.addEventListener("change", function () {
    kleidungAbhaken(k.id, kaestchen.checked);
    nachher();
  });
  label.appendChild(kaestchen);
  label.appendChild(document.createTextNode(" " + kleidungText(k)));
  return label;
}


// ---------- Im Mitgliederprofil -----------------------------------------

// Baut den Kleiderkammer-Teil im Profil eines Mitglieds.
// "groessenEingaben" sind die Größenfelder des Profils, damit sie nach dem
// Abhaken gleich die neue Größe zeigen.
function kleidungImProfil(m, groessenEingaben) {
  const bereich = document.createElement("div");
  bereich.className = "profil-kleidung";

  function zeichnen() {
    bereich.innerHTML = "";

    const titel = document.createElement("div");
    titel.className = "profil-titel";
    titel.textContent = "Kleiderkammer";
    bereich.appendChild(titel);

    const anfragen = datenLaden().kleidung.filter(function (k) { return k.mitgliedId === m.id; });
    const offen = anfragen.filter(function (k) { return !k.erledigt; });
    const fertig = anfragen.filter(function (k) { return k.erledigt; })
      .sort(function (a, b) { return b.ausgegebenAm.localeCompare(a.ausgegebenAm); });

    if (anfragen.length === 0) {
      const leer = document.createElement("p");
      leer.className = "leise";
      leer.textContent = "Nichts angefordert.";
      bereich.appendChild(leer);
    }
    offen.forEach(function (k) { bereich.appendChild(kleidungHaken(k, nachAbhaken)); });
    // Die letzten drei ausgegebenen Teile, damit man einen Haken zurücknehmen kann.
    fertig.slice(0, 3).forEach(function (k) { bereich.appendChild(kleidungHaken(k, nachAbhaken)); });

    // Knopf öffnet das kleine Formular.
    const knopf = document.createElement("button");
    knopf.className = "knopf-klein";
    knopf.textContent = "Kleidung anfordern";
    knopf.addEventListener("click", function () {
      knopf.hidden = true;
      bereich.appendChild(anforderungsFormular(m, zeichnen));
    });
    bereich.appendChild(knopf);
  }

  function nachAbhaken() {
    // Größenfelder im Profil auf den neuen Stand bringen.
    const aktuell = datenLaden().mitglieder.find(function (x) { return x.id === m.id; }) || m;
    Object.keys(groessenEingaben).forEach(function (feldName) {
      groessenEingaben[feldName].value = aktuell[feldName] || "";
    });
    zeichnen();
  }

  zeichnen();
  return bereich;
}

// Das kleine Formular: Artikel, Größe, Bemerkung.
function anforderungsFormular(m, fertig) {
  const form = document.createElement("form");
  form.className = "kleidung-formular";

  const artikelLabel = document.createElement("label");
  artikelLabel.textContent = "Was?";
  const artikel = document.createElement("select");
  ARTIKEL.forEach(function (name) {
    const option = document.createElement("option");
    option.textContent = name;
    artikel.appendChild(option);
  });
  artikelLabel.appendChild(artikel);

  const sonstigesLabel = document.createElement("label");
  sonstigesLabel.textContent = "Welches Teil?";
  sonstigesLabel.hidden = true;
  const sonstiges = document.createElement("input");
  sonstiges.type = "text";
  sonstigesLabel.appendChild(sonstiges);

  const groesseLabel = document.createElement("label");
  groesseLabel.textContent = "Größe";
  const groesse = document.createElement("input");
  groesse.type = "text";
  groesse.value = m.hose || ""; // "Hose" ist vorausgewählt
  groesseLabel.appendChild(groesse);

  const bemerkungLabel = document.createElement("label");
  bemerkungLabel.textContent = "Bemerkung";
  const bemerkung = document.createElement("input");
  bemerkung.type = "text";
  bemerkung.placeholder = "z. B. zu klein geworden";
  bemerkungLabel.appendChild(bemerkung);

  // Beim Wechsel des Artikels: bekannte Größe vorschlagen, bei "Sonstiges" Textfeld zeigen.
  artikel.addEventListener("change", function () {
    const feldName = GROESSEN_FELD[artikel.value];
    groesse.value = feldName ? (m[feldName] || "") : "";
    sonstigesLabel.hidden = artikel.value !== "Sonstiges";
    sonstiges.required = artikel.value === "Sonstiges";
  });

  const speichern = document.createElement("button");
  speichern.type = "submit";
  speichern.className = "knopf-haupt knopf-klein";
  speichern.textContent = "Anfordern";

  const abbrechen = document.createElement("button");
  abbrechen.type = "button";
  abbrechen.className = "knopf-klein";
  abbrechen.textContent = "Abbrechen";
  abbrechen.addEventListener("click", fertig);

  form.addEventListener("submit", function (ereignis) {
    ereignis.preventDefault();
    const name = artikel.value === "Sonstiges" ? sonstiges.value.trim() : artikel.value;
    kleidungAnfordern(m.id, name, groesse.value, bemerkung.value);
    fertig();
  });

  [artikelLabel, sonstigesLabel, groesseLabel, bemerkungLabel].forEach(function (l) {
    form.appendChild(l);
  });
  const knoepfe = document.createElement("div");
  knoepfe.className = "knopf-reihe";
  knoepfe.appendChild(speichern);
  knoepfe.appendChild(abbrechen);
  form.appendChild(knoepfe);
  return form;
}


// ---------- Bereich "Kleiderkammer" -------------------------------------

function kleiderkammerAnzeigen() {
  const daten = datenLaden();
  const mitglied = {};
  daten.mitglieder.forEach(function (m) { mitglied[m.id] = m; });
  const name = function (k) {
    const m = mitglied[k.mitgliedId];
    return m ? m.nachname + ", " + m.vorname : "(gelöschtes Mitglied)";
  };

  const alleZeigen = feld("kleidung-alle").checked;
  const offen = daten.kleidung.filter(function (k) { return !k.erledigt; });

  // 1. Bestellliste: gleiche Teile in gleicher Größe zusammenzählen.
  const zaehler = {};
  offen.forEach(function (k) {
    const schluessel = k.artikel + " · Gr. " + (k.groesse || "?");
    zaehler[schluessel] = (zaehler[schluessel] || 0) + 1;
  });
  const bestellung = feld("kleidung-bestellung");
  bestellung.innerHTML = "";
  Object.keys(zaehler).sort().forEach(function (schluessel) {
    const punkt = document.createElement("li");
    punkt.textContent = zaehler[schluessel] + " × " + schluessel;
    bestellung.appendChild(punkt);
  });
  feld("kleidung-leer").hidden = offen.length > 0;

  // 2. Liste aller Anfragen (offene zuerst, dann nach Name).
  const liste = (alleZeigen ? daten.kleidung : offen).slice().sort(function (a, b) {
    if (a.erledigt !== b.erledigt) return a.erledigt ? 1 : -1;
    return name(a).localeCompare(name(b));
  });

  const tbody = feld("kleidung-zeilen");
  tbody.innerHTML = "";
  liste.forEach(function (k) {
    const zeile = document.createElement("tr");
    if (k.erledigt) zeile.className = "erledigt";

    const haken = document.createElement("input");
    haken.type = "checkbox";
    haken.checked = !!k.erledigt;
    haken.title = "Ausgegeben";
    haken.addEventListener("change", function () {
      kleidungAbhaken(k.id, haken.checked);
      kleiderkammerAnzeigen();
    });

    const zellen = [
      name(k),
      k.artikel,
      k.groesse || "–",
      datumDeutsch(k.angefordertAm),
      k.erledigt ? datumDeutsch(k.ausgegebenAm) : "",
      k.bemerkung || ""
    ];
    const ersteZelle = document.createElement("td");
    ersteZelle.appendChild(haken);
    zeile.appendChild(ersteZelle);
    zellen.forEach(function (text) {
      const zelle = document.createElement("td");
      zelle.textContent = text;
      zeile.appendChild(zelle);
    });

    // Löschen nur in der geöffneten Verwaltung.
    const letzte = document.createElement("td");
    if (verwaltungEntsperrt()) {
      const loeschen = document.createElement("button");
      loeschen.className = "knopf-klein";
      loeschen.textContent = "Löschen";
      loeschen.addEventListener("click", function () { kleidungLoeschen(k.id); });
      letzte.appendChild(loeschen);
    }
    zeile.appendChild(letzte);
    tbody.appendChild(zeile);
  });
  feld("kleidung-tabelle").hidden = liste.length === 0;
}

feld("kleidung-alle").addEventListener("change", kleiderkammerAnzeigen);
