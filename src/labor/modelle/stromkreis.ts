/** Gleichstromnetz auf einem Steckbrett: Knotenpotentialverfahren mit Ersatzstromquellen. */
export type Bauteil = 'draht' | 'batterie' | 'lampe' | 'widerstand' | 'schalter';
export interface Teil {
  art: Bauteil;
  /** Schalter geschlossen */
  zu?: boolean;
  /** Batterie: Pluspol am zweiten Knoten */
  um?: boolean;
}
/** Schlüssel „x,y,w“ für waagerechte und „x,y,s“ für senkrechte Kanten ab Knoten (x, y) */
export type Brett = Record<string, Teil>;
export const SPALTEN = 6,
  ZEILEN = 4;
export const VOLT = 4.5,
  INNEN = 0.4,
  OHM: Record<Exclude<Bauteil, 'batterie' | 'schalter'>, number> = { draht: 0.01, lampe: 15, widerstand: 15 };
/** Leistung einer Lampe direkt an der Batterie */
export const VOLL = (VOLT / (OHM.lampe + INNEN)) ** 2 * OHM.lampe;

export const knoten = (x: number, y: number): number => y * SPALTEN + x;
export function enden(k: string): [number, number] {
  const [x, y, r] = k.split(',');
  const a = knoten(+x!, +y!);
  return [a, r === 'w' ? a + 1 : a + SPALTEN];
}
export const kanten = (): string[] => {
  const l: string[] = [];
  for (let y = 0; y < ZEILEN; y++)
    for (let x = 0; x < SPALTEN; x++) {
      if (x < SPALTEN - 1) l.push(`${x},${y},w`);
      if (y < ZEILEN - 1) l.push(`${x},${y},s`);
    }
  return l;
};

export interface Ergebnis {
  /** Strom vom ersten zum zweiten Knoten in A */
  strom: Record<string, number>;
  spannung: Record<string, number>;
  potential: number[];
  batteriestrom: number;
  kurzschluss: boolean;
}
export function loeseNetz(brett: Brett): Ergebnis {
  const n = SPALTEN * ZEILEN;
  const G = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === j ? 1e-9 : 0)),
  );
  const leit = (t: Teil): number =>
    t.art === 'batterie' ? 1 / INNEN : t.art === 'schalter' ? (t.zu ? 1 / OHM.draht : 0) : 1 / OHM[t.art];
  for (const [k, t] of Object.entries(brett)) {
    const [a, b] = enden(k),
      g = leit(t);
    G[a]![a]! += g;
    G[b]![b]! += g;
    G[a]![b]! -= g;
    G[b]![a]! -= g;
    if (t.art === 'batterie') {
      const q = (t.um ? -1 : 1) * VOLT * g;
      G[a]![n]! += q;
      G[b]![n]! -= q;
    }
  }
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(G[j]![i]!) > Math.abs(G[p]![i]!)) p = j;
    [G[i], G[p]] = [G[p]!, G[i]!];
    const d = G[i]![i]!;
    for (let j = i; j <= n; j++) G[i]![j]! /= d;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = G[r]![i]!;
      if (f) for (let j = i; j <= n; j++) G[r]![j]! -= f * G[i]![j]!;
    }
  }
  const v = G.map((z) => z[n]!);
  const strom: Record<string, number> = {},
    spannung: Record<string, number> = {};
  let bs = 0;
  for (const [k, t] of Object.entries(brett)) {
    const [a, b] = enden(k),
      u = v[a]! - v[b]!;
    const i = t.art === 'batterie' ? (u - (t.um ? -1 : 1) * VOLT) / INNEN : u * leit(t);
    strom[k] = Math.abs(i) < 1e-6 ? 0 : i;
    spannung[k] = Math.abs(u) < 1e-6 ? 0 : u;
    if (t.art === 'batterie') bs = Math.max(bs, Math.abs(i));
  }
  return { strom, spannung, potential: v, batteriestrom: bs, kurzschluss: bs > 3 };
}
/** Helligkeit jeder Lampe, 1 = volles Licht */
export function lampen(brett: Brett, e = loeseNetz(brett)): Record<string, number> {
  const l: Record<string, number> = {};
  for (const [k, t] of Object.entries(brett))
    if (t.art === 'lampe') l[k] = (e.strom[k]! ** 2 * OHM.lampe) / VOLL;
  return l;
}
export interface Befunde {
  leuchtet: number;
  reihe: boolean;
  neben: boolean;
  schalter: boolean;
}
export function untersuche(brett: Brett): Befunde {
  const e = loeseNetz(brett),
    h = lampen(brett, e),
    an = Object.entries(h).filter(([, p]) => p > 0.02);
  const stroeme = an.map(([k]) => Math.abs(e.strom[k]!));
  let schalter = false;
  for (const [k, t] of Object.entries(brett)) {
    if (t.art !== 'schalter') continue;
    const zu = lampen({ ...brett, [k]: { ...t, zu: true } }),
      auf = lampen({ ...brett, [k]: { ...t, zu: false } });
    const ids = Object.keys(zu);
    if (
      ids.length >= 2 &&
      ids.every((x) => zu[x]! > 0.1) &&
      ids.filter((x) => auf[x]! < 0.02).length === 1 &&
      ids.some((x) => auf[x]! > 0.1)
    )
      schalter = true;
  }
  return {
    leuchtet: an.length,
    reihe:
      an.length === 2 &&
      Object.keys(h).length === 2 &&
      an.every(([, p]) => p > 0.18 && p < 0.34) &&
      Math.abs(stroeme[0]! - stroeme[1]!) < 1e-4,
    neben: an.filter(([, p]) => p > 0.8).length >= 2,
    schalter,
  };
}
