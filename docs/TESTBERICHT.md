# Testbericht

Stand: Fassung 1.0.0, 26. Dezember 2026. Alle Angaben stammen aus Läufen in der Entwicklungsumgebung: Linux, vier
Kerne, keine Grafikkarte, Node 22.24, Chromium 159 über Playwright 1.63. Was nicht geprüft wurde, steht am Ende.

## Ergebnis auf einen Blick

| Prüfung | Umfang | Ergebnis |
| --- | --- | --- |
| Inhalte (`npm run content`) | 292 Einträge, 862 Verbindungen, 800 Stationen: Schema, Verweise, Zeitfolge, Kreise | ohne Beanstandung |
| Quellen (`npm run sources:verify`) | 831 Quellen gegen Crossref, DataCite, Open Library oder ihre eigene Seite | alle 831 stimmen überein |
| Unit-Tests (`npx vitest run`) | 312 Tests in 39 Dateien | alle bestanden |
| Browsertests (`npm run e2e`) | 250 Tests in 19 Dateien | letzter vollständiger Lauf: 228 bestanden, 3 übersprungen, 0 fehlgeschlagen. **Ein vollständiger Lauf der Endfassung steht noch aus** |
| ESLint, TypeScript, Prettier | gesamtes Projekt | ohne Meldung |
| Abhängigkeiten (`npm audit --omit=dev`) | alles, was ausgeliefert wird | keine bekannte Lücke |
| Sauberer Neubau | Kopie ohne `node_modules` und ohne gebaute Dateien: `npm ci`, `npm run check`, `npm run build` | für die Endfassung noch offen |

Der letzte vollständige Browserlauf (231 Tests) lag vor den letzten Änderungen an Baum, Adressen, Tal und zwei
Experimenten. Danach liefen nur die Tests dazu: Baum, Karte und Fehlerfälle mit 26 bestandenen, das Tal mit 20 von 21.
Der eine fand einen Fehler in der neuen Ereigniskarte; nach der Korrektur bestanden er und acht verwandte Tests. Nachzuholen
ist `npm run e2e` (rund 20 Minuten). Was die Fenstergröße selbst setzt, überspringt die Reihe im Telefondurchgang.

## Was die Unit-Tests sichern

- **Physik und Rechenmodelle** der Experimente gegen bekannte Werte, zum Beispiel Kreis- und Fluchtgeschwindigkeit, das
  Nachgehen einer Pariser Uhr in Cayenne, das Gleichgewicht zwischen Eisenoxid und Eisen, die Sendetempi auf dem
  Atlantikkabel. Jede Aufgabe hat einen Text und eine Stelle, die sie löst.
- **Das Tal**: Rechnung einer Runde, gleiche Entscheidungen führen zur gleichen Geschichte, Zufallsspieler bleiben in
  sinnvollen Grenzen, der Weg zum Chip geht in allen vier Tälern auf, Texte und Hinweise sind vollständig und passen zur
  Landschaft.
- **Baum, Karte, Zeit**: Anordnung von 2000 Einträgen in unter zwei Sekunden, Wege im Graphen, gestauchte Zeitskala,
  Kartenprojektion und Datumsgrenze.
- **Speicher**: beschädigte, fremde und veraltete Stände werden abgewiesen oder repariert.
- **Dokumentation**: Die Zahlen in README, Architektur und Einschränkungen stimmen mit den Inhalten überein.

## Was die Browsertests tun

Sie bedienen die fertig gebaute Anwendung mit Mausklicks, Tasten und Fingern, auf einem Rechner (1280 × 800) und einem
nachgebildeten Telefon (Pixel 7).

- Jede der 131 Aufgaben der Werkstatt wird mit diesen Eingaben gelöst, Flaschenzug und Webstuhl auch allein mit der
  Tastatur.
- Jeder der 292 Einträge öffnet einen vollständigen Artikel, alle 17 Schauplätze lassen sich nacheinander bereisen.
- Eine Partie im Tal läuft über viele Generationen, dazu der Rückblick nach dem ersten Chip und ein Tal, das erlischt.
- Sichern, Löschen und Wiedereinlesen von Feldbuch und Spielstand, auch mit fremden und beschädigten Dateien.
- Keine Ansicht läuft zwischen 320 und 1920 Bildpunkten Breite, mit sehr großer Schrift, mit vergrößerten Abständen oder
  ohne Trennwörterbuch des Browsers über den Rand.
