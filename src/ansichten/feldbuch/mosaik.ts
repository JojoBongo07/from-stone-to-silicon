import { zufall } from '../../core/zufall.ts';

export type Punkt = readonly [number, number];
export interface Korn {
  /** Nummer der Epoche und des Eintrags darin */
  e: number;
  i: number;
  form: Punkt[];
  mitte: Punkt;
}

/**
 * Teilt eine Fläche in Epochen und jede Epoche in so viele Körner, wie sie Einträge hat. Früh sind die Körner
 * unregelmäßig, spät fast ein Raster: vom Gebrochenen zum Geordneten. Zellen sind Voronoi-Zellen, durch
 * Halbebenen beschnitten; bei höchstens ein paar Dutzend je Epoche ist das schnell genug.
 */
export function mosaik(anzahl: readonly number[], b: number, h: number, hochkant = false): Korn[] {
  const n = anzahl.length,
    aus: Korn[] = [],
    z = zufall(4711);
  anzahl.forEach((m, e) => {
    if (!m) return;
    // Hochkant liegt die jüngste Epoche oben, wie im Bohrkern der Startseite
    const r = hochkant
      ? { x: 0, y: ((n - 1 - e) / n) * h, b, h: h / n }
      : { x: (e / n) * b, y: 0, b: b / n, h };
    const wild = 1 - e / (n - 1);
    let saat = raster(m, r.b, r.h).map(
      ([x, y, sx, sy]) =>
        [r.x + x + (z() - 0.5) * sx * wild * 0.9, r.y + y + (z() - 0.5) * sy * (0.1 + wild * 0.8)] as [
          number,
          number,
        ],
    );
    let zellen = saat.map((s, i) => zelle(s, i, saat, r));
    // Einmal zur Mitte rücken, sonst entstehen Splitter
    saat = zellen.map((q) => [...schwerpunkt(q)] as [number, number]);
    zellen = saat.map((s, i) => zelle(s, i, saat, r));
    // Ältestes zuerst: quer von links nach rechts, hochkant von unten nach oben
    const folge = saat
      .map((_, i) => i)
      .sort((i, j) =>
        hochkant
          ? saat[i]![0] - saat[j]![0]
          : Math.round((saat[i]![0] - saat[j]![0]) / 6) || saat[j]![1] - saat[i]![1],
      );
    folge.forEach((k, i) => aus.push({ e, i, form: zellen[k]!, mitte: schwerpunkt(zellen[k]!) }));
  });
  return aus;
}
/** m Punkte möglichst quadratisch verteilt: Mitte und Zellgröße */
function raster(m: number, b: number, h: number): [number, number, number, number][] {
  const spalten = Math.max(1, Math.min(m, Math.round(Math.sqrt((m * b) / h)))),
    aus: [number, number, number, number][] = [];
  for (let s = 0, rest = m; s < spalten; s++) {
    const k = Math.round(rest / (spalten - s)),
      bs = b / spalten,
      hz = h / k;
    for (let i = 0; i < k; i++) aus.push([(s + 0.5) * bs, (i + 0.5) * hz, bs, hz]);
    rest -= k;
  }
  return aus;
}
function zelle(
  s: Punkt,
  i: number,
  alle: readonly Punkt[],
  r: { x: number; y: number; b: number; h: number },
): Punkt[] {
  let p: Punkt[] = [
    [r.x, r.y],
    [r.x + r.b, r.y],
    [r.x + r.b, r.y + r.h],
    [r.x, r.y + r.h],
  ];
  alle.forEach((q, j) => {
    if (j === i) return;
    // Behalten wird, was näher an s als an q liegt
    const nx = q[0] - s[0],
      ny = q[1] - s[1],
      c = (q[0] ** 2 + q[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2,
      f = (a: Punkt): number => a[0] * nx + a[1] * ny - c;
    const neu: Punkt[] = [];
    p.forEach((a, k) => {
      const d = p[(k + 1) % p.length]!,
        fa = f(a),
        fd = f(d);
      if (fa <= 0) neu.push(a);
      if (fa * fd < 0)
        neu.push([a[0] + ((d[0] - a[0]) * fa) / (fa - fd), a[1] + ((d[1] - a[1]) * fa) / (fa - fd)]);
    });
    p = neu;
  });
  return p;
}
function schwerpunkt(p: readonly Punkt[]): Punkt {
  let a = 0,
    x = 0,
    y = 0;
  p.forEach(([x0, y0], i) => {
    const [x1, y1] = p[(i + 1) % p.length]!,
      k = x0 * y1 - x1 * y0;
    a += k;
    x += (x0 + x1) * k;
    y += (y0 + y1) * k;
  });
  return Math.abs(a) < 1e-9 ? (p[0] ?? [0, 0]) : [x / (3 * a), y / (3 * a)];
}
