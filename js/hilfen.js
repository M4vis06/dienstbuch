/*
  hilfen.js – kleine Hilfsfunktionen, die mehrere Dateien brauchen.
  Damit wir sie nicht doppelt schreiben müssen, stehen sie hier an einer Stelle.
*/

// Kurzform, um ein Element auf der Seite über seine id zu finden.
function feld(id) {
  return document.getElementById(id);
}

// Macht aus "2022-09-01" das deutsche Format "01.09.2022".
function datumDeutsch(datum) {
  if (!datum) return "";
  const teile = datum.split("-"); // ["2022", "09", "01"]
  return teile[2] + "." + teile[1] + "." + teile[0];
}

// Baut eine Tabellenzeile <tr>.
//   zellen:  Liste der Texte, z. B. ["Muster, Lena", 12, "0170 ..."]
//   knoepfe: (optional) Liste von Knöpfen, z. B. [{ text: "Löschen", beiKlick: funktion }]
// Jede Zelle wird mit textContent gefüllt. Das ist sicher, auch wenn
// jemand seltsame Zeichen wie < oder > in einen Namen schreibt.
function tabellenZeile(zellen, knoepfe) {
  const zeile = document.createElement("tr");

  zellen.forEach(function (inhalt) {
    const zelle = document.createElement("td");
    zelle.textContent = inhalt;
    zeile.appendChild(zelle);
  });

  if (knoepfe) {
    const aktionen = document.createElement("td");
    aktionen.className = "aktionen";
    knoepfe.forEach(function (k) {
      const knopf = document.createElement("button");
      knopf.textContent = k.text;
      knopf.className = "knopf-klein";
      knopf.addEventListener("click", k.beiKlick);
      aktionen.appendChild(knopf);
      aktionen.append(" ");
    });
    zeile.appendChild(aktionen);
  }

  return zeile;
}

// Sortiert Personen (Mitglieder oder Ausbilder) nach Nachname, dann Vorname.
function nachNameSortiert(personen) {
  return personen.slice().sort(function (a, b) {
    return (a.nachname + a.vorname).localeCompare(b.nachname + b.vorname, "de");
  });
}

// Das heutige Datum als Text "2026-12-18", nach deutscher Uhrzeit.
// (toISOString() würde die Weltzeit nehmen und kurz nach Mitternacht
//  noch das Datum von gestern liefern.)
function heuteAlsText() {
  const jetzt = new Date();
  const monat = String(jetzt.getMonth() + 1).padStart(2, "0");
  const tag = String(jetzt.getDate()).padStart(2, "0");
  return jetzt.getFullYear() + "-" + monat + "-" + tag;
}

// Erzeugt eine neue, eindeutige id, z. B. "d-1734550000000".
// Date.now() ist die Zahl der Millisekunden seit 1970, also jedes Mal anders.
function neueId(vorsilbe) {
  return vorsilbe + "-" + Date.now();
}
