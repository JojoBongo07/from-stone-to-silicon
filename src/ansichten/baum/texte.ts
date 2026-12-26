import { mehrsprachig } from '../../i18n/index.ts';

export const txt = mehrsprachig({
  de: {
    titel: 'Technologiebaum',
    beschreibung: (n: number, k: number) =>
      `${n} Einträge und ${k} Verbindungen. Ziehen verschiebt, Mausrad oder zwei Finger vergrößern.`,
    tasten:
      'Pfeiltasten gehen von Eintrag zu Eintrag: links zu Voraussetzungen, rechts zu Folgen, auf und ab zwischen Nachbarn. Eingabe öffnet den Artikel, Plus und Minus vergrößern, 0 zeigt alles.',
    suche: 'Eintrag suchen',
    sucheLabel: 'Eintrag im Baum suchen',
    filter: 'Filter',
    pfade: 'Pfade',
    weg: 'Verbindung suchen',
    naeher: 'Vergrößern',
    ferner: 'Verkleinern',
    alles: 'Ganzen Baum zeigen',
    legende: 'Zeichen',
    schliessen: 'Schließen',
    aufheben: 'Filter aufheben',
    treffer: (n: number) => (n === 1 ? '1 Eintrag hervorgehoben' : `${n} Einträge hervorgehoben`),
    keinTreffer: 'Kein Eintrag passt zu dieser Auswahl.',
    lesen: 'Eintrag lesen',
    vorher: 'Baut auf',
    nachher: 'Führte zu',
    parallel: 'Unabhängig oder gleichzeitig',
    zeigeAhnen: (n: number) => `${n} Vorläufer`,
    zeigeFolgen: (n: number) => (n === 1 ? '1 Folge' : `${n} Folgen`),
    ahnenHinweis: 'Alle direkten und indirekten Vorläufer hervorheben',
    folgenHinweis: 'Alle direkten und indirekten Folgen hervorheben',
    keineAhnen: 'Ein Anfang: Kein Eintrag geht voraus.',
    keineFolgen: 'Bisher ohne Nachfolger im Baum.',
    pfadTitel: 'Pfade durch den Baum',
    pfadHinweis: 'Ein Pfad erzählt eine von vielen möglichen Linien. Andere Wege wären genauso wahr.',
    schritte: (n: number) => `${n} Schritte`,
    zurueckPfade: 'Alle Pfade',
    vor: 'Nächster Schritt',
    zurueck: 'Voriger Schritt',
    wegTitel: 'Wie hängt das zusammen?',
    wegHinweis:
      'Wähle zwei Einträge, hier oder im Baum. Gesucht wird der kürzeste Weg über belegte Verbindungen.',
    von: 'Von',
    bis: 'Nach',
    wegGerichtet: (n: number) =>
      n === 1 ? 'Eine direkte Verbindung.' : `Eine durchgehende Linie über ${n} Schritte.`,
    wegGemischt: (n: number) =>
      `Keine direkte Linie. Über gemeinsame Wurzeln und Folgen sind es ${n} Schritte.`,
    keinWeg: 'Zwischen diesen Einträgen gibt es im Archiv keinen Weg.',
    wegGleich: 'Das ist zweimal derselbe Eintrag. Wähle für eines der Felder einen anderen.',
    tauschen: 'Richtung tauschen',
    wegBeispiele: 'Zum Beispiel',
    mitBildern: 'Vergrößere, um Bilder und Daten zu sehen.',
    aktivAnsage: (n: string, z: string, v: number, f: number) =>
      `${n}, ${z}: ${v === 0 ? 'keine Voraussetzung' : v === 1 ? 'eine Voraussetzung' : `${v} Voraussetzungen`}, ${f === 0 ? 'keine Folge' : f === 1 ? 'eine Folge' : `${f} Folgen`}`,
    uebersicht: 'Übersicht',
  },
});
