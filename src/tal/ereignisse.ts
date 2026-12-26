import { KOENNEN, KOENNEN_NACH_ID, REIHENFOLGE } from './koennen.ts';
import type { Kraefte, Prognose } from './maschine.ts';
import type { BauId, Welt, Wirkung, Zustand } from './typen.ts';

/** Folgen einer Entscheidung. Die Oberfläche zeigt sie vorher an, deshalb steht hier alles offen. */
export interface Wandel {
  /** Anteil, −0.1 = zehn Prozent weniger */
  menschen?: number;
  vorrat?: number;
  halt?: number;
  gesund?: number;
  wald?: number;
  wild?: number;
  boden?: number;
  salz?: number;
  luft?: number;
  gunst?: [string, number][];
  krise?: [string, number][];
  /** Hände und Generationen */
  bindung?: [number, number];
  /** Name und Dauer, 0 = für immer */
  marken?: [string, number][];
  ohne?: string[];
  /** Fertigkeit und Anteil der Mühe */
  ideen?: [string, number][];
  kraft?: [string, number][];
  schrift?: string[];
  bau?: BauId;
}
export interface Lage {
  p: Prognose;
  q: Kraefte;
  ses: boolean;
  grad: (id: string) => number;
  welt: Welt;
  partner: string[];
}
export interface Wahl {
  id: string;
  wenn?: (z: Zustand, h: Lage, ziel?: string) => boolean;
  w: (z: Zustand, h: Lage, ziel?: string) => Wandel;
}
export interface Ereignis {
  id: string;
  /** 0 = kommt nicht vor, ab 100 = kommt sofort */
  gewicht: (z: Zustand, h: Lage) => number;
  /** Generationen bis zur Wiederholung */
  pause: number;
  ziel?: (z: Zustand, h: Lage) => string | undefined;
  wahl: Wahl[];
}

/** Nachwirkungen von Entscheidungen, solange die Marke gilt */
export const MARKEN: Record<string, Wirkung> = {
  schonwald: { rohstoffe: 0.88 },
  recht: { halt: 0.1 },
  geheim: { handel: 1.15, bewahren: -0.1 },
  kuerzer: { handwerk: 0.92, versuchen: 1.06, halt: 0.08 },
  vielfalt: { felder: 0.95 },
  gerste: { felder: 0.93 },
  saatarm: { felder: 0.7 },
  winter: { felder: 0.75, sammeln: 0.8, herden: 0.85 },
  sparsam: { handwerk: 0.88 },
  zoegern: { versuchen: 0.8 },
  ungleich: { handwerk: 1.06, halt: -0.12 },
  verwaltung: { vorrat: 0.12, halt: 0.03 },
  steinbau: { bauen: 0.96, gesund: 0.02 },
  impfzwang: { gesund: 0.06, halt: -0.06 },
  impfwissen: { gesund: 0.06 },
  absonderung: { handel: 0.3 },
  haerte: { handwerk: 1.1, halt: -0.12 },
  waffen: { handel: 1.1, halt: -0.03 },
};

const kann = (z: Zustand, id: string): boolean => (z.wissen[id]?.kraft ?? 0) > 0;
const an = (z: Zustand, m: string): boolean =>
  z.marken[m] !== undefined && (z.marken[m] === 0 || z.marken[m]! >= z.runde);
const freundlichster = (z: Zustand): string | undefined =>
  Object.entries(z.nachbarn)
    .filter(([, n]) => n.entdeckt)
    .sort((a, b) => b[1].gunst - a[1].gunst)[0]?.[0];
const feindlichster = (z: Zustand): string | undefined =>
  Object.entries(z.nachbarn)
    .filter(([, n]) => n.entdeckt)
    .sort((a, b) => a[1].gunst - b[1].gunst)[0]?.[0];
const offeneIdee = (z: Zustand): string | undefined =>
  Object.keys(z.ideen).sort((a, b) => REIHENFOLGE.get(a)! - REIHENFOLGE.get(b)!)[0];
