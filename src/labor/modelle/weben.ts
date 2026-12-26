/**
 * Ein Gewebe als Folge von Karten. Jede Karte sagt für jeden Kettfaden, ob er steigt (1) oder unten
 * bleibt (0). Nach `n` Karten und `n` Fäden wiederholt sich das Muster.
 */
export interface Muster {
  n: number;
  /** eine Zahl je Karte, Bit x = Kettfaden x steigt */
  z: readonly number[];
}
/** Mehr Fäden darf ein Faden nicht überspringen, sonst bleibt er hängen */
export const GRENZE = 7;

export const leer = (n: number): Muster => ({ n, z: Array.from({ length: n }, () => 0) });
export const steigt = (m: Muster, x: number, y: number): boolean =>
  !!((m.z[((y % m.n) + m.n) % m.n]! >> (((x % m.n) + m.n) % m.n)) & 1);
export function setze(m: Muster, x: number, y: number, an: boolean): Muster {
  const z = [...m.z],
    X = x % m.n,
    Y = y % m.n;
  z[Y] = an ? z[Y]! | (1 << X) : z[Y]! & ~(1 << X);
  return { n: m.n, z };
}
export const aus = (n: number, f: (x: number, y: number) => boolean): Muster => ({
  n,
  z: Array.from({ length: n }, (_, y) =>
    Array.from({ length: n }, (_, x) => (f(x, y) ? 1 << x : 0)).reduce((a, b) => a | b, 0),
  ),
});
export const umgekehrt = (m: Muster): Muster => aus(m.n, (x, y) => !steigt(m, x, y));
/** Größerer Rapport: das alte Muster wiederholt sich. Kleinerer: seine linke obere Ecke bleibt */
export const aufGroesse = (m: Muster, n: number): Muster => aus(n, (x, y) => steigt(m, x, y));

export interface Lauf {
  /** Schussfaden (eine Reihe) oder Kettfaden (eine Spalte) */
  schuss: boolean;
  /** Nummer der Reihe oder Spalte */
  i: number;
  von: number;
  /** Zahl der übersprungenen Fäden; Infinity, wenn der Faden nirgends eintaucht */
  l: number;
  /** liegt der Faden dabei auf der Vorderseite? */
  vorn: boolean;
}
/** Alle freien Strecken, die ein Faden zurücklegt, über den Rand der Wiederholung hinweg gezählt */
export function strecken(m: Muster): Lauf[] {
  const r: Lauf[] = [];
  for (const schuss of [true, false])
    for (let i = 0; i < m.n; i++) {
      const w = Array.from({ length: m.n }, (_, k) => (schuss ? steigt(m, k, i) : steigt(m, i, k)));
      const start = w.findIndex((v, k) => v !== w[(k + m.n - 1) % m.n]);
      // Kette vorn heißt: Loch. Der Schuss liegt dort hinten, und umgekehrt
      if (start < 0) {
        r.push({ schuss, i, von: 0, l: Infinity, vorn: w[0]! !== schuss });
        continue;
      }
      for (let k = 0; k < m.n;) {
        const von = (start + k) % m.n,
          v = w[von]!;
        let l = 1;
        while (l < m.n && w[(von + l) % m.n] === v) l++;
        r.push({ schuss, i, von, l, vorn: v !== schuss });
        k += l;
      }
    }
  return r;
}
export const laengste = (m: Muster): number => Math.max(...strecken(m).map((s) => s.l));
export const zuLang = (m: Muster, grenze = GRENZE): Lauf[] => strecken(m).filter((s) => s.l > grenze);

/** Anteil der Kreuzungen, an denen ein Faden die Seite wechselt. Leinwand hat 1, mehr geht nicht */
export function wechsel(m: Muster): number {
  let k = 0;
  for (let y = 0; y < m.n; y++)
    for (let x = 0; x < m.n; x++)
      k += Number(steigt(m, x, y) !== steigt(m, x + 1, y)) + Number(steigt(m, x, y) !== steigt(m, x, y + 1));
  return k / (2 * m.n * m.n);
}
const spalte = (m: Muster, x: number): number => m.z.reduce((s, z, y) => s | (((z >> x) & 1) << y), 0);
/** Fäden, die immer gemeinsam steigen, hängen an einem Schaft. So viele Schäfte braucht das Muster */
export const schaefte = (m: Muster): number =>
  new Set(Array.from({ length: m.n }, (_, x) => spalte(m, x))).size;

/**
 * Hängt der Stoff zusammen? Ein Faden liegt über dem anderen: Das ergibt ein Netz aus Pfeilen. Kommt man
 * darin von jedem Faden zu jedem, hält alles einander fest (Clapham 1980). Sonst liegt eine Lage lose
 * obenauf; zurück kommen ihre Fäden, als Bits für Schuss und Kette.
 */
