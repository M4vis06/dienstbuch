/*
  cloud.js – die Verbindung zur Online-Datenbank (Supabase).

  Die Idee in einfachen Worten:
  - Die App arbeitet weiter mit ihrer Kopie im localStorage. Dadurch bleibt
    sie schnell und funktioniert auch ohne Internet.
  - Nach jedem Speichern vergleicht cloud.js die Kopie mit dem letzten
    bekannten Stand der Cloud und schickt nur das, was sich geändert hat:
    neue Einträge, geänderte Einträge und gelöschte Einträge.
  - Beim Start (und wenn man die App wieder nach vorne holt) werden die
    aktuellen Daten aus der Cloud geholt. So sieht man, was andere Betreuer
    eingetragen haben.
  - Ohne Internet merkt sich die App, dass noch etwas zu senden ist, und
    holt das nach, sobald wieder Netz da ist.

  Wer was darf (Admin/Betreuer), prüft die Datenbank selbst. Lehnt sie eine
  Änderung ab, holt die App den richtigen Stand aus der Cloud zurück.

  Die Adresse und der "Publishable key" sind öffentlich und dürfen hier
  stehen. Ohne Anmeldung kommt man damit an keine Daten.
*/

const CLOUD_URL = "https://cpfslyckrrjyievcuicj.supabase.co";
const CLOUD_SCHLUESSEL = "sb_publishable_eo_Fy0MB-LRA0UU4oOOwHQ_EtOPepqN";

// Welche Felder jede Tabelle in der Datenbank hat.
const SPALTEN = {
  mitglieder: ["id", "vorname", "nachname", "geburtsdatum", "eintritt", "telefon",
               "jf1", "jf2", "jf3", "leistungsspange", "hose", "jacke", "handschuhe",
               "bemerkung"],
  ausbilder: ["id", "vorname", "nachname", "funktion", "telefon"],
  dienste: ["id", "datum", "beginn", "ende", "art", "thema", "ort", "ausbilder",
            "bemerkung", "anwesend", "terminId"],
  termine: ["id", "datum", "bis", "beginn", "ende", "titel", "faelltAus", "notiz"],
  kleidung: ["id", "mitgliedId", "artikel", "groesse", "bemerkung", "angefordertAm",
             "erledigt", "ausgegebenAm", "zurueckgegeben"]
};
const TABELLEN = Object.keys(SPALTEN);
const FEHLENDE_TABELLEN = {}; // Tabellen, die in der Datenbank noch nicht angelegt sind

const STAND_SCHLUESSEL = "jf-cloud-stand";          // letzter bekannter Stand der Cloud
const AUSSTEHEND_SCHLUESSEL = "jf-cloud-ausstehend"; // "1" = noch nicht alles gesendet
const NUTZER_SCHLUESSEL = "jf-nutzer";               // Name und Rolle, für offline
const VOR_CLOUD_SCHLUESSEL = "jf-dienstbuch-vor-cloud"; // Gerätedaten von vor der Cloud

// Steht im Link aus einer Einladungs- oder "Passwort vergessen"-Mail.
// Muss gelesen werden, bevor Supabase die Adresse aufräumt.
const LINK_TYP = (location.hash.match(/type=([a-z]+)/) || [])[1] || "";
const LINK_FEHLER = (location.hash.match(/error_description=([^&]+)/) || [])[1] || "";

const wolke = supabase.createClient(CLOUD_URL, CLOUD_SCHLUESSEL);

let cloudNutzer = null;  // { name, rolle } der angemeldeten Person
let abgleichUhr = null;
let abgleichLaeuft = false;
let abgleichNochmal = false;

function istAdmin() {
  return !!cloudNutzer && cloudNutzer.rolle === "admin";
}


// ---------- Hilfen ---------------------------------------------------

// Nimmt von einem Eintrag nur die Felder, die die Datenbank kennt.
function zeileFuer(tabelle, eintrag) {
  const zeile = {};
  SPALTEN[tabelle].forEach(function (spalte) {
    if (eintrag[spalte] !== undefined && eintrag[spalte] !== null) {
      zeile[spalte] = eintrag[spalte];
    }
  });
  return zeile;
}

// Text zum Vergleichen: Felder immer in derselben Reihenfolge.
function vergleichsText(zeile) {
  return JSON.stringify(Object.keys(zeile).sort().map(function (k) { return [k, zeile[k]]; }));
}