/** Anteil der Nahrung, der an Regen hängt */
const regenteil = (h: Lage): number => {
  const e = h.p.ertrag,
    s = e.sammeln + e.jagen + e.fischen + e.felder + e.herden;
  return s ? (e.sammeln * 0.7 + e.felder * (1 - 0.45 * h.grad('bewaesserung')) + e.herden * 0.6) / s : 0;
};
/** Verlust an Menschen, wenn ein Fehlbetrag nicht aus dem Vorrat zu decken ist */
const not = (z: Zustand, bedarf: number): Pick<Wandel, 'menschen' | 'vorrat'> => {
  const aus = Math.min(z.vorrat, bedarf);
  return { vorrat: -aus, menschen: -Math.round((bedarf - aus) * 62) / 100 };
};
/** Schwere einer Seuche */
const schwere = (z: Zustand): number => Math.round((0.05 + 0.26 * (1 - z.gesund)) * 100) / 100;

export const EREIGNISSE: readonly Ereignis[] = [
  {
    id: 'zuflucht',
    pause: 25,
    gewicht: (z) => (z.menschen < 19 ? 100 : 0),
    wahl: [
      { id: 'anschliessen', w: (z) => ({ menschen: Math.round(1400 / z.menschen) / 100, halt: -0.1 }) },
      { id: 'allein', w: () => ({ halt: 0.06, wild: 0.05 }) },
    ],
  },
  {
    id: 'duerre',
    pause: 6,
    gewicht: (z, h) =>
      z.runde > 7 ? h.welt.duerre * 10 * (1 + 1.6 * (1 - z.luft)) * (0.4 + regenteil(h)) : 0,
    wahl: [
      { id: 'speicher', wenn: (z) => z.vorrat >= 0.08, w: (z, h) => not(z, 0.12 + 0.24 * regenteil(h)) },
      {
        id: 'saatgut',
        wenn: (z) => z.wissen.ackerbau !== undefined && z.plan.felder > 0,
        w: (z, h) => ({ ...not(z, 0.03 + 0.08 * regenteil(h)), marken: [['saatarm', 2]] }),
      },
      {
        id: 'ziehen',
        w: (z) => ({
          menschen: -0.17,
          halt: 0.03,
          gunst: freundlichster(z) ? [[freundlichster(z)!, 0.12]] : [],
        }),
      },
    ],
  },
  {
    id: 'flut',
    pause: 9,
    gewicht: (z, h) => (h.ses && !an(z, 'hochgelegen') ? h.welt.flut * 14 : 0),
    wahl: [
      { id: 'hoeher', w: () => ({ bindung: [2, 2], marken: [['hochgelegen', 0]], menschen: -0.02 }) },
      { id: 'bleiben', w: () => ({ menschen: -0.07, vorrat: -0.15, boden: 0.12 }) },
    ],
  },
  {
    id: 'fremde',
    pause: 9,
    gewicht: (z) => (z.runde > 8 ? 1 : 0),
    ziel: (z) => freundlichster(z),
    wahl: [
      {
        id: 'aufnehmen',
        w: (z) => ({
          menschen: 0.14,
          halt: -0.08,
          vorrat: -0.08,
          ideen: offeneIdee(z) ? [[offeneIdee(z)!, 0.35]] : [],
        }),
      },
      { id: 'weide', w: (_z, _h, ziel) => ({ wild: -0.12, wald: -0.03, gunst: ziel ? [[ziel, 0.25]] : [] }) },
      { id: 'abweisen', w: (_z, _h, ziel) => ({ halt: 0.03, gunst: ziel ? [[ziel, -0.25]] : [] }) },
    ],
  },
  {
    id: 'streit',
    pause: 7,
    gewicht: (z) => (z.halt < 0.42 && z.menschen > 60 ? 3 : 0),
    wahl: [
      { id: 'fest', wenn: (z) => z.vorrat >= 0.1, w: () => ({ vorrat: -0.2, halt: 0.15 }) },
      {
        id: 'recht',
        wenn: (z) => kann(z, 'kerbstock') && !an(z, 'recht'),
        w: () => ({ bindung: [1, 3], halt: 0.05, marken: [['recht', 0]] }),
      },
      { id: 'trennen', w: () => ({ menschen: -0.2, halt: 0.24 }) },
    ],
  },
  {
    id: 'seuche',
    pause: 8,
    gewicht: (z, h) =>
      h.ses && z.menschen > 220
        ? (0.5 + 1.1 * Math.log10(z.menschen / 220) + 0.35 * h.partner.length) * (1.35 - z.gesund)
        : 0,
    wahl: [
      {
        id: 'pflegen',
        w: (z) => ({
          menschen: -Math.round(schwere(z) * 72) / 100,
          halt: 0.05,
          bindung: [1, 1],
          ideen: kann(z, 'schrift') && !kann(z, 'heilkunst') ? [['heilkunst', 0.3]] : [],
        }),
      },
      {
        id: 'absondern',
        w: (z) => ({
          menschen: -Math.round(schwere(z) * 48) / 100,
          halt: -0.06,
          marken: [['absonderung', 2]],
        }),
      },
      { id: 'weiter', w: (z) => ({ menschen: -schwere(z), halt: -0.03 }) },
    ],
  },
  {
    id: 'wald',
    pause: 12,
    gewicht: (z) => (z.wald < 0.48 && !an(z, 'schonwald') ? (z.wald < 0.36 ? 100 : 3.5) : 0),
    wahl: [
      { id: 'schonen', w: () => ({ marken: [['schonwald', 0]], halt: -0.02 }) },
      { id: 'pflanzen', w: () => ({ bindung: [1, 3], wald: 0.12, wild: 0.08 }) },
      { id: 'weiter', w: () => ({ wald: -0.07, boden: -0.05, halt: 0.02 }) },
    ],
  },
  {
    id: 'salz',
    pause: 10,
    gewicht: (z) => (z.salz > 0.22 && !an(z, 'draenage') ? (z.salz > 0.3 ? 100 : 5) : 0),
    wahl: [
      { id: 'graeben', w: () => ({ bindung: [2, 3], marken: [['draenage', 0]], salz: -0.05 }) },
      { id: 'brache', w: () => ({ salz: -0.2, marken: [['saatarm', 2]] }) },
      { id: 'gerste', wenn: (z) => !an(z, 'gerste'), w: () => ({ marken: [['gerste', 0]] }) },
    ],
  },
  {
    id: 'letzte',
    pause: 3,
    gewicht: (z) => (letzte(z) ? 6 : 0),
    ziel: (z) => letzte(z),
    wahl: [
      { id: 'lehrling', w: (_z, _h, ziel) => ({ bindung: [1, 1], kraft: ziel ? [[ziel, 0.4]] : [] }) },
      {
        id: 'aufschreiben',
        wenn: (z) => kann(z, 'schrift'),
        w: (_z, _h, ziel) => ({ kraft: ziel ? [[ziel, 0.08]] : [], schrift: ziel ? [ziel] : [] }),
      },
      { id: 'gehen', w: (_z, _h, ziel) => ({ kraft: ziel ? [[ziel, -0.12]] : [], halt: -0.01 }) },
    ],
  },
  {
    id: 'geheimnis',
    pause: 25,
    gewicht: (z) => (kann(z, 'kupferverhuettung') || kann(z, 'eisen') || kann(z, 'glas') ? 0.8 : 0),
    ziel: (z) => ['eisen', 'bronze', 'glas', 'kupferverhuettung'].find((x) => kann(z, x)),
    wahl: [
      {
        id: 'oeffnen',
        w: (z, _h, ziel) => ({
          kraft: ziel ? [[ziel, 0.25]] : [],
          halt: 0.04,
          gunst: freundlichster(z) ? [[freundlichster(z)!, 0.1]] : [],
        }),
      },
      {
        id: 'hueten',
        w: (_z, _h, ziel) => ({ marken: [['geheim', 12]], kraft: ziel ? [[ziel, -0.12]] : [] }),
      },
    ],
  },
  {
    id: 'monument',
    pause: 40,
    gewicht: (z) =>
      z.menschen > 90 && !z.bauten.includes('steinkreis') && z.baustelle?.id !== 'steinkreis' ? 1.6 : 0,
    wahl: [
      { id: 'bauen', w: () => ({ bindung: [2, 3], bau: 'steinkreis', vorrat: -0.08 }) },
      { id: 'fest', wenn: (z) => z.vorrat >= 0.1, w: () => ({ vorrat: -0.12, halt: 0.08 }) },
      { id: 'nein', w: () => ({ halt: -0.04 }) },
    ],
  },
  {
    id: 'ueberfall',
    pause: 14,
    gewicht: (z) => {
      const f = feindlichster(z);
      return f && z.nachbarn[f]!.gunst < 0.3 && z.menschen > 100 ? 2.2 : 0;
    },
    ziel: (z) => feindlichster(z),
    wahl: [
      {
        id: 'wehren',
        w: (z, h) => ({
          menschen: -Math.round(8 * (1 - 0.8 * h.q.plus.schutz) * (kann(z, 'eisen') ? 0.75 : 1)) / 100,
          halt: 0.05,
          wald: -0.02,
        }),
      },
      {
        id: 'tribut',
        w: (_z, _h, ziel) => ({ vorrat: -0.25, halt: -0.06, gunst: ziel ? [[ziel, 0.25]] : [] }),
      },
      { id: 'buendnis', w: (_z, _h, ziel) => ({ bindung: [1, 2], gunst: ziel ? [[ziel, 0.4]] : [] }) },
    ],
  },
  {
    id: 'brand',
    pause: 18,
    gewicht: (z, h) => (h.ses && z.menschen > 350 && !an(z, 'steinbau') ? 1.3 : 0),
    wahl: [
      {
        id: 'stein',
        wenn: (z) => kann(z, 'lehmziegel'),
        w: () => ({ menschen: -0.02, bindung: [2, 2], marken: [['steinbau', 0]] }),
      },
      { id: 'holz', w: () => ({ menschen: -0.03, wald: -0.08, bindung: [1, 1] }) },
    ],
  },
  {
    id: 'kornmacht',
    pause: 30,
    gewicht: (z, h) =>
      h.ses && z.vorrat > 0.25 && z.menschen > 260 && !an(z, 'verwaltung') && !an(z, 'ungleich') ? 1.8 : 0,
    wahl: [
      { id: 'teilen', w: () => ({ vorrat: -0.2, halt: 0.1 }) },
      {
        id: 'verwalten',
        w: (z) => ({
          bindung: [1, 2],
          marken: [['verwaltung', 0]],
          ideen: kann(z, 'kerbstock') ? [['schrift', 0.3]] : [['kerbstock', 0.6]],
        }),
      },
      { id: 'lassen', w: () => ({ marken: [['ungleich', 14]] }) },
    ],
  },
  {
    id: 'handelsbruch',
    pause: 22,
    gewicht: (z, h) => (h.partner.length && z.runde > 30 ? 1.1 : 0),
    ziel: (_z, h) =>
      h.partner.find((n) => h.welt.nachbarn.find((x) => x.id === n)!.stoffe.includes('zinn')) ?? h.partner[0],
    wahl: [
      {
        id: 'helfen',
        wenn: (z) => z.vorrat >= 0.12,
        w: (_z, _h, ziel) => ({
          vorrat: -0.3,
          krise: ziel ? [[ziel, 2]] : [],
          gunst: ziel ? [[ziel, 0.4]] : [],
        }),
      },
      {
        id: 'ersatz',
        w: (z, _h, ziel) => ({
          krise: ziel ? [[ziel, 7]] : [],
          ideen:
            !kann(z, 'eisen') && z.ideen.eisen
              ? [['eisen', 0.5]]
              : offeneIdee(z)
                ? [[offeneIdee(z)!, 0.3]]
                : [],
        }),
      },
      { id: 'warten', w: (_z, _h, ziel) => ({ krise: ziel ? [[ziel, 6]] : [] }) },
    ],
  },
  {
    id: 'vulkan',
    pause: 45,
    gewicht: (z) => (z.runde > 24 ? 0.55 : 0),
    wahl: [
      {
        id: 'teilen',
        wenn: (z) => z.vorrat >= 0.15,
        w: (z) => ({ ...not(z, 0.28), marken: [['winter', 2]], gunst: [['alle', 0.2]], halt: 0.04 }),
      },
      {
        id: 'horten',
        w: (z) => ({ ...not(z, 0.18), marken: [['winter', 2]], gunst: [['alle', -0.15]], halt: -0.04 }),
      },
      { id: 'wild', w: (z) => ({ ...not(z, 0.12), marken: [['winter', 2]], wild: -0.25, wald: -0.05 }) },
    ],
  },
  {
    id: 'kornpest',
    pause: 20,
    gewicht: (z) => (z.plan.felder >= 3 && !an(z, 'vielfalt') ? 1.1 : 0),
    wahl: [
      { id: 'sorten', w: (z) => ({ ...not(z, 0.14), marken: [['vielfalt', 0]] }) },
      { id: 'neu', w: (z) => ({ ...not(z, 0.12), marken: [['saatarm', 1]] }) },
    ],
  },
  {
    id: 'fund',
    pause: 11,
    gewicht: (z) => (Object.keys(z.ideen).length >= 2 ? 1.3 : 0),
    ziel: (z) => zweiIdeen(z)[0],
    wahl: [
      { id: 'erste', w: (_z, _h, ziel) => ({ ideen: ziel ? [[ziel, 0.45]] : [] }) },
      {
        id: 'zweite',
        wenn: (z) => zweiIdeen(z).length > 1,
        w: (z) => ({ ideen: zweiIdeen(z)[1] ? [[zweiIdeen(z)[1]!, 0.45]] : [] }),
      },
      { id: 'spiel', w: () => ({ halt: 0.05 }) },
    ],
  },
  {
    id: 'alte',
    pause: 16,
    gewicht: (z) => (z.runde > 10 && z.plan.versuchen >= 3 ? 1 : 0),
    wahl: [
      { id: 'achten', w: () => ({ halt: 0.09, marken: [['zoegern', 2]] }) },
      { id: 'wagen', w: (z) => ({ halt: -0.08, ideen: z.fokus[0] ? [[z.fokus[0], 0.25]] : [] }) },
    ],
  },
  {
    id: 'ruine',
    pause: 20,
    gewicht: (z) => (z.verloren.length ? 1.6 : 0),
    ziel: (z) => z.verloren.at(-1)?.id,
    wahl: [
      { id: 'graben', w: (_z, _h, ziel) => ({ bindung: [1, 1], ideen: ziel ? [[ziel, 0.7]] : [] }) },
      { id: 'lassen', w: () => ({ halt: 0.02 }) },
    ],
  },
  {
    id: 'archivbrand',
    pause: 45,
    gewicht: (z) =>
      kann(z, 'schrift') &&
      !kann(z, 'buchdruck') &&
      !an(z, 'kopien') &&
      Object.values(z.wissen).filter((s) => s.schrift).length > 8
        ? 0.9
        : 0,
    wahl: [
      { id: 'kopieren', w: () => ({ bindung: [1, 3], marken: [['kopien', 0]], ideen: [['papier', 0.3]] }) },
      { id: 'muendlich', w: () => ({ kraft: [['alle', -0.1]], halt: 0.02 }) },
    ],
  },
  {
    id: 'zugtiere',
    pause: 999,
    gewicht: (z, h) =>
      !h.welt.zug && !an(z, 'zugtiere') && kann(z, 'viehhaltung') && z.runde > 34 && fernPartner(z, h)
        ? 9
        : 0,
    ziel: (z, h) => fernPartner(z, h),
    wahl: [
      {
        id: 'tauschen',
        w: (z, _h, ziel) => ({
          marken: [['zugtiere', 0]],
          vorrat: -0.15,
          gunst: ziel ? [[ziel, 0.1]] : [],
          menschen: z.welt === 'hochland' ? -Math.round(schwere(z) * 150) / 100 : 0,
        }),
      },
      {
        id: 'ablehnen',
        w: (z) => ({ halt: 0.03, menschen: z.welt === 'hochland' ? -Math.round(schwere(z) * 60) / 100 : 0 }),
      },
    ],
  },
  {
    id: 'maschinensturm',
    pause: 40,
    gewicht: (z) => (z.bauten.includes('fabrik') ? 2.4 : 0),
    wahl: [
      { id: 'schulen', w: () => ({ bindung: [1, 3], halt: 0.08, kraft: [['alle', 0.05]] }) },
      { id: 'kuerzer', w: () => ({ marken: [['kuerzer', 0]] }) },
      { id: 'haerte', w: () => ({ marken: [['haerte', 5]], halt: -0.06 }) },
    ],
  },
  {
    id: 'rauch',
    pause: 30,
    gewicht: (z) => (z.luft < 0.86 && !an(z, 'sauber') ? 2 : 0),
    wahl: [
      { id: 'umbauen', w: () => ({ bindung: [2, 3], marken: [['sauber', 0]], gesund: 0.03 }) },
      { id: 'schornstein', w: () => ({ gesund: 0.05, luft: -0.05, gunst: [['alle', -0.08]] }) },
      { id: 'aushalten', w: () => ({ gesund: -0.08, halt: -0.04 }) },
    ],
  },
  {
    id: 'impfen',
    pause: 999,
    gewicht: (z) => (kann(z, 'pockenimpfung') ? 3 : 0),
    wahl: [
      { id: 'erklaeren', w: () => ({ bindung: [1, 2], marken: [['impfwissen', 0]], halt: 0.02 }) },
      { id: 'pflicht', w: () => ({ marken: [['impfzwang', 0]] }) },
      { id: 'jeder', w: () => ({ halt: 0.02, gesund: -0.02 }) },
    ],
  },
  {
    id: 'klima',
    pause: 14,
    gewicht: (z) => (z.luft < 0.72 && kann(z, 'telegraf') ? 3 : 0),
    wahl: [
      {
        id: 'umbau',
        wenn: (z) => !kann(z, 'sonnenstrom'),
        w: () => ({
          bindung: [2, 2],
          ideen: [
            ['czochralski', 0.25],
            ['sonnenstrom', 0.4],
          ],
        }),
      },
      {
        id: 'sparen',
        w: () => ({
          marken: [
            ['sparsam', 10],
            ['sauber', 0],
          ],
          luft: 0.04,
        }),
      },
      { id: 'weiter', w: () => ({ luft: -0.05, halt: -0.05 }) },
    ],
  },
  {
    id: 'waffen',
    pause: 35,
    gewicht: (z, h) => ((kann(z, 'stahl') || kann(z, 'schiesspulver')) && h.partner.length > 1 ? 1 : 0),
    ziel: (z) => freundlichster(z),
    wahl: [
      {
        id: 'liefern',
        w: (z, _h, ziel) => ({
          marken: [['waffen', 12]],
          gunst: [
            ...(ziel ? ([[ziel, 0.15]] as [string, number][]) : []),
            ...(feindlichster(z) && feindlichster(z) !== ziel
              ? ([[feindlichster(z)!, -0.45]] as [string, number][])
              : []),
          ],
        }),
      },
      { id: 'verweigern', w: (_z, _h, ziel) => ({ halt: 0.04, gunst: ziel ? [[ziel, -0.12]] : [] }) },
      { id: 'vermitteln', w: () => ({ bindung: [1, 2], gunst: [['alle', 0.12]] }) },
    ],
  },
  {
    id: 'lieferkette',
    pause: 25,
    gewicht: (z, h) => (kann(z, 'transistor') && h.partner.length < 3 ? 6 : 0),
    wahl: [
      { id: 'reisen', w: () => ({ bindung: [2, 2], gunst: [['alle', 0.25]], krise: [] }) },
      { id: 'allein', w: () => ({ halt: 0.02, bindung: [1, 3], ideen: [['fotolithografie', 0.2]] }) },
    ],
  },
];