- Barrierefreiheit: axe findet in keiner Ansicht einen Verstoß, der Fokusrahmen ist überall zu sehen, im Kontrastmodus
  bleiben Auswahl und Schrift zu erkennen.
- Artikel, Schauplatz und Experiment kommen vollständig aufs Papier.
- Auf Telefon und Tablet hochkant steht beim Lesen der Reise nur die Zeitachse fest, und ein angetipptes Fundstück holt
  die Szene zurück.
- Filter, Pfade und Verbindungssuche des Baums öffnen ihre Tafel aus jedem Zustand und schließen sie wieder.
- Ohne WebGL bleiben Texte, Baum, Karte und Fundstücke benutzbar.
- Verstümmelte und erfundene Adressen führen in keiner Ansicht zu einem Absturz.

## Andere Browser

Die Testreihe selbst läuft nur in Chromium. In zwei weiteren Browsern gab es Rundgänge mit eigenen Skripten, die jede
Seite öffnen, Fehlermeldungen und Überlauf suchen und die wichtigsten Handgriffe ausführen:

| Browser | Rundgang | Ergebnis |
| --- | --- | --- |
| Firefox 162 | 17 Schauplätze und 33 Experimente mit 3D, alle Ansichten am Rechner und in Telefongröße, Suche, Baum, Archiv, Reise, Karte, Schriftgröße, sechs Generationen im Tal mit Neuladen | keine Fehlermeldung, kein Überlauf |
| WebKitGTK 2.52 | 17 Schauplätze und 33 Experimente mit 3D, 16 Ansichten in schmalem Fenster, 15 Handgriffe wie in Firefox, dazu Stromkreis, Neuron und Prozessor | vier Mängel, alle behoben |

Die vier Mängel aus WebKit: Der Dünnschliff blieb fast schwarz, weil der Shader dort mit 16-Bit-Zahlen rechnete. Lange
Titel ragten ohne deutsches Trennwörterbuch aus ihrer Spalte. Auswahlfelder waren dunkel auf dunkel. Der Regler an den
Modellen trug das Aussehen des Systems. Für jeden davon gibt es jetzt einen Test in Chromium oder einen Unit-Test.

## Jeder Knopf einmal gedrückt

Neben der Testreihe drückte ein Skript jedes Bedienelement jeder Ansicht einzeln und meldete, wenn sich danach weder
Seite, Adresse, Speicher noch Bild änderte: 1480 Bedienungen am Rechner (alle Ansichten, 33 Experimente, sieben
Spielstände) und 844 in Telefongröße (ohne die Experimente). Was gemeldet wurde, ist einzeln nachgesehen. Vier echte
Fehler kamen dabei heraus, alle sind behoben und haben eigene Tests:

- „Verbindung suchen“ im Baum tat ohne gewählten Eintrag nichts.
- „Filter“ und „Pfade“ blieben unsichtbar, solange ein Eintrag offen war.
- Die eingeklappte Ereigniskarte im Tal verdeckte auf dem Telefon quer weiter alle Blätter.
- Der Tastaturfokus wanderte unter die offene Ereigniskarte.

Beim Ausprobieren verstümmelter Adressen brach außerdem die Tafel der Pfade zusammen. Auch das ist behoben und getestet.
Ein zweites Skript sammelte auf 946 Seiten alle 954 inneren Verweise; jeder führt zu einem Ziel, das es gibt.

## Fachliche Prüfungen

Zusätzlich zum Abgleich der Quellen wurden die Angaben selbst geprüft:

| Angabe | Womit verglichen | Ergebnis |
| --- | --- | --- |
| Lebensdaten von 408 Personen | Wikidata | 356 gleich, die übrigen einzeln nachgeschlagen: Namensvettern, gerundete oder umstrittene Daten, andere Schreibweisen. Vier berichtigt |
| 788 Orte auf der Karte | Landesgrenzen von Natural Earth | nur Küsten, Inseln und Grenzorte weichen ab, alle einzeln durchgesehen |
| 263 Sätze „wer tat was in welchem Jahr“ | Lebensdaten | kein Widerspruch |
| Hauptdatum jedes Eintrags | eigene Stationen | Schnur, Steigbügel und Seide nach neueren Funden berichtigt |
| rund 350 Sätze mit „älteste“, „erste“, „größte“ | Forschungsstand Ende 2026 | 16 Aussagen genauer gefasst oder berichtigt |
| alle Sätze mit Mengen und Messwerten | Nachrechnen, Fachliteratur | 13 Aussagen genauer gefasst |
| 208 Sätze mit „nie“, „immer“, „entdeckte“ und 268 mit ungefähren Mengen | einzeln gelesen, im Zweifel Fachliteratur | 10 Aussagen genauer gefasst |
| 186 Sätze über „heute“ | Stand Ende 2026 | Artemis II, Voyager, Solarpreise und andere auf den neuesten Stand gebracht |
| Begründung und Art aller 862 Verbindungen | einzeln gelesen | 41 genauer begründet oder anders eingeordnet |
| Rechtschreibung | Wörterbuch hunspell, dazu Eigennamen einzeln | keine Fehler offen |

