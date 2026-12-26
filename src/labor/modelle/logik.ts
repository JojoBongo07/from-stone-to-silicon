/** Schaltungen aus Gattern auf einem festen Raster. Rückführungen sind erlaubt und können speichern. */
export type GatterArt = 'nand' | 'nicht' | 'und' | 'oder' | 'xor';
/** 'A', 'B' … für Eingänge oder 'g3' für den Ausgang von Gatter 3 */
export type Quelle = string;
export interface Gatter {
  id: number;
  art: GatterArt;
  /** Platz im Raster */
  s: number;
  z: number;
  ein: (Quelle | null)[];
}
export interface Schaltung {
  gatter: Gatter[];
  aus: (Quelle | null)[];
}
export const GATTER: Record<
  GatterArt,
  { name: string; ein: 1 | 2; f: (a: number, b: number) => number; transistoren: number }
> = {
  nand: { name: 'NAND', ein: 2, f: (a, b) => (a && b ? 0 : 1), transistoren: 4 },
  nicht: { name: 'NICHT', ein: 1, f: (a) => (a ? 0 : 1), transistoren: 2 },
  und: { name: 'UND', ein: 2, f: (a, b) => (a && b ? 1 : 0), transistoren: 6 },
  oder: { name: 'ODER', ein: 2, f: (a, b) => (a || b ? 1 : 0), transistoren: 6 },
  xor: { name: 'XOR', ein: 2, f: (a, b) => (a === b ? 0 : 1), transistoren: 12 },
};
export type Zustand = Record<Quelle, number>;

/** Lässt die Signale durchlaufen, bis sich nichts mehr ändert. Offene Eingänge zählen als 0. */
export function rechne(
  sch: Schaltung,
  eingaenge: Zustand,
  vorher: Zustand = {},
): { zustand: Zustand; aus: number[]; schwingt: boolean } {
  const z: Zustand = { ...vorher, ...eingaenge };
  const wert = (q: Quelle | null | undefined): number => (q ? (z[q] ?? 0) : 0);
  let schwingt = true;
  for (let i = 0; i < 60; i++) {
    let neu = false;
    for (const g of sch.gatter) {
      const v = GATTER[g.art].f(wert(g.ein[0]), wert(g.ein[1]));
      if (z[`g${g.id}`] !== v) {
        z[`g${g.id}`] = v;
        neu = true;
      }
    }
    if (!neu) {
      schwingt = false;
      break;
    }
  }
  return { zustand: z, aus: sch.aus.map(wert), schwingt };
}

export interface Schaltaufgabe {
  id: string;
  name: string;
  ein: { q: Quelle; name: string }[];
  aus: string[];
  vorrat: GatterArt[];
  /** Folge von Eingaben mit den erwarteten Ausgängen; die Reihenfolge zählt nur beim Speicher */
  proben: { ein: number[]; aus: number[] }[];
  /** Zustand bleibt zwischen den Proben erhalten */
  folge?: boolean;
}
const AB = [
  { q: 'A', name: 'A' },
  { q: 'B', name: 'B' },
];
const tafel = (f: (a: number, b: number) => number[]): Schaltaufgabe['proben'] =>
  [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ].map((e) => ({ ein: e, aus: f(e[0]!, e[1]!) }));
export const AUFGABEN: Schaltaufgabe[] = [
  {
    id: 'nicht',
    name: 'NICHT',
    ein: [{ q: 'A', name: 'A' }],
    aus: ['Q'],
    vorrat: ['nand'],
    proben: [
      { ein: [0], aus: [1] },
      { ein: [1], aus: [0] },
    ],
  },
  {
    id: 'und',
    name: 'UND',
    ein: AB,
    aus: ['Q'],
    vorrat: ['nand', 'nicht'],
    proben: tafel((a, b) => [a & b]),
  },
  {
    id: 'oder',
    name: 'ODER',
    ein: AB,
    aus: ['Q'],
    vorrat: ['nand', 'nicht', 'und'],
    proben: tafel((a, b) => [a | b]),
  },
  {
    id: 'xor',
    name: 'Entweder-oder',
    ein: AB,
    aus: ['Q'],
    vorrat: ['nand', 'nicht', 'und', 'oder'],
    proben: tafel((a, b) => [a ^ b]),
  },
  {
    id: 'addierer',
    name: 'Addierer',
    ein: AB,
    aus: ['Übertrag', 'Summe'],
    vorrat: ['nand', 'nicht', 'und', 'oder', 'xor'],
    proben: tafel((a, b) => [a & b, a ^ b]),
  },
  {
    id: 'speicher',
    name: 'Speicher',
    ein: [
      { q: 'A', name: 'Setzen' },
      { q: 'B', name: 'Löschen' },
    ],
    aus: ['Q'],
    vorrat: ['nand', 'nicht'],
    folge: true,
    // Ruhe ist 0; ein kurzer Impuls setzt oder löscht, danach muss der Wert stehen bleiben
    proben: [
      { ein: [1, 0], aus: [1] },
      { ein: [0, 0], aus: [1] },
      { ein: [0, 1], aus: [0] },
      { ein: [0, 0], aus: [0] },
      { ein: [1, 0], aus: [1] },
      { ein: [0, 0], aus: [1] },
    ],
  },
];
export function pruefe(a: Schaltaufgabe, sch: Schaltung): { ergebnisse: number[][]; richtig: boolean } {
  let z: Zustand = {},
    richtig = sch.aus.length === a.aus.length && sch.aus.every((q) => q !== null);
  const ergebnisse = a.proben.map((p) => {
    const e = Object.fromEntries(a.ein.map((x, i) => [x.q, p.ein[i]!]));
    const r = rechne(sch, e, a.folge ? z : {});
    z = r.zustand;
    if (r.schwingt || r.aus.some((v, i) => v !== p.aus[i])) richtig = false;
    return r.aus;
  });
  return { ergebnisse, richtig };
}
export const transistoren = (sch: Schaltung): number =>
  sch.gatter.reduce((s, g) => s + GATTER[g.art].transistoren, 0);
/** Entfernt ein Gatter samt aller Drähte daran */
export function ohne(sch: Schaltung, id: number): Schaltung {
  const q = `g${id}`,
    w = (x: Quelle | null): Quelle | null => (x === q ? null : x);
  return {
    gatter: sch.gatter.filter((g) => g.id !== id).map((g) => ({ ...g, ein: g.ein.map(w) })),
    aus: sch.aus.map(w),
  };
}
