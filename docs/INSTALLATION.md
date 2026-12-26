# Installation

## Voraussetzungen

- **Node.js ab 22.18** mit npm. Die Skripte in `scripts/` sind TypeScript und laufen direkt in Node; ältere Fassungen
  können das nicht.
- Für die Browsertests zusätzlich ein Chromium, das Playwright selbst lädt (siehe unten).
- Keine Zugangsdaten, keine Umgebungsvariablen, kein Dienst im Hintergrund.
- Zum Benutzen ein Browser mit WebGL 2: Chrome oder Edge ab 111, Firefox ab 121, Safari ab 16.4. Die Untergrenze folgt
  aus den verwendeten Funktionen. Ausprobiert sind Chromium 159, Firefox 162 und WebKitGTK 2.52 unter Linux
  ([Testbericht](TESTBERICHT.md)).

## Einrichten

```bash
git clone <Adresse des Repositorys>
cd from-stone-to-silicon
npm ci
npm run dev
```

`npm run dev` übersetzt zuerst die Inhalte (`content/` nach `src/generated/`) und startet dann den
Entwicklungsserver. Die Adresse steht in der Ausgabe, üblicherweise <http://localhost:5173>.

Wer während der Arbeit etwas in `content/` ändert, ruft in einem zweiten Fenster `npm run content` auf; die Seite
lädt danach von selbst neu.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Inhalte bauen, Entwicklungsserver starten |
| `npm run content` | Inhalte prüfen und übersetzen. Mit `-- --entwurf` dürfen Verweise auf fehlende Einträge offen bleiben |
| `npm run build` | Inhalte, Typprüfung und fertige Anwendung in `dist/` |
| `npm run build:single` | Anwendung als eine Datei: `dist-single/index.html` |
| `npm run preview` | `dist/` lokal ausliefern |
| `npm run check` | ESLint, Typprüfung und Unit-Tests |
| `npm test` | Inhalte bauen und Unit-Tests |
| `npm run e2e` | Browsertests gegen `dist/` |
| `npm run thumbs` | Vorschaubilder der 3D-Modelle in `src/bilder/` neu rendern, einzeln mit `-- <id> …`, alle mit `-- --alle` |
| `npm run stills` | Standbilder der 17 Schauplätze neu rendern, einzeln mit `-- <epoche>` |
| `npm run sources:verify` | Neue Quellen mit Crossref, Open Library oder ihrer Seite abgleichen (braucht Internet) |
| `npm run sources:list` | `docs/QUELLEN.md` neu schreiben |
| `npx prettier --write .` | Code einheitlich formatieren |

## Browsertests

```bash
npx playwright install chromium   # einmalig
npm run e2e                       # Rechner und Telefon
npm run e2e -- --project=rechner tal
```

Die Tests bauen die Anwendung und starten einen Server auf Port 4173. Läuft dort schon einer, benutzen sie ihn; nach
Änderungen am Code also vorher `npm run build` ausführen. Eine Grafikkarte ist nicht nötig, 3D läuft dann in Software.
Ein vollständiger Lauf dauert auf vier Kernen rund zwanzig Minuten.

## Wenn etwas nicht geht

| Meldung oder Beobachtung | Abhilfe |
| --- | --- |
| `Unknown file extension ".ts"` | Node ist älter als 22.18 |
| „Inhalte fehlen. Bitte zuerst npm run content ausführen.“ | `npm run content` |
| „… Problem(e) in den Inhalten“ | Die Meldung nennt Datei, Eintrag und Feld. Häufig: ein Doppelpunkt in einem Text ohne Anführungszeichen |
| Statt des 3D-Modells steht ein Hinweis | Der Browser stellt kein WebGL 2 bereit. Texte, Baum, Karte und 2D-Experimente gehen trotzdem |
| 3D ruckelt | Menü oben rechts, Einstellungen, „3D-Darstellung“ auf „Sparsam“ |
| Fortschritt ist nach dem Schließen weg | Der Browser sperrt den lokalen Speicher, etwa im privaten Modus. Im Feldbuch lässt sich der Stand als Datei sichern |
