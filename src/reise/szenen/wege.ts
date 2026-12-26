import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur, type FigurWahl } from '../../three/figuren.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  kasten,
  kugel,
  lege,
  polar,
  quader,
  ring,
  rohr,
  rundum,
  tuch,
  unruhe,
  verbinde,
  zyl,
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
import { feldstein } from '../../three/natur.ts';
import { S, stoff } from '../../three/stoff.ts';
import { tier } from '../../three/tiere.ts';
import type { Szenenbau } from '../welt.ts';
import {
  Platz,
  fass,
  gelaender,
  hocker,
  kiste,
  krug,
  rumpf,
  sack,
  schwungdach,
  segel,
  speichenrad,
  tisch,
} from './teile.ts';

/** Nachmittag in Kaifeng: Su Songs Uhrturm, die Bogenbrücke über den Bian, eine Dschunke, Markt und Pulver. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 20;
  const h = huegel(31, 0.35, 7);
  // Der Bian fließt von hinten rechts nach vorn links: s entlang, t quer zum Fluss
  const CX = 3.4,
    CZ = 3.0,
    DX = -0.645,
    DZ = 0.764;
  const fluss = (x: number, z: number): [number, number] => {
    const s = (x - CX) * DX + (z - CZ) * DZ,
      t = (x - CX) * DZ - (z - CZ) * DX;
    return [s, t - 1.3 * Math.sin(s * 0.13)];
  };
  const am = (s: number, t: number, y = 0): V3 => {
    const q = t + 1.3 * Math.sin(s * 0.13);
    return [CX + DX * s + DZ * q, y, CZ + DZ * s - DX * q];
  };
  const W = -0.95;
  const gel = new Gelaende(
    r,
    (x, z) => {
      const [, t] = fluss(x, z),
        nass = stufe(4.9, 4.0, Math.abs(t));
      return h(x, z) * stufe(12, 17, Math.hypot(x, z)) * (1 - nass) - nass * 2.3;
    },
    W,
  );
  const gasse = (x: number, z: number): number => {
    const [s, t] = fluss(x, z);
    return Math.max(
      stufe(3.2, 2, Math.abs(s)) * stufe(4, 5, Math.abs(t)),
      stufe(9.8, 8.4, Math.abs(Math.abs(t) - 0)) * stufe(4.2, 4.8, Math.abs(t)),
      stufe(6.6, 5, Math.hypot(x + 8.6, z + 7.2)),
    );
  };
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#b0946b', farbe2: '#c7ad82', farbe3: '#7f8c4a', skala: 0.7 }),
      (x, z) => 0.8 * (1 - gasse(x, z)),
      120,
    ),
  );
  g.add(gel.rand(randStoff('#a4875e', '#6d5a45', '#5d7c74'), 2.7));
  g.add(gel.spiegel({ farbe: '#54776d', farbe2: '#a7bda9', skala: 0.4 }));

  const b = new Bau(),
    z = zufall(5),
    y = (x: number, q: number): number => gel.y(x, q);
  const rot = stoff('holz', { farbe: '#94452f', farbe2: '#6d2f22' }),
    putz = stoff('lehm', { farbe: '#e6dcc6', farbe2: '#d2c4a6', farbe3: '#efe8d8', skala: 0.5, relief: 0.4 });
  const dach = stoff('schindel', {
      farbe: '#6d7472',
      farbe2: '#565d5d',
      p: [0.3, 0.34, 0, 0],
      doppelseitig: true,
    }),
    grat = stoff('stein', { farbe: '#5b6362', farbe2: '#474e4e' });
  const planke = stoff('dielen', { farbe: '#a07447', farbe2: '#805834', p: [0.32, 0, 0.02, 0] }),
    dunkel = stoff('glatt', { farbe: '#241a14' });
  const HAUT = ['#d0a27c', '#c4946d', '#d9ae88', '#b98a64'],
    KLEID = ['#5d6f86', '#8a5a48', '#7d8a72', '#b9a582', '#4e5358', '#8f7a9a', '#d8cdb6'];
  let zahl = 0;
  const mensch = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] => {
    zahl++;
    return figur(b, p, d, {
      farbe: HAUT[zahl % 4]!,
      gewand: 'lang',
      gewandfarbe: KLEID[zahl % 7]!,
      haltung: 'stehen',
      groesse: 1.6 + (zahl % 3) * 0.05,
      ...w,
    });
  };

  /* -------------------------------------------------------------- Uhrturm des Su Song */
  const T = new Platz(b, [-8.4, 0, -7.6], 14);
  T.nimm(kasten(8.6, 0.6, 7.4, 0.06), 'kalkstein', [0, 0.28, 0]);
  const ecke = (x: number, q: number, y0: number): V3 => [
    x * (3.35 - 0.055 * y0),
    y0,
    q * (2.75 - 0.045 * y0),
  ];
  for (const x of [-1, 1])
    for (const q of [-1, 1]) T.nimm(stab(ecke(x, q, 0.5), ecke(x, q, 9.3), 0.17, 10), rot);
  for (const yy of [0.75, 5.2, 9.2])
    for (const [a, c] of [
      [
        [-1, -1],
        [1, -1],
      ],
      [
        [-1, 1],
        [1, 1],
      ],
      [
        [-1, -1],
        [-1, 1],
      ],
      [
        [1, -1],
        [1, 1],
      ],
    ] as const)
      T.nimm(stab(ecke(a[0], a[1], yy), ecke(c[0], c[1], yy), 0.13, 8), rot);
  // Rückwand und linke Wand aus Bohlen; vorn und rechts ist der Turm aufgeschnitten
  T.nimm(quader(6.3, 8.6, 0.12, 'y'), planke, [0, 4.9, -2.55]).nimm(
    quader(0.12, 8.6, 5.1, 'y'),
    planke,
    [-3.1, 4.9, 0],
  );
  T.nimm(quader(0.12, 3.6, 5.0, 'y'), planke, [2.98, 7.1, 0]);
  T.nimm(quader(6.4, 0.16, 5.3), planke, [0, 5.2, 0]).nimm(quader(6.5, 0.18, 5.6), planke, [0, 9.3, 0]);
  for (const yy of [5.28, 9.38])
    gelaender(
      b,
      [ecke(-1, 1, yy), ecke(1, 1, yy), ecke(1, -1, yy), ecke(-1, -1, yy), ecke(-1, 1, yy)].map((p) =>
        T.welt(p),
      ),
      0.85,
      rot,
      { r: 0.05, abstand: 0.9, stangen: [0.3, 0.62, 0.98] },
    );
  // Treppe an der rechten Seite
  for (const [y0, y1, q0, q1] of [
    [0.55, 5.2, 3.0, -2.2],
    [5.2, 9.3, -2.2, 2.4],
  ] as const) {
    const n = 15;
    for (let i = 0; i < n; i++)
      T.nimm(quader(0.95, 0.06, 0.34), 'holz', [
        3.95 + (y0 > 3 ? 0.0 : 0),
        y0 + ((i + 1) / n) * (y1 - y0),
        q0 + ((i + 0.5) / n) * (q1 - q0),
      ]);
    for (const k of [-0.5, 0.5])
      T.nimm(stab([3.95 + k, y0, q0], [3.95 + k, y1, q1], 0.07), rot).nimm(
        stab([3.95 + k, y0 + 0.9, q0], [3.95 + k, y1 + 0.9, q1], 0.035),
        rot,
      );
  }
  T.nimm(quader(1.4, 0.12, 1.0), planke, [3.9, 5.2, -2.7])
    .nimm(stab([4.4, 0.5, -3.0], [4.4, 5.2, -3.0], 0.1), rot)
    .nimm(stab([4.4, 0.5, 2.5], [4.4, 9.4, 2.5], 0.1), rot)
    .nimm(quader(1.4, 0.12, 0.9), planke, [3.9, 9.3, 2.8]);
  // Das große Schöpfrad: 36 Schaufeln, von Hebeln gehalten und freigegeben
  const RAD: V3 = [-1.15, 2.95, 0.55];
  const grossrad = T.teil(
    'rad',
    (o) => {
      for (const s of [-0.24, 0.24]) {
        o.nimm(ring(1.72, 0.06, 60, 7), 'holz', [0, 0, s]).nimm(ring(1.2, 0.045, 48, 6), 'holz', [0, 0, s]);
        for (let i = 0; i < 12; i++)
          o.nimm(
            stab([0, 0, s], [polar(1.76, i * 30)[0], polar(1.76, i * 30)[2], s], 0.045, 5),
            'holzDunkel',
          );
      }
      rundum(
        36,
        (w) =>
          void o.nimm(
            kasten(0.2, 0.2, 0.46, 0.02),
            'bronze',
            [polar(1.86, w)[0], polar(1.86, w)[2], 0],
            [0, 0, w],
          ),
      );
      o.nimm(stab([0, 0, -1.6], [0, 0, 1.5], 0.12, 14), 'schmiedeeisen');
    },
    RAD,
  );
  for (const q of [-0.55, 1.55])
    T.nimm(quader(0.26, 2.4, 0.26, 'y'), rot, [RAD[0], 1.75, q]).nimm(
      kasten(0.5, 0.26, 0.34, 0.03),
      'holzDunkel',
      [RAD[0], 2.92, q],
    );
  const hebel = T.teil(
    'hebel',
    (o) => {
      o.nimm(stab([-1.0, 0, 0], [0.55, 0, 0], 0.045, 7), 'schmiedeeisen')
        .nimm(kasten(0.22, 0.2, 0.2, 0.03), 'bronze', [-0.98, -0.08, 0])
        .nimm(stab([0.45, 0, 0], [0.45, -0.36, 0], 0.03, 6), 'schmiedeeisen');
    },
    [RAD[0] + 0.1, RAD[1] + 2.06, RAD[2]],
  );
  T.nimm(quader(0.12, 0.6, 0.12, 'y'), rot, [RAD[0] + 0.1, RAD[1] + 2.0, RAD[2] - 0.36]);
  // Wasserkästen links, Auffangbecken unten
  for (const [x, yy, w] of [
    [-2.78, 4.55, 0.62],
    [-2.62, 3.62, 0.5],
  ] as const) {
    T.nimm(kasten(w, 0.66, 1.0, 0.03), 'bronze', [x, yy, 0.55]).nimm(
      quader(w - 0.1, 0.03, 0.9, 'y'),
      stoff('wasser', { farbe: '#4f7f80', farbe2: '#b7d0c8' }),
      [x, yy + 0.33, 0.55],
    );
    T.nimm(quader(0.12, yy - 0.9, 0.12, 'y'), rot, [x, (yy - 0.3) / 2 + 0.3, 1.15]);
  }
  T.nimm(
    rohr(
      [
        [-2.44, 3.5, 0.55],
        [-2.2, 3.46, 0.55],
        [-2.12, 3.1, 0.55],
      ],
      0.03,
      { seg: 7 },
    ),
    stoff('wasser', { farbe: '#a9cfcb', farbe2: '#eef7f3', skala: 3 }),
  );
  T.nimm(kasten(3.6, 0.5, 1.5, 0.04), 'holzDunkel', [RAD[0], 0.78, 0.55]).nimm(
    quader(3.4, 0.03, 1.3, 'y'),
    stoff('wasser', { farbe: '#4f7f80', farbe2: '#b7d0c8' }),
    [RAD[0], 1.04, 0.55],
  );
  // Fünfstöckige Schauseite mit Türchen; auf Scheiben dahinter drehen sich die Figuren
  const P = new Platz(b, T.welt([1.72, 0.58, 1.75]), T.dreh);
  const puppen: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const B = 2.35 - i * 0.17,
      y0 = i * 0.88;
    for (const x of [-1, -0.36, 0.36, 1])
      P.nimm(quader(0.09, 0.8, 0.12, 'y'), rot, [(x * B) / 2, y0 + 0.4, 0.5]);
    P.nimm(quader(B, 0.8, 0.06, 'y'), putz, [0, y0 + 0.4, -0.55]).nimm(
      quader(B + 0.2, 0.09, 1.3),
      'holzDunkel',
      [0, y0 + 0.82, 0],
    );
    P.nimm(quader(B * 0.3, 0.24, 0.05, 'y'), putz, [-B * 0.34, y0 + 0.66, 0.5]).nimm(
      quader(B * 0.3, 0.24, 0.05, 'y'),
      putz,
      [B * 0.34, y0 + 0.66, 0.5],
    );
    P.nimm(quader(B + 0.4, 0.05, 0.5), dach, [0, y0 + 0.86, 0.62], [22, 0, 0]);
    puppen.push(
      P.teil(
        'puppen',
        (o) => {
          const n = 8 + i;
          rundum(n, (w, k) => {
            const p = polar(0.42, w),
              f = ['#a83a2c', '#3f6b52', '#6b4a86'][k % 3]!;
            o.nimm(
              dreh(
                [
                  [0.075, 0],
                  [0.05, 0.26],
                  [0.03, 0.32],
                  [0, 0.32],
                ],
                9,
              ),
              stoff('glatt', { farbe: f }),
              [p[0], 0.04, p[2]],
            ).nimm(kugel(0.045, [1, 1, 1], 8), stoff('glatt', { farbe: '#e0bd96' }), [p[0], 0.4, p[2]]);
          });
          o.nimm(zyl(0.5, 0.5, 0.04, 20), 'holz', [0, 0.02, 0]);
        },
        [0, y0 + 0.02, 0],
      ),
    );
  }
  // Himmelsglobus im Mittelgeschoss
  const globus = T.teil(
    'globus',
    (o) => {
      o.nimm(
        kugel(0.92, [1, 1, 1], 40),
        stoff('metall', { farbe: '#35545a', farbe2: '#27444a', rau: 0.55, metall: 0.5 }),
      )
        .nimm(ring(0.925, 0.018, 60, 6), 'gold')
        .nimm(ring(0.925, 0.014, 60, 6), 'gold', [0, 0, 0], [90, 0, 0])
        .nimm(ring(0.925, 0.014, 60, 6), 'gold', [0, 0, 0], [66, 0, 0]);
      const q = zufall(8);
      for (let i = 0; i < 90; i++) {
        const a = q() * 360,
          c = Math.acos(2 * q() - 1),
          s = Math.sin(c);
        o.nimm(kugel(0.018 + q() * 0.014, [1, 1, 1], 5), 'gold', [
          Math.cos(a * GRAD) * s * 0.925,
          Math.cos(c) * 0.925,
          Math.sin(a * GRAD) * s * 0.925,
        ]);
      }
    },
    [-0.5, 6.35, 0.6],
    [35, 0, 0],
  );
  T.nimm(kasten(2.3, 0.95, 2.1, 0.05), rot, [-0.5, 5.75, 0.6]).nimm(
    ring(1.0, 0.07, 48, 8),
    'bronze',
    [-0.5, 6.28, 0.6],
    [90, 0, 0],
  );
  // Armillarsphäre auf dem Dach
  const ARM: V3 = [0, 11.15, 0];
  const sphaere = T.teil(
    'sphaere',
    (o) => {
      o.nimm(ring(1.02, 0.045, 60, 7), 'bronzeNeu')
        .nimm(ring(1.0, 0.04, 60, 7), 'bronzeNeu', [0, 0, 0], [0, 90, 0])
        .nimm(ring(1.0, 0.04, 60, 7), 'bronzeNeu', [0, 0, 0], [90, 0, 0])
        .nimm(ring(1.0, 0.04, 60, 7), 'gold', [0, 0, 0], [66.5, 0, 0]);
      o.nimm(stab([0, -1.2, 0], [0, 1.2, 0], 0.03, 7), 'bronze').nimm(
        stab([-0.75, 0.42, 0.05], [0.75, -0.42, 0.05], 0.045, 8),
        'gold',
      );
    },
    ARM,
    [55, 0, 0],
  );
  T.nimm(ring(1.28, 0.065, 60, 8), 'bronze', ARM, [0, 90, 0]).nimm(
    ring(1.28, 0.075, 60, 8),
    'bronze',
    ARM,
    [90, 0, 0],
  );
  for (const w of [45, 135, 225, 315])
    T.nimm(
      rohr(
        [
          [Math.cos(w * GRAD) * 1.28, ARM[1] - 0.04, Math.sin(w * GRAD) * 1.28],
          [Math.cos(w * GRAD) * 1.5, ARM[1] - 0.75, Math.sin(w * GRAD) * 1.5],
          [Math.cos(w * GRAD) * 1.1, 9.6, Math.sin(w * GRAD) * 1.1],
        ],
        0.08,
        { seg: 8 },
      ),
      'bronze',
    );
  T.nimm(kasten(2.6, 0.24, 2.6, 0.05), 'bronze', [0, 9.52, 0]);
  for (const x of [-1, 1])
    for (const q of [-1, 1]) T.nimm(stab([x * 2.0, 9.4, q * 1.8], [x * 2.0, 12.75, q * 1.8], 0.09), rot);
  schwungdach(T, dach, {
    b: 4.0,
    t: 3.6,
    h: 1.25,
    ueber: 0.6,
    ecke: 0.35,
    first: 2.2,
    pos: [0, 12.7, 0],
    grat,
  });
  mensch(T.welt([-1.9, 9.4, 1.6]), T.dreh + 100, {
    haltung: 'zeigen',
    gewandfarbe: '#7d3b34',
    hut: 'tuch',
    hutfarbe: '#22201f',
  });
  mensch(T.welt([1.75, 5.28, 1.5]), T.dreh - 100, {
    gewandfarbe: '#4d6672',
    hut: 'tuch',
    hutfarbe: '#22201f',
  });
  mensch(T.welt([2.0, 0, 5.2]), T.dreh + 190, {
    haltung: 'zeigen',
    gewandfarbe: '#8f4a3c',
    hut: 'tuch',
    hutfarbe: '#22201f',
  });
  mensch(T.welt([3.0, 0, 5.0]), T.dreh + 200, { gewandfarbe: '#5f7d70', groesse: 1.15 });

  /* -------------------------------------------------------------- Regenbogenbrücke */
  const B = new Platz(b, [CX, 0, CZ], Math.atan2(DX, DZ) / GRAD);
  const HALB = 9.2,
    BB = 1.75,
    hoehe = (x: number): number =>
      3.15 * Math.cos((Math.min(HALB, Math.abs(x)) / HALB) * Math.PI * 0.5) ** 1.7;
  const sehne = (l: number[], q: number, dy: number): void => {
    for (let i = 0; i < l.length - 1; i++)
      B.nimm(
        stab(
          [l[i]!, hoehe(l[i]!) - dy - (Math.abs(l[i]!) > 4.8 ? 0.5 : 0), q],
          [l[i + 1]!, hoehe(l[i + 1]!) - dy - (Math.abs(l[i + 1]!) > 4.8 ? 0.5 : 0), q],
          0.15,
          8,
        ),
        'holz',
      );
  };
  for (let i = 0; i < 9; i++)
    sehne(
      i % 2 ? [-5.2, -3.1, 0, 3.1, 5.2] : [-5.2, -4.4, -1.65, 1.65, 4.4, 5.2],
      -BB + 0.2 + (i * (2 * BB - 0.4)) / 8,
      0.42,
    );
  for (const x of [-4.4, -3.1, -1.65, 0, 1.65, 3.1, 4.4])
    for (const dy of [0.22, 0.64])
      B.nimm(stab([x, hoehe(x) - dy, -BB - 0.2], [x, hoehe(x) - dy, BB + 0.2], 0.11, 8), 'holzDunkel');
  for (const [dy, um] of [
    [0.02, false],
    [-0.1, true],
  ] as const)
    B.nimm(
      tuch(
        2 * HALB,
        2 * BB,
        (v, w) => {
          const x = (v * 2 - 1) * HALB;
          return [x, hoehe(x) + dy + 0.06, (um ? 1 : -1) * (w * 2 - 1) * BB];
        },
        48,
        3,
      ),
      stoff('dielen', { farbe: '#a88457', farbe2: '#866541', p: [0.26, 0, 0.02, 0] }),
    );
  for (const q of [-BB, BB]) {
    B.nimm(
      rohr(
        Array.from({ length: 25 }, (_, i): V3 => [
          -HALB + (i * HALB) / 12,
          hoehe(-HALB + (i * HALB) / 12) - 0.02,
          q,
        ]),
        0.09,
        { seg: 6 },
      ),
      rot,
    );
    for (const dy of [0.5, 0.95])
      B.nimm(
        rohr(
          Array.from({ length: 21 }, (_, i): V3 => [-7.6 + i * 0.76, hoehe(-7.6 + i * 0.76) + dy, q]),
          0.045,
          { seg: 6 },
        ),
        rot,
      );
    for (let i = 0; i <= 14; i++)
      B.nimm(
        stab(
          [-7.6 + i * 1.086, hoehe(-7.6 + i * 1.086), q],
          [-7.6 + i * 1.086, hoehe(-7.6 + i * 1.086) + 1.05, q],
          0.055,
          6,
        ),
        rot,
      );
  }
  for (const s of [-1, 1]) {
    B.nimm(
      quader(1.5, 2.7, 4.4, 'y'),
      stoff('mauer', { farbe: '#b0a68f', farbe2: '#8f8570', p: [0.7, 0.34, 0.025, 0] }),
      [s * 5.5, -0.65, 0],
    );
    B.nimm(
      extr(
        [
          [s * 6.2, -0.1],
          [s * 9.2, -0.1],
          [s * 6.2, hoehe(6.2)],
        ],
        2 * BB - 0.1,
      ),
      stoff('erde', { farbe: '#a48860', farbe2: '#bda37a' }),
    );
  }
  const drauf = (x: number, q: number): V3 => B.welt([x, hoehe(x) + 0.08, q]);
  // Auf der Brücke: Karren, Lastträger, Kamel, Zuschauer am Geländer
  const [k1, k2] = mensch(drauf(-2.6, 0.35), B.dreh + 90, {
    haltung: 'arbeiten',
    gewand: 'hose',
    gewandfarbe: '#6e7f8b',
    hut: 'spitz',
  });
  const SK = new Platz(b, drauf(-1.05, 0.35), B.dreh);
  SK.nimm(speichenrad(0.5, { speichen: 14 }), 'holz', [0, 0.52, 0]);
  for (const s of [-1, 1]) {
    SK.nimm(stab([0.75, 0.62, s * 0.3], [-1.15, 0.86, s * 0.3], 0.035), 'holz').nimm(
      kasten(1.2, 0.05, 0.34, 0.01),
      'holzHell',
      [0, 0.7, s * 0.34],
    );
    for (let i = 0; i < 2; i++)
      SK.nimm(sack(0.22), stoff('gewebe', { farbe: '#cbb486', farbe2: '#a58f62' }), [
        -0.28 + i * 0.52,
        0.73,
        s * 0.36,
      ]);
  }
  void k1;
  void k2;
  tier(b, 'kamel', drauf(3.4, -0.5), B.dreh + 180, { mass: 0.92, schritt: 0.6 });
  mensch(drauf(5.0, -0.85), B.dreh - 90, { haltung: 'gehen', gewandfarbe: '#8f6a48' });
  for (const [x, q, d] of [
    [0.6, 1.35, 0],
    [1.4, 1.4, 14],
    [-0.5, -1.35, 180],
  ] as const)
    mensch(drauf(x, q), B.dreh + d, { haltung: q > 0 ? 'zeigen' : 'stehen' });
  const [sa, sb] = mensch(drauf(-5.6, -0.6), B.dreh - 90, {
    haltung: 'schulterlast',
    gewand: 'hose',
    gewandfarbe: '#a88c5e',
    hut: 'spitz',
  });
  void sb;
  const joch = B.dreh * GRAD,
    jx = Math.cos(joch) * 0.95,
    jz = -Math.sin(joch) * 0.95;
  b.nimm(
    rohr(
      [
        [sa[0] - jx, sa[1] - 0.1, sa[2] - jz],
        [sa[0], sa[1] + 0.03, sa[2]],
        [sa[0] + jx, sa[1] - 0.1, sa[2] + jz],
      ],
      0.022,
      { seg: 6 },
    ),
    'bambus',
  );
  for (const s of [-1, 1])
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.2, 0],
          [0.26, 0.24],
          [0.23, 0.26],
        ],
        14,
      ),
      'stroh',
      [sa[0] + s * jx, sa[1] - 0.95, sa[2] + s * jz],
    ).nimm(
      stab(
        [sa[0] + s * jx, sa[1] - 0.1, sa[2] + s * jz],
        [sa[0] + s * jx, sa[1] - 0.72, sa[2] + s * jz],
        0.01,
        4,
      ),
      'seil',
    );

  /* -------------------------------------------------------------- Dschunke, seitlich aufgeschnitten */
  const J = new Platz(b, am(9.6, 0.25, W - 0.72), Math.atan2(-DZ, DX) / GRAD);
  const jm = { lang: 12.4, breit: 3.5, hoch: 1.75, bug: 1.1, heck: 1.5, spiegel: 0.62, flach: 0.75 },
    R = rumpf(jm);
  const schiffholz = stoff('dielen', {
    farbe: '#8c6238',
    farbe2: '#6d4926',
    p: [0.24, 0, 0.02, 0],
    doppelseitig: true,
  });
  J.nimm(R.stueck(0, 0.3, 0, 1), schiffholz)
    .nimm(R.stueck(0.3, 0.72, 0.11, 1), schiffholz)
    .nimm(R.stueck(0.72, 1, 0, 1), schiffholz);
  for (const q of [0.12, 0.3, 0.405, 0.51, 0.615, 0.72, 0.86]) J.nimm(R.schott(q, 0.96), planke);
  const reling = (s: number): V3[] =>
    Array.from({ length: 25 }, (_, i): V3 => [
      (i / 24 - 0.5) * jm.lang * 0.985,
      R.bord(i / 24) + 0.02,
      s * R.breite(Math.min(0.985, i / 24)) * 1.0,
    ]);
  for (const s of [-1, 1]) J.nimm(rohr(reling(s), 0.075, { seg: 7 }), rot);
  // Ladung in den Kammern, eine läuft voll und das Schiff schwimmt weiter
  for (const [q, was] of [
    [0.35, 'krug'],
    [0.457, 'wasser'],
    [0.562, 'krug'],
    [0.667, 'sack'],
  ] as const) {
    const x = (q - 0.5) * jm.lang;
    if (was === 'wasser')
      J.nimm(quader(1.22, 0.5, 2.9, 'y'), stoff('wasser', { farbe: '#4f7f78', farbe2: '#b9d2c6' }), [
        x,
        1.02,
        0,
      ]);
    else
      for (let i = 0; i < 6; i++) {
        if (was === 'krug')
          J.nimm(krug(0.5), stoff('glatt', { farbe: '#c8d8cc', rau: 0.2 }), [
            x - 0.36 + (i % 3) * 0.36,
            0.84,
            -0.75 + (i > 2 ? 0.55 : 0),
          ]);
        else
          J.nimm(sack(0.24), stoff('gewebe', { farbe: '#c9b283', farbe2: '#a18b60' }), [
            x - 0.3 + (i % 3) * 0.3,
            0.84,
            -0.8 + (i > 2 ? 0.55 : 0),
          ]);
      }
  }
  J.nimm(quader(5.2, 0.06, 3.0), 'holzDunkel', [0.1, 0.8, 0]);
  // Deck, Kajüte, Ruder
  J.nimm(quader(3.5, 0.08, 3.0), planke, [-4.2, 1.72, 0]).nimm(
    quader(2.0, 0.08, 2.6),
    planke,
    [3.75, 1.72, 0],
  );
  J.nimm(
    tuch(
      2.8,
      3,
      (v, w) => [-5.3 + v * 2.7, 1.75 + Math.sin(w * Math.PI) * 1.45, Math.cos(w * Math.PI) * 1.25],
      8,
      16,
    ),
    stoff('stroh', { farbe: '#b79a5f', farbe2: '#7d6538', doppelseitig: true, skala: 0.9 }),
  );
  J.nimm(kasten(0.9, 1.9, 0.08, 0.02), 'holzDunkel', [-6.45, 0.75, 0])
    .nimm(stab([-6.2, 0, 0], [-6.05, 3.4, 0], 0.07), 'holzDunkel')
    .nimm(stab([-6.05, 3.35, 0], [-4.7, 3.55, 0.3], 0.045), 'holz');
  mensch(J.welt([-4.6, 1.76, 0.95]), J.dreh - 90, {
    haltung: 'arbeiten',
    gewand: 'hose',
    gewandfarbe: '#5e6d78',
    hut: 'spitz',
  });
  mensch(J.welt([4.4, 1.76, 0.4]), J.dreh + 60, {
    haltung: 'zeigen',
    gewand: 'hose',
    gewandfarbe: '#94744c',
    hut: 'spitz',
  });
  const tuchstoff = stoff('stroh', { farbe: '#c8a666', farbe2: '#94743d', doppelseitig: true, skala: 1.6 });
  for (const [x, hh, w0, w1] of [
    [0.9, 8.4, 2.3, 1.5],
    [4.4, 6.4, 1.6, 1.0],
  ] as const) {
    J.nimm(stab([x, 0.4, 0], [x, hh, 0], 0.11, 10), 'holz');
    const e: [V3, V3, V3, V3] = [
      [x - w0 * 1.35, 2.5, 0.9],
      [x + w0 * 0.55, 2.35, -0.3],
      [x + w1 * 0.6, hh - 0.5, -0.25],
      [x - w1 * 1.2, hh - 0.15, 0.65],
    ];
    J.nimm(segel(e, [0.1, 0, 0.5]), tuchstoff);
    for (let i = 0; i <= 6; i++) {
      const v = i / 6,
        p = (s: number): V3 => {
          const w = Math.sin(Math.PI * s) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.06));
          return [0, 1, 2].map(
            (k) =>
              (e[0][k]! * (1 - s) + e[1][k]! * s) * (1 - v) +
              (e[3][k]! * (1 - s) + e[2][k]! * s) * v +
              [0.1, 0, 0.5][k]! * w,
          ) as V3;
        };
      J.nimm(rohr([p(0), p(0.33), p(0.66), p(1)], 0.035, { seg: 6 }), 'bambus');
      if (i < 6) J.nimm(stab(p(0), [x - w0 * 1.9, 2.2, 0.8], 0.01, 4), 'seil');
    }
  }
  // Kleiner Kahn hinter der Brücke
  const N = new Platz(b, am(-8.6, 0.4, W - 0.22), Math.atan2(-DZ, DX) / GRAD),
    nm = { lang: 5, breit: 1.4, hoch: 0.62, bug: 0.4, heck: 0.35, spiegel: 0.6, flach: 0.8 };
  N.nimm(rumpf(nm).schale, schiffholz).nimm(
    tuch(
      2,
      2,
      (v, w) => [-1.0 + v * 1.8, 0.62 + Math.sin(w * Math.PI) * 0.85, Math.cos(w * Math.PI) * 0.66],
      6,
      12,
    ),
    'stroh',
  );
  mensch(N.welt([-1.9, 0.3, 0]), N.dreh + 90, {
    haltung: 'arbeiten',
    gewand: 'hose',
    gewandfarbe: '#847a63',
    hut: 'spitz',
  });

  /* -------------------------------------------------------------- Häuser */
  const haus = (
    p: V3,
    d: number,
    w: { b: number; t: number; h: number; offen?: boolean; stock?: boolean },
  ): Platz => {
    const Q = new Platz(b, p, d),
      { b: bb, t, h: hh } = w;
    Q.nimm(kasten(bb + 0.8, 0.3, t + 0.8, 0.03), 'kalkstein', [0, 0.1, 0]);
    const etage = (y0: number, B2: number, T2: number, H2: number, offen: boolean): void => {
      Q.nimm(quader(B2, H2, 0.1, 'y'), putz, [0, y0 + H2 / 2, -T2 / 2]);
      for (const s of [-1, 1]) Q.nimm(quader(0.1, H2, T2, 'y'), putz, [(s * B2) / 2, y0 + H2 / 2, 0]);
      const n = Math.round(B2 / 1.5);
      for (let i = 0; i <= n; i++)
        Q.nimm(
          stab([-B2 / 2 + (i * B2) / n, y0, T2 / 2], [-B2 / 2 + (i * B2) / n, y0 + H2, T2 / 2], 0.1, 8),
          rot,
        );
      Q.nimm(quader(B2 + 0.2, 0.18, 0.2, 'x'), rot, [0, y0 + H2 - 0.1, T2 / 2]);
      for (let i = 0; i < n; i++) {
        const x = -B2 / 2 + ((i + 0.5) * B2) / n;
        if (offen && i !== 0) continue;
        Q.nimm(
          quader(B2 / n - 0.2, H2 - 0.2, 0.05, 'y'),
          stoff('papier', { farbe: '#e9dcbc', farbe2: '#d6c59d' }),
          [x, y0 + H2 / 2 - 0.1, T2 / 2 - 0.02],
        );
        for (let k = 1; k < 5; k++)
          Q.nimm(quader(0.035, H2 - 0.3, 0.05, 'y'), rot, [
            x - B2 / n / 2 + (k * B2) / n / 5,
            y0 + H2 / 2 - 0.1,
            T2 / 2 + 0.02,
          ]);
        for (const v of [0.3, 0.55, 0.8])
          Q.nimm(quader(B2 / n - 0.2, 0.035, 0.05, 'x'), rot, [x, y0 + H2 * v, T2 / 2 + 0.02]);
      }
      if (offen)
        Q.nimm(quader(B2 - 0.2, H2 - 0.2, 0.04, 'y'), dunkel, [0, y0 + H2 / 2, -T2 / 2 + 0.1]).nimm(
          kasten(B2 * 0.62, 0.8, 0.5, 0.03),
          'holz',
          [B2 * 0.14, y0 + 0.4, T2 / 2 - 0.35],
        );
    };
    etage(0.22, bb, t, hh, !!w.offen);
    if (w.stock) {
      schwungdach(Q, dach, {
        b: bb,
        t,
        h: 0.75,
        ueber: 0.75,
        ecke: 0.3,
        pos: [0, hh + 0.2, 0],
        grat,
        first: bb * 0.8,
      });
      etage(hh + 0.55, bb * 0.84, t * 0.8, hh * 0.82, false);
      schwungdach(Q, dach, {
        b: bb * 0.84,
        t: t * 0.8,
        h: 1.35,
        ueber: 0.8,
        ecke: 0.42,
        pos: [0, hh * 1.82 + 0.5, 0],
        grat,
      });
    } else schwungdach(Q, dach, { b: bb, t, h: 1.35, ueber: 0.75, ecke: 0.4, pos: [0, hh + 0.2, 0], grat });
    return Q;
  };
  const quer = Math.atan2(DZ, -DX) / GRAD;
  haus(am(-6.4, -10.2), quer, { b: 4.6, t: 3.4, h: 2.7, offen: true, stock: true });
  haus(am(-12.2, -9.6), quer, { b: 4.4, t: 3.2, h: 2.6, offen: true });
  haus([-14.6, 0, 1.6], 62, { b: 4.6, t: 3.4, h: 2.6 });
  haus([-3.2, 0, -15.6], 10, { b: 5.0, t: 3.4, h: 2.7 });
  haus([14.8, 0, -1.6], -34, { b: 4.4, t: 3.2, h: 2.6 });
  haus([-13.2, 0, 8.2], 72, { b: 3.8, t: 3.0, h: 2.4 });

  /* -------------------------------------------------------------- Pulverwerkstatt */
  const PW = new Platz(b, [13.6, 0, 5.4], -20);
  for (const [x, q] of [
    [-2.2, -1.6],
    [2.2, -1.6],
    [-2.2, 1.4],
    [2.2, 1.4],
  ] as const)
    PW.nimm(stab([x, 0, q], [x, 2.5, q], 0.09), rot);
  PW.nimm(quader(4.4, 1.6, 0.14, 'y'), putz, [0, 0.8, -1.65]);
  PW.nimm(
    tuch(5.2, 3.8, (v, w) => [-2.6 + v * 5.2, 2.5 + 0.55 * Math.sin(w * Math.PI), -1.95 + w * 3.7], 6, 14),
    stoff('stroh', { farbe: '#b2955a', farbe2: '#7b6235', doppelseitig: true, skala: 0.8 }),
  );
  tisch(PW, [-0.7, 0, -0.6], 2.4, 0.8, 0.75);
  for (const [x, f, f2] of [
    [-1.5, '#efece2', '#d9d5c8'],
    [-0.7, '#dcc23c', '#b99a1e'],
    [0.1, '#2a2725', '#151312'],
  ] as const)
    PW.nimm(
      dreh(
        [
          [0, 0],
          [0.18, 0],
          [0.27, 0.11],
          [0.25, 0.11],
          [0.16, 0.03],
          [0, 0.03],
        ],
        18,
      ),
      'tonDunkel',
      [x, 0.76, -0.6],
    ).nimm(
      dreh(
        [
          [0.21, 0.08],
          [0.1, 0.18],
          [0, 0.22],
        ],
        14,
      ),
      stoff('sand', { farbe: f, farbe2: f2, skala: 3 }),
      [x, 0.76, -0.6],
    );
  mensch(PW.welt([-0.9, 0, -1.25]), PW.dreh, {
    haltung: 'arbeiten',
    gewandfarbe: '#4d4a55',
    hut: 'tuch',
    hutfarbe: '#22201f',
  });
  // Brandpfeile im Ständer
  for (const s of [-1, 1]) PW.nimm(stab([1.0 + s * 0.6, 0, -1.2], [1.0 + s * 0.6, 1.3, -1.2], 0.05), rot);
  PW.nimm(stab([0.35, 1.1, -1.2], [1.65, 1.1, -1.2], 0.035), rot);
  for (let i = 0; i < 6; i++)
    PW.nimm(stab([0.5 + i * 0.2, 0.05, -0.92], [0.5 + i * 0.2, 1.75, -1.22], 0.014, 5), 'bambus')
      .nimm(
        stab([0.5 + i * 0.2, 1.25, -1.13], [0.5 + i * 0.2, 1.55, -1.185], 0.045, 8),
        stoff('papier', { farbe: '#b8422e', farbe2: '#93301f' }),
      )
      .nimm(
        dreh(
          [
            [0.026, 0],
            [0, 0.12],
          ],
          4,
        ),
        'eisen',
        [0.5 + i * 0.2, 1.74, -1.22],
      );
  fass(PW, [1.95, 0, 0.2], 0.75);
  // Probe im Freien: Stichflamme auf einer Steinplatte
  const PR = PW.welt([-0.4, 0, 3.2]);
  b.nimm(unruhe(kugel(0.55, [1.2, 0.3, 1], 16), 0.05, 3, 2), 'granit', [PR[0], 0.05, PR[2]]);
  const [pa] = mensch([PR[0] + 1.5, 0, PR[2] + 0.35], -100, {
    haltung: 'zeigen',
    gewandfarbe: '#6e3c33',
    hut: 'tuch',
    hutfarbe: '#22201f',
  });
  b.nimm(stab(pa, [PR[0] + 0.12, 0.28, PR[2]], 0.012, 5), 'bambus');
  mensch([PR[0] - 1.9, 0, PR[2] - 0.3], 100, { haltung: 'heben', gewandfarbe: '#7d8a72' });
  const blitz = b.teil(
    'blitz',
    (o) => {
      const f = stoff('glatt', { farbe: '#fff0c8', glut: '#ffcf6a', glutstaerke: 4 });
      o.nimm(kugel(0.24, [1, 1.3, 1], 12), f);
      rundum(9, (w, i) =>
        o.nimm(
          stab(
            [0, 0.1, 0],
            [
              polar(1, w)[0] * (0.7 + (i % 3) * 0.25),
              0.6 + (i % 4) * 0.35,
              polar(1, w)[2] * (0.7 + (i % 3) * 0.25),
            ],
            0.028,
            5,
          ),
          f,
        ),
      );
    },
    [PR[0], 0.3, PR[2]],
  );
  const qualm = rauch({ h: 4.5, r: 0.3, n: 40, farbe: '#efece4', deck: 0.34, tempo: 0.13, wind: 0.5 });
  qualm.position.set(PR[0], 0.5, PR[2]);

  /* -------------------------------------------------------------- Marktstände am Kai */
  const stand = (p: V3, d: number, w: number, f1: string, f2: string): Platz => {
    const Q = new Platz(b, p, d);
    for (const [x, q] of [
      [-1, -0.9],
      [1, -0.9],
      [-1, 0.9],
      [1, 0.9],
    ] as const)
      Q.nimm(stab([(x * w) / 2, 0, q], [(x * w) / 2, q < 0 ? 2.55 : 2.2, q], 0.045), 'bambus');
    for (let i = 0; i < 8; i++)
      Q.nimm(
        tuch(
          w / 8,
          2.4,
          (v, k) => [
            -w / 2 - 0.2 + ((i + v) * (w + 0.4)) / 8,
            2.62 - 0.36 * k - 0.1 * Math.sin(k * Math.PI),
            -1.1 + k * 2.4,
          ],
          2,
          8,
        ),
        stoff('gewebe', { farbe: i % 2 ? f1 : f2, farbe2: i % 2 ? f1 : f2, doppelseitig: true, skala: 2 }),
      );
    return Q;
  };
  // Papiergeld: links Münzschnüre, rechts ein Zettel
  const G = stand([9.0, 0, 13.4], 18, 2.8, '#b4553c', '#e2d3ae');
  tisch(G, [0, 0, 0.35], 2.5, 0.7, 0.82);
  const muenzen = (x: number, y0: number, q: number, n: number): void => {
    for (let i = 0; i < n; i++)
      G.nimm(ring(0.06, 0.026, 12, 6), 'bronze', [x + i * 0.034, y0, q], [0, 84, 0]);
  };
  for (let k = 0; k < 9; k++)
    muenzen(-1.15 + (k % 3) * 0.05, 0.9 + Math.floor(k / 3) * 0.1, 0.15 + (k % 3) * 0.17, 17);
  const schein = stoff('papier', { farbe: '#d9c79c', farbe2: '#bfa877' });
  for (let i = 0; i < 4; i++)
    G.nimm(kasten(0.17, 0.008, 0.28, 0.002), schein, [0.45 + i * 0.22, 0.83, 0.3], [0, 8 * i - 12, 0]).nimm(
      quader(0.05, 0.006, 0.05),
      stoff('glatt', { farbe: '#b02c1e' }),
      [0.45 + i * 0.22, 0.837, 0.36],
      [0, 8 * i - 12, 0],
    );
  mensch(G.welt([-0.3, 0, -0.45]), G.dreh, {
    haltung: 'arbeiten',
    gewandfarbe: '#3f5a66',
    hut: 'tuch',
    hutfarbe: '#22201f',
  });
  const [ga] = mensch(G.welt([0.7, 0, 1.35]), G.dreh + 184, { haltung: 'zeigen', gewandfarbe: '#a8703f' });
  b.nimm(kasten(0.2, 0.32, 0.008, 0.002), schein, [ga[0], ga[1] + 0.1, ga[2]], [0, G.dreh, 6]);
  // Zeichen über dem Stand: eine Münze mit quadratischem Loch
  G.nimm(stab([1.5, 0, 1.0], [1.5, 3.3, 1.0], 0.04), 'bambus')
    .nimm(
      lege(
        dreh(
          [
            [0.19, -0.03],
            [0.42, -0.03],
            [0.42, 0.03],
            [0.19, 0.03],
            [0.19, -0.03],
          ],
          4,
        ),
        [0, 0, 0],
        [90, 0, 45],
      ),
      'bronze',
      [1.5, 2.85, 1.06],
    )
    .nimm(ring(0.42, 0.05, 36, 8), 'bronze', [1.5, 2.85, 1.06]);
  // Kompass: schwimmende Nadel in einer Schale
  const KO = stand(am(6.6, 7.0), -28, 2.2, '#4f7072', '#ded2b4');
  tisch(KO, [0, 0, 0.3], 1.7, 0.8, 0.74, rot);
  KO.nimm(
    dreh(
      [
        [0, 0],
        [0.16, 0],
        [0.34, 0.16],
        [0.36, 0.2],
        [0.32, 0.19],
        [0.15, 0.04],
        [0, 0.04],
      ],
      30,
    ),
    stoff('glatt', { farbe: '#a9c4b2', rau: 0.25 }),
    [0, 0.75, 0.32],
  ).nimm(
    zyl(0.315, 0.315, 0.012, 30),
    stoff('wasser', { farbe: '#6d9a94', farbe2: '#cfe2da', skala: 3 }),
    [0, 0.92, 0.32],
  );
  const nadel = KO.teil(
    'nadel',
    (o) => {
      o.nimm(stab([-0.21, 0, 0], [0.21, 0, 0], 0.009, 6), 'eisen').nimm(
        dreh(
          [
            [0.02, 0],
            [0, 0.07],
          ],
          4,
        ),
        stoff('glatt', { farbe: '#a83a2c' }),
        [0.21, 0, 0],
        [0, 0, -90],
      );
      for (const s of [-0.08, 0.08]) o.nimm(stab([s, 0, -0.05], [s, 0, 0.05], 0.012, 6), 'stroh');
    },
    [0, 0.945, 0.32],
  );
  mensch(KO.welt([0.1, 0, -0.45]), KO.dreh, {
    haltung: 'arbeiten',
    gewandfarbe: '#6b4a5e',
    hut: 'tuch',
    hutfarbe: '#22201f',
  });
  mensch(KO.welt([-0.75, 0, 1.45]), KO.dreh + 160, {
    haltung: 'stehen',
    gewand: 'hose',
    gewandfarbe: '#6b7d88',
    hut: 'spitz',
  });
  hocker(KO, [1.5, 0, 0.9]);
  // Porzellan in Stroh, Säcke, Kisten am Ufer
  for (const [s, t] of [
    [4.6, 6.0],
    [5.4, 5.7],
    [12.2, 6.4],
  ] as const)
    b.nimm(kiste(0.95, 0.5, 0.65), 'holzHell', am(s, t, 0.25), [0, s * 30, 0]);
  for (let i = 0; i < 7; i++)
    b.nimm(
      krug(0.42),
      stoff('glatt', { farbe: '#c8d8cc', rau: 0.2 }),
      am(12.0 + (i % 4) * 0.42, 5.6 + Math.floor(i / 4) * 0.4),
    );
  for (let i = 0; i < 5; i++)
    b.nimm(
      sack(0.3),
      stoff('gewebe', { farbe: '#cbb486', farbe2: '#a58f62' }),
      am(4.4 + (i % 3) * 0.6, 7.4 + Math.floor(i / 3) * 0.55),
      [0, i * 50, 0],
    );
  mensch(am(3.9, 6.6), 200, { haltung: 'tragen', gewand: 'hose', gewandfarbe: '#8d7a55' });
  mensch(am(-4.2, 6.6), 160, { haltung: 'gehen', gewandfarbe: '#547064' });
  mensch(am(-4.9, 6.2), 160, { haltung: 'gehen', gewandfarbe: '#a5604a' });

  /* Ein Kind lässt einen Papierdrachen steigen */
  const KD: V3 = [-10.2, 0, 4.6],
    [kh] = mensch(KD, 150, { haltung: 'heben', gewand: 'kurz', gewandfarbe: '#c06b3c', groesse: 1.15 });
  const drachen: V3 = [-15.2, 9.6, 0.6];
  b.nimm(
    rohr([kh, [-11.6, 3.4, 3.4], drachen], 0.008, { seg: 4, stuecke: 20 }),
    stoff('glatt', { farbe: '#efe6d0' }),
  );
  b.nimm(
    verbinde([
      lege(
        extr(
          [
            [-0.7, 0.1],
            [0, 0.72],
            [0.7, 0.1],
            [0, -0.75],
          ],
          0.02,
        ),
        [0, 0, 0],
      ),
    ]),
    stoff('papier', { farbe: '#c9452f', farbe2: '#a83422' }),
    drachen,
    [-18, 24, 6],
  );
  b.nimm(
    rohr(
      [
        [drachen[0], drachen[1] - 0.7, drachen[2]],
        [drachen[0] - 0.5, drachen[1] - 1.5, drachen[2] + 0.1],
        [drachen[0] - 0.2, drachen[1] - 2.4, drachen[2]],
      ],
      0.03,
      { seg: 5 },
    ),
    stoff('papier', { farbe: '#e0c069', farbe2: '#c9a344' }),
  );

  /* -------------------------------------------------------------- Weiden und Ufer */
  const weide = (x: number, q: number, k: number, i: number): void => {
    const p: V3 = [x, y(x, q), q],
      w = zufall(i),
      l = stoff('laub', {
        farbe: '#8d9c4a',
        farbe2: '#5c6f33',
        farbe3: '#b7bf6a',
        doppelseitig: true,
        skala: 0.4,
      });
    b.nimm(
      rohr(
        [
          [x, p[1] - 0.2, q],
          [x + 0.12 * k * 0.3, p[1] + k * 0.34, q],
          [x - 0.1, p[1] + k * 0.66, q + 0.1],
        ],
        (t) => k * (0.055 - 0.03 * t),
        { seg: 9 },
      ),
      'holzDunkel',
    );
    for (let j = 0; j < 5; j++)
      b.nimm(unruhe(kugel(k * 0.2, [1.25, 0.6, 1.2], 14), k * 0.05, 1.8, i + j), l, [
        x + Math.cos(j * 1.3) * k * 0.17,
        p[1] + k * (0.72 + 0.06 * (j % 2)),
        q + Math.sin(j * 1.3) * k * 0.17,
      ]);
    for (let j = 0; j < 46; j++) {
      const a = w() * Math.PI * 2,
        d = k * zwischen(w, 0.16, 0.42),
        ob = p[1] + k * (0.86 - (d / k) * 0.62),
        un = p[1] + k * zwischen(w, 0.16, 0.36),
        bx = x + Math.cos(a) * d,
        bz = q + Math.sin(a) * d;
      b.nimm(
        rohr(
          [
            [bx, ob, bz],
            [bx + Math.cos(a) * k * 0.05, (ob + un) / 2, bz + Math.sin(a) * k * 0.05],
            [bx + Math.cos(a) * k * 0.055, un, bz + Math.sin(a) * k * 0.055],
          ],
          (t) => k * 0.017 * (1 - t * 0.6),
          { seg: 4, stuecke: 5, flach: 0.35 },
        ),
        l,
      );
    }
  };
  for (const [s, t, k] of [
    [8.6, -6.2, 4.8],
    [15.6, -6.4, 5.0],
    [-4.4, 6.4 + 1.6, 4.8],
    [-11.6, 6.0, 5.4],
    [15.2, 6.9, 4.6],
  ] as const) {
    const p = am(s, t);
    if (Math.hypot(p[0], p[2]) < r - 1) weide(p[0], p[2], k, Math.round(s * 7 + 100));
  }
  laubbaum(b, [-16.2, y(-16.2, -6.6), -6.6], 5.6, 4, LAUB.dunkel);
  laubbaum(b, [2.6, y(2.6, -18), -18], 5.2, 6, LAUB.dunkel);
  laubbaum(b, [17.4, y(17.4, 3.0), 3.0], 4.6, 9, LAUB.dunkel);
  for (const [x, q, k] of [
    [-11.2, 13.4, 0.8],
    [-3.6, -11.2, 0.7],
    [16.4, 9.4, 0.8],
    [10.2, -7.6, 0.7],
  ] as const)
    busch(b, [x, y(x, q), q], k, Math.round(x * 3 + 60), LAUB.dunkel);
  // Uferbefestigung aus Pfählen
  for (const t of [-4.5, 4.5])
    for (let s = -16; s < 17; s += 0.55) {
      const p = am(s, t);
      if (Math.abs(s) < 2.6 || Math.hypot(p[0], p[2]) > r - 0.5) continue;
      b.nimm(stab([p[0], -1.9, p[2]], [p[0], 0.08 + zwischen(z, -0.05, 0.08), p[2]], 0.12, 7), 'holzDunkel');
    }
  g.add(b.fertig(), qualm);
  const m = u.stufe === 'niedrig' ? 420 : u.stufe === 'mittel' ? 1000 : 1900;
  g.add(
    gras(
      gel.streuung(m, 7, (x, q, yy) => gasse(x, q) < 0.25 && yy > -0.1),
      0.34,
      '#727c3f',
      '#b7ad66',
      { wind: 0.14 },
    ),
  );
  g.add(
    gras(
      gel.streuung(
        Math.round(m * 0.25),
        23,
        (x, q) => Math.abs(Math.abs(fluss(x, q)[1]) - 4.3) < 0.35 && fluss(x, q)[0] > 4,
      ),
      0.9,
      '#5d7038',
      '#a3a75c',
      { wind: 0.12, halme: 7 },
    ),
  );
  g.add(
    streu(
      feldstein(0.12, 5),
      S.stein(),
      gel.streuung(40, 5, (x, q, yy) => gasse(x, q) < 0.3 && yy > -0.1),
      { mass: [0.4, 1.5] },
    ),
  );

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#6f9dbd',
      horizont: '#f0dab0',
      boden: '#b7a07a',
      sonne: '#ffdf9e',
      richtung: [-0.75, 0.36, -0.2],
      staerke: 0.6,
    },
    sonne: { farbe: '#ffe3b4', staerke: 3.5, richtung: [-0.66, 0.68, 0.52] },
    umgebung: 0.8,
    belichtung: 0.95,
    kamera: { azimut: 0.12, hoehe: 0.36, abstand: 23.5, ziel: [-0.4, 3.0, 0] },
    punkte: {
      raederuhr: T.welt([RAD[0] + 0.4, RAD[1] + 0.6, 1.2]),
      dschunke: J.welt([-0.6, 1.5, 1.8]),
      schiesspulver: [PR[0], 1.0, PR[2]],
      kompass: KO.welt([0, 1.05, 0.4]),
      papiergeld: G.welt([0.6, 1.1, 0.5]),
    },
    takt: (_dt, t) => {
      // Die Hemmung: Rad steht, Schaufel füllt sich, Rad rückt um eine Schaufel weiter
      const n = Math.floor(t / 1.6),
        k = t / 1.6 - n,
        vor = k > 0.72 ? ((k - 0.72) / 0.28) ** 2 * (3 - (2 * (k - 0.72)) / 0.28) : 0;
      grossrad.rotation.z = (n + vor) * 10 * GRAD;
      hebel.rotation.z = Math.sin(Math.min(1, Math.max(0, (k - 0.6) / 0.4)) * Math.PI) * 0.16;
      for (const [i, o] of puppen.entries())
        o.rotation.y = T.dreh * GRAD + (n + vor) * (i % 2 ? -1 : 1) * 15 * GRAD;
      globus.rotateY(0.0009);
      sphaere.rotateY(0.0012);
      nadel.rotation.y =
        Math.PI / 2 + KO.dreh * GRAD * 0 + Math.sin(t * 0.9) * 0.06 * Math.exp(-((t * 0.13) % 1) * 2);
      const f = (t % 6.5) / 6.5,
        a = f < 0.045 ? Math.sin((f / 0.045) * Math.PI) : 0;
      blitz.visible = a > 0.02;
      blitz.scale.setScalar(0.2 + 1.1 * a);
    },
  };
};
export default bau;
