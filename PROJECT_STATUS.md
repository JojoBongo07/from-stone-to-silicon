# Projektstatus – From Stone to Silicon

STATUS: ABGESCHLOSSEN (Fassung 1.0.0, 26. Dezember 2026)

Diese Datei ist die Übergabe an die nächste Sitzung. Wer weiterarbeitet, liest zuerst sie, dann `docs/DESIGN.md` und
`docs/ARCHITEKTUR.md`.

## Auftrag in Kürze

Browseranwendung auf Deutsch: digitales Museum, Technologiebaum, Enzyklopädie, 3D-Experimente, historische Reise und
Simulationsspiel zur Frage, wie die Menschheit vom Steinwerkzeug zum Chip kam. Verbindliche Grenzen aus dem Auftrag:
keine kostenpflichtigen Dienste, nichts öffentlich veröffentlichen, keine anderen Repositorys anfassen, keine erfundenen
Fakten oder Quellen, nichts als getestet ausgeben, was nicht getestet wurde. Branch: `claude/cool-pascal-3sgs73`, kein
Pull Request ohne Auftrag.

## Erledigt

- **Fundament**: Vite, React, TypeScript, Three.js, Zustand; Inhaltspipeline YAML → geprüft → JSON
  (`npm run content`), Router, Speicher, Suche, Kopfzeile, Einstellungen, Fehlergrenze
- **Startseite** mit Fragen als Einstieg
- **Inhalte**: 292 Einträge, 862 Verbindungen, 800 Stationen, 831 Quellen, 17 Epochen, 7 Vergleiche, 9 Pfade. Alle
  Quellen sind maschinell mit öffentlichen Verzeichnissen abgeglichen, dazu Lebensdaten, Orte, Jahreszahlen und
  Superlative (`docs/TESTBERICHT.md`)
- **Technologiebaum**: Anordnung je Epoche, Zoom, Filter, Suche, Pfade, Verbindung zwischen zwei Einträgen
- **Archiv**: Liste, Filter, Schubladen, Artikelseiten; **Karte, Feldbuch, Quellen, Über**
- **Reise**: Bohrkern, Zeitleiste, Tafel mit Weltkarte und Vergleich; alle 17 Schauplätze
- **Werkstatt**: 33 Experimente mit 131 Aufgaben; jede Aufgabe wird in `tests/e2e/werkstatt-*.spec.ts` mit echten
  Eingaben gelöst
- **Das Tal** (Simulationsspiel): 88 Fertigkeiten, 22 Bauten, 28 Ereignisse, 4 Täler, Berater, Spielstände
- **3D-Modelle** zu allen 292 Einträgen, 156 davon mit Regler, dazu Vorschaubilder (`npm run thumbs`)
- **Größen**: Telefon hochkant und quer, Tablet hochkant und quer, bis 1920 Bildpunkte; die Grenzen stehen in
  `src/app/umwelt.ts` (`SCHMAL`, `FLACH`, `KNAPP`, `GESTAPELT`) und wortgleich in den Stilen
- **Zugang**: Tastatur, Vorlesestruktur, Kontrastmodus des Betriebssystems, vergrößerte Schrift und Abstände, Druck
- **Dokumentation**: README, Installation, Deployment, Architektur, Inhalte, Gestaltung, Quellen, Einschränkungen,
  Testbericht

## Offen

Zwei Prüfungen der Endfassung sind auf Wunsch des Auftraggebers verschoben:

1. `npm run build && npm run e2e`: der vollständige Browserlauf, 250 Tests, rund 20 Minuten. Nach den letzten Änderungen
   liefen nur die Tests zu Baum, Karte, Fehlerfällen und Tal
2. Neubau aus einer sauberen Kopie: `npm ci && npm run check && npm run build`

Sonst fehlt nichts, was die Anforderungen des Auftrags verlangen. Was nur Menschen oder andere Geräte leisten können, steht in
`docs/TESTBERICHT.md` unter „Nicht geprüft“ und in `docs/EINSCHRAENKUNGEN.md`.

## Entscheidungen, die beim Auftraggeber liegen

- **Lizenz**: nicht festgelegt, `package.json` sagt `UNLICENSED`
- **Veröffentlichung**: Die Anwendung ist nirgends öffentlich. Der Weg dorthin steht in `docs/DEPLOYMENT.md`; vorher
  Lizenz, Impressum und Datenschutzhinweis klären
- **Fachlektorat** durch Menschen vor einem Einsatz in Museum oder Unterricht

## Nächste sinnvolle Schritte, falls es weitergeht

1. Safari auf Mac und iPhone, dazu zwei, drei echte Telefone durchprobieren
2. Mit Besuchern und Schulklassen testen, vor allem das Tal und die Werkstatt
3. Unterrepräsentierte Regionen ausbauen: Westafrika, Zentralasien, Südostasien, Ozeanien (`docs/INHALTE.md`)
4. Zweite Sprache: Aufbau in `docs/ARCHITEKTUR.md`, Abschnitt „Sprachen“

## Wiederaufnahme

```bash
npm ci
npm run check                    # Inhalte, ESLint, Typprüfung, Unit-Tests
npm run build && npm run e2e     # fertige Anwendung und Browsertests
npm run dev                      # Entwicklungsserver
```

### Werkzeuge zum Ansehen

- `tools/szene.html#<epoche>`: Schauplatz einzeln, mehrere Blicke `azimut,hoehe,abstand,x,y,z@sekunden`
- `tools/vitrine.html`: Exponate einzeln und als Kontaktbogen

### Muster für ein Experiment

1. Eintrag in `src/labor/verzeichnis.ts`
2. Reines Rechenmodell `src/labor/modelle/<id>.ts` mit Tests in `tests/unit/labor-*.test.ts`
3. `src/labor/versuche/<id>.tsx`: exportiert `text` (Aufgaben, Erklärung, Vereinfachung, Quellen) und die
   Komponente aus `<Tisch>`, `<Griffe>`, `<Steuerung>` (`src/labor/rahmen.tsx`). 3D über `useProgramm(baue)` und
   `werkbank()`, 2D über `<Flaeche>`. Aufgaben meldet `useLabor().loese(id)`. Alles muss per Tastatur gehen.

## Bekannte Probleme

- Ohne Grafikkarte (Software-Rendering) blockiert der Browser rund eine Sekunde beim Zurücklesen des ersten Bildes.
  Mit Grafikkarte ist das nicht zu erwarten, gemessen wurde es dort nicht

## Testergebnisse

Vollständig in `docs/TESTBERICHT.md`. Kurzfassung für den Endstand:

Unit-Tests: 306 in 38 Dateien, alle bestanden. Browsertests: letzter vollständiger Lauf 228 bestanden, 3 übersprungen,
0 fehlgeschlagen; danach Teilläufe zu den geänderten Teilen, siehe „Offen“ und `docs/TESTBERICHT.md`.
