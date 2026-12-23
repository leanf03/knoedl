# Knödl

Ernährung, Training, Fasten und Gewicht. Alle Daten bleiben auf dem Handy.

Es gibt zwei Wege aufs iPhone (iOS 17.5 oder neuer). Beide benutzen denselben Code.

| | Web-App | iPhone-App (IPA) |
|---|---|---|
| Installieren | in Safari, ohne PC | mit PC und Sideloadly |
| Läuft ab | nie | nach 7 Tagen, dann erneuern (mit bezahltem Entwicklerkonto nach 1 Jahr) |
| Offline | ja | ja |
| Barcode, KI, Training | ja | ja |
| Tägliche Erinnerung | nein | ja |
| Vibration, automatische Sicherung | nein | ja |

## 1. Auf GitHub hochladen

1. Neues Repository anlegen, zum Beispiel `knoedl`. **Public** wählen, dann sind die Mac-Builds gratis.
2. Den Inhalt dieses Ordners hochladen, mit dem versteckten Ordner `.github`. Am einfachsten:

   ```bash
   git init -b main
   git add .
   git commit -m "Knödl"
   git remote add origin https://github.com/DEIN-NAME/knoedl.git
   git push -u origin main
   ```

Im Repository stehen keine persönlichen Daten und keine Schlüssel.

## 2a. Web-App installieren

1. Im Repository: Settings → Pages → Source: **GitHub Actions**.
2. Actions → **Web-App veröffentlichen** → Run workflow. Dauert etwa eine Minute.
3. Am iPhone in Safari `https://DEIN-NAME.github.io/knoedl/` öffnen.
4. Teilen → **Zum Home-Bildschirm**. Danach nur noch über das Symbol öffnen, denn Safari und die App am Home-Bildschirm speichern getrennt.

## 2b. iPhone-App installieren

1. Actions → **iPhone-App bauen** startet beim Hochladen von selbst und dauert meist unter 15 Minuten.
2. Unter **Releases** die Datei `Knoedl.ipa` auf den PC laden.
3. [Sideloadly](https://sideloadly.io) installieren, iPhone per Kabel anschließen, IPA hineinziehen, Apple-ID eingeben, Start. Am besten eine eigene Apple-ID nur dafür nehmen.
4. Am iPhone: Einstellungen → Datenschutz & Sicherheit → **Entwicklermodus** einschalten.
5. Einstellungen → Allgemein → VPN & Geräteverwaltung → der Apple-ID vertrauen.
6. Alle 7 Tage erneuern. Sideloadly kann das automatisch, wenn PC und iPhone im selben WLAN sind. Die App dabei **nicht löschen**, sonst sind die Daten weg.

## KI einrichten (nur für Fotos, KI-Rezepte und aktuelle Storys)

In der App: Einstellungen → KI-Schlüssel. Du brauchst einen API-Schlüssel von https://platform.claude.com mit eigenem Guthaben. Das ist getrennt von einem Claude-Abo. Der Schlüssel wird nur am Handy gespeichert. Schreib ihn nie in den Code.

## Daten aus der Claude-Version übernehmen

1. Dort: Einstellungen → Daten sichern und übertragen → **Daten kopieren**.
2. Hier: gleicher Menüpunkt → einfügen → **Einspielen**.

## Am Code arbeiten

- `web/` Oberfläche: `app.js` (Logik), `data.js` (Lebensmittel, Rezepte, Trainingspläne), `art.js` (Zeichnungen)
- `src/platform.js` Speicher, KI, Barcode, Sicherung, Erinnerungen
- `src/native.js` Brücke zu den iPhone-Funktionen
- `npm install`, dann `npm run build` und `npx serve www` zum Testen am PC (Node 22 oder neuer)

Produktdaten: [Open Food Facts](https://world.openfoodfacts.org) (ODbL). Schrift: Inter (OFL). Barcode: ZXing (Apache 2.0).
