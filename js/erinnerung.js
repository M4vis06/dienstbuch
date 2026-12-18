/*
  erinnerung.js – monatliche Backup-Erinnerung für den Jugendwart.

  Die Daten liegen zwar in der Cloud, aber Supabase macht im kostenlosen
  Tarif keine Sicherungen. Deshalb erinnert die App den Admin einmal im
  Monat daran, unten auf "Backup speichern" zu klicken.

  So funktioniert es:
  - Wird ein Backup gespeichert, merkt sich die App das Datum in der Cloud
    (Tabelle "einstellungen") und zur Sicherheit auch auf dem Gerät.
    So zählt ein Backup am Mac auch fürs iPhone.
  - Beim Öffnen der App als Admin schaut die App nach diesem Datum.
  - Gab es in diesem Monat noch kein Backup, erscheint ein kleines Fenster.
  - "Später" schließt es. Beim nächsten Öffnen kommt es wieder, bis in
    diesem Monat ein Backup gemacht wurde.
*/

const BACKUP_SCHLUESSEL = "letztes_backup";

// Wird beim Backup aufgerufen (speicher.js): Datum in der Cloud speichern.
async function backupDatumMerken(datum) {
  if (!istAdmin()) return;
  await wolke.from("einstellungen").upsert({ schluessel: BACKUP_SCHLUESSEL, wert: datum });
  // Klappt es nicht (z. B. offline), bleibt das Datum auf dem Gerät gemerkt.
}

// Datum des letzten Backups: das neuere aus Cloud und Gerät.
async function letztesBackupHolen() {
  let datum = localStorage.getItem("jf-letztes-backup") || "";
  const { data } = await wolke.from("einstellungen").select("wert")
    .eq("schluessel", BACKUP_SCHLUESSEL).maybeSingle();
  if (data && data.wert > datum) datum = data.wert;
  return datum;
}

async function backupErinnerungPruefen() {
  if (!istAdmin()) return;

  const diesenMonat = heuteAlsText().slice(0, 7);            // z. B. "2026-12"
  const letztes = await letztesBackupHolen();
  if (letztes.slice(0, 7) === diesenMonat) return;            // schon erledigt

  feld("backup-letztes").textContent = letztes
    ? "Letztes Backup: " + datumDeutsch(letztes) + "."
    : "Es wurde noch kein Backup gespeichert.";

  const fenster = feld("backup-dialog");
  if (!fenster.open) fenster.showModal();
}

feld("backup-jetzt").addEventListener("click", function () {
  datenExportieren();
  feld("backup-dialog").close();
});

feld("backup-spaeter").addEventListener("click", function () {
  feld("backup-dialog").close();
});
