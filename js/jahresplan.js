/*
  jahresplan.js – der Jahresplan: geplante Termine, nach Monaten sortiert,
  und zu jedem Termin ein Notizfeld.

  Ein Termin ist ein Objekt wie dieses:
  {
    id: "t-1734550000000",
    datum: "2027-07-07",
    bis: "2027-07-11",        // nur bei mehrtägigen Terminen, sonst ""
    beginn: "17:00",          // Uhrzeit, freiwillig (sonst "")
    ende: "19:00",            // Uhrzeit, freiwillig (sonst "")
    titel: "Zeltlager",
    faelltAus: false,         // true = Termin fällt aus
    notiz: "Zelte prüfen!"
  }

  Notizen kann jeder ohne PIN schreiben. Sie werden beim Tippen sofort
  gespeichert. Termine löschen geht nur bei entsperrter Verwaltung.
*/

const MONATSNAMEN = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember"
];

// Macht aus "2027-01-15" den Text "Fr 15.01." (Wochentag und Datum).
function terminTag(datum) {
  // "T00:00" sorgt dafür, dass der Tag nach deutscher Zeit gerechnet wird.
  const tag = new Date(datum + "T00:00");
  const wochentag = tag.toLocaleDateString("de-DE", { weekday: "short" });
  return wochentag + " " + datum.slice(8, 10) + "." + datum.slice(5, 7) + ".";
}

// Macht aus Beginn und Ende den Text "17:00–19:00 Uhr" (oder "ab 17:00 Uhr").
function terminUhrzeit(t) {
  if (t.beginn && t.ende) return t.beginn + "–" + t.ende + " Uhr";
  if (t.beginn) return "ab " + t.beginn + " Uhr";
  if (t.ende) return "bis " + t.ende + " Uhr";
  return "";
}

// Füllt die Jahresauswahl. Ohne frühere Wahl wird das aktuelle Jahr
// genommen, oder das nächste Jahr, für das es Termine gibt.
function planJahreAufbauen() {
  const auswahl = feld("jahresplan-jahr");
  const vorher = auswahl.value;
  const diesesJahr = heuteAlsText().slice(0, 4);

  const jahre = Array.from(new Set(
    datenLaden().termine.map(function (t) { return t.datum.slice(0, 4); })
  ));
  if (!jahre.includes(diesesJahr)) jahre.push(diesesJahr);
  jahre.sort();

  auswahl.innerHTML = "";
  jahre.forEach(function (jahr) {
    const option = document.createElement("option");
    option.value = jahr;
    option.textContent = jahr;
    auswahl.appendChild(option);
  });

  if (vorher && jahre.includes(vorher)) {
    auswahl.value = vorher;
  } else {
    // Das erste Jahr ab heute, in dem Termine stehen (sonst dieses Jahr).
    const termine = datenLaden().termine;
    const mitTerminen = jahre.find(function (jahr) {
      return jahr >= diesesJahr && termine.some(function (t) { return t.datum.startsWith(jahr); });
    });
    auswahl.value = mitTerminen || diesesJahr;
  }
}

// Speichert die Notiz eines Termins (wird beim Tippen aufgerufen).
function notizSpeichern(id, text) {
  const daten = datenLaden();
  const t = daten.termine.find(function (x) { return x.id === id; });
  if (!t) return;
  t.notiz = text;
  datenSpeichern(daten);
}

