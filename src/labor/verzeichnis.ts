import type { LaborEintrag, Versuchsgruppe } from './typen.ts';

export type { LaborEintrag } from './typen.ts';

export const GRUPPEN: Record<Versuchsgruppe, string> = {
  hand: 'Stein, Holz, Faser',
  erde: 'Feuer, Erz, Wasser',
  kraft: 'Kraft und Getriebe',
  strom: 'Strom',
  zeichen: 'Zeichen und Rechnen',
};

export const LABORE: LaborEintrag[] = [
  {
    id: 'steinschlagen',
    titel: 'Stein schlagen',
    frage: 'Warum springt ein Abschlag ab, und warum manchmal nicht?',
    gruppe: 'hand',
    epoche: 'schlag',
    tech: ['lomekwi', 'oldowan', 'faustkeil'],
    aufgaben: ['abschlag', 'wenden', 'schneide', 'faustkeil'],
    laden: () => import('./versuche/steinschlagen.tsx'),
  },
  {
    id: 'flaschenzug',
    titel: 'Flaschenzug',
    frage: 'Wie hebt ein einzelner Mensch 240 Kilogramm?',
    gruppe: 'kraft',
    epoche: 'antike',
    tech: ['flaschenzug', 'rad', 'schnur'],
    aufgaben: ['block', 'tausch', 'reibung'],
    laden: () => import('./versuche/flaschenzug.tsx'),
  },
  {
    id: 'dampfmaschine',
    titel: 'Dampfmaschine',
    frage: 'Warum verschwendete die erste Maschine so viel Kohle?',
    gruppe: 'kraft',
    epoche: 'dampf',
    tech: ['dampfmaschine', 'watt', 'vakuum'],
    aufgaben: ['hand', 'steuerung', 'watt'],
    laden: () => import('./versuche/dampfmaschine.tsx'),
  },
  {
    id: 'generator',
    titel: 'Generator',
    frage: 'Warum wird das Kurbeln schwerer, sobald das Licht angeht?',
    gruppe: 'strom',
    epoche: 'dampf',
    tech: ['generator', 'elektromagnet', 'stromnetz', 'gluehlampe'],
    aufgaben: ['licht', 'last', 'windungen'],
    laden: () => import('./versuche/generator.tsx'),
  },
  {
    id: 'elektromotor',
    titel: 'Elektromotor',
    frage: 'Wie wird aus Strom eine Drehung, die nicht aufhört?',
    gruppe: 'strom',
    epoche: 'strom',
    tech: ['elektromotor', 'drehstrom', 'elektromagnet', 'elektroauto'],
    aufgaben: ['hand', 'wender', 'last'],
    laden: () => import('./versuche/elektromotor.tsx'),
  },
  {
    id: 'verbrennungsmotor',
    titel: 'Verbrennungs\u00ADmotor',
    frage: 'Warum muss der Funke kommen, bevor der Kolben oben ist?',
    gruppe: 'kraft',
    epoche: 'strom',
    tech: ['verbrennungsmotor', 'automobil', 'flugzeug'],
    aufgaben: ['takte', 'zuendung', 'klopfen'],
    laden: () => import('./versuche/verbrennungsmotor.tsx'),
  },
  {
    id: 'druckpresse',
    titel: 'Druckerpresse',
    frage: 'Ab wie vielen Exemplaren lohnt es sich, eine Seite zu setzen?',
    gruppe: 'zeichen',
    epoche: 'druck',
    tech: ['buchdruck', 'bewegliche-lettern', 'papier', 'blockdruck'],
    aufgaben: ['satz', 'korrektur', 'auflage'],
    laden: () => import('./versuche/druckpresse.tsx'),
  },
];

export const labor = (id: string): LaborEintrag | undefined => LABORE.find((l) => l.id === id);
