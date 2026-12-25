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
- **Inhalte**: 278 Einträge, 789 Verbindungen, 737 Stationen, 693 Quellen, 17 Epochen, Vergleiche, Pfade
- **Technologiebaum**: Anordnung je Epoche, Zoom, Filter, Suche, Pfade, Verbindung zwischen zwei Einträgen
- **Archiv**: Liste, Filter, Schubladen, Artikelseiten
- **Reise**: Bohrkern, Zeitleiste, Tafel mit Weltkarte und Vergleich; Szenen `schlag`, `feuer`, `saat`
- **Werkstatt**: Rahmen, 2D-Fläche, Kurven, Werkbank und 16 Experimente: steinschlagen, steinaxt,
  materialvergleich, flaschenzug, bewaesserung, dampfmaschine, generator, elektromotor, verbrennungsmotor,
  druckpresse, stromkreis, logik, prozessor, smartphone, rohstoffe, lithografie. Damit sind alle im Auftrag
  verlangten Experimente da
- **Das Tal** (Simulationsspiel): Rechenkern `src/tal/` (88 Fertigkeiten, 22 Bauten, 28 Ereignisse, 4 Täler,
  Berater, Spielstände mit Ausfuhr und Einlesen), Oberfläche `src/ansichten/tal/`, 3D-Tal `src/tal/land/`
- 11 Exponate mit Vorschaubildern

## Offen

- Werkstatt, eigene Ergänzungen: feuer, seil, weben, bogen, ofen, linsen, uhr, fluegel, umlaufbahn, pakete,
  gps, neuron, sprachmodell, impfung, schrift, telegraf. Am Ende müssen alle `labor:`-Verweise in den
  Inhalten existieren oder entfernt werden:
  `LABOR_VOLLSTAENDIG=1 npx vitest run tests/unit/labor-verzeichnis.test.ts`
- 14 weitere Szenen der Reise, in `feuer` fehlt noch der Speer als Fundstück
- Ansichten Karte, Feldbuch, Quellen, Über
- Weitere Exponate und Vorschaubilder (`npm run thumbs`)
- `playwright.config.ts`, E2E-Tests, axe-Prüfung, Leistung, mobile Prüfung, `scripts/verify-sources.ts`
- Dokumentation: README, Installation, Deployment, Architektur, Inhalte, Quellen, Einschränkungen, Testbericht

## Nächste konkrete Schritte

1. Ansichten Karte, Feldbuch (mit Liste der Täler über `taeler()`), Quellen, Über; in `src/app/App.tsx` eintragen
2. Szenen der Reise, danach eigene Experimente und Exponate
3. Prüfzyklen, E2E, Dokumentation, Einzeldatei-Fassung (`npm run build:single`)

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
- `npx vitest run`: 131 Tests in 13 Dateien bestanden
- Das Tal über die Oberfläche gespielt: Desktop 24 und Telefon 14 Schritte mit Rat, Ideen, Bauten und
  Ereignissen, danach Spielstand ausgeführt, eingelesen und gelöscht; kaputte Datei wird abgewiesen. Alle vier
  Täler in früher und später Zeit angesehen, Tag und Nacht in mittlerer Qualität. Berater durch alle Täler
  gerechnet (12 Zufallswerte je Tal): Chip im Mittel nach 135 bis 149 Generationen, keine Gemeinschaft erlischt
- Sichtprüfung per Browser-Automatisierung: Start, Baum, Archiv, Artikel, Reise (Desktop), 16 Experimente.
  Mit echten Klicks durchgespielt sind alle Aufgaben von bewaesserung und materialvergleich sowie schneide und
  vergleich im Steinbeil. Noch nicht über die Oberfläche gelöst: generator, elektromotor, dampfmaschine,
  druckpresse (satz, auflage), stromkreis (reihe), logik, prozessor (zaehler, malnehmen), smartphone (akku),
  rohstoffe (weg), steinaxt (stiel). Die Rechenmodelle dahinter sind getestet