// Baut die Anzeige für einen einzelnen Termin.
// "dienst" ist der Dienst im Dienstbuch, der aus diesem Termin entstanden ist (oder undefined).
function terminKarte(t, istNaechster, dienst) {
  const heute = heuteAlsText();
  const karte = document.createElement("div");
  karte.className = "termin";
  if ((t.bis || t.datum) < heute) karte.classList.add("vergangen");
  if (istNaechster) karte.classList.add("naechster");
  if (t.faelltAus) karte.classList.add("faellt-aus");

  // Links: Datum (bei mehreren Tagen "Mi 07.07. – So 11.07.")
  const datum = document.createElement("div");
  datum.className = "termin-datum";
  datum.textContent = terminTag(t.datum) + (t.bis ? " – " + terminTag(t.bis) : "");
  // Uhrzeit (falls eingetragen) klein unter dem Datum
  if (terminUhrzeit(t)) {
    const uhrzeit = document.createElement("div");
    uhrzeit.className = "termin-uhrzeit";
    uhrzeit.textContent = terminUhrzeit(t);
    datum.appendChild(uhrzeit);
  }
  karte.appendChild(datum);

  // Mitte: Titel, Hinweise und Notizfeld
  const inhalt = document.createElement("div");
  inhalt.className = "termin-inhalt";

  const titel = document.createElement("div");
  titel.className = "termin-titel";
  titel.textContent = t.titel;
  if (t.faelltAus) {
    const marke = document.createElement("span");
    marke.className = "marke";
    marke.textContent = "fällt aus";
    titel.append(" ");
    titel.appendChild(marke);
  }
  if (istNaechster) {
    const marke = document.createElement("span");
    marke.className = "marke marke-hell";
    marke.textContent = "nächster Termin";
    titel.append(" ");
    titel.appendChild(marke);
  }
  inhalt.appendChild(titel);

  const notiz = document.createElement("textarea");
  notiz.className = "termin-notiz";
  notiz.rows = 1;
  notiz.placeholder = "Notiz …";
  notiz.value = t.notiz || "";
  // Bei jedem Tastendruck speichern, so geht nichts verloren.
  notiz.addEventListener("input", function () {
    notizSpeichern(t.id, notiz.value);
  });
  inhalt.appendChild(notiz);
  karte.appendChild(inhalt);

  // Rechts: Knöpfe
  const knoepfe = document.createElement("div");
  knoepfe.className = "termin-knoepfe";

  // Ab dem Tag des Termins: Knopf, um ihn ins Dienstbuch einzutragen.
  // Ist er schon eingetragen, öffnet der Knopf den Dienst zum Bearbeiten.
  if (dienst) {
    const eingetragen = document.createElement("button");
    eingetragen.className = "knopf-klein knopf-erledigt";
    eingetragen.textContent = "✓ Im Dienstbuch";
    eingetragen.addEventListener("click", function () {
      bereichZeigen("dienste");
      dienstBearbeiten(dienst.id);
    });
    knoepfe.appendChild(eingetragen);
  } else if (t.datum <= heute && !t.faelltAus) {
    const eintragen = document.createElement("button");
    eintragen.className = "knopf-klein knopf-haupt";
    eintragen.textContent = "Ins Dienstbuch";
    eintragen.addEventListener("click", function () { dienstAusTermin(t.id); });
    knoepfe.appendChild(eintragen);
  }

  const bearbeiten = document.createElement("button");
  bearbeiten.className = "knopf-klein";
  bearbeiten.textContent = "Bearbeiten";
  bearbeiten.addEventListener("click", function () { terminBearbeiten(t.id); });
  knoepfe.appendChild(bearbeiten);

  // Löschen nur, wenn die Verwaltung mit der PIN entsperrt ist.
  if (verwaltungEntsperrt()) {
    const loeschen = document.createElement("button");
    loeschen.className = "knopf-klein";
    loeschen.textContent = "Löschen";
    loeschen.addEventListener("click", function () { terminLoeschen(t.id); });
    knoepfe.appendChild(loeschen);
  }
  karte.appendChild(knoepfe);

  return karte;
}

// Zeichnet den ganzen Jahresplan neu.
function jahresplanAnzeigen() {
  planJahreAufbauen();
  const jahr = feld("jahresplan-jahr").value;
  const heute = heuteAlsText();

  const dienste = datenLaden().dienste;
  const termine = datenLaden().termine
    .filter(function (t) { return t.datum.startsWith(jahr); })
    .sort(function (a, b) { return a.datum.localeCompare(b.datum); });

  // Der nächste Termin ab heute, der nicht ausfällt.
  const naechster = termine.find(function (t) {
    return (t.bis || t.datum) >= heute && !t.faelltAus;
  });

  feld("jahresplan-leer").hidden = termine.length > 0;
  const liste = feld("jahresplan-liste");
  liste.innerHTML = "";

  // Für jeden Monat eine Überschrift und darunter seine Termine.
  MONATSNAMEN.forEach(function (name, index) {
    const monat = String(index + 1).padStart(2, "0"); // 0 -> "01"
    const imMonat = termine.filter(function (t) { return t.datum.slice(5, 7) === monat; });
    if (imMonat.length === 0) return;

    const ueberschrift = document.createElement("h3");
    ueberschrift.className = "monat";
    ueberschrift.textContent = name;
    liste.appendChild(ueberschrift);

    imMonat.forEach(function (t) {
      // Gibt es schon einen Dienst zu diesem Termin?
      const dienst = dienste.find(function (d) { return d.terminId === t.id; });
      liste.appendChild(terminKarte(t, naechster && t.id === naechster.id, dienst));
    });
  });
}

// ---------- Termin anlegen und bearbeiten ----------

