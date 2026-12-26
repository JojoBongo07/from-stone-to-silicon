import { HEUTE } from './time.ts';

/**
 * Gestauchte Zeitskala. Jede Epoche bekommt gleich viel Platz; die Knoten sind ihre Anfangsjahre.
 * In der Steinzeit wird nach dem Alter logarithmisch geteilt, sonst lägen fast alle Funde einer Epoche an
 * ihrem jüngeren Rand. Danach läuft die Zeit innerhalb einer Epoche gleichmäßig.
 */
export interface Zeitskala {
  /** Jahr → Lage 0…1 */
  lage(jahr: number): number;
  /** Lage 0…1 → Jahr */
  jahr(lage: number): number;
  /** Lage 0…1 → Nummer der Epoche */
  epoche(lage: number): number;
  readonly n: number;
}

const LOG_BIS = -5500;
const klemme = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

export function zeitskala(anfang: readonly number[], ende = HEUTE + 1): Zeitskala {
  const k = [...anfang, ende],
    n = anfang.length;
  const alter = (j: number): number => ende - j;
  const fach = (jahr: number): number => {
    let i = 0;
    while (i < n - 1 && jahr >= k[i + 1]!) i++;
    return i;
  };
  return {
    n,
    lage(jahr) {
      const j = klemme(jahr, k[0]!, ende),
        i = fach(j),
        a = k[i]!,
        b = k[i + 1]!;
      const f =
        a < LOG_BIS ? Math.log(alter(a) / alter(j)) / Math.log(alter(a) / alter(b)) : (j - a) / (b - a);
      return (i + klemme(f, 0, 1)) / n;
    },
    jahr(lage) {
      const x = klemme(lage, 0, 1) * n,
        i = Math.min(n - 1, Math.floor(x)),
        f = x - i,
        a = k[i]!,
        b = k[i + 1]!;
      return a < LOG_BIS ? ende - alter(a) * (alter(b) / alter(a)) ** f : a + (b - a) * f;
    },
    epoche: (lage) => Math.min(n - 1, Math.floor(klemme(lage, 0, 1) * n + 1e-9)),
  };
}

/** Auf eine Genauigkeit runden, die zur Tiefe der Zeit passt: vor 1,8 Mio. Jahren zählt kein Jahrhundert. */
export function rundeJahr(jahr: number): number {
  // Wie jahrText: jenseits von 35 000 Jahren zählt das Alter ohne die 2000 Jahre seit der Zeitenwende
  const a = jahr <= -35_000 ? -jahr : HEUTE - jahr;
  const s =
    a > 1e6 ? 1e5 : a > 1e5 ? 1e4 : a > 1.7e4 ? 1e3 : a > 7000 ? 100 : a > 2500 ? 50 : a > 1100 ? 10 : 1;
  const g = Math.round(a / s) * s;
  return jahr <= -35_000 ? -g : jahr <= -15_000 ? HEUTE - g : Math.round(jahr / s) * s;
}
