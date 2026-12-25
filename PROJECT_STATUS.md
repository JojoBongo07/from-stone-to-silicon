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
- **Inhalte**: 278 Einträge, 789 Verbindungen, 737 Stationen, 659 Quellen, 17 Epochen, Vergleiche, Pfade
- **Technologiebaum**: Anordnung je Epoche, Zoom, Filter, Suche, Pfade, Verbindung zwischen zwei Einträgen
- **Archiv**: Liste, Filter, Schubladen, Artikelseiten
- **Reise**: Bohrkern, Zeitleiste, Tafel mit Weltkarte und Vergleich; Szenen `schlag`, `feuer`, `saat`
- **Werkstatt**: Rahmen, 2D-Fläche, Kurven, Werkbank. Fertig: steinschlagen, flaschenzug, dampfmaschine,
  generator, elektromotor, verbrennungsmotor, druckpresse
- 11 Exponate mit Vorschaubildern

## Offen

- Werkstatt: stromkreis (Rechenmodell da), logik, prozessor, smartphone, rohstoffe, lithografie,
  bewaesserung, steinaxt, materialvergleich (alle im Auftrag verlangt); danach eigene: feuer, seil, weben,
  bogen, ofen, linsen, uhr, fluegel, umlaufbahn, pakete, gps, neuron, sprachmodell, impfung, schrift,
  telegraf. Am Ende müssen alle `labor:`-Verweise in den Inhalten existieren oder entfernt werden:
  `LABOR_VOLLSTAENDIG=1 npx vitest run tests/unit/labor-verzeichnis.test.ts`
- Simulationsspiel „Das Tal“
- 14 weitere Szenen der Reise, in `feuer` fehlt noch der Speer als Fundstück
- Ansichten Karte, Feldbuch, Quellen, Über
- Weitere Exponate und Vorschaubilder (`npm run thumbs`)
- `playwright.config.ts`, E2E-Tests, axe-Prüfung, Leistung, mobile Prüfung, `scripts/verify-sources.ts`
- Dokumentation: README, Installation, Deployment, Architektur, Inhalte, Quellen, Einschränkungen, Testbericht

## Nächste konkrete Schritte

1. Die verlangten Experimente fertigstellen (Muster siehe unten)
2. „Das Tal“ bauen: reine Rechenmaschine mit Tests und Testspielern, danach Oberfläche
3. Ansichten Karte, Feldbuch, Quellen, Über
4. Szenen und Exponate ausbauen
5. Prüfzyklen, E2E, Dokumentation, Einzeldatei-Fassung (`npm run build:single`)

### Muster für ein Experiment

1. Eintrag in `src/labor/verzeichnis.ts`
2. Reines Rechenmodell `src/labor/modelle/<id>.ts` mit Tests in `tests/unit/labor-*.test.ts`
3. `src/labor/versuche/<id>.tsx`: exportiert `text` (Aufgaben, Erklärung, Vereinfachung, Quellen) und die
   Komponente aus `<Tisch>`, `<Griffe>`, `<Steuerung>` (`src/labor/rahmen.tsx`). 3D über `useProgramm(baue)` und
   `werkbank()`, 2D über `<Flaeche>`. Aufgaben meldet `useLabor().loese(id)`. Alles muss per Tastatur gehen.

## Bekannte Probleme

- Quellenangaben: Großschreibung einzelner Titel (pompeani-2021, good-2009, liu-2020, tallet-2014, miles-1989),
  Tippfehler „Northern Iraa“ (solecki-1969), fehlende Leerzeichen (love-2012, radivojevic-2013)
- Aktuelle Zahlen in den Epochen `netz` und `silizium` noch einmal gegen Quellen prüfen
- Nicht geprüft: Reise auf dem Handy (Leiste, Fundstücke, Wischen), Baum mit Tastatur und Touch, Schubladen,
  Suchfenster, Menü, Einstellungen, Fehlergrenze, Produktionsfassung

## Testergebnisse

- `npm run content`: fehlerfrei
- `npx tsc --noEmit`: fehlerfrei
- `npx vitest run`: alle Tests bestanden (Zeit, Baum, Labormodelle, Verzeichnis der Werkstatt)
- Sichtprüfung per Browser-Automatisierung: Start, Baum, Archiv, Artikel, Reise (Desktop), sieben Experimente
