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
- **Inhalte**: 278 Einträge, 789 Verbindungen, 737 Stationen, 702 Quellen, 17 Epochen, Vergleiche, Pfade
- **Technologiebaum**: Anordnung je Epoche, Zoom, Filter, Suche, Pfade, Verbindung zwischen zwei Einträgen
- **Archiv**: Liste, Filter, Schubladen, Artikelseiten
- **Reise**: Bohrkern, Zeitleiste, Tafel mit Weltkarte und Vergleich; alle 17 Schauplätze in
  `src/reise/szenen/` (Bauteile in `teile.ts`, Figuren und Landschaft in `src/three/`)
- **Karte, Feldbuch, Quellen, Über**: fertig, jeweils groß und auf dem Telefon angesehen
- **Werkstatt**: Rahmen, 2D-Fläche, Kurven, Werkbank und 20 Experimente: steinschlagen, steinaxt,
  materialvergleich, flaschenzug, bewaesserung, ofen, linsen, rakete, dampfmaschine, generator, elektromotor,
  verbrennungsmotor, druckpresse, stromkreis, logik, prozessor, pakete, smartphone, rohstoffe, lithografie. Damit
  sind alle im Auftrag verlangten Experimente da und alle, auf die eine Epoche verweist
- **Das Tal** (Simulationsspiel): Rechenkern `src/tal/` (88 Fertigkeiten, 22 Bauten, 28 Ereignisse, 4 Täler,
  Berater, Spielstände mit Ausfuhr und Einlesen), Oberfläche `src/ansichten/tal/`, 3D-Tal `src/tal/land/`
- **3D-Modelle** zu allen 278 Einträgen (`src/exponate/<epoche>.ts`), 142 davon mit Regler, dazu 278
  Vorschaubilder (`npm run thumbs`). Wechselnde Beschriftungen stehen als Text unter dem Modell
- **Ende-zu-Ende-Tests** (`npm run e2e`): 51 Fälle auf Rechner und Telefon, darunter Barrierefreiheit nach axe,
  Fehlerfälle und seitlicher Überlauf bei 320 bis 1920 Bildpunkten mit größter Schrift

## Offen

- Werkstatt, eigene Ergänzungen: feuer, seil, weben, bogen, uhr, fluegel, gps, neuron, sprachmodell, impfung, schrift, telegraf. Am Ende müssen alle `labor:`-Verweise in den
  Inhalten existieren oder entfernt werden:
  `LABOR_VOLLSTAENDIG=1 npx vitest run tests/unit/labor-verzeichnis.test.ts`
- In der Szene `feuer` fehlt noch der Speer als Fundstück
- Zweiter und dritter Prüfdurchgang: offene Punkte unter „Bekannte Probleme“, Inhalte noch einmal gegen Quellen
- Dokumentation: README, Installation, Deployment, Architektur, Inhalte, Quellen, Einschränkungen, Testbericht

## Nächste konkrete Schritte

1. Eigene Experimente bauen, danach übrige `labor:`-Verweise umhängen oder entfernen
2. Inhaltliche Nachprüfung (Zahlen in `netz` und `silizium`, Hinweise der 3D-Modelle), zweiter Prüfdurchgang
3. Dokumentation, Codeformat mit Prettier, Einzeldatei-Fassung (`npm run build:single`), Abschluss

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

- Quellenangaben: Großschreibung einzelner Titel (pompeani-2021, good-2009, liu-2020, tallet-2014, miles-1989),
  Tippfehler „Northern Iraa“ (solecki-1969), fehlende Leerzeichen (love-2012, radivojevic-2013)
- Aktuelle Zahlen in den Epochen `netz` und `silizium` noch einmal gegen Quellen prüfen
- Nicht geprüft: Reise mit Wischen und Mausrad, Baum mit zwei Fingern, Kantenzettel im Baum, Tal im Selbstlauf (▷)
  und mit Tastatur, Einzeldatei-Fassung
- Ohne Grafikkarte (Software-Rendering) blockiert der Browser rund eine Sekunde beim Zurücklesen des ersten Bildes.
  Das liegt nicht an der Anwendung; mit Grafikkarte entfällt es

## Testergebnisse

- `npm run content`: fehlerfrei
- `npx tsc --noEmit`: fehlerfrei
- `npx vitest run`: 173 Tests in 19 Dateien bestanden
- `npx playwright test`: 100 von 102 Läufen bestanden, einer absichtlich übersprungen, einer (Überlauf der Werkstatt
  bei 320 Bildpunkten und größter Schrift) danach behoben und mit eigenem Skript über 26 Ansichten nachgeprüft
- Produktionsbau: 0,8 s; Startpaket rund 165 KB gepackt ohne Schriften, 3D erst bei Bedarf
- Eigene Bauzeit (Entwicklungsserver, Güte „hoch“): Szenen 77 bis 303 ms, 3D-Modelle im Median 16 ms, längstes 410 ms
- Das Tal über die Oberfläche gespielt: Desktop 24 und Telefon 14 Schritte mit Rat, Ideen, Bauten und
  Ereignissen, danach Spielstand ausgeführt, eingelesen und gelöscht; kaputte Datei wird abgewiesen. Alle vier
  Täler in früher und später Zeit angesehen, Tag und Nacht in mittlerer Qualität. Berater durch alle Täler
  gerechnet (12 Zufallswerte je Tal): Chip im Mittel nach 135 bis 149 Generationen, keine Gemeinschaft erlischt
- Alle 17 Schauplätze in der echten Reise-Ansicht bei 1440 × 900 und 390 × 844 angesehen, ohne Fehler in der
  Konsole. Höchste Last: Highland Park mit rund 360 Zeichenaufrufen und 660 000 Dreiecken
- `npm run sources:verify`: 693 von 693 Quellen ohne Beanstandung (danach neun dazugekommen, einzeln geprüft)
- Sichtprüfung per Browser-Automatisierung: Start, Baum, Archiv, Artikel, Reise (Desktop), 20 Experimente.
  Mit echten Klicks durchgespielt sind alle Aufgaben von bewaesserung, materialvergleich, pakete, ofen, linsen und rakete sowie schneide und
  vergleich im Steinbeil. Noch nicht über die Oberfläche gelöst: generator, elektromotor, dampfmaschine,
  druckpresse (satz, auflage), stromkreis (reihe), logik, prozessor (zaehler, malnehmen), smartphone (akku),
  rohstoffe (weg), steinaxt (stiel). Die Rechenmodelle dahinter sind getestet
