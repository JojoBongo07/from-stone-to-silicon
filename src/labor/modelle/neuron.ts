/**
 * Ein künstliches Neuron und kleine Netze daraus. Ein einzelnes Neuron lernt nach der Regel des
 * Perceptrons (Rosenblatt 1958), Netze mit Zwischenneuronen durch Rückrechnung des Fehlers.
 */
import { zufall } from '../../core/zufall.ts';

export interface Beispiel {
  /** beide Eingaben zwischen −1 und 1 */
  x: number;
  y: number;
  /** 1 = Kreis, 0 = Quadrat */
  art: 0 | 1;
}
export type Muster = 'haufen' | 'kreuz' | 'ring';

export function beispiele(m: Muster, seed = 5): Beispiel[] {
  const z = zufall(seed),
    l: Beispiel[] = [],
    streu = (r: number): [number, number] => {
      const a = z() * 6.2832,
        d = r * Math.sqrt(z());
      return [Math.cos(a) * d, Math.sin(a) * d];
    };
  if (m === 'haufen') {
    for (let i = 0; i < 40; i++) {
      const art = (i % 2) as 0 | 1,
        [dx, dy] = streu(0.4);
      l.push({ x: (art ? -0.36 : 0.38) + dx, y: (art ? 0.4 : -0.3) + dy, art });
    }
  } else if (m === 'kreuz') {
    for (let i = 0; i < 48; i++) {
      const e = i % 4,
        [dx, dy] = streu(0.3),
        sx = e & 1 ? 1 : -1,
        sy = e & 2 ? 1 : -1;
      l.push({ x: sx * 0.5 + dx, y: sy * 0.5 + dy, art: sx * sy < 0 ? 1 : 0 });
    }
  } else {
    for (let i = 0; i < 56; i++) {
      const innen = i % 5 < 2,
        a = z() * 6.2832,
        d = innen ? 0.36 * Math.sqrt(z()) : 0.66 + 0.26 * z();
      l.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, art: innen ? 1 : 0 });
    }
  }
  return l;
}
export interface Netz {
  /** Zahl der Zwischenneuronen; 0 ist ein einzelnes Neuron */
  mitte: number;
  /** je Zwischenneuron zwei Gewichte und eine Schwelle; ohne Zwischenneuronen die des einzigen Neurons */
  w: number[];
  /** Gewichte des letzten Neurons, zuletzt seine Schwelle */
  v: number[];
  /** Gedächtnis des Lernverfahrens */
  m: number[];
  q: number[];
  runde: number;
}
export function netz(mitte: number, seed: number): Netz {
  const z = zufall(seed),
    n = Math.max(1, mitte),
    w: number[] = [],
    v: number[] = [];
  for (let i = 0; i < n; i++) {
    // Linien, die zufällig gedreht durch die Mitte des Felds laufen
    const a = z() * 6.2832,
      g = mitte ? 1.6 + z() : 0.12;
    w.push(Math.cos(a) * g, Math.sin(a) * g, (z() - 0.5) * g * 0.8);
  }
  if (mitte) {
    for (let i = 0; i < mitte; i++) v.push((z() - 0.5) * 1.6);
    v.push((z() - 0.5) * 0.4);
  }
  const alle = w.length + v.length;
  return { mitte, w, v, m: new Array<number>(alle).fill(0), q: new Array<number>(alle).fill(0), runde: 0 };
}
/** Aus Drehung (Grad) und Verschiebung ein einzelnes Neuron */
export const ausLinie = (grad: number, weg: number): Netz => {
  const a = (grad * Math.PI) / 180,
    n = netz(0, 1);
  n.w = [Math.cos(a), Math.sin(a), -weg];
  return n;
};
export const linie = (n: Netz): { grad: number; weg: number } => {
  const [a, b, c] = n.w as [number, number, number],
    l = Math.hypot(a, b) || 1;
  return { grad: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360, weg: -c / l };
};
const sigma = (x: number): number => 1 / (1 + Math.exp(-x));
/** Zwischenwerte der Neuronen, −1 bis 1 */
export const zwischen = (n: Netz, x: number, y: number): number[] =>
  Array.from({ length: n.mitte }, (_, i) =>
    Math.tanh(n.w[i * 3]! * x + n.w[i * 3 + 1]! * y + n.w[i * 3 + 2]!),
  );
/** Antwort des Netzes: über 0,5 heißt Kreis */
export function antwort(n: Netz, x: number, y: number): number {
  if (!n.mitte) return n.w[0]! * x + n.w[1]! * y + n.w[2]! > 0 ? 1 : 0;
  let s = n.v[n.mitte]!;
  for (let i = 0; i < n.mitte; i++)
    s += n.v[i]! * Math.tanh(n.w[i * 3]! * x + n.w[i * 3 + 1]! * y + n.w[i * 3 + 2]!);
  return sigma(s);
}
export const richtig = (n: Netz, b: Beispiel): boolean => antwort(n, b.x, b.y) > 0.5 === (b.art === 1);
export const treffer = (n: Netz, l: readonly Beispiel[]): number =>
  l.reduce((s, b) => s + (richtig(n, b) ? 1 : 0), 0);

/** Regel des Perceptrons: Nur wenn das Beispiel falsch liegt, rückt die Linie ein Stück. Gibt zurück, ob sie rückte. */
export function ruecke(n: Netz, b: Beispiel, schritt = 0.06): boolean {
  n.runde++;
  if (richtig(n, b)) return false;
  const r = b.art ? schritt : -schritt;
  n.w[0]! += r * b.x;
  n.w[1]! += r * b.y;
  n.w[2]! += r;
  return true;
}
/** Eine Runde über alle Beispiele: Fehler vorwärts messen, rückwärts auf alle Gewichte verteilen (Verfahren Adam) */
export function lerne(n: Netz, l: readonly Beispiel[], rate = 0.05): number {
  const k = n.mitte,
    gw = new Array<number>(k * 3).fill(0),
    gv = new Array<number>(k + 1).fill(0);
  let fehler = 0;
  for (const b of l) {
    const h = zwischen(n, b.x, b.y);
    let s = n.v[k]!;
    for (let i = 0; i < k; i++) s += n.v[i]! * h[i]!;
    const p = sigma(s),
      d = (p - b.art) / l.length;
    fehler -= Math.log(Math.max(1e-9, b.art ? p : 1 - p)) / l.length;
    for (let i = 0; i < k; i++) {
      gv[i]! += d * h[i]!;
      const r = d * n.v[i]! * (1 - h[i]! ** 2);
      gw[i * 3]! += r * b.x;
      gw[i * 3 + 1]! += r * b.y;
      gw[i * 3 + 2]! += r;
    }
    gv[k]! += d;
  }
  n.runde++;
  const t = n.runde,
    setze = (reihe: number[], g: number[], ab: number): void =>
      g.forEach((x, i) => {
        const j = ab + i;
        n.m[j] = 0.9 * n.m[j]! + 0.1 * x;
        n.q[j] = 0.999 * n.q[j]! + 0.001 * x * x;
        reihe[i]! -= (rate * (n.m[j]! / (1 - 0.9 ** t))) / (Math.sqrt(n.q[j]! / (1 - 0.999 ** t)) + 1e-8);
      });
  setze(n.w, gw, 0);
  setze(n.v, gv, k * 3);
  return fehler;
}
