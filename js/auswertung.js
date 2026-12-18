/*
  auswertung.js – rechnet aus den Diensten Zahlen aus:
  - wie viele Dienste und Stunden es im Zeitraum gab
  - wie oft jedes Mitglied dabei war (in Prozent und Stunden)
  - wie sich die Dienste auf die Arten verteilen

  Hier wird nichts gespeichert, nur gezählt und angezeigt.
*/

// Füllt die Auswahl "Zeitraum" mit allen Jahren, in denen es Dienste gibt.
function jahreAuswahlAufbauen() {
  const auswahl = feld("auswertung-jahr");
  const vorher = auswahl.value; // gewähltes Jahr merken

  // Aus "2026-12-18" wird "2026". new Set(...) entfernt doppelte Jahre.
  const jahre = Array.from(new Set(
    datenLaden().dienste.map(function (d) { return d.datum.slice(0, 4); })
  )).sort().reverse(); // neuestes Jahr zuerst

  auswahl.innerHTML = "";
  jahre.forEach(function (jahr) {
    const option = document.createElement("option");
    option.value = jahr;
    option.textContent = jahr;
    auswahl.appendChild(option);
  });

  const alle = document.createElement("option");
  alle.value = "alle";
  alle.textContent = "Alle Jahre";
  auswahl.appendChild(alle);

  // Wieder das vorher gewählte Jahr nehmen, sonst das neueste.
  if (vorher && (vorher === "alle" || jahre.includes(vorher))) {
    auswahl.value = vorher;
  } else {
    auswahl.value = jahre[0] || "alle";
  }
}

// Macht aus Minuten Stunden mit einer Nachkommastelle, z. B. 90 -> "1,5".
function stundenText(minuten) {
  return (minuten / 60).toLocaleString("de-DE", { maximumFractionDigits: 1 });
}

// Rechnet alles aus und zeigt es an.
function auswertungAnzeigen() {
  jahreAuswahlAufbauen();
  const jahr = feld("auswertung-jahr").value;
  const daten = datenLaden();

  // Nur die Dienste im gewählten Jahr (oder alle).
  const dienste = daten.dienste.filter(function (d) {
    return jahr === "alle" || d.datum.startsWith(jahr);
  });

  // ---------- Kennzahlen ----------
  let minutenGesamt = 0;
  let anwesendeGesamt = 0;
  dienste.forEach(function (d) {
    minutenGesamt += dauerInMinuten(d.beginn, d.ende);
    anwesendeGesamt += d.anwesend.length;
  });

  feld("kennzahl-dienste").textContent = dienste.length;
  feld("kennzahl-stunden").textContent = stundenText(minutenGesamt);
  feld("kennzahl-schnitt").textContent = dienste.length
    ? (anwesendeGesamt / dienste.length).toLocaleString("de-DE", { maximumFractionDigits: 1 })
    : "0";

  feld("auswertung-leer").hidden = dienste.length > 0;
  feld("auswertung-tabelle").hidden = dienste.length === 0;
  feld("auswertung-arten-tabelle").hidden = dienste.length === 0;

  // ---------- Anwesenheit pro Mitglied ----------
  const ergebnisse = daten.mitglieder.map(function (m) {
    // Dienste, bei denen das Mitglied schon dabei sein konnte (ab Eintritt).
    const moeglich = dienste.filter(function (d) {
      return !m.eintritt || d.datum >= m.eintritt;
    });
    // Davon die, bei denen es angehakt wurde.
    const dabei = moeglich.filter(function (d) {
      return d.anwesend.includes(m.id);
    });

    let minuten = 0;
    dabei.forEach(function (d) { minuten += dauerInMinuten(d.beginn, d.ende); });

    return {
      name: m.nachname + ", " + m.vorname,
      dabei: dabei.length,
      moeglich: moeglich.length,
      prozent: moeglich.length ? Math.round(dabei.length / moeglich.length * 100) : 0,
      minuten: minuten
    };
  });

  // Die Fleißigsten zuerst, bei Gleichstand nach Name.
  ergebnisse.sort(function (a, b) {
    return b.prozent - a.prozent || b.dabei - a.dabei || a.name.localeCompare(b.name, "de");
  });

  const tbody = feld("auswertung-zeilen");
  tbody.innerHTML = "";
  ergebnisse.forEach(function (e) {
    const zeile = tabellenZeile([e.name, e.dabei + " von " + e.moeglich, "", stundenText(e.minuten) + " h"]);

    // Dritte Zelle: ein kleiner Balken plus Prozentzahl.
    const zelle = zeile.children[2];
    const balken = document.createElement("div");
    balken.className = "balken";
    const fuellung = document.createElement("div");
    fuellung.className = "balken-fuellung";
    fuellung.style.width = e.prozent + "%";
    balken.appendChild(fuellung);
    zelle.appendChild(balken);
    zelle.append(" " + e.prozent + " %");

    tbody.appendChild(zeile);
  });

  // ---------- Dienste nach Art ----------
  const arten = {}; // z. B. { "Übungsdienst": { anzahl: 3, minuten: 360 } }
  dienste.forEach(function (d) {
    if (!arten[d.art]) arten[d.art] = { anzahl: 0, minuten: 0 };
    arten[d.art].anzahl += 1;
    arten[d.art].minuten += dauerInMinuten(d.beginn, d.ende);
  });

  const artenZeilen = feld("auswertung-arten-zeilen");
  artenZeilen.innerHTML = "";
  Object.keys(arten)
    .sort(function (a, b) { return arten[b].anzahl - arten[a].anzahl; })
    .forEach(function (art) {
      artenZeilen.appendChild(tabellenZeile([art, arten[art].anzahl, stundenText(arten[art].minuten) + " h"]));
    });
}

// Wechselt man das Jahr, wird neu gerechnet.
feld("auswertung-jahr").addEventListener("change", auswertungAnzeigen);
