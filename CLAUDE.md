# Organisierd – Regeln für Claude

Diese Datei liest jede Claude-Sitzung, die an diesem Repo arbeitet. Zwei Personen arbeiten mit je eigenem Claude am selben Code.

## Was die App ist
Kostenlose Web-App (PWA) für Schweizer Privathaushalte: Rechnungen (QR-Rechnung), Dokumente, Fristen, Budget.
Live: https://organisierd.ch/ (GitHub Pages mit eigener Domain, DNS bei Infomaniak, Branch `main`, Ordner root, Datei `CNAME` nicht löschen). Jeder Push auf `main` ist nach ca. 1 Minute live.

## Feste Regeln (nicht verhandelbar)
- **Alles bleibt gratis.** Keine kostenpflichtigen Dienste, keine Abos, keine Werbung, kein Tracking.
- **Daten bleiben auf dem Handy** (localStorage + IndexedDB). Kein Daten-Sync zu einem Server. Supabase (Projekt `swiss-living`, Zürich) nur für Login und Push-Zeitpunkte.
- **Keine konkrete Finanz-, Steuer- oder Versicherungsberatung.** Nur allgemeine Hinweise, Disclaimer stehen lassen.
- **Schweizer Fristen prüfen statt raten:** mit Quelle (`src`) und `ok:1` nur, wenn geprüft. Sonst als «Beispiel» markieren.
- **Datenschutz (nDSG):** Neue externe Dienste nur nach Rückfrage. Jede neue Verbindung muss in die CSP (`<meta http-equiv="Content-Security-Policy">` in `index.html`) und in `rechtliches.html` (Datenschutzerklärung).
- **Keine Geheimnisse im Code** (Passwörter, Service-Keys, App-Secrets). Öffentliche Schlüssel (Supabase anon key, Dropbox App-Key, VAPID public) sind ok.
- **Texte in der App auf Deutsch (Schweiz)**, einfach, «du»-Form, `ss` statt `ß`.
- Mit den Nutzern auf Deutsch und einfach sprechen.

## Zusammenarbeit (wichtig, damit nichts verloren geht)
- **Vor jeder Arbeit:** `git pull` auf `main`.
- **Beide dürfen direkt auf `main` pushen** (yanko und sein Kollege, ohne Pull Request, seit 17.12.2026). Jeder Push ist nach ca. 1 Minute live, darum vorher unbedingt testen (siehe unten).
- Direkt vor dem Push nochmals `git pull --rebase` und Konflikte sauber lösen, damit keine Änderung des anderen verloren geht.
- Kleine, abgeschlossene Änderungen. Ein Thema pro Commit.
- Ein Zweig mit Pull Request ist weiterhin möglich, wenn du etwas Grösseres zuerst zeigen willst.
- In der Commit-Nachricht auf Deutsch kurz sagen, was sich für Nutzer ändert.

