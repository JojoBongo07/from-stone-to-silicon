import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur } from '../../three/figuren.ts';
import {
  Bau,
  GRAD,
  dreh,
  kasten,
  kugel,
  quader,
  rohr,
  tuch,
  verbinde,
  lege,
  type Geo,
  type V3,
} from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  gras,
  huegel,
  palme,
  randStoff,
  rauch,
  stab,
  streu,
  stufe,
} from '../../three/landschaft.ts';
import { feldstein } from '../../three/natur.ts';
import { stoff } from '../../three/stoff.ts';
import { tier } from '../../three/tiere.ts';
import type { Szenenbau } from '../welt.ts';
import { Platz, krug, leiter, rumpf, scheibenrad, segel } from './teile.ts';

/** Vormittag in Uruk: der weiße Tempel über der Lehmstadt, Boote am Kai, Schreiber, Schmelzer, Pflug. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 25;
  const h = huegel(17, 0.25, 9);
  // Der Kanal kommt von hinten rechts und biegt vor der Stadt nach vorn
  const mitte = (z: number): number => 9.2 + 4.6 * Math.sin((z + 6) * 0.085) + z * 0.13;
  const wasser = (x: number, z: number): number => stufe(4.6, 3.2, Math.abs(x - mitte(z)));
  const stadt = (x: number, z: number): number => stufe(15, 11.5, Math.hypot((x + 6) * 0.86, z + 6.5));
  const gel = new Gelaende(
    r,
    (x, z) =>
      h(x, z) * (1 - stadt(x, z)) * (1 - wasser(x, z)) +
      stadt(x, z) * 0.7 * (1 - wasser(x, z)) -
      wasser(x, z) * 1.9,
    -0.75,
  );
  const acker = (x: number, z: number): boolean =>
    x > -17 && x < -1.5 && z > 8.6 && z < 20 && Math.hypot(x, z) < r - 1;
  const gruen = (x: number, z: number): number =>
    acker(x, z) ? 0.05 : (1 - stadt(x, z)) * (0.35 + 0.65 * stufe(9, 4.4, Math.abs(x - mitte(z))));
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#a98a60', farbe2: '#c2a576', farbe3: '#7d8a48', skala: 0.55 }),
      gruen,
      120,
    ),
  );
  g.add(gel.rand(randStoff('#9c7d56', '#5b4a39', '#4f7470'), 1.35 * 2.5));
  g.add(gel.spiegel({ farbe: '#4e6f69', farbe2: '#90aaa0', skala: 0.32 }));

  const b = new Bau(),
    z = zufall(21),
    y = (x: number, q: number): number => gel.y(x, q);
  const lehm = ['#c9a87c', '#bd9b6e', '#d3b58a', '#b69365'].map((f) =>
    stoff('lehm', { farbe: f, farbe2: '#a58259', skala: 0.4 }),
  );
  const dach = stoff('lehm', { farbe: '#ab8b62', farbe2: '#937450', skala: 0.35 });
  const dunkel = stoff('glatt', { farbe: '#231a13' });
  const weiss = stoff('lehm', {
    farbe: '#efe9dc',
    farbe2: '#ded5c2',
    farbe3: '#f6f2e8',
    skala: 0.35,
    relief: 0.5,
  });

  /* Tempelterrasse mit Nischen und Rampe; oben der Weiße Tempel */
  const T = new Platz(b, [-9.4, 0.55, -10.6], 24);
  const LT = 11.5,
    TT = 9.6,
    HT = 5.2,
    schraeg = 1.05;
  T.nimm(prisma(LT, TT, HT, schraeg), lehm[0]!);
  for (const [n, L, tief, dr] of [
    [13, LT, TT, 0],
    [13, LT, TT, 180],
    [10, TT, LT, 90],
    [10, TT, LT, 270],
  ] as const)
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + ((i + 0.5) * L) / n;
      const P = new Platz(b, T.pos, T.dreh + dr);
      P.nimm(
        quader((L / n) * 0.42, HT * 0.96, 0.3, 'y'),
        lehm[1]!,
        [x * (1 - schraeg / L), HT * 0.48, tief / 2 - schraeg / 2 + 0.06],
        [-Math.atan2(schraeg, HT) / GRAD, 0, 0],
      );
    }
  T.nimm(kasten(LT - 2 * schraeg + 0.5, 0.24, TT - 2 * schraeg + 0.5, 0.05), dach, [0, HT + 0.05, 0]);
  // Treppe an der Vorderseite
  for (let i = 0; i < 17; i++)
    T.nimm(quader(2.3, HT / 17, 0.5), lehm[2]!, [2.4, (HT * (i + 0.5)) / 17, TT / 2 + 3.4 - i * 0.27]);
  for (const s of [-1, 1])
    T.nimm(
      verbinde(
        Array.from({ length: 9 }, (_, i) =>
          lege(quader(0.36, (HT * (i + 1)) / 9 + 0.4, 0.56, 'y'), [
            0,
            (HT * (i + 1)) / 18 + 0.1,
            3.4 - i * 0.54,
          ]),
        ),
      ),
      lehm[0]!,
      [2.4 + s * 1.33, 0, TT / 2],
    );
  // Weißer Tempel: Risalite, Eckräume höher
  const W = new Platz(b, T.welt([-0.5, HT + 0.16, -0.2]), T.dreh);
  W.nimm(quader(6.2, 2.3, 4.6, 'y'), weiss, [0, 1.15, 0]);
  for (const [n, L, D, dr] of [
    [9, 6.2, 4.6, 0],
    [9, 6.2, 4.6, 180],
    [7, 4.6, 6.2, 90],
    [7, 4.6, 6.2, 270],
  ] as const) {
    const P = new Platz(b, W.pos, W.dreh + dr);
    for (let i = 0; i < n; i++)
      P.nimm(quader((L / n) * 0.55, 2.42, 0.22, 'y'), weiss, [
        -L / 2 + ((i + 0.5) * L) / n,
        1.21,
        D / 2 + 0.06,
      ]);
  }
  for (const [x, q] of [
    [-2.35, -1.6],
    [2.35, -1.6],
    [-2.35, 1.6],
    [2.35, 1.6],
  ] as const)
    W.nimm(quader(1.5, 3.0, 1.4, 'y'), weiss, [x, 1.5, q]);
  W.nimm(quader(0.9, 1.6, 0.2, 'y'), dunkel, [0.9, 0.8, 2.36]);
  figur(b, W.welt([1.6, 0, 3.1]), 24, {
    haltung: 'heben',
    gewand: 'lang',
    gewandfarbe: '#e0d6bf',
    farbe: '#8a6143',
  });

  /* Häuser an Gassen */
  const haeuser: [number, number, number, number, number, number][] = [
    [-1.8, -4.6, 4.4, 3.6, 2.9, 6],
    [-1.6, -9.0, 3.8, 3.4, 3.5, -4],
    [-6.6, -2.4, 4.2, 3.3, 2.7, 3],
    [-11.4, -2.6, 4.4, 3.6, 3.1, -5],
    [-15.6, -4.4, 3.4, 3.8, 2.6, 12],
    [-9.0, 1.6, 4.0, 3.2, 2.5, 4],
    [-13.8, 1.3, 4.0, 3.2, 2.9, -8],
    [2.3, -13.0, 3.8, 3.8, 2.8, 8],
    [-2.7, -14.4, 3.8, 3.6, 3.6, 3],
    [-17.4, -9.6, 3.0, 3.4, 2.8, 10],
    [-3.6, 0.9, 3.4, 3.0, 2.6, -3],
    [-3.8, -18.6, 4.4, 3.2, 2.9, 0],
    [2.6, -18.0, 3.6, 3.2, 2.5, -10],
    [-18.6, -0.6, 2.8, 3.0, 2.3, -6],
  ];
  haeuser.forEach(([x, q, w, t, hh, d], i) => {
    const P = new Platz(b, [x, y(x, q) - 0.15, q], d),
      m = lehm[i % 4]!;
    P.nimm(kasten(w, hh, t, 0.08, 'y'), m, [0, hh / 2, 0]);
    P.nimm(quader(w + 0.06, 0.26, t + 0.06, 'y'), dach, [0, hh + 0.02, 0]);
    P.nimm(
      quader(w - 0.36, 0.05, t - 0.36),
      stoff('lehm', { farbe: '#8f7350', farbe2: '#7c6243', skala: 0.4 }),
      [0, hh + 0.14, 0],
    );
    P.nimm(quader(0.85, 1.75, 0.08, 'y'), dunkel, [(i % 3) * 0.7 - 0.7, 0.98, t / 2 + 0.02]);
    if (i % 2) P.nimm(quader(0.42, 0.32, 0.08), dunkel, [w * 0.3, hh * 0.72, t / 2 + 0.02]);
    // Palmbalken ragen aus der Wand
    for (let k = 0; k < 5; k++)
      P.nimm(
        stab(
          [-w / 2 + 0.4 + (k * (w - 0.8)) / 4, hh - 0.3, t / 2 - 0.1],
          [-w / 2 + 0.4 + (k * (w - 0.8)) / 4, hh - 0.3, t / 2 + 0.24],
          0.055,
          6,
        ),
        'holzDunkel',
      );
    if (i % 4 === 1) leiter(b, P.welt([w / 2 + 0.7, 0, 0]), P.welt([w / 2 + 0.05, hh + 0.6, 0]));
    if (i % 3 === 0)
      for (let k = 0; k < 3; k++)
        P.nimm(krug(zwischen(z, 0.45, 0.7)), 'tonHell', [
          -w * 0.3 + k * 0.5,
          hh + 0.16,
          -t * 0.2 + (k % 2) * 0.4,
        ]);
  });
  figur(b, [-6.2, y(-6.6, -2.4) + 2.75, -2.4], 40, {
    haltung: 'knien',
    gewand: 'kurz',
    gewandfarbe: '#c9b48a',
    farbe: '#8a6143',
  });

  /* Schreiber unter dem Sonnensegel */
  const S = new Platz(b, [1.2, y(1.2, 2.6), 2.6], -14);
  for (const [x, q] of [
    [-1.7, -1.1],
    [1.7, -1.1],
    [-1.7, 1.2],
    [1.7, 1.2],
  ] as const)
    S.nimm(stab([x, -0.1, q], [x, q < 0 ? 2.5 : 2.2, q], 0.05), 'holz');
  S.nimm(
    tuch(3.8, 2.6, (a, c) => [
      -1.95 + a * 3.9,
      2.52 - 0.32 * c - 0.14 * Math.sin(a * Math.PI) - 0.1 * Math.sin(c * Math.PI),
      -1.3 + c * 2.7,
    ]),
    stoff('gewebe', { farbe: '#d9c394', farbe2: '#a4552f', doppelseitig: true, skala: 0.3 }),
  );
  S.nimm(
    tuch(2.8, 1.9, (a, c) => [-1.4 + a * 2.8, 0.02, 0.95 - c * 1.9]),
    stoff('stroh', { farbe: '#c7ab6c', doppelseitig: true, skala: 1.5 }),
  );
  const tafel = (p: V3, d: number, m = 1): void =>
    void S.nimm(
      kasten(0.2 * m, 0.045 * m, 0.15 * m, 0.02 * m),
      stoff('ton', { farbe: '#b08a5f', farbe2: '#957249', skala: 3 }),
      p,
      [0, d, 0],
    );
  const [sh] = figur(b, S.welt([-0.55, 0.03, -0.2]), S.dreh + 8, {
    haltung: 'schneidersitz',
    gewand: 'schurz',
    gewandfarbe: '#e2d7bd',
    farbe: '#85593c',
  });
  figur(b, S.welt([0.75, 0.03, -0.35]), S.dreh - 12, {
    haltung: 'schneidersitz',
    gewand: 'schurz',
    gewandfarbe: '#d9cba8',
    farbe: '#7d5439',
  });
  S.nimm(
    kasten(0.24, 0.05, 0.18, 0.024),
    stoff('ton', { farbe: '#a47e55', farbe2: '#8b6942', skala: 3 }),
    [-0.6, 0.37, 0.12],
    [22, 8, 0],
  );
  b.nimm(stab(sh, [sh[0] - 0.05, sh[1] + 0.16, sh[2] - 0.05], 0.008, 5), 'bambus');
  S.nimm(kasten(1.6, 0.08, 0.4, 0.01), 'holz', [0.1, 0.24, 0.62]);
  for (const x of [-0.6, 0.8]) S.nimm(quader(0.08, 0.2, 0.34), 'holz', [x, 0.1, 0.62]);
  for (let i = 0; i < 9; i++)
    tafel(
      [-0.58 + (i % 5) * 0.33, 0.3 + (i > 4 ? 0.05 : 0), 0.62 + (i > 4 ? 0.02 : 0)],
      i * 17 - 30,
      zwischen(z, 0.75, 1.05),
    );
  figur(b, S.welt([-1.0, 0, 1.75]), S.dreh + 170, {
    haltung: 'zeigen',
    gewand: 'lang',
    gewandfarbe: '#bfa272',
    farbe: '#8a6143',
  });
  // Was gezählt wird: Gerste in Körben, Schafe
  for (const [x, q, k] of [
    [2.6, 1.6, 1],
    [3.1, 1.0, 0.8],
    [2.5, 0.6, 0.9],
  ] as const) {
    S.nimm(
      dreh(
        [
          [0, 0],
          [0.26 * k, 0],
          [0.38 * k, 0.4 * k],
          [0.36 * k, 0.42 * k],
          [0.34 * k, 0.36 * k],
        ],
        20,
      ),
      'stroh',
      [x, 0, q],
    );
    S.nimm(kugel(0.34 * k, [1, 0.42, 1], 14), stoff('sand', { farbe: '#d9b768', farbe2: '#c19c4b' }), [
      x,
      0.36 * k,
      q,
    ]);
  }
  for (const [x, q, d] of [
    [-3.0, 2.7, 200],
    [-3.7, 3.6, 120],
    [-2.5, 4.3, 30],
  ] as const)
    tier(b, 'schaf', [x + 1.2, y(x + 1.2, q + 2.6), q + 2.6], d, { frisst: d === 120 });

  /* Schmelzer: Grubenofen mit Tiegel, Gussformen, Barren */
  const M = new Platz(b, [-6.4, y(-6.4, 6.2), 6.2], 10);
  for (const [x, q] of [
    [-2.1, -1.3],
    [2.1, -1.3],
    [-2.1, 1.0],
    [2.1, 1.0],
  ] as const)
    M.nimm(stab([x, -0.1, q], [x, 2.35, q], 0.07), 'holzDunkel');
  M.nimm(
    tuch(4.8, 2.9, (a, c) => [-2.4 + a * 4.8, 2.4 + 0.1 * Math.sin(c * 3.1), -1.6 + c * 2.9]),
    stoff('stroh', { farbe: '#b89a5f', doppelseitig: true, skala: 0.8 }),
  );
  M.nimm(quader(4.4, 1.5, 0.22, 'y'), lehm[1]!, [0, 0.75, -1.4]);
  M.nimm(
    dreh(
      [
        [0.55, -0.05],
        [0.62, 0.3],
        [0.5, 0.36],
        [0.42, 0.2],
        [0.3, 0.1],
      ],
      26,
    ),
    lehm[3]!,
    [0.35, 0, -0.35],
  );
  M.nimm(
    kugel(0.42, [1, 0.35, 1], 20),
    stoff('glut', { p: [1.1, 3, 0, 0], skala: 1.6 }),
    [0.35, 0.18, -0.35],
  );
  M.nimm(
    dreh(
      [
        [0, 0],
        [0.1, 0],
        [0.17, 0.12],
        [0.15, 0.13],
        [0.09, 0.05],
        [0, 0.05],
      ],
      18,
    ),
    'tonDunkel',
    [0.35, 0.28, -0.35],
  );
  M.nimm(
    kugel(0.13, [1, 0.12, 1], 14),
    stoff('glatt', { farbe: '#e8a04a', glut: '#ff9a2a', glutstaerke: 2.4 }),
    [0.35, 0.4, -0.35],
  );
  figur(b, M.welt([-0.55, 0, -0.35]), M.dreh + 90, {
    haltung: 'hocken',
    gewand: 'schurz',
    gewandfarbe: '#8d6a45',
    farbe: '#7a5036',
  });
  M.nimm(
    rohr(
      [
        [-0.18, 0.52, -0.32],
        [0.05, 0.32, -0.34],
        [0.2, 0.22, -0.35],
      ],
      0.018,
      { seg: 6 },
    ),
    'bambus',
  );
  figur(b, M.welt([1.25, 0, 0.1]), M.dreh - 118, {
    haltung: 'buecken',
    gewand: 'schurz',
    gewandfarbe: '#a5814f',
    farbe: '#85593c',
  });
  for (let i = 0; i < 3; i++) {
    M.nimm(kasten(0.5, 0.12, 0.24, 0.02), 'kalkstein', [-1.4 + i * 0.62, 0.06, 0.85]);
    M.nimm(
      quader(0.34, 0.02, 0.07),
      i === 1 ? stoff('glatt', { farbe: '#d9903f', glut: '#ff7a1a', glutstaerke: 1.6 }) : 'bronzeNeu',
      [-1.4 + i * 0.62, 0.125, 0.85],
    );
  }
  for (let i = 0; i < 6; i++)
    M.nimm(
      dreh(
        [
          [0, 0],
          [0.18, 0],
          [0.13, 0.07],
          [0, 0.09],
        ],
        14,
      ),
      'kupfer',
      [1.45 + (i % 3) * 0.3, 0.02 + (i > 2 ? 0.08 : 0), 0.75 + (i > 2 ? 0.1 : 0)],
    );

  /* Vierrädriger Wagen mit Ochsen auf dem Weg zum Kai */
  const R = new Platz(b, [3.4, y(3.4, -4.2), -4.2], -62);
  R.nimm(kasten(2.3, 0.1, 1.15, 0.02), 'holz', [0, 0.78, 0]);
  for (const s of [-1, 1]) {
    R.nimm(kasten(2.3, 0.42, 0.06, 0.01), 'holzHell', [0, 1.02, s * 0.55]);
    for (const x of [-0.75, 0.75]) R.nimm(scheibenrad(0.46), 'holz', [x, 0.46, s * 0.74]);
  }
  for (const x of [-0.75, 0.75]) R.nimm(stab([x, 0.46, -0.9], [x, 0.46, 0.9], 0.05), 'holzDunkel');
  R.nimm(stab([1.1, 0.7, 0], [3.6, 0.98, 0], 0.05), 'holzDunkel').nimm(
    stab([3.3, 1.12, -0.75], [3.3, 1.12, 0.75], 0.055),
    'holzDunkel',
  );
  for (let i = 0; i < 5; i++)
    R.nimm(krug(0.62), i % 2 ? 'ton' : 'tonHell', [-0.75 + i * 0.4, 0.83, (i % 2) * 0.36 - 0.18]);
  for (const s of [-1, 1])
    tier(b, 'rind', R.welt([3.2, 0, s * 0.52]), R.dreh, {
      mass: 0.92,
      farbe: s > 0 ? '#8a6242' : '#a07b56',
      schritt: 0.5,
    });
  figur(b, R.welt([4.9, 0, 0.9]), R.dreh + 90, {
    haltung: 'gehen',
    gewand: 'schurz',
    gewandfarbe: '#d8c9a4',
    farbe: '#7d5439',
  });

  /* Boote: Schilfboot mit Segel, daneben ein geteertes Boot, das entladen wird */
  const wy = -0.75;
  const boot = (p: V3, d: number, geteert: boolean): Platz => {
    const B = new Platz(b, [p[0], wy - 0.34, p[2]], d),
      m = { lang: 8.2, breit: 2.1, hoch: 0.95, bug: 1.5, heck: 1.3, spiegel: 0.12, flach: 0.35 };
    const st = geteert
      ? stoff('stroh', { farbe: '#4a3c2f', farbe2: '#1e1914', doppelseitig: true, skala: 0.9 })
      : stoff('stroh', { farbe: '#c9ab66', farbe2: '#7f6433', doppelseitig: true, skala: 0.9 });
    const { schale } = rumpf(m);
    B.nimm(schale, st);
    for (let i = 0; i < 9; i++) {
      const x = -3.2 + i * 0.8;
      B.nimm(
        tuch(
          1,
          1,
          (a, c) => [
            x + (a - 0.5) * 0.09,
            0.62 + (c - 0.5) * 0.02,
            (c - 0.5) * 1.72 * (1 - Math.abs(i - 4) * 0.045),
          ],
          2,
          8,
        ),
        'holzDunkel',
      );
    }
    return B;
  };
  const b1 = boot([mitte(5.4) + 0.5, 0, 5.4], -98, false);
  b1.nimm(stab([0.4, 0.4, 0], [0.4, 6.4, 0], 0.07), 'holz')
    .nimm(stab([0.42, 5.9, -2.2], [0.42, 5.9, 2.2], 0.05), 'holz')
    .nimm(stab([0.42, 1.9, -2.1], [0.42, 1.9, 2.1], 0.045), 'holz');
  b1.nimm(
    segel(
      [
        [0.5, 1.95, 2.1],
        [0.5, 1.95, -2.1],
        [0.5, 5.85, -2.15],
        [0.5, 5.85, 2.15],
      ],
      [0.75, 0, 0],
    ),
    stoff('gewebe', { farbe: '#e4d7b4', farbe2: '#d3c194', doppelseitig: true, skala: 3.5, relief: 0.3 }),
  );
  for (const s of [-1, 1]) b1.nimm(stab([0.4, 6.3, 0], [-3.5, 1.2, s * 0.5], 0.014, 5), 'seil');
  b1.nimm(stab([0.4, 6.3, 0], [3.9, 2.1, 0], 0.014, 5), 'seil');
  figur(b, b1.welt([-3.1, 0.75, 0]), b1.dreh + 90, {
    haltung: 'arbeiten',
    gewand: 'schurz',
    gewandfarbe: '#cbb88e',
    farbe: '#7d5439',
  });
  b1.nimm(stab([-2.9, 1.7, 0.15], [-4.6, -0.2, 0.7], 0.045), 'holzHell');
  for (let i = 0; i < 6; i++) b1.nimm(krug(0.6), 'ton', [1.2 + (i % 3) * 0.55, 0.62, i > 2 ? 0.35 : -0.35]);
  const b2 = boot([mitte(-4.6) - 1.5, 0, -4.6], -80, true);
  for (let i = 0; i < 7; i++)
    b2.nimm(
      stab(
        [-2.4, 0.78 + (i > 3 ? 0.22 : 0), -0.5 + (i % 4) * 0.3],
        [1.9, 0.8 + (i > 3 ? 0.22 : 0), -0.52 + (i % 4) * 0.3],
        0.12,
        9,
      ),
      stoff('rinde', { farbe: '#8d6a4a' }),
    );
  const steg = (q: number, l = 3.4): void => {
    const x0 = mitte(q) - 6.2,
      yy = 0.18;
    b.nimm(kasten(l, 0.09, 1.1, 0.01), 'holz', [x0 + l / 2, yy, q]);
    for (const dx of [0.5, l - 0.25])
      for (const s of [-0.45, 0.45])
        b.nimm(stab([x0 + dx, -1.9, q + s], [x0 + dx, yy, q + s], 0.06), 'holzDunkel');
  };
  steg(-3.6);
  steg(3.0, 3.8);
  figur(b, [mitte(-3.6) - 4.4, 0.23, -3.6], -95, {
    haltung: 'schulterlast',
    gewand: 'schurz',
    gewandfarbe: '#d9c9a0',
    farbe: '#7a5036',
  });
  b.nimm(krug(0.55), 'ton', [mitte(-3.6) - 4.5, 1.78, -3.85], [0, 0, 70]);
  figur(b, [mitte(3) - 4.0, 0.23, 3.1], -80, {
    haltung: 'tragen',
    gewand: 'schurz',
    gewandfarbe: '#c7b283',
    farbe: '#85593c',
  });
  figur(b, [mitte(-1.2) - 5.6, y(mitte(-1.2) - 5.6, -1.2), -1.2], -100, {
    haltung: 'schulterlast',
    gewand: 'schurz',
    gewandfarbe: '#d5c39a',
    farbe: '#7d5439',
  });

  /* Pflug auf dem Feld */
  const F = new Platz(b, [-8.4, y(-8.4, 13.4), 13.4], 172);
  for (const s of [-1, 1])
    tier(b, 'rind', F.welt([2.1, 0, s * 0.5]), F.dreh, {
      mass: 0.95,
      farbe: s > 0 ? '#6d4a30' : '#93704d',
      schritt: 0.6,
    });
  F.nimm(stab([2.3, 1.18, -0.75], [2.3, 1.18, 0.75], 0.055), 'holzDunkel').nimm(
    stab([2.3, 1.12, 0], [-0.5, 0.28, 0], 0.05),
    'holz',
  );
  F.nimm(
    rohr(
      [
        [-0.1, 0.38, 0],
        [-0.55, 0.05, 0],
        [-0.35, -0.1, 0],
      ],
      (t) => 0.07 - 0.03 * t,
      { seg: 7 },
    ),
    'holzDunkel',
  );
  F.nimm(stab([-0.45, 0.2, 0], [-1.0, 1.05, 0.16], 0.03), 'holz').nimm(
    stab([-0.45, 0.2, 0], [-1.0, 1.05, -0.16], 0.03),
    'holz',
  );
  figur(b, F.welt([-1.38, 0, 0]), F.dreh + 90, {
    haltung: 'arbeiten',
    gewand: 'schurz',
    gewandfarbe: '#d2bf94',
    farbe: '#7a5036',
  });
  const furche = stoff('erde', { farbe: '#6d5238', farbe2: '#8a6b49', skala: 0.8 });
  for (let i = 0; i < 12; i++) {
    const q = 9.7 + i * 0.62;
    if (i > 6) continue;
    const l: V3[] = [];
    for (let k = 0; k <= 12; k++) {
      const x = -16 + k * 1.15;
      if (Math.hypot(x, q) < r - 1.4) l.push([x, y(x, q) - 0.05, q + Math.sin(k * 0.6) * 0.04]);
    }
    if (l.length > 2) b.nimm(rohr(l, 0.15, { seg: 6, flach: 0.8 }), furche);
  }
  figur(b, [-13.6, y(-13.6, 15.6), 15.6], 60, {
    haltung: 'gehen',
    gewand: 'schurz',
    gewandfarbe: '#c9b586',
    farbe: '#85593c',
  });

  /* Schilfhaus am Ufer, wie es die Rollsiegel zeigen: gebundene Bögen, darüber Matten */
  const H = new Platz(b, [2.2, y(2.2, 14.6) - 0.05, 14.6], 62);
  const buendel = stoff('stroh', { farbe: '#bfa160', farbe2: '#7c6236', skala: 1.1 }),
    matte = stoff('stroh', { farbe: '#c9ae6d', farbe2: '#8d7341', doppelseitig: true, skala: 0.9 });
  const bogen = (a: number, w = 1.5, k = 2.35): V3 => [0, Math.sin(a) ** 0.72 * k, -Math.cos(a) * w];
  for (let i = 0; i < 7; i++) {
    const l: V3[] = [];
    for (let k = 0; k <= 12; k++) l.push(bogen((k / 12) * Math.PI));
    H.nimm(rohr(l, 0.13, { seg: 9, stuecke: 26 }), buendel, [-2.7 + i * 0.9, 0, 0]);
  }
  H.nimm(
    tuch(
      5.6,
      4.6,
      (a, c) => {
        const q = bogen(c * Math.PI, 1.44, 2.28);
        return [2.75 - a * 5.5, q[1], q[2]];
      },
      12,
      22,
    ),
    matte,
  );
  for (const s of [-1, 1])
    for (const q of [-0.52, 0.52])
      H.nimm(
        dreh(
          [
            [0.13, 0],
            [0.15, 0.5],
            [0.13, 2.1],
            [0.2, 2.75],
            [0.05, 2.85],
            [0, 2.85],
          ],
          12,
        ),
        buendel,
        [s * 2.82, 0, q],
      );
  figur(b, H.welt([3.7, 0, 0.6]), H.dreh + 70, {
    haltung: 'hocken',
    gewand: 'schurz',
    gewandfarbe: '#d2bf94',
    farbe: '#7a5036',
  });
  for (const [x, q, d] of [
    [4.4, -0.9, 40],
    [3.4, -1.7, 150],
  ] as const) {
    const o = H.welt([x, 0, q]);
    tier(b, 'schaf', [o[0], y(o[0], o[2]), o[2]], d, { frisst: d > 100 });
  }

  /* Palmen, Schilf, Steine */
  for (const [x, q, k] of [
    [16.4, -7.2, 6.4],
    [18.3, -4.4, 5.4],
    [17.2, 2.2, 6.2],
    [19.6, 5.0, 5.2],
    [18.9, 9.6, 6.0],
    [-19.9, 6.4, 5.8],
    [-18.4, 8.2, 5.0],
    [6.3, -20.4, 6.0],
    [-13.2, 5.6, 4.6],
  ] as const)
    if (Math.hypot(x, q) < r - 0.8) palme(b, [x, y(x, q), q], k, Math.round(x * 7 + q), LAUB.tropen);
  g.add(b.fertig());
  const n = u.stufe === 'niedrig' ? 700 : u.stufe === 'mittel' ? 1600 : 3000;
  g.add(
    gras(
      gel.streuung(
        n,
        5,
        (x, q, yy) =>
          wasser(x, q) > 0.05 &&
          wasser(x, q) < 0.62 &&
          yy < 0.1 &&
          !(Math.abs(q + 3.6) < 1.4 && x < mitte(q)) &&
          !(Math.abs(q - 3) < 1.4 && x < mitte(q)),
      ),
      1.5,
      '#5d7038',
      '#a9ad62',
      { wind: 0.12, halme: 8, neigung: 0.2, breite: 0.03 },
    ),
  );
  g.add(
    gras(
      gel.streuung(Math.round(n * 0.7), 8, (x, q) => gruen(x, q) > 0.45),
      0.42,
      '#68743a',
      '#b3ab60',
      { wind: 0.14 },
    ),
  );
  g.add(
    gras(
      gel.streuung(Math.round(n * 1.3), 12, (x, q) => acker(x, q) && q > 14.6),
      0.8,
      '#7d8a3f',
      '#c9bd62',
      { wind: 0.13, halme: 6, neigung: 0.16 },
    ),
  );
  g.add(
    streu(
      feldstein(0.14, 5),
      stoff('stein', { farbe: '#a78f6b', farbe2: '#8c7553' }),
      gel.streuung(60, 5, (x, q) => stadt(x, q) > 0.3),
      { mass: [0.4, 1.3] },
    ),
  );
  const q1 = rauch({ h: 5, r: 0.2, n: 30, farbe: '#bdb1a0', deck: 0.2, tempo: 0.08, wind: 0.6 });
  q1.position.set(...M.welt([0.35, 2.4, -0.35]));
  g.add(q1);

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#5f97c0',
      horizont: '#eddcb4',
      boden: '#b5a07c',
      sonne: '#ffe2a6',
      richtung: [0.7, 0.42, -0.3],
      staerke: 0.5,
    },
    sonne: { farbe: '#ffe9c4', staerke: 3.4, richtung: [0.62, 0.72, 0.42] },
    umgebung: 0.78,
    belichtung: 0.95,
    kamera: { azimut: 0.2, hoehe: 0.44, abstand: 24, ziel: [-0.6, 1.2, -0.6] },
    punkte: {
      keilschrift: S.welt([-0.55, 0.75, 0.2]),
      rad: R.welt([0.6, 1.1, 0.7]),
      segel: b1.welt([0.9, 4.2, 0]),
      bronze: M.welt([0.35, 0.75, -0.35]),
      pflug: F.welt([-0.4, 0.7, 0]),
    },
  };
};

/** Terrasse mit geböschten Seiten */
function prisma(L: number, T: number, H: number, s: number): Geo {
  const x = quader(L, H, T, 'y'),
    p = x.getAttribute('position');
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * (1 - (2 * s) / L), p.getY(i), p.getZ(i) * (1 - (2 * s) / T));
  x.computeVertexNormals();
  return lege(x, [0, H / 2, 0]);
}
export default bau;
