/**
 * Ortung nach Signallaufzeiten. Der Empfänger steht auf Meereshöhe auf einer kugelförmigen Erde. Jede gemessene
 * Entfernung legt ihn auf einen Kreis um den Punkt, über dem der Satellit steht. Geht seine Uhr falsch, sind
 * alle Kreise um dasselbe Stück zu groß oder zu klein.
 */
import { zufall } from '../../core/zufall.ts';

export const ERDE = 6371,
  BAHN = 26560;
/** Lichtgeschwindigkeit in Kilometern je Millisekunde */
export const LICHT = 299.792458;
const G = Math.PI / 180;
type V = readonly [number, number, number];

const punkt = (x: number, a: V, y: number, b: V): V => [
  x * a[0] + y * b[0],
  x * a[1] + y * b[1],
  x * a[2] + y * b[2],
];
const mal = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const eins = (a: V): V => punkt(1 / Math.hypot(...a), a, 0, a);
export type Ort = readonly [lon: number, lat: number];
export const richtung = ([lon, lat]: Ort): V => [
  Math.cos(lat * G) * Math.cos(lon * G),
  Math.cos(lat * G) * Math.sin(lon * G),
  Math.sin(lat * G),
];
export const alsOrt = (v: V): Ort => [
  Math.atan2(v[1], v[0]) / G,
  Math.asin(Math.max(-1, Math.min(1, v[2]))) / G,
];
/** Winkel zwischen zwei Orten in Grad */
export const winkel = (a: Ort, b: Ort): number =>
  Math.acos(Math.max(-1, Math.min(1, mal(richtung(a), richtung(b))))) / G;

export interface Satellit {
  id: number;
  /** Ort auf der Erde, über dem er steht */
  ort: Ort;
  /** Höhe über dem Horizont des Empfängers in Grad */
  hoch: number;
  /** wahre Entfernung in Kilometern */
  km: number;
}
export const entfernung = (grad: number): number =>
  Math.sqrt(ERDE ** 2 + BAHN ** 2 - 2 * ERDE * BAHN * Math.cos(grad * G));
/** Halbmesser des Standkreises in Grad für eine gemessene Entfernung */
export function kreis(km: number): number {
  return Math.acos(Math.max(-1, Math.min(1, (ERDE ** 2 + BAHN ** 2 - km ** 2) / (2 * ERDE * BAHN)))) / G;
}
/** Die Satelliten über dem Empfänger: 24 auf sechs Bahnen, 55 Grad gegen den Äquator geneigt */
export function himmel(ort: Ort, seed: number): Satellit[] {
  const z = zufall(seed),
    dreh = z() * 360,
    start = z() * 360,
    r: Satellit[] = [];
  for (let b = 0; b < 6; b++)
    for (let k = 0; k < 4; k++) {
      const u = (start + k * 90 + b * 15 + (k % 2) * 11) * G,
        n = (b * 60 + dreh) * G,
        i = 55 * G;
      const v: V = [
        Math.cos(u) * Math.cos(n) - Math.sin(u) * Math.cos(i) * Math.sin(n),
        Math.cos(u) * Math.sin(n) + Math.sin(u) * Math.cos(i) * Math.cos(n),
        Math.sin(u) * Math.sin(i),
      ];
      const s = alsOrt(v),
        w = winkel(ort, s),
        km = entfernung(w),
        hoch = Math.asin((BAHN * Math.cos(w * G) - ERDE) / km) / G;
      if (hoch > 12) r.push({ id: 0, ort: s, hoch, km });
    }
  return r.sort((a, b) => a.ort[0] - b.ort[0]).map((s, i) => ({ ...s, id: i + 1 }));
}

export interface Messung {
  ort: Ort;
  km: number;
}
/** Passendster Ort zu den Kreisen und wie weit sie ihn im Mittel verfehlen, in Kilometern */
export function passung(m: readonly Messung[]): { ort: Ort; rest: number } | null {
  if (m.length < 2) return null;
  const s = m.map((x) => richtung(x.ort)),
    c = m.map((x) => kreis(x.km));
  const fehl = (p: V): number =>
    Math.sqrt(
      s.reduce(
        (a, q, i) => a + ((Math.acos(Math.max(-1, Math.min(1, mal(p, q)))) / G - c[i]!) * G * ERDE) ** 2,
        0,
      ) / s.length,
    );
  let best: V | null = null,
    rest = Infinity;
  const pruefe = (p: V): void => {
    const f = fehl(p);
    if (f < rest) {
      rest = f;
      best = p;
    }
  };
  for (let i = 0; i < s.length; i++)
    for (let j = i + 1; j < s.length; j++) {
      const n = kreuz(s[i]!, s[j]!),
        q = mal(n, n),
        p0 = punkt(Math.cos(c[i]! * G) / q, kreuz(s[j]!, n), Math.cos(c[j]! * G) / q, kreuz(n, s[i]!)),
        h = 1 - mal(p0, p0);
      if (h <= 0) pruefe(eins(p0));
      else for (const v of [1, -1]) pruefe(eins(punkt(1, p0, v * Math.sqrt(h / q), n)));
    }
  // Fein nachstellen: Schritte nach Nord und Ost, solange es besser wird
  for (let schritt = 0.01; schritt > 1e-7; schritt *= 0.6)
    for (let k = 0; k < 6; k++) {
      const p: V = best!,
        ost = eins(kreuz(Math.abs(p[2]) > 0.99 ? [1, 0, 0] : [0, 0, 1], p)),
        nord = kreuz(p, ost),
        vor = rest;
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        pruefe(eins(punkt(1, p, 1, punkt(a * schritt, ost, b * schritt, nord))));
      if (rest === vor) break;
    }
  return { ort: alsOrt(best!), rest };
}

/** Messfehler je Satellit in Metern */
export const STREUUNG = 5;
/** Erwarteter Fehler des Orts in Metern, wenn Ost, Nord und die Uhr gesucht sind. Dicht stehende Satelliten schneiden sich schlecht */
export function genauigkeit(ort: Ort, l: readonly Satellit[]): number {
  if (l.length < 3) return Infinity;
  const p = richtung(ort),
    ost = eins(kreuz([0, 0, 1], p)),
    nord = kreuz(p, ost),
    a = [0, 0, 0, 0, 0, 0];
  for (const s of l) {
    const v = eins(punkt(BAHN, richtung(s.ort), -ERDE, p)),
      e = -mal(v, ost),
      n = -mal(v, nord);
    a[0]! += e * e;
    a[1]! += e * n;
    a[2]! += e;
    a[3]! += n * n;
    a[4]! += n;
    a[5]! += 1;
  }
  const [ee, en, e1, nn, n1, o] = a as [number, number, number, number, number, number];
  const det = ee * (nn * o - n1 * n1) - en * (en * o - n1 * e1) + e1 * (en * n1 - nn * e1);
  return det < 1e-9 ? Infinity : STREUUNG * Math.sqrt((nn * o - n1 * n1 + (ee * o - e1 * e1)) / det);
}
export const ORTE: readonly { name: string; ort: Ort }[] = [
  { name: 'Nairobi', ort: [36.82, -1.29] },
  { name: 'Lima', ort: [-77.04, -12.05] },
  { name: 'Kyōto', ort: [135.77, 35.01] },
  { name: 'Timbuktu', ort: [-3.01, 16.77] },
  { name: 'Samarkand', ort: [66.96, 39.65] },
  { name: 'Reykjavík', ort: [-21.94, 64.15] },
  { name: 'Auckland', ort: [174.76, -36.85] },
  { name: 'Mexiko-Stadt', ort: [-99.13, 19.43] },
];
