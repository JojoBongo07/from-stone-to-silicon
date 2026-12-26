# Architektur

## Überblick

```
content/*.yaml ──► scripts/build-content.ts ──► src/generated/de/*.json ──┐
 redaktionelle       prüft Schema, Verweise,      Kern sofort,             │
 Quelltexte          Zeitfolge, Kreise            Rest bei Bedarf          ▼
                                                                    src/content/data.ts
                                                                           │
  src/core      Router, Suche, Graph, Zeit, Speicher  ────────────────────►│
  src/three     Bühne, Stoffe, Geometriebaukasten                          │
                                                                           ▼
                               src/ansichten/<bereich>   eine Ansicht je Bereich, einzeln geladen
                               src/labor/versuche        ein Modul je Experiment, einzeln geladen
                               src/tal                   Rechenkern des Spiels, ohne Oberfläche
```

React 19 und TypeScript zeichnen die Oberfläche, Vite baut, Three.js rendert. Es gibt keinen Server. Vier Grundsätze:

1. **Rechnen und Zeigen sind getrennt.** Das Spiel (`src/tal/maschine.ts`), jedes Experiment
   (`src/labor/modelle/`), Graph, Suche und Zeitrechnung sind reine Funktionen ohne DOM und haben eigene Tests.
2. **Inhalte sind Daten.** Kein Fachtext der Einträge steht im Code. Fehlerhafte Inhalte brechen den Bau ab.
3. **Alles Schwere kommt nach.** Die Startseite braucht rund 340 kB. Three.js, Artikel, Schauplätze, 3D-Modelle und
   Experimente werden erst geladen, wenn jemand sie öffnet.
4. **Die Adresse ist der Zustand.** Filter, Pfad, Jahr und gewählter Eintrag stehen hinter dem `#`. Jede Ansicht lässt
   sich verlinken, und „Zurück“ funktioniert.

## Verzeichnisse

| Ort | Aufgabe |
| --- | --- |
| `content/` | Redaktionelle Inhalte: `tech/` (Einträge je Epoche), `quellen/`, Epochen, Pfade, Vergleiche, Vokabular |
| `scripts/` | Inhalte bauen, Quellen abgleichen, Quellenliste, Vorschaubilder |
| `src/app/` | Rahmen: Kopfzeile, Suche, Einstellungen, Fehlergrenze, Medienabfragen (`umwelt.ts`) |
| `src/core/` | Router, Speicher, Feldbuch, Sicherung, Graph, Suche, Zeitrechnung, Klang |
| `src/content/` | Schema (nur beim Bauen), Typen, Vokabular, Zugriff auf die gebauten Daten |
| `src/ansichten/` | Start, Reise, Baum, Archiv, Werkstatt, Tal, Karte, Feldbuch, Quellen, Über |
| `src/labor/` | Rahmen der Experimente, Verzeichnis, `modelle/` (Physik), `versuche/` (Oberfläche und 3D) |
| `src/tal/` | Das Spiel: Regeln, Welten, Fertigkeiten, Ereignisse, Berater, Spielstände, Texte, `land/` (3D) |
| `src/reise/szenen/` | 17 Schauplätze |
| `src/exponate/` | 292 Modelle, nach Epoche gebündelt |
| `src/three/` | Bühne, Vitrine, Werkbank, Stoffe, Geometrie-, Stein-, Pflanzen-, Tier- und Figurenbaukasten |
| `src/karte/`, `src/duennschliff/` | Weltkarte und Dünnschliff, von mehreren Ansichten benutzt |
| `src/design/` | Farb- und Maßtokens, Schriften, Berechnung der Interferenzfarben |
| `src/ui/`, `src/i18n/` | Bedienelemente, Oberflächentexte |
| `tools/` | Seiten zum Ansehen einzelner Modelle und Schauplätze |

## Inhalte

