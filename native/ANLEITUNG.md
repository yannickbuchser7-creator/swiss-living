# Organisierd als Android-App testen

Die Web-App im Hauptordner bleibt die Quelle. Dieser Ordner `native/` macht daraus zusätzlich eine echte Android-App (mit Capacitor). Was du an der Web-App änderst, kommt mit einem Befehl auch in die App.

## Einmal einrichten (Windows)

1. **Node.js** installieren: https://nodejs.org → Version «LTS» (mindestens 24) herunterladen und installieren.
2. **Android Studio** installieren: https://developer.android.com/studio → beim ersten Start alles mit «Next» und «Standard» bestätigen (lädt das Android SDK).
3. **Git** installieren: https://git-scm.com/download/win (alles Standard).
4. Projekt holen: Eingabeaufforderung (Windows-Taste, «cmd») öffnen und eintippen:
   ```
   cd %USERPROFILE%\Documents
   git clone https://github.com/yannickbuchser7-creator/swiss-living.git
   cd swiss-living\native
   npm install
   ```

## Handy vorbereiten (einmal)

1. Handy: **Einstellungen › Über das Telefon › Build-Nummer** 7-mal antippen (bei Samsung unter «Softwareinformationen»). Jetzt bist du «Entwickler».
2. **Einstellungen › System › Entwickleroptionen › USB-Debugging** einschalten.
3. Handy per USB-Kabel an den PC. Auf dem Handy «USB-Debugging zulassen» mit «Immer erlauben» bestätigen.

## App starten

In der Eingabeaufforderung im Ordner `swiss-living\native`:
```
git pull
npm run android
```
Das kopiert die neuste Web-App in die Android-App und öffnet Android Studio. Dort:

1. Warten, bis unten «Gradle sync» fertig ist (beim ersten Mal einige Minuten).
2. Oben in der Leiste dein Handy auswählen.
3. Auf das grüne **▶ (Run)** klicken. Die App erscheint auf dem Handy und bleibt dort installiert.

Nach jeder Änderung: wieder `git pull` und `npm run android`, dann ▶.

## Ohne Android Studio

Bei jeder Änderung baut GitHub automatisch eine Test-Datei: Im Repo auf **Actions › Android-App bauen** › neuster Lauf › unten «organisierd-android-test» herunterladen, entpacken, die Datei `app-debug.apk` aufs Handy kopieren und öffnen (Installation aus «unbekannter Quelle» einmal erlauben).

## Was in der App anders ist als im Web

- **Scannen** nutzt den Google-Dokumentscanner: findet den Blattrand, schneidet zu, begradigt, entfernt Schatten und Finger. Mehrere Seiten werden ein PDF. Das Scanner-Modul lädt die App beim ersten Start einmal über die Google-Play-Dienste (braucht dafür einmal Internet), danach scannt sie offline. Bis dahin nimmt sie das normale Foto. Die Texterkennung ist in der App eingebaut und geht sofort offline. Die Texterkennung (ML Kit) läuft auf dem Handy und ist genauer als im Web.
- **Öffnen mit / Teilen mit Organisierd**: PDF oder Bild aus Mail, WhatsApp, Dateien oder E-Banking an Organisierd teilen. Die App liest es sofort und zeigt gleich «Stimmt das?» bzw. das Einordnen. Mehrere Dateien landen im Mehrfach-Scan.
- **Unsichere Werte** (z. B. schlecht lesbarer Betrag, falsche IBAN-Prüfziffer, ungewöhnliches Datum) werden gelb markiert, in App und Web.
- **Erinnerungen** plant das Handy selbst (Einstellungen › Erinnerungen › «Erinnerungen aufs Handy» einschalten). Kein Server, auch ohne Internet.
- **Sicherung, Kalenderdatei, CSV**: öffnen das Teilen-Menü (z. B. «In Dateien speichern», Drive, Mail).
- Daten der App und der Web-App sind getrennt. Zum Übertragen: im Web eine Sicherung machen und in der App importieren.
- Android-Sicherung zu Google ist ausgeschaltet (Daten bleiben auf dem Handy).
- **App-Sperre** (Einstellungen): eigener Code mit 6 Ziffern, wahlweise mit Fingerabdruck oder Gesicht (eigenes Plugin `OrgLockPlugin`, AndroidX Biometric). Es ist eine Bildschirmsperre, die Daten werden dadurch nicht verschlüsselt.
- Noch offen: Dropbox-Anmeldung in der App, Play-Store-Version (Signatur, Datenschutz-Angaben).

## Für Claude / Entwickler

- `npm run web` kopiert die Web-Dateien nach `www/` (nicht im Repo). `npm run sync` = web + `cap sync android`.
- App-Code erkennt die App mit `NATIVE` (in `index.html`); Plugins über `capP('Name')`: LocalNotifications, Filesystem, Share, DocumentScanner (@capacitor-mlkit), OrgShare (eigenes Plugin `OrgSharePlugin.java`, Teilen/Öffnen-mit, Dateien in den Cache kopiert), OrgText (eigenes Plugin `OrgTextPlugin.java`, ML Kit Texterkennung Latein, in `MainActivity` registriert). Fällt etwas aus (z. B. Handy ohne Google-Play-Dienste), nimmt die App Kamera und Tesseract wie im Web.
- Service Worker wird in der App nicht registriert. `sw.js` wird nur für die Versionsnummer mitkopiert.
- Neue Web-Dateien in `kopiere-web.mjs` (`DATEIEN`) eintragen.