export function lose(m: Muster): { schuss: number; kette: number } | null {
  const n = m.n,
    alle = 2 * n;
  // a → b: a liegt über b. Knoten 0…n−1 sind Schussfäden, danach die Kettfäden
  const ueber = (a: number, b: number): boolean =>
    a < n === b < n ? false : a < n ? !steigt(m, b - n, a) : steigt(m, a - n, b);
  const weit = (s: number): Set<number> => {
    const da = new Set([s]),
      offen = [s];
    while (offen.length) {
      const a = offen.pop()!;
      for (let b = 0; b < alle; b++)
        if (!da.has(b) && ueber(a, b)) {
          da.add(b);
          offen.push(b);
        }
    }
    return da;
  };
  const w = Array.from({ length: alle }, (_, i) => weit(i));
  if (w[0]!.size === alle && w.every((x) => x.has(0))) return null;
  let schuss = 0,
    kette = 0;
  // Obenauf liegt, wen nur erreicht, wer selbst von ihm aus erreichbar ist
  for (let i = 0; i < alle; i++)
    if (w.every((x, k) => !x.has(i) || w[i]!.has(k))) {
      if (i < n) schuss |= 1 << i;
      else kette |= 1 << (i - n);
    }
  return { schuss, kette };
}

export type Bindung = 'leinwand' | 'koeper' | 'atlas';
export function bindung(m: Muster): Bindung | null {
  const { n } = m,
    dreh = (z: number, k: number): number => ((z << k) | (z >> (n - k))) & ((1 << n) - 1),
    voll = (1 << n) - 1;
  if (wechsel(m) === 1) return 'leinwand';
  if (m.z.some((z) => z === 0 || z === voll)) return null;
  // Köper: jede Karte ist die vorige, um einen Faden versetzt
  for (const k of [1, n - 1]) if (m.z.every((z, y) => m.z[(y + 1) % n] === dreh(z, k))) return 'koeper';
  // Atlas: ein Bindungspunkt je Karte und je Faden, nie zwei nebeneinander, auch nicht über Eck
  for (const q of [m, umgekehrt(m)]) {
    const p = q.z.map((z) => (z && !(z & (z - 1)) ? Math.log2(z) : -1));
    if (p.includes(-1) || new Set(p).size < n) continue;
    if (p.every((x, y) => ![1, n - 1].includes((((p[(y + 1) % n]! - x) % n) + n) % n))) return 'atlas';
  }
  return null;
}

/** Setzt Bindungspunkte, bis kein Faden mehr zu weit frei liegt, so wie es ein Musterzeichner tut */
export function abbinden(m: Muster, grenze = GRENZE): Muster {
  let r = m;
  for (let runde = 0; runde < 24; runde++) {
    const lang = zuLang(r, grenze);
    if (!lang.length) break;
    const kipp = new Set<number>();
    for (const f of lang) {
      const l = Math.min(f.l, r.n),
        zellen = Array.from(
          { length: l },
          (_, k) => (f.schuss ? [(f.von + k) % r.n, f.i] : [f.i, (f.von + k) % r.n]) as [number, number],
        );
      // zuerst an den Stellen eines Achterbinders, damit die Punkte verstreut liegen
      const punkte = zellen.filter(([x, y]) => (x + y * 3) % 8 === 0);
      for (const [x, y] of runde < 4 && punkte.length
        ? punkte
        : [zellen[(l >> 1) + (runde % 3) - 1] ?? zellen[0]!])
        kipp.add(y * r.n + x);
    }
    for (const k of kipp)
      r = setze(r, k % r.n, Math.floor(k / r.n), !steigt(r, k % r.n, Math.floor(k / r.n)));
  }
  return r;
}

const bild = (s: string): Muster => {
  const z = s.trim().split(/\s+/);
  return aus(16, (x, y) => z[y]![x] === '#');
};
export const MOTIVE = {
  vogel: bild(`
    ................ ...........###.. ..........##.##. ..........###### ..........####.. ..##.....#####.. ..####..######.. ...###########..
    ....##########.. .....########... ......######.... ........#.#..... ........#.#..... .......##.##.... ................ ................`),
  rosette: bild(`
    ................ .......##....... ......####...... ..##..####..##.. ..###.####.###.. ...##########... ....###..###.... .#####....#####.
    .#####....#####. ....###..###.... ...##########... ..###.####.###.. ..##..####..##.. ......####...... .......##....... ................`),
  silizium: bild(`
    ................ ................ ...####......##. ..##..##.....##. ..##............ ..##........###. ...###.......##. .....##......##.
    ......##.....##. ......##.....##. ..##..##.....##. ...####.....#### ................ ................ ................ ................`),
} as const;
export type Motiv = keyof typeof MOTIVE;
