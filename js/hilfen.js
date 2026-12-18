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

/*
  "Auswahl mit Sonstiges": eine Auswahlliste (<select>), bei der die
  Möglichkeit "Sonstiges" ein zusätzliches Textfeld öffnet.
  name ist der Anfang der ids, z. B. "dienst-ort". Dazu gehören:
    dienst-ort                  die Auswahlliste
    dienst-ort-sonstiges        das Textfeld
    dienst-ort-sonstiges-feld   die Beschriftung um das Textfeld (zum Ein-/Ausblenden)
*/

// Blendet das Textfeld ein, wenn "Sonstiges" gewählt ist, sonst aus.
function sonstigesUmschalten(name) {
  const istSonstiges = feld(name).value === "Sonstiges";
  feld(name + "-sonstiges-feld").hidden = !istSonstiges;
}

// Liest den Wert: bei "Sonstiges" den eingetippten Text (falls vorhanden).
function auswahlWert(name) {
  const text = feld(name + "-sonstiges").value.trim();
  if (feld(name).value === "Sonstiges" && text) {
    return text;
  }
  return feld(name).value;
}

// Setzt einen gespeicherten Wert zurück ins Formular.
// Steht er nicht in der Liste (z. B. "Freibad"), wird "Sonstiges" gewählt
// und der Text ins Textfeld geschrieben.
function auswahlSetzen(name, wert) {
  const auswahl = feld(name);
  const moeglich = Array.from(auswahl.options).map(function (o) { return o.value; });

  if (!wert) {
    auswahl.selectedIndex = 0;            // nichts gespeichert: erste Möglichkeit
    feld(name + "-sonstiges").value = "";
  } else if (moeglich.includes(wert)) {
    auswahl.value = wert;
    feld(name + "-sonstiges").value = "";
  } else {
    auswahl.value = "Sonstiges";
    feld(name + "-sonstiges").value = wert;
  }
  sonstigesUmschalten(name);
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
