import { weich } from '../../core/zahlen.ts';
import * as THREE from 'three';
import { zufall } from '../../core/zufall.ts';
import { figur, type FigurWahl } from '../../three/figuren.ts';
import {
  Bau,
  blatt,
  dreh,
  huelse,
  kasten,
  kugel,
  lege,
  quader,
  rohr,
  unruhe,
  verbinde,
  zyl,
  type P2,
  type V3,
} from '../../three/kit.ts';
import { stab, sterne } from '../../three/landschaft.ts';
import { STEINE, steinNetz, zweiseitig } from '../../three/stein.ts';
import { neuerStoff, stoff } from '../../three/stoff.ts';
import type { Szenenbau } from '../welt.ts';
import { Platz, hocker, tisch } from './teile.ts';
import { telefonSchichten } from './telefon.ts';

/** Morgendämmerung in Hsinchu. Die Scheibe ist jetzt selbst ein Wafer, und vorn liegt der Stein vom Anfang. */
const bau: Szenenbau = () => {
  const g = new THREE.Group();
  const r = 22;
  const b = new Bau(),
    W = new Platz(b, [0, 0, 0]);
  // Boden: Silizium mit Feldern, deren Farbe aus Interferenz entsteht
  b.nimm(
    zyl(r - 0.3, r - 0.3, 0.1, 120),
    stoff('wafer', { farbe: '#59616b', skala: 1 / r, p: [8.5, 0.965, 0.34, 0.14], metall: 0.7 }),
    [0, -0.05, 0],
  );
  const kante = stoff('metall', { farbe: '#6a727c', farbe2: '#59616b', rau: 0.28, metall: 0.7 });
  b.nimm(
    dreh(
      [
        [r, -3],
        [r, -0.3],
        [r - 0.3, 0],
      ],
      140,
    ),
    kante,
  );

  const weiss = stoff('glatt', { farbe: '#e9ecec', rau: 0.45 }),
    wand = stoff('glatt', { farbe: '#d5dadb', rau: 0.7 }),
    grau = stoff('metall', { farbe: '#9aa3a8', farbe2: '#848d92', rau: 0.45, metall: 0.35 }),
    dunkel = stoff('glatt', { farbe: '#1a1d20', rau: 0.45 });
  const beton = stoff('beton', { farbe: '#a9aaa5', farbe2: '#92938e' }),
    gitter = stoff('raster', {
      farbe: '#cfd4d3',
      farbe2: '#c4cac9',
      farbe3: '#98a09f',
      p: [0.6, 0.6, 0.02, 0],
    });
  const licht = stoff('glatt', { farbe: '#fff', glut: '#f4f8ff', glutstaerke: 2.2 }),
    gelb = stoff('glatt', { farbe: '#fff', glut: '#ffd75e', glutstaerke: 2.2 });
  let zahl = 0;
  const HAUT = ['#e3c09c', '#d2a57e', '#c08e66', '#8a5f43'];
  const mensch = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] =>
    figur(b, p, d, {
      farbe: HAUT[zahl++ % 4]!,
      gewand: 'hose',
      gewandfarbe: ['#3f5a6e', '#6b5a4a', '#5a6b52'][zahl % 3]!,
      haltung: 'stehen',
      groesse: 1.7,
      ...w,
    });
  /** Reinraumanzug: weiß bis über den Kopf, frei bleiben nur die Augen */
  const rein = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] => {
    const o = figur(b, p, d, {
      farbe: '#f0f2f2',
      gewand: 'hose',
      gewandfarbe: '#eef1f1',
      haar: null,
      schuhe: '#e6e9e9',
      groesse: 1.7,
      haltung: 'arbeiten',
      ...w,
    });
    const h = typeof w.haltung === 'object' ? w.haltung : null,
      kz = h
        ? h.schulter[2] + 0.035
        : w.haltung === 'stehen' || w.haltung === 'zeigen' || w.haltung === 'gehen'
          ? 0.05
          : 0.135,
      ky = h
        ? h.schulter[1] + 0.235
        : w.haltung === 'stehen' || w.haltung === 'zeigen'
          ? 1.655
          : w.haltung === 'gehen'
            ? 1.635
            : 1.595;
    const P = new Platz(b, p, d);
    P.nimm(kugel(0.128, [0.92, 1.1, 0.98], 14), weiss, [0, ky + 0.012, kz - 0.014])
      .nimm(kasten(0.17, 0.055, 0.05, 0.02), stoff('glatt', { farbe: '#4a3a30', rau: 0.2 }), [
        0,
        ky + 0.02,
        kz + 0.1,
      ])
      .nimm(
        rohr(
          [
            [0, ky - 0.2, kz - 0.02],
            [0, ky - 0.06, kz - 0.01],
          ],
          0.09,
          { seg: 10 },
        ),
        weiss,
      );
    return o;
  };

  /* ---------------------------------------------------------------- Die Fabrik, von vorn aufgeschnitten */
  const FB = 20,
    FT = 8.4,
    U = 2.7,
    FH = 5.1,
    F = new Platz(b, [0, 0, -9.3]);
  F.nimm(quader(FB, 0.12, FT, 'x'), beton, [0, 0.06, 0]).nimm(quader(FB, U - 0.1, 0.25, 'y'), beton, [
    0,
    U / 2,
    -FT / 2,
  ]);
  F.nimm(quader(FB, 0.22, FT, 'x'), gitter, [0, U, 0]).nimm(quader(FB, FH, 0.2, 'y'), wand, [
    0,
    U + FH / 2,
    -FT / 2,
  ]);
  for (const s of [-1, 1])
    F.nimm(quader(0.28, U + FH, FT + 0.2, 'y'), wand, [s * (FB / 2 + 0.1), (U + FH) / 2, 0]);
  F.nimm(quader(FB + 0.9, 0.5, FT + 0.7, 'x'), weiss, [0, U + FH + 0.25, -0.1]).nimm(
    quader(FB + 0.92, 0.1, FT + 0.72, 'x'),
    grau,
    [0, U + FH + 0.02, -0.1],
  );
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 2; k++)
      F.nimm(kasten(1.7, 0.7, 1.5, 0.05), grau, [-7.9 + i * 3.15, U + FH + 0.85, -2.2 + k * 2.9]).nimm(
        huelse(0.42, 0.5, 0.16),
        dunkel,
        [-7.9 + i * 3.15, U + FH + 1.28, -2.2 + k * 2.9],
      );
  for (let i = 0; i < 7; i++)
    F.nimm(quader(0.26, U - 0.1, 0.26, 'y'), beton, [-9 + i * 3, U / 2, 3.4]).nimm(
      quader(0.26, U - 0.1, 0.26, 'y'),
      beton,
      [-9 + i * 3, U / 2, -0.4],
    );
  // Leuchtbänder: Bei der Lithografie ist das Licht gelb, damit der Lack nichts abbekommt
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 3; k++)
      F.nimm(kasten(2.7, 0.05, 0.16, 0.01), i > 1 && i < 5 ? gelb : licht, [
        -8.2 + i * 3.28,
        U + FH - 0.06,
        -2.9 + k * 2.4,
      ]);
  // Unterbau: Pumpen, Rohre, der Laser für die Zinntropfen
  for (let i = 0; i < 5; i++)
    F.nimm(
      lege(zyl(0.42, 0.42, 1.2, 22), [0, 0, 0], [0, 0, 90]),
      stoff('metall', { farbe: '#4f7486', farbe2: '#3e6070', rau: 0.5, metall: 0.3 }),
      [-8.2 + i * 1.7, 0.66, 1.6],
    ).nimm(kasten(0.6, 0.5, 0.7, 0.04), grau, [-8.0 + i * 1.7, 0.35, 0.3]);
  for (const [y, m] of [
    [2.2, 'kupferNeu'],
    [1.95, 'stahl'],
    [1.7, 'messing'],
  ] as const)
    F.nimm(lege(zyl(0.07, 0.07, FB - 0.4, 10), [0, 0, 0], [0, 0, 90]), m, [0, y, -1.6 + y]);
  F.nimm(kasten(5.6, 1.5, 1.7, 0.06), weiss, [3.6, 0.9, 1.4]).nimm(
    kasten(5.7, 0.16, 1.74, 0.03),
    stoff('glatt', { farbe: '#b8442f', rau: 0.5 }),
    [3.6, 1.2, 1.4],
  );
  for (let i = 0; i < 4; i++) F.nimm(kasten(0.9, 0.7, 0.03, 0.02), dunkel, [1.6 + i * 1.32, 0.75, 2.26]);

  /* ---------------------------------------------------------------- Belichter mit extremem Ultraviolett, Gehäuse offen */
  const E = new Platz(b, [-0.6, U + 0.11, -8.6]);
  const EB = 10.4,
    EH = 3.25,
    ET = 2.7;
  E.nimm(quader(EB, EH, 0.1, 'y'), weiss, [0, EH / 2, -ET / 2])
    .nimm(quader(EB, 0.16, ET, 'x'), weiss, [0, EH, 0])
    .nimm(quader(EB, 0.2, ET, 'x'), grau, [0, 0.1, 0]);
  for (const s of [-1, 1]) E.nimm(kasten(0.14, EH, ET, 0.02), weiss, [s * EB * 0.5, EH / 2, 0]);
  E.nimm(kasten(0.1, EH - 0.2, ET - 0.2, 0.01), grau, [-1.6, EH / 2, -0.1]).nimm(
    kasten(EB, 0.34, 0.08, 0.02),
    stoff('glatt', { farbe: '#22405c', rau: 0.4 }),
    [0, EH - 0.12, ET / 2 + 0.02],
  );
  E.nimm(quader(EB - 0.3, EH - 0.4, 0.03, 'y'), stoff('glatt', { farbe: '#22272c', rau: 0.6, metall: 0.2 }), [
    0,
    EH / 2,
    -ET / 2 + 0.08,
  ]);
  const spiegel = stoff('metall', {
    farbe: '#dfe6ee',
    farbe2: '#c8d0da',
    rau: 0.08,
    metall: 0.8,
    doppelseitig: true,
  });
  const Zv = 0.1;
  // Quelle: Tropfen, Laser, Sammelspiegel
  const QP: V3 = [-3.5, 1.45, Zv];
  E.nimm(
    lege(
      dreh(
        [
          [0.12, 0],
          [0.5, 0.07],
          [0.85, 0.24],
          [1.08, 0.46],
        ],
        40,
      ),
      [0, 0, 0],
      [0, 0, -58],
    ),
    spiegel,
    [-4.35, 0.92, Zv],
  );
  E.nimm(kasten(0.4, 0.5, 0.5, 0.05), grau, [-3.5, 2.95, Zv])
    .nimm(zyl(0.05, 0.03, 0.4, 10), 'stahl', [-3.5, 2.55, Zv])
    .nimm(
      dreh(
        [
          [0.12, 0],
          [0.24, 0.3],
          [0.24, 0.34],
          [0.08, 0.02],
        ],
        18,
      ),
      'stahl',
      [-3.5, 0.22, Zv],
    );
  E.nimm(
    rohr(
      [
        [-4.9, 0.1, Zv],
        [-4.9, 0.55, Zv],
        [-4.72, 0.68, Zv],
      ],
      0.14,
      { seg: 10 },
    ),
    'stahl',
  );
  const optik: [V3, number, number][] = [
    [[-0.7, 2.6, Zv], 0.5, 200],
    [[-1.0, 0.9, Zv], 0.42, 20],
    [[1.3, 1.95, Zv], 0.36, -170],
    [[0.4, 1.35, Zv], 0.3, 10],
    [[2.05, 2.1, Zv], 0.42, 172],
    [[1.4, 0.95, Zv], 0.32, 6],
    [[2.7, 1.25, Zv], 0.4, -8],
    [[2.35, 2.3, Zv], 0.46, 184],
  ];
  for (const [p, R, w] of optik)
    E.nimm(
      lege(
        dreh(
          [
            [0, 0],
            [R * 0.6, 0.02],
            [R, 0.07],
            [R, 0.16],
            [0, 0.16],
          ]
            .map(([x, y]): P2 => [x!, -y!])
            .reverse(),
          30,
        ),
        [0, 0, 0],
        [0, 0, w],
      ),
      spiegel,
      p,
    );
  // Maske oben, Wafertisch unten
  E.nimm(kasten(1.5, 0.18, 0.9, 0.03), grau, [1.0, 3.0, Zv]).nimm(
    kasten(0.8, 0.05, 0.6, 0.01),
    stoff('chip', { p: [30, 0, 0, 0] }),
    [1.0, 2.88, Zv],
  );
  E.nimm(kasten(3.4, 0.16, 1.9, 0.02), stoff('stein', { farbe: '#3a3d42', farbe2: '#2d3034' }), [
    2.9,
    0.28,
    Zv,
  ]);
  const waferstoff = stoff('wafer', { p: [9, 0.93, 0, 0] });
  const tischchen = E.teil(
    'wafertisch',
    (o) =>
      void o
        .nimm(kasten(1.25, 0.14, 1.25, 0.03), grau, [0, 0, 0])
        .nimm(zyl(0.52, 0.52, 0.02, 48), waferstoff, [0, 0.085, 0]),
    [2.9, 0.44, Zv],
  );
  const strahlstoff = neuerStoff('glatt', { farbe: '#2a1a44', glut: '#a98bff', glutstaerke: 2.6 }),
    laserstoff = stoff('glatt', { farbe: '#3a0f0a', glut: '#ff5a3a', glutstaerke: 2.4 });
  const weglicht: V3[] = [
    QP,
    [-3.95, 0.98, Zv],
    [-1.75, 2.05, Zv],
    [-0.7, 2.56, Zv],
    [-1.0, 0.95, Zv],
    [1.0, 2.84, Zv],
    [1.3, 1.9, Zv],
    [0.4, 1.4, Zv],
    [2.05, 2.06, Zv],
    [1.4, 1.0, Zv],
    [2.7, 1.3, Zv],
    [2.35, 2.26, Zv],
    [2.9, 0.56, Zv],
  ];
  E.nimm(
    verbinde(weglicht.slice(1).map((p, i) => stab(weglicht[i]!, p, i < 2 ? 0.045 : 0.03, 6))),
    strahlstoff,
  ).nimm(stab([-4.72, 0.68, Zv], QP, 0.02, 6), laserstoff);
  F.nimm(stab([-5.5, 1.5, 0.8], [-5.5, U + 0.4, 0.8], 0.14, 12), 'stahl').nimm(
    rohr(
      [
        [1.0, 1.9, 0.9],
        [-1, 2.1, 0.9],
        [-4.6, 2.1, 0.85],
        [-5.5, 2.0, 0.8],
      ],
      0.12,
      { seg: 10, spannung: 0.3 },
    ),
    'stahl',
  );
  const tropfen = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    stoff('glatt', { farbe: '#e8edf2', glut: '#ffffff', glutstaerke: 0.7, rau: 0.1, metall: 0.5 }),
    9,
  );
  tropfen.frustumCulled = false;
  g.add(tropfen);
  const blitz = new THREE.PointLight('#b79bff', 3, 0, 2);
  blitz.position.set(...E.welt([QP[0], QP[1], QP[2] + 0.4]));
  g.add(blitz);
  const funke = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#efe6ff', toneMapped: false }),
  );
  funke.position.set(...E.welt(QP));
  g.add(funke);
  // Bedienpult, Menschen, weitere Anlagen
  E.nimm(kasten(0.8, 1.3, 0.12, 0.02), weiss, [4.3, 1.0, ET / 2 + 0.06]).nimm(
    quader(0.62, 0.42, 0.02, 'y'),
    stoff('glatt', { farbe: '#10222c', glut: '#8fd8ff', glutstaerke: 1.1 }),
    [4.3, 1.35, ET / 2 + 0.14],
  );
  rein(F.welt([3.9, U + 0.11, 2.9]), 190, {});
  rein(F.welt([-3.2, U + 0.11, 2.95]), 172, { haltung: 'zeigen' });
  rein(F.welt([-7.9, U + 0.11, 1.8]), 40, { haltung: 'gehen' });
  for (const [x, z, bb] of [
    [-7.8, -2.4, 2.8],
    [7.4, -2.3, 3.2],
  ] as const) {
    F.nimm(kasten(bb, 2.6, 2.4, 0.06), weiss, [x, U + 1.42, z]).nimm(
      kasten(bb + 0.02, 0.24, 2.42, 0.04),
      stoff('glatt', { farbe: '#22405c', rau: 0.4 }),
      [x, U + 2.4, z],
    );
    for (const s of [-1, 1])
      F.nimm(kasten(0.62, 0.5, 0.4, 0.04), stoff('glas', { farbe: '#e08a3a', deckkraft: 0.6 }), [
        x + s * 0.6,
        U + 1.4,
        z + 1.35,
      ]).nimm(kasten(0.72, 0.08, 0.5, 0.01), grau, [x + s * 0.6, U + 1.12, z + 1.35]);
  }
  rein(F.welt([7.2, U + 0.11, 0.6]), 178, {});
  // Schienenbahn unter der Decke: Behälter mit je 25 Scheiben
  const bahn = (s: number): [number, number, number] => {
    const L = 15.4,
      R = 1.05,
      um = 2 * L + 2 * Math.PI * R,
      q = ((s % um) + um) % um;
    if (q < L) return [-L / 2 + q, R, 0];
    if (q < L + Math.PI * R) {
      const a = (q - L) / R;
      return [L / 2 + R * Math.sin(a), R * Math.cos(a), a];
    }
    if (q < 2 * L + Math.PI * R) return [L / 2 - (q - L - Math.PI * R), -R, Math.PI];
    const a = (q - 2 * L - Math.PI * R) / R;
    return [-L / 2 - R * Math.sin(a), -R * Math.cos(a), Math.PI + a];
  };
  const BY = U + FH - 0.62,
    BZ = 1.7;
  F.nimm(
    rohr(
      Array.from({ length: 72 }, (_, i): V3 => {
        const [x, z] = bahn((i / 72) * 37.4);
        return [x, BY, BZ + z];
      }),
      0.06,
      { seg: 6, stuecke: 220, zu: true },
    ),
    grau,
  );
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1])
      F.nimm(stab([-7 + i * 2, BY, BZ + s * 1.05], [-7 + i * 2, U + FH, BZ + s * 1.05], 0.02, 4), grau);
  const scheibchen = Array.from({ length: 9 }, (_, i) =>
    lege(zyl(0.17, 0.17, 0.008, 20), [0, -0.52 + i * 0.036, 0]),
  );
  const gondeln = Array.from({ length: 6 }, (_, i) =>
    F.teil(
      'gondel',
      (o) =>
        void o
          .nimm(kasten(0.72, 0.24, 0.42, 0.05), weiss, [0, -0.1, 0])
          .nimm(
            kasten(0.5, 0.42, 0.44, 0.05),
            stoff('glas', { farbe: '#e08a3a', deckkraft: 0.5 }),
            [0, -0.42, 0],
          )
          .nimm(verbinde(scheibchen.map((q) => q.clone())), 'stahl'),
      [i, BY, BZ],
    ),
  );

  /* ---------------------------------------------------------------- Rechenhalle: eine Maschine errät das nächste Wort */
  const R = new Platz(b, [-15.6, 0, -3.4], 42);
  R.nimm(quader(7.6, 0.16, 4.6, 'x'), gitter, [0, 0.08, 0])
    .nimm(quader(7.6, 3.6, 0.18, 'y'), wand, [0, 1.8, -2.3])
    .nimm(quader(0.18, 3.6, 4.6, 'y'), wand, [-3.8, 1.8, 0])
    .nimm(quader(7.8, 0.22, 1.6, 'x'), weiss, [0, 3.7, -1.6]);
  const rechner = blatt(
    0.94,
    2.3,
    160,
    (c, w, h) => {
      const q = zufall(17);
      c.fillStyle = '#0c0e10';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const y = ((i + 0.08) / 9) * h,
          hh = (h / 9) * 0.84;
        c.fillStyle = '#1c2023';
        c.fillRect(w * 0.05, y, w * 0.9, hh);
        c.fillStyle = '#c9a85a';
        for (let k = 0; k < 8; k++) c.fillRect(w * (0.09 + k * 0.105), y + hh * 0.2, w * 0.075, hh * 0.34);
        for (let k = 0; k < 11; k++) {
          c.fillStyle = q() > 0.3 ? '#8fe8ff' : '#1f3a44';
          c.fillRect(w * (0.1 + k * 0.075), y + hh * 0.74, w * 0.03, hh * 0.1);
        }
      }
    },
    { leuchtend: 0.9, rau: 0.5 },
  );
  for (let i = 0; i < 6; i++) {
    const x = -2.9 + i * 1.02;
    R.nimm(kasten(0.98, 2.4, 1.1, 0.02), dunkel, [x, 1.36, -1.5]);
    b.dazu(rechner.clone(), R.welt([x, 1.36, -0.94]), [0, R.dreh, 0]);
    for (const [s, m] of [
      [-0.22, 'kupferNeu'],
      [0.22, 'stahl'],
    ] as const)
      R.nimm(
        rohr(
          [
            [x + s, 2.55, -1.3],
            [x + s, 2.95, -1.3],
            [x + s, 3.1, -1.7],
          ],
          0.05,
          { seg: 6 },
        ),
        m,
      );
  }
  R.nimm(lege(zyl(0.09, 0.09, 6.4, 10), [0, 0, 0], [0, 0, 90]), 'kupferNeu', [-0.4, 3.12, -1.72]).nimm(
    lege(zyl(0.09, 0.09, 6.4, 10), [0, 0, 0], [0, 0, 90]),
    'stahl',
    [-0.4, 3.34, -1.72],
  );
  mensch(R.welt([2.6, 0.16, 0.9]), R.dreh + 215, { haltung: 'stehen' });
  // Tafel: der Satz wächst Wort für Wort, darunter die Kandidaten (Werte frei gewählt)
  const SATZ: [string, [string, number][]][] = [
    [
      'Am',
      [
        ['Am', 38],
        ['Ein', 21],
        ['Die', 17],
      ],
    ],
    [
      'Anfang',
      [
        ['Anfang', 44],
        ['Abend', 19],
        ['Ende', 12],
      ],
    ],
    [
      'war',
      [
        ['war', 57],
        ['stand', 18],
        ['lag', 6],
      ],
    ],
    [
      'ein',
      [
        ['das', 33],
        ['ein', 29],
        ['der', 16],
      ],
    ],
    [
      'Stein.',
      [
        ['Wort.', 24],
        ['Stein.', 18],
        ['Funke.', 7],
      ],
    ],
    [
      'Dann',
      [
        ['Dann', 31],
        ['Er', 22],
        ['Und', 14],
      ],
    ],
    [
      'kam',
      [
        ['kam', 42],
        ['fiel', 13],
        ['begann', 11],
      ],
    ],
    [
      'jemand',
      [
        ['ein', 26],
        ['jemand', 20],
        ['die', 15],
      ],
    ],
    [
      'und',
      [
        ['und', 63],
        ['vorbei', 9],
        ['mit', 8],
      ],
    ],
    [
      'schlug',
      [
        ['nahm', 27],
        ['schlug', 23],
        ['hob', 19],
      ],
    ],
    [
      'zu.',
      [
        ['zu.', 58],
        ['ihn', 21],
        ['zurück.', 5],
      ],
    ],
  ];
  const tafel = blatt(6.6, 3.3, 768, () => undefined, { farbe: '#10151a', leuchtend: 0.95, rau: 0.4 });
  const tafelbild = (tafel.material as THREE.MeshStandardMaterial).map as THREE.CanvasTexture,
    tc = (tafelbild.image as HTMLCanvasElement).getContext('2d')!;
  const zeichne = (n: number): void => {
    const w = 768,
      h = 384;
    tc.fillStyle = '#10151a';
    tc.fillRect(0, 0, w, h);
    tc.textAlign = 'left';
    tc.font = "600 46px 'Geologica Variable', Arial, sans-serif";
    let x = 34,
      y = 70;
    for (let i = 0; i < n; i++) {
      const t = SATZ[i]![0],
        l = tc.measureText(`${t} `).width;
      if (x + l > w - 30) {
        x = 34;
        y += 56;
      }
      tc.fillStyle = '#eef2f0';
      tc.fillText(t, x, y);
      x += l;
    }
    tc.fillStyle = '#eef2f0';
    if (x > w - 90) {
      x = 34;
      y += 56;
    }
    tc.fillRect(x, y + 6, 58, 6);
    const wahl = SATZ[n]?.[1];
    if (wahl)
      wahl.forEach(([t, p], i) => {
        const yy = 214 + i * 56,
          an = t === SATZ[n]![0];
        tc.fillStyle = an ? '#eef2f0' : '#5d6a70';
        tc.fillRect(250, yy - 27, p * 6.2, 30);
        tc.font = `${an ? 700 : 400} 34px 'Geologica Variable', Arial, sans-serif`;
        tc.fillStyle = an ? '#ffffff' : '#9fb0b5';
        tc.fillText(t, 34, yy);
        tc.fillText(`${p} %`, 262 + p * 6.2, yy);
      });
    tafelbild.needsUpdate = true;
  };
  zeichne(3);
  tafel.castShadow = false;
  b.dazu(tafel, R.welt([0.2, 5.9, -0.6]), [-4, 24, 0]);

  /* ---------------------------------------------------------------- Genlabor: Schere aus Bakterien */
  const L = new Platz(b, [15.6, 0, -3.2], -40);
  L.nimm(quader(7.2, 0.16, 4.6, 'x'), gitter, [0, 0.08, 0])
    .nimm(quader(7.2, 3.4, 0.18, 'y'), wand, [0, 1.7, -2.3])
    .nimm(quader(0.18, 3.4, 4.6, 'y'), wand, [3.6, 1.7, 0]);
  tisch(L, [0.9, 0.16, -1.2], 4.4, 1.2, 0.9, weiss);
  for (let i = 0; i < 12; i++)
    L.nimm(
      zyl(0.05, 0.03, 0.2, 8),
      stoff('glas', { farbe: ['#9fd6c0', '#e2c06a', '#d58a86'][i % 3]!, deckkraft: 0.75 }),
      [0.2 + (i % 6) * 0.14, 1.18, -1.3 + Math.floor(i / 6) * 0.16],
    );
  L.nimm(kasten(0.95, 0.08, 0.42, 0.01), stoff('glatt', { farbe: '#4b7fa6', rau: 0.6 }), [0.55, 1.1, -1.22])
    .nimm(kasten(0.7, 0.75, 0.6, 0.06), weiss, [2.3, 1.43, -1.35])
    .nimm(
      quader(0.42, 0.26, 0.02, 'y'),
      stoff('glatt', { farbe: '#0f1d22', glut: '#9dffd0', glutstaerke: 0.9 }),
      [2.3, 1.56, -1.03],
    );
  L.nimm(kasten(1.0, 0.06, 0.34, 0.02), weiss, [0.6, 2.4, -2.05]).nimm(
    kasten(2.2, 0.05, 0.14, 0.01),
    licht,
    [1.2, 3.3, -2.1],
  );
  mensch(L.welt([0.5, 0.16, -0.1]), L.dreh + 182, {
    gewand: 'kittel',
    gewandfarbe: '#eef0ee',
    haar: 'knoten',
    haarfarbe: '#1b1512',
  });
  mensch(L.welt([2.4, 0.16, 0.2]), L.dreh + 200, {
    gewand: 'kittel',
    gewandfarbe: '#eef0ee',
    haltung: 'zeigen',
    haar: 'lang',
    haarfarbe: '#5a3d24',
  });
  hocker(L, [-1.9, 0.16, -1.4], 0.6, grau);
  // Doppelhelix, der Länge nach in zwei Hälften geteilt, damit der Schnitt sichtbar wird
  const D = new Platz(b, L.welt([-2.3, 0.16, 1.1]), 0),
    HX = 7.4,
    DR = 0.78,
    GANG = 2.5,
    BASEN = ['#c9a24a', '#4f8f7a', '#a8524a', '#4b6fa6'];
  const strangpunkt = (y: number, s: number, R0 = DR): V3 => {
    const a = (y / GANG) * Math.PI * 2 + s;
    return [R0 * Math.cos(a), y, R0 * Math.sin(a)];
  };
  const haelfte = (y0: number, y1: number): THREE.Group =>
    D.teil(
      'helix',
      (o) => {
        for (const s of [0, 2.3])
          o.nimm(
            rohr(
              Array.from({ length: 28 }, (_, i) => strangpunkt(y0 + ((y1 - y0) * i) / 27, s)),
              0.1,
              { seg: 8, stuecke: 90 },
            ),
            s
              ? stoff('glatt', { farbe: '#c9d2d6', rau: 0.3 })
              : stoff('glatt', { farbe: '#8b98a0', rau: 0.3 }),
          );
        let k = Math.round(y0 * 4);
        for (let y = y0 + 0.13; y < y1 - 0.05; y += 0.25) {
          const A = strangpunkt(y, 0, DR * 0.94),
            B = strangpunkt(y, 2.3, DR * 0.94),
            m: V3 = [(A[0] + B[0]) / 2, y, (A[2] + B[2]) / 2],
            f = (k++ * 7) % 4;
          o.nimm(stab(A, m, 0.05, 6), stoff('glatt', { farbe: BASEN[f]!, rau: 0.5 })).nimm(
            stab(m, B, 0.05, 6),
            stoff('glatt', { farbe: BASEN[(f + 2) % 4]!, rau: 0.5 }),
          );
        }
      },
      [0, 0.3, 0],
    );
  const SCHNITT = 3.9,
    unten = haelfte(0, SCHNITT),
    oben = haelfte(SCHNITT, HX);
  D.nimm(
    dreh(
      [
        [0, 0],
        [1.1, 0],
        [1.1, 0.12],
        [0.95, 0.2],
        [0, 0.2],
      ],
      40,
    ),
    dunkel,
  );
  const cas = D.teil(
    'cas',
    (o) => {
      const eiweiss = stoff('kunststoff', { farbe: '#7fa6b8', deckkraft: 0.62, rau: 0.45 });
      o.nimm(unruhe(kugel(0.95, [1.05, 0.85, 1], 34), 0.09, 3.4, 5), eiweiss, [-0.72, 0.42, 0.1]).nimm(
        unruhe(kugel(0.82, [1.1, 0.75, 1], 34), 0.09, 3.6, 9),
        eiweiss,
        [0.62, -0.42, -0.1],
      );
      o.nimm(
        rohr(
          Array.from({ length: 26 }, (_, i): V3 => {
            const a = i * 0.62,
              R0 = 0.42 + 0.03 * i;
            return [-0.2 + R0 * Math.cos(a) * 0.9, 0.95 - i * 0.055, 0.55 + 0.36 * Math.sin(a)];
          }),
          0.055,
          { seg: 7, stuecke: 110 },
        ),
        stoff('glatt', { farbe: '#e07a2e', rau: 0.4 }),
      );
    },
    [0, 5, 0],
  );

  /* ---------------------------------------------------------------- Solarfeld */
  const zelle = stoff('raster', {
    farbe: '#26355e',
    farbe2: '#1d2a50',
    farbe3: '#a3afc6',
    rau: 0.22,
    metall: 0.35,
    p: [0.65, 0.5, 0.02, 0],
  });
  const S = new Platz(b, [-9.6, 0, 9.0], 24);
  for (let q = 0; q < 3; q++)
    for (let i = 0; i < 3; i++) {
      const x = -4.6 + i * 4.3 + (q === 2 ? 1.6 : 0),
        z = -3.4 + q * 3.5,
        p = S.welt([x, 0, z]);
      if (Math.hypot(p[0], p[2]) > r - 2.4) continue;
      S.nimm(kasten(4.0, 0.07, 2.1, 0.01), 'aluminium', [x, 1.28, z], [28, 0, 0]).nimm(
        kasten(3.9, 0.02, 2.0, 0.004),
        zelle,
        [x, 1.32, z + 0.02],
        [28, 0, 0],
      );
      for (const k of [0, 1])
        S.nimm(kasten(0.05, 0.03, 2.0, 0.004), 'aluminium', [x - 0.65 + k * 1.3, 1.33, z + 0.02], [28, 0, 0]);
      for (const s of [-1, 1])
        S.nimm(stab([x + s * 1.5, 0, z - 0.6], [x + s * 1.5, 1.55, z - 0.62], 0.045, 6), 'stahl').nimm(
          stab([x + s * 1.5, 0, z + 0.6], [x + s * 1.5, 0.92, z + 0.66], 0.045, 6),
          'stahl',
        );
    }
  const [ha] = mensch(S.welt([4.6, 0, 0.6]), 24 - 100, {
    haltung: 'arbeiten',
    hut: 'helm',
    hutfarbe: '#e9c34a',
  });
  b.nimm(stab(ha, [ha[0] - 0.9, 1.5, ha[2] + 0.5], 0.02, 5), 'aluminium');

  /* ---------------------------------------------------------------- Smartphone in Schichten, dreißigfach vergrößert */
  const T = new THREE.Group();
  T.position.set(9.4, 4.0, 8.2);
  T.rotation.set(-0.1, -0.52, 0.0);
  g.add(T);
  const lagen = telefonSchichten();
  for (const l of lagen) T.add(l.o);
  W.nimm(
    dreh(
      [
        [0, 0],
        [1.25, 0],
        [1.25, 0.12],
        [1.1, 0.2],
        [0, 0.2],
      ],
      48,
    ),
    dunkel,
    [9.4, 0, 8.2],
  ).nimm(stab([9.4, 0.1, 8.2], [9.4, 1.35, 8.2], 0.05, 8), grau);
  mensch([6.6, 0, 10.6], 145, {
    haltung: {
      huefte: [0, 0.92, 0],
      schulter: [0, 1.42, 0],
      kopf: [0, 0.22, 0.07],
      haende: [
        [0.1, 1.2, 0.34],
        [-0.1, 1.18, 0.34],
      ],
      fuesse: [
        [0.1, 0, 0.1],
        [-0.1, 0, -0.1],
      ],
    },
    gewandfarbe: '#7a4a5a',
    haar: 'lang',
  });

  /* ---------------------------------------------------------------- Dasselbe Element: Faustkeil aus Feuerstein, so groß wie das Smartphone */
  const FK: V3 = [1.1, 0, 12.4];
  W.nimm(
    dreh(
      [
        [0, 0],
        [1.25, 0],
        [1.25, 0.12],
        [1.1, 0.2],
        [0, 0.2],
      ],
      48,
    ),
    dunkel,
    FK,
  ).nimm(stab([FK[0], 0.1, FK[2]], [FK[0], 1.2, FK[2]], 0.05, 8), grau);
  for (const s of [-1, 1])
    W.nimm(
      rohr(
        [
          [FK[0], 1.0, FK[2]],
          [FK[0] + s * 0.5, 1.0, FK[2] + 0.3],
          [FK[0] + s * 0.72, 1.45, FK[2] + 0.44],
        ],
        0.04,
        { seg: 6 },
      ),
      grau,
    ).nimm(
      rohr(
        [
          [FK[0], 1.0, FK[2]],
          [FK[0] + s * 0.4, 1.0, FK[2] - 0.34],
          [FK[0] + s * 0.6, 1.5, FK[2] - 0.5],
        ],
        0.04,
        { seg: 6 },
      ),
      grau,
    );
  const keil = steinNetz(zweiseitig(7, { schlaege: 9, retusche: 26, dicke: 0.32 }), STEINE.feuerstein, 58);
  keil.scale.setScalar(1.75);
  keil.position.set(FK[0], 3.05, FK[2]);
  keil.rotation.set(-0.06, 0.12, 0.05);
  g.add(keil);
  mensch([3.9, 0, 13.9], -150, {
    haltung: {
      huefte: [0, 0.92, 0],
      schulter: [0, 1.42, -0.02],
      kopf: [0, 0.235, 0.0],
      haende: [
        [0.2, 0.86, 0.06],
        [-0.2, 0.86, 0.06],
      ],
      fuesse: [
        [0.11, 0, 0.05],
        [-0.11, 0, -0.05],
      ],
    },
    gewandfarbe: '#8a7443',
    haar: 'kurz',
  });
  g.add(b.fertig());

  for (const [p, f, s] of [
    [F.welt([-6.6, U + 4.2, 2.2]), '#eef4ff', 13],
    [F.welt([1.4, U + 4.0, 2.6]), '#ffd978', 15],
    [F.welt([7.6, U + 4.2, 2.2]), '#eef4ff', 12],
    [L.welt([0.8, 2.9, 0.6]), '#eef4ff', 6],
    [R.welt([0, 3.2, 1.6]), '#cfeaff', 6],
  ] as const) {
    const l = new THREE.PointLight(f, s, 0, 1.9);
    l.position.set(p[0], p[1], p[2]);
    g.add(l);
  }

  const M = new THREE.Matrix4(),
    casort: V3 = [0, 0, 0];
  let wort = -1;
  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#3f5674',
      horizont: '#e9b79a',
      boden: '#7d8794',
      sonne: '#ffd9ae',
      richtung: [-0.3, 0.02, -0.95],
      staerke: 0.4,
    },
    sonne: { farbe: '#ffe2c6', staerke: 1.9, richtung: [-0.55, 0.62, 0.62] },
    umgebung: 0.75,
    belichtung: 1.0,
    sterne: sterne(90, 120, 3),
    kamera: { azimut: 0.02, hoehe: 0.36, abstand: 24, ziel: [0, 2.4, 0] },
    punkte: {
      smartphone: [9.4, 5.2, 9.2],
      euv: E.welt([-0.7, 2.4, 1.2]),
      sprachmodell: R.welt([0.2, 6.4, -0.4]),
      crispr: casort,
      'pv-skalierung': S.welt([-0.3, 1.7, 0.2]),
    },
    takt: (_dt, t) => {
      gondeln.forEach((o, i) => {
        const [x, z, a] = bahn(t * 1.5 + i * 6.23);
        o.position.set(...F.welt([x, BY, BZ + z]));
        o.rotation.y = a;
      });
      // Zinntropfen, stark verlangsamt: Trifft der Laser einen Tropfen, blitzt das Plasma auf
      const schritt = 0.18,
        f = (t * 3) % 1;
      for (let i = 0; i < 9; i++) {
        const y = 2.33 - (i + f) * schritt,
          k = y > QP[1] ? 1 : 0.0001;
        tropfen.setMatrixAt(i, M.makeScale(k, k, k).setPosition(...E.welt([QP[0], y, QP[2]])));
      }
      tropfen.instanceMatrix.needsUpdate = true;
      const puls = Math.exp(-((f + 0.12) % 1) * 5);
      blitz.intensity = 1 + 9 * puls;
      funke.scale.setScalar(0.35 + 1.0 * puls);
      strahlstoff.emissiveIntensity = 0.9 + 2.6 * puls;
      // Der Wafertisch fährt Feld für Feld ab
      const feld = Math.floor(t * 1.4),
        an = weich(((t * 1.4) % 1) * 2.4),
        ort = (n: number): [number, number] => {
          const q = Math.floor(n / 5) % 5,
            k = n % 5;
          return [((q % 2 ? 4 - k : k) - 2) * 0.17, (q - 2) * 0.17];
        };
      const [ax, az] = ort(feld),
        [bx, bz] = ort(feld + 1);
      tischchen.position.set(...E.welt([2.9 + ax + (bx - ax) * an, 0.44, Zv + az + (bz - az) * an]));
      // Schicht um Schicht
      const zug = 0.5 - 0.5 * Math.cos(t * 0.32),
        k = 0.16 + 0.84 * weich(zug * 1.35);
      for (const { o, z } of lagen) o.position.z = (z - 1) * k * 0.92;
      T.rotation.y = -0.52 + 0.1 * Math.sin(t * 0.21);
      // Cas9 gleitet, liest, schneidet
      const p = (t + 4) % 18,
        h = 0.3,
        ziel = SCHNITT + h;
      const y =
        p < 6
          ? 7.0 - (7.0 - ziel) * weich(p / 6) - 0.12 * Math.sin(p * 9) * (1 - weich(p / 6))
          : p < 13
            ? ziel
            : ziel + (7.0 - ziel) * weich((p - 13) / 4);
      cas.position.set(...D.welt([0, y, 0]));
      cas.rotation.y = -((y - h) / GANG) * Math.PI * 2 + 1.2;
      const auf = weich((p - 7.5) / 1.2) * (1 - weich((p - 15.5) / 1.6));
      oben.position.y = D.pos[1] + h + 0.42 * auf;
      oben.rotation.y = 0.22 * auf;
      unten.rotation.y = -0.1 * auf;
      D.welt([0, y + 0.3, 1.1]).forEach((q, i) => (casort[i] = q));
      const w = Math.min(SATZ.length, Math.floor((t / 1.35) % (SATZ.length + 3)));
      if (w !== wort) {
        wort = w;
        zeichne(w);
      }
    },
  };
};
export default bau;
