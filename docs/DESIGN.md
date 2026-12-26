# Gestaltungskonzept

## Leitidee

Feuerstein und Mikrochip bestehen aus demselben Element. Fast jedes Steinwerkzeug
enthält Silizium (als SiO₂ oder Silikat), jeder Prozessor besteht daraus. Was sich in
3,3 Millionen Jahren geändert hat, ist die **Ordnung** der Atome – und das Wissen, wie
man sie herstellt. Diese eine Beobachtung trägt die gesamte Gestaltung.

## Drei Regeln

1. **Dinge liegen auf Feuerstein, Worte stehen auf Kreide.**
   Dunkle Flächen (Feuerstein) sind Vitrinen: 3D-Objekte, Karten, Diagramme. Helle Flächen
   (Kreide, die Rinde des Feuersteins) sind Objektschilder: Texte zum Lesen.
2. **Farbe bedeutet Zeit.**
   Alle 17 Epochenfarben sind Interferenzfarben der Michel-Lévy-Tafel, berechnet aus
   `I(λ) = sin²(πΓ/λ)`. Dieselben Farben zeigt Quarz im Dünnschliff unter gekreuzten
   Polarisatoren und eine SiO₂-Schicht auf einem Siliziumwafer. Farbe wird nie als
   bloße Dekoration eingesetzt; Kategorien werden durch Zeichen unterschieden.
3. **Vom Gebrochenen zum Geordneten.**
   Die Schrift Geologica besitzt eine Achse „Sharpness“. Überschriften früher Epochen sind
   scharf wie Abschläge (SHRP 100), Überschriften der Gegenwart glatt (SHRP 0). Dieselbe
   Bewegung zeigt der Dünnschliff: unregelmäßige Körner werden zum Raster.

## Farben

| Name | Wert | Aufgabe |
| --- | --- | --- |
| Kernschatten | `#12161a` | Hintergrund hinter 3D-Szenen |
| Feuerstein | `#1b2025` | Grundfläche |
| Bruchkante | `#2a3138` | angehobene Flächen, Felder |
| Rinde | `#97a29f` | gedämpfter Text auf Feuerstein |
| Kreide | `#e4e8e5` | Objektschilder, Haupttext auf Feuerstein |
| Kreide hell | `#f2f4f2` | Eingabefelder, Tabellen auf Kreide |
| Zeit 1–17 | berechnet | siehe `src/design/interferenz.ts` |

Es gibt keine weitere Akzentfarbe. Hauptaktionen sind Umkehrungen (Kreide auf
Feuerstein oder Feuerstein auf Kreide), damit Farbe für Zeit reserviert bleibt.

## Typografie

* **Geologica** (variabel: wght, SHRP, CRSV) für Überschriften, Bedienung, Zahlen.
* **Literata** (variabel, optische Größen) für Lesetexte.
* Zeilenlänge höchstens 68 Zeichen, Satzschreibung statt Versalien.
* Lange Titel trennen an selbst festgelegten Stellen (`src/content/trennung.ts`). Nicht jeder
  Browser bringt ein deutsches Trennwörterbuch mit.

## Wiederkehrende Bausteine

* **Dünnschliff** (Startseite): Die Zeitachse als Bild. Jede Schicht ist eine Epoche;
  Körner werden nach rechts kleiner, bunter und regelmäßiger.
* **Bohrkern** (Zeitleiste): derselbe Dünnschliff als schmaler Streifen. Umschaltbar
  zwischen gestauchter und maßstäblicher Zeit.
* **Kernscheiben** (Reise): Jede Epoche ist ein Diorama auf einer Scheibe des Bohrkerns.
* **Objektschild**: Kreidefläche mit einer abgeschlagenen Ecke.
* **Regler**: eine Linie, der Griff ein kleiner Abschlag. Regler und Auswahlfelder sehen überall
  gleich aus (`src/design/base.css`), kein Browser zeichnet seine eigenen.

## Kontrastmodus und Papier

* **Kontrastmodus des Betriebssystems**: Der Browser gibt die Farben vor. Helle und dunkle
  Flächen folgen ihm, die gezeichneten Bühnen (`.bildgrund`) bleiben Feuerstein, weil 3D-Szenen
  und Karten für diesen Grund gemischt sind. Auswahl zeigt sich in der Markierungsfarbe des Systems.
* **Druck**: Bild, Text, Quellen. Leisten, Knöpfe und Eingabefelder entfallen, Kästen mit
  Rollbalken klappen auf. Ein Experiment wird so zum Arbeitsblatt, ein Artikel zum Handzettel.

## Was bewusst vermieden wird

Verlaufs-Hintergründe, Leuchteffekte ohne Lichtquelle, Kartenraster aus gleichförmigen
Kästen, Versalien-Etiketten über Überschriften, Nummerierung ohne Reihenfolge,
Bewegung ohne Anlass.
