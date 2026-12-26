# From Stone to Silicon

**Die Geschichte menschlicher Innovation** als Anwendung im Browser: digitales Museum, Technologiebaum,
Enzyklopädie, Werkstatt und Simulationsspiel in einem.

Die Leitfrage: Wie hat es die Menschheit geschafft, von einfachen Steinwerkzeugen bis zu Smartphones, Raumfahrt und
künstlicher Intelligenz zu gelangen? Feuerstein und Mikrochip bestehen aus demselben Element. Was sich in
3,3 Millionen Jahren geändert hat, ist das Wissen, wie man seine Atome ordnet.

<p>
  <img src="docs/bilder/reise.webp" width="49%" alt="Reise: der Schauplatz Uruk als drehbares 3D-Modell mit Zeitleiste">
  <img src="docs/bilder/baum.webp" width="49%" alt="Baum: die Vorläufer des Smartphones, nach Zeit und Bereich geordnet">
  <img src="docs/bilder/werkstatt.webp" width="49%" alt="Werkstatt: Newcomens Dampfmaschine mit Messwerten und Druckkurve">
  <img src="docs/bilder/tal.webp" width="49%" alt="Das Tal: Siedlung am Fluss in der 96. Generation">
</p>

## Was drin ist

| Bereich | Inhalt |
| --- | --- |
| **Reise** | 17 Epochen als drehbare 3D-Schauplätze mit Fundstücken, Weltkarte der gleichen Zeit und Vergleichen. Die Zeitleiste zeigt gestauchte und maßstäbliche Zeit |
| **Baum** | 292 Technologien und 862 begründete Verbindungen, frei zoombar, mit Suche, Filtern, neun geführten Pfaden und dem Weg zwischen zwei beliebigen Einträgen |
| **Archiv** | Zu jeder Technologie ein Artikel mit Problem, Funktionsweise, Herstellung, Wirkung, Debatten, Stationen, Quellen und 3D-Modell |
| **Werkstatt** | 33 Experimente mit 131 Aufgaben, vom Steinschlagen über Dampfmaschine, Generator und Prozessor bis zum Smartphone |
| **Das Tal** | Simulationsspiel: Zwölf Hände, vier Täler, Wissen, das nur in Menschen lebt und wieder verloren gehen kann |
| **Karte** | 788 Stationen auf einer flächentreuen Weltkarte, durch die Zeit abspielbar |
| **Feldbuch** | Fortschritt, Notizen und Merkliste, als Datei sicherbar |
| **Quellen** | 831 Quellen, jede mit einem öffentlichen Verzeichnis oder ihrer Seite abgeglichen |

Alles läuft im Browser: kein Server, kein Konto, keine kostenpflichtigen Dienste, keine Aufzeichnung von Besuchen.

## Schnellstart

Gebraucht wird [Node.js](https://nodejs.org) ab Version 22.18.

```bash
npm ci          # Abhängigkeiten installieren
npm run dev     # Entwicklungsserver, Adresse steht in der Ausgabe
npm run build   # fertige Anwendung in dist/
npm run preview # dist/ lokal ansehen
```

Ohne Server geht es auch: `npm run build:single` erzeugt `dist-single/index.html`, eine einzelne Datei, die per
Doppelklick und ohne Internet läuft.

## Dokumentation

- [Installation](docs/INSTALLATION.md): Voraussetzungen, Befehle, Tests, häufige Stolpersteine
- [Deployment](docs/DEPLOYMENT.md): Auslieferung als statische Dateien, Zwischenspeicher, Sicherheitskopfzeilen
- [Architektur](docs/ARCHITEKTUR.md): Aufbau des Codes, Datenfluss, 3D, Größen, Sprachen
- [Inhalte](docs/INHALTE.md): Einträge, Quellen, Experimente und Spielinhalte ergänzen
- [Gestaltung](docs/DESIGN.md): Leitidee, Farben, Schrift, Bausteine
- [Quellenverzeichnis](docs/QUELLEN.md): alle Quellen und was sie belegen
- [Einschränkungen](docs/EINSCHRAENKUNGEN.md): was die Anwendung nicht kann oder vereinfacht
- [Testbericht](docs/TESTBERICHT.md): was geprüft wurde, womit und mit welchem Ergebnis

## Bestandteile Dritter

React, Three.js, Zustand, d3-geo und topojson-client (MIT und ISC), die Schriften Geologica und Literata
(SIL Open Font License) und die Küstenlinien von [Natural Earth](https://www.naturalearthdata.com) (gemeinfrei). Alle
3D-Modelle, Bilder, Geräusche und Texte sind für dieses Projekt entstanden. Eine Lizenz für das Projekt selbst ist
noch nicht festgelegt.
