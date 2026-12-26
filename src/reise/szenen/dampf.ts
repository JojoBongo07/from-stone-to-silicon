import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur, type FigurWahl } from '../../three/figuren.ts';
import {
  Bau,
  GRAD,
  blatt,
  dreh,
  extr,
  huelse,
  kasten,
  kugel,
  lege,
  quader,
  ring,
  rohr,
  rundum,
  unruhe,
  verbinde,
  verforme,
  zahnrad,
  zyl,
  type Geo,
  type P2,
  type V3,
} from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  busch,
  gras,
  huegel,
  laubbaum,
  randStoff,
  rauch,
  stab,
  streu,
  stufe,
} from '../../three/landschaft.ts';
import { feldstein, flamme } from '../../three/natur.ts';
import { stoff } from '../../three/stoff.ts';
import type { Szenenbau } from '../welt.ts';
import {
  Platz,
  Werk,
  arkade,
  fass,
  fenster,
  gelaender,
  gelenk,
  kiste,
  leiter,
  nachtglas,
  raum,
  rumpf,
  satteldach,
  segel,
  spanne,
  streifen,
  tisch,
  wasserrad,
} from './teile.ts';

/** Sonnenuntergang über Coalbrookdale: Hochofen, Newcomens Pumpe, Watts Maschine mit Weberei, Bahn, Eiserne Brücke. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 24;
  const h = huegel(33, 0.5, 7);
  const NX = 0.79,
    NZ = 0.62; // Normale des Flusses
  const quer = (x: number, z: number): number => x * NX + z * NZ;
  const fluss = (x: number, z: number): number => {
    const s = quer(x, z) + 0.35 * Math.sin((x - z) * 0.18);
    return stufe(11.0, 12.0, s) * stufe(19.6, 18.6, s);
  };
  const W = -1.1;
  const gel = new Gelaende(
    r,
    (x, z) => {
      const f = fluss(x, z);
      const berg = 7.0 * stufe(-11.5, -17, z + 0.06 * x) * (1 - 0.3 * stufe(-4, 14, x));
      return (0.25 + berg + h(x, z) * stufe(-13, -18, z)) * (1 - f) - 2.4 * f;
    },
    W,
  );
  const GZ = 10.6,
    GW = 6,
    gw = GW * GRAD; // Gleis
  const gleis = (x: number, z: number): number => Math.abs(x * Math.sin(gw) + (z - GZ) * Math.cos(gw));
  const hof = (x: number, z: number): number =>
    stufe(-12, -10.5, z) * stufe(8.4, 6.2, Math.max(z - 1 + 0.1 * x, quer(x, z) - 3));
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#5d5146', farbe2: '#7b6a55', farbe3: '#6f7d42', skala: 0.8 }),
      (x, z) => 0.95 * (1 - hof(x, z)) * stufe(0.9, 1.7, gleis(x, z)),
      140,
    ),
  );
  g.add(gel.rand(randStoff('#7a6550', '#3a3230', '#33515a'), 3.24));
  g.add(gel.spiegel({ farbe: '#3a5560', farbe2: '#d49a70', skala: 0.4 }));

  const b = new Bau(),
    z = zufall(21),
    y = (x: number, q: number): number => gel.y(x, q);
  const back = stoff('mauer', {
    farbe: '#a8604a',
    farbe2: '#80483a',
    farbe3: '#b8a48b',
    p: [0.5, 0.17, 0.022, 0],
  });
  const bruch = stoff('mauer', {
    farbe: '#94877a',
    farbe2: '#6d6259',
    farbe3: '#b3a795',
    p: [0.62, 0.34, 0.035, 0],
  });
  const schiefer = stoff('schindel', {
    farbe: '#56606a',
    farbe2: '#424b54',
    farbe3: '#6d7780',
    p: [0.36, 0.3, 0, 0],
  });
  const balken = stoff('holz', { farbe: '#7a5636', farbe2: '#523821' }),
    planke = stoff('dielen', { farbe: '#8d6a45', farbe2: '#6d4f32', p: [0.26, 0, 0.02, 0] });
  const kohle = stoff('stein', {
    farbe: '#26262a',
    farbe2: '#141418',
    farbe3: '#4c4c55',
    skala: 2.4,
    relief: 1,
  });
  const glutrot = (k = 3): THREE.Material => stoff('glut', { p: [1.3, k, 0, 0], skala: 2.2 });
  const HAUT = ['#d8ae8c', '#c99a76', '#e0bb9a', '#8a5a40'],
    KLEID = ['#5b4a3c', '#6a5d4a', '#4b5560', '#7a4a38', '#5f5a44'];
  let zahl = 0;
  const mensch = (p: V3, d: number, w: FigurWahl = {}, wohin: Bau = b): [V3, V3] => {
    zahl++;
    return figur(wohin, p, d, {
      farbe: HAUT[zahl % 4]!,
      gewand: 'hose',
      gewandfarbe: KLEID[zahl % 5]!,
      haltung: 'stehen',
      groesse: 1.62 + (zahl % 3) * 0.05,
      hut: zahl % 2 ? 'krempe' : null,
      hutfarbe: '#2c2622',
      ...w,
    });
  };
  const haufen = (st: THREE.Material, p: V3, R: number, hh: number, n = 26, k = 0.2): void => {
    b.nimm(
      unruhe(
        dreh(
          [
            [R, 0],
            [R * 0.72, hh * 0.34],
            [R * 0.34, hh * 0.8],
            [0, hh],
          ],
          22,
        ),
        0.12,
        2.4,
        7,
      ),
      st,
      p,
    );
    for (let i = 0; i < n; i++) {
      const w = z() * 360,
        d = R * Math.sqrt(z()) * 1.05;
      b.nimm(
        unruhe(kugel(k * zwischen(z, 0.5, 1.1), [1, 0.8, 1.1], 7), k * 0.3, 3, i),
        st,
        [
          p[0] + Math.cos(w * GRAD) * d,
          p[1] + hh * Math.max(0, 1 - d / R) * 0.86 + 0.03,
          p[2] + Math.sin(w * GRAD) * d,
        ],
        [0, w, 0],
      );
    }
  };

  /* ---------------------------------------------------------------- Hochofen am Hang */
  const F = new Platz(b, [-15.2, y(-15.2, -8.6) - 0.1, -9.2], 14);
  const bogen: P2[] = [
    [-0.9, 0],
    [-0.9, 1.5],
    ...Array.from({ length: 9 }, (_, i): P2 => [
      -0.9 * Math.cos((i / 8) * Math.PI),
      1.5 + 0.85 * Math.sin((i / 8) * Math.PI),
    ]),
    [0.9, 1.5],
    [0.9, 0],
  ];
  const wand = (): P2[] => [[-3.1, 0], ...bogen, [3.1, 0], [2.82, 3.6], [-2.82, 3.6]];
  F.nimm(extr(wand(), 1.3), bruch, [0, 0, 2.3]).nimm(
    lege(extr(wand(), 1.3), [0, 0, 0], [0, 90, 0]),
    bruch,
    [2.3, 0, 0],
  );
  F.nimm(quader(5.4, 3.6, 3.2, 'y'), bruch, [-0.2, 1.8, -1.3])
    .nimm(quader(1.6, 3.6, 5.4, 'y'), bruch, [-2.1, 1.8, -0.1])
    .nimm(quader(3.6, 1.2, 3.6, 'y'), bruch, [0.2, 3.0, 0.4]);
  const schmaler = (g0: Geo, k: number, hh: number): Geo =>
    verforme(g0, (v) => {
      const f = 1 - k * (v.y / hh + 0.5);
      v.x *= f;
      v.z *= f;
    });
  F.nimm(schmaler(quader(5.64, 3.9, 5.64, 'y'), 0.24, 3.9), bruch, [0, 5.5, 0])
    .nimm(kasten(4.5, 0.24, 4.5, 0.04), 'kalkstein', [0, 7.46, 0])
    .nimm(zyl(1.62, 1.62, 0.2, 30), stoff('glatt', { farbe: '#120c0a', rau: 1 }), [0, 7.5, 0]);
  for (const yy of [3.66, 5.1, 6.5])
    F.nimm(kasten(5.72 - (yy - 3.55) * 0.345, 0.14, 5.72 - (yy - 3.55) * 0.345, 0.02), 'schmiedeeisen', [
      0,
      yy,
      0,
    ]);
  // Abstich: glühendes Gestell, Rinne, Masselbett
  F.nimm(quader(1.5, 1.7, 0.2, 'y'), 'lehm', [0, 0.9, 1.5]).nimm(
    kugel(0.34, [1, 0.9, 0.5], 18),
    glutrot(3.6),
    [0, 0.42, 1.66],
  );
  F.nimm(
    rohr(
      [
        [0, 0.3, 1.7],
        [0, 0.14, 2.8],
        [0, 0.09, 4.4],
        [0, 0.08, 7.2],
      ],
      0.13,
      { seg: 8, flach: 0.5 },
    ),
    glutrot(3.6),
  );
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++)
      F.nimm(
        rohr(
          [
            [s * 0.1, 0.08, 4.1 + i * 0.46],
            [s * 1.35, 0.08, 4.1 + i * 0.46],
          ],
          0.085,
          { seg: 7, flach: 0.6 },
        ),
        glutrot(3.2 - i * 0.3),
      );
  F.nimm(quader(3.6, 0.1, 5.4), stoff('sand', { farbe: '#8c765a', farbe2: '#6d5a44' }), [0, 0.0, 4.9]);
  // Gicht: Flamme, Laufbrücke vom Hang, Aufgeber mit Korb
  F.nimm(kugel(1.4, [1, 0.2, 1], 22), glutrot(3.4), [0, 7.5, 0]);
  const gicht = flamme(2.9, 0.85, 7, 5);
  b.dazu(gicht, F.welt([0, 7.5, 0]));
  F.nimm(quader(1.7, 0.16, 5.4, 'z'), planke, [0, 7.62, -4.4]);
  gelaender(b, [F.welt([-0.85, 7.7, -1.9]), F.welt([-0.85, 7.7, -7.0])], 0.95, balken, {
    r: 0.05,
    abstand: 1.2,
  });
  gelaender(b, [F.welt([0.85, 7.7, -1.9]), F.welt([0.85, 7.7, -7.0])], 0.95, balken, {
    r: 0.05,
    abstand: 1.2,
  });
  const [k1] = mensch(F.welt([0, 7.7, -2.4]), F.dreh, { haltung: 'tragen', gewandfarbe: '#5b4a3c' });
  b.nimm(
    dreh(
      [
        [0, 0],
        [0.24, 0],
        [0.33, 0.3],
        [0.29, 0.3],
        [0.2, 0.05],
      ],
      16,
    ),
    'stroh',
    [k1[0], k1[1] - 0.05, k1[2]],
  );
  mensch(F.welt([-0.2, 7.7, -5.4]), F.dreh + 8, { haltung: 'schulterlast' });
  // Gießhalle: Dachstuhl auf Pfosten, nur hinten gedeckt
  for (const q of [3.6, 6.0, 8.2]) {
    for (const s of [-1, 1])
      F.nimm(quader(0.24, 3.2, 0.24, 'y'), balken, [s * 2.7, 1.6, q]).nimm(
        stab([s * 3.1, 3.1, q], [0, 4.7, q], 0.1, 6),
        balken,
      );
    F.nimm(quader(5.8, 0.22, 0.2, 'x'), balken, [0, 3.2, q]).nimm(quader(0.16, 1.3, 0.16, 'y'), balken, [
      0,
      3.9,
      q,
    ]);
  }
  for (const [x, yy] of [
    [-2.9, 3.24],
    [2.9, 3.24],
    [0, 4.76],
  ] as const)
    F.nimm(quader(0.18, 0.18, 5.6, 'z'), balken, [x, yy, 5.8]);
  satteldach(F, schiefer, { b: 5.7, t: 1.7, h: 1.5, ueber: 0.2, pos: [0, 3.24, 4.0], quer: true });
  const [m1] = mensch(F.welt([1.5, 0, 3.4]), F.dreh - 118, {
    haltung: {
      huefte: [0, 0.84, -0.06],
      schulter: [0, 1.32, 0.12],
      haende: [
        [0.12, 1.0, 0.56],
        [-0.14, 1.12, 0.3],
      ],
      fuesse: [
        [0.14, 0, 0.26],
        [-0.14, 0, -0.3],
      ],
    },
    gewand: 'schurz',
    gewandfarbe: '#6b4a34',
    hut: null,
  });
  b.nimm(
    stab(
      [m1[0] * 2 - F.welt([0.1, 0.4, 2.2])[0], 1.75, m1[2] * 2 - F.welt([0.1, 0.4, 2.2])[2]],
      F.welt([0.1, 0.42, 2.2]),
      0.028,
      6,
    ),
    'eisen',
  );
  mensch(F.welt([-1.9, 0, 5.2]), F.dreh + 100, {
    haltung: 'arbeiten',
    gewand: 'schurz',
    gewandfarbe: '#5a4030',
  });

  /* ---------------------------------------------------------------- Newcomen: Kessel, Zylinder, Balken, Pumpe */
  const N = new Platz(b, [-0.6, y(-0.6, -6) - 0.05, -6.4], 8),
    AX = -3,
    AY = 6.7,
    ARM = 4.1;
  N.nimm(quader(6.6, 0.24, 5.0, 'y'), bruch, [0, 0.06, 0]);
  N.nimm(quader(0.75, 6.2, 4.6, 'y'), bruch, [AX, 3.1, 0]);
  for (const q of [-1.65, 1.65]) N.nimm(quader(0.5, 2.6, 1.3, 'y'), back, [AX, 7.5, q]);
  N.nimm(quader(6.0, 8.8, 0.36, 'y'), back, [0.1, 4.4, -2.3]).nimm(
    quader(0.36, 8.8, 4.6, 'y'),
    back,
    [3.0, 4.4, 0],
  );
  fenster(N, [0.2, 5.6, -2.1], 0.9, 1.5, { glas: nachtglas('#ff9c50', 0.5), sprossen: [3, 4] });
  satteldach(N, schiefer, { b: 6.6, t: 2.6, h: 1.0, ueber: 0.2, giebel: back, pos: [0, 8.8, -1.25] });
  // Kessel im Mauerwerk, Feuer
  const CX = AX + ARM;
  N.nimm(
    dreh(
      [
        [1.7, 0],
        [1.7, 1.25],
        [1.45, 1.3],
        [1.4, 1.1],
      ],
      30,
    ),
    back,
    [CX, 0.1, 0],
  ).nimm(
    dreh(
      [
        [1.42, 0.9],
        [1.42, 1.7],
        [1.2, 2.25],
        [0.7, 2.6],
        [0, 2.7],
      ],
      34,
    ),
    stoff('gehaemmert', { farbe: '#7c5136', farbe2: '#5a3a28', rau: 0.62, metall: 0.45, skala: 2 }),
    [CX, 0.1, 0],
  );
  N.nimm(quader(0.8, 0.62, 0.12, 'y'), 'guss', [CX, 0.66, 1.68]).nimm(
    quader(0.6, 0.44, 0.14, 'y'),
    glutrot(4.2),
    [CX, 0.64, 1.7],
  );
  N.nimm(zyl(0.13, 0.13, 0.7, 14), 'kupfer', [CX, 3.05, 0]);
  // Traggebälk, Boden, Zylinder
  for (const q of [-0.72, 0.72]) N.nimm(quader(6.2, 0.36, 0.34, 'x'), balken, [0, 3.28, q]);
  N.nimm(quader(2.4, 0.1, 1.6), planke, [CX, 3.5, -1.4]).nimm(
    quader(2.5, 0.1, 4.2),
    planke,
    [-1.2, 3.5, -0.1],
  );
  N.nimm(huelse(0.5, 0.58, 2.1), 'messing', [CX, 4.5, 0]);
  for (const yy of [3.5, 5.5]) N.nimm(huelse(0.56, 0.7, 0.12), 'messing', [CX, yy, 0]);
  // Kaltwasserkasten für den Einspritzstrahl
  N.nimm(quader(1.2, 0.7, 1.0, 'x'), planke, [2.1, 7.6, -1.5]).nimm(
    rohr(
      [
        [2.0, 7.3, -1.2],
        [1.7, 5.4, -0.8],
        [CX + 0.4, 3.6, -0.3],
      ],
      0.05,
      { seg: 8 },
    ),
    'kupfer',
  );
  mensch(N.welt([-0.7, 3.55, 0.9]), N.dreh + 80, { haltung: 'arbeiten', gewandfarbe: '#4b5560' });
  mensch(N.welt([CX + 0.4, 0.16, 3.1]), N.dreh + 190, { haltung: 'arbeiten', gewandfarbe: '#6b5038' });
  const NW = new Werk(N),
    sektor = (s: number): P2[] => [
      [s * (ARM - 0.55), -0.2],
      ...Array.from({ length: 11 }, (_, i): P2 => {
        const w = (-17 + i * 3.4) * GRAD;
        return [s * ARM * Math.cos(w), ARM * Math.sin(w)];
      }),
      [s * (ARM - 0.55), 0.2],
    ];
  const waage = NW.teil(
    (o) => {
      o.nimm(kasten(ARM * 2 - 0.5, 0.62, 0.52, 0.04, 'x'), balken);
      for (const s of [-1, 1]) o.nimm(extr(sektor(s), 0.4, { fase: 0.02 }), balken);
      for (const x of [-2.6, -1.1, 1.1, 2.6])
        o.nimm(kasten(0.12, 0.7, 0.6, 0.02), 'schmiedeeisen', [x, 0, 0]);
      o.nimm(lege(zyl(0.14, 0.14, 1.5, 14), [0, 0, 0], [90, 0, 0]), 'eisen', [0, -0.3, 0]);
    },
    [AX, AY, 0],
  );
  const kolben = NW.teil(
    (o) =>
      void o
        .nimm(stab([0, 0, 0], [0, 1.55, 0], 0.05, 8), 'eisen')
        .nimm(zyl(0.49, 0.49, 0.14, 26), 'guss', [0, 0, 0]),
    [CX, 4.6, 0],
  );
  const kette1 = NW.teil(
    (o) =>
      void o
        .nimm(stab([0, 0, -0.08], [0, 1, -0.08], 0.03, 6), 'schmiedeeisen')
        .nimm(stab([0, 0, 0.08], [0, 1, 0.08], 0.03, 6), 'schmiedeeisen'),
    [CX, 5, 0],
  );
  const PX = AX - ARM;
  const kette2 = NW.teil(
    (o) =>
      void o
        .nimm(stab([0, 0, -0.08], [0, 1, -0.08], 0.03, 6), 'schmiedeeisen')
        .nimm(stab([0, 0, 0.08], [0, 1, 0.08], 0.03, 6), 'schmiedeeisen'),
    [PX, 5, 0],
  );
  const gestaenge = NW.teil(
    (o) =>
      void o
        .nimm(kasten(0.24, 5.4, 0.24, 0.02, 'y'), balken, [0, -2.7, 0])
        .nimm(kasten(0.34, 0.2, 0.34, 0.02), 'schmiedeeisen', [0, -0.1, 0]),
    [PX, 5.2, 0],
  );
  // Schacht mit Zimmerung, Pumpenrohr, Gerinne zum Wasserrad
  const SCH = new Platz(b, N.welt([PX, 0.2, 0]), N.dreh);
  for (const s of [-1, 1])
    SCH.nimm(quader(2.9, 0.42, 0.3, 'x'), balken, [0, 0.12, s * 1.15]).nimm(
      quader(0.3, 0.42, 2.6, 'z'),
      balken,
      [s * 1.3, 0.14, 0],
    );
  SCH.nimm(quader(2.4, 0.04, 2.1), stoff('glatt', { farbe: '#060505', rau: 1 }), [0, 0.1, 0]);
  SCH.nimm(huelse(0.16, 0.24, 3.4), planke, [-0.62, 1.7, -0.2]).nimm(
    kasten(0.9, 0.46, 0.7, 0.03),
    planke,
    [-0.75, 3.4, -0.2],
  );
  const wasser = stoff('wasser', { farbe: '#5b8792', farbe2: '#c3d8d3', deckkraft: 0.85 });
  const RADW: V3 = F.welt([4.6, 1.85, 1.0]),
    QUELL = SCH.welt([-1.1, 3.3, -0.2]),
    ZIEL: V3 = [RADW[0] + 0.1, 3.38, RADW[2]];
  const rinne = (a: V3, c: V3): void => {
    const L = Math.hypot(c[0] - a[0], c[2] - a[2]),
      w = -Math.atan2(c[2] - a[2], c[0] - a[0]) / GRAD,
      n = Math.atan2(c[1] - a[1], L) / GRAD,
      P = new Platz(b, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], w);
    P.nimm(
      verbinde([
        lege(quader(L, 0.05, 0.46, 'x'), [0, -0.12, 0]),
        lege(quader(L, 0.3, 0.05, 'x'), [0, 0, 0.23]),
        lege(quader(L, 0.3, 0.05, 'x'), [0, 0, -0.23]),
      ]),
      planke,
      [0, 0, 0],
      [0, 0, n],
    ).nimm(quader(L, 0.03, 0.4, 'y'), wasser, [0, 0.03, 0], [0, 0, n]);
    for (const t of [-0.35, 0.3])
      P.nimm(stab([t * L, -0.1, 0.2], [t * L + 0.05, -a[1] + 0.2, 0.4], 0.06, 6), balken).nimm(
        stab([t * L, -0.1, -0.2], [t * L - 0.05, -a[1] + 0.2, -0.4], 0.06, 6),
        balken,
      );
  };
  rinne(QUELL, ZIEL);
  // Wasserrad treibt die Bälge des Hochofens
  const rad = b.teil(
    'rad',
    wasserrad(1.42, 0.7, { schaufeln: 20 }),
    [RADW[0], RADW[1], RADW[2]],
    [0, F.dreh - 90, 0],
  );
  F.nimm(stab([3.0, 1.85, 1.0], [5.4, 1.85, 1.0], 0.1, 10), balken)
    .nimm(quader(0.4, 1.8, 0.5, 'y'), bruch, [5.3, 0.9, 1.0])
    .nimm(quader(0.3, 1.8, 0.5, 'y'), bruch, [3.85, 0.9, 1.0]);
  const balg = [-0.75, 0.55].map((q) =>
    F.teil(
      'balg',
      (o) =>
        void o
          .nimm(
            extr(
              [
                [-1.15, 0],
                [1.0, -0.16],
                [1.0, 0.16],
                [-1.15, 0.1],
              ],
              0.95,
              { fase: 0.02 },
            ),
            planke,
            [0, 0.16, 0],
          )
          .nimm(
            extr(
              [
                [-1.1, -0.02],
                [1.0, -0.3],
                [1.0, 0.04],
                [-1.1, 0.04],
              ],
              0.86,
            ),
            stoff('leder', { farbe: '#6b4a30', farbe2: '#493120' }),
          ),
      [3.6, 1.05, q - 0.9],
    ),
  );

  /* ---------------------------------------------------------------- Grube: Haspel, Kohle */
  const HA = new Platz(b, [-6.4, y(-6.4, 0.4), 0.2], -14);
  HA.nimm(quader(1.9, 0.04, 1.7), stoff('glatt', { farbe: '#060505', rau: 1 }), [0, 0.12, 0]);
  for (const s of [-1, 1])
    HA.nimm(quader(2.3, 0.36, 0.24, 'x'), balken, [0, 0.12, s * 0.95])
      .nimm(quader(0.24, 0.36, 2.0, 'z'), balken, [s * 1.05, 0.14, 0])
      .nimm(stab([s * 1.15, 0.2, 0.6], [s * 1.15, 1.45, 0], 0.07), balken)
      .nimm(stab([s * 1.15, 0.2, -0.6], [s * 1.15, 1.45, 0], 0.07), balken);
  const haspel = new Werk(HA),
    welle = haspel.teil(
      (o) =>
        void o
          .nimm(lege(zyl(0.15, 0.15, 2.0, 14), [0, 0, 0], [0, 0, 90]), balken)
          .nimm(
            rohr(
              [
                [1.0, 0, 0],
                [1.45, 0, 0],
                [1.45, 0.32, 0],
                [1.85, 0.32, 0],
              ],
              0.035,
              { seg: 6 },
            ),
            'eisen',
          )
          .nimm(
            rohr(
              [
                [-1.0, 0, 0],
                [-1.45, 0, 0],
                [-1.45, -0.32, 0],
                [-1.85, -0.32, 0],
              ],
              0.035,
              { seg: 6 },
            ),
            'eisen',
          )
          .nimm(lege(zyl(0.19, 0.19, 0.6, 14), [0, 0, 0], [0, 0, 90]), 'seil'),
      [0, 1.45, 0],
    );
  const seil = haspel.teil(
    (o) => void o.nimm(stab([0, 0, 0], [0, -1, 0], 0.022, 6), 'seil'),
    [0, 1.45, 0.17],
  );
  const korb = haspel.teil(
    (o) =>
      void o
        .nimm(
          dreh(
            [
              [0, 0],
              [0.34, 0],
              [0.42, 0.42],
              [0.38, 0.42],
              [0.31, 0.06],
            ],
            18,
          ),
          'stroh',
        )
        .nimm(unruhe(kugel(0.36, [1, 0.5, 1], 12), 0.07, 5, 2), kohle, [0, 0.4, 0])
        .nimm(
          rohr(
            [
              [-0.38, 0.42, 0],
              [0, 0.85, 0],
              [0.38, 0.42, 0],
            ],
            0.02,
            { seg: 6 },
          ),
          'seil',
        ),
    [0, 0, 0.17],
  );
  for (const s of [-1, 1])
    mensch(HA.welt([s * 1.68, 0.02, 0.72]), HA.dreh + 180, {
      haltung: 'arbeiten',
      gewand: 'hose',
      hut: null,
    });
  haufen(kohle, [-9.6, y(-9.6, 2.4) - 0.05, 2.6], 1.7, 1.15, u.stufe === 'niedrig' ? 10 : 34);
  haufen(
    stoff('stein', { farbe: '#7a4a35', farbe2: '#5a3426', farbe3: '#9c6a4a' }),
    [-18.2, y(-18.2, -2.2) - 0.05, -2.2],
    1.4,
    0.9,
    18,
  );

  /* ---------------------------------------------------------------- Watts Maschine und die Weberei */
  const A = new Platz(b, [10.4, y(10.4, -7.8) - 0.05, -7.9], -9);
  raum(A, { b: 13, t: 6.2, h: 4.7, dick: 0.36, wand: back, boden: planke, seiten: 'nwo', sockel: 0.2 });
  for (const x of [-4.8, -1.6, 2.4, 5.0])
    fenster(A, [x, 2.7, -2.9], 1.3, 2.0, { glas: nachtglas('#ff9c50', 0.55), sprossen: [4, 5], bogen: true });
  A.nimm(quader(13.6, 0.32, 0.36, 'x'), balken, [0, 4.75, 3.1]);
  for (const x of [-6.6, -0.35, 6.6])
    A.nimm(quader(0.32, 4.7, 0.32, 'y'), x === -0.35 ? 'guss' : back, [x, 2.35, 3.1]);
  for (let i = 0; i < 9; i++) A.nimm(quader(0.16, 0.24, 6.3, 'z'), balken, [-6 + i * 1.5, 4.76, 0]);
  satteldach(A, schiefer, { b: 13.4, t: 2.8, h: 1.1, ueber: 0.2, giebel: back, pos: [0, 4.85, -1.75] });
  // Maschine: Zylinder, Kondensator im Kasten, Balancier, Planetengetriebe, Schwungrad, Regler
  const BX = -3.6,
    BY = 3.45,
    HL = 1.55,
    QX = BX + HL,
    QY = 1.5,
    ORB = 0.5,
    LST = BY - QY,
    MZ = -0.6,
    grün = stoff('glatt', { farbe: '#3d5a48', rau: 0.45, metall: 0.2 });
  for (const s of [-1, 1])
    A.nimm(stab([BX - 0.5, 0.2, MZ + s * 0.42], [BX, BY, MZ + s * 0.36], 0.08, 8), grün).nimm(
      stab([BX + 0.5, 0.2, MZ + s * 0.42], [BX, BY, MZ + s * 0.36], 0.08, 8),
      grün,
    );
  A.nimm(kasten(3.4, 0.22, 1.5, 0.03), 'kalkstein', [BX - 0.5, 0.26, MZ]);
  const zx = BX - HL;
  A.nimm(
    zyl(0.36, 0.36, 1.5, 28),
    stoff('dielen', { farbe: '#8d5a33', farbe2: '#6f4425', p: [0.1, 0, 0.012, 0] }),
    [zx, 1.25, MZ],
  );
  for (const yy of [0.52, 0.95, 1.55, 1.98]) A.nimm(huelse(0.36, 0.4, 0.07), 'messing', [zx, yy, MZ]);
  A.nimm(zyl(0.42, 0.42, 0.1, 28), 'guss', [zx, 2.04, MZ])
    .nimm(quader(1.15, 0.75, 1.0, 'x'), planke, [zx + 0.05, 0.55, MZ + 1.25])
    .nimm(quader(1.0, 0.02, 0.86, 'y'), wasser, [zx + 0.05, 0.9, MZ + 1.25]);
  A.nimm(zyl(0.2, 0.2, 0.62, 20), 'kupfer', [zx - 0.15, 1.02, MZ + 1.25]).nimm(
    rohr(
      [
        [zx - 0.34, 0.75, MZ + 0.2],
        [zx - 0.42, 0.75, MZ + 0.8],
        [zx - 0.2, 1.3, MZ + 1.2],
      ],
      0.07,
      { seg: 10 },
    ),
    'kupfer',
  );
  A.nimm(
    rohr(
      [
        [zx, 1.9, MZ - 0.36],
        [zx, 2.3, MZ - 1.0],
        [zx, 2.3, -2.9],
      ],
      0.09,
      { seg: 10 },
    ),
    'kupfer',
  )
    .nimm(quader(0.34, QY, 0.3, 'y'), 'kalkstein', [QX, QY / 2, MZ + 0.62])
    .nimm(quader(0.34, QY, 0.3, 'y'), 'kalkstein', [QX, QY / 2, MZ - 0.7]);
  const AW = new Werk(A);
  const balancier = AW.teil(
    (o) => {
      o.nimm(
        extr(
          [
            [-HL - 0.1, -0.07],
            [0, -0.24],
            [HL + 0.1, -0.07],
            [HL + 0.1, 0.07],
            [0, 0.24],
            [-HL - 0.1, 0.07],
          ],
          0.2,
          { fase: 0.02 },
        ),
        grün,
      );
      for (const x of [-HL, 0, HL])
        o.nimm(lege(zyl(0.08, 0.08, 0.36, 14), [0, 0, 0], [90, 0, 0]), 'messing', [x, 0, 0]);
    },
    [BX, BY, MZ],
  );
  const wkolben = AW.teil((o) => void o.nimm(stab([0, -1.6, 0], [0, 0, 0], 0.04, 8), 'stahl'), [zx, BY, MZ]);
  const pumpe = AW.teil(
    (o) => void o.nimm(stab([0, -2.2, 0], [0, 0, 0], 0.025, 6), 'stahl'),
    [BX - HL * 0.55, BY, MZ + 0.12],
  );
  const treib = AW.teil(
    (o) =>
      void o
        .nimm(stab([0, 0, 0], [0, LST, 0], 0.055, 8), grün)
        .nimm(extr(zahnrad(20, 0.25, 0.05), 0.12), 'messing'),
    [QX, QY, MZ + 0.14],
  );
  const sonne = AW.teil(
    (o) => {
      o.nimm(extr(zahnrad(20, 0.25, 0.05), 0.12), 'messing', [0, 0, 0.14]).nimm(
        lege(zyl(0.07, 0.07, 1.6, 12), [0, 0, 0], [90, 0, 0]),
        'stahl',
        [0, 0, 0],
      );
      o.nimm(ring(1.28, 0.1, 48, 8), 'guss', [0, 0, -0.3]).nimm(
        lege(zyl(0.16, 0.16, 0.24, 16), [0, 0, 0], [90, 0, 0]),
        'guss',
        [0, 0, -0.3],
      );
      rundum(
        6,
        (w) =>
          void o.nimm(
            stab([0, 0, -0.3], [1.25 * Math.cos(w * GRAD), 1.25 * Math.sin(w * GRAD), -0.3], 0.05, 6),
            'guss',
          ),
      );
      o.nimm(lege(zyl(0.42, 0.42, 0.2, 24), [0, 0, 0], [90, 0, 0]), balken, [0, 0, -0.62]);
    },
    [QX, QY, MZ],
  );
  const regler = AW.teil(
    (o) => {
      o.nimm(stab([0, 0, 0], [0, 1.2, 0], 0.022, 6), 'stahl');
      for (const s of [-1, 1])
        o.nimm(stab([0, 1.15, 0], [s * 0.3, 0.72, 0], 0.014, 5), 'messing')
          .nimm(kugel(0.075, [1, 1, 1], 16), 'messing', [s * 0.31, 0.68, 0])
          .nimm(stab([s * 0.17, 0.9, 0], [0, 0.62, 0], 0.01, 5), 'messing');
    },
    [BX + 0.55, 1.3, MZ + 0.75],
  );
  A.nimm(stab([BX + 0.55, 0.3, MZ + 0.75], [BX + 0.55, 1.35, MZ + 0.75], 0.035, 8), 'guss');
  mensch(A.welt([-4.0, 0.16, 1.9]), A.dreh + 150, {
    haltung: 'zeigen',
    gewand: 'lang',
    gewandfarbe: '#39434c',
  });
  // Transmission: Riemen zur Spinnmaschine
  A.nimm(stab([QX, 4.2, -2.3], [6.2, 4.2, -2.3], 0.05, 10), 'stahl');
  for (const x of [QX, 0.9, 1.9])
    A.nimm(lege(zyl(0.3, 0.3, 0.16, 20), [0, 0, 0], [0, 0, 90]), balken, [x, 4.2, -2.3]);
  for (const [x, yy, q] of [
    [QX + 0.02, QY + 0.1, MZ - 0.7],
    [1.4, 1.2, -2.0],
  ] as const)
    for (const s of [-1, 1])
      A.nimm(
        stab([x, 4.2, -2.3 + s * 0.3], [x, yy, q + s * 0.3], 0.03, 5),
        stoff('leder', { farbe: '#4a3425', farbe2: '#332318' }),
      );
  A.nimm(kasten(2.6, 0.1, 0.5, 0.02), grün, [1.7, 0.95, -1.9]).nimm(
    kasten(2.6, 0.1, 0.3, 0.02),
    grün,
    [1.7, 1.75, -2.0],
  );
  for (const x of [0.45, 2.95]) A.nimm(kasten(0.12, 1.75, 0.5, 0.02, 'y'), grün, [x, 0.95, -1.95]);
  const spulen = AW.teil((o) => {
    for (let i = 0; i < 12; i++)
      o.nimm(
        dreh(
          [
            [0.02, 0],
            [0.055, 0.03],
            [0.06, 0.2],
            [0.02, 0.3],
            [0.012, 0.34],
          ],
          10,
        ),
        'leinen',
        [0.6 + i * 0.2, 1.0, -1.78],
      )
        .nimm(zyl(0.06, 0.06, 0.2, 12), 'leinen', [0.6 + i * 0.2, 1.92, -2.0])
        .nimm(stab([0.6 + i * 0.2, 1.3, -1.78], [0.6 + i * 0.2, 1.8, -1.95], 0.004, 3), 'leinen');
  });
  mensch(A.welt([1.0, 0.16, -0.9]), A.dreh + 186, {
    haltung: 'arbeiten',
    groesse: 1.24,
    gewandfarbe: '#6a5d4a',
    hut: null,
  });
  mensch(A.welt([2.5, 0.16, -0.8]), A.dreh + 176, {
    haltung: 'arbeiten',
    groesse: 1.32,
    gewand: 'lang',
    gewandfarbe: '#7a5a4a',
    hut: 'tuch',
    hutfarbe: '#d8cdb8',
  });
  /* Webstuhl nach Jacquard: Kartenkette über dem Prisma, Harnisch, Gewebe */
  const J = new Platz(b, A.welt([4.6, 0.16, 0.5]), A.dreh + 8);
  for (const [x, q] of [
    [-0.95, -0.9],
    [0.95, -0.9],
    [-0.95, 0.6],
    [0.95, 0.6],
  ] as const)
    J.nimm(quader(0.13, 1.75, 0.13, 'y'), balken, [x, 0.87, q]);
  for (const x of [-0.95, 0.95])
    J.nimm(quader(0.12, 0.13, 1.7, 'z'), balken, [x, 0.72, -0.15])
      .nimm(quader(0.12, 0.13, 1.7, 'z'), balken, [x, 1.7, -0.15])
      .nimm(quader(0.11, 1.5, 0.11, 'y'), balken, [x * 0.55, 2.45, -0.35]);
  J.nimm(lege(zyl(0.15, 0.15, 1.8, 20), [0, 0, 0], [0, 0, 90]), 'leinen', [0, 0.72, -0.95]).nimm(
    lege(zyl(0.12, 0.12, 1.8, 20), [0, 0, 0], [0, 0, 90]),
    balken,
    [0, 0.8, 0.62],
  );
  J.nimm(kasten(1.3, 0.5, 0.62, 0.02), balken, [0, 3.05, -0.35]).nimm(
    kasten(1.3, 0.1, 0.8, 0.02),
    'holzHell',
    [0, 3.34, -0.35],
  );
  const muster = blatt(1.5, 1.35, 384, (c, w, hh) => {
    c.fillStyle = '#7d2630';
    c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 6; k++) {
        const x = ((i + (k % 2) * 0.5 + 0.25) / 6) * w,
          yy = ((k + 0.5) / 6) * hh;
        c.fillStyle = '#d8b25a';
        for (let a = 0; a < 8; a++) {
          c.beginPath();
          c.ellipse(
            x + Math.cos((a * Math.PI) / 4) * 13,
            yy + Math.sin((a * Math.PI) / 4) * 13,
            9,
            4,
            (a * Math.PI) / 4,
            0,
            7,
          );
          c.fill();
        }
        c.fillStyle = '#e9dcc0';
        c.beginPath();
        c.arc(x, yy, 6, 0, 7);
        c.fill();
      }
  });
  muster.rotation.order = 'YXZ';
  b.dazu(muster, J.welt([0, 0.93, -0.15]));
  muster.rotation.set(-90 * GRAD, J.dreh * GRAD, 0);
  const faeden: ReturnType<typeof stab>[] = [];
  for (let i = 0; i < 30; i++) {
    const x = -0.72 + (i * 1.44) / 29;
    faeden.push(stab([x * 0.8, 2.85, -0.42 + (i % 3) * 0.08], [x, 0.98, -0.46 + (i % 3) * 0.08], 0.0045, 3));
  }
  J.nimm(verbinde(faeden), 'leinen').nimm(kasten(1.7, 0.09, 0.07, 0.01), 'holzHell', [0, 1.05, 0.02]);
  const lochkarten = blatt(0.72, 5.2, 192, (c, w, hh) => {
    c.clearRect(0, 0, w, hh);
    const n = 26,
      zz = zufall(4);
    for (let k = 0; k < n; k++) {
      c.fillStyle = k % 2 ? '#dbc79c' : '#d2bb8b';
      c.fillRect(0, (k / n) * hh + 2, w, hh / n - 5);
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 16; i++)
        for (let q = 0; q < 3; q++)
          if (zz() < 0.55) {
            c.beginPath();
            c.arc(((i + 1) / 17) * w, ((k + 0.26 + q * 0.24) / n) * hh, w * 0.017, 0, 7);
            c.fill();
          }
      c.globalCompositeOperation = 'source-over';
    }
  });
  {
    // Die Kette läuft oben über das Prisma und hängt vorn in einer Bucht
    const geo = new THREE.PlaneGeometry(0.72, 1, 1, 72),
      pos = geo.getAttribute('position');
    const bahn = new THREE.CatmullRomCurve3(
      [
        [0, 3.2, 0.16],
        [0, 2.4, 0.22],
        [0, 1.9, 0.36],
        [0, 1.86, 0.58],
        [0, 2.3, 0.7],
        [0, 3.0, 0.62],
        [0, 3.42, 0.42],
        [0, 3.42, 0.24],
      ].map((p) => new THREE.Vector3(...(p as V3))),
      true,
      'catmullrom',
      0.5,
    );
    for (let i = 0; i < pos.count; i++) {
      const p = bahn.getPointAt(Math.min(0.9999, pos.getY(i) + 0.5));
      pos.setXYZ(i, pos.getX(i), p.y, p.z);
    }
    geo.computeVertexNormals();
    lochkarten.geometry = geo;
    const m = lochkarten.material as THREE.MeshStandardMaterial;
    m.side = THREE.DoubleSide;
    m.transparent = true;
    m.alphaTest = 0.4;
    m.map!.wrapT = THREE.RepeatWrapping;
    b.dazu(lochkarten, J.pos, [0, J.dreh, 0]);
  }
  J.nimm(kasten(0.86, 0.17, 0.17, 0.01), 'holzHell', [0, 3.3, 0.3], [18, 0, 0]);
  J.nimm(quader(1.2, 0.07, 0.32, 'x'), balken, [0, 0.52, 1.15])
    .nimm(quader(0.08, 0.5, 0.3, 'y'), balken, [-0.5, 0.25, 1.15])
    .nimm(quader(0.08, 0.5, 0.3, 'y'), balken, [0.5, 0.25, 1.15]);
  mensch(J.welt([-0.1, 0.06, 1.15]), J.dreh + 180, {
    haltung: 'hochsitz',
    gewandfarbe: '#4b5560',
    hut: null,
  });
  // Schornsteine
  const schlot = (p: V3, hh: number): V3 => {
    b.nimm(
      dreh(
        [
          [0.95, 0],
          [0.62, hh],
          [0.78, hh + 0.02],
          [0.78, hh + 0.4],
          [0.5, hh + 0.4],
          [0.5, hh - 0.4],
        ],
        22,
      ),
      back,
      p,
    );
    return [p[0], p[1] + hh + 0.4, p[2]];
  };
  const S1 = schlot(A.welt([-5.2, 0, -4.2]), 10.6),
    S2 = schlot(N.welt([2.0, 0, -3.4]), 11.6);
  for (const [p, d, w] of [
    [S1, 0.34, 0.8],
    [S2, 0.3, 0.7],
    [F.welt([0, 9.6, 0]), 0.24, 0.9],
  ] as const) {
    const q = rauch({
      h: 7.5,
      r: 0.8,
      n: u.stufe === 'niedrig' ? 26 : 56,
      farbe: '#4d4340',
      deck: d,
      tempo: 0.07,
      wind: w * 2.4,
      seed: 5 + p[0],
    });
    q.position.set(...p);
    g.add(q);
  }

  /* ---------------------------------------------------------------- Voltas Säule auf einem Tisch im Hof */
  const V = new Platz(b, [-0.8, y(-0.8, 3.4), 3.4], 4);
  tisch(V, [0, 0, 0], 1.7, 0.85, 0.82, balken);
  V.nimm(zyl(0.17, 0.17, 0.05, 24), 'holzHell', [-0.35, 0.86, 0]);
  const zink = stoff('metall', { farbe: '#b9c0c4', farbe2: '#98a0a5', rau: 0.55, metall: 0.4 }),
    pappe = stoff('papier', { farbe: '#8b7c62', farbe2: '#74664f' });
  for (let i = 0; i < 16; i++)
    V.nimm(zyl(0.1, 0.1, 0.016, 22), 'kupferNeu', [-0.35, 0.895 + i * 0.05, 0])
      .nimm(zyl(0.1, 0.1, 0.016, 22), zink, [-0.35, 0.911 + i * 0.05, 0])
      .nimm(zyl(0.094, 0.094, 0.016, 20), pappe, [-0.35, 0.927 + i * 0.05, 0]);
  rundum(
    3,
    (w) =>
      void V.nimm(
        stab(
          [-0.35 + 0.125 * Math.cos(w * GRAD), 0.86, 0.125 * Math.sin(w * GRAD)],
          [-0.35 + 0.125 * Math.cos(w * GRAD), 1.78, 0.125 * Math.sin(w * GRAD)],
          0.009,
          6,
        ),
        stoff('glas', { deckkraft: 0.55 }),
      ),
  );
  V.nimm(zyl(0.16, 0.16, 0.035, 24), 'holzHell', [-0.35, 1.78, 0]);
  V.nimm(huelse(0.13, 0.14, 0.24), stoff('glas', { deckkraft: 0.35 }), [0.4, 0.95, 0.05]).nimm(
    zyl(0.128, 0.128, 0.17, 22),
    wasser,
    [0.4, 0.92, 0.05],
  );
  for (const [yy, x] of [
    [1.69, 0.34],
    [0.9, 0.46],
  ] as const)
    V.nimm(
      rohr(
        [
          [-0.25, yy, 0],
          [0.05, yy + 0.08, 0.05],
          [x, 1.2, 0.05],
          [x, 0.88, 0.05],
        ],
        0.008,
        { seg: 5 },
      ),
      'kupferNeu',
    );
  const blasen = V.teil(
    'blasen',
    (o) => {
      for (let i = 0; i < 9; i++)
        o.nimm(kugel(0.011, [1, 1, 1], 6), stoff('glas', { farbe: '#ffffff', deckkraft: 0.7 }), [
          (i % 2 ? 0.06 : -0.06) + 0.012 * Math.sin(i * 5),
          0.018 * i,
          0.012 * Math.cos(i * 3),
        ]);
    },
    [0.4, 0.86, 0.05],
  );
  mensch(V.welt([-0.5, 0, -0.95]), V.dreh + 6, {
    haltung: 'zeigen',
    gewand: 'lang',
    gewandfarbe: '#2f3a48',
    hut: null,
  });
  mensch(V.welt([0.6, 0, -0.9]), V.dreh - 10, {
    gewand: 'lang',
    gewandfarbe: '#7a4a5a',
    hut: 'krempe',
    hutfarbe: '#b9a27c',
  });

  /* ---------------------------------------------------------------- Bahn mit Trevithicks Lokomotive */
  const GL = new Platz(b, [0, 0.27, GZ], GW),
    dG = GZ * Math.cos(gw);
  b.nimm(
    streifen(r + 0.01, {
      winkel: GW,
      von: dG - 1.05,
      bis: dG + 1.05,
      unten: 0.0,
      oben: 0.3,
      ende: [-r, 3.4],
    }),
    stoff('stein', { farbe: '#6d655c', farbe2: '#544d46', farbe3: '#8a8176', skala: 3, relief: 1 }),
  );
  const L0 = GZ * Math.sin(gw) - Math.sqrt((r - 0.1) ** 2 - dG ** 2),
    L1 = 2.8;
  for (let x = L0 + 0.5; x < L1; x += 0.95)
    for (const s of [-1, 1]) GL.nimm(kasten(0.5, 0.14, 0.46, 0.03), 'kalkstein', [x, 0.05, s * 0.55]);
  for (const s of [-1, 1])
    GL.nimm(quader(L1 - L0, 0.12, 0.07, 'x'), 'schmiedeeisen', [(L0 + L1) / 2, 0.18, s * 0.55]);
  GL.nimm(quader(0.4, 1.0, 1.7, 'y'), balken, [L1 + 0.1, 0.5, 0])
    .nimm(stab([L1 + 0.2, 0.8, 0.5], [L1 + 1.0, 0, 0.5], 0.09, 6), balken)
    .nimm(stab([L1 + 0.2, 0.8, -0.5], [L1 + 1.0, 0, -0.5], 0.09, 6), balken);
  const zug = new Werk(GL),
    lok = new THREE.Group();
  zug.gruppe.add(lok);
  const dazu = (f: (o: Bau) => void, pos: V3 = [0, 0, 0]): THREE.Group => {
    const o = new Bau();
    f(o);
    const t = o.fertig();
    t.position.set(...pos);
    lok.add(t);
    return t;
  };
  const RR = 0.46,
    KX = 0.62,
    KY = 1.42;
  dazu((o) => {
    // Kessel, Rauchrohr, Feuertür, Rahmen
    o.nimm(lege(zyl(0.56, 0.56, 2.0, 34, 0.03), [0, 0, 0], [0, 0, 90]), 'guss', [0, 1.3, 0]);
    for (const x of [-0.96, -0.3, 0.35, 0.96])
      o.nimm(lege(huelse(0.56, 0.6, 0.06), [0, 0, 0], [0, 0, 90]), 'schmiedeeisen', [x, 1.3, 0]);
    for (let i = 0; i < 14; i++)
      for (const x of [-1.0, 1.0])
        o.nimm(kugel(0.026, [1, 1, 1], 6), 'eisen', [
          x,
          1.3 + 0.48 * Math.sin((i * Math.PI) / 7),
          0.48 * Math.cos((i * Math.PI) / 7),
        ]);
    o.nimm(
      rohr(
        [
          [-1.0, 1.05, 0.2],
          [-1.25, 1.1, 0.2],
          [-1.32, 1.5, 0.2],
          [-1.32, 3.1, 0.2],
        ],
        0.15,
        { seg: 16 },
      ),
      'guss',
    ).nimm(
      dreh(
        [
          [0.15, 0],
          [0.22, 0.18],
          [0.2, 0.18],
        ],
        16,
      ),
      'guss',
      [-1.32, 3.08, 0.2],
    );
    o.nimm(kasten(0.05, 0.34, 0.34, 0.01), 'schmiedeeisen', [-1.02, 1.05, -0.2]).nimm(
      kasten(0.05, 0.22, 0.24, 0.01),
      glutrot(3.6),
      [-1.04, 1.04, -0.2],
    );
    o.nimm(quader(2.7, 0.12, 0.1, 'x'), balken, [0, 0.66, 0.4]).nimm(
      quader(2.7, 0.12, 0.1, 'x'),
      balken,
      [0, 0.66, -0.4],
    );
    // Führungsstangen ragen weit nach vorn
    for (const s of [-1, 1]) o.nimm(stab([0.9, 1.52, s * 0.3], [2.5, 1.52, s * 0.3], 0.03, 8), 'stahl');
    o.nimm(kasten(0.06, 0.12, 0.76, 0.01), 'schmiedeeisen', [2.48, 1.52, 0])
      .nimm(stab([2.45, 0.66, 0.3], [2.48, 1.5, 0.3], 0.025, 6), 'schmiedeeisen')
      .nimm(stab([2.45, 0.66, -0.3], [2.48, 1.5, -0.3], 0.025, 6), 'schmiedeeisen')
      .nimm(quader(1.2, 0.1, 0.7, 'x'), balken, [1.9, 0.64, 0]);
  });
  const kreuzkopf = dazu(
    (o) =>
      void o
        .nimm(stab([-1.2, 0, 0], [0, 0, 0], 0.035, 8), 'stahl')
        .nimm(kasten(0.1, 0.1, 1.44, 0.02), 'schmiedeeisen'),
    [1.9, 1.52, 0],
  );
  const pleuel = [-0.7, 0.7].map((q) =>
    dazu((o) => void o.nimm(stab([0, 0, 0], [0, 1, 0], 0.03, 6), 'schmiedeeisen'), [0, 0, q]),
  );
  const schwung = dazu(
    (o) => {
      o.nimm(ring(1.05, 0.07, 44, 8), 'guss', [0, 0, 0.86]).nimm(
        lege(zyl(0.05, 0.05, 1.9, 10), [0, 0, 0], [90, 0, 0]),
        'stahl',
      );
      rundum(
        6,
        (w) =>
          void o.nimm(
            stab([0, 0, 0.86], [1.03 * Math.cos(w * GRAD), 1.03 * Math.sin(w * GRAD), 0.86], 0.035, 6),
            'guss',
          ),
      );
      for (const q of [-0.7, 0.7])
        o.nimm(kasten(0.1, 0.42, 0.06, 0.01), 'schmiedeeisen', [0, 0.14, q * 1.0 - Math.sign(q) * 0.05]);
      o.nimm(extr(zahnrad(18, 0.27, 0.05), 0.1), 'eisen', [0, 0, -0.84]);
    },
    [-KX, KY, 0],
  );
  const zahnr = dazu((o) => void o.nimm(extr(zahnrad(26, 0.4, 0.05), 0.1), 'guss'), [-0.04, 1.06, -0.84]);
  const raeder = [-0.72, 0.62].flatMap((x) =>
    [-0.55, 0.55].map((q) =>
      dazu(
        (o) => {
          o.nimm(ring(RR - 0.05, 0.055, 34, 8), 'guss').nimm(
            lege(zyl(0.09, 0.09, 0.16, 14), [0, 0, 0], [90, 0, 0]),
            'guss',
          );
          rundum(
            6,
            (w) =>
              void o.nimm(
                stab(
                  [0, 0, 0],
                  [(RR - 0.05) * Math.cos(w * GRAD), (RR - 0.05) * Math.sin(w * GRAD), 0],
                  0.03,
                  5,
                ),
                'guss',
              ),
          );
          if (q < 0) o.nimm(extr(zahnrad(24, 0.34, 0.05), 0.08), 'eisen', [0, 0, -0.24]);
        },
        [x, 0.24 + RR, q],
      ),
    ),
  );
  const dampfq = rauch({
    h: 3.4,
    r: 0.3,
    n: 30,
    farbe: '#d9cfc6',
    deck: 0.3,
    tempo: 0.2,
    wind: 1.2,
    seed: 3,
  });
  dampfq.position.set(-1.32, 3.3, 0.2);
  lok.add(dampfq);
  // Tender und zwei Kohlenwagen, Heizer
  const wagen: THREE.Group[] = [];
  for (let k = 0; k < 3; k++) {
    const x0 = -2.9 - k * 2.15;
    dazu((o) => {
      o.nimm(quader(1.75, 0.1, 1.05, 'x'), planke, [x0, 0.72, 0]);
      for (const s of [-1, 1])
        o.nimm(quader(1.75, 0.55, 0.06, 'x'), planke, [x0, 1.02, s * 0.5]).nimm(
          quader(0.06, 0.55, 1.0, 'z'),
          planke,
          [x0 + s * 0.85, 1.02, 0],
        );
      o.nimm(unruhe(kugel(0.62, [1.3, 0.42, 0.76], 18), 0.1, 4, k + 2), kohle, [x0, 1.18, 0]).nimm(
        stab([x0 + 0.85, 0.72, 0], [x0 + 1.32, 0.72, 0], 0.03, 5),
        'schmiedeeisen',
      );
      if (!k) {
        mensch([x0 + 0.45, 0.78, 0.1], 90, { haltung: 'arbeiten', gewandfarbe: '#4b4238' }, o);
        fass(new Platz(o, [x0 - 0.4, 0.78, 0]), [0, 0.3, 0], 0.7);
      }
    });
    for (const dx of [-0.5, 0.5])
      wagen.push(
        dazu(
          (o) => {
            for (const q of [-0.55, 0.55]) {
              o.nimm(ring(0.27, 0.045, 24, 7), 'guss', [0, 0, q]).nimm(
                lege(zyl(0.06, 0.06, 0.12, 10), [0, 0, 0], [90, 0, 0]),
                'guss',
                [0, 0, q],
              );
              rundum(
                5,
                (w) =>
                  void o.nimm(
                    stab([0, 0, q], [0.27 * Math.cos(w * GRAD), 0.27 * Math.sin(w * GRAD), q], 0.022, 5),
                    'guss',
                  ),
              );
            }
            o.nimm(stab([0, 0, -0.55], [0, 0, 0.55], 0.03, 6), 'eisen');
          },
          [x0 + dx, 0.24 + 0.31, 0],
        ),
      );
  }
  for (const [x, d] of [
    [-13.6, 150],
    [-4.6, 170],
    [0.2, 200],
  ] as const)
    mensch(GL.welt([x, 0.02, 1.9]), GW + d, {
      haltung: x < -10 ? 'zeigen' : 'stehen',
      gewand: x > 0 ? 'lang' : 'hose',
    });

  /* ---------------------------------------------------------------- Eiserne Brücke über den Severn */
  const BR = new Platz(b, [12.8, 0, 8.2], -38.2),
    rot = stoff('metall', { farbe: '#7a3a2e', farbe2: '#5b2a22', rau: 0.6, metall: 0.35 }),
    BM = -0.7,
    BR0 = 3.65,
    OBEN = 3.42;
  const boegen = (R: number, dick: number, grenze: number): V3[] =>
    Array.from({ length: 41 }, (_, i): V3 => {
      const w = ((i / 40) * (180 - 2 * grenze) + grenze) * GRAD;
      return [R * Math.cos(w), BM + R * Math.sin(w), 0];
    }).filter((p) => p[1] <= OBEN - dick);
  for (const q of [-1.25, 0, 1.25]) {
    BR.nimm(rohr(boegen(BR0, 0, 2), 0.13, { seg: 6 }), rot, [0, 0, q]);
    for (const [R, s] of [
      [BR0 + 0.52, 0.09],
      [BR0 + 1.02, 0.08],
    ] as const) {
      const l = boegen(R, 0.12, 2),
        re = l.filter((p) => p[0] > 0),
        li = l.filter((p) => p[0] < 0);
      for (const t of [re, li]) if (t.length > 3) BR.nimm(rohr(t, s, { seg: 6 }), rot, [0, 0, q]);
    }
    for (const s of [-1, 1]) {
      for (let i = 1; i < 6; i++) {
        const w = (4 + i * 8.5) * GRAD;
        BR.nimm(
          stab(
            [s * BR0 * Math.cos(w), BM + BR0 * Math.sin(w), q],
            [s * (BR0 + 1.02) * Math.cos(w), BM + (BR0 + 1.02) * Math.sin(w), q],
            0.05,
            6,
          ),
          rot,
        );
      }
      BR.nimm(stab([s * (BR0 + 1.12), BM, q], [s * (BR0 + 1.12), OBEN, q], 0.09, 6), rot).nimm(
        ring(0.42, 0.06, 26, 7),
        rot,
        [s * (BR0 - 0.02), OBEN - 0.62, q],
      );
    }
  }
  const huegelig = (x: number): number => OBEN + 0.3 * (1 - (x / 5) ** 2);
  for (let i = 0; i < 20; i++) {
    const x = -4.9 + (i + 0.5) * 0.49;
    BR.nimm(
      kasten(0.52, 0.1, 3.3, 0.01),
      rot,
      [x, huegelig(x), 0],
      [0, 0, Math.atan((-0.6 * x) / 25) / GRAD],
    );
  }
  for (const q of [-1.6, 1.6]) {
    gelaender(
      b,
      Array.from({ length: 11 }, (_, i) => BR.welt([-4.9 + i * 0.98, huegelig(-4.9 + i * 0.98) + 0.05, q])),
      0.85,
      rot,
      { r: 0.028, abstand: 0.28, stangen: [0.98, 0.08] },
    );
  }
  for (const s of [-1, 1]) {
    BR.nimm(quader(1.3, 4.7, 3.7, 'y'), bruch, [s * 5.5, 1.05, 0]);
    // Rampen: links zum Hof hinunter, rechts am Rand der Scheibe abgeschnitten
    const lang = s < 0 ? 4.6 : 2.0,
      tief = s < 0 ? 0.25 : 2.1;
    BR.nimm(
      extr(
        [
          [0, -1.6],
          [lang, -1.6],
          [lang, tief],
          [0, OBEN - 0.02],
        ].map(([x, yy]): P2 => [s * x!, yy!]),
        3.7,
      ),
      bruch,
      [s * 6.1, 0, 0],
    );
    for (const q of [-1.72, 1.72])
      BR.nimm(stab([s * 6.1, OBEN + 0.35, q], [s * (6.1 + lang), tief + 0.42, q], 0.16, 4), 'kalkstein');
  }
  mensch(BR.welt([-1.2, huegelig(-1.2) + 0.05, 0.7]), BR.dreh + 30, {
    gewand: 'lang',
    gewandfarbe: '#7a4a5a',
  });
  mensch(BR.welt([-0.5, huegelig(-0.5) + 0.05, 0.8]), BR.dreh + 10, { haltung: 'zeigen' });
  mensch(BR.welt([2.6, huegelig(2.6) + 0.05, -0.4]), BR.dreh - 90, { haltung: 'schulterlast' });
  // Lastkahn auf dem Fluss
  const KA = new Platz(b, [4.6, W - 0.42, 16.3], 51.8),
    km = { lang: 7.2, breit: 2.0, hoch: 1.05, bug: 0.4, heck: 0.35, spiegel: 0.3, flach: 0.4 };
  KA.nimm(
    rumpf(km).schale,
    stoff('dielen', { farbe: '#4d3a2c', farbe2: '#35271d', p: [0.2, 0, 0.016, 0], doppelseitig: true }),
  )
    .nimm(unruhe(kugel(1.0, [1.7, 0.42, 0.7], 18), 0.12, 3, 6), kohle, [-0.6, 0.72, 0])
    .nimm(stab([1.2, 0.3, 0], [1.2, 5.6, 0], 0.08), balken)
    .nimm(stab([1.2, 5.2, -1.5], [1.2, 5.2, 1.5], 0.045), balken);
  KA.nimm(
    segel(
      [
        [1.25, 2.0, 1.5],
        [1.25, 2.0, -1.5],
        [1.25, 5.15, -1.4],
        [1.25, 5.15, 1.4],
      ],
      [0.5, 0, 0],
    ),
    stoff('gewebe', { farbe: '#b78a62', farbe2: '#9c7049', doppelseitig: true, skala: 4, relief: 0.3 }),
  );
  mensch(KA.welt([-2.8, 0.5, 0]), KA.dreh + 90, { gewandfarbe: '#4b5560' });

  /* ---------------------------------------------------------------- Arbeiterhäuser am Hang, Bäume, Kleinkram */
  for (const [x, q, n, d] of [
    [8.4, -17.2, 3, -4],
    [-3.2, -18.6, 3, 6],
  ] as const) {
    const H = new Platz(b, [x, y(x, q) - 0.6, q], d);
    H.nimm(quader(n * 2.6, 4.0, 3.2, 'y'), back, [0, 2.0, 0]);
    satteldach(H, schiefer, { b: n * 2.6, t: 3.2, h: 1.3, ueber: 0.15, giebel: back, pos: [0, 4.0, 0] });
    for (let i = 0; i < n; i++) {
      const x0 = (i - (n - 1) / 2) * 2.6;
      H.nimm(quader(0.8, 1.8, 0.08, 'y'), balken, [x0 - 0.6, 1.5, 1.62]).nimm(
        quader(0.5, 1.0, 0.5, 'y'),
        back,
        [x0 + 1.0, 5.4, 0],
      );
      fenster(H, [x0 + 0.55, 1.6, 1.62], 0.7, 0.9, {
        glas: i % 2 ? undefined : nachtglas(),
        sprossen: [2, 2],
        sims: 'kalkstein',
      });
      fenster(H, [x0, 3.2, 1.62], 0.7, 0.8, {
        glas: i % 2 ? nachtglas() : undefined,
        sprossen: [2, 2],
        sims: 'kalkstein',
      });
    }
  }
  b.nimm(
    arkade({ n: 1, weite: 1.6, pfeiler: 0.7, h: 3.2, kaempfer: 1.4, tief: 0.8 }),
    bruch,
    F.welt([-5.4, 0, 1.0]),
    [0, F.dreh, 0],
  );
  for (const [x, q, k, i, f] of [
    [18.4, -10.4, 5, 3, 0],
    [20.6, -4.0, 4.4, 4, 1],
    [16.6, -15.0, 5.2, 5, 1],
    [2.4, -21.4, 4.8, 6, 0],
    [-9.4, -20.4, 5.4, 7, 1],
    [-21.6, -5.0, 4.6, 8, 0],
    [-20.4, 5.2, 4.4, 9, 1],
  ] as const)
    if (Math.hypot(x, q) < r - 0.6) laubbaum(b, [x, y(x, q), q], k, i, f ? LAUB.herbst : LAUB.dunkel);
  for (const [x, q] of [
    [-18.0, 13.6],
    [-2.0, 21.4],
    [18.0, -7.4],
    [-13.6, 18.2],
  ] as const)
    busch(b, [x, y(x, q), q], 0.8, Math.round(x + 40), LAUB.dunkel);
  // Kohlenmeiler: Steinkohle wird zu Koks geschwelt, der den Hochofen erst möglich macht
  for (const [i, [x, q, R]] of (
    [
      [-14.4, 15.4, 1.5],
      [-10.4, 17.4, 1.7],
      [-6.2, 16.0, 1.5],
    ] as const
  ).entries()) {
    haufen(
      stoff('erde', { farbe: '#3c342e', farbe2: '#554638', farbe3: '#2a2522' }),
      [x, y(x, q) - 0.05, q],
      R,
      R * 0.62,
      12,
      0.16,
    );
    b.nimm(kugel(0.26, [1, 0.5, 1], 12), glutrot(2.6), [x, y(x, q) + R * 0.56, q]);
    const k = rauch({
      h: 3.4,
      r: 0.3,
      n: u.stufe === 'niedrig' ? 14 : 30,
      farbe: '#8d8078',
      deck: 0.24,
      tempo: 0.08,
      wind: 1.4,
      seed: 20 + i,
    });
    k.position.set(x, y(x, q) + R * 0.7, q);
    g.add(k);
  }
  mensch([-12.3, y(-12.3, 14.4), 14.4], 200, { haltung: 'arbeiten', gewandfarbe: '#4b4238' });
  leiter(b, N.welt([3.4, 0.1, 1.2]), N.welt([3.22, 4.6, 1.2]));
  for (const [x, q, d] of [
    [2.4, 4.4, 10],
    [3.1, 4.8, 40],
  ] as const)
    b.nimm(kiste(0.9, 0.6, 0.6), 'holzHell', [x, y(x, q) + 0.3, q], [0, d, 0]);
  const wt = new THREE.PointLight('#ff8a45', 34, 0, 2);
  wt.position.set(...F.welt([0, 1.5, 4.9]));
  const wt2 = new THREE.PointLight('#ff9550', 40, 0, 2);
  wt2.position.set(...F.welt([0, 10.2, 1.2]));
  const wt3 = new THREE.PointLight('#ffc48a', 24, 0, 2);
  wt3.position.set(...A.welt([1.4, 3.6, 1.2]));
  g.add(b.fertig(), wt, wt2, wt3);
  const n = u.stufe === 'niedrig' ? 500 : u.stufe === 'mittel' ? 1200 : 2200;
  g.add(
    gras(
      gel.streuung(n, 7, (x, q, yy) => hof(x, q) < 0.1 && gleis(x, q) > 1.7 && yy > 0.1),
      0.42,
      '#5f6b34',
      '#b39a58',
      { wind: 0.13 },
    ),
  );
  g.add(
    streu(
      feldstein(0.13, 5),
      stoff('stein', { farbe: '#6d655c', farbe2: '#4d4640' }),
      gel.streuung(60, 5, (x, q, yy) => yy > 0.1 && gleis(x, q) > 1.3),
      { mass: [0.4, 1.6] },
    ),
  );

  const lokort: V3 = GL.welt([-4.8, 2.7, 0.3]);
  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#54698f',
      horizont: '#e8a583',
      boden: '#6f6058',
      sonne: '#ffbf86',
      richtung: [-0.7, 0.05, -0.6],
      staerke: 0.8,
    },
    sonne: { farbe: '#ffd9b4', staerke: 2.9, richtung: [-0.46, 0.44, 0.78] },
    umgebung: 0.95,
    belichtung: 1.04,
    kamera: { azimut: 0.08, hoehe: 0.36, abstand: 24, ziel: [0, 3.6, -0.6] },
    punkte: {
      dampfmaschine: N.welt([AX, AY + 0.5, 0.4]),
      watt: A.welt([BX + 0.8, 3.0, 0.6]),
      lokomotive: lokort,
      jacquard: J.welt([0, 3.4, 0.6]),
      batterie: V.welt([-0.35, 1.9, 0]),
    },
    takt: (_dt, t) => {
      // Newcomen: rund zwölf Hübe in der Minute; der Kraftschlag geht schneller als der Rückweg
      const k = (t % 5) / 5,
        hub = k < 0.38 ? Math.cos((k / 0.38) * Math.PI) : -Math.cos(((k - 0.38) / 0.62) * Math.PI),
        w = 0.19 * hub;
      waage.rotation.z = w;
      const oben = AY - 0.75 + ARM * w,
        aussen = AY - 1.5 - ARM * w;
      kolben.position.y = oben - 1.55;
      spanne(kette1, CX, oben, CX, AY + 0.05, 1);
      spanne(kette2, PX, aussen, PX, AY + 0.05, 1);
      gestaenge.position.y = aussen;
      rad.rotation.z = -t * 0.9;
      balg.forEach((o, i) => (o.rotation.z = 0.1 + 0.13 * Math.sin(t * 1.8 + i * Math.PI)));
      // Watt: Planetengetriebe, das Schwungrad läuft doppelt so schnell wie der Balancier schlägt
      const f = t * 2.1,
        qx = QX + ORB * Math.cos(f),
        qy = QY + ORB * Math.sin(f),
        th = gelenk(qx - BX, qy - BY, HL, LST, 1);
      balancier.rotation.z = th;
      wkolben.position.y = BY - HL * Math.sin(th);
      pumpe.position.y = BY - HL * 0.55 * Math.sin(th);
      spanne(treib, qx, qy, BX + HL * Math.cos(th), BY + HL * Math.sin(th));
      sonne.rotation.z = 2 * f;
      regler.rotation.y = t * 5;
      spulen.position.y = Math.sin(t * 40) * 0.002;
      // Webstuhl: Karte für Karte
      const karte = Math.floor(t / 1.1) + Math.min(1, ((t / 1.1) % 1) * 4);
      (lochkarten.material as THREE.MeshStandardMaterial).map!.offset.y = -karte / 26;
      blasen.position.y = V.pos[1] + 0.86 + (t % 1.2) * 0.02;
      // Haspel
      const tief = 0.75 + 0.6 * Math.sin(t * 0.5);
      welle.rotation.x = (tief * 1) / 0.19;
      seil.scale.y = tief + 0.05;
      korb.position.y = 1.45 - tief - 0.9;
      korb.visible = korb.position.y > -0.35;
      // Der Zug fährt hin und her
      const fahrt = -4.4 + 4.2 * Math.sin(t * 0.16),
        rw = -fahrt / RR;
      lok.position.x = fahrt - 0.4;
      GL.welt([fahrt - 0.4, 2.7, 0.3]).forEach((v, i) => (lokort[i] = v));
      for (const o of raeder) o.rotation.z = rw;
      for (const o of wagen) o.rotation.z = -fahrt / 0.31;
      schwung.rotation.z = rw * 1.3;
      zahnr.rotation.z = -rw * 0.9;
      const kx = -KX + 0.34 * Math.sin(-rw * 1.3),
        ky = KY + 0.34 * Math.cos(rw * 1.3),
        xk = kx + Math.sqrt(2.45 ** 2 - (ky - 1.52) ** 2);
      kreuzkopf.position.x = xk;
      for (const o of pleuel) spanne(o, kx, ky, xk, 1.52, 1);
      wt.intensity = 34 * (1 + 0.07 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23));
    },
  };
};
export default bau;
