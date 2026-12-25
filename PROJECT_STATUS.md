# Projektstatus – From Stone to Silicon

STATUS: IN ARBEIT

Diese Datei ist die Übergabe an die nächste Sitzung. Wer hier weiterarbeitet, liest zuerst
diese Datei, dann `docs/DESIGN.md`, dann den Abschnitt „Nächste konkrete Schritte“.

## Auftrag in Kürze

Browseranwendung auf Deutsch: digitales Museum, Technologiebaum, Enzyklopädie, 3D-Experimente,
historische Reise und Simulationsspiel zur Frage, wie die Menschheit vom Steinwerkzeug zum Chip kam.
Verbindliche Grenzen aus dem Auftrag: keine kostenpflichtigen Dienste, nichts öffentlich
veröffentlichen, keine anderen Repositorys anfassen, keine erfundenen Fakten oder Quellen,
nichts als getestet ausgeben, was nicht getestet wurde.

## Erledigt

- Technisches Fundament: Vite, React, TypeScript, Three.js, Zustand, Vitest, Playwright, ESLint
- Gestaltungskonzept (`docs/DESIGN.md`), physikalisch berechnete Epochenfarben (`src/design/interferenz.ts`)
- Inhaltspipeline: YAML in `content/` → geprüft durch `scripts/lib-content.ts` → JSON in `src/generated/`
- Kernmodule: Zeitrechnung, Graph, Suche, Router, Speicher, Feldbuch
- Erste Quellen (121 über Crossref geprüfte Fachtitel) und erste Einträge

## Nächste konkrete Schritte

1. Inhalte der ersten fünf Epochen fertigstellen, `npm run content` fehlerfrei bekommen
2. Anwendungsrahmen (Navigation, Suche, Start) und vertikalen Schnitt bauen
3. Kritisch prüfen (Screenshots), dann skalieren

## Bekannte Probleme

- Noch keine lauffähige Oberfläche

## Testergebnisse

- Noch keine Tests ausgeführt
