import * as THREE from 'three';
import { zufall } from '../../core/zufall.ts';
import { figur, type FigurWahl } from '../../three/figuren.ts';
import {
  Bau,
  GRAD,
  blatt,
  dreh,
  extr,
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
import { Gelaende, randStoff, stab, stufe } from '../../three/landschaft.ts';
import { stoff } from '../../three/stoff.ts';
import type { Szenenbau } from '../welt.ts';
import { Platz, fenster, leiter, streifen, tisch } from './teile.ts';

type Tafel = 'akk' | 'mul' | 'fkt' | 'takt' | 'rohr';

/** Februar 1946, Moore School: ENIAC als Hufeisen, sechs Frauen stecken das Programm um. Vorn die Zukunft in groß. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 9;
  const gel = new Gelaende(
    r,
    (x, z) =>
      -0.12 + 0.12 * Math.sin(x * 1.3) * Math.cos(z * 1.1) * stufe(6.4, 7.6, Math.max(Math.abs(x) - 0.9, -z)),
  );
  g.add(gel.flaeche(stoff('schnee', { farbe: '#e6ebef', farbe2: '#cfd9e2' }), () => 0, 60));
  g.add(gel.rand(randStoff('#8f8578', '#6a635b', '#4b6a78'), 1.215));

  const b = new Bau(),
    z = zufall(46),
    W = new Platz(b, [0, 0, 0]);
  const back = stoff('mauer', {
    farbe: '#96513f',
    farbe2: '#743d30',
    farbe3: '#b9a68f',
    p: [0.24, 0.08, 0.012, 0],
  });
  const putz = stoff('lehm', {
    farbe: '#b9c2ae',
    farbe2: '#a8b29d',
    farbe3: '#c8d0be',
    skala: 0.6,
    relief: 0.12,
  });
  const lino = stoff('dielen', { farbe: '#8b7355', farbe2: '#776246', p: [0.13, 0, 0.004, 0] });
  const lack = stoff('glatt', { farbe: '#23272a', rau: 0.55, metall: 0.15 }),
    grau = stoff('metall', { farbe: '#6a7276', farbe2: '#565d61', rau: 0.55, metall: 0.3 });
  const HAUT = ['#e0bb9a', '#d8ae8c', '#e6c6a8', '#cfa283'],
    KLEID = ['#7d3b4a', '#3f5f74', '#8a7443', '#4f6b52', '#6a4a72', '#a3563c'];
  let zahl = 0;
  const mensch = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] => {
    zahl++;
    return figur(b, p, d, {
      farbe: HAUT[zahl % 4]!,
      gewand: 'kurz',
      gewandfarbe: KLEID[zahl % 6]!,
      haltung: 'arbeiten',
      groesse: 1.62 + (zahl % 3) * 0.04,
      haar: zahl % 2 ? 'lang' : 'knoten',
      haarfarbe: ['#2a1e17', '#4a3322', '#6b4a2c', '#1b1512'][zahl % 4]!,
      schuhe: '#3a2a24',
      ...w,
    });
  };

  /* ---------------------------------------------------------------- Raum */
  const RX = 7.35,
    RZ = -6.15,
    WH = 3.5;
  b.nimm(streifen(r + 0.01, { winkel: 90, von: -RX, bis: RX, unten: -0.14, oben: 0, ende: [-r, -RZ] }), lino);
  W.nimm(quader(RX * 2 + 0.5, WH, 0.16, 'y'), putz, [0, WH / 2, RZ + 0.02]).nimm(
    quader(RX * 2 + 0.7, WH + 0.1, 0.24, 'y'),
    back,
    [0, WH / 2, RZ - 0.18],
  );
  const SL = 7.6;
  for (const s of [-1, 1]) {
    W.nimm(quader(0.16, WH, SL, 'y'), putz, [s * RX, WH / 2, RZ + SL / 2]).nimm(
      quader(0.24, WH + 0.1, SL + 0.3, 'y'),
      back,
      [s * (RX + 0.2), WH / 2, RZ + SL / 2 - 0.12],
    );
    W.nimm(kasten(0.52, 0.12, SL + 0.4, 0.03), stoff('schnee', { farbe: '#eef2f5', farbe2: '#d7e0e8' }), [
      s * (RX + 0.12),
      WH + 0.08,
      RZ + SL / 2 - 0.1,
    ]);
  }
  W.nimm(kasten(RX * 2 + 0.8, 0.12, 0.52, 0.03), stoff('schnee', { farbe: '#eef2f5', farbe2: '#d7e0e8' }), [
    0,
    WH + 0.08,
    RZ - 0.1,
  ]);
  // Fensterbänder über den Schränken, davor Lampen an einer Schiene
  const tag = stoff('glatt', { farbe: '#c3d3dc', glut: '#dfeaf2', glutstaerke: 0.7, rau: 0.2 });
  for (let i = 0; i < 6; i++)
    fenster(W, [-5.2 + i * 2.08, 3.0, RZ + 0.12], 1.5, 0.72, { glas: tag, sprossen: [4, 2] });
  const leuchte = stoff('glatt', { farbe: '#f4ecd8', glut: '#ffe6b8', glutstaerke: 2.2 });
  for (const x of [-4.2, 0, 4.2])
    W.nimm(stab([x, WH + 0.1, -3.4], [x, 3.2, -3.4], 0.016, 6), 'messing')
      .nimm(kugel(0.24, [1, 0.88, 1], 22), leuchte, [x, 3.02, -3.4])
      .nimm(zyl(0.1, 0.1, 0.06, 18), 'messing', [x, 3.22, -3.4])
      .nimm(stab([x, WH + 0.1, -3.4], [x, WH + 0.1, RZ], 0.03, 6), grau);

  /* ---------------------------------------------------------------- ENIAC: vierzig Schränke im Hufeisen */
  const PB = 0.6,
    PH = 2.45,
    PT = 0.75;
  const zaehler: { P: Platz; x: number }[] = [];
  const front = (n: number, typ: (i: number) => Tafel): THREE.Mesh =>
    blatt(
      n * PB,
      PH,
      Math.min(2048, n * 170),
      (c, w, h) => {
        const s = w / n,
          m = s / PB;
        c.fillStyle = '#1b1e20';
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < n; i++) {
          const X = (a: number): number => i * s + a * m,
            Y = (a: number): number => (PH - a) * m,
            t = typ(i);
          c.fillStyle = i % 2 ? '#24282a' : '#202426';
          c.fillRect(X(0.012), Y(PH - 0.02), s - 0.024 * m, h - 0.06 * m);
          c.fillStyle = '#b9b7ab';
          c.fillRect(X(0.17), Y(2.36), 0.26 * m, 0.05 * m);
          const knopf = (x: number, y: number, R: number, a: number): void => {
            c.fillStyle = '#4c5154';
            c.beginPath();
            c.arc(X(x), Y(y), R * m * 1.5, 0, 7);
            c.fill();
            c.fillStyle = '#0c0d0e';
            c.beginPath();
            c.arc(X(x), Y(y), R * m, 0, 7);
            c.fill();
            c.strokeStyle = '#e8e4d6';
            c.lineWidth = Math.max(1, R * m * 0.3);
            c.beginPath();
            c.moveTo(X(x), Y(y));
            c.lineTo(X(x) + Math.sin(a) * R * m, Y(y) - Math.cos(a) * R * m);
            c.stroke();
          };
          if (t === 'akk') {
            c.fillStyle = '#0a0b0c';
            c.fillRect(X(0.045), Y(2.28), 0.51 * m, 0.54 * m);
            c.fillStyle = '#3c2a1e';
            for (let a = 0; a < 10; a++)
              for (let q = 0; q < 10; q++) {
                c.beginPath();
                c.arc(X(0.084 + a * 0.048), Y(1.79 + q * 0.05), 0.011 * m, 0, 7);
                c.fill();
              }
            for (let q = 0; q < 3; q++)
              for (let a = 0; a < 4; a++)
                knopf(0.12 + a * 0.12, 1.58 - q * 0.15, 0.03, ((a * 2.3 + q * 1.7 + i) % 5) - 2.5);
          } else if (t === 'mul')
            for (let q = 0; q < 8; q++)
              for (let a = 0; a < 6; a++)
                knopf(0.09 + a * 0.084, 2.2 - q * 0.13, 0.021, ((a * 1.9 + q * 2.7 + i) % 5) - 2.5);
          else if (t === 'takt') {
            for (const [x, y] of [
              [0.17, 2.05],
              [0.43, 2.05],
              [0.17, 1.78],
              [0.43, 1.78],
            ] as const) {
              c.fillStyle = '#d9d5c6';
              c.beginPath();
              c.arc(X(x), Y(y), 0.09 * m, 0, 7);
              c.fill();
              c.strokeStyle = '#1c1c1c';
              c.lineWidth = 2;
              c.beginPath();
              c.moveTo(X(x), Y(y - 0.03));
              c.lineTo(X(x + 0.04), Y(y + 0.055));
              c.stroke();
            }
            for (let q = 0; q < 2; q++)
              for (let a = 0; a < 5; a++) knopf(0.1 + a * 0.1, 1.55 - q * 0.14, 0.025, a - 2);
          } else
            for (let q = 0; q < 16; q++)
              for (let a = 0; a < 9; a++) knopf(0.07 + a * 0.058, 2.2 - q * 0.066, 0.013, (a + q) % 4);
          // Buchsenreihen und Leitungsschienen
          for (let q = 0; q < 5; q++) {
            c.fillStyle = q % 2 ? '#14171a' : '#4c5154';
            c.fillRect(X(0.02), Y(1.02 - q * 0.17), s - 0.04 * m, 0.06 * m);
            c.fillStyle = '#c9a25a';
            for (let a = 0; a < 9; a++) {
              c.beginPath();
              c.arc(X(0.06 + a * 0.06), Y(0.99 - q * 0.17), 0.009 * m, 0, 7);
              c.fill();
            }
          }
        }
      },
      { rau: 0.5 },
    );
  const reihe = (P: Platz, n: number, typ: (i: number) => Tafel): void => {
    P.nimm(kasten(n * PB, PH, PT, 0.02), lack, [0, PH / 2, -PT / 2 - 0.01]).nimm(
      kasten(n * PB, 0.16, 0.5, 0.02),
      grau,
      [0, PH + 0.14, -PT / 2],
    );
    b.dazu(front(n, typ), P.welt([0, PH / 2, 0.004]), [0, P.dreh, 0]);
    const kabel = [
      stoff('gummi', { farbe: '#2f2a28' }),
      stoff('gummi', { farbe: '#6d5a42' }),
      stoff('gummi', { farbe: '#7d8488' }),
      stoff('gummi', { farbe: '#7a3b32' }),
    ];
    for (let i = 0; i < n; i++) {
      const x = -((n - 1) / 2) * PB + i * PB;
      if (typ(i) === 'akk') zaehler.push({ P, x });
      const m = u.stufe === 'niedrig' ? 1 : 3;
      for (let k = 0; k < m; k++) {
        const x0 = x + (z() - 0.5) * 0.5,
          x1 = x0 + (z() - 0.4) * 1.5,
          y0 = 0.99 - Math.floor(z() * 3) * 0.17,
          y1 = 0.99 - Math.floor(z() * 5) * 0.17,
          d = 0.1 + z() * 0.16;
        if (Math.abs(x1) > (n * PB) / 2 - 0.05) continue;
        P.nimm(
          rohr(
            [
              [x0, y0, 0],
              [x0 + 0.02, y0 - 0.03, d * 0.8],
              [(x0 + x1) / 2, Math.min(y0, y1) - 0.2 - z() * 0.2, d],
              [x1, y1 - 0.03, d * 0.8],
              [x1, y1, 0],
            ],
            0.011,
            { seg: 5, stuecke: 14 },
          ),
          kabel[(i + k) % 4]!,
        );
      }
    }
  };
  const hinten: Tafel[] = [
    'akk',
    'akk',
    'mul',
    'mul',
    'mul',
    'akk',
    'akk',
    'akk',
    'akk',
    'akk',
    'akk',
    'fkt',
    'fkt',
    'akk',
    'akk',
    'akk',
  ];
  const links: Tafel[] = ['akk', 'akk', 'akk', 'akk', 'mul', 'mul', 'akk', 'akk', 'fkt', 'takt', 'takt'];
  const A = new Platz(b, [0, 0, -5.15]),
    B = new Platz(b, [-6.35, 0, -1.55], 90),
    C = new Platz(b, [6.35, 0, -1.55], -90);
  reihe(A, 16, (i) => hinten[i]!);
  reihe(B, 11, (i) => links[10 - i]!);
  reihe(C, 11, (i) => links[i]!);
  // Schrank ohne Rückwand am Ende der rechten Reihe: dahinter glühen die Röhren
  const O = new Platz(b, [6.15, 0, 2.75], -64);
  O.nimm(
    verbinde([
      lege(quader(0.05, PH, 0.6, 'y'), [-0.62, PH / 2, -0.25]),
      lege(quader(0.05, PH, 0.6, 'y'), [0.62, PH / 2, -0.25]),
      lege(quader(1.29, 0.06, 0.6, 'x'), [0, PH, -0.25]),
      lege(quader(1.29, 0.1, 0.6, 'x'), [0, 0.05, -0.25]),
      lege(quader(1.29, PH, 0.04, 'y'), [0, PH / 2, -0.52]),
    ]),
    lack,
  );
  const glueh = stoff('glatt', { farbe: '#5a3a22', glut: '#ff8a32', glutstaerke: 2.4 }),
    glas = stoff('glas', { deckkraft: 0.26 });
  const kolben: ReturnType<typeof dreh>[] = [],
    faeden: ReturnType<typeof dreh>[] = [],
    sockel: ReturnType<typeof dreh>[] = [];
  for (let q = 0; q < 10; q++)
    for (let k = 0; k < 8; k++) {
      const x = -0.52 + k * 0.149,
        yy = 0.24 + q * 0.225;
      kolben.push(
        lege(
          dreh(
            [
              [0.036, 0],
              [0.042, 0.03],
              [0.042, 0.1],
              [0.02, 0.13],
              [0, 0.135],
            ],
            10,
          ),
          [x, yy + 0.04, -0.1],
        ),
      );
      faeden.push(lege(zyl(0.012, 0.012, 0.075, 6), [x, yy + 0.09, -0.1]));
      sockel.push(lege(zyl(0.04, 0.04, 0.045, 10), [x, yy + 0.02, -0.1]));
    }
  O.nimm(verbinde(sockel), 'schwarz').nimm(verbinde(faeden), glueh).nimm(verbinde(kolben), glas);
  for (let q = 0; q < 10; q++) O.nimm(quader(1.2, 0.02, 0.2, 'x'), grau, [0, 0.24 + q * 0.225, -0.14]);
  // Glimmlampen: Je Stelle leuchtet eine von zehn, wie in den Ringzählern
  const lampen = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.021, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#ff9a4a', toneMapped: false }),
    zaehler.length * 10,
  );
  lampen.frustumCulled = false;
  const werte = zaehler.map((_, i) => 1234567 * (i * 7 + 3) + i * i * 991),
    M = new THREE.Matrix4();
  const zeige = (): void => {
    zaehler.forEach(({ P, x }, i) => {
      let v = werte[i]!;
      for (let k = 0; k < 10; k++) {
        const d = v % 10;
        v = Math.floor(v / 10);
        lampen.setMatrixAt(
          i * 10 + k,
          M.makeTranslation(...P.welt([x - PB / 2 + 0.084 + (9 - k) * 0.048, 1.79 + d * 0.05, 0.012])),
        );
      }
    });
    lampen.instanceMatrix.needsUpdate = true;
  };
  zeige();
  g.add(lampen);

  /* ---------------------------------------------------------------- Funktionstafeln auf Rollen, Kartengeräte */
  const drehschalter = blatt(1.7, 1.45, 768, (c, w, h) => {
    c.fillStyle = '#2a2e30';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i++)
      for (let k = 0; k < 20; k++) {
        const x = ((i + 0.7) / 28.4) * w,
          y = ((k + 0.7) / 20.4) * h,
          a = ((i * 7 + k * 13) % 10) * 0.6;
        c.fillStyle = '#0b0c0d';
        c.beginPath();
        c.arc(x, y, 9.5, 0, 7);
        c.fill();
        c.strokeStyle = '#d8d4c4';
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.sin(a) * 8.5, y - Math.cos(a) * 8.5);
        c.stroke();
      }
  });
  for (const [x, q, d] of [
    [-3.5, -1.7, 32],
    [-4.2, 0.9, 58],
  ] as const) {
    const T = new Platz(b, [x, 0, q], d);
    T.nimm(kasten(1.8, 1.56, 0.3, 0.02), lack, [0, 1.16, -0.16]).nimm(
      kasten(1.84, 0.07, 0.62, 0.01),
      grau,
      [0, 0.33, -0.15],
    );
    for (const [a, c] of [
      [-0.8, 0.1],
      [0.8, 0.1],
      [-0.8, -0.4],
      [0.8, -0.4],
    ] as const)
      T.nimm(stab([a, 0.1, c], [a, 0.34, c], 0.022), 'stahl').nimm(
        lege(zyl(0.05, 0.05, 0.04, 14), [0, 0, 0], [0, 0, 90]),
        'gummi',
        [a, 0.05, c],
      );
    b.dazu(drehschalter.clone(), T.welt([0, 1.16, 0.002]), [0, d, 0]);
  }
  const KG = new Platz(b, [3.9, 0, -2.6], -34);
  KG.nimm(kasten(1.5, 0.95, 0.75, 0.05), grau, [0, 0.62, 0])
    .nimm(kasten(1.3, 0.2, 0.6, 0.04), lack, [0, 1.2, 0])
    .nimm(kasten(0.24, 0.34, 0.2, 0.01), 'papier', [-0.45, 1.46, 0])
    .nimm(kasten(0.24, 0.2, 0.2, 0.01), 'papier', [0.4, 1.4, 0]);
  for (const x of [-0.6, 0.6]) KG.nimm(kasten(0.1, 0.18, 0.6, 0.01), lack, [x, 0.09, 0]);

  /* ---------------------------------------------------------------- Sechs Frauen */
  const steck = (P: Platz, x: number, hoch: number, d = 0): void => {
    const p = P.welt([x, 0, 0.62]);
    const [h1] = mensch(p, P.dreh + 180 + d, {
      haltung: {
        huefte: [0, 0.86, -0.02],
        schulter: [0, 1.3, 0.06],
        haende: [
          [0.12, hoch, 0.52],
          [-0.16, 1.0, 0.36],
        ],
        fuesse: [
          [0.1, 0, 0],
          [-0.1, 0, -0.08],
        ],
      },
    });
    b.nimm(
      rohr(
        [h1, [h1[0], h1[1] - 0.32, h1[2]], P.welt([x + 0.5, 0.7, 0.3]), P.welt([x + 0.8, 0.65, 0.02])],
        0.013,
        { seg: 5 },
      ),
      stoff('gummi', { farbe: '#6d5a42' }),
    );
  };
  steck(A, -2.4, 1.0, 8);
  steck(A, 1.9, 1.5, -10);
  steck(B, 0.6, 1.02);
  steck(C, -1.2, 1.48);
  {
    const T = new Platz(b, [-3.5, 0, -1.7], 32);
    mensch(T.welt([0.45, 0, 0.62]), 32 + 180, {
      haltung: {
        huefte: [0, 0.86, -0.02],
        schulter: [0, 1.32, 0.05],
        haende: [
          [0.14, 1.5, 0.48],
          [-0.14, 1.2, 0.46],
        ],
        fuesse: [
          [0.1, 0, 0],
          [-0.1, 0, -0.06],
        ],
      },
    });
  }
  mensch([1.0, 0, -0.9], -18, { haltung: 'stehen' });
  mensch(KG.welt([-0.5, 0, 0.85]), -34 + 180, { gewand: 'hose', gewandfarbe: '#4b4f5c', haar: 'kurz' });
  leiter(b, A.welt([3.6, 0, 0.75]), A.welt([3.6, 2.7, 0.12]), 0.4);

  /* ---------------------------------------------------------------- Programmiersprache: Ausdruck auf Endlospapier */
  const D = new Platz(b, [1.5, 0, 1.3], 0);
  D.nimm(
    kasten(1.35, 0.75, 0.8, 0.05),
    stoff('glatt', { farbe: '#4f6b78', rau: 0.45, metall: 0.15 }),
    [0, 0.56, 0],
  )
    .nimm(kasten(1.35, 0.28, 0.55, 0.06), stoff('glatt', { farbe: '#c9cbc4', rau: 0.45 }), [0, 1.05, -0.1])
    .nimm(lege(zyl(0.09, 0.09, 1.2, 18), [0, 0, 0], [0, 0, 90]), 'gummi', [0, 1.2, 0.16]);
  for (const x of [-0.55, 0.55]) D.nimm(kasten(0.1, 0.2, 0.7, 0.01), lack, [x, 0.1, 0]);
  const listing = blatt(1.05, 4.4, 512, (c, w, h) => {
    c.fillStyle = '#efece0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(120,170,140,.26)';
    for (let i = 0; i < 48; i += 2) c.fillRect(w * 0.07, (i / 48) * h, w * 0.86, h / 48);
    c.fillStyle = '#4a4a44';
    for (let i = 0; i < 88; i++)
      for (const x of [0.035, 0.965]) {
        c.beginPath();
        c.arc(x * w, ((i + 0.5) / 88) * h, 5, 0, 7);
        c.fill();
      }
    c.fillStyle = '#23262a';
    c.font = '600 31px "Courier New", monospace';
    const zeilen = [
      'C  SUMME DER ZAHLEN',
      'C  VON 1 BIS 100',
      '      ISUM = 0',
      '      DO 10 I = 1, 100',
      '   10 ISUM = ISUM + I',
      '      PRINT 20, ISUM',
      '   20 FORMAT (I6)',
      '      STOP',
      '',
      '  5050',
      '',
    ];
    for (let i = 0; i < 48; i++)
      c.fillText(zeilen[i % zeilen.length]!, w * 0.1, ((i + 0.74) / 48) * h, w * 0.84);
  });
  {
    // Das Papier fällt aus dem Drucker, legt sich in Falten und läuft über den Boden nach vorn
    const bahn = new THREE.CatmullRomCurve3(
      [
        [1.24, 0.12],
        [1.27, 0.32],
        [0.95, 0.46],
        [0.35, 0.5],
        [0.04, 0.66],
        [0.03, 1.1],
        [0.13, 1.5],
        [0.03, 1.95],
        [0.1, 2.35],
        [0.02, 2.8],
        [0.02, 3.4],
      ].map(([yy, q]) => new THREE.Vector3(0, yy, q)),
      false,
      'catmullrom',
      0.5,
    );
    const geo = new THREE.PlaneGeometry(1.05, 1, 1, 90),
      pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const p = bahn.getPointAt(Math.min(1, Math.max(0, 0.5 - pos.getY(i))));
      pos.setXYZ(i, pos.getX(i), p.y, p.z);
    }
    geo.computeVertexNormals();
    listing.geometry = geo;
    (listing.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    b.dazu(listing, D.pos);
  }
  mensch(D.welt([-1.1, 0, 1.5]), 70, { haltung: 'zeigen', gewandfarbe: '#2f4a63' });
  mensch(D.welt([1.15, 0, 0.9]), -110, {
    haltung: 'stehen',
    gewand: 'hose',
    gewandfarbe: '#5a5648',
    haar: 'kurz',
  });

  /* ---------------------------------------------------------------- Drei Sockel mit vergrößerten Stücken */
  const sockelP = (x: number, q: number, d: number, bb: number, hh = 0.62): Platz => {
    const P = new Platz(b, [x, 0, q], d);
    P.nimm(kasten(bb, hh, 0.95, 0.02), stoff('glatt', { farbe: '#2b3136', rau: 0.7 }), [0, hh / 2, 0]);
    return new Platz(b, P.welt([0, hh, 0]), d);
  };
  // Der erste Transistor: Goldfolie auf einem Kunststoffkeil drückt auf Germanium
  const TR = sockelP(-4.5, 4.6, 26, 1.25),
    klar = stoff('kunststoff', { farbe: '#dfe4df', deckkraft: 0.72 });
  TR.nimm(kasten(1.0, 0.07, 0.7, 0.01), 'messing', [0, 0.035, 0]).nimm(
    kasten(0.6, 0.13, 0.42, 0.01),
    stoff('metall', { farbe: '#8f979e', farbe2: '#6f777e', rau: 0.3, metall: 0.6 }),
    [0, 0.14, 0],
  );
  TR.nimm(
    extr(
      [
        [-0.36, 0.62],
        [0.36, 0.62],
        [0.02, 0],
        [-0.02, 0],
      ],
      0.2,
      { fase: 0.008 },
    ),
    klar,
    [0, 0.22, 0],
  );
  for (const s of [-1, 1])
    TR.nimm(lege(kasten(0.72, 0.014, 0.22, 0.004), [0, 0, 0], [0, 0, s * 61.3]), 'gold', [
      s * 0.197,
      0.53,
      0,
    ]).nimm(
      rohr(
        [
          [s * 0.35, 0.8, 0],
          [s * 0.45, 0.9, 0.04],
          [s * 0.47, 0.5, 0.1],
          [s * 0.46, 0.08, 0.2],
        ],
        0.012,
        { seg: 6 },
      ),
      'gold',
    );
  TR.nimm(kasten(0.08, 1.12, 0.12, 0.01), 'messing', [-0.46, 0.6, -0.28])
    .nimm(kasten(0.6, 0.07, 0.12, 0.01), 'messing', [-0.2, 1.13, -0.28])
    .nimm(
      rohr(
        [
          [0.02, 1.13, -0.28],
          [0.06, 1.14, -0.1],
          [0.0, 1.1, 0.02],
          [-0.07, 1.02, 0],
          [0.07, 0.98, 0],
          [-0.05, 0.93, 0],
          [0.0, 0.86, 0],
        ],
        0.014,
        { seg: 6 },
      ),
      'stahl',
    );
  // Kilbys Schaltkreis: ein Germaniumstab auf Glas, fliegende Drähte
  const IC = sockelP(-1.5, 6.0, 8, 1.35, 0.5);
  const ip = new Platz(b, IC.welt([0, 0.3, 0]), 8);
  ip.nimm(
    kasten(1.15, 0.03, 0.72, 0.004),
    stoff('glas', { farbe: '#bcd6d2', deckkraft: 0.42 }),
    [0, 0, 0],
    [34, 0, 0],
  ).nimm(
    kasten(0.72, 0.05, 0.17, 0.01),
    stoff('metall', { farbe: '#7f878d', farbe2: '#5f676d', rau: 0.35, metall: 0.55 }),
    [0, 0.05, 0.02],
    [34, 0, 0],
  );
  for (const x of [-0.45, 0.45]) ip.nimm(quader(0.05, 0.4, 0.05, 'y'), 'stahl', [x, -0.2, -0.1]);
  for (const [x, w] of [
    [-0.42, 0.16],
    [0.42, 0.16],
    [0.05, 0.12],
  ] as const)
    ip.nimm(kasten(w, 0.03, 0.12, 0.004), 'aluminium', [x, 0.1 - 0.02, x === 0.05 ? -0.14 : 0.0], [34, 0, 0]);
  for (const [x0, x1, hh] of [
    [-0.42, -0.2, 0.2],
    [-0.12, 0.05, 0.26],
    [0.14, 0.42, 0.22],
    [-0.3, 0.2, 0.32],
  ] as const)
    ip.nimm(
      rohr(
        [
          [x0, 0.09, 0.0],
          [(x0 + x1) / 2, 0.09 + hh, 0.04],
          [x1, 0.09, 0.02],
        ],
        0.0085,
        { seg: 5 },
      ),
      'gold',
    );
  for (const x of [-0.25, 0.1]) ip.nimm(kugel(0.05, [1.3, 0.7, 1], 12), 'schwarz', [x, 0.09, 0.02]);
  // Solarbatterie der Bell Labs: Licht dreht ein Spielzeugriesenrad
  const SO = sockelP(4.7, 4.6, -26, 1.75);
  SO.nimm(kasten(0.66, 0.05, 0.86, 0.01), 'aluminium', [-0.48, 0.36, 0], [0, 0, -34]);
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 2; k++)
      SO.nimm(
        kasten(0.27, 0.012, 0.11, 0.004),
        stoff('glatt', { farbe: '#28324e', rau: 0.16, metall: 0.4 }),
        [-0.48 + (k - 0.5) * 0.24, 0.392 - (k - 0.5) * 0.162, -0.34 + i * 0.136],
        [0, 0, -34],
      );
  SO.nimm(stab([-0.72, 0, 0.3], [-0.72, 0.5, 0.3], 0.018), 'stahl').nimm(
    stab([-0.72, 0, -0.3], [-0.72, 0.5, -0.3], 0.018),
    'stahl',
  );
  SO.nimm(
    rohr(
      [
        [-0.2, 0.15, 0.2],
        [0.0, 0.03, 0.24],
        [0.2, 0.03, 0.18],
        [0.36, 0.1, 0.06],
      ],
      0.01,
      { seg: 5 },
    ),
    stoff('gummi', { farbe: '#7a2f28' }),
  ).nimm(kasten(0.2, 0.12, 0.2, 0.01), lack, [0.42, 0.06, 0]);
  for (const q of [-0.12, 0.12])
    SO.nimm(stab([0.24, 0, q], [0.42, 0.52, q], 0.014), 'stahl').nimm(
      stab([0.6, 0, q], [0.42, 0.52, q], 0.014),
      'stahl',
    );
  const riesenrad = SO.teil(
    'riesenrad',
    (o) => {
      for (const q of [-0.075, 0.075]) {
        o.nimm(ring(0.38, 0.011, 40, 6), stoff('glatt', { farbe: '#b8402f' }), [0, 0, q]);
        rundum(
          8,
          (w) =>
            void o.nimm(
              stab([0, 0, q], [0.38 * Math.cos(w * GRAD), 0.38 * Math.sin(w * GRAD), q], 0.006, 4),
              'stahl',
            ),
        );
      }
      rundum(
        8,
        (w) =>
          void o.nimm(
            stab(
              [0.38 * Math.cos(w * GRAD), 0.38 * Math.sin(w * GRAD), -0.08],
              [0.38 * Math.cos(w * GRAD), 0.38 * Math.sin(w * GRAD), 0.08],
              0.008,
              5,
            ),
            'stahl',
          ),
      );
    },
    [0.42, 0.52, 0],
  );
  const gondeln = Array.from({ length: 8 }, (_, i) =>
    SO.teil(
      'gondel',
      (o) =>
        void o
          .nimm(
            kasten(0.1, 0.05, 0.12, 0.01),
            stoff('glatt', { farbe: ['#d9a441', '#3f7a86', '#d8d2c0', '#7a9a5a'][i % 4]! }),
            [0, -0.09, 0],
          )
          .nimm(stab([0, 0, 0], [0, -0.07, 0], 0.005, 4), 'stahl'),
      [0.42, 0.52, 0],
    ),
  );
  // Schreibtischlampe als Sonne
  SO.nimm(
    rohr(
      [
        [-0.78, 0, -0.38],
        [-0.82, 0.6, -0.4],
        [-0.72, 1.0, -0.2],
        [-0.62, 1.05, -0.05],
      ],
      0.018,
      { seg: 7 },
    ),
    'stahl',
  )
    .nimm(
      lege(
        dreh(
          [
            [0.05, 0.16],
            [0.1, 0.12],
            [0.17, 0],
          ].reverse() as [number, number][],
          22,
        ),
        [0, 0, 0],
        [0, 0, -34],
      ),
      stoff('glatt', { farbe: '#3a4a44', rau: 0.35, doppelseitig: true }),
      [-0.6, 0.92, 0.0],
    )
    .nimm(
      kugel(0.07, [1, 1, 1], 14),
      stoff('glatt', { farbe: '#fff', glut: '#ffe2a8', glutstaerke: 5 }),
      [-0.61, 0.95, 0],
    );
  mensch(SO.welt([1.25, -0.62, -0.5]), -80, {
    haltung: 'zeigen',
    gewand: 'hose',
    gewandfarbe: '#3d4450',
    haar: 'kurz',
  });
  tisch(new Platz(b, [-0.4, 0, -2.4], 14), [0, 0, 0], 1.6, 0.8, 0.76, 'holz');
  for (let i = 0; i < 3; i++)
    b.nimm(
      kasten(0.38, 0.05, 0.28, 0.004),
      'papier',
      [-0.8 + i * 0.44, 0.79, -2.35 - i * 0.1],
      [0, 14 + i * 9, 0],
    );

  /* ---------------------------------------------------------------- Draußen: Winter */
  const kahl = stoff('rinde', { farbe: '#6a5d52', farbe2: '#4f453d' }),
    schnee = stoff('schnee', { farbe: '#eef2f5', farbe2: '#d7e0e8' });
  const baum = (p: V3, hh: number, seed: number): void => {
    const q = zufall(seed),
      ast = (a: V3, d: V3, l: number, dick: number, tiefe: number): void => {
        const e: V3 = [a[0] + d[0] * l, a[1] + d[1] * l, a[2] + d[2] * l];
        b.nimm(stab(a, e, dick, tiefe > 2 ? 4 : 6), kahl);
        if (tiefe && tiefe < 3 && Math.abs(d[1]) < 0.75)
          b.nimm(stab([a[0], a[1] + dick, a[2]], [e[0], e[1] + dick, e[2]], dick * 0.55, 4), schnee);
        if (tiefe < (u.stufe === 'niedrig' ? 3 : 4))
          for (let i = 0; i < (tiefe ? 3 : 4); i++) {
            const w = q() * 6.283,
              s = 0.55 + q() * 0.4,
              v = new THREE.Vector3(
                d[0] + Math.cos(w) * s,
                d[1] * 0.85 + 0.15,
                d[2] + Math.sin(w) * s,
              ).normalize();
            ast(e, [v.x, v.y, v.z], l * (0.6 + q() * 0.2), dick * 0.54, tiefe + 1);
          }
      };
    ast(p, [0.05, 1, 0], hh * 0.36, hh * 0.028, 0);
  };
  baum([-4.9, -0.15, -7.1], 8.4, 3);
  baum([3.3, -0.15, -7.7], 7.4, 5);
  baum([8.35, -0.15, -1.6], 5.6, 8);
  g.add(b.fertig());
  const l1 = new THREE.PointLight('#ffe2b4', 16, 0, 2);
  l1.position.set(0, 2.9, -2.6);
  const l2 = new THREE.PointLight('#ffb05a', 5, 0, 2);
  l2.position.set(...O.welt([0, 1.3, 0.6]));
  g.add(l1, l2);

  let letzte = -1;
  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#8fa6b8',
      horizont: '#dfe4e3',
      boden: '#a5a8a6',
      sonne: '#ffffff',
      richtung: [0.4, 0.5, -0.6],
      staerke: 0.2,
    },
    sonne: { farbe: '#f3f1ea', staerke: 2.0, richtung: [-0.42, 0.9, 0.66] },
    umgebung: 0.85,
    belichtung: 1.0,
    kamera: { azimut: 0.02, hoehe: 0.42, abstand: 23.4, ziel: [0, 0.9, -0.3] },
    punkte: {
      computer: A.welt([-0.9, 2.1, 0.3]),
      transistor: TR.welt([0, 0.7, 0.1]),
      ic: ip.welt([0, 0.2, 0.1]),
      programmiersprache: D.welt([0, 0.4, 1.7]),
      solarzelle: SO.welt([-0.48, 0.5, 0]),
    },
    takt: (_dt, t) => {
      // Jeder Akkumulator addiert den Inhalt seines Nachbarn, zum Mitlesen stark verlangsamt
      const n = Math.floor(t * 4);
      if (n !== letzte) {
        letzte = n;
        const i = n % werte.length;
        for (const k of [i, (i + 9) % werte.length, (i + 17) % werte.length])
          werte[k] = (werte[k]! + werte[(k + 1) % werte.length]!) % 1e10;
        zeige();
      }
      riesenrad.rotation.z = t * 0.5;
      gondeln.forEach((o, i) => {
        const w = t * 0.5 + (i * Math.PI) / 4,
          p = SO.welt([0.42 + 0.38 * Math.cos(w), 0.52 + 0.38 * Math.sin(w), 0]);
        o.position.set(...p);
      });
      l2.intensity = 5 * (1 + 0.04 * Math.sin(t * 6));
    },
  };
};
export default bau;