function standLaden() {
  const text = localStorage.getItem(STAND_SCHLUESSEL);
  return text ? JSON.parse(text) : null;
}

function standSpeichern(stand) {
  localStorage.setItem(STAND_SCHLUESSEL, JSON.stringify(stand));
}

// Unten in der Fußzeile anzeigen, ob alles gespeichert ist.
function cloudStatus(text, art) {
  const anzeige = feld("cloud-status");
  anzeige.textContent = text;
  anzeige.className = "cloud-status " + (art || "");
}

// Ist ein Fehler "kein Internet" (später nochmal) oder "nicht erlaubt"?
function istNetzFehler(fehler) {
  return !navigator.onLine || /fetch|network|load failed/i.test(fehler.message || "");
}


// ---------- Daten senden ---------------------------------------------

// Nach jedem Speichern aufgerufen (siehe speicher.js). Wartet kurz, damit
// beim Tippen einer Notiz nicht jeder Buchstabe einzeln gesendet wird.
function cloudAbgleichPlanen() {
  if (!cloudNutzer) return;
  cloudStatus("Änderungen …", "");
  clearTimeout(abgleichUhr);
  abgleichUhr = setTimeout(cloudAbgleichen, 800);
}

// Schickt alle Änderungen seit dem letzten Abgleich an die Cloud.
async function cloudAbgleichen() {
  if (!cloudNutzer || !standLaden()) return;
  if (abgleichLaeuft) { abgleichNochmal = true; return; }
  abgleichLaeuft = true;
  cloudStatus("Speichert …", "");

  let abgelehnt = "";
  try {
    const daten = datenLaden();
    const stand = standLaden();

    for (const tabelle of TABELLEN) {
      if (FEHLENDE_TABELLEN[tabelle]) continue;
      // Bisheriger Cloud-Stand als Nachschlagewerk: id -> Zeile
      const alt = {};
      (stand[tabelle] || []).forEach(function (z) { alt[z.id] = z; });
      const jetzt = {};
      daten[tabelle].forEach(function (e) { jetzt[e.id] = zeileFuer(tabelle, e); });

      // 1. Neue Einträge – alle auf einmal einfügen.
      const neue = Object.values(jetzt).filter(function (z) { return !alt[z.id]; });
      if (neue.length) {
        const { error } = await wolke.from(tabelle).insert(neue);
        if (error) throw error;
        neue.forEach(function (z) { alt[z.id] = z; });
      }

      // 2. Geänderte Einträge – einzeln aktualisieren.
      for (const z of Object.values(jetzt)) {
        if (!alt[z.id] || vergleichsText(alt[z.id]) === vergleichsText(z)) continue;
        const { data, error } = await wolke.from(tabelle).update(z).eq("id", z.id).select("id");
        if (error) throw error;
        if (data.length === 0) {
          abgelehnt = "Eine Änderung durfte nicht gespeichert werden.";
        } else {
          alt[z.id] = z;
        }
      }

      // 3. Gelöschte Einträge.
      for (const id of Object.keys(alt)) {
        if (jetzt[id]) continue;
        const { error } = await wolke.from(tabelle).delete().eq("id", id);
        if (error) throw error;
        delete alt[id];
      }

      stand[tabelle] = Object.values(alt);
      standSpeichern(stand);
    }

    localStorage.removeItem(AUSSTEHEND_SCHLUESSEL);
    cloudStatus("✓ Gespeichert", "ok");
  } catch (fehler) {
    if (istNetzFehler(fehler)) {
      cloudStatus("Offline – wird später gespeichert", "warnung");
    } else {
      abgelehnt = "Speichern abgelehnt: " + (fehler.message || fehler);
    }
  }
  abgleichLaeuft = false;

  if (abgelehnt) {
    // Die Datenbank hat Nein gesagt: richtigen Stand zurückholen.
    alert(abgelehnt + "\nDie App lädt jetzt den aktuellen Stand.");
    localStorage.removeItem(AUSSTEHEND_SCHLUESSEL);
    await cloudNeuLaden();
    return;
  }
  if (abgleichNochmal) {
    abgleichNochmal = false;
    cloudAbgleichen();
  }
}


// ---------- Daten holen ----------------------------------------------