/** eine Fertigkeit, die nur noch wenige beherrschen und die niemand übt */
function letzte(z: Zustand): string | undefined {
  return Object.entries(z.wissen)
    .filter(
      ([id, s]) =>
        s.kraft < 0.2 && !s.schrift && s.seit > 0 && s.seit < z.runde - 2 && KOENNEN_NACH_ID.has(id),
    )
    .sort((a, b) => KOENNEN_NACH_ID.get(b[0])!.muehe - KOENNEN_NACH_ID.get(a[0])!.muehe)[0]?.[0];
}
function zweiIdeen(z: Zustand): string[] {
  return KOENNEN.filter((x) => z.ideen[x.id])
    .slice(0, 6)
    .sort(
      (a, b) => ((REIHENFOLGE.get(a.id)! * 7 + z.runde) % 5) - ((REIHENFOLGE.get(b.id)! * 7 + z.runde) % 5),
    )
    .slice(0, 2)
    .map((x) => x.id);
}
/** ein Handelspartner aus einer Gegend mit Zugtieren */
function fernPartner(z: Zustand, h: Lage): string | undefined {
  return (
    h.partner.find((n) => h.welt.nachbarn.find((x) => x.id === n)!.stark.includes('rad')) ??
    (z.welt === 'kueste' && h.partner.includes('festland') ? 'festland' : undefined)
  );
}
