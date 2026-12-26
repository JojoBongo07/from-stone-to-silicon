import { mehrsprachig } from '../../i18n/index.ts';

export const txt = mehrsprachig({
  de: {
    titel: 'Werkstatt',
    einleitung:
      'Hier liegt das Werkzeug bereit. Jedes Experiment läuft auf einem kleinen Modell, das rechnet statt abzuspielen: Du kannst scheitern, und der Grund steht dabei.',
    geloest: (n: number, von: number) => `${n} von ${von} Aufgaben gelöst`,
    aufgaben: 'Aufgaben',
    dahinter: 'Was dahintersteckt',
    vereinfacht: 'Vereinfachtes Modell',
    eintraege: 'Im Archiv',
    quellen: 'Quellen',
    alle: 'Alle Experimente',
    naechstes: 'Nächstes Experiment',
    fehlt: 'Dieses Experiment gibt es nicht.',
    aufgabeGeloest: 'Aufgabe gelöst',
    fehler: 'Das Experiment ließ sich nicht laden.',
    nochmal: 'Noch einmal versuchen',
    alleGeloest: 'Alle Aufgaben gelöst.',
  },
});
