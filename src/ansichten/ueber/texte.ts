import { mehrsprachig } from '../../i18n/index.ts';

export const txt = mehrsprachig({
  de: {
    titel: 'Über das Projekt',
    einleitung: (n: number) =>
      `Wie kam die Menschheit vom Steinwerkzeug zum Smartphone? Dieses Museum antwortet mit ${n} Erfindungen und Entdeckungen, mit ihren Verbindungen und mit Versuchen zum Selbermachen. Einen geraden Weg wirst du nicht finden. Es gab keinen.`,
    farbe: {
      titel: 'Farbe bedeutet Zeit',
      text: [
        'Ein Keil aus Quarz zeigt zwischen zwei Polarisationsfiltern eine feste Folge von Farben. Welche Farbe erscheint, hängt nur davon ab, wie dick der Keil an dieser Stelle ist. Geologen bestimmen damit Gestein, wir ordnen damit Zeit: Jede Epoche hat ihren Platz auf dem Keil.',
        'Quarz ist Siliziumdioxid. Aus demselben Stoff besteht Feuerstein, und aus ihm gewinnt man das Silizium für Chips.',
      ],
      duenn: 'Dicke 0',
      dick: (mm: string) => `${mm} mm`,
      bild: 'Farbfolge eines Quarzkeils mit den Plätzen der siebzehn Epochen',
    },
    linien: {
      titel: 'Linien bedeuten Zusammenhang',
      text: 'Wer etwas erfindet, baut auf Vorhandenem auf. Wie sicher wir das wissen, zeigt die Art der Linie. Hier am Beispiel der Dampfmaschine:',
      baum: 'Die Dampfmaschine im Baum ansehen',
    },
    formen: {
      titel: 'Formen bedeuten Art',
      text: 'Neu erfunden wird selten. Viel öfter wird etwas verstanden, verbessert, weitergegeben oder in Masse hergestellt. Auf der Karte und in den Einträgen hat jeder dieser Vorgänge seine eigene Form.',
    },
    jahre: {
      titel: 'Jahreszahlen sind verschieden genau',
      text: 'Ein Patent hat ein Datum, ein Faustkeil eine Schicht im Boden. Deshalb stehen die Zahlen hier in verschiedener Form.',
      genau: 'Das Jahr ist schriftlich belegt.',
      etwa: 'Funde oder Berichte grenzen die Zeit ein. Das Jahr ist ein Richtwert.',
      spanne: 'Die Entwicklung zog sich über mehrere Jahre.',
      umstritten: 'Die Forschung ist sich nicht einig. Der Eintrag nennt die Positionen.',
    },
    entstehung: {
      titel: 'Wie es entstanden ist',
      text: (n: string) => [
        `Konzept, Texte, Modelle und Programm hat eine künstliche Intelligenz erarbeitet. Eine Fachredaktion hat die Texte nicht geprüft.`,
        `Jeder Eintrag stützt sich auf mindestens zwei Quellen, zusammen sind es ${n}. Titel, Jahr und Namen wurden maschinell mit Bibliotheksverzeichnissen abgeglichen. Das belegt, dass es die Quellen gibt, und noch nicht, dass jeder Satz stimmt. Für eine Prüfung, eine Arbeit oder einen Streit schlag bitte die Quelle selbst auf.`,
        'Stand der Texte ist Dezember 2026.',
      ],
      quellen: 'Alle Quellen ansehen',
    },
    vereinfacht: {
      titel: 'Was vereinfacht ist',
      punkte: [
        'Alle Gegenstände und Szenen sind aus Programmcode gebaut. Es sind Nachbildungen, keine Scans von Funden. Kleidung, Gesichter und Häuser folgen den Funden, soweit es welche gibt.',
        'Die Experimente rechnen mit vereinfachter Physik. Bei jedem steht, was weggelassen wurde.',
        '„Das Tal“ ist ein Gedankenspiel darüber, wie Nahrung, Menschenzahl und Wissen zusammenhängen. Keine wirkliche Gesellschaft verlief nach diesen Regeln.',
        'Siebzehn Epochen sind ein Regal, kein Naturgesetz. In großen Teilen Afrikas folgte Eisen auf Stein, ohne Bronzezeit dazwischen. Und keine Epoche endete überall zur selben Zeit.',
      ],
    },
    fehlt: {
      titel: 'Was fehlt',
      text: [
        'Eine Auswahl bleibt eine Auswahl. Körbe, Häute, Lieder und Rezepte vergehen, deshalb kommen sie zu kurz. Wer nicht schrieb oder nicht schreiben durfte, steht selten mit Namen in den Quellen, und das trifft Frauen, Versklavte und Kolonisierte besonders.',
        'Die ausgewertete Literatur ist überwiegend englischsprachig. Auch das verschiebt den Blick.',
      ],
    },
    daten: {
      titel: 'Deine Daten bleiben bei dir',
      text: 'Es gibt kein Konto, keine Cookies und keine Zählung von Besuchen. Fortschritt, Notizen und Täler speichert dein Browser auf diesem Gerät. Im Feldbuch kannst du alles als Datei sichern oder löschen. Andere Server erreichst du nur, wenn du einen Link zu einer Quelle öffnest.',
      feldbuch: 'Zum Feldbuch',
    },
    bedienung: {
      titel: 'Bedienung',
      tasten: [
        ['/', 'Suche öffnen, überall'],
        ['← →', 'in der Reise zur nächsten Station, im Baum zum Nachbarn'],
        ['+ −', 'im Baum und auf der Karte näher heran und weiter weg'],
        ['Esc', 'schließen oder zurück'],
      ],
      einstellungen:
        'Schriftgröße, weniger Bewegung und eine sparsame 3D-Darstellung findest du im Menü unter „Einstellungen“.',
    },
    bausteine: {
      titel: 'Bausteine und Lizenzen',
      punkte: [
        ['Schriften', 'Geologica und Literata, SIL Open Font License 1.1'],
        ['Kartendaten', 'Natural Earth, gemeinfrei, über World Atlas (ISC)'],
        ['Programm', 'React, Three.js und Zustand (MIT), D3 Geo und TopoJSON (ISC)'],
      ],
    },
  },
});