// Holt alle Tabellen aus der Cloud.
async function cloudHolen() {
  const daten = leereDaten();
  for (const tabelle of TABELLEN) {
    const { data, error } = await wolke.from(tabelle).select("*");
    // Tabelle gibt es in der Datenbank (noch) nicht: überspringen.
    if (error && error.code === "PGRST205") { FEHLENDE_TABELLEN[tabelle] = true; continue; }
    if (error) throw error;
    delete FEHLENDE_TABELLEN[tabelle];
    // Nur die Felder der App behalten (z. B. ohne "geaendert_am").
    daten[tabelle] = data.map(function (zeile) { return zeileFuer(tabelle, zeile); });
  }
  return daten;
}

// Aktuellen Stand holen und anzeigen. Vorher noch Ungesendetes senden.
async function cloudNeuLaden() {
  if (!cloudNutzer) return;
  try {
    if (localStorage.getItem(AUSSTEHEND_SCHLUESSEL) && standLaden()) {
      await cloudAbgleichen();
      if (localStorage.getItem(AUSSTEHEND_SCHLUESSEL)) return; // noch offline
    }
    cloudStatus("Lädt …", "");
    const daten = await cloudHolen();

    const anzahl = function (d) {
      return TABELLEN.reduce(function (s, t) { return s + d[t].length; }, 0);
    };

    // Allererste Anmeldung auf diesem Gerät: Die Daten, die schon auf dem
    // Gerät liegen, als Sicherheitskopie aufheben, bevor die Cloud-Daten
    // sie ersetzen. So geht nie etwas verloren.
    if (!standLaden() && anzahl(datenLaden()) > 0 && !localStorage.getItem(VOR_CLOUD_SCHLUESSEL)) {
      localStorage.setItem(VOR_CLOUD_SCHLUESSEL, localStorage.getItem(SPEICHER_SCHLUESSEL));
    }

    // Cloud leer, aber Gerätedaten von früher vorhanden: Admin fragen.
    const vorher = localStorage.getItem(VOR_CLOUD_SCHLUESSEL);
    if (vorher && anzahl(daten) === 0 && istAdmin()) {
      localStorage.setItem(SPEICHER_SCHLUESSEL, vorher);
      const lokal = datenLaden();
      if (confirm(
          "Die Cloud ist noch leer. Auf diesem Gerät sind " +
          lokal.mitglieder.length + " Mitglieder, " + lokal.dienste.length +
          " Dienste und " + lokal.termine.length + " Termine gespeichert.\n\n" +
          "Sollen diese Daten in die Cloud hochgeladen werden?")) {
        standSpeichern(leereDaten());       // Cloud-Stand: leer
        localStorage.setItem(AUSSTEHEND_SCHLUESSEL, "1");
        await cloudAbgleichen();             // alles hochladen
        localStorage.removeItem(VOR_CLOUD_SCHLUESSEL);
        allesNeuZeichnen();
        return;
      }
    }

    localStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(daten));
    const stand = {};
    TABELLEN.forEach(function (t) {
      stand[t] = daten[t].map(function (e) { return zeileFuer(t, e); });
    });
    standSpeichern(stand);
    localStorage.removeItem(AUSSTEHEND_SCHLUESSEL);
    cloudStatus("✓ Aktuell", "ok");
    allesNeuZeichnen();
  } catch (fehler) {
    cloudStatus(istNetzFehler(fehler) ? "Offline – zeigt gespeicherte Daten"
                                      : "Fehler: " + fehler.message, "warnung");
  }
}

// Zeichnet alle Listen mit den aktuellen Daten neu.
function allesNeuZeichnen() {
  mitgliederAnzeigen();
  ausbilderAnzeigen();
  const offen = document.querySelector(".bereich:not([hidden])");
  bereichZeigen(offen ? offen.id : "mitglieder");
}


// ---------- Anmelden und Abmelden ------------------------------------

// Zeigt entweder die App oder eine der Anmelde-Karten.
function anmeldeAnsicht(welche) {
  document.body.classList.toggle("gesperrt", welche !== "app");
  feld("anmeldung").hidden = welche === "app";
  feld("anmelde-formular").hidden = welche !== "anmelden";
  feld("passwort-formular").hidden = welche !== "passwort";
}

function anmeldeMeldung(text, istFehler) {
  feld("anmelde-meldung").textContent = text;
  feld("anmelde-meldung").className = istFehler ? "fehler" : "leise";
  feld("anmelde-meldung").hidden = !text;
}