`npm run content` liest alle YAML-Dateien, prüft sie mit Zod gegen `src/content/schema.ts` und danach untereinander:
unbekannte oder doppelte Kennungen, Voraussetzungen, die jünger sind als ihre Folge, Kreise im Graphen, Stationen ohne
Koordinaten, Quellen ohne DOI, ISBN oder Adresse. Heraus kommen kleine Pakete: `core.json` (Epochen, Kurzfassung aller
Einträge, Kanten), je Epoche eine Datei mit den Artikeln, dazu Kartenpunkte, Suchwörter und Quellen.

`TechGraph` (`src/core/graph.ts`) berechnet daraus Vorläufer, Folgen und Wege. Kanten haben eine von vier Arten:
technisch, historisch, plausibel, parallel. Parallele zählen nie zur Abstammung.

## Der Baum

`anordnung.ts` legt jeden Eintrag nach Jahr auf eine gedehnte Zeitachse und sortiert senkrecht so, dass Kanten kurz
bleiben. `zeichnung.ts` zeichnet auf ein 2D-Canvas nur, was sichtbar ist, und nur bei Änderungen; je nach Zoom
wechselt die Darstellung vom Punkt über Name bis zum Bild. Ein Test ordnet 2000 Knoten mit 6000 Kanten in weniger als
zwei Sekunden an. `Baum.tsx` hält Adresse und Zustand, `Tafeln.tsx` die Tafeln daneben, `zeiger.ts` Ziehen, Zoomen und
Antippen. Ohne Maus gehen Pfeiltasten von Eintrag zu Eintrag, jeder Schritt wird angesagt, und die Tafel nennt alle
Verbindungen als Knöpfe.

## 3D

- **`Buehne`** (`src/three/buehne.ts`) hält Canvas, Renderer und Zeichenschleife. Sie zeichnet nur auf Bedarf, pausiert
  außerhalb des Sichtbereichs, übersetzt Grafikprogramme vor dem ersten Bild, senkt bei langsamen Geräten die Auflösung
  und stellt sich nach einem Verlust des Grafikkontexts wieder her. Ohne WebGL 2 liefert sie `null`, und die Ansicht
  zeigt einen Hinweis.
- **Stoffe** (`stoff.ts`) sind prozedural: Holz, Stein, Metall, Leder oder Glut entstehen im Shader aus Rauschen. Es
  gibt keine Texturdateien und keine geladenen Modelle.
- **Bausteine** (`kit.ts`, `stein.ts`, `natur.ts`, `figuren.ts`, …) liefern Geometrien, aus denen Modelle in wenigen
  Zeilen zusammengesetzt und zu wenigen Zeichenaufrufen verschmolzen werden.
- **Vitrine** zeigt ein einzelnes Modell, **Werkbank** trägt ein Experiment, die Schauplätze nutzen `src/reise/`.
- **Beim Drucken** legt die Bühne eine Kopie des aktuellen Bildes neben das Canvas, denn ein WebGL-Bild ist nach dem
  Zeigen verloren. Die allgemeinen Druckregeln stehen in `src/design/druck.css`, die einer Ansicht am Ende ihrer
  Stildatei.

## Experimente

Ein Experiment besteht aus drei Teilen: dem Eintrag in `src/labor/verzeichnis.ts`, einem reinen Modell in
`src/labor/modelle/` und dem Modul in `src/labor/versuche/`. Das Modul füllt drei Plätze des gemeinsamen Rahmens:
`<Tisch>` (Bild), `<Griffe>` (die wichtigsten Handlungen) und `<Steuerung>` (alles Weitere). `useLabor().loese(id)`
meldet eine gelöste Aufgabe ans Feldbuch.

## Das Tal

Der Zustand einer Partie ist ein einfaches, speicherbares Objekt (`Zustand` in `src/tal/typen.ts`).
`runde(zustand, plan)` rechnet eine Generation weiter, `entscheide(zustand, wahl)` beantwortet ein Ereignis. Zufall
kommt aus einem Würfel im Zustand: Gleiche Entscheidungen führen immer zur gleichen Geschichte. `rat.ts` ist der
Berater im Spiel und zugleich der Testspieler, mit dem die Balance geprüft wird. `auskunft.ts` übersetzt den Zustand in
das, was die Oberfläche zeigen muss: Vorausschau, Engpässe, Hinweise.