function terminFormularZuruecksetzen() {
  feld("termin-formular").reset();
  feld("termin-id").value = "";
  feld("termin-formular-titel").textContent = "Termin hinzufügen";
  feld("termin-bereich").open = false;
}

function terminBearbeiten(id) {
  const t = datenLaden().termine.find(function (x) { return x.id === id; });
  if (!t) return;

  feld("termin-id").value = t.id;
  feld("termin-datum").value = t.datum;
  feld("termin-bis").value = t.bis || "";
  feld("termin-beginn").value = t.beginn || "";
  feld("termin-ende").value = t.ende || "";
  feld("termin-titel").value = t.titel;
  feld("termin-faellt-aus").checked = !!t.faelltAus;
  feld("termin-notiz").value = t.notiz || "";

  feld("termin-formular-titel").textContent = "Termin bearbeiten";
  feld("termin-bereich").open = true;
  feld("termin-bereich").scrollIntoView({ behavior: "smooth" });
}

function terminLoeschen(id) {
  const daten = datenLaden();
  const t = daten.termine.find(function (x) { return x.id === id; });
  if (!t) return;
  if (!confirm("Termin „" + t.titel + "“ am " + datumDeutsch(t.datum) + " wirklich löschen?")) return;

  daten.termine = daten.termine.filter(function (x) { return x.id !== id; });
  datenSpeichern(daten);
  if (feld("termin-id").value === id) terminFormularZuruecksetzen();
  jahresplanAnzeigen();
}

feld("termin-formular").addEventListener("submit", function (ereignis) {
  ereignis.preventDefault();
  const daten = datenLaden();
  const id = feld("termin-id").value;

  const termin = {
    id: id || neueId("t"),
    datum: feld("termin-datum").value,
    bis: feld("termin-bis").value,
    beginn: feld("termin-beginn").value,
    ende: feld("termin-ende").value,
    titel: feld("termin-titel").value.trim(),
    faelltAus: feld("termin-faellt-aus").checked,
    notiz: feld("termin-notiz").value.trim()
  };

  if (termin.bis && termin.bis < termin.datum) {
    alert("„Bis“ muss nach dem Datum liegen.");
    return;
  }
  if (termin.bis === termin.datum) termin.bis = "";

  if (id) {
    daten.termine = daten.termine.map(function (x) { return x.id === id ? termin : x; });
  } else {
    daten.termine.push(termin);
  }
  datenSpeichern(daten);

  // Zum Jahr des Termins springen, damit man ihn gleich sieht.
  terminFormularZuruecksetzen();
  planJahreAufbauen();
  feld("jahresplan-jahr").value = termin.datum.slice(0, 4);
  jahresplanAnzeigen();
});

feld("termin-abbrechen").addEventListener("click", terminFormularZuruecksetzen);
feld("jahresplan-jahr").addEventListener("change", jahresplanAnzeigen);

// ---------- Termine aus einer Datei übernehmen ----------
// Die Datei enthält { "termine": [ ... ] }. Vorhandene Termine bleiben,
// doppelte (gleiches Datum und gleicher Titel) werden übersprungen.
feld("termine-datei").addEventListener("change", function (ereignis) {
  const datei = ereignis.target.files[0];
  ereignis.target.value = "";
  if (!datei) return;

  const leser = new FileReader();
  leser.onload = function () {
    try {
      const inhalt = JSON.parse(leser.result);
      if (!Array.isArray(inhalt.termine)) {
        alert("In dieser Datei sind keine Termine.");
        return;
      }

      const daten = datenLaden();
      let neu = 0;
      inhalt.termine.forEach(function (t, nummer) {
        const schonDa = daten.termine.some(function (x) {
          return x.datum === t.datum && x.titel === t.titel;
        });
        if (schonDa || !t.datum || !t.titel) return;
        daten.termine.push({
          id: neueId("t") + "-" + nummer, // Nummer anhängen, damit jede id anders ist
          datum: t.datum,
          bis: t.bis || "",
          beginn: t.beginn || "",
          ende: t.ende || "",
          titel: t.titel,
          faelltAus: !!t.faelltAus,
          notiz: t.notiz || ""
        });
        neu += 1;
      });

      datenSpeichern(daten);
      alert(neu + " Termine übernommen.");

      // Gleich das Jahr der geladenen Termine zeigen.
      planJahreAufbauen();
      if (inhalt.termine.length && inhalt.termine[0].datum) {
        feld("jahresplan-jahr").value = inhalt.termine[0].datum.slice(0, 4);
      }
      jahresplanAnzeigen();
    } catch (fehler) {
      alert("Die Datei konnte nicht gelesen werden.");
    }
  };
  leser.readAsText(datei);
});
