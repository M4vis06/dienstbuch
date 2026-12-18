/*
  erinnerung.js – monatliche Backup-Erinnerung für den Jugendwart.

  Die Daten liegen zwar in der Cloud, aber Supabase macht im kostenlosen
  Tarif keine Sicherungen. Deshalb erinnert die App den Admin einmal im
  Monat daran, unten auf "Backup speichern" zu klicken.

  So funktioniert es:
  - Beim Öffnen der App als Admin schaut die App nach, wann auf diesem
    Gerät zuletzt ein Backup gespeichert wurde ("jf-letztes-backup").
  - Gab es in diesem Monat noch keins, erscheint ein kleines Fenster.
  - "Später" schließt es. Beim nächsten Öffnen kommt es wieder, bis in
    diesem Monat ein Backup gemacht wurde.
*/

function backupErinnerungPruefen() {
  if (!istAdmin()) return;

  const diesenMonat = heuteAlsText().slice(0, 7);            // z. B. "2026-12"
  const letztes = localStorage.getItem("jf-letztes-backup") || "";
  if (letztes.slice(0, 7) === diesenMonat) return;            // schon erledigt

  feld("backup-letztes").textContent = letztes
    ? "Letztes Backup auf diesem Gerät: " + datumDeutsch(letztes) + "."
    : "Auf diesem Gerät wurde noch kein Backup gespeichert.";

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
