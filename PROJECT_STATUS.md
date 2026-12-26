# Projektstatus – From Stone to Silicon

STATUS: IN ARBEIT

Diese Datei ist die Übergabe an die nächste Sitzung. Wer hier weiterarbeitet, liest zuerst
diese Datei, dann `docs/DESIGN.md`, dann den Abschnitt „Nächste konkrete Schritte“.

## Auftrag in Kürze

Browseranwendung auf Deutsch: digitales Museum, Technologiebaum, Enzyklopädie, 3D-Experimente,
historische Reise und Simulationsspiel zur Frage, wie die Menschheit vom Steinwerkzeug zum Chip kam.
Verbindliche Grenzen aus dem Auftrag: keine kostenpflichtigen Dienste, nichts öffentlich
veröffentlichen, keine anderen Repositorys anfassen, keine erfundenen Fakten oder Quellen,
nichts als getestet ausgeben, was nicht getestet wurde. Branch: `claude/cool-pascal-3sgs73`, kein
Pull Request ohne Auftrag.

## Erledigt

- **Fundament**: Vite, React, TypeScript, Three.js, Zustand; Inhaltspipeline YAML → geprüft → JSON
  (`npm run content`), Router, Speicher, Suche, Kopfzeile, Einstellungen, Fehlergrenze
- **Startseite** mit Fragen als Einstieg
- **Inhalte**: 284 Einträge, 825 Verbindungen, 765 Stationen, 782 Quellen, 17 Epochen, 7 Vergleiche, 8 Pfade.
  Alle Angaben, die zunächst aus dem Gedächtnis kamen, sind gegen Quellen geprüft
- **Technologiebaum**: Anordnung je Epoche, Zoom, Filter, Suche, Pfade, Verbindung zwischen zwei Einträgen
- **Archiv**: Liste, Filter, Schubladen, Artikelseiten; **Karte, Feldbuch, Quellen, Über**
- **Reise**: Bohrkern, Zeitleiste, Tafel mit Weltkarte und Vergleich; alle 17 Schauplätze
- **Werkstatt**: 33 Experimente mit 131 Aufgaben; jede Aufgabe wird in `tests/e2e/werkstatt-*.spec.ts`
  mit echten Eingaben gelöst
- **Das Tal** (Simulationsspiel): 88 Fertigkeiten, 22 Bauten, 28 Ereignisse, 4 Täler, Berater, Spielstände
- **3D-Modelle** zu allen 284 Einträgen, 148 davon mit Regler, dazu Vorschaubilder (`npm run thumbs`)
- **Größen**: Telefon hochkant und quer, Tablet hochkant und quer, bis 1920 Bildpunkte; die Grenzen stehen in
  `src/app/umwelt.ts` (`SCHMAL`, `FLACH`, `KNAPP`, `GESTAPELT`) und wortgleich in den Stilen
- **Codeformat**: Prettier, 110 Zeichen (`npx prettier --check .`)

## Offen

- Abschließende Kritikrunde (Entwickler, Historiker, Spieleentwickler, Besucher)
- Alle Tests auf dem Endstand, `npm run sources:verify`
- Dokumentation: README, Installation, Deployment, Architektur, Inhalte, Quellen, Einschränkungen, Testbericht
- Einzeldatei-Fassung (`npm run build:single`) neu bauen und prüfen

## Nächste konkrete Schritte

1. Kritikrunde und Behebung der Funde
2. Tests auf dem Endstand, Zahlen in den Testbericht
3. Dokumentation schreiben, Status auf ABGESCHLOSSEN setzen

### Werkzeuge zum Ansehen

- `tools/szene.html#<epoche>`: Schauplatz einzeln, mehrere Blicke `azimut,hoehe,abstand,x,y,z@sekunden`
- `tools/vitrine.html`: Exponate einzeln und als Kontaktbogen
- Entwicklungsserver: `npx vite --port 5199 --strictPort --host 127.0.0.1`

### Muster für ein Experiment

1. Eintrag in `src/labor/verzeichnis.ts`
2. Reines Rechenmodell `src/labor/modelle/<id>.ts` mit Tests in `tests/unit/labor-*.test.ts`
3. `src/labor/versuche/<id>.tsx`: exportiert `text` (Aufgaben, Erklärung, Vereinfachung, Quellen) und die
   Komponente aus `<Tisch>`, `<Griffe>`, `<Steuerung>` (`src/labor/rahmen.tsx`). 3D über `useProgramm(baue)` und
   `werkbank()`, 2D über `<Flaeche>`. Aufgaben meldet `useLabor().loese(id)`. Alles muss per Tastatur gehen.

## Bekannte Probleme

- Ohne Grafikkarte (Software-Rendering) blockiert der Browser rund eine Sekunde beim Zurücklesen des ersten Bildes.
  Das liegt nicht an der Anwendung; mit Grafikkarte entfällt es

## Testergebnisse

- `npx vitest run`: 34 Dateien, 285 Tests bestanden
- `npx eslint .` und `npx tsc --noEmit`: ohne Meldung
- `npm run e2e`: zuletzt vollständig vor den Layouts für quer gehaltene Telefone; der Endstand steht noch aus