// Nach erfolgreicher Anmeldung: Rolle holen und App zeigen.
async function nutzerUebernehmen(user) {
  const { data, error } = await wolke.from("profile").select("name, rolle")
    .eq("user_id", user.id).maybeSingle();

  if (error && istNetzFehler(error)) {
    // Offline: gemerkte Rolle benutzen.
    cloudNutzer = JSON.parse(localStorage.getItem(NUTZER_SCHLUESSEL) || "null");
  } else if (!data) {
    await wolke.auth.signOut();
    anmeldeAnsicht("anmelden");
    anmeldeMeldung("Dieses Konto gehört nicht zum Team. Bitte den Jugendwart fragen.", true);
    return;
  } else {
    cloudNutzer = { name: data.name || user.email, rolle: data.rolle };
    localStorage.setItem(NUTZER_SCHLUESSEL, JSON.stringify(cloudNutzer));
  }
  if (!cloudNutzer) { anmeldeAnsicht("anmelden"); return; }

  feld("nutzer-name").textContent = cloudNutzer.name +
    (istAdmin() ? " (Jugendwart)" : " (Betreuer)");
  feld("verwaltung-oeffnen").hidden = !istAdmin();
  anmeldeAnsicht("app");
  allesNeuZeichnen();   // sofort die Kopie vom Gerät zeigen ...
  cloudNeuLaden();      // ... und dann frisch aus der Cloud holen
  liveStarten();        // ... und ab jetzt auf Änderungen der anderen hören
  backupErinnerungPruefen(); // Admin: einmal im Monat ans Backup erinnern (erinnerung.js)
}

// Wird beim Start der App aufgerufen (aus app.js).
async function cloudStarten() {
  if (LINK_FEHLER) {
    anmeldeAnsicht("anmelden");
    anmeldeMeldung("Der Link ist abgelaufen oder ungültig. Bitte neu anfordern.", true);
    history.replaceState(null, "", location.pathname);
    return;
  }

  const { data } = await wolke.auth.getSession();
  const sitzung = data.session;

  // Kein Netz und keine Sitzung lesbar: mit der Kopie auf dem Gerät weiterarbeiten.
  if (!sitzung && !navigator.onLine && localStorage.getItem(NUTZER_SCHLUESSEL)) {
    cloudNutzer = JSON.parse(localStorage.getItem(NUTZER_SCHLUESSEL));
    feld("nutzer-name").textContent = cloudNutzer.name;
    feld("verwaltung-oeffnen").hidden = !istAdmin();
    anmeldeAnsicht("app");
    allesNeuZeichnen();
    cloudStatus("Offline – zeigt gespeicherte Daten", "warnung");
    return;
  }

  if (!sitzung) {
    anmeldeAnsicht("anmelden");
    return;
  }

  // Aus Einladungs- oder "Passwort vergessen"-Mail: erst Passwort festlegen.
  if (LINK_TYP === "invite" || LINK_TYP === "recovery") {
    anmeldeAnsicht("passwort");
    return;
  }
  await nutzerUebernehmen(sitzung.user);
}

// Formular "Anmelden"
feld("anmelde-formular").addEventListener("submit", async function (ereignis) {
  ereignis.preventDefault();
  anmeldeMeldung("Anmelden …", false);
  const { data, error } = await wolke.auth.signInWithPassword({
    email: feld("anmelde-email").value.trim(),
    password: feld("anmelde-passwort").value
  });
  if (error) {
    anmeldeMeldung(istNetzFehler(error) ? "Keine Internetverbindung."
                                        : "E-Mail oder Passwort falsch.", true);
    return;
  }
  feld("anmelde-passwort").value = "";
  anmeldeMeldung("", false);
  await nutzerUebernehmen(data.user);
});

// "Passwort vergessen?": Supabase schickt eine Mail mit einem Link hierher.
feld("passwort-vergessen").addEventListener("click", async function () {
  const email = feld("anmelde-email").value.trim();
  if (!email) {
    anmeldeMeldung("Bitte zuerst oben deine E-Mail-Adresse eintragen.", true);
    return;
  }
  const { error } = await wolke.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin + location.pathname
  });
  anmeldeMeldung(error ? "Das hat nicht geklappt: " + error.message
                       : "Falls die Adresse bekannt ist, kommt gleich eine E-Mail.", !!error);
});

