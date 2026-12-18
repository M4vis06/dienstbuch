/*
  datumsfeld.js – schnellere Datumseingabe am Computer.

  Am Computer tippst du nur die Ziffern, z. B. 15122026, und das Feld macht
  daraus "15.12.2026": Nach dem Tag und dem Monat kommt der Punkt von selbst.

  Am iPhone bleibt das gewohnte Datums-Rad, das ist dort bequemer.

  Der Trick: Die Datumsfelder werden am Computer zu normalen Textfeldern.
  Für den Rest der App sehen sie aber weiter aus wie vorher: Liest man
  ".value", kommt "2026-12-15" heraus, so wie bei einem echten Datumsfeld.
  Deshalb musste sonst kein Code geändert werden.
*/

// Die eingebaute ".value"-Eigenschaft von Eingabefeldern, für den Zugriff auf den Text.
const EINGEBAUTER_WERT = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");

// "15.12.2026" -> "2026-12-15" (oder "", wenn es kein gültiges Datum ist)
function datumAusText(text) {
  const teile = text.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!teile) return "";
  const iso = teile[3] + "-" + teile[2] + "-" + teile[1];
  // Gibt es den Tag wirklich? (z. B. kein 31.02.)
  const tag = new Date(iso + "T00:00");
  if (isNaN(tag) || tag.getDate() !== Number(teile[1])) return "";
  return iso;
}

// "2026-12-15" -> "15.12.2026"
function textAusDatum(iso) {
  const teile = (iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return teile ? teile[3] + "." + teile[2] + "." + teile[1] : "";
}

function datumsfeldEinrichten(eingabe) {
  eingabe.type = "text";
  eingabe.inputMode = "numeric";
  eingabe.placeholder = "TT.MM.JJJJ";
  eingabe.maxLength = 10;
  eingabe.autocomplete = "off";

  // .value liefert und nimmt weiter "JJJJ-MM-TT", angezeigt wird "TT.MM.JJJJ".
  Object.defineProperty(eingabe, "value", {
    get: function () { return datumAusText(EINGEBAUTER_WERT.get.call(eingabe)); },
    set: function (iso) {
      EINGEBAUTER_WERT.set.call(eingabe, textAusDatum(iso));
      eingabe.setCustomValidity("");
    }
  });

  // Beim Tippen: nur Ziffern behalten und die Punkte selbst setzen.
  eingabe.addEventListener("input", function (ereignis) {
    const ziffern = EINGEBAUTER_WERT.get.call(eingabe).replace(/\D/g, "").slice(0, 8);
    let text = ziffern.slice(0, 2);
    if (ziffern.length > 2) text += "." + ziffern.slice(2, 4);
    if (ziffern.length > 4) text += "." + ziffern.slice(4);

    // Punkt gleich anhängen, sobald Tag bzw. Monat vollständig ist –
    // aber nicht beim Löschen, sonst käme man nicht mehr zurück.
    const loescht = ereignis.inputType && ereignis.inputType.startsWith("delete");
    if (!loescht && (ziffern.length === 2 || ziffern.length === 4)) text += ".";

    EINGEBAUTER_WERT.set.call(eingabe, text);

    // Halb fertiges oder unmögliches Datum: Speichern verhindern.
    const fertig = text === "" || datumAusText(text) !== "";
    eingabe.setCustomValidity(fertig ? "" : "Bitte ein gültiges Datum eingeben, z. B. 15.12.2026");
  });
}

// Nur an Geräten mit Maus (Computer). Am Handy bleibt das Datums-Rad.
if (window.matchMedia("(pointer: fine)").matches) {
  document.querySelectorAll('input[type="date"]').forEach(datumsfeldEinrichten);
}


// ---------- Uhrzeit: genauso, aus 1700 wird 17:00 ----------------------

// "17:00" -> "17:00" (oder "", wenn es keine gültige Uhrzeit ist)
function zeitPruefen(text) {
  const teile = text.match(/^(\d{2}):(\d{2})$/);
  if (!teile || Number(teile[1]) > 23 || Number(teile[2]) > 59) return "";
  return text;
}

function zeitfeldEinrichten(eingabe) {
  eingabe.type = "text";
  eingabe.inputMode = "numeric";
  eingabe.placeholder = "HH:MM";
  eingabe.maxLength = 5;
  eingabe.autocomplete = "off";

  // Eine Uhrzeit wird angezeigt wie gespeichert ("17:00"), .value liefert
  // aber nur eine fertige, gültige Uhrzeit (sonst "").
  Object.defineProperty(eingabe, "value", {
    get: function () { return zeitPruefen(EINGEBAUTER_WERT.get.call(eingabe)); },
    set: function (zeit) {
      EINGEBAUTER_WERT.set.call(eingabe, zeit || "");
      eingabe.setCustomValidity("");
    }
  });

  eingabe.addEventListener("input", function (ereignis) {
    const ziffern = EINGEBAUTER_WERT.get.call(eingabe).replace(/\D/g, "").slice(0, 4);
    let text = ziffern.slice(0, 2);
    if (ziffern.length > 2) text += ":" + ziffern.slice(2);

    // Doppelpunkt gleich anhängen, sobald die Stunde fertig ist (nicht beim Löschen).
    const loescht = ereignis.inputType && ereignis.inputType.startsWith("delete");
    if (!loescht && ziffern.length === 2) text += ":";

    EINGEBAUTER_WERT.set.call(eingabe, text);

    const fertig = text === "" || zeitPruefen(text) !== "";
    eingabe.setCustomValidity(fertig ? "" : "Bitte eine gültige Uhrzeit eingeben, z. B. 17:00");
  });
}

if (window.matchMedia("(pointer: fine)").matches) {
  document.querySelectorAll('input[type="time"]').forEach(zeitfeldEinrichten);
}
