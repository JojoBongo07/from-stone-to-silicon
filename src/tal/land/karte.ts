import { rausch } from '../../core/zufall.ts';
import { stufe, type Hoehe } from '../../three/landschaft.ts';
import type { BauId, WeltId } from '../typen.ts';

/** Die vier Täler als Gelände: eine Scheibe mit Halbmesser 10, der Wasserspiegel liegt bei 0. */
export type P = readonly [number, number];
export interface Karte {
  hoehe: Hoehe;
  /** 0 trocken … 1 nass; bestimmt Grün, Ufer und Wald am Wasser */
  nass: Hoehe;
  dorf: P;
  orte: Record<string, P>;
  /** Verlauf des Flusses oder Bachs, bergauf beginnend */
  fluss: P[];
  /** Mittelpunkte der Feldfluren mit Halbmessern */
  fluren: readonly (readonly [number, number, number, number])[];
  /** Hänge für Terrassen */
  hang: readonly (readonly [number, number, number, number])[];
  /** Dichte des Waldes ohne Zutun des Menschen */
  wald: Hoehe;
  /** Weide */
  weide: P;
  /** freie Bauplätze rund um den Ort, der erste ist der schönste */
  plaetze: readonly P[];
  /** Bauten, deren Platz die Landschaft vorgibt; dritte Zahl = Drehung in Grad */
  bauten: Partial<Record<BauId, readonly [number, number, number?]>>;
  /** Wege zu den Nachbarn, vom Ort nach draußen; `see` = übers Wasser */
  wege: Record<string, { p: readonly P[]; see?: boolean }>;
  /** Wasserleitung und Bahn */
  leitung: readonly P[];
  bahn: readonly P[];
  farben: {
    gras: string;
    trocken: string;
    wald: string;
    fels: string;
    hoch: string;
    ufer: string;
    grund: string;
    platz: string;
    tief: string;
    wasser: string;
    wasser2: string;
    himmel: string;
    dunst: string;
    schnee?: number;
  };
  baeume: readonly ('laub' | 'nadel' | 'schirm' | 'palme')[];
  /** Blickrichtung der Kamera */
  azimut: number;
}

