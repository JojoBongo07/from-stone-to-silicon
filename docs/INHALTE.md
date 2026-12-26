# Inhalte pflegen

Alle Fachtexte liegen als YAML in `content/`. Nach jeder Änderung prüft `npm run content`, ob alles zusammenpasst, und
nennt bei Fehlern Datei, Eintrag und Feld.

## Grundsätze

- **Nichts ohne Beleg.** Jeder Eintrag nennt mindestens zwei Quellen, jede Quelle eine DOI, ISBN oder Adresse.
- **Unsicherheit steht im Text.** `umstritten: true` markiert Datierungen, über die gestritten wird; `debatte` erklärt,
  worum es geht. Unbekannte Erfinder bleiben unbekannt, `personen` bleibt dann leer.
- **Regionen gleichrangig.** Eine eigenständige Erfindung an einem zweiten Ort ist eine weitere Station der Art
  `erfindung`, keine `verbreitung`.
- **Ton:** kurze Sätze, konkrete Dinge, keine Wertungen wie „revolutionär“. Zahlen nur, wenn die Quelle sie hergibt.

## Einen Eintrag anlegen

In die Datei der passenden Epoche unter `content/tech/`:

```yaml
- id: beispiel-spindel            # Kleinbuchstaben, Ziffern, Bindestriche; Teil der Adresse
  epoche: saat
  kategorie: textil               # siehe content/vokabular.yaml
  art: erfindung                  # erfindung, entdeckung, weiterentwicklung, verbreitung, skalierung
  gewicht: 1                      # 3 Schlüsseltechnologie, 2 wichtig, 1 ergänzend
  jahr: -6000                     # negativ = v. Chr.
  genauigkeit: circa              # genau, circa, spanne (dann auch bis:)
  name: Beispielspindel
  auch: [Wirtel]                  # weitere Suchwörter
  kurz: Ein Satz, der neugierig macht, höchstens 210 Zeichen.
  materialien: [Holz, Ton]
  problem: Was konnte man vorher nicht?
  funktion: Warum geht es so?
  herstellung: Wie macht man es?
  wirkung: Was hat sich geändert, im Guten wie im Schlechten?
  besonders: Etwas, das man weitererzählt.
  stationen:                      # zeitlich geordnet, mindestens eine
    - jahr: -6000
      art: erfindung
      ort: Çatalhöyük, Türkei
      region: westasien
      lat: 37.67
      lon: 32.83
      text: Was hier geschah, in einem Satz.
  links:                          # Voraussetzungen, immer von älter nach jünger
    - von: schnur
      typ: technisch              # technisch, historisch, plausibel, parallel
      text: Warum die Verbindung besteht, in einem Satz.
  quellen: [barber-1991, bender-2021]
```

Der Bau weist ab: unbekannte Kennungen, Voraussetzungen, die jünger sind oder in einer späteren Epoche liegen, Kreise,
doppelte Verbindungen, Stationen ohne Koordinaten oder in falscher Reihenfolge.

**Jahreszahlen.** Angegeben wird das Kalenderjahr. Ab 15 000 v. Chr. zeigt die Anwendung „vor … Jahren“. Bei Funden,
die älter als 35 000 Jahre sind, steht im Feld das Alter mit Minuszeichen (`-3300000`).

**Verbindungen.** `technisch` heißt: ohne das eine geht das andere nicht. `historisch`: Der Einfluss ist belegt.
`plausibel`: naheliegend, aber nicht gesichert. `parallel`: unabhängig entstanden, ohne Richtung.

**YAML.** Ein Doppelpunkt mit Leerzeichen mitten im Text braucht Anführungszeichen oder die gefaltete Form (`>-`).

## Eine Quelle anlegen

In eine Datei unter `content/quellen/`:

```yaml
- id: arranz-2018
  typ: artikel                    # artikel, buch, museum, institution, nachschlagewerk, patent, primaer
  autoren: "Arranz-Otaegui, A.; Gonzalez Carretero, L.; Ramsey, M. N. u. a."
  jahr: 2018
  titel: "Archaeobotanical evidence reveals the origins of bread 14,400 years ago in northeastern Jordan"
  in: "Proceedings of the National Academy of Sciences 115(31), 7925-7930"
  doi: 10.1073/pnas.1801071115
```