## Speichern

Unter `stein-silizium:` liegen im lokalen Speicher das Feldbuch, ein Verzeichnis der Täler und je Tal ein Eintrag.
`src/core/persist.ts` weicht auf den Arbeitsspeicher aus, wenn der Browser das Speichern sperrt, und die Anwendung sagt
es. Fremde Daten, auch eigene alte, laufen immer durch eine Prüfung (`pruefeFeldbuch`, `pruefe`), die nur Gültiges
übernimmt. Beide Formate tragen eine Versionsnummer.

## Größen

Vier Medienabfragen in `src/app/umwelt.ts` bestimmen das Layout und stehen wortgleich in den Stilen:

| Name | Gemeint | Aufbau |
| --- | --- | --- |
| `SCHMAL` | Telefon hochkant | eine Spalte, Navigation unten |
| `FLACH` | Telefon quer, niedriges Fenster | Bühne und Text nebeneinander, Navigation im Kopf |
| `KNAPP` | beides | Karteikarten statt nebeneinander liegender Tafeln |
| `GESTAPELT` | Telefon oder Tablet hochkant | Bühne oben, Text darunter |

Was von der Breite eines Teils abhängt und nicht vom Fenster, regeln Container-Abfragen.

## Unterschiede zwischen Browsern

- **Trennung.** `src/content/trennung.ts` legt fest, wo lange Titelwörter brechen dürfen. Ohne die Tabelle ragen sie
  in Browsern ohne deutsches Trennwörterbuch aus ihrer Spalte. Ein Test verlangt für jedes neue lange Wort einen
  Eintrag.
- **Shader.** `src/duennschliff/shader.ts` verlangt ausdrücklich `highp` für ganze Zahlen. Die Vorgabe ist `mediump`,
  das sind auf vielen Telefonen 16 Bit, und der Zufall der Körner braucht 32.
- **Regler und Auswahlfelder** gestaltet `src/design/base.css`, Bildlaufleisten und Menüs folgen dem `color-scheme` der
  Fläche.

## Sprachen

Deutsch ist die einzige vorhandene Sprache, der Weg für weitere ist gebaut:

- Oberfläche: `src/i18n/de.ts` für den Rahmen; Texte einzelner Ansichten in deren `texte.ts` über
  `mehrsprachig({ de: { … } })`. Fehlt eine Sprache, gilt Deutsch.
- Inhalte: `content/sprachen/<kürzel>/` mit derselben Struktur und nur den übersetzten Feldern. `npm run content` baut
  dafür einen eigenen Satz Dateien.
- Texte der Experimente stehen in ihren Modulen als eigenes Objekt `text`, Texte des Spiels in `src/tal/texte/`.

## Barrierefreiheit

Jede Ansicht ist mit Tastatur bedienbar. Nach einem Seitenwechsel springt der Fokus in den Inhalt. Canvas-Flächen
haben eine Beschreibung und daneben gleichwertige Bedienelemente. Kategorien unterscheiden sich durch Zeichen, nie
allein durch Farbe. Alle Epochenfarben erreichen auf beiden Hintergründen mindestens 4,5 : 1. Bewegung lässt sich
abschalten, die Schriftgröße in vier Stufen wählen. Im Kontrastmodus des Betriebssystems übernehmen die Flächen dessen
Farben (`forced-colors` in `src/design/tokens.css`).

## Tests

| Ebene | Ort | Was sie sichern |
| --- | --- | --- |
| Inhalte | `scripts/lib-content.ts` | Schema, Verweise, Zeitfolge, Quellenangaben; bei jedem Bau |
| Rechenkerne | `tests/unit/` | Physik der Experimente gegen bekannte Werte, Regeln und Balance des Spiels, Graph, Zeit, Speicher |
| Browser | `tests/e2e/` | Ansichten, Suche, Speichern, jede Aufgabe jedes Experiments, eine lange Partie, Barrierefreiheit, Fehlerfälle, Größen von 320 bis 1920 Bildpunkten |

Ergebnisse stehen im [Testbericht](TESTBERICHT.md).
