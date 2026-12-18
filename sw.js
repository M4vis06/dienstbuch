/*
  sw.js – der "Service Worker".

  Das ist ein kleines Programm, das der Browser im Hintergrund für unsere
  App aufbewahrt. Es merkt sich alle Dateien der App, damit sie auf dem
  iPhone auch OHNE Internet startet.

  So arbeitet es ("zuerst Netz, sonst Speicher"):
  - Mit Internet: Die Datei wird frisch geladen und eine Kopie gemerkt.
    So kommen Änderungen an der App automatisch aufs iPhone.
  - Ohne Internet: Die gemerkte Kopie wird benutzt.

  Wichtig: Hier geht es nur um die Programmdateien. Die Daten (Mitglieder,
  Dienste) liegen im localStorage und werden davon nicht berührt.

  Ein Service Worker funktioniert nur, wenn die App über eine Internet-
  adresse (https://...) geöffnet wird, nicht per Doppelklick auf dem Mac.
*/

const SPEICHER_NAME = "dienstbuch-dateien";

// Alle Dateien, die die App zum Starten braucht.
const DATEIEN = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./js/supabase.js",
  "./js/hilfen.js",
  "./js/datumsfeld.js",
  "./js/speicher.js",
  "./js/mitglieder.js",
  "./js/ausbilder.js",
  "./js/dienste.js",
  "./js/auswertung.js",
  "./js/jahresplan.js",
  "./js/kleiderkammer.js",
  "./js/cloud.js",
  "./js/erinnerung.js",
  "./js/verwaltung.js",
  "./js/app.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

// Beim Installieren: alle Dateien einmal in den Speicher legen.
self.addEventListener("install", function (ereignis) {
  ereignis.waitUntil(
    caches.open(SPEICHER_NAME).then(function (speicher) {
      return speicher.addAll(DATEIEN);
    })
  );
  self.skipWaiting(); // neue Version sofort benutzen
});

self.addEventListener("activate", function (ereignis) {
  ereignis.waitUntil(self.clients.claim());
});

// Bei jedem Abruf einer Datei: zuerst Netz, sonst Speicher.
self.addEventListener("fetch", function (ereignis) {
  if (ereignis.request.method !== "GET") return;
  // Nur die eigenen App-Dateien merken, nie Anfragen an die Cloud-Datenbank.
  if (new URL(ereignis.request.url).origin !== self.location.origin) return;

  ereignis.respondWith(
    fetch(ereignis.request)
      .then(function (antwort) {
        // Frische Kopie für später merken.
        const kopie = antwort.clone();
        caches.open(SPEICHER_NAME).then(function (speicher) {
          speicher.put(ereignis.request, kopie);
        });
        return antwort;
      })
      .catch(function () {
        // Kein Internet: gemerkte Kopie nehmen.
        return caches.match(ereignis.request, { ignoreSearch: true });
      })
  );
});
