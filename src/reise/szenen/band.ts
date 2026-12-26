import { weich } from '../../core/zahlen.ts';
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
  tuch,
  verbinde,
  zyl,
  type P2,
  type V3,
} from '../../three/kit.ts';
import { Gelaende, gras, huegel, randStoff, stab, stufe } from '../../three/landschaft.ts';
import { stoff } from '../../three/stoff.ts';
import type { Szenenbau } from '../welt.ts';
import { MODELL_T, RAD } from './modellt.ts';
import { Platz, gelaender, kiste, sack, spanne, speichenrad, streifen, tisch } from './teile.ts';

/** Vormittag in Highland Park: Aus einem Rahmen wird in sechs Schritten ein Auto. Davor Kitty Hawk und Oppau. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 16;
  const h = huegel(27, 0.45, 5);
  const duene = (x: number, z: number): number => stufe(0.6, -2.4, x) * stufe(6.2, 8.2, z);
  const gel = new Gelaende(
    r,
    (x, z) => stufe(6.0, 7.6, z) * (0.25 * duene(x, z) + h(x, z) * (0.2 + 0.8 * duene(x, z))) - 0.12,
  );
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#d3bf97', farbe2: '#e0cfa9', farbe3: '#8b9d58', skala: 0.8 }),
      (x, z) => 0.95 * (1 - duene(x, z)) * stufe(6, 6.6, z),
      110,
    ),
  );
  g.add(gel.rand(randStoff('#a99a7e', '#7c6f5e', '#3f6f7d'), 2.16));

  const b = new Bau(),
    W = new Platz(b, [0, 0, 0]),
    y = (x: number, q: number): number => gel.y(x, q);
  const beton = stoff('beton', { farbe: '#c3bfb4', farbe2: '#a9a598' }),
    estrich = stoff('dielen', { farbe: '#96846b', farbe2: '#7d6d58', p: [0.34, 0, 0.012, 0] });
  const back = stoff('mauer', {
    farbe: '#a86a50',
    farbe2: '#87523e',
    farbe3: '#c4b49c',
    p: [0.42, 0.14, 0.02, 0],
  });
  const stahl = stoff('metall', { farbe: '#4d5a58', farbe2: '#3b4644', rau: 0.6, metall: 0.35 }),
    eisen = stoff('metall', { farbe: '#5d6468', farbe2: '#464c50', rau: 0.5, metall: 0.45 });
  const scheibe = stoff('glatt', { farbe: '#a9c3cc', glut: '#cfe2ea', glutstaerke: 0.42, rau: 0.15 });
  const HAUT = ['#d8ae8c', '#c99a76', '#e0bb9a', '#8a5a40', '#6b4632', '#cfa283'],
    KLEID = ['#5a6a7c', '#6d6a5c', '#4f5d6b', '#77705e', '#566257', '#636b78'];
  let zahl = 0;
  const mensch = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] => {
    zahl++;
    return figur(b, p, d, {
      farbe: HAUT[zahl % 6]!,
      gewand: 'hose',
      gewandfarbe: KLEID[zahl % 6]!,
      haltung: 'arbeiten',
      groesse: 1.64 + (zahl % 3) * 0.05,
      haar: 'kurz',
      ...w,
    });
  };

  /* ---------------------------------------------------------------- Halle: Betongerippe und Glas */
  b.nimm(streifen(r, { winkel: 0, von: -r, bis: 5.9, unten: -0.6, oben: 0 }), estrich);
  b.nimm(streifen(r + 0.02, { winkel: 0, von: 5.75, bis: 6.05, unten: -0.6, oben: 0.05 }), beton);
  const HZ = -9.4,
    GH = 3.9,
    OH = 7.9,
    SX = [-12.4, -8.27, -4.13, 0, 4.13, 8.27, 12.4];
  for (const x of SX)
    W.nimm(kasten(0.56, OH, 0.56, 0.03, 'y'), beton, [x, OH / 2, HZ])
      .nimm(kasten(0.46, GH, 0.46, 0.03, 'y'), beton, [x, GH / 2, -6.1])
      .nimm(
        dreh(
          [
            [0.3, 0],
            [0.62, 0.4],
          ],
          4,
        ),
        beton,
        [x, GH - 0.55, -6.1],
        [0, 45, 0],
      );
  for (let i = 0; i < 6; i++)
    for (const y0 of [0, GH]) {
      const x = (SX[i]! + SX[i + 1]!) / 2,
        bb = 4.13 - 0.56,
        l: ReturnType<typeof quader>[] = [];
      W.nimm(quader(bb, 0.8, 0.3, 'y'), back, [x, y0 + 0.4, HZ]).nimm(quader(bb, 2.65, 0.04, 'y'), scheibe, [
        x,
        y0 + 2.12,
        HZ,
      ]);
      for (let k = 0; k <= 7; k++)
        l.push(lege(quader(0.045, 2.65, 0.07, 'y'), [x - bb / 2 + (k * bb) / 7, y0 + 2.12, HZ + 0.03]));
      for (let k = 0; k <= 4; k++)
        l.push(lege(quader(bb, 0.045, 0.07, 'x'), [x, y0 + 0.8 + (k * 2.65) / 4, HZ + 0.03]));
      W.nimm(verbinde(l), stahl);
    }
  W.nimm(kasten(25.4, 0.42, 0.7, 0.03), beton, [0, GH - 0.2, HZ]).nimm(kasten(25.6, 0.5, 0.8, 0.03), beton, [
    0,
    OH,
    HZ,
  ]);
  W.nimm(quader(25.2, 0.28, 3.7, 'x'), beton, [0, GH, -7.6]).nimm(quader(25.6, 0.2, 2.6, 'x'), beton, [
    0,
    OH + 0.2,
    -8.3,
  ]);
  gelaender(
    b,
    [
      [-12.6, GH + 0.14, -5.85],
      [5.2, GH + 0.14, -5.85],
    ],
    0.95,
    stahl,
    { r: 0.025, abstand: 1.4, stangen: [0.98, 0.5] },
  );
  gelaender(
    b,
    [
      [9.0, GH + 0.14, -5.85],
      [12.6, GH + 0.14, -5.85],
    ],
    0.95,
    stahl,
    { r: 0.025, abstand: 1.4, stangen: [0.98, 0.5] },
  );
  // Laufschiene über dem Band, getragen von schlanken Rahmen
  const LZ = 2.9,
    SY = 5.0;
  W.nimm(kasten(27.2, 0.26, 0.05, 0.01), stahl, [-0.4, SY, LZ])
    .nimm(kasten(27.2, 0.05, 0.22, 0.01), stahl, [-0.4, SY - 0.13, LZ])
    .nimm(kasten(27.2, 0.05, 0.22, 0.01), stahl, [-0.4, SY + 0.13, LZ]);
  for (const x of [-12.4, -4.13, 4.13, 12.4]) {
    W.nimm(kasten(0.14, 0.34, 11.4, 0.01, 'z'), stahl, [x, SY + 0.3, -0.4]).nimm(
      kasten(0.2, SY + 0.4, 0.2, 0.01, 'y'),
      stahl,
      [x, (SY + 0.4) / 2, 5.3],
    );
    W.nimm(stab([x, SY + 0.3, 1.2], [x, SY - 1.0, 5.25], 0.03, 5), stahl);
  }
  // Wellenstrang unter der Empore, Drehbänke
  const wellen: THREE.Group[] = [];
  wellen.push(
    W.teil(
      'welle',
      (o) => {
        o.nimm(lege(zyl(0.05, 0.05, 24.6, 10), [0, 0, 0], [0, 0, 90]), 'stahl');
        for (let i = 0; i < 6; i++)
          o.nimm(
            lege(
              dreh(
                [
                  [0.05, -0.09],
                  [0.26, -0.09],
                  [0.27, 0],
                  [0.26, 0.09],
                  [0.05, 0.09],
                ],
                22,
              ),
              [0, 0, 0],
              [0, 0, 90],
            ),
            'holz',
            [-10.3 + i * 4.13, 0, 0],
          ).nimm(kasten(0.05, 0.4, 0.06, 0.01), 'holzDunkel', [-10.3 + i * 4.13 + 0.1, 0, 0]);
      },
      [0, 3.2, -7.8],
    ),
  );
  const riemen = stoff('leder', { farbe: '#6b4e36', farbe2: '#4d3626' });
  for (let i = 0; i < 6; i++) {
    const M = new Platz(b, [-10.3 + i * 4.13, 0, -7.4]);
    for (const s of [-1, 1]) M.nimm(stab([0, 3.2, -0.4 + s * 0.25], [0, 1.15, s * 0.16], 0.022, 4), riemen);
    M.nimm(kasten(1.9, 0.16, 0.42, 0.02), eisen, [0.4, 0.86, 0])
      .nimm(kasten(0.42, 0.5, 0.42, 0.04), eisen, [0, 1.16, 0])
      .nimm(kasten(0.24, 0.36, 0.34, 0.03), eisen, [1.15, 1.1, 0])
      .nimm(lege(zyl(0.05, 0.05, 1.0, 10), [0, 0, 0], [0, 0, 90]), 'stahl', [0.6, 1.16, 0.0])
      .nimm(kasten(0.34, 0.2, 0.5, 0.02), stahl, [0.62, 1.0, 0.1]);
    for (const x of [-0.3, 1.1])
      M.nimm(
        extr(
          [
            [-0.24, 0],
            [0.24, 0],
            [0.12, 0.8],
            [-0.12, 0.8],
          ],
          0.14,
        ),
        eisen,
        [x, 0, 0],
        [0, 90, 0],
      );
    mensch([M.pos[0] + 0.6, 0, -6.6], 180, {});
  }

  /* ---------------------------------------------------------------- Schwungradmagnete: das erste Band, April 1913 */
  const MB = new Platz(b, [-6.6, 0, -2.9]);
  MB.nimm(kasten(10.6, 0.1, 0.8, 0.01), 'holz', [0, 0.86, 0])
    .nimm(quader(10.6, 0.05, 0.05, 'x'), 'stahl', [0, 0.93, 0.16])
    .nimm(quader(10.6, 0.05, 0.05, 'x'), 'stahl', [0, 0.93, -0.16]);
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) MB.nimm(quader(0.1, 0.84, 0.1, 'y'), 'holz', [-5.1 + i * 2.04, 0.42, s * 0.32]);
  const magnete: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    magnete.push(
      MB.teil(
        'magnet',
        (o) => {
          o.nimm(
            dreh(
              [
                [0, 0],
                [0.24, 0],
                [0.24, 0.05],
                [0.08, 0.06],
                [0.08, 0.1],
                [0, 0.1],
              ],
              26,
            ),
            'guss',
          );
          rundum(
            12,
            (w) =>
              void o.nimm(
                kasten(0.15, 0.03, 0.05, 0.006),
                'stahl',
                [0.15 * Math.cos(w * GRAD), 0.075, 0.15 * Math.sin(w * GRAD)],
                [0, -w, 0],
              ),
          );
        },
        [0, 0.96, 0],
      ),
    );
    mensch([MB.pos[0] - 4.6 + i * 1.15, 0, MB.pos[2] - 0.72], 0, {
      haltung: {
        huefte: [0, 0.86, -0.04],
        schulter: [0, 1.36, 0.1],
        haende: [
          [0.18 + 0.05 * (i % 2), 1.02, 0.5],
          [-0.18, 1.02 + 0.06 * (i % 3), 0.48],
        ],
        fuesse: [
          [0.12, 0, 0],
          [-0.12, 0, 0.06],
        ],
      },
    });
  }

  /* ---------------------------------------------------------------- Das Auto in Schichten */
  const vorlagen = MODELL_T.map((f) => {
    const o = new Bau();
    f(o);
    return o.fertig();
  });
  const ABSTAND = 4.3,
    X0 = -12.9,
    HOCH = 0.02;
  const autos = Array.from({ length: 6 }, (_, i) => {
    const a = new THREE.Group();
    for (let k = 0; k <= i; k++) a.add(vorlagen[k]!.clone());
    a.position.set(X0 + i * ABSTAND, HOCH, LZ);
    g.add(a);
    return a;
  });
  // Was an jeder Station hinzukommt, beginnt im Regal neben dem Band
  const ZU: { v: V3; hoch: number; haken: boolean }[] = [
    { v: [0.1, 0.25, -1.55], hoch: 2.1, haken: true },
    { v: [0.1, 0.12, -1.5], hoch: 1.7, haken: true },
    { v: [0.1, 0.0, -1.45], hoch: 0.7, haken: false },
    { v: [0.1, 0.1, -1.55], hoch: 1.5, haken: true },
    { v: [0.2, 3.6, -6.3], hoch: 0, haken: true },
  ];
  const neu = ZU.map((_, i) => {
    const o = vorlagen[i + 1]!.clone();
    g.add(o);
    return o;
  });
  const rahmenNeu = vorlagen[0]!.clone();
  g.add(rahmenNeu);
  const ketten = [0, 1, 2, 3, 4, 5].map(() => {
    const o = new Bau();
    o.nimm(stab([0, 0, 0], [0, 1, 0], 0.016, 5), 'stahl');
    const q = o.fertig();
    g.add(q);
    return q;
  });
  const katzen = [0, 1, 2, 3, 4, 5].map(() =>
    W.teil(
      'katze',
      (o) =>
        void o
          .nimm(kasten(0.36, 0.22, 0.24, 0.03), eisen)
          .nimm(lege(zyl(0.09, 0.09, 0.3, 14), [0, 0, 0], [90, 0, 0]), 'stahl', [0, -0.12, 0]),
      [0, SY - 0.26, LZ],
    ),
  );
  // Regale mit weiteren Stücken derselben Sorte
  for (const [i, n, dz] of [
    [1, 2, 0.62],
    [2, 2, 0.7],
    [4, 1, 0.9],
  ] as const)
    for (let k = 1; k <= n; k++) {
      const o = vorlagen[i]!.clone(),
        z0 = ZU[i - 1]!;
      o.position.set(X0 + (i - 1) * ABSTAND + z0.v[0], HOCH + z0.v[1], LZ + z0.v[2] - k * dz);
      g.add(o);
    }
  for (const [i, bb, hh] of [
    [1, 1.5, 0.52],
    [2, 1.2, 0.42],
    [4, 2.6, 0.32],
  ] as const)
    W.nimm(kasten(bb, 0.08, i === 4 ? 1.9 : 2.0, 0.01), 'holz', [
      X0 + (i - 1) * ABSTAND + (i === 4 ? 0.1 : i === 1 ? 0.8 : 0.1),
      hh,
      LZ - 1.95,
    ]).nimm(kasten(bb * 0.8, hh, 0.1, 0.01), 'holz', [
      X0 + (i - 1) * ABSTAND + (i === 4 ? 0.1 : i === 1 ? 0.8 : 0.1),
      hh / 2,
      LZ - 1.95,
    ]);
  for (let k = 0; k < 5; k++)
    for (const s of [-1, 1])
      W.nimm(ring(RAD - 0.035, 0.036, 34, 8), stoff('gummi', { farbe: '#d5cfc0', farbe2: '#bdb7a8' }), [
        X0 + 2 * ABSTAND + s * 0.9,
        RAD,
        LZ - 2.5 - k * 0.12,
      ]).nimm(speichenrad(RAD - 0.035, { speichen: 12, felge: 0.05, breit: 0.05, nabe: 0.06 }), 'holz', [
        X0 + 2 * ABSTAND + s * 0.9,
        RAD,
        LZ - 2.5 - k * 0.12,
      ]);
  for (let k = 0; k < 4; k++) {
    const o = vorlagen[0]!.clone();
    o.position.set(X0 + 0.1, 0.1 + k * 0.16 - 0.3, -0.2);
    o.scale.set(1, 0.5, 1);
    g.add(o);
  }
  // Gleitschienen, Kette, Rampe von der Empore
  for (const s of [-1, 1]) W.nimm(kasten(27, 0.1, 0.09, 0.01), stahl, [-0.5, 0.3, LZ + s * 0.44]);
  for (let x = -13.6; x < 13; x += 1.5) W.nimm(kasten(0.1, 0.28, 1.0, 0.01), stahl, [x, 0.13, LZ]);
  const kettenglied = W.teil(
    'kette',
    (o) => {
      for (let i = 0; i < 90; i++)
        o.nimm(kasten(0.17, 0.03, 0.07, 0.006), 'schmiedeeisen', [-14 + i * 0.3, 0.12, 0]);
    },
    [0, 0, LZ],
  );
  const RX = X0 + 4 * ABSTAND + 0.2;
  for (const s of [-1, 1])
    W.nimm(lege(quader(0.14, 0.2, 5.2, 'z'), [0, 0, 0], [38, 0, 0]), 'holz', [RX + s * 0.62, 2.32, -1.95])
      .nimm(stab([RX + s * 0.62, 0, -1.3], [RX + s * 0.62, 1.8, -1.3], 0.06, 6), 'holz')
      .nimm(stab([RX + s * 0.62, 0, -3.4], [RX + s * 0.62, 3.4, -3.4], 0.06, 6), 'holz');
  for (let i = 0; i < 9; i++)
    W.nimm(lege(zyl(0.04, 0.04, 1.2, 8), [0, 0, 0], [0, 0, 90]), 'holzHell', [
      RX,
      0.9 + i * 0.36,
      -0.1 - i * 0.46,
    ]);
  for (let k = 0; k < 3; k++) {
    const o = vorlagen[5]!.clone();
    o.position.set(RX + (k ? (k === 1 ? -3.1 : 3.0) : 0), GH - 0.52, -7.5);
    if (k) g.add(o);
  }
  // Arbeiter an jeder Station, davor und dahinter
  for (let i = 0; i < 6; i++) {
    const x = X0 + i * ABSTAND + 1.6;
    mensch([x + 0.6, 0, LZ + 1.45], 180, {});
    if (i !== 4) mensch([x + 1.5, 0, LZ + 1.5], 186, { haltung: i % 2 ? 'buecken' : 'arbeiten' });
    if (i !== 3) mensch([x + 1.9, 0, LZ - 1.4], 8, {});
  }
  // Meister mit Stoppuhr, große Uhr
  mensch([-3.4, 0, 5.15], 176, {
    haltung: {
      huefte: [0, 0.88, 0],
      schulter: [0, 1.4, 0],
      haende: [
        [0.14, 1.24, 0.3],
        [-0.18, 1.12, 0.26],
      ],
      fuesse: [
        [0.12, 0, 0],
        [-0.12, 0, 0.05],
      ],
    },
    gewand: 'kittel',
    gewandfarbe: '#3b3a3c',
    hosenfarbe: '#2f2e30',
    hut: 'krempe',
    hutfarbe: '#2c2826',
    haar: 'kurz',
  });
  W.nimm(
    lege(
      dreh(
        [
          [0, 0],
          [0.62, 0],
          [0.66, 0.05],
          [0.62, 0.12],
          [0.58, 0.12],
        ],
        40,
      ),
      [0, 0, 0],
      [90, 0, 0],
    ),
    'schwarz',
    [2.07, 5.0 + 1.0, HZ + 0.4],
  );
  const uhr = blatt(1.16, 1.16, 256, (c, w) => {
    c.fillStyle = '#efece2';
    c.beginPath();
    c.arc(w / 2, w / 2, w / 2, 0, 7);
    c.fill();
    c.strokeStyle = '#1c1c1c';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2,
        gross = i % 5 === 0;
      c.lineWidth = gross ? 9 : 2.5;
      c.beginPath();
      c.moveTo(w / 2 + Math.sin(a) * w * 0.46, w / 2 - Math.cos(a) * w * 0.46);
      c.lineTo(
        w / 2 + Math.sin(a) * w * (gross ? 0.37 : 0.43),
        w / 2 - Math.cos(a) * w * (gross ? 0.37 : 0.43),
      );
      c.stroke();
    }
  });
  b.dazu(uhr, [2.07, 6.0, HZ + 0.53]);
  const zeiger = [0.34, 0.5].map((l, i) =>
    W.teil(
      'zeiger',
      (o) => void o.nimm(quader(0.045 - i * 0.015, l, 0.02, 'y'), 'schwarz', [0, l / 2 - 0.06, 0]),
      [2.07, 6.0, HZ + 0.55 + i * 0.02],
    ),
  );
  // Versandtor: hier fährt der fertige Wagen hinaus
  const T = new Platz(b, [13.1, 0, -2.6]);
  T.nimm(kasten(0.3, 3.0, 0.3, 0.02, 'y'), beton, [-1.35, 1.5, 0])
    .nimm(kasten(0.3, 3.0, 0.3, 0.02, 'y'), beton, [1.35, 1.5, 0])
    .nimm(kasten(3.0, 0.4, 0.4, 0.02), beton, [0, 3.0, 0])
    .nimm(quader(2.5, 2.8, 0.1, 'y'), stoff('glatt', { farbe: '#0d0e10', rau: 1 }), [0, 1.4, -0.2])
    .nimm(quader(2.7, 3.2, 3.4, 'y'), back, [0, 1.6, -1.98]);
  const fertigbahn = new THREE.CatmullRomCurve3(
    [
      [X0 + 5 * ABSTAND, LZ],
      [X0 + 5 * ABSTAND + 2.2, LZ],
      [12.7, 2.0],
      [13.1, 0.4],
      [13.1, -1.6],
      [13.1, -4.4],
    ].map(([x, q]) => new THREE.Vector3(x, 0, q)),
    false,
    'centripetal',
  );

  /* ---------------------------------------------------------------- Kitty Hawk: der Augenblick nach dem Abheben */
  const FP: V3 = [-6.1, y(-6.1, 10.6) + 1.15, 10.4],
    FL = new THREE.Group(),
    fb = new Bau(),
    F = new Platz(fb, [0, 0, 0]);
  FL.position.set(...FP);
  FL.rotation.order = 'YXZ';
  FL.rotation.set(-6 * GRAD, -20 * GRAD, 0);
  const muslin = stoff('gewebe', {
      farbe: '#e9dfc6',
      farbe2: '#d6caad',
      doppelseitig: true,
      skala: 4,
      relief: 0.25,
    }),
    fichte = 'holzHell' as const,
    SPW = 11.6,
    KETTE = 1.8,
    SPALT = 1.75;
  for (const y0 of [0, SPALT]) {
    const flaeche =
      (d: number): ((v: number, w: number) => V3) =>
      (v, w) => {
        const x = (v - 0.5) * SPW,
          tief = KETTE * (0.5 - w) * (Math.abs(x) > SPW / 2 - 0.3 ? 0.92 : 1);
        return [
          x,
          y0 + 0.1 * Math.sin(Math.PI * Math.min(1, w * 1.25)) - 0.05 * (Math.abs(x) / (SPW / 2)) ** 2 + d,
          tief,
        ];
      };
    F.nimm(tuch(1, 1, flaeche(0), 40, 8), muslin);
    const rippen: ReturnType<typeof stab>[] = [];
    for (let i = 0; i <= 24; i++)
      for (let k = 0; k < 4; k++)
        rippen.push(stab(flaeche(0.012)(i / 24, k / 4), flaeche(0.012)(i / 24, (k + 1) / 4), 0.011, 4));
    for (const w of [0.02, 0.7])
      rippen.push(
        stab(flaeche(-0.01)(0, w), flaeche(-0.01)(0.5, w), 0.022, 5),
        stab(flaeche(-0.01)(0.5, w), flaeche(-0.01)(1, w), 0.022, 5),
      );
    F.nimm(verbinde(rippen), fichte);
  }
  const streben: ReturnType<typeof stab>[] = [],
    draht: ReturnType<typeof stab>[] = [];
  const XS = [-5.4, -4.0, -2.6, -1.25, 0, 1.25, 2.6, 4.0, 5.4];
  for (const [i, x] of XS.entries())
    for (const q of [0.84, -0.4]) {
      streben.push(stab([x, 0.02, q], [x, SPALT + 0.02, q], 0.019, 5));
      if (i < 8)
        draht.push(
          stab([x, 0.02, q], [XS[i + 1]!, SPALT, q], 0.0045, 3),
          stab([x, SPALT, q], [XS[i + 1]!, 0.02, q], 0.0045, 3),
        );
    }
  // Höhenruder vorn, Seitenruder hinten, Kufen
  for (const s of [-1, 1]) {
    streben.push(
      stab([s * 0.75, -0.32, -1.1], [s * 0.75, -0.3, 1.4], 0.026, 6),
      stab([s * 0.75, -0.3, 1.4], [s * 0.7, 0.75, 2.7], 0.024, 6),
      stab([s * 0.75, SPALT, 0.84], [s * 0.7, 0.9, 2.6], 0.016, 5),
      stab([s * 0.75, -0.3, 0.8], [s * 0.75, 0.02, 0.84], 0.02, 5),
      stab([s * 0.75, -0.32, -0.4], [s * 0.75, 0.02, -0.4], 0.02, 5),
    );
    streben.push(
      stab([s * 0.32, SPALT, -0.4], [s * 0.3, 1.35, -2.5], 0.014, 5),
      stab([s * 0.32, 0.02, -0.4], [s * 0.3, 0.35, -2.5], 0.014, 5),
    );
    F.nimm(quader(0.012, 1.85, 0.55, 'y'), muslin, [s * 0.3, 0.85, -2.6]);
  }
  for (const y0 of [0.62, 1.28])
    F.nimm(
      tuch(1, 1, (v, w) => [(v - 0.5) * 3.4, y0 + 0.04 * Math.sin(Math.PI * w), 2.95 - w * 0.72], 12, 4),
      muslin,
    );
  for (const x of [-1.5, -0.7, 0.7, 1.5]) streben.push(stab([x, 0.62, 2.7], [x, 1.28, 2.7], 0.012, 5));
  F.nimm(verbinde(streben), fichte).nimm(verbinde(draht), 'stahl');
  // Motor rechts der Mitte, Pilot liegend links, Kettenantrieb
  F.nimm(kasten(0.5, 0.3, 0.62, 0.03), 'aluminium', [-0.5, 0.26, 0.1])
    .nimm(zyl(0.05, 0.05, 1.3, 12), 'aluminium', [-0.2, 0.9, 0.7])
    .nimm(lege(ring(0.17, 0.035, 22, 7), [0, 0, 0], [0, 0, 0]), 'guss', [-0.5, 0.26, -0.28])
    .nimm(lege(zyl(0.07, 0.07, 0.5, 14), [0, 0, 0], [0, 0, 90]), 'messing', [-0.3, SPALT - 0.25, 0.75]);
  F.nimm(
    rohr(
      [
        [0.42, 0.18, 0.7],
        [0.42, 0.24, 0.3],
        [0.42, 0.22, -0.25],
      ],
      (t) => 0.13 - 0.02 * t,
      { seg: 10 },
    ),
    stoff('gewebe', { farbe: '#3a3b40', farbe2: '#2a2b30' }),
  )
    .nimm(
      rohr(
        [
          [0.5, 0.2, -0.25],
          [0.54, 0.16, -0.75],
          [0.5, 0.14, -1.15],
        ],
        0.06,
        { seg: 8 },
      ),
      stoff('gewebe', { farbe: '#3a3b40', farbe2: '#2a2b30' }),
    )
    .nimm(
      rohr(
        [
          [0.34, 0.2, -0.25],
          [0.3, 0.16, -0.75],
          [0.34, 0.14, -1.15],
        ],
        0.06,
        { seg: 8 },
      ),
      stoff('gewebe', { farbe: '#3a3b40', farbe2: '#2a2b30' }),
    )
    .nimm(kugel(0.11, [0.9, 1, 1.05], 16), stoff('glatt', { farbe: '#d8ae8c' }), [0.42, 0.34, 0.86])
    .nimm(
      dreh(
        [
          [0, 0.1],
          [0.1, 0.06],
          [0.13, 0],
        ].reverse() as P2[],
        16,
      ),
      'schwarz',
      [0.42, 0.38, 0.86],
    );
  for (const s of [-1, 1])
    F.nimm(
      rohr(
        [
          [s * 1.45, 0.98, -0.9],
          [s * 0.98, 0.6, -0.5],
          [-0.5, 0.3, -0.3],
        ],
        0.016,
        { seg: 5 },
      ),
      'eisen',
    )
      .nimm(stab([s * 1.45, 0.02, -0.4], [s * 1.45, 0.98, -0.85], 0.014, 5), 'eisen')
      .nimm(stab([s * 1.45, SPALT, -0.4], [s * 1.45, 0.98, -0.85], 0.014, 5), 'eisen');
  FL.add(fb.fertig());
  const props = [-1, 1].map((s) => {
    const o = new Bau();
    for (const w of [0, 180])
      o.nimm(
        lege(
          verbinde([lege(kasten(0.17, 1.12, 0.028, 0.01, 'y'), [0, 0.62, 0], [0, 24, 0])]),
          [0, 0, 0],
          [0, 0, w],
        ),
        'holzHell',
      );
    o.nimm(kugel(0.06, [1, 1, 1], 10), 'holz');
    const q = o.fertig();
    q.position.set(s * 1.45, 0.98, -1.05);
    FL.add(q);
    return q;
  });
  g.add(FL);
  // Startschiene, Wilbur läuft nebenher, Schuppen-Kleinkram
  const SCH = new Platz(b, [FP[0], y(FP[0], FP[2]) - 0.02, FP[2]], -20);
  SCH.nimm(quader(0.12, 0.12, 5.4, 'z'), 'holz', [0, 0.1, -3.4]);
  for (let i = 0; i < 7; i++) SCH.nimm(quader(0.7, 0.06, 0.12, 'x'), 'holz', [0, 0.05, -1.0 - i * 0.8]);
  {
    const p = SCH.welt([6.6, 0, 0.4]);
    mensch([p[0], y(p[0], p[2]), p[2]], -20, {
      haltung: 'gehen',
      gewandfarbe: '#2f3036',
      hut: 'krempe',
      hutfarbe: '#33302c',
    });
    const k = SCH.welt([-7.0, 0, 2.6]);
    if (Math.hypot(k[0], k[2]) < r - 0.5)
      b.nimm(kiste(0.4, 0.3, 0.3), 'holzHell', [k[0], y(k[0], k[2]) + 0.15, k[2]]);
  }

  /* ---------------------------------------------------------------- Oppau: aufgeschnittener Druckreaktor, Dünger, Weizen, Granaten */
  const OP = new Platz(b, [11.4, y(11.4, 8.6), 8.4], -24);
  const HR = 6.4;
  OP.nimm(kasten(2.2, 0.36, 2.2, 0.04), beton, [0, 0.14, 0]);
  OP.nimm(
    dreh(
      [
        [0.34, 0],
        [0.62, 0],
        [0.62, HR],
        [0.34, HR],
        [0.34, 0],
      ],
      40,
      { von: 145 * GRAD, bis: 395 * GRAD },
    ),
    stoff('metall', { farbe: '#6f7a7e', farbe2: '#565f63', rau: 0.5, metall: 0.4, doppelseitig: true }),
    [0, 0.32, 0],
  );
  for (const w of [145, 35])
    OP.nimm(
      quader(0.28, HR, 0.03, 'y'),
      'stahl',
      [0.48 * Math.cos(w * GRAD), 0.32 + HR / 2, 0.48 * Math.sin(w * GRAD)],
      [0, -w, 0],
    );
  for (const yy of [0.32, HR + 0.32])
    OP.nimm(
      dreh(
        [
          [0.2, 0],
          [0.84, 0],
          [0.84, 0.3],
          [0.2, 0.3],
        ],
        40,
      ),
      eisen,
      [0, yy, 0],
    );
  for (const yy of [0.68, HR + 0.68])
    rundum(
      12,
      (w) =>
        void OP.nimm(zyl(0.06, 0.06, 0.16, 6), 'stahl', [
          0.73 * Math.cos(w * GRAD),
          yy,
          0.73 * Math.sin(w * GRAD),
        ]),
    );
  // Innen: Eisenkatalysator in Lagen, dazwischen die Wärmetauscherrohre
  const kat = stoff('stein', { farbe: '#8a3f2c', farbe2: '#5d2a1f', farbe3: '#b3634a', skala: 5 });
  for (let i = 0; i < 5; i++)
    OP.nimm(zyl(0.3, 0.3, 0.56, 26), kat, [0, 2.7 + i * 0.74, 0]).nimm(zyl(0.31, 0.31, 0.05, 26), 'messing', [
      0,
      2.38 + i * 0.74,
      0,
    ]);
  rundum(
    9,
    (w) =>
      void OP.nimm(
        stab(
          [0.2 * Math.cos(w * GRAD), 0.6, 0.2 * Math.sin(w * GRAD)],
          [0.2 * Math.cos(w * GRAD), 2.3, 0.2 * Math.sin(w * GRAD)],
          0.032,
          8,
        ),
        'kupferNeu',
      ),
  );
  OP.nimm(
    rohr(
      [
        [0, HR + 0.9, 0],
        [0, HR + 1.5, 0],
        [-0.9, HR + 1.6, 0],
        [-1.3, HR + 1.2, 0],
        [-1.35, 0.6, 0],
        [-1.35, 0.35, 0.8],
      ],
      0.1,
      { seg: 12, spannung: 0.2 },
    ),
    'stahl',
  ).nimm(
    rohr(
      [
        [0.8, 0.46, 0],
        [1.3, 0.5, -0.1],
        [1.5, 1.0, -0.2],
        [1.5, 3.2, -0.4],
        [1.4, 3.5, -1.6],
      ],
      0.1,
      { seg: 12, spannung: 0.2 },
    ),
    'stahl',
  );
  OP.nimm(lege(zyl(0.17, 0.17, 0.08, 24), [0, 0, 0], [90, 0, 0]), 'messing', [-1.35, 1.7, 0.14]).nimm(
    lege(zyl(0.14, 0.14, 0.085, 24), [0, 0, 0], [90, 0, 0]),
    'weiss',
    [-1.35, 1.7, 0.145],
  );
  mensch(OP.welt([-1.7, 0, 0.9]), -160, { haltung: 'zeigen', gewand: 'kittel', gewandfarbe: '#e6e2d6' });
  for (let i = 0; i < 6; i++)
    OP.nimm(
      sack(0.27),
      stoff('gewebe', { farbe: '#d8ceb6', farbe2: '#b7ab8e' }),
      [0.6 + (i % 3) * 0.55, 0.02 + (i > 2 ? 0.1 : 0), 1.7 - (i > 2 ? 0.5 : 0)],
      [0, i * 60, 0],
    );
  const granate = dreh(
    [
      [0, 0],
      [0.1, 0],
      [0.105, 0.34],
      [0.095, 0.5],
      [0.05, 0.66],
      [0, 0.72],
    ],
    18,
  );
  for (let i = 0; i < 12; i++)
    OP.nimm(
      granate.clone(),
      i % 4 ? stoff('metall', { farbe: '#5a604c', farbe2: '#474c3c', rau: 0.6, metall: 0.3 }) : 'messing',
      [-0.75 + (i % 4) * 0.24, 0.02, 1.75 + Math.floor(i / 4) * 0.24],
    );

  /* ---------------------------------------------------------------- Labortisch und Radio */
  const L = new Platz(b, [2.9, y(2.9, 9.2), 9.0], 6);
  tisch(L, [0, 0, 0], 2.3, 0.85, 0.86, 'holzHell');
  for (let i = 0; i < 9; i++)
    L.nimm(huelse(0.075, 0.08, 0.03), stoff('glas', { deckkraft: 0.4 }), [
      0.1 + (i % 3) * 0.19,
      0.885 + (i % 2) * 0.03,
      -0.2 + Math.floor(i / 3) * 0.19,
    ]).nimm(
      zyl(0.074, 0.074, 0.016, 22),
      stoff('glatt', { farbe: i % 3 ? '#d9b46a' : '#c99a4c', rau: 0.3 }),
      [0.1 + (i % 3) * 0.19, 0.88 + (i % 2) * 0.03, -0.2 + Math.floor(i / 3) * 0.19],
    );
  for (let i = 0; i < 4; i++)
    L.nimm(
      dreh(
        [
          [0, 0],
          [0.1, 0],
          [0.11, 0.05],
          [0.035, 0.2],
          [0.035, 0.28],
          [0.03, 0.28],
        ],
        20,
      ),
      stoff('glas', { deckkraft: 0.42 }),
      [0.75 + (i % 2) * 0.24, 0.87, -0.2 + Math.floor(i / 2) * 0.3],
    ).nimm(
      dreh(
        [
          [0, 0],
          [0.092, 0],
          [0.09, 0.07],
          [0, 0.08],
        ],
        18,
      ),
      stoff('glatt', { farbe: '#d8b04a' }),
      [0.75 + (i % 2) * 0.24, 0.88, -0.2 + Math.floor(i / 2) * 0.3],
    );
  L.nimm(kasten(0.16, 0.03, 0.22, 0.01), 'schwarz', [-0.75, 0.88, 0])
    .nimm(
      rohr(
        [
          [-0.75, 0.9, -0.08],
          [-0.75, 1.1, -0.1],
          [-0.75, 1.2, 0],
        ],
        0.02,
        { seg: 8 },
      ),
      'schwarz',
    )
    .nimm(stab([-0.75, 0.98, 0.03], [-0.75, 1.3, -0.07], 0.028, 12), 'messing');
  mensch(L.welt([-0.72, 0, -0.75]), L.dreh, {
    gewand: 'kittel',
    gewandfarbe: '#ece8de',
    haar: 'kurz',
    haltung: {
      huefte: [0, 0.84, 0],
      schulter: [0, 1.3, 0.12],
      kopf: [0, 0.18, 0.14],
      haende: [
        [0.14, 0.98, 0.5],
        [-0.14, 0.98, 0.5],
      ],
      fuesse: [
        [0.12, 0, 0],
        [-0.12, 0, 0.05],
      ],
    },
  });
  mensch(L.welt([0.55, 0, -0.8]), L.dreh - 6, { gewand: 'kittel', gewandfarbe: '#e4e6ea', haar: 'kurz' });
  // Die vergessene Schale, vergrößert: Um den Schimmel wächst nichts
  const schale = blatt(1.5, 1.5, 512, (c, w) => {
    c.clearRect(0, 0, w, w);
    const v = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * 0.48);
    v.addColorStop(0, '#d9b46a');
    v.addColorStop(1, '#b98d48');
    c.fillStyle = v;
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.48, 0, 7);
    c.fill();
    let k = 7;
    const zz = (): number => (k = (k * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const a = zz() * 6.283,
        d = Math.sqrt(zz()) * w * 0.44,
        x = w / 2 + Math.cos(a) * d,
        q = w / 2 + Math.sin(a) * d,
        s = Math.hypot(x - w * 0.34, q - w * 0.3);
      if (s < w * 0.24) continue;
      const R = (s < w * 0.31 ? 3 : 5) + zz() * 5;
      c.fillStyle = s < w * 0.31 ? 'rgba(250,244,220,.45)' : 'rgba(250,244,220,.94)';
      c.beginPath();
      c.arc(x, q, R, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 240; i++) {
      const a = zz() * 6.283,
        d = Math.sqrt(zz()) * w * 0.105;
      c.fillStyle = d > w * 0.085 ? 'rgba(236,238,226,.9)' : ['#6d8f7c', '#5b7d70', '#86a58f'][i % 3]!;
      c.beginPath();
      c.arc(w * 0.34 + Math.cos(a) * d, w * 0.3 + Math.sin(a) * d, 5 + zz() * 5, 0, 7);
      c.fill();
    }
    c.strokeStyle = '#eef0ea';
    c.lineWidth = w * 0.018;
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.482, 0, 7);
    c.stroke();
  });
  const sm = schale.material as THREE.MeshStandardMaterial;
  sm.transparent = true;
  sm.alphaTest = 0.4;
  b.dazu(schale, L.welt([0.95, 1.95, -0.7]), [0, L.dreh, 0]);
  L.nimm(
    lege(
      dreh(
        [
          [0.73, 0],
          [0.78, 0],
          [0.78, 0.08],
          [0.73, 0.08],
        ],
        50,
      ),
      [0, 0, 0],
      [90, 0, 0],
    ),
    'stahl',
    [0.95, 1.95, -0.76],
  )
    .nimm(stab([0.95, 0, -0.76], [0.95, 1.18, -0.76], 0.03, 8), 'stahl')
    .nimm(kasten(0.7, 0.05, 0.4, 0.02), 'stahl', [0.95, 0.03, -0.76]);
  // Radio mit offenen Röhren und Trichter
  const RA = new Platz(b, [6.9, y(6.9, 10.6), 10.4], -10);
  tisch(RA, [0, 0, 0], 1.6, 0.75, 0.76, 'holz');
  RA.nimm(kasten(1.1, 0.06, 0.42, 0.01), 'holzDunkel', [-0.1, 0.8, 0]).nimm(
    kasten(1.1, 0.36, 0.05, 0.01),
    'schwarz',
    [-0.1, 1.0, 0.22],
  );
  for (const x of [-0.42, -0.1, 0.22])
    RA.nimm(lege(zyl(0.075, 0.08, 0.04, 22), [0, 0, 0], [90, 0, 0]), 'messing', [x, 1.0, 0.26]);
  const roehre = stoff('glatt', { farbe: '#3a2f22', glut: '#ff9a3c', glutstaerke: 3.2 });
  for (const x of [-0.45, -0.1, 0.25])
    RA.nimm(zyl(0.055, 0.06, 0.08, 16), 'schwarz', [x, 0.87, -0.06])
      .nimm(
        dreh(
          [
            [0.05, 0],
            [0.105, 0.1],
            [0.105, 0.22],
            [0.05, 0.31],
            [0, 0.34],
          ],
          20,
        ),
        stoff('glas', { deckkraft: 0.3 }),
        [x, 0.91, -0.06],
      )
      .nimm(huelse(0.045, 0.05, 0.13), eisen, [x, 1.06, -0.06])
      .nimm(zyl(0.014, 0.014, 0.16, 8), roehre, [x, 1.06, -0.06]);
  RA.nimm(
    rohr(
      [
        [0.62, 0.78, 0],
        [0.62, 1.1, 0.02],
        [0.6, 1.4, -0.02],
        [0.52, 1.58, 0.14],
      ],
      (t) => 0.03 + 0.04 * t,
      { seg: 14 },
    ),
    'schwarz',
  ).nimm(
    lege(
      dreh(
        [
          [0.07, 0],
          [0.12, 0.12],
          [0.24, 0.26],
          [0.34, 0.32],
        ],
        30,
      ),
      [0, 0, 0],
      [68, -14, 0],
    ),
    stoff('glatt', { farbe: '#23262a', rau: 0.3, doppelseitig: true }),
    [0.5, 1.6, 0.14],
  );
  mensch(RA.welt([-0.95, 0, 0.9]), RA.dreh + 140, {
    haltung: 'hochsitz',
    gewand: 'kurz',
    gewandfarbe: '#7a4a5a',
    haar: 'knoten',
    schuhe: '#2f2523',
  });
  RA.nimm(kasten(0.5, 0.06, 0.46, 0.02), 'holz', [-0.95, 0.46, 0.9])
    .nimm(quader(0.05, 0.46, 0.4, 'y'), 'holz', [-1.15, 0.23, 0.9])
    .nimm(quader(0.05, 0.46, 0.4, 'y'), 'holz', [-0.75, 0.23, 0.9]);
  mensch(RA.welt([0.7, 0, 1.0]), RA.dreh + 200, { haltung: 'stehen', gewandfarbe: '#4f5d6b' });
  g.add(b.fertig());

  const n = u.stufe === 'niedrig' ? 260 : u.stufe === 'mittel' ? 700 : 1300;
  g.add(
    gras(
      gel.streuung(n, 7, (x, q) => q > 6.6 && duene(x, q) < 0.15 && Math.hypot(x - 11.4, q - 8.6) > 2.4),
      0.24,
      '#6f8442',
      '#a9ac62',
      { wind: 0.1 },
    ),
  );
  g.add(
    gras(
      gel.streuung(Math.round(n * 0.9), 9, (x, q) => q > 11.4 && x > 6.2 && x < 11 && q < 14),
      0.85,
      '#b99a44',
      '#e2c670',
      { wind: 0.14, breite: 0.03, halme: 10, neigung: 0.3 },
    ),
  );
  g.add(
    gras(
      gel.streuung(Math.round(n * 0.05), 19, (x, q) => q > 7 && duene(x, q) > 0.8 && Math.abs(x + 6) > 4.4),
      0.5,
      '#8d8f52',
      '#c9b878',
      { wind: 0.2 },
    ),
  );

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#79a9c8',
      horizont: '#e9e6da',
      boden: '#b9ab92',
      sonne: '#fff1d2',
      richtung: [0.6, 0.5, -0.6],
      staerke: 0.35,
    },
    sonne: { farbe: '#fff0d8', staerke: 3.0, richtung: [-0.5, 0.86, 0.66] },
    umgebung: 0.95,
    belichtung: 0.95,
    kamera: { azimut: 0.04, hoehe: 0.36, abstand: 23.8, ziel: [0, 2.9, 0.4] },
    punkte: {
      fliessband: [X0 + 2.4 * ABSTAND, 1.9, LZ],
      flugzeug: [FP[0], FP[1] + 2.1, FP[2]],
      'haber-bosch': OP.welt([0, 4.3, 0.6]),
      penicillin: L.welt([0.95, 2.1, -0.6]),
      elektronenroehre: RA.welt([-0.1, 1.25, 0]),
    },
    takt: (_dt, t) => {
      const T0 = 14,
        k = (t % T0) / T0,
        weg = k * ABSTAND;
      autos.forEach((a, i) => {
        if (i < 5) a.position.x = X0 + i * ABSTAND + weg;
        else {
          const s = weich(k * 1.02),
            p = fertigbahn.getPointAt(Math.min(1, s)),
            d = fertigbahn.getTangentAt(Math.min(1, s));
          a.position.set(p.x, HOCH, p.z);
          a.rotation.y = Math.atan2(-d.z, d.x);
          a.visible = k < 0.93;
        }
      });
      kettenglied.position.x = weg % 0.3;
      neu.forEach((o, i) => {
        const q = ZU[i]!,
          a = weich((k - 0.08) / 0.5),
          rest = 1 - a,
          x = X0 + i * ABSTAND + weg * a + q.v[0] * rest;
        // Das Teil verlässt das Regal, schwebt über das Band und setzt sich, während der Wagen weiterrollt
        const auf = Math.sin(Math.PI * a) * q.hoch,
          x1 = a >= 1 ? X0 + i * ABSTAND + weg : x;
        o.position.set(x1, HOCH + q.v[1] * rest + auf, LZ + q.v[2] * rest);
        const loesen = weich((k - 0.62) / 0.14),
          oben = 1.05 + q.v[1] * rest + auf,
          hy = oben + (SY - 0.5 - oben) * loesen;
        const kz = LZ + q.v[2] * rest,
          halt = q.haken && i !== 4;
        ketten[i]!.visible = halt;
        katzen[i]!.visible = q.haken;
        katzen[i]!.position.x = a >= 1 ? x1 - weg * weich((k - 0.78) / 0.2) : x1;
        ketten[i]!.position.z = loesen > 0 ? LZ : kz;
        spanne(
          ketten[i]!,
          a >= 1 ? katzen[i]!.position.x : x1,
          hy,
          a >= 1 ? katzen[i]!.position.x : x1,
          SY - 0.3,
          1,
        );
      });
      {
        const a = weich((k - 0.1) / 0.7);
        rahmenNeu.position.set(X0, HOCH + 0.1 * (1 - a) + Math.sin(Math.PI * a) * 1.2, LZ - 3.1 * (1 - a));
        rahmenNeu.visible = k > 0.1;
        katzen[5]!.position.x = X0;
        ketten[5]!.visible = rahmenNeu.visible;
        ketten[5]!.position.z = rahmenNeu.position.z;
        spanne(ketten[5]!, X0, rahmenNeu.position.y + 0.65, X0, SY - 0.3, 1);
      }
      magnete.forEach((o, i) => (o.position.x = MB.pos[0] - 4.6 + ((i * 1.15 + t * 0.12) % 10.35) - 0.4));
      wellen[0]!.rotation.x = t * 5;
      zeiger[1]!.rotation.z = -t * 0.35;
      zeiger[0]!.rotation.z = (-t * 0.35) / 12 - 1.1;
      props.forEach((o, i) => (o.rotation.z = t * 17 * (i ? 1 : -1)));
      FL.position.y = FP[1] + 0.16 * Math.sin(t * 0.7) + 0.05 * Math.sin(t * 1.9);
      FL.rotation.z = 0.035 * Math.sin(t * 0.9);
      FL.rotation.x = -6 * GRAD + 0.03 * Math.sin(t * 0.7 + 0.8);
    },
  };
};
export default bau;