## Messungen

Leitung auf 10 Mbit/s und 60 ms gedrosselt, leerer Zwischenspeicher, Software-Rendering:

| Seite | übertragen | Überschrift steht nach |
| --- | --- | --- |
| Start | 341 kB | 0,8 s |
| Archiv | 623 kB | 1,0 s |
| Schauplatz der Reise | 554 kB | 1,1 s |
| Das Tal | 543 kB | 2,4 s |
| Karte | 359 kB | nicht notiert |
| Baum | 307 kB | nicht notiert |
| Experiment Stromkreis | 564 kB | nicht notiert |

Gemessen am selben Tag, vor den letzten kleinen Änderungen.


- Gebaute Anwendung: 9,1 MB; die Einzeldatei hat 9,3 MB.
- Beim ersten Bild einer 3D-Szene steht die Seite in dieser Umgebung 0,9 bis 1,8 Sekunden still. Ursache ist das
  Zurücklesen des Bildes im Software-Rendering, nicht die Anwendung.
- Mit den Sicherheitskopfzeilen aus [Deployment](DEPLOYMENT.md): keine Verletzung in 13 Ansichten, keine Anfrage an fremde Server.
- Einzeldatei: Sie öffnet als lokale Datei ohne Netz die Hauptansichten ohne Fehlermeldung, und Gemerktes übersteht das Neuladen.

## Das Spiel

Ein automatischer Spieler, der nur dem Berater im Spiel folgt, erreicht den ersten Chip in allen vier Tälern zwischen
Generation 135 und 149, ohne dass ein Tal erlischt. Wann welcher Hinweis erscheint, ist über 24 berechnete Partien
nachgesehen. Dazu kamen Partien, die ein Skript mit Mausklicks über die Oberfläche spielte, am Rechner und in
Telefongröße. Alle Sätze, die das Spiel in 16 Partien bildete, sind gelesen.

## Auf Bildern durchgesehen

Jede Ansicht als Bildschirmfoto auf Rechner (1280 × 800 bis 1920 × 1080), Tablet hoch und quer, Telefon hoch und quer.
Alle 292 Modelle und alle 17 Schauplätze einzeln, die 156 Modelle mit Regler in beiden Endlagen, alle 33 Experimente am
Anfang und am Ziel. Dazu maß ein Skript alle Artikel, Tafeln und Karteneinträge bei 320 Bildpunkten Breite und größter
Schrift, mit und ohne Silbentrennung des Browsers: kein Text ragt heraus. Angesehen hat die Bilder die künstliche
Intelligenz, die das Projekt gebaut hat, kein Mensch.

## Nicht geprüft

- **Safari** auf Mac, iPhone und iPad. WebKitGTK benutzt denselben Kern, ist aber nicht dasselbe Programm.
- **Echte Telefone und Tablets.** Berührung und Größe sind nur nachgebildet.
- **Echte Grafikkarten.** Wie flüssig die 3D-Szenen dort laufen, ist nicht gemessen.
- **Echte Vorleseprogramme und der Kontrastmodus von Windows.** Geprüft sind Struktur, Namen, Tastaturwege und die
  Nachbildung in Chromium.
- **Menschen.** Niemand außer automatischen Spielern hat eine ganze Partie gespielt, und kein Fachlektorat hat die Texte
  gelesen.

## Seite auf claude.ai

Geprüft im nachgebauten Betrachter von claude.ai mit Chromium: Start, Archiv, Eintrag, Baum, Reise und Tal öffnen ohne
Fehlermeldung, mit Schriften, Bildern und 3D. Nach zwei gespielten Generationen und einem gemerkten Eintrag wurde der
Browserspeicher geleert und die Seite neu geöffnet: Beides kam aus dem Konto zurück. Sechs Unit-Tests decken den
Abgleich zwischen zwei Geräten ab. Auf einem echten iPhone oder iPad hat das noch niemand geprüft.
