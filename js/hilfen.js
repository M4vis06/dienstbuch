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
