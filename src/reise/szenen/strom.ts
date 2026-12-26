import * as THREE from 'three';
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
  verbinde,
  zyl,
  type V3,
} from '../../three/kit.ts';
import { Gelaende, randStoff, rauch, stab, sterne, stufe } from '../../three/landschaft.ts';
import { neuerStoff, stoff } from '../../three/stoff.ts';
import { tier } from '../../three/tiere.ts';
import type { Szenenbau } from '../welt.ts';
import {
  Platz,
  Werk,
  fass,
  fenster,
  gelaender,
  karren,
  kiste,
  spanne,
  speichenrad,
  streifen,
  tisch,
} from './teile.ts';
import { roentgenhand } from '../../three/roentgenhand.ts';

/** Blaue Stunde in der Pearl Street: aufgeschnittenes Kraftwerk, Kupfer im Graben, Haus mit hellen Zimmern, Hochbahn. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 20;
  // Der Graben mit den Leitungen liegt in der Fahrbahn
  const GX0 = -9.4,
    GX1 = -1.6,
    GZ0 = 7.7,
    GZ1 = 9.9,
    T0 = -0.9;
  const gel = new Gelaende(r, () => T0);
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#6d5a47', farbe2: '#57483a', farbe3: '#7d6a53', skala: 0.9 }),
      () => 0,
      40,
    ),
  );
  g.add(gel.rand(randStoff('#6a5747', '#4a3f38', '#33424f'), 2.7));

  const b = new Bau(),
    W = new Platz(b, [0, 0, 0]);
  const pflaster = stoff('mauer', {
    farbe: '#6b6c70',
    farbe2: '#55565b',
    farbe3: '#7f8085',
    p: [0.34, 0.2, 0.025, 0],
  });
  const platte = stoff('mauer', {
    farbe: '#8c8984',
    farbe2: '#75726e',
    farbe3: '#9d9a94',
    p: [1.3, 1.1, 0.02, 0],
  });
  const back = stoff('mauer', {
    farbe: '#8d4a3b',
    farbe2: '#6d372d',
    farbe3: '#a89683',
    p: [0.44, 0.15, 0.02, 0],
  });
  const sand = stoff('stein', { farbe: '#a58f76', farbe2: '#8b765f' }),
    eisen = stoff('metall', { farbe: '#3a4340', farbe2: '#2c3432', rau: 0.6, metall: 0.4 });
  const planke = stoff('dielen', { farbe: '#8a6844', farbe2: '#6b4e31', p: [0.2, 0, 0.012, 0] }),
    putz = stoff('lehm', {
      farbe: '#c9b999',
      farbe2: '#b5a382',
      farbe3: '#d8cbb0',
      skala: 0.5,
      relief: 0.25,
    });
  const gruen = stoff('glatt', { farbe: '#2f4a42', rau: 0.45, metall: 0.25 }),
    kupfer = stoff('metall', { farbe: '#c9764a', farbe2: '#a85a34', rau: 0.42, metall: 0.55 });
  const HAUT = ['#d8ae8c', '#c99a76', '#e0bb9a', '#8a5a40', '#5d3f2e'],
    KLEID = ['#3b3f4c', '#4a4038', '#5b4a52', '#3d4a45', '#57504a'];
  let zahl = 0;
  const mensch = (p: V3, d: number, w: FigurWahl = {}, wohin: Bau = b): [V3, V3] => {
    zahl++;
    return figur(wohin, p, d, {
      farbe: HAUT[zahl % 5]!,
      gewand: 'hose',
      gewandfarbe: KLEID[zahl % 5]!,
      haltung: 'stehen',
      groesse: 1.62 + (zahl % 3) * 0.05,
      hut: zahl % 2 ? 'krempe' : null,
      hutfarbe: '#1d1b1d',
      ...w,
    });
  };

  /* ---------------------------------------------------------------- Straße, Gehweg, Graben */
  const lage = (von: number, bis: number, oben: number, st: THREE.Material, ende?: [number, number]): void =>
    void b.nimm(streifen(r, { winkel: 0, von, bis, unten: T0 - 0.4, oben, ende }), st);
  lage(4.4, 12.4, 0, pflaster, [-r, GX0]);
  lage(4.4, 12.4, 0, pflaster, [GX1, r]);
  lage(4.4, GZ0, 0, pflaster, [GX0, GX1]);
  lage(GZ1, 12.4, 0, pflaster, [GX0, GX1]);
  lage(12.4, r, 0.14, platte);
  lage(-r, 4.4, 0.14, platte);
  for (const q of [4.42, 12.38])
    lage(q - 0.12, q + 0.12, 0.17, stoff('stein', { farbe: '#a9a39a', farbe2: '#8f8a82' }));
  // Schalbretter, zwei Leitungen aus Eisenrohr mit Kupferstäben, Verteilerkasten
  const GM = (GX0 + GX1) / 2,
    GL = GX1 - GX0;
  for (const q of [GZ0 + 0.04, GZ1 - 0.04]) W.nimm(quader(GL, 0.95, 0.07, 'x'), planke, [GM, -0.44, q]);
  for (let x = GX0 + 0.6; x < GX1; x += 1.9)
    for (const q of [GZ0 + 0.12, GZ1 - 0.12]) W.nimm(quader(0.12, 1.1, 0.1, 'y'), 'holz', [x, -0.4, q]);
  for (const q of [8.1, 8.6]) {
    W.nimm(lege(huelse(0.115, 0.14, 4.1), [0, 0, 0], [0, 0, 90]), 'eisen', [GX0 + 2.0, -0.36, q]).nimm(
      lege(huelse(0.115, 0.14, 1.4), [0, 0, 0], [0, 0, 90]),
      'eisen',
      [GX1 - 0.6, -0.36, q],
    );
    for (const s of [-1, 1])
      W.nimm(
        stab([GX0 - 0.2, -0.36 + s * 0.045, q], [GX1 + 0.3, -0.36 + s * 0.045, q], 0.034, 10),
        'kupferNeu',
      );
    for (const x of [GX0 + 0.9, GX0 + 3.6, GX1 - 1.0])
      W.nimm(quader(0.16, 0.4, 0.4, 'y'), 'holz', [x, -0.7, q]);
    for (const x of [-5.1, -4.2, -3.3])
      W.nimm(lege(zyl(0.11, 0.11, 0.05, 16), [0, 0, 0], [0, 0, 90]), 'holzHell', [x, -0.36, q]);
  }
  W.nimm(
    dreh(
      [
        [0.42, 0],
        [0.42, 0.34],
        [0.36, 0.4],
        [0, 0.4],
      ],
      24,
    ),
    'guss',
    [-8.0, -0.72, 8.35],
  );
  // Dieselben Rohre, wo die Straße am Rand der Scheibe abgeschnitten ist
  for (const s of [-1, 1])
    for (const [q, y0, R, st] of [
      [8.15, -0.62, 0.15, 'eisen'],
      [8.62, -0.62, 0.15, 'eisen'],
      [10.4, -0.75, 0.26, 'ton'],
      [6.4, -0.6, 0.12, 'guss'],
    ] as const) {
      const x = s * Math.sqrt((r + 0.1) ** 2 - q * q);
      W.nimm(lege(huelse(R * 0.72, R, 0.7), [0, 0, 0], [0, 0, 90]), st, [x - s * 0.2, y0, q]);
      if (st === 'eisen')
        W.nimm(lege(zyl(R * 0.3, R * 0.3, 0.72, 12), [0, 0, 0], [0, 0, 90]), 'kupferNeu', [
          x - s * 0.18,
          y0 + 0.045,
          q,
        ]).nimm(lege(zyl(R * 0.3, R * 0.3, 0.72, 12), [0, 0, 0], [0, 0, 90]), 'kupferNeu', [
          x - s * 0.18,
          y0 - 0.045,
          q,
        ]);
    }
  // Arbeiter im Graben, Erdhaufen, Kabeltrommel, Laterne
  mensch([-6.5, -0.86, 9.3], 176, { haltung: 'buecken', gewandfarbe: '#5a6470', hut: null });
  mensch([-2.6, -0.86, 9.3], 200, { haltung: 'arbeiten', gewandfarbe: '#6a5a44' });
  mensch([-4.4, 0.0, 6.9], 10, { haltung: 'tragen', gewandfarbe: '#4a5058' });
  W.nimm(lege(huelse(0.115, 0.14, 2.6), [0, 0, 0], [0, 0, 90]), 'eisen', [-4.4, 0.98, 7.25]);
  for (let i = 0; i < 5; i++)
    W.nimm(lege(huelse(0.115, 0.14, 4.2), [0, 0, 0], [0, 0, 90]), 'eisen', [
      -7.0 + (i % 2) * 0.1,
      0.16 + Math.floor(i / 3) * 0.25,
      10.9 + (i % 3) * 0.3 + Math.floor(i / 3) * 0.14,
    ]);
  W.nimm(
    dreh(
      [
        [0, 0.6],
        [0.7, 0.42],
        [1.25, 0.16],
        [1.5, 0],
      ].reverse() as [number, number][],
      22,
    ),
    stoff('erde', { farbe: '#6d5a47', farbe2: '#57483a' }),
    [-11.2, 0, 8.7],
  );

  /* ---------------------------------------------------------------- Kraftwerk, vorn aufgeschnitten */
  const K = new Platz(b, [-9.4, 0.14, -2.4]),
    KB = 12.4,
    KT = 8.2,
    E1 = 3.3,
    E2 = 7.6,
    E3 = 10.7;
  K.nimm(quader(KB + 0.7, 0.2, KT + 0.6), sand, [0, 0.06, 0]).nimm(
    quader(KB + 0.7, E3 + 0.5, 0.4, 'y'),
    back,
    [0, E3 / 2 + 0.2, -KT / 2],
  );
  for (const s of [-1, 1])
    K.nimm(quader(0.4, E3 + 0.5, KT, 'y'), back, [s * (KB / 2 + 0.15), E3 / 2 + 0.2, 0]).nimm(
      quader(0.55, E3 + 0.5, 0.5, 'y'),
      sand,
      [s * (KB / 2 + 0.12), E3 / 2 + 0.2, KT / 2],
    );
  for (const [yy, st] of [
    [E1, eisen],
    [E2, planke],
    [E3 + 0.1, eisen],
  ] as const) {
    K.nimm(quader(KB + 0.1, 0.18, yy > E3 ? KT * 0.45 : KT, 'x'), st, [
      0,
      yy,
      yy > E3 ? -KT * 0.275 : 0,
    ]).nimm(kasten(KB + 0.6, 0.34, 0.3, 0.03), yy > E3 ? sand : eisen, [
      0,
      yy - 0.04,
      yy > E3 ? -KT * 0.05 : KT / 2 + 0.02,
    ]);
  }
  for (const x of [-2.1, 2.1])
    for (const [y0, y1] of [
      [0.1, E1],
      [E1, E2],
    ] as const)
      K.nimm(
        dreh(
          [
            [0.2, 0],
            [0.12, 0.2],
            [0.1, y1 - y0 - 0.3],
            [0.22, y1 - y0 - 0.06],
            [0.22, y1 - y0],
          ],
          16,
        ),
        eisen,
        [x, y0, KT / 2 - 0.5],
      );
  const hell: THREE.MeshStandardMaterial[] = [],
    birnen: THREE.MeshStandardMaterial[] = [];
  const licht = (farbe: string, k: number): THREE.MeshStandardMaterial => {
    const m = neuerStoff('glatt', { farbe: '#3a2f22', glut: farbe, glutstaerke: k, rau: 0.3 });
    m.userData.voll = k;
    return m;
  };
  const kohlen = stoff('stein', { farbe: '#26262a', farbe2: '#141418', farbe3: '#4c4c55', skala: 2.4 });
  const glut = stoff('glut', { p: [1.3, 3.4, 0, 0], skala: 2.2 });
  // Unten: vier Röhrenkessel im Mauerwerk, Heizer
  for (let i = 0; i < 4; i++) {
    const x = -4.5 + i * 3.0;
    K.nimm(quader(2.3, 1.7, 5.4, 'y'), back, [x, 0.95, -1.2]).nimm(
      lege(zyl(0.72, 0.72, 5.0, 26, 0.04), [0, 0, 0], [90, 0, 0]),
      stoff('metall', { farbe: '#4b4f52', farbe2: '#393d40', rau: 0.55, metall: 0.4 }),
      [x, 2.1, -1.1],
    );
    K.nimm(ring(0.72, 0.05, 30, 7), 'guss', [x, 2.1, 1.42])
      .nimm(kasten(0.9, 0.62, 0.1, 0.02), 'guss', [x, 0.95, 1.53])
      .nimm(quader(i % 2 ? 0.6 : 0.68, 0.4, 0.12, 'y'), i % 2 ? 'schmiedeeisen' : glut, [x, 0.96, 1.56]);
    K.nimm(
      rohr(
        [
          [x, 2.8, -1.6],
          [x, 3.05, -1.6],
          [x, 3.6, -2.9],
          [x, 4.6, -3.2],
        ],
        0.14,
        { seg: 12 },
      ),
      'kupfer',
    ).nimm(zyl(0.1, 0.1, 0.04, 18), 'messing', [x - 0.4, 2.55, 1.5], [90, 0, 0]);
    for (let k = 0; k < 9; k++)
      K.nimm(kugel(0.03, [1, 1, 1], 6), 'eisen', [
        x + 0.66 * Math.cos((k * 40 * Math.PI) / 180),
        2.1 + 0.66 * Math.sin((k * 40 * Math.PI) / 180),
        1.42,
      ]);
  }
  K.nimm(
    dreh(
      [
        [1.0, 0],
        [0.75, 0.3],
        [0.3, 0.62],
        [0, 0.7],
      ],
      18,
    ),
    kohlen,
    [0.1, 0.16, 3.0],
  ).nimm(
    dreh(
      [
        [0.8, 0],
        [0.55, 0.26],
        [0.2, 0.46],
        [0, 0.5],
      ],
      18,
    ),
    kohlen,
    [5.2, 0.16, 3.0],
  );
  const [s1] = mensch(K.welt([-1.7, 0.16, 2.9]), 176, {
    haltung: {
      huefte: [0, 0.8, -0.08],
      schulter: [0, 1.26, 0.14],
      haende: [
        [0.16, 0.86, 0.5],
        [-0.12, 1.02, 0.2],
      ],
      fuesse: [
        [0.16, 0, 0.2],
        [-0.16, 0, -0.3],
      ],
    },
    gewandfarbe: '#4a4038',
    hut: null,
  });
  b.nimm(stab([s1[0], s1[1], s1[2]], K.welt([-1.55, 0.7, 1.9]), 0.022, 6), 'holz').nimm(
    kasten(0.3, 0.06, 0.36, 0.01),
    'eisen',
    K.welt([-1.53, 0.66, 1.75]),
  );
  mensch(K.welt([3.4, 0.16, 2.9]), 150, { haltung: 'arbeiten', gewandfarbe: '#57504a', hut: null });
  // Mitte: drei „Jumbos“, jeder mit eigener Dampfmaschine auf gemeinsamer Grundplatte
  const KW = new Werk(K),
    laeufer: THREE.Group[] = [],
    koepfe: THREE.Group[] = [],
    pleuel: THREE.Group[] = [];
  const JX = [-4.1, 0, 4.1],
    MZ = 1.75,
    HUB = 0.24,
    PL = 0.95;
  for (const x of JX) {
    const y0 = E1 + 0.1,
      ay = y0 + 1.1;
    K.nimm(kasten(1.9, 0.3, 6.0, 0.04), 'guss', [x, y0 + 0.14, 0.2]);
    // Feldmagnete: liegende Säulen, oben und unten, mit Joch
    for (const [dx, dy] of [
      [-0.62, 1.55],
      [-0.2, 1.68],
      [0.2, 1.68],
      [0.62, 1.55],
      [-0.42, 0.62],
      [0, 0.55],
      [0.42, 0.62],
    ] as const)
      K.nimm(
        lege(zyl(0.165, 0.165, 2.4, 20), [0, 0, 0], [90, 0, 0]),
        stoff('gewebe', { farbe: '#a8623e', farbe2: '#7d4429', skala: 5, relief: 0.4 }),
        [x + dx, y0 + dy, -1.6],
      );
    K.nimm(kasten(1.75, 1.6, 0.34, 0.05), gruen, [x, y0 + 1.12, -2.9])
      .nimm(kasten(1.75, 0.62, 1.25, 0.08), gruen, [x, y0 + 1.72, 0.2])
      .nimm(kasten(1.75, 0.5, 1.25, 0.08), gruen, [x, y0 + 0.52, 0.2]);
    for (const s of [-1, 1]) K.nimm(kasten(0.2, 0.62, 1.25, 0.04), gruen, [x + s * 0.76, y0 + 1.1, 0.2]);
    for (const q of [-0.62, 1.12]) K.nimm(kasten(0.5, 0.8, 0.22, 0.04), 'guss', [x, y0 + 0.66, q]);
    laeufer.push(
      KW.teil(
        (o) => {
          o.nimm(lege(zyl(0.4, 0.4, 1.35, 30), [0, 0, 0], [90, 0, 0]), kupfer, [0, 0, 0.2]).nimm(
            lege(zyl(0.26, 0.26, 0.3, 24), [0, 0, 0], [90, 0, 0]),
            'messing',
            [0, 0, 1.0],
          );
          for (let i = 0; i < 18; i++)
            o.nimm(
              stab(
                [0.41 * Math.cos((i * Math.PI) / 9), 0.41 * Math.sin((i * Math.PI) / 9), -0.45],
                [0.41 * Math.cos((i * Math.PI) / 9), 0.41 * Math.sin((i * Math.PI) / 9), 0.85],
                0.02,
                4,
              ),
              'schwarz',
            );
          o.nimm(lege(zyl(0.07, 0.07, 2.9, 12), [0, 0, 0], [90, 0, 0]), 'stahl', [0, 0, 0.6]).nimm(
            ring(0.62, 0.075, 36, 8),
            'guss',
            [0, 0, MZ - 0.32],
          );
          rundum(
            5,
            (w) =>
              void o.nimm(
                stab(
                  [0, 0, MZ - 0.32],
                  [0.6 * Math.cos(w * GRAD), 0.6 * Math.sin(w * GRAD), MZ - 0.32],
                  0.035,
                  6,
                ),
                'guss',
              ),
          );
          o.nimm(kasten(0.12, HUB + 0.16, 0.08, 0.02), 'stahl', [0, HUB / 2, MZ]);
        },
        [x, ay, 0],
      ),
    );
    for (const s of [-1, 1]) K.nimm(kasten(0.1, 0.07, 0.26, 0.01), 'messing', [x + s * 0.32, ay, 1.0]);
    // Liegender Zylinder quer davor
    K.nimm(lege(zyl(0.24, 0.24, 0.62, 24, 0.02), [0, 0, 0], [0, 0, 90]), gruen, [x + 1.55, ay, MZ + 0.02])
      .nimm(kasten(0.7, 0.5, 0.4, 0.03), 'guss', [x + 1.5, ay - 0.5, MZ])
      .nimm(kasten(1.2, 0.14, 0.36, 0.02), 'guss', [x + 0.85, ay - 0.24, MZ]);
    koepfe.push(
      KW.teil(
        (o) =>
          void o
            .nimm(stab([0, 0, 0], [0.62, 0, 0], 0.03, 8), 'stahl')
            .nimm(kasten(0.14, 0.18, 0.2, 0.02), 'messing'),
        [x, ay, MZ + 0.03],
      ),
    );
    pleuel.push(
      KW.teil((o) => void o.nimm(stab([0, 0, 0], [0, PL, 0], 0.03, 8), 'stahl'), [x, ay, MZ + 0.08]),
    );
    // Sammelschienen zur Rückwand hinauf
    for (const s of [-1, 1])
      K.nimm(
        rohr(
          [
            [x + s * 0.3, ay, 1.05],
            [x + s * 0.95, ay + 0.6, 0.6],
            [x + s * 0.95, E2 - 0.4, -1.8],
            [x + s * 0.95, E2 - 0.4, -3.6],
          ],
          0.035,
          { seg: 7 },
        ),
        'kupferNeu',
      );
  }
  mensch(K.welt([-2.0, E1 + 0.1, 2.6]), 60, {
    haltung: 'zeigen',
    gewand: 'lang',
    gewandfarbe: '#23262e',
    hut: 'krempe',
  });
  mensch(K.welt([1.95, E1 + 0.1, 2.9]), -60, { haltung: 'arbeiten', gewandfarbe: '#57504a' });
  gelaender(
    b,
    [K.welt([-KB / 2, E1 + 0.1, KT / 2 - 0.05]), K.welt([KB / 2, E1 + 0.1, KT / 2 - 0.05])],
    0.85,
    'messing',
    { r: 0.025, abstand: 1.5, stangen: [0.98, 0.5] },
  );
  // Oben: Schalttafel und Prüfbank aus Glühlampen, mit der die Last eingestellt wird
  K.nimm(kasten(5.6, 1.9, 0.12, 0.02), 'holzDunkel', [-2.6, E2 + 1.35, -1.0]);
  for (let i = 0; i < 6; i++)
    K.nimm(lege(zyl(0.2, 0.2, 0.06, 24), [0, 0, 0], [90, 0, 0]), 'messing', [
      -4.8 + i * 0.86,
      E2 + 1.75,
      -0.9,
    ])
      .nimm(lege(zyl(0.165, 0.165, 0.065, 24), [0, 0, 0], [90, 0, 0]), 'elfenbein', [
        -4.8 + i * 0.86,
        E2 + 1.75,
        -0.895,
      ])
      .nimm(
        stab([-4.8 + i * 0.86, E2 + 1.05, -0.92], [-4.72 + i * 0.86, E2 + 1.3, -0.72], 0.022, 6),
        'kupferNeu',
      );
  K.nimm(kasten(4.6, 0.08, 1.0, 0.02), 'holz', [3.1, E2 + 0.95, -0.6]).nimm(
    kasten(4.6, 0.08, 1.0, 0.02),
    'holz',
    [3.1, E2 + 1.75, -1.0],
  );
  for (const x of [0.9, 5.3]) K.nimm(quader(0.09, 1.8, 0.9, 'y'), 'holz', [x, E2 + 0.95, -0.8]);
  const lampe = (P: Platz, p: V3, m: THREE.Material, k = 1): void => {
    P.nimm(
      dreh(
        [
          [0.012, 0],
          [0.02, 0.02],
          [0.046, 0.075],
          [0.05, 0.11],
          [0.03, 0.15],
          [0, 0.158],
        ],
        14,
      ),
      m,
      p,
      [0, 0, 0],
      k,
    ).nimm(zyl(0.021, 0.021, 0.05, 10), 'messing', [p[0], p[1] - 0.02 * k, p[2]], [0, 0, 0], k);
  };
  const bank = licht('#ffc877', 5);
  birnen.push(bank);
  for (let i = 0; i < 13; i++)
    for (let k = 0; k < 2; k++)
      for (const [dy, dz] of [
        [1.02, -0.6],
        [1.82, -1.0],
      ] as const)
        lampe(K, [1.05 + i * 0.34, E2 + dy, dz - 0.25 + k * 0.45], bank, 1.5);
  mensch(K.welt([-2.4, E2 + 0.1, 0.1]), 180, {
    haltung: 'zeigen',
    gewand: 'lang',
    gewandfarbe: '#2c3440',
    hut: null,
  });
  // Schornsteine
  for (const x of [-4.4, 4.4]) {
    K.nimm(
      dreh(
        [
          [0.62, 0],
          [0.57, 4.7],
          [0.69, 4.75],
          [0.69, 5.1],
          [0.46, 5.1],
          [0.46, 4.5],
        ],
        22,
      ),
      'guss',
      [x, E3, -2.9],
    );
    const q = rauch({
      h: 7,
      r: 0.7,
      n: u.stufe === 'niedrig' ? 20 : 44,
      farbe: '#5f6675',
      deck: 0.24,
      tempo: 0.06,
      wind: 1.7,
      seed: 8 + x,
    });
    q.position.set(...K.welt([x, E3 + 5.1, -2.9]));
    g.add(q);
  }

  /* ---------------------------------------------------------------- Haus mit hellen Zimmern */
  const H = new Platz(b, [11.0, 0.14, -2.6]),
    HB = 11,
    HT = 7,
    ST = 3.35,
    HH = ST * 3 + 0.4;
  H.nimm(quader(HB + 0.6, 0.2, HT + 0.5), sand, [0, 0.06, 0]).nimm(quader(HB + 0.4, HH, 0.36, 'y'), back, [
    0,
    HH / 2,
    -HT / 2,
  ]);
  for (const s of [-1, 1]) H.nimm(quader(0.36, HH, HT, 'y'), back, [s * (HB / 2), HH / 2, 0]);
  // Rechte Hälfte: geschlossene Fassade; links stehen die Zimmer offen
  const TX = 0.95,
    FB = HB / 2 - TX;
  H.nimm(quader(FB + 0.1, HH, 0.36, 'y'), back, [TX + FB / 2, HH / 2, HT / 2]).nimm(
    quader(0.24, HH, HT, 'y'),
    putz,
    [TX, HH / 2, 0],
  );
  const glasA = licht('#ffc070', 1.6),
    glasB = licht('#ffc070', 1.6);
  hell.push(glasA, glasB);
  const dunkel = stoff('glatt', { farbe: '#1b2430', rau: 0.15, metall: 0.4 });
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 3; i++)
      if (k || i !== 1)
        fenster(H, [TX + 0.85 + i * 1.42, 0.2 + k * ST + 1.75, HT / 2 + 0.2], 0.86, 1.8, {
          glas: k === 0 ? glasA : (i * 2 + k) % 3 === 0 ? dunkel : (i + k) % 2 ? glasA : glasB,
          sprossen: [1, 2],
          sims: sand,
          bogen: k === 1,
        });
  H.nimm(quader(1.0, 2.3, 0.1, 'y'), 'holzDunkel', [TX + 0.85 + 1.42, 1.25, HT / 2 + 0.2]).nimm(
    kasten(1.7, 0.14, 0.5, 0.02),
    sand,
    [TX + 2.27, 2.55, HT / 2 + 0.34],
  );
  for (let k = 1; k < 4; k++)
    H.nimm(quader(HB / 2 + TX, 0.16, HT - 0.1, 'x'), planke, [(-HB / 2 + TX) / 2, k * ST + 0.1, 0]).nimm(
      kasten(HB + 0.5, 0.24, 0.26, 0.03),
      sand,
      [0, k * ST + 0.06, HT / 2 + 0.1],
    );
  H.nimm(kasten(HB + 1.0, 0.36, HT + 0.9, 0.08), sand, [0, HH + 0.16, 0]).nimm(
    quader(HB + 0.4, 0.7, 0.24, 'y'),
    back,
    [0, HH + 0.65, HT / 2 + 0.05],
  );
  H.nimm(quader(HB / 2 + TX, HH, 0.05, 'y'), putz, [(-HB / 2 + TX) / 2, HH / 2, -HT / 2 + 0.22]).nimm(
    quader(0.05, HH, HT - 0.4, 'y'),
    putz,
    [-HB / 2 + 0.22, HH / 2, 0],
  );
  // Wasserturm auf dem Dach
  const TW: V3 = [2.8, HH + 0.3, -1.2];
  for (const [x, q] of [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
  ] as const)
    H.nimm(stab([TW[0] + x, TW[1], TW[2] + q], [TW[0] + x * 0.9, TW[1] + 1.7, TW[2] + q * 0.9], 0.07), eisen);
  H.nimm(zyl(1.1, 1.05, 2.0, 28), planke, [TW[0], TW[1] + 2.7, TW[2]]).nimm(
    dreh(
      [
        [1.25, 0],
        [0, 0.95],
      ],
      24,
    ),
    stoff('schindel', { farbe: '#565b62', farbe2: '#444950', farbe3: '#666c74', p: [0.3, 0.3, 0, 0] }),
    [TW[0], TW[1] + 3.7, TW[2]],
  );
  for (const yy of [2.0, 2.7, 3.4])
    H.nimm(lege(ring(1.1, 0.03, 34, 6), [0, 0, 0], [90, 0, 0]), 'eisen', [TW[0], TW[1] + yy, TW[2]]);
  const RX = (-HB / 2 + TX) / 2,
    haenge = (x: number, stock: number, q: number, m: THREE.Material): void => {
      const y1 = (stock + 1) * ST,
        y0 = y1 - 0.75;
      H.nimm(stab([x, y1, q], [x, y0 + 0.28, q], 0.01, 5), 'schwarz').nimm(
        dreh(
          [
            [0.3, 0],
            [0.24, 0.1],
            [0.06, 0.17],
            [0.03, 0.24],
            [0, 0.24],
          ],
          20,
        ),
        stoff('glatt', { farbe: '#33564a', rau: 0.3, doppelseitig: true }),
        [x, y0, q],
      );
      H.nimm(
        lege(
          dreh(
            [
              [0.012, 0],
              [0.02, 0.02],
              [0.046, 0.075],
              [0.05, 0.11],
              [0.03, 0.15],
              [0, 0.158],
            ],
            14,
          ),
          [0, 0, 0],
          [180, 0, 0],
          1.5,
        ),
        m,
        [x, y0 + 0.1, q],
      );
    };
  // Erdgeschoss: Vermittlung. Jede Verbindung ist eine Schnur
  const y1 = 0.2,
    amt = licht('#ffd08a', 6);
  birnen.push(amt);
  H.nimm(kasten(4.9, 1.9, 0.5, 0.03), 'holzDunkel', [RX - 0.2, y1 + 1.25, -2.2]).nimm(
    kasten(4.9, 0.08, 0.7, 0.02),
    'holz',
    [RX - 0.2, y1 + 0.86, -1.75],
  );
  const klinken = blatt(4.6, 1.0, 768, (c, w, hh) => {
    c.fillStyle = '#2a1d15';
    c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 46; i++)
      for (let k = 0; k < 9; k++) {
        c.fillStyle = '#c79a4c';
        c.beginPath();
        c.arc(((i + 0.5) / 46) * w, ((k + 0.5) / 9) * hh, 4.6, 0, 7);
        c.fill();
        c.fillStyle = '#120c08';
        c.beginPath();
        c.arc(((i + 0.5) / 46) * w, ((k + 0.5) / 9) * hh, 2.2, 0, 7);
        c.fill();
      }
  });
  b.dazu(klinken, H.welt([RX - 0.2, y1 + 1.65, -1.94]), [0, 0, 0]);
  for (let i = 0; i < 9; i++)
    H.nimm(
      rohr(
        [
          [RX - 2.2 + i * 0.5, y1 + 0.92, -1.6],
          [RX - 2.0 + i * 0.5, y1 + 1.05 + (i % 3) * 0.05, -1.5],
          [RX - 2.4 + ((i * 3) % 8) * 0.55, y1 + 1.45 + ((i * 5) % 4) * 0.16, -1.92],
        ],
        0.012,
        { seg: 5 },
      ),
      stoff('gewebe', { farbe: i % 2 ? '#a2372c' : '#3f5f56', farbe2: '#33251c', skala: 5 }),
    );
  for (let i = 0; i < 3; i++) {
    const x = RX - 1.75 + i * 1.5;
    mensch(H.welt([x, y1, -1.1]), 180, {
      haltung: {
        huefte: [0, 0.56, 0],
        schulter: [0, 1.06, 0.03],
        haende: [
          [0.2, 1.12 + (i % 2) * 0.24, 0.52],
          [-0.18, 1.0, 0.44],
        ],
        fuesse: [
          [0.12, 0, 0.4],
          [-0.12, 0, 0.4],
        ],
        knie: 1,
      },
      gewand: 'lang',
      gewandfarbe: ['#6b3a4a', '#37506a', '#5a5a3e'][i]!,
      hut: null,
    });
    H.nimm(zyl(0.19, 0.19, 0.05, 18), 'holz', [x, y1 + 0.5, -1.1]).nimm(
      stab([x, y1, -1.1], [x, y1 + 0.5, -1.1], 0.035),
      'eisen',
    );
  }
  haenge(RX - 1.3, 0, -0.6, amt);
  haenge(RX + 1.0, 0, -0.6, amt);
  // Erster Stock: Kontor mit Wandtelefon, Schreibtisch, Glühlampen
  const y2 = ST + 0.18;
  tisch(H, [RX - 1.1, y2, -0.4], 1.7, 0.95, 0.78, 'holzDunkel');
  H.nimm(kasten(0.5, 0.02, 0.36, 0.004), 'papier', [RX - 1.3, y2 + 0.79, -0.4]).nimm(
    kasten(0.3, 0.16, 0.22, 0.01),
    'leder',
    [RX - 0.6, y2 + 0.86, -0.5],
    [0, 14, 0],
  );
  mensch(H.welt([RX - 1.1, y2, -1.15]), 0, {
    haltung: {
      huefte: [0, 0.5, 0],
      schulter: [0, 1.0, 0.06],
      haende: [
        [0.2, 0.84, 0.44],
        [-0.2, 0.84, 0.46],
      ],
      fuesse: [
        [0.12, 0, 0.36],
        [-0.12, 0, 0.36],
      ],
      knie: 1,
    },
    gewandfarbe: '#2f3742',
    hut: null,
  });
  const TE: V3 = [RX + 1.35, y2 + 1.5, -HT / 2 + 0.32];
  H.nimm(kasten(0.34, 0.95, 0.06, 0.02), 'holz', TE)
    .nimm(kasten(0.3, 0.3, 0.2, 0.02), 'holzDunkel', [TE[0], TE[1] + 0.26, TE[2] + 0.1])
    .nimm(kasten(0.3, 0.26, 0.2, 0.02), 'holzDunkel', [TE[0], TE[1] - 0.3, TE[2] + 0.1]);
  H.nimm(
    lege(
      dreh(
        [
          [0.03, 0],
          [0.035, 0.08],
          [0.075, 0.13],
          [0.06, 0.13],
          [0, 0.07],
        ],
        16,
      ),
      [0, 0, 0],
      [90, 0, 0],
    ),
    'schwarz',
    [TE[0], TE[1] - 0.02, TE[2] + 0.1],
  );
  for (const s of [-1, 1])
    H.nimm(kugel(0.055, [1, 1, 0.6], 14), 'messing', [TE[0] + s * 0.075, TE[1] + 0.52, TE[2] + 0.12]);
  const [ohr] = mensch(H.welt([TE[0], y2, TE[2] + 0.72]), 180, {
    haltung: {
      huefte: [0, 0.88, 0],
      schulter: [0, 1.38, 0.02],
      haende: [
        [0.17, 1.56, 0.02],
        [-0.2, 0.95, 0.12],
      ],
      fuesse: [
        [0.1, 0, 0],
        [-0.1, 0, 0.05],
      ],
    },
    gewand: 'lang',
    gewandfarbe: '#3b3f4c',
    hut: null,
  });
  b.nimm(
    lege(
      dreh(
        [
          [0.028, 0],
          [0.024, 0.1],
          [0.045, 0.14],
          [0, 0.14],
        ],
        14,
      ),
      [0, 0, 0],
      [0, 0, 90],
    ),
    'schwarz',
    ohr,
  ).nimm(
    rohr(
      [ohr, [ohr[0], ohr[1] - 0.4, ohr[2] - 0.15], H.welt([TE[0] - 0.14, TE[1] - 0.1, TE[2] + 0.1])],
      0.01,
      { seg: 5 },
    ),
    'schwarz',
  );
  const kontor = licht('#ffc877', 7);
  birnen.push(kontor);
  for (const x of [RX - 1.7, RX - 0.5]) haenge(x, 1, -0.4, kontor);
  // Zweiter Stock: Röntgens Versuch mit Funkeninduktor, Röhre, Leuchtschirm
  const y3 = ST * 2 + 0.18,
    RT = RX - 0.4;
  tisch(H, [RT, y3, -0.8], 2.6, 0.9, 0.82, 'holz');
  H.nimm(lege(zyl(0.13, 0.13, 0.62, 22), [0, 0, 0], [0, 0, 90]), 'schwarz', [RT - 0.8, y3 + 1.02, -0.8]).nimm(
    kasten(0.8, 0.12, 0.34, 0.02),
    'holzDunkel',
    [RT - 0.8, y3 + 0.87, -0.8],
  );
  for (const s of [-1, 1])
    H.nimm(lege(zyl(0.17, 0.17, 0.03, 22), [0, 0, 0], [0, 0, 90]), 'holzDunkel', [
      RT - 0.8 + s * 0.32,
      y3 + 1.02,
      -0.8,
    ])
      .nimm(
        stab([RT - 0.8 + s * 0.24, y3 + 1.12, -0.8], [RT - 0.8 + s * 0.24, y3 + 1.36, -0.8], 0.012),
        'messing',
      )
      .nimm(kugel(0.03, [1, 1, 1], 12), 'messing', [RT - 0.8 + s * 0.24, y3 + 1.38, -0.8]);
  const strahl = licht('#7dffb0', 3.4),
    schirm = licht('#8effc0', 1.4);
  H.nimm(
    lege(
      dreh(
        [
          [0, 0],
          [0.05, 0.01],
          [0.075, 0.14],
          [0.13, 0.36],
          [0.12, 0.46],
          [0, 0.5],
        ],
        22,
      ),
      [0, 0, 0],
      [0, 0, -90],
    ),
    strahl,
    [RT + 0.05, y3 + 1.28, -0.8],
  )
    .nimm(stab([RT + 0.3, y3 + 0.82, -0.8], [RT + 0.3, y3 + 1.16, -0.8], 0.018), 'messing')
    .nimm(kasten(0.26, 0.03, 0.2, 0.01), 'holzDunkel', [RT + 0.3, y3 + 0.84, -0.8]);
  for (const s of [-1, 1])
    H.nimm(
      rohr(
        [
          [RT - 0.8 + s * 0.24, y3 + 1.38, -0.8],
          [RT - 0.3, y3 + 1.62 + s * 0.06, -0.7],
          [RT + (s < 0 ? 0.06 : 0.34), y3 + 1.3, -0.78],
        ],
        0.008,
        { seg: 5 },
      ),
      'kupferNeu',
    );
  H.nimm(quader(0.05, 0.6, 0.5, 'y'), schirm, [RT + 0.98, y3 + 1.24, -0.8]).nimm(
    quader(0.05, 0.5, 0.05, 'y'),
    'holzDunkel',
    [RT + 0.98, y3 + 0.95, -0.8],
  );
  mensch(H.welt([RT + 0.35, y3, -1.6]), 20, {
    haltung: {
      huefte: [0, 0.86, 0],
      schulter: [0, 1.34, 0.08],
      haende: [
        [0.42, 1.26, 0.6],
        [-0.2, 0.9, 0.2],
      ],
      fuesse: [
        [0.12, 0, 0],
        [-0.12, 0, 0.05],
      ],
    },
    gewand: 'lang',
    gewandfarbe: '#2c2c34',
    hut: null,
  });
  mensch(H.welt([RT + 1.55, y3, -0.4]), -60, { gewand: 'lang', gewandfarbe: '#5b4a62', hut: null });
  // Die Aufnahme der Hand mit Ring, groß an der Wand
  const aufnahme = blatt(1.25, 1.65, 320, roentgenhand, { leuchtend: 0.9 });
  b.dazu(aufnahme, H.welt([RX - 1.75, y3 + 1.75, -HT / 2 + 0.27]), [0, 0, 0]);
  H.nimm(
    verbinde(
      [-1, 1].flatMap((s) => [
        lege(quader(0.07, 1.8, 0.05, 'y'), [s * 0.66, 0, 0]),
        lege(quader(1.39, 0.07, 0.05, 'x'), [0, s * 0.86, 0]),
      ]),
    ),
    'holzDunkel',
    [RX - 1.75, y3 + 1.75, -HT / 2 + 0.27],
  );

  /* ---------------------------------------------------------------- Hochbahn in der Querstraße */
  const BX = 1.3,
    BY = 5.3,
    BT = new Platz(b, [BX, 0, 0]);
  for (const q of [-17, -12, -7, -2, 3]) {
    for (const s of [-1, 1])
      BT.nimm(
        dreh(
          [
            [0.26, 0],
            [0.15, 0.3],
            [0.13, BY - 1.0],
            [0.24, BY - 0.6],
          ],
          12,
        ),
        eisen,
        [s * 1.35, 0.14, q],
      );
    BT.nimm(kasten(3.4, 0.4, 0.3, 0.02), eisen, [0, BY - 0.35, q]);
    for (const s of [-1, 1])
      BT.nimm(
        rohr(
          [
            [s * 1.3, BY - 1.6, q],
            [s * 0.95, BY - 0.95, q],
            [s * 0.4, BY - 0.6, q],
          ],
          0.06,
          { seg: 6 },
        ),
        eisen,
      );
  }
  const BL0 = -Math.sqrt(r * r - 9),
    BL1 = 3.6,
    BM = (BL0 + BL1) / 2,
    BL = BL1 - BL0;
  for (const s of [-1, 1]) {
    BT.nimm(kasten(0.16, 0.6, BL, 0.02), eisen, [s * 1.35, BY - 0.1, BM]).nimm(
      quader(0.07, 0.12, BL, 'z'),
      'stahl',
      [s * 0.55, BY + 0.28, BM],
    );
    gelaender(b, [BT.welt([s * 1.6, BY + 0.2, BL0]), BT.welt([s * 1.6, BY + 0.2, BL1])], 0.7, eisen, {
      r: 0.025,
      abstand: 1.6,
      stangen: [0.98],
    });
  }
  for (let q = BL0 + 0.3; q < BL1; q += 0.7)
    BT.nimm(kasten(3.3, 0.14, 0.26, 0.01), 'holzDunkel', [0, BY + 0.16, q]);
  const zugglas = licht('#ffca80', 2.2);
  hell.push(zugglas);
  const zug = new THREE.Group(),
    zb = new Bau(),
    Z = new Platz(zb, [0, 0, 0]);
  {
    // Kleine Tenderlok, dahinter ein Wagen; Fahrtrichtung +z
    Z.nimm(lege(zyl(0.52, 0.52, 1.9, 26, 0.03), [0, 0, 0], [90, 0, 0]), gruen, [0, 1.35, 1.0])
      .nimm(ring(0.52, 0.04, 28, 7), 'messing', [0, 1.35, 1.92])
      .nimm(
        dreh(
          [
            [0.12, 0],
            [0.12, 0.6],
            [0.26, 0.95],
            [0.22, 0.95],
          ],
          18,
        ),
        'guss',
        [0, 1.8, 1.6],
      )
      .nimm(
        dreh(
          [
            [0.18, 0],
            [0.18, 0.26],
            [0, 0.4],
          ],
          18,
        ),
        'messing',
        [0, 1.82, 0.8],
      );
    Z.nimm(kasten(1.7, 1.5, 1.4, 0.04), gruen, [0, 1.75, -0.7])
      .nimm(kasten(1.9, 0.12, 1.7, 0.04), 'schwarz', [0, 2.55, -0.7])
      .nimm(quader(1.72, 0.55, 0.7, 'y'), zugglas, [0, 2.05, -0.55])
      .nimm(kasten(1.5, 0.2, 4.2, 0.03), 'schwarz', [0, 0.68, 0]);
    Z.nimm(kugel(0.17, [1, 1, 0.6], 16), licht('#ffe2a8', 9), [0, 1.98, 1.98]).nimm(
      extr(
        [
          [-0.7, 0],
          [0.7, 0],
          [0.5, 0.4],
          [-0.5, 0.4],
        ],
        0.4,
      ),
      'schwarz',
      [0, 0.25, 2.2],
    );
    for (const q of [1.3, 0.5, -0.4, -1.2])
      for (const s of [-1, 1])
        Z.nimm(lege(zyl(0.34, 0.34, 0.09, 20), [0, 0, 0], [0, 0, 90]), 'guss', [s * 0.56, 0.36, q]);
    Z.nimm(
      kasten(1.9, 1.9, 6.2, 0.06),
      stoff('dielen', { farbe: '#6f3a2c', farbe2: '#57291f', p: [0.12, 0, 0.01, 0] }),
      [0, 1.75, -5.3],
    )
      .nimm(kasten(1.6, 0.4, 6.2, 0.12), 'holzDunkel', [0, 2.85, -5.3])
      .nimm(kasten(1.5, 0.2, 6.0, 0.03), 'schwarz', [0, 0.68, -5.3]);
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++)
        Z.nimm(quader(0.05, 0.75, 0.6, 'y'), zugglas, [s * 0.95, 2.05, -7.8 + i * 0.83]);
    for (const x of [-0.5, 0.5]) Z.nimm(quader(0.5, 0.75, 0.05, 'y'), zugglas, [x, 2.05, -2.18]);
    for (const q of [-3.3, -4.1, -6.6, -7.4])
      for (const s of [-1, 1])
        Z.nimm(lege(zyl(0.3, 0.3, 0.09, 18), [0, 0, 0], [0, 0, 90]), 'guss', [s * 0.56, 0.32, q]);
    zug.add(zb.fertig());
    const q = rauch({
      h: 3.6,
      r: 0.3,
      n: 24,
      farbe: '#a9afba',
      deck: 0.26,
      tempo: 0.16,
      wind: -0.4,
      seed: 4,
    });
    q.position.set(0, 2.8, 1.6);
    zug.add(q);
    zug.position.set(BX, BY + 0.34, -4);
    g.add(zug);
  }

  /* ---------------------------------------------------------------- Benz-Wagen mit drei Rädern */
  const wagen = new THREE.Group(),
    wb = new Bau(),
    B = new Platz(wb, [0, 0, 0]);
  B.nimm(
    rohr(
      [
        [1.15, 0.86, 0],
        [0.75, 0.5, 0.22],
        [-0.3, 0.44, 0.36],
        [-0.75, 0.6, 0.4],
      ],
      0.025,
      { seg: 7 },
    ),
    gruen,
  ).nimm(
    rohr(
      [
        [1.15, 0.86, 0],
        [0.75, 0.5, -0.22],
        [-0.3, 0.44, -0.36],
        [-0.75, 0.6, -0.4],
      ],
      0.025,
      { seg: 7 },
    ),
    gruen,
  );
  B.nimm(kasten(0.62, 0.05, 0.95, 0.01), planke, [0.4, 0.52, 0])
    .nimm(
      kasten(0.5, 0.14, 1.0, 0.05),
      stoff('leder', { farbe: '#5a2a22', farbe2: '#3d1b16' }),
      [-0.18, 0.98, 0],
    )
    .nimm(
      kasten(0.12, 0.46, 1.0, 0.05),
      stoff('leder', { farbe: '#5a2a22', farbe2: '#3d1b16' }),
      [-0.44, 1.24, 0],
      [0, 0, 10],
    )
    .nimm(kasten(0.46, 0.36, 0.9, 0.02), 'holzDunkel', [-0.18, 0.74, 0]);
  B.nimm(stab([1.15, 0.36, 0], [1.05, 1.0, 0], 0.022, 8), 'messing')
    .nimm(stab([1.05, 1.0, 0], [0.62, 1.12, 0.12], 0.014, 6), 'messing')
    .nimm(kugel(0.045, [1, 1, 1], 12), 'schwarz', [0.6, 1.13, 0.12]);
  B.nimm(lege(zyl(0.13, 0.13, 0.42, 18), [0, 0, 0], [0, 0, 90]), 'messing', [-0.72, 0.62, 0]).nimm(
    zyl(0.13, 0.13, 0.32, 18),
    'messing',
    [-0.55, 0.92, -0.32],
  );
  for (const s of [-1, 1])
    B.nimm(
      dreh(
        [
          [0.05, 0],
          [0.07, 0.03],
          [0.07, 0.14],
          [0.03, 0.2],
          [0, 0.2],
        ],
        12,
      ),
      'messing',
      [0.02, 0.86, s * 0.58],
    ).nimm(kugel(0.045, [1, 1, 1], 10), licht('#ffd28a', 7), [0.08, 0.93, s * 0.58]);
  mensch(
    [-0.12, 0.5, -0.22],
    90,
    {
      haltung: {
        huefte: [0, 0.56, 0],
        schulter: [0, 1.02, 0.02],
        haende: [
          [-0.16, 0.66, 0.62],
          [0.2, 0.62, 0.3],
        ],
        fuesse: [
          [0.1, 0.05, 0.5],
          [-0.1, 0.05, 0.5],
        ],
        knie: 1,
      },
      gewandfarbe: '#2f3742',
    },
    wb,
  );
  mensch(
    [-0.12, 0.5, 0.26],
    90,
    {
      haltung: {
        huefte: [0, 0.56, 0],
        schulter: [0, 1.02, 0.02],
        haende: [
          [-0.12, 0.62, 0.3],
          [0.14, 0.62, 0.3],
        ],
        fuesse: [
          [0.1, 0.05, 0.5],
          [-0.1, 0.05, 0.5],
        ],
        knie: 1,
      },
      gewand: 'lang',
      gewandfarbe: '#7a4a5a',
      hut: 'krempe',
      hutfarbe: '#c9b28a',
    },
    wb,
  );
  wagen.add(wb.fertig());
  const speiche = (R: number, p: V3): THREE.Group => {
    const o = new Bau();
    o.nimm(speichenrad(R, { speichen: 18, felge: 0.028, breit: 0.035, nabe: 0.04 }), 'stahl').nimm(
      ring(R, 0.018, 40, 6),
      'gummi',
    );
    const q = o.fertig();
    q.position.set(...p);
    wagen.add(q);
    return q;
  };
  const rv = speiche(0.365, [1.15, 0.365, 0]),
    rh = [-0.56, 0.56].map((q) => speiche(0.56, [-0.42, 0.56, q]));
  const flieg = (() => {
    const o = new Bau();
    o.nimm(lege(ring(0.4, 0.035, 34, 7), [0, 0, 0], [90, 0, 0]), 'guss');
    rundum(
      4,
      (w) =>
        void o.nimm(
          stab([0, 0, 0], [0.4 * Math.cos(w * GRAD), 0, 0.4 * Math.sin(w * GRAD)], 0.018, 5),
          'guss',
        ),
    );
    const q = o.fertig();
    q.position.set(-0.85, 0.42, 0);
    wagen.add(q);
    return q;
  })();
  g.add(wagen);

  /* ---------------------------------------------------------------- Telegrafenmasten, Laternen, Menschen */
  const maste = ([-14.8, 0.2, 15.0] as const).map((x): Platz => new Platz(b, [x, 0.14, 13.0]));
  for (const P of maste) {
    P.nimm(stab([0, 0, 0], [0, 8.6, 0], 0.13, 12), 'holzDunkel');
    for (let i = 0; i < 5; i++) {
      P.nimm(kasten(0.1, 0.12, 2.3, 0.01), 'holz', [0, 8.2 - i * 0.5, 0]);
      for (let k = 0; k < 6; k++)
        P.nimm(
          dreh(
            [
              [0.02, 0],
              [0.045, 0.03],
              [0.035, 0.08],
              [0.045, 0.1],
              [0, 0.13],
            ],
            8,
          ),
          stoff('glatt', { farbe: '#4f8a80', rau: 0.2 }),
          [0, 8.26 - i * 0.5, -1.0 + k * 0.4],
        );
    }
  }
  const draehte: ReturnType<typeof stab>[] = [];
  const linie = (a: V3, c: V3, tief: number): void => {
    const n = u.stufe === 'niedrig' ? 5 : 9,
      p = (t: number): V3 => [
        a[0] + (c[0] - a[0]) * t,
        a[1] + (c[1] - a[1]) * t - tief * 4 * t * (1 - t),
        a[2] + (c[2] - a[2]) * t,
      ];
    for (let i = 0; i < n; i++) draehte.push(stab(p(i / n), p((i + 1) / n), 0.0075, 3));
  };
  for (let m = 0; m < 2; m++)
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 6; k += u.stufe === 'niedrig' ? 3 : 1)
        linie(
          maste[m]!.welt([0, 8.36 - i * 0.5, -1 + k * 0.4]),
          maste[m + 1]!.welt([0, 8.36 - i * 0.5, -1 + k * 0.4]),
          0.6 + 0.06 * ((i * 3 + k) % 4),
        );
  for (let k = 0; k < 6; k++)
    linie(
      maste[1]!.welt([0, 8.36 - (k % 3) * 0.5, -1]),
      H.welt([RX - 2 + k * 0.5, HH + 0.4, HT / 2 + 0.2]),
      0.5,
    );
  b.nimm(verbinde(draehte), stoff('glatt', { farbe: '#15171c', rau: 0.7 }));
  const laterne = (x: number, q: number): void => {
    const P = new Platz(b, [x, 0.14, q]);
    P.nimm(
      dreh(
        [
          [0.16, 0],
          [0.1, 0.3],
          [0.05, 0.5],
          [0.045, 2.7],
          [0.1, 2.8],
          [0, 2.8],
        ],
        12,
      ),
      eisen,
    )
      .nimm(
        dreh(
          [
            [0.1, 0],
            [0.19, 0.5],
            [0.19, 0.52],
            [0, 0.52],
          ],
          6,
        ),
        stoff('glatt', { farbe: '#3a2f22', glut: '#ffb35c', glutstaerke: 2.6 }),
        [0, 2.8, 0],
      )
      .nimm(
        dreh(
          [
            [0.24, 0],
            [0.06, 0.2],
            [0, 0.32],
          ],
          6,
        ),
        eisen,
        [0, 3.32, 0],
      );
  };
  for (const [x, q] of [
    [-10.4, 13.0],
    [2.4, 13.0],
    [10.6, 13.0],
    [16.2, 4.0],
  ] as const)
    laterne(x, q);
  const pf = new Platz(b, [-13.2, 0, 5.9], -4);
  karren(pf, { r: 0.6, b: 1.9, t: 1.1, rad: 'speiche', st: 'holzDunkel' });
  tier(b, 'pferd', pf.welt([2.7, 0, 0]), -4, { mass: 0.95, farbe: '#4a3426', schritt: 0.7 });
  for (let i = 0; i < 4; i++)
    fass(pf, [-0.55 + (i % 2) * 0.62, 0.95, -0.26 + Math.floor(i / 2) * 0.52], 0.56);
  mensch(pf.welt([1.2, 0, 1.0]), 70, { haltung: 'gehen' });
  for (const [x, q, d, l] of [
    [-8.6, 3.3, 20, 1],
    [-7.7, 3.4, -30, 0],
    [6.6, 14.6, 200, 1],
    [7.4, 14.9, 160, 0],
    [-1.2, 15.2, 90, 0],
    [12.8, 3.2, -40, 1],
    [-14.2, 14.9, 120, 0],
    [-2.0, 11.4, 30, 0],
  ] as const)
    mensch([x, q > 12.4 || q < 4.4 ? 0.14 : 0, q], d, {
      haltung: d === 90 || d === 120 ? 'gehen' : 'stehen',
      gewand: l ? 'lang' : 'hose',
    });
  // Zeitungsjunge mit Stapel
  mensch([-3.4, 0.14, 14.6], 160, { haltung: 'heben', groesse: 1.32, gewandfarbe: '#57504a' });
  for (let i = 0; i < 2; i++)
    b.nimm(
      kasten(0.36, 0.2, 0.28, 0.01),
      stoff('papier', { farbe: '#9c9484', farbe2: '#857d6e' }),
      [-2.8 + i * 0.5, 0.24, 14.9],
      [0, i * 20, 0],
    );
  b.nimm(kiste(0.8, 0.5, 0.5), 'holzHell', [-9.6, 0.25, 11.6], [0, 12, 0]);
  g.add(b.fertig());

  const auto: V3 = [5.2, 1.9, 7.4],
    lampen: THREE.PointLight[] = [];
  for (const [p, f, k] of [
    [K.welt([0, E1 + 3.4, 3.4]), '#ffc070', 60],
    [K.welt([3.0, E2 + 2.0, 1.6]), '#ffbd68', 30],
    [H.welt([RX, y2 + 2.2, 1.6]), '#ffc070', 34],
    [H.welt([RX, y1 + 2.4, 1.6]), '#ffc070', 26],
    [[2.4, 3.0, 13.0], '#ffab58', 16],
  ] as const) {
    const l = new THREE.PointLight(f, k, 0, 2);
    l.position.set(...(p as V3));
    l.userData.voll = k;
    lampen.push(l);
    g.add(l);
  }
  const ofen = new THREE.PointLight('#ff7a34', 14, 0, 2);
  ofen.position.set(...K.welt([0, 1.2, 3.4]));
  g.add(ofen);

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#101a36',
      horizont: '#5c6a92',
      boden: '#2b3040',
      sonne: '#c98f86',
      richtung: [0.8, 0.02, -0.5],
      staerke: 0.5,
    },
    sonne: { farbe: '#9db4e6', staerke: 1.25, richtung: [-0.5, 0.75, 0.6] },
    umgebung: 0.85,
    belichtung: 1.12,
    sterne: sterne(300, 380),
    kamera: { azimut: 0.06, hoehe: 0.33, abstand: 24, ziel: [0.6, 5.7, 0.4] },
    punkte: {
      gluehlampe: K.welt([3.1, E2 + 2.1, -0.7]),
      stromnetz: [-4.6, -0.2, 8.35],
      telefon: H.welt([TE[0], TE[1] + 0.5, TE[2] + 0.3]),
      automobil: auto,
      roentgen: H.welt([RX - 1.75, y3 + 1.9, -HT / 2 + 0.4]),
    },
    takt: (_dt, t) => {
      // Alle vierzig Sekunden gehen die Lampen aus und wieder an, wie am ersten Abend
      const k = t % 40,
        an = stufe(1.6, 6, k) * stufe(40, 38.8, k);
      const phase = t * 7.2;
      laeufer.forEach((o, i) => {
        const w = phase + i * 2.1,
          ay = E1 + 1.2,
          cx = -HUB * Math.sin(w),
          cy = HUB * Math.cos(w),
          xk = cx + Math.sqrt(PL * PL - cy * cy);
        o.rotation.z = w;
        koepfe[i]!.position.x = JX[i]! + xk;
        spanne(pleuel[i]!, JX[i]! + cx, ay + cy, JX[i]! + xk, ay);
      });
      const flackern = 1 + 0.03 * Math.sin(t * 27);
      for (const m of [...hell, ...birnen])
        m.emissiveIntensity = (m.userData.voll as number) * (0.05 + 0.95 * an) * flackern;
      for (const l of lampen.slice(0, 4))
        l.intensity = (l.userData.voll as number) * (0.1 + 0.9 * an) * flackern;
      strahl.emissiveIntensity = 3.4 * (0.75 + 0.25 * Math.sin(t * 31));
      schirm.emissiveIntensity = 1.4 * (0.8 + 0.2 * Math.sin(t * 31));
      ofen.intensity = 14 * (1 + 0.1 * Math.sin(t * 9) + 0.06 * Math.sin(t * 21));
      zug.position.z = -6.2 + 5.4 * Math.sin(t * 0.13);
      const f = 3.6 + 7.4 * Math.sin(t * 0.11),
        d = Math.cos(t * 0.11) >= 0 ? 1 : -1;
      wagen.position.set(f + 2, 0, d > 0 ? 7.6 : 5.8);
      wagen.rotation.y += ((d > 0 ? 0 : Math.PI) - wagen.rotation.y) * 0.06;
      auto[0] = f + 2.2;
      auto[2] = wagen.position.z;
      rv.rotation.z = (-f * d) / 0.365;
      for (const o of rh) o.rotation.z = (-f * d) / 0.56;
      flieg.rotation.y = t * 9;
    },
  };
};
export default bau;