`npm run sources:verify` gleicht neue Quellen mit Crossref, DataCite, Open Library oder der Seite selbst ab und schreibt
das Ergebnis nach `docs/quellenpruefung.json`. Danach `npm run sources:list` für das Quellenverzeichnis.

## Modell und Vorschaubild

Zu jedem Eintrag gehört ein 3D-Modell im Objekt `exponate` der Datei `src/exponate/<epoche>.ts`, unter der Kennung des
Eintrags:

```ts
  'beispiel-spindel': () => {
    const b = new Bau();
    b.nimm(zyl(0.03, 0.04, 1.6), stoff('holz', { farbe: '#8a6a45' }), [0, 0.8, 0]);
    const wirtel: P2[] = [
      [0, 0],
      [0.3, 0.02],
      [0.26, 0.12],
      [0, 0.14],
    ];
    b.nimm(dreh(wirtel, 40), stoff('ton', { farbe: '#b0744c' }), [0, 0.3, 0]);
    return { gruppe: b.fertig(), blick: [1, 0.5, 1.4], hinweis: 'Was das Modell vereinfacht.' };
  },
```

`Bau` sammelt Geometrien und verschmilzt sie je Stoff. Maße sind frei, die Vitrine passt jedes Modell ein. Mit `regler`
bekommt es einen Schieber, mit `takt` eine Bewegung (`src/exponate/index.ts` beschreibt alle Felder).

`npm run thumbs -- <id>` rendert das Vorschaubild. Zum Ansehen beim Bauen dient `tools/vitrine.html` auf dem
Entwicklungsserver. Fehlt ein Modell, steht an seiner Stelle ein kurzer Hinweis.

## Epochen, Pfade, Vergleiche

- `content/epochen.yaml`: Zeitraum, Erzählung, Fundstücke, Einwand gegen die eigene Erzählung, Farbe (`gamma`, der
  Gangunterschied in Nanometern, siehe [Gestaltung](DESIGN.md)). Der Schauplatz steht in
  `src/reise/szenen/<epoche>.ts`; die Marken der Fundstücke stehen dort unter `punkte`. Nach Änderungen rendert
  `npm run stills -- <epoche>` das Standbild neu, das beim Laden und ohne 3D-Grafik zu sehen ist.
- `content/pfade.yaml`: geführte Wege durch den Baum mit mindestens vier Schritten.
- `content/vergleiche.yaml`: zwei Techniken im Vergleich, mit Zahlen für Balken, wo es sie gibt.

## Ein Experiment ergänzen

1. Rechenmodell als reine Funktionen in `src/labor/modelle/<id>.ts`, Test gegen einen bekannten Wert in
   `tests/unit/labor-<id>.test.ts`.
2. Modul `src/labor/versuche/<id>.tsx`: exportiert `text` (Aufgaben, Erklärung, Vereinfachung, Quellen) und die
   Komponente aus `<Tisch>`, `<Griffe>` und `<Steuerung>`.
3. Eintrag in `src/labor/verzeichnis.ts`; Verweise über `labor: <id>` in den Einträgen.
4. Alles muss mit Tastatur gehen. Was vereinfacht ist, steht unter „Was das Modell vereinfacht“.
5. Jede Aufgabe in `tests/e2e/werkstatt-*.spec.ts` einmal mit echten Eingaben lösen.

## Inhalte des Spiels

Fertigkeiten und Bauten stehen in `src/tal/koennen.ts`, Ereignisse in `src/tal/ereignisse.ts`, alle Texte in
`src/tal/texte/`. Jede Fertigkeit verweist auf einen Eintrag im Archiv, jedes Ereignis auf ein belegtes Gegenstück aus
der Geschichte. `npm test` prüft, ob zu jeder Kennung ein Text da ist und ob sich alle vier Täler noch bis zum Chip
führen lassen.
