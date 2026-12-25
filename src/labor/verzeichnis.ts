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
];

export const labor = (id: string): LaborEintrag | undefined => LABORE.find((l) => l.id === id);