## Aufbau
- `index.html`: die ganze App (HTML, CSS, JS in einem `<script>`-Block). Zustand `S` in localStorage (`swissliving-proto-v1`, bei Konten `+':'+uid`), Dateien in IndexedDB `swissliving`/`files`.
- Wichtige Bereiche (per Suche finden): `render()`, `profil()` (Einstellungen), Fristen (`TAXF`, `FTPL`, `LIFE`), Budget (`BGROUPS`), Scan/OCR (`analyze`, `ocrText`), Sicherung (`buildBackup`, `backupImport`), Dropbox (`dbx*`), Push (`push*`), Login (`authScreen`, `afterLogin`).
- Benutzertexte immer mit `esc()` in HTML einsetzen (Schutz vor eingeschleustem Code).
- `briefe.js`, `briefe-vorlagen.js`, `briefe-pdf.js`: Briefe und E-Mails (Zustand `S.me`, `S.vtr`, `S.letters`, `S.brem` = eigene Tage bis zur Nachfrage). Die Vorlagen sind reine Daten, jede Regel mit Quelle. Mail-Adressen von Anbietern nie raten, nur mit Quelle eintragen. Die App sendet nie selbst: Web über `mailto:`, Android über `OrgShare.mail` mit PDF. Leere Platzhalter sperren das Senden (`missing`).
- `schweiz.js`: Feiertage je Kanton, beschlossene Abstimmungen, Termine des Referenzzinssatzes (reine Daten mit Quelle). **Pflege:** neue Abstimmung in `ABST` eintragen, sobald der Bundesrat sie beschlossen hat, `REF` jedes Jahr beim BWO nachsehen. Genutzt von «Gut zu wissen» (`gutZuWissen`) und der täglichen Mitteilung «Dein Tag» (`dayPlan`, Einstellungen in `S.day`). Ist «Dein Tag» an, ersetzt es die einzelnen 8-Uhr-Erinnerungen, Termine mit Uhrzeit melden sich weiterhin selbst.
- `miete.js`: Miet-Check «Zahlst du zu viel Miete?» (Zustand `S.miete`, Seite `S.tab='miete'`), Brief dazu: Vorlage `miete`, Frist für die Schlichtungsbehörde `L.sfr`. **Pflege nach jeder Bekanntgabe des Referenzzinssatzes (1. März, Juni, September, Dezember):** Satz in `ZINS`, Datum in `STAND`, neusten Index in `LIK`. Nur wer das nachführt, dem meldet die App eine Senkung.
- `sw.js`: Service Worker (Offline-Cache). **Bei jeder Veröffentlichung `const C='sl-vNN'` um 1 erhöhen**, sonst sehen Nutzer die alte Version. Neue Dateien in `FILES` eintragen. Bibliotheken (`lib/`, `fonts/`) liegen im eigenen Speicher `LIB='sl-lib-N'`, der Updates übersteht: **Nur wenn sich eine Datei in `lib/` oder `fonts/` ändert, `LIB` um 1 erhöhen.** Die Texterkennung (`lib/ocr/`) lädt die App nach dem Start im Hintergrund (nicht über mobile Daten), spätestens beim ersten Scannen.
- `lib/`: lokale Bibliotheken (jsQR, pdf.js, Tesseract OCR, qrcode, supabase-js; `lib/sprache/` = Spracherkennung, `lib/vosk/` = kleine Reserve). Nichts von CDNs laden.
- `fonts/`: Schrift lokal (keine Google-Verbindung).
- `native/`: Android-App (Capacitor) aus derselben `index.html`. In der App gilt `NATIVE=true` (lokale Erinnerungen, Speichern über Teilen-Menü, Google-ML-Kit-Scanner und -Texterkennung statt Kamera/Tesseract, kein Service Worker). Neue Web-Dateien in `native/kopiere-web.mjs` eintragen.
- **Jede Web-Funktion muss auch in der Android-App gehen** (Wunsch von yanko). Der Android-WebView kann manches nicht, was Chrome kann: `navigator.share` und `navigator.contacts` fehlen (Teilen ist in der App nachgebaut, Kontakte über eigenes Plugin), Downloads laufen über `dl()`, Links in Mails/Redirects dürfen nicht auf `location.origin` zeigen (in der App `https://localhost`), sondern auf `https://organisierd.ch/`. Neue Funktion immer auch mit `NATIVE=true` durchdenken und den Build «Android-App bauen» abwarten. Anleitung: `native/ANLEITUNG.md`. GitHub baut bei jedem Push eine Test-APK (Actions › «Android-App bauen»).
- `rechtliches.html`: Datenschutz, Nutzungsbedingungen, Impressum, Lizenzen. Bei neuen Bibliotheken Lizenz ergänzen.

## Testen vor jedem Push / Pull Request
```
python3 -m http.server 8765 &   # im Repo-Ordner
node tests/smoke.mjs             # muss «OK» ausgeben
node tests/briefe.mjs            # nur wenn Briefe betroffen sind, muss «OK» ausgeben
node tests/miete.mjs             # nur wenn Miet-Check oder Briefe betroffen sind, muss «OK» ausgeben
node tests/tag.mjs               # nur wenn «Heute», Mitteilungen oder schweiz.js betroffen sind, muss «OK» ausgeben
```
Der Test öffnet die App im Browser, klickt die Hauptseiten durch und meldet JavaScript-Fehler und CSP-Verstösse. Neue Funktionen zusätzlich von Hand oder mit eigenem Playwright-Skript prüfen. Screenshots nicht ins Repo legen.