/** Punkte einer weichen Kurve durch `l` */
export function kurve(l: readonly P[], n = 48): P[] {
  const aus: P[] = [],
    m = l.length - 1;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * m,
      k = Math.min(m - 1, Math.floor(t)),
      u = t - k;
    const a = l[Math.max(0, k - 1)]!,
      b = l[k]!,
      c = l[k + 1]!,
      d = l[Math.min(m, k + 2)]!;
    const f = (q: 0 | 1): number =>
      0.5 *
      (2 * b[q] +
        (c[q] - a[q]) * u +
        (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u +
        (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u);
    aus.push([f(0), f(1)]);
  }
  return aus;
}
/** Abstand zum Linienzug */
export function abstand(l: readonly P[]): Hoehe {
  return (x, z) => {
    let d = 1e9;
    for (let i = 0; i < l.length - 1; i++) {
      const [ax, az] = l[i]!,
        [bx, bz] = l[i + 1]!,
        dx = bx - ax,
        dz = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const q = (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2;
      if (q < d) d = q;
    }
    return Math.sqrt(d);
  };
}
const r = (x: number, z: number, w: number, s: number): number =>
  rausch(x / w + s * 3.7, s * 1.3, z / w - s) - 0.5;
/** Berg mit Graten: h in der Mitte, 0 am Rand r0 */
function berg(
  x: number,
  z: number,
  cx: number,
  cz: number,
  r0: number,
  h: number,
  s: number,
  schroff = 0.5,
): number {
  const d = Math.hypot(x - cx, z - cz) / r0;
  if (d >= 1.3) return 0;
  const g = 1 - Math.abs(r(x, z, r0 * 0.42, s) * 2),
    k = 1 - Math.abs(r(x, z, r0 * 0.17, s + 4) * 2);
  const v = Math.max(0, 1 - d * (1 - schroff * 0.28 * (g - 0.5)));
  return h * v ** 1.35 * (1 - schroff * 0.34 + schroff * (0.38 * g + 0.16 * k));
}
const nah = (x: number, z: number, [a, b]: P, w: number): number =>
  stufe(w, w * 0.55, Math.hypot(x - a, z - b));
const eben = (h: number, soll: number, t: number): number => h + (soll - h) * t;
/** Liegt der Punkt in einer Ellipse? 1 in der Mitte, 0 am Rand */
export const inEllipse = (x: number, z: number, e: readonly [number, number, number, number]): number =>
  Math.max(0, 1 - Math.hypot((x - e[0]) / e[2], (z - e[1]) / e[3]));

/* ------------------------------------------------------------------ Flusstal */
function aue(): Karte {
  const fluss = kurve(
    [
      [-3.9, -10.4],
      [-2.5, -7],
      [-2.4, -4.2],
      [0.6, -1.6],
      [0.7, 1.2],
      [2.7, 3.8],
      [2.4, 6.6],
      [3.6, 10.4],
    ],
    60,
  );
  const df = abstand(fluss),
    dorf: P = [-2.1, 1.7];
  const fluren = [
    [-3.4, 5.4, 3.2, 2.5],
    [-6.2, 2.0, 2.0, 1.9],
    [5.0, 2.7, 1.7, 2.6],
  ] as const;
  const hoehe: Hoehe = (x, z) => {
    const f = df(x, z);
    let h = 0.34 + 0.5 * stufe(1.2, 7, f) + r(x, z, 4.2, 1) * 0.5 * stufe(1, 4, f) + r(x, z, 1.4, 2) * 0.12;
    h +=
      berg(x, z, 0.8, -8.3, 4.6, 3.0, 3, 0.9) +
      berg(x, z, -7.0, -7.6, 4.2, 2.3, 5, 0.8) +
      berg(x, z, 6.0, -7.2, 3.8, 1.9, 7, 0.7);
    h +=
      berg(x, z, -6.6, -2.2, 3.2, 1.15, 9, 0.35) +
      berg(x, z, -8.6, 3.2, 2.0, 1.5, 11, 0.9) +
      berg(x, z, 8.6, -2.6, 3, 0.7, 13, 0.3);
    h = eben(h, 0.52, nah(x, z, dorf, 3.4));
    for (const e of fluren) h = eben(h, 0.42, stufe(0, 0.35, inEllipse(x, z, e)));
    const rand = stufe(1.35, 0.3, f);
    return h * (1 - rand) - 0.34 * rand;
  };
  return {
    hoehe,
    fluss,
    dorf,
    fluren,
    hang: [],
    nass: (x, z) => stufe(2.6, 0.5, df(x, z)),
    orte: {
      fluss: [0.7, 0.4],
      eichenhuegel: [-6.4, -1.7],
      steppe: [5.9, 0.0],
      feuersteinhang: [-4.6, -4.7],
      tonbank: [1.5, 3.9],
      salzquelle: [7.7, -2.2],
      sandbank: [3.4, 6.9],
      kupferberg: [1.3, -6.3],
      kalkfelsen: [-8.0, 3.4],
      roterhuegel: [4.9, -5.5],
      erdpech: [7.4, 5.0],
      schwarzerhang: [-6.6, -6.2],
    },
    wald: (x, z) => {
      const f = df(x, z);
      return (
        Math.max(
          0.95 * stufe(4.6, 1.8, Math.hypot((x + 6.2) * 0.8, z + 2.4)),
          0.8 * stufe(1.7, 0.75, f),
          0.75 * stufe(-3.4, -6, z),
          0.55 * stufe(0.44, 0.62, rausch(x / 2.6 + 9, 3, z / 2.6)),
        ) *
        stufe(2.2, 1.5, hoehe(x, z)) *
        (x > 3.4 && z > -3.6 ? 0.28 : 1)
      );
    },
    weide: [6.1, -0.4],
    plaetze: [
      [-4.4, 0.0],
      [-0.6, 3.6],
      [-4.6, 2.9],
      [-2.4, -1.4],
      [-0.9, -0.6],
      [-5.0, 1.4],
      [0.4, 5.6],
      [4.2, -1.2],
      [5.6, 5.4],
      [-1.0, 7.9],
      [-6.6, 5.6],
      [3.0, -3.3],
    ],
    bauten: {
      hafen: [1.7, 2.6, 60],
      muehle: [-1.0, -2.6, 40],
      zeche: [-5.9, -5.6, 30],
      windpark: [-7.4, -0.8, 20],
      rennofen: [3.6, -4.4],
      kanal: [-1.4, 4.4],
    },
    wege: {
      passleute: {
        p: [
          [-2.1, 1.7],
          [-1.2, -1.0],
          [-0.6, -4.2],
          [-0.3, -7.4],
          [-1.0, -10],
        ],
      },
      unterlauf: {
        p: [
          [1.7, 2.8],
          [2.8, 4.4],
          [2.5, 6.6],
          [3.5, 10],
        ],
        see: true,
      },
      reiter: {
        p: [
          [-2.1, 1.7],
          [1.0, 1.4],
          [4.4, 0.4],
          [7.4, 0.6],
          [10, 0.4],
        ],
      },
    },
    leitung: [
      [-6.0, -3.4],
      [-4.7, -1.9],
      [-3.4, -0.3],
      [-2.5, 0.9],
    ],
    bahn: [
      [-5.6, -5.2],
      [-3.6, -2.6],
      [-3.7, 0.2],
      [-3.9, 3.4],
      [-1.4, 5.9],
      [2.4, 6.0],
      [6.4, 4.6],
      [9.9, 3.4],
    ],
    farben: {
      gras: '#8d9a4f',
      trocken: '#bba768',
      wald: '#6b7a41',
      fels: '#9b9082',
      hoch: '#a79f94',
      ufer: '#b8a67c',
      grund: '#6f6a4f',
      platz: '#b59b72',
      tief: '#57493a',
      wasser: '#37606a',
      wasser2: '#84aaa8',
      himmel: '#8fb2c6',
      dunst: '#e4dcc6',
    },
    baeume: ['laub', 'laub', 'nadel'],
    azimut: 0.12,
  };
}
/* ------------------------------------------------------------------- Savanne */
function savanne(): Karte {
  const fluss = kurve(
    [
      [-10.4, -5.0],
      [-6.8, -4.0],
      [-4.2, -1.0],
      [-2.2, 0.8],
      [-1.4, 3.6],
      [1.6, 5.2],
      [4.6, 7.0],
      [6.4, 10],
    ],
    60,
  );
  const df = abstand(fluss),
    dorf: P = [1.4, 1.2];
  const fluren = [
    [4.9, 3.2, 2.9, 2.0],
    [2.0, -2.2, 2.2, 1.6],
    [-4.8, 3.6, 2.2, 2.0],
  ] as const;
  const hoehe: Hoehe = (x, z) => {
    const f = df(x, z);
    let h = 0.36 + 0.28 * stufe(1, 6, f) + r(x, z, 4.6, 21) * 0.34 * stufe(1, 4, f) + r(x, z, 1.3, 22) * 0.09;
    // Inselberge: runde Granitkuppeln
    for (const [a, b, w, q, s] of [
      [-4.2, -6.4, 2.1, 1.9, 1],
      [-2.6, -7.6, 1.6, 1.3, 2],
      [6.9, -6.0, 2.3, 1.5, 3],
      [8.4, -3.6, 1.5, 0.9, 4],
      [-7.8, 6.2, 1.7, 0.9, 5],
    ] as const) {
      const d = Math.hypot((x - a) * (1 + 0.2 * Math.sin(s * 5)), z - b) / w;
      if (d < 1) h += q * Math.sqrt(1 - d * d) * (0.86 + r(x, z, 0.9, 30 + s) * 0.42);
    }
    h += berg(x, z, 0.6, -10.2, 4.2, 1.2, 25, 0.3);
    h = eben(h, 0.5, nah(x, z, dorf, 3.3));
    for (const e of fluren) h = eben(h, 0.44, stufe(0, 0.35, inEllipse(x, z, e)));
    const rand = stufe(1.15, 0.28, f);
    return h * (1 - rand) - 0.3 * rand;
  };
  return {
    hoehe,
    fluss,
    dorf,
    fluren,
    hang: [[-2.8, -4.4, 1.5, 1.2]],
    nass: (x, z) => stufe(2.0, 0.4, df(x, z)),
    orte: {
      fluss: [-1.9, 1.6],
      galeriewald: [-5.0, -1.6],
      grasland: [6.4, -1.0],
      steinfeld: [-3.6, -4.7],
      termitenhuegel: [3.9, -4.2],
      roteerde: [0.2, -5.4],
      goldsand: [3.4, 6.6],
      zinnkies: [-7.6, 1.0],
      quarzbank: [-1.4, 7.0],
      kalkfelsen: [6.6, -4.5],
      schwarzerhang: [0.4, -8.4],
      erdpech: [8.5, 1.6],
    },
    wald: (x, z) =>
      Math.max(
        0.98 * stufe(1.9, 0.7, df(x, z)),
        0.34 * stufe(0.4, 0.7, rausch(x / 2.2 + 4, 8, z / 2.2)) + 0.05,
      ) * stufe(1.4, 0.9, hoehe(x, z)),
    weide: [6.8, -0.8],
    plaetze: [
      [-0.9, -0.9],
      [3.4, 0.0],
      [0.2, 3.4],
      [3.6, 5.0],
      [-0.2, -2.6],
      [5.6, 0.6],
      [-3.6, 1.6],
      [-3.3, 5.6],
      [7.0, 4.0],
      [4.6, -2.6],
      [-5.8, 6.4],
      [1.4, 8.0],
    ],
    bauten: {
      hafen: [-1.0, 3.0, -120],
      muehle: [-2.9, -0.4, 30],
      zeche: [1.2, -7.4],
      windpark: [6.8, -7.2, 10],
      rennofen: [1.4, -4.6],
      kanal: [0.6, 5.0],
    },
    wege: {
      seeufer: {
        p: [
          [-1.0, 3.2],
          [1.6, 5.2],
          [4.6, 7.0],
          [6.2, 9.6],
        ],
        see: true,
      },
      waldleute: {
        p: [
          [1.4, 1.2],
          [-1.2, -1.2],
          [-4.2, -2.8],
          [-7.2, -1.8],
          [-10, -1.4],
        ],
      },
      karawanen: {
        p: [
          [1.4, 1.2],
          [2.6, -2.8],
          [3.0, -6.0],
          [2.6, -10],
        ],
      },
    },
    leitung: [
      [-1.2, -4.6],
      [-0.6, -3.2],
      [0.1, -1.6],
      [0.8, 0.2],
    ],
    bahn: [
      [1.0, -7.0],
      [-1.0, -5.2],
      [-1.2, -2.6],
      [0.6, -1.0],
      [3.2, -0.9],
      [5.2, 1.0],
      [7.2, 3.4],
      [9.8, 4.4],
    ],
    farben: {
      gras: '#b3a053',
      trocken: '#c9ab6a',
      wald: '#7f8a43',
      fels: '#94806c',
      hoch: '#a08c78',
      ufer: '#c6a877',
      grund: '#7b6a4d',
      platz: '#b97a4c',
      tief: '#8a4a2c',
      wasser: '#5a6c5c',
      wasser2: '#a8ab8b',
      himmel: '#93b2c0',
      dunst: '#ead9b8',
    },
    baeume: ['schirm', 'laub', 'schirm'],
    azimut: -0.1,
  };
}
/* --------------------------------------------------------------------- Küste */
function kueste(): Karte {
  const fluss = kurve(
    [
      [-0.4, -5.2],
      [1.4, -3.4],
      [0.9, -1.6],
      [2.4, 0.4],
      [2.5, 3.0],
    ],
    40,
  );
  const df = abstand(fluss),
    dorf: P = [-0.4, 0.6];
  /** Küstenlinie: Land liegt bei kleinerem z */
  const linie = (x: number): number =>
    2.7 +
    0.9 * Math.sin(x * 0.62 + 0.6) +
    1.3 * stufe(-5, -9, x) * -1 +
    1.0 * stufe(4.5, 8, x) -
    1.3 * Math.exp(-(((x + 2.6) / 1.5) ** 2)) +
    r(x, 0, 1.3, 40) * 0.7;
  const fluren = [
    [4.7, -0.8, 2.2, 1.6],
    [-3.6, -2.4, 2.1, 1.6],
    [5.2, 1.7, 1.5, 0.9],
  ] as const;
  const land: Hoehe = (x, z) => linie(x) - z;
  const hoehe: Hoehe = (x, z) => {
    const l = land(x, z),
      f = df(x, z);
    let h =
      0.42 * stufe(0, 0.9, l) +
      0.24 * stufe(1, 5, l) +
      r(x, z, 3, 41) * 0.4 * stufe(0.6, 3, l) +
      r(x, z, 1.1, 42) * 0.1 * stufe(0.3, 1.2, l);
    // Vulkan mit flachem Krater
    const v = Math.hypot(x + 2.4, z + 6.7) / 5.4;
    if (v < 1)
      h += Math.min(3.5, 4.4 * (1 - v) ** 1.9) * (1 + r(x, z, 0.8, 43) * 0.16) - 0.45 * stufe(0.14, 0.04, v);
    h +=
      berg(x, z, 6.4, -6.4, 3.8, 1.8, 45, 0.5) * stufe(0, 2, l) +
      berg(x, z, -8.4, -1.6, 2.7, 1.5, 46, 0.9) * stufe(-0.2, 0.7, l);
    h = eben(h, 0.46, nah(x, z, dorf, 2.7) * stufe(0.3, 1.2, l));
    for (const e of fluren) h = eben(h, 0.34, stufe(0, 0.35, inEllipse(x, z, e)) * stufe(0.2, 0.8, l));
    const see =
      -0.12 -
      0.6 * stufe(0, 3.4, -l) +
      0.34 * Math.exp(-(((Math.hypot(x + 4.8, z - 6.0) - 1.1) / 0.55) ** 2));
    h = l > 0 ? h - 0.12 * stufe(0.35, 0, l) : see;
    const rand = stufe(0.8, 0.2, f) * stufe(-0.4, 0.4, l);
    return h * (1 - rand) - 0.22 * rand;
  };
  return {
    hoehe,
    fluss,
    dorf,
    fluren,
    hang: [
      [-5.4, -3.4, 1.6, 1.4],
      [3.0, -4.2, 1.7, 1.2],
    ],
    nass: (x, z) => stufe(1.4, 0.3, df(x, z)) * 0.6 + 0.4,
    orte: {
      riff: [-4.8, 6.0],
      kuestenwald: [-5.8, -1.4],
      lichtung: [3.2, -2.2],
      steinkliff: [-8.0, 0.0],
      salzpfannen: [4.0, 2.2],
      tonbank: [1.6, -4.2],
      korallenkalk: [7.8, 0.4],
      schwarzerstrand: [-2.7, 1.5],
      quarzstrand: [6.9, 3.1],
      schwarzerhang: [5.4, -5.4],
      erdpech: [8.3, -2.6],
    },
    wald: (x, z) =>
      Math.max(0.95 * stufe(0.22, 0.45, rausch(x / 2.4 + 2, 5, z / 2.4)), 0.5) *
      stufe(0.35, 1.0, land(x, z)) *
      stufe(2.5, 1.7, hoehe(x, z)) *
      (Math.hypot(x - 3.2, z + 2.2) < 1.3 ? 0.15 : 1),
    weide: [3.4, -2.6],
    plaetze: [
      [-2.4, -0.7],
      [1.0, -1.7],
      [-1.0, -2.4],
      [3.6, 0.3],
      [-4.6, -0.2],
      [2.4, -3.6],
      [-0.4, -4.2],
      [6.8, -1.2],
      [5.9, -3.0],
      [-6.6, -3.4],
      [6.2, 0.9],
      [-6.4, 0.9],
    ],
    bauten: {
      hafen: [-0.6, 2.7, 0],
      muehle: [1.7, -1.4, 60],
      zeche: [4.9, -4.9],
      windpark: [6.3, -6.4, 0],
      rennofen: [-3.5, 0.3],
      kanal: [3.4, -0.9],
    },
    wege: {
      inselleute: {
        p: [
          [-0.6, 3.2],
          [-1.4, 5.4],
          [-6.2, 7.8],
        ],
        see: true,
      },
      festland: {
        p: [
          [-0.6, 3.2],
          [2.4, 6.0],
          [6.0, 8.0],
        ],
        see: true,
      },
      gewuerzhaendler: {
        p: [
          [-0.6, 3.2],
          [0.6, 6.2],
          [0.4, 10],
        ],
        see: true,
      },
    },
    leitung: [
      [-2.0, -4.6],
      [-1.6, -3.0],
      [-1.1, -1.6],
      [-0.7, -0.4],
    ],
    bahn: [
      [4.6, -4.4],
      [2.6, -2.7],
      [0.6, -3.0],
      [-1.8, -2.0],
      [-3.2, -0.6],
      [-5.2, 0.4],
      [-7.2, 1.2],
      [-8.8, 1.6],
    ],
    farben: {
      gras: '#759048',
      trocken: '#a7a45c',
      wald: '#4f6e3a',
      fels: '#6f665c',
      hoch: '#7d6f64',
      ufer: '#d8c79a',
      grund: '#4f7f7c',
      platz: '#b09a76',
      tief: '#4d4238',
      wasser: '#24616e',
      wasser2: '#7fb9b6',
      himmel: '#86b0c8',
      dunst: '#dfe3da',
      schnee: 3.05,
    },
    baeume: ['laub', 'palme', 'laub'],
    azimut: 0.05,
  };
}
/* ------------------------------------------------------------------ Hochland */
function hochland(): Karte {
  const fluss = kurve(
    [
      [-0.6, -7.2],
      [0.1, -5.0],
      [-0.4, -3.4],
      [1.6, -1.6],
      [2.6, 0.0],
    ],
    40,
  );
  const ab = kurve(
    [
      [4.6, 2.8],
      [5.6, 4.4],
      [5.4, 6.4],
      [6.6, 9.9],
    ],
    30,
  );
  const df = abstand(fluss),
    da = abstand(ab),
    dorf: P = [-1.6, 2.1];
  const fluren = [
    [-4.6, 4.4, 2.2, 1.8],
    [-0.6, 6.0, 2.5, 1.7],
    [3.0, 5.4, 1.5, 1.3],
  ] as const;
  const see: Hoehe = (x, z) => Math.hypot((x - 3.5) / 1.25, z - 1.2) + r(x, z, 1.6, 60) * 0.9;
  const hoehe: Hoehe = (x, z) => {
    const f = Math.min(df(x, z), da(x, z)),
      s = see(x, z);
    let h = 0.4 + r(x, z, 3.2, 61) * 0.4 + r(x, z, 1.2, 62) * 0.12;
    h +=
      berg(x, z, -4.6, -7.4, 4.8, 4.3, 63, 1) +
      berg(x, z, 2.6, -8.6, 4.3, 4.6, 64, 1) +
      berg(x, z, 7.6, -5.2, 3.9, 3.0, 65, 0.9) +
      berg(x, z, -8.8, 0.0, 3.9, 2.4, 66, 0.7);
    h += berg(x, z, 8.8, 3.6, 2.6, 1.5, 67, 0.7) + berg(x, z, -8.4, 6.6, 2.8, 1.4, 68, 0.5);
    h = eben(h, 0.56, nah(x, z, dorf, 3.2) * stufe(1.9, 2.6, s));
    for (const e of fluren) h = eben(h, 0.48, stufe(0, 0.35, inEllipse(x, z, e)));
    const q = stufe(2.75, 1.7, s),
      rand = Math.max(stufe(0.85, 0.22, f), 0);
    h = h * (1 - q) - 0.42 * q;
    return h * (1 - rand) + Math.min(h, -0.2) * rand;
  };
  return {
    hoehe,
    fluss,
    dorf,
    fluren,
    hang: [
      [-5.6, 0.2, 2.2, 2.2],
      [-3.4, -2.6, 2.4, 1.6],
    ],
    nass: (x, z) => Math.max(stufe(4.0, 2.4, see(x, z)), stufe(1.2, 0.3, Math.min(df(x, z), da(x, z)))),
    orte: {
      bergsee: [3.4, 1.2],
      grashang: [-3.7, -1.7],
      nebelwald: [-7.0, 5.0],
      obsidianfeld: [-3.4, -4.4],
      tonbank: [1.0, 4.2],
      goldbach: [0.7, -3.0],
      kupferader: [3.6, -4.8],
      salzsee: [7.0, -0.9],
      zinnader: [-6.9, -3.2],
      kalkfelsen: [7.3, 3.4],
      eisenberg: [-1.7, -6.0],
      schwarzerhang: [6.3, -3.4],
    },
    wald: (x, z) =>
      Math.max(
        0.98 * stufe(4.2, 2.2, Math.hypot(x + 7, z - 5)),
        0.62 * stufe(0.42, 0.66, rausch(x / 2.1 + 6, 2, z / 2.1)),
        0.5 * stufe(1.4, 0.6, df(x, z)),
      ) * stufe(2.0, 1.2, hoehe(x, z)),
    weide: [-3.6, -0.4],
    plaetze: [
      [-3.4, 0.3],
      [0.4, 0.2],
      [-3.9, 2.6],
      [0.6, 3.0],
      [-1.4, -0.8],
      [-2.6, 7.8],
      [1.3, 6.9],
      [-6.2, 2.2],
      [4.4, 7.2],
      [2.9, 3.9],
      [-5.4, 7.0],
      [1.9, 8.6],
    ],
    bauten: {
      hafen: [1.5, 1.5, 90],
      muehle: [0.2, -2.0, 30],
      zeche: [5.7, -2.8],
      windpark: [-7.4, -0.2, 15],
      rennofen: [-1.0, -3.2],
      kanal: [-2.9, 3.9],
    },
    wege: {
      kuestenstreifen: {
        p: [
          [-1.6, 2.1],
          [-4.4, 2.0],
          [-7.4, 2.9],
          [-10, 2.6],
        ],
      },
      regenwald: {
        p: [
          [-1.6, 2.1],
          [0.8, 4.6],
          [2.4, 7.2],
          [2.0, 10],
        ],
      },
      jenseits: {
        p: [
          [-1.6, 2.1],
          [-0.8, -1.8],
          [-1.0, -4.2],
          [-1.0, -6.6],
          [-0.6, -10],
        ],
      },
    },
    leitung: [
      [-4.2, -3.0],
      [-3.4, -1.7],
      [-2.6, -0.2],
      [-1.9, 1.0],
    ],
    bahn: [
      [5.4, -2.4],
      [3.0, -2.6],
      [0.2, -1.1],
      [-2.8, -0.6],
      [-4.2, 1.6],
      [-2.8, 5.0],
      [-1.0, 7.8],
      [-1.6, 9.8],
    ],
    farben: {
      gras: '#a09a55',
      trocken: '#bfa76a',
      wald: '#61713f',
      fels: '#87796c',
      hoch: '#9a8d82',
      ufer: '#b4a47e',
      grund: '#4c6a68',
      platz: '#ab9068',
      tief: '#584838',
      wasser: '#275a72',
      wasser2: '#7fb0bd',
      himmel: '#6f9dc0',
      dunst: '#dfe2e0',
      schnee: 2.35,
    },
    baeume: ['nadel', 'laub', 'nadel'],
    azimut: -0.05,
  };
}

const bau: Record<WeltId, () => Karte> = { aue, savanne, kueste, hochland };
const lager = new Map<WeltId, Karte>();
export function karte(w: WeltId): Karte {
  let k = lager.get(w);
  if (!k) lager.set(w, (k = bau[w]()));
  return k;
}