// Formular "Neues Passwort festlegen"
feld("passwort-formular").addEventListener("submit", async function (ereignis) {
  ereignis.preventDefault();
  const passwort = feld("neues-passwort").value;
  if (passwort !== feld("neues-passwort-2").value) {
    anmeldeMeldung("Die beiden Passwörter sind unterschiedlich.", true);
    return;
  }
  const { data, error } = await wolke.auth.updateUser({ password: passwort });
  if (error) {
    anmeldeMeldung("Das hat nicht geklappt: " + error.message, true);
    return;
  }
  history.replaceState(null, "", location.pathname); // Link-Reste aus der Adresse entfernen
  anmeldeMeldung("", false);
  await nutzerUebernehmen(data.user);
});

// Abmelden: Daten auf diesem Gerät löschen (sie liegen ja in der Cloud).
feld("abmelden").addEventListener("click", async function () {
  let frage = "Abmelden? Die Daten bleiben in der Cloud, werden aber von diesem Gerät entfernt.";
  if (localStorage.getItem(AUSSTEHEND_SCHLUESSEL)) {
    frage = "Achtung: Es gibt noch Änderungen, die nicht in der Cloud sind (kein Internet?). " +
            "Beim Abmelden gehen sie verloren. Trotzdem abmelden?";
  }
  if (!confirm(frage)) return;
  await wolke.auth.signOut();
  [SPEICHER_SCHLUESSEL, STAND_SCHLUESSEL, AUSSTEHEND_SCHLUESSEL, NUTZER_SCHLUESSEL]
    .forEach(function (s) { localStorage.removeItem(s); });
  location.reload();
});

// Wieder Internet: Ungesendetes nachholen.
window.addEventListener("online", function () {
  if (localStorage.getItem(AUSSTEHEND_SCHLUESSEL)) cloudAbgleichen();
});

// App wieder nach vorne geholt (z. B. am iPhone): neuen Stand holen,
// aber nicht, während gerade jemand in einem Feld tippt.
document.addEventListener("visibilitychange", function () {
  const tippt = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (document.visibilityState === "visible" && cloudNutzer && !tippt) {
    cloudNeuLaden();
  }
});


// ---------- Live-Aktualisierung (Supabase "Realtime") ------------------
//
// Die App hört auf Änderungen in der Datenbank. Speichert ein anderer
// Betreuer etwas, kommt eine kurze Nachricht, und die App holt den neuen
// Stand. Eigene Änderungen kennt die App schon, die werden übersprungen.

let liveKanal = null;
let liveUhr = null;
let liveNachrichten = [];

function liveStarten() {
  if (liveKanal) return;
  liveKanal = wolke.channel("dienstbuch-live")
    .on("postgres_changes", { event: "*", schema: "public" }, function (nachricht) {
      if (!SPALTEN[nachricht.table]) return; // z. B. Tabelle "profile"
      liveNachrichten.push(nachricht);
      livePruefenPlanen();
    })
    .subscribe();
}

// Kurz warten: Oft kommen mehrere Änderungen auf einmal.
function livePruefenPlanen() {
  clearTimeout(liveUhr);
  liveUhr = setTimeout(livePruefen, 1000);
}

// Ist eine Nachricht nur das Echo der eigenen Änderung?
function istEigeneAenderung(nachricht) {
  const stand = standLaden();
  if (!stand) return false;
  const zeilen = stand[nachricht.table] || [];
  if (nachricht.eventType === "DELETE") {
    const id = nachricht.old && nachricht.old.id;
    return !zeilen.some(function (z) { return z.id === id; });
  }
  const neu = zeileFuer(nachricht.table, nachricht.new || {});
  return zeilen.some(function (z) {
    return z.id === neu.id && vergleichsText(z) === vergleichsText(neu);
  });
}

function livePruefen() {
  // Nicht stören, solange gespeichert wird, noch etwas unterwegs ist
  // oder gerade jemand in einem Feld tippt. Dann später nochmal schauen.
  const tippt = document.activeElement &&
    /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) &&
    document.activeElement.type !== "checkbox";
  if (abgleichLaeuft || localStorage.getItem(AUSSTEHEND_SCHLUESSEL) || tippt) {
    liveUhr = setTimeout(livePruefen, 2000);
    return;
  }

  const fremde = liveNachrichten.filter(function (n) { return !istEigeneAenderung(n); });
  liveNachrichten = [];
  if (fremde.length > 0) {
    cloudNeuLaden();
  }
}
