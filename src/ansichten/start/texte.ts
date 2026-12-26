import { mehrsprachig } from '../../i18n/index.ts';

export interface Frage {
  text: string;
  ziel: {
    view: 'archiv' | 'baum' | 'werkstatt' | 'reise' | 'tal';
    id?: string;
    params?: Record<string, string>;
  };
  ort: string;
  /** Eintrag, dessen Zeitfarbe die Zeile trägt */
  tech: string;
}

export const txt = mehrsprachig({
  de: {
    titelZeilen: ['Vom Stein', 'zum Silizium'],
    text: '3,3 Millionen Jahre liegen zwischen dem ersten Abschlag und dem Prozessor in deiner Tasche. Beide bestehen zum großen Teil aus demselben Element. Hier gehst du den Weg dazwischen.',
    beginnen: 'Reise beginnen',
    fortsetzen: (n: string) => `Weiterreisen: ${n}`,
    baum: 'Technologiebaum',
    werkstatt: 'Werkstatt',
    tal: 'Das Tal',
    bildtext:
      'Dünnschliff durch die Zeit, gesehen zwischen gekreuzten Polarisatoren. Jede Schicht ist eine Epoche. Wähle eine aus.',
    bildtextHochkant:
      'Bohrkern durch die Zeit. Oben liegt die Gegenwart. Je tiefer du scrollst, desto älter wird es.',
    zeitachse: 'Epochen als Schichten eines Dünnschliffs',
    massstab:
      'Die Schichten sind gestaucht. In wahrer Länge lägen alle ab dem ersten Acker im letzten halben Prozent des Bildes.',
    fragenTitel: 'Womit möchtest du anfangen?',
    bestand: (e: number, v: number, q: number) =>
      `Im Archiv liegen ${e} Einträge aus vierzehn Weltregionen und dem Weltraum, verknüpft durch ${v} begründete Verbindungen und belegt mit ${q} Quellen.`,
    fragen: [
      {
        text: 'Warum baute im alten Mexiko niemand Wagen, obwohl es dort Räder gab?',
        ort: 'Archiv',
        ziel: { view: 'archiv', id: 'rad' },
        tech: 'rad',
      },
      {
        text: 'Wie schlägt man einen Faustkeil?',
        ort: 'Werkstatt',
        ziel: { view: 'werkstatt', id: 'steinschlagen' },
        tech: 'faustkeil',
      },
      {
        text: 'Was hat ein Webstuhl mit Software zu tun?',
        ort: 'Technologiebaum',
        ziel: { view: 'baum', params: { pfad: 'faden-zum-algorithmus' } },
        tech: 'webstuhl',
      },
      {
        text: 'Was geht verloren, wenn die letzte Töpferin stirbt?',
        ort: 'Das Tal',
        ziel: { view: 'tal' },
        tech: 'keramik',
      },
      {
        text: 'Warum drehte sich vor zweitausend Jahren eine Dampfkugel, und nichts geschah?',
        ort: 'Archiv',
        ziel: { view: 'archiv', id: 'aeolipile' },
        tech: 'aeolipile',
      },
      {
        text: 'Über welche Stufen führt ein Weg vom Lagerfeuer zum GPS?',
        ort: 'Technologiebaum',
        ziel: { view: 'baum', params: { von: 'feuernutzung', bis: 'gps' } },
        tech: 'gps',
      },
      {
        text: 'Was steckt in einem Smartphone, und woher kommt es?',
        ort: 'Werkstatt',
        ziel: { view: 'werkstatt', id: 'smartphone' },
        tech: 'smartphone',
      },
    ] as Frage[],
    fuss: 'Modelle sind vereinfacht und als solche gekennzeichnet. Was unsicher ist, steht dabei.',
  },
});
