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
  type Geo,
  type V3,
} from '../../three/kit.ts';
import {
  Gelaende,
  gras,
  huegel,
  randStoff,
  rauch,
  stab,
  sterne,
  stufe,
  wald,
} from '../../three/landschaft.ts';
import { neuerStoff, stoff } from '../../three/stoff.ts';
import type { Szenenbau } from '../welt.ts';
import { Platz, Werk, deck, fenster, hocker, nachtglas, raum, rumpf, tisch } from './teile.ts';

/** Ein Abend, viele Orte: Pakete suchen sich ihren Weg zwischen Garage, Rechenzentrum und Seekabel. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 30;
  const h = huegel(89, 0.9, 11);
  const kueste = (x: number, z: number): number =>
    0.777 * x +
    0.631 * z -
    15.5 +
    1.1 * Math.sin((0.631 * x - 0.777 * z) * 0.28) +
    0.5 * Math.sin((0.631 * x - 0.777 * z) * 0.71 + 1);
  const eben = (x: number, z: number): number => stufe(13, 24, Math.hypot(x * 0.92, z + 1));
  const gel = new Gelaende(
    r,
    (x, z) =>
      (0.1 + h(x, z) * 0.55 * eben(x, z) + 2.4 * stufe(-17, -30, z) * stufe(2, 16, Math.abs(x - 2))) *
        stufe(0.6, -2.5, kueste(x, z)) -
      3.1 * stufe(-1.2, 5.5, kueste(x, z)),
    -0.55,
  );
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#6d6a50', farbe2: '#857c5c', farbe3: '#5d7a48', skala: 0.6 }),
      (x, z) => 0.95 * stufe(-1, -4, kueste(x, z)),
      130,
    ),
  );
  g.add(gel.rand(randStoff('#7d725a', '#575045', '#3d6a78'), 4.05));
  g.add(gel.spiegel({ farbe: '#2a5560', farbe2: '#7fa9ac', skala: 0.42 }));

  const b = new Bau(),
    W = new Platz(b, [0, 0, 0]),
    Y = (x: number, q: number): number => gel.y(x, q);
  const beton = stoff('lehm', {
      farbe: '#a3a29a',
      farbe2: '#8f8e86',
      farbe3: '#b0afa6',
      skala: 0.5,
      relief: 0.08,
    }),
    putz = stoff('lehm', { farbe: '#c9c3b2', farbe2: '#b8b2a0', farbe3: '#d6d0c0', skala: 0.7, relief: 0.1 }),
    boden = stoff('raster', {
      farbe: '#8c8f8a',
      farbe2: '#9b9e98',
      farbe3: '#6f726d',
      p: [0.6, 0.6, 0.02, 0],
    });
  const stahl = stoff('metall', { farbe: '#7a8286', farbe2: '#626a6e', rau: 0.5, metall: 0.4 }),
    dunkel = stoff('glatt', { farbe: '#17191b', rau: 0.45 });
  const warm = stoff('glatt', { farbe: '#fff', glut: '#ffe0ae', glutstaerke: 2.6 }),
    kuehl = stoff('glatt', { farbe: '#fff', glut: '#dcecff', glutstaerke: 2.2 });
  const HAUT = ['#e0bb9a', '#c99a76', '#7a5038', '#d8ae8c', '#a87550', '#e6c6a8'],
    KLEID = ['#3f6b7a', '#8a4a3a', '#5a5f3e', '#6b4c78', '#38475a', '#a07f3a'];
  let zahl = 0;
  const mensch = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] => {
    zahl++;
    return figur(b, p, d, {
      farbe: HAUT[zahl % 6]!,
      gewand: 'hose',
      gewandfarbe: KLEID[zahl % 6]!,
      haltung: 'stehen',
      groesse: 1.66 + (zahl % 3) * 0.06,
      haarfarbe: ['#1b1512', '#5a3d24', '#2a1e17', '#8a6a3c'][zahl % 4]!,
      ...w,
    });
  };
  const schirm = (
    P: Platz,
    pos: V3,
    d: number,
    bb: number,
    hh: number,
    f: (c: CanvasRenderingContext2D, w: number, h: number) => void,
    an = 1.5,
  ): void => {
    P.nimm(kasten(bb + 0.12, hh + 0.12, 0.3, 0.03), dunkel, [pos[0], pos[1], pos[2]], [0, d, 0]);
    const m = blatt(bb, hh, 192, f, { farbe: '#0c1a16', leuchtend: an, rau: 0.3 }),
      v = new Platz(b, P.welt(pos), P.dreh + d);
    m.castShadow = false;
    b.dazu(m, v.welt([0, 0, 0.156]), [0, v.dreh, 0]);
  };
  const zeilen =
    (farbe: string, n: number, seed = 3) =>
    (c: CanvasRenderingContext2D, w: number, hh: number): void => {
      const q = zufall(seed);
      c.fillStyle = farbe;
      for (let i = 0; i < n; i++)
        for (let x = 0.07; x < 0.35 + q() * 0.55; x += 0.05)
          if (q() > 0.2) c.fillRect(x * w, ((i + 0.7) / (n + 0.6)) * hh, w * 0.036, hh * 0.035);
    };

  /* ---------------------------------------------------------------- CERN: Rechenzentrum, Büro, Fensterfront */
  const C = new Platz(b, [-7.5, 0.05, -11], 5),
    CB = 15,
    CT = 7,
    CH = 3.5;
  raum(C, { b: CB, t: CT, h: CH - 0.05, dick: 0.3, wand: putz, boden, seiten: 'nwo', sockel: 0.25 });
  const O1 = new Platz(b, C.welt([0, CH, 0]), 5);
  raum(O1, { b: CB, t: CT, h: CH - 0.05, dick: 0.3, wand: putz, boden: beton, seiten: 'nwo', sockel: 0.3 });
  const O2 = new Platz(b, C.welt([0, CH * 2, 0]), 5);
  O2.nimm(quader(CB + 0.9, 0.35, CT + 0.9, 'x'), beton, [0, 0.1, 0])
    .nimm(quader(CB + 0.6, CH - 0.4, CT + 0.6, 'y'), beton, [0, CH / 2, 0])
    .nimm(quader(CB + 1.1, 0.3, CT + 1.1, 'x'), beton, [0, CH, 0]);
  for (let i = 0; i < 8; i++)
    fenster(O2, [-6.4 + i * 1.83, 1.9, CT / 2 + 0.31], 1.4, 1.35, {
      glas: [1, 2, 5].includes(i)
        ? nachtglas('#ffd08a', 1.5)
        : stoff('glatt', { farbe: '#1d2a33', rau: 0.12, metall: 0.4 }),
      sprossen: [2, 1],
      rahmen: stahl,
    });
  for (const P of [O1, O2])
    for (let i = 0; i < 3; i++)
      fenster(P, [CB / 2 + 0.31, 1.9, -2 + i * 2], 1.3, 1.3, {
        glas:
          i === 1 ? nachtglas('#ffd08a', 1.3) : stoff('glatt', { farbe: '#1d2a33', rau: 0.12, metall: 0.4 }),
        sprossen: [2, 1],
        rahmen: stahl,
        dreh: 90,
      });
  // Rechenzentrum: Schrankreihen, deren Lämpchen den Verkehr zeigen
  const lichter = (seed: number): THREE.Mesh =>
    blatt(
      1.0,
      2.2,
      128,
      (c, w, hh) => {
        const q = zufall(seed);
        c.fillStyle = '#0c0f11';
        c.fillRect(0, 0, w, hh);
        for (let i = 0; i < 14; i++) {
          c.fillStyle = i % 2 ? '#1a1f22' : '#22282b';
          c.fillRect(w * 0.06, ((i + 0.1) / 14) * hh, w * 0.88, (hh / 14) * 0.8);
          for (let k = 0; k < 9; k++) {
            c.fillStyle = q() > 0.35 ? (q() > 0.2 ? '#7dffb0' : '#ffc65a') : '#23302a';
            c.fillRect(w * (0.12 + k * 0.088), ((i + 0.42) / 14) * hh, w * 0.036, hh * 0.013);
          }
        }
      },
      { leuchtend: 1.7, rau: 0.5 },
    );
  const fronten = [lichter(3), lichter(8), lichter(21)];
  for (let q = 0; q < 2; q++)
    for (let i = 0; i < 9; i++) {
      const x = -6.6 + i * 1.08,
        zz = -2.6 + q * 2.6;
      if (q === 1 && i > 6) continue;
      C.nimm(kasten(1.04, 2.3, 0.95, 0.02), dunkel, [x, 1.38, zz]);
      const m = fronten[(i * 2 + q) % 3]!.clone();
      b.dazu(m, C.welt([x, 1.38, zz + 0.485]), [0, 5, 0]);
    }
  mensch(C.welt([-2.4, 0.23, 1.6]), 170, { gewand: 'kittel', gewandfarbe: '#dfe2e4' });
  for (const x of [-4.5, 0.5, 5]) C.nimm(kasten(1.8, 0.06, 0.24, 0.02), kuehl, [x, CH - 0.12, 0.4]);
  // Büro: der schwarze Rechner, der Vorschlag, der Vorgesetzte
  tisch(O1, [-5.7, 0.13, -0.7], 1.2, 3.0, 0.78, 'holzHell');
  O1.nimm(kasten(0.46, 0.46, 0.46, 0.02), dunkel, [-5.8, 1.15, 0.45], [0, 12, 0]);
  schirm(O1, [-5.75, 1.46, -0.75], 62, 0.95, 0.72, zeilen('#f0f3f3', 8), 1.5);
  O1.nimm(kasten(0.3, 0.3, 0.5, 0.03), dunkel, [-5.8, 1.06, -0.8]).nimm(
    kasten(0.24, 0.04, 0.6, 0.01),
    dunkel,
    [-5.3, 0.94, -0.7],
    [0, -14, 0],
  );
  mensch(O1.welt([-4.45, 0.13, -0.5]), -88, {
    haltung: 'hochsitz',
    gewandfarbe: '#4a6076',
    haar: 'kurz',
    haarfarbe: '#7a5a34',
    groesse: 1.76,
  });
  O1.nimm(kasten(0.46, 0.06, 0.5, 0.02), dunkel, [-4.4, 0.62, -0.5])
    .nimm(kasten(0.06, 0.6, 0.5, 0.02), dunkel, [-4.12, 1.0, -0.5])
    .nimm(stab([-4.4, 0.13, -0.5], [-4.4, 0.6, -0.5], 0.05, 6), stahl);
  mensch(O1.welt([-2.7, 0.13, -0.2]), -60, {
    haltung: {
      huefte: [0, 0.92, 0],
      schulter: [0, 1.42, 0.01],
      kopf: [0, 0.22, 0.06],
      haende: [
        [0.16, 1.18, 0.34],
        [-0.16, 1.18, 0.34],
      ],
      fuesse: [
        [0.11, 0, 0.04],
        [-0.11, 0, -0.04],
      ],
    },
    gewandfarbe: '#5c5348',
    haar: 'kurz',
    haarfarbe: '#8c8a86',
  });
  const vorschlag = blatt(
    2.5,
    1.95,
    384,
    (c, w, hh) => {
      c.fillStyle = '#f4f2ea';
      c.fillRect(0, 0, w, hh);
      const kn: [number, number, string][] = [
        [0.24, 0.24, 'Personen'],
        [0.72, 0.2, 'Dokumente'],
        [0.5, 0.5, 'Netz'],
        [0.18, 0.72, 'Themen'],
        [0.8, 0.62, 'Rechner'],
        [0.52, 0.85, 'Verweise'],
      ];
      c.strokeStyle = '#2b3440';
      c.lineWidth = 3;
      for (const [i, k] of [
        [0, 2],
        [1, 2],
        [3, 2],
        [4, 2],
        [5, 2],
        [0, 1],
        [3, 5],
        [4, 5],
        [1, 4],
      ] as const) {
        const [x0, y0] = kn[i]!,
          [x1, y1] = kn[k]!,
          a = Math.atan2((y1 - y0) * hh, (x1 - x0) * w),
          xe = x1 * w - Math.cos(a) * w * 0.1,
          ye = y1 * hh - Math.sin(a) * hh * 0.1;
        c.beginPath();
        c.moveTo(x0 * w, y0 * hh);
        c.lineTo(xe, ye);
        c.lineTo(xe - Math.cos(a - 0.45) * 13, ye - Math.sin(a - 0.45) * 13);
        c.moveTo(xe, ye);
        c.lineTo(xe - Math.cos(a + 0.45) * 13, ye - Math.sin(a + 0.45) * 13);
        c.stroke();
      }
      c.font = '600 21px Arial, sans-serif';
      c.textAlign = 'center';
      for (const [x, yy, t] of kn) {
        c.fillStyle = t === 'Netz' ? '#ffe39a' : '#ffffff';
        c.beginPath();
        c.ellipse(x * w, yy * hh, w * 0.125, hh * 0.085, 0, 0, 7);
        c.fill();
        c.stroke();
        c.fillStyle = '#1b2027';
        c.fillText(t, x * w, yy * hh + 7);
      }
    },
    { rau: 0.95, leuchtend: 0.12 },
  );
  b.dazu(vorschlag, O1.welt([-1.2, 1.95, -CT / 2 + 0.03]), [0, 5, 0]);
  O1.nimm(quader(0.14, CH - 0.1, CT, 'y'), putz, [0.9, CH / 2, 0]);
  for (const x of [2.7, 5.5]) {
    tisch(O1, [x, 0.13, -1.2], 1.9, 0.9, 0.78, 'holzHell');
    schirm(
      O1,
      [x, 1.38, -1.3],
      x < 3 ? 14 : -10,
      0.72,
      0.56,
      zeilen(x < 3 ? '#8dffb4' : '#ffc67a', 9, 5 + Math.round(x)),
    );
    mensch(O1.welt([x, 0.13, -0.1]), 185, { haltung: 'hochsitz' });
    hocker(O1, [x, 0.13, -0.1], 0.44, stahl);
  }
  for (const x of [-4, 4]) O1.nimm(kasten(1.5, 0.06, 0.22, 0.02), warm, [x, CH - 0.14, -0.4]);

  /* ---------------------------------------------------------------- Holzkugel */
  const KU: V3 = [12.5, Y(12.5, -15), -15],
    KR = 7.4,
    latte = stoff('holz', { farbe: '#8a6a48', farbe2: '#6d5238' });
  const KP = new Platz(b, [KU[0], KU[1] + KR * 0.76, KU[2]]);
  KP.nimm(
    dreh(
      Array.from({ length: 19 }, (_, i) => {
        const w = -0.86 + (i / 18) * (Math.PI / 2 + 0.86);
        return [KR * 0.92 * Math.cos(w), KR * 0.92 * Math.sin(w)];
      }),
      48,
    ),
    nachtglas('#ff9d52', 0.55),
  );
  const kugelpunkt = (a: number, w: number, R: number): V3 => [
    R * Math.cos(w) * Math.cos(a),
    R * Math.sin(w),
    R * Math.cos(w) * Math.sin(a),
  ];
  const latten: Geo[] = [];
  for (let i = 0; i < 26; i++)
    for (const s of [-1, 1])
      latten.push(
        rohr(
          Array.from({ length: 9 }, (_, k) => {
            const w = -0.86 + (k / 8) * 2.36;
            return kugelpunkt((i / 26) * Math.PI * 2 + s * (w + 0.86) * 0.34, w, KR);
          }),
          0.075,
          { seg: 4, stuecke: 16 },
        ),
      );
  for (let k = 0; k < 9; k++)
    latten.push(
      lege(
        ring(KR * Math.cos(-0.8 + k * 0.255), 0.07, 56, 4),
        [0, KR * Math.sin(-0.8 + k * 0.255), 0],
        [90, 0, 0],
      ),
    );
  KP.nimm(verbinde(latten), latte).nimm(
    dreh(
      [
        [KR * 0.66, -KR * 0.8],
        [KR * 0.72, -KR * 0.74],
      ],
      48,
    ),
    beton,
  );
  KP.nimm(kasten(2.6, 2.6, 1.6, 0.05), dunkel, [0.6, -KR * 0.76 + 1.3, KR * 0.66]).nimm(
    quader(1.9, 2.1, 0.1, 'y'),
    nachtglas('#ffd9a0', 1.6),
    [0.6, -KR * 0.76 + 1.1, KR * 0.66 + 0.82],
  );

  /* ---------------------------------------------------------------- Garage: ein Rechner für einen einzigen Menschen */
  const G = new Platz(b, [-19.5, Y(-19.5, 3.4), 3.4], 34),
    ziegel = stoff('mauer', {
      farbe: '#8c5a46',
      farbe2: '#6e4536',
      farbe3: '#a99b86',
      p: [0.24, 0.08, 0.012, 0],
    });
  raum(G, { b: 7, t: 5.4, h: 2.9, dick: 0.25, wand: ziegel, boden: beton, seiten: 'nwo', sockel: 0.18 });
  for (const x of [-1, 1]) G.nimm(kasten(0.18, 0.16, 6.2, 0.02), 'holz', [x * 3.3, 2.98, 0]);
  G.nimm(kasten(7.6, 0.14, 1.7, 0.02), 'holzDunkel', [0, 3.1, -2.2]);
  tisch(G, [-0.7, 0.13, -1.7], 4.6, 1.2, 0.9, 'holz');
  // Bausatzrechner, vergrößert: Schalter, Leuchten, Klappe offen
  const AL = new Platz(b, G.welt([-1.5, 1.05, -1.75]), 34);
  AL.nimm(kasten(1.7, 0.7, 0.9, 0.02), stoff('glatt', { farbe: '#4f7f9c', rau: 0.5 }), [0, 0.35, 0]);
  const front = blatt(
    1.62,
    0.62,
    384,
    (c, w, hh) => {
      c.fillStyle = '#23282b';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = '#c9c7bb';
      c.fillRect(0, hh * 0.76, w, hh * 0.24);
      for (const [q, n, yy] of [
        [0, 16, 0.38],
        [1, 8, 0.18],
      ] as const)
        for (let i = 0; i < n; i++) {
          c.fillStyle = (i * 7 + q * 3) % 3 ? '#ff4a36' : '#5a1b16';
          c.beginPath();
          c.arc(w * (0.12 + i * 0.053 + q * 0.42), hh * yy, 7, 0, 7);
          c.fill();
        }
      for (let i = 0; i < 16; i++) {
        c.fillStyle = '#9aa1a4';
        c.fillRect(w * (0.115 + i * 0.053), hh * ((i * 5) % 3 ? 0.55 : 0.6), 6, 17);
      }
    },
    { leuchtend: 0.8, rau: 0.5 },
  );
  b.dazu(front, AL.welt([0, 0.35, 0.456]), [0, 34, 0]);
  schirm(G, [0.75, 1.62, -1.85], -8, 1.0, 0.76, zeilen('#d8f0ff', 9, 11));
  G.nimm(kasten(0.5, 0.24, 0.5, 0.02), dunkel, [0.75, 1.12, -1.85]);
  mensch(G.welt([-1.3, 0.13, -0.5]), 34 + 186, { haltung: 'arbeiten', haar: 'lang', haarfarbe: '#5a3d24' });
  mensch(G.welt([0.7, 0.13, -0.6]), 34 + 172, { haltung: 'hochsitz', haar: 'kurz' });
  hocker(G, [0.7, 0.13, -0.6], 0.44);
  G.nimm(kasten(1.0, 2.1, 0.4, 0.02), 'holzHell', [2.8, 1.2, -2.35]);
  for (let i = 0; i < 9; i++)
    G.nimm(
      kasten(0.2, 0.32, 0.26, 0.01),
      stoff('glatt', { farbe: ['#b98a3e', '#7f8f96', '#a85a44'][i % 3]!, rau: 0.8 }),
      [2.5 + (i % 3) * 0.28, 0.6 + Math.floor(i / 3) * 0.62, -2.1],
    );
  G.nimm(stab([-0.5, 2.9, -0.8], [-0.5, 2.45, -0.8], 0.02, 5), dunkel)
    .nimm(
      lege(
        dreh(
          [
            [0.05, 0.2],
            [0.34, 0],
          ],
          20,
        ),
        [0, 0, 0],
      ),
      stoff('glatt', { farbe: '#3b5a4c', rau: 0.4, doppelseitig: true }),
      [-0.5, 2.3, -0.8],
    )
    .nimm(kugel(0.1, [1, 1, 1], 10), warm, [-0.5, 2.34, -0.8]);

  /* ---------------------------------------------------------------- Los Angeles, 29. Oktober 1969: LO */
  const L = new Platz(b, [-20.5, Y(-20.5, -9.5), -9.5], 50);
  raum(L, {
    b: 6.2,
    t: 4.4,
    h: 3.0,
    dick: 0.22,
    wand: stoff('lehm', { farbe: '#8fa59c', farbe2: '#7f958c', farbe3: '#a0b5ab', skala: 0.7, relief: 0.1 }),
    boden,
    seiten: 'nwo',
    sockel: 0.18,
  });
  L.nimm(
    kasten(0.9, 1.9, 0.75, 0.03),
    stoff('metall', { farbe: '#a7aca6', farbe2: '#8f948e', rau: 0.6, metall: 0.25 }),
    [-2.3, 1.1, -1.7],
  ).nimm(kasten(2.2, 1.8, 0.7, 0.03), stoff('glatt', { farbe: '#33566b', rau: 0.5 }), [-0.5, 1.05, -1.75]);
  for (const x of [-2.6, -2.0]) L.nimm(lege(ring(0.09, 0.024, 16, 6), [0, 0, 0]), stahl, [x, 2.12, -1.7]);
  for (let i = 0; i < 12; i++)
    L.nimm(
      kasten(0.06, 0.06, 0.03, 0.005),
      i % 3 ? stoff('glatt', { farbe: '#332', glut: '#ffb04a', glutstaerke: 2.6 }) : dunkel,
      [-2.55 + (i % 4) * 0.16, 1.55 + Math.floor(i / 4) * 0.12, -1.31],
    );
  const fern = new Platz(b, L.welt([1.7, 0.1, -0.7]), 50 - 14);
  fern
    .nimm(kasten(0.8, 0.62, 0.6, 0.05), stoff('glatt', { farbe: '#b9b39d', rau: 0.6 }), [0, 0.32, 0])
    .nimm(kasten(0.86, 0.4, 0.62, 0.06), stoff('glatt', { farbe: '#b9b39d', rau: 0.6 }), [0, 0.84, 0]);
  const lo = blatt(
    1.5,
    2.1,
    256,
    (c, w, hh) => {
      c.fillStyle = '#efe8d2';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = '#2a2520';
      c.font = '700 124px "Courier New", monospace';
      c.textAlign = 'center';
      c.fillText('LO', w / 2, hh * 0.58);
    },
    { leuchtend: 0.2 },
  );
  b.dazu(lo, L.welt([1.55, 1.75, -2.17]), [0, 50, 0]);
  mensch(fern.welt([0, 0, 0.86]), 36 + 180, { haltung: 'hochsitz', gewandfarbe: '#c9c3b0', haar: 'lang' });
  hocker(fern, [0, 0, 0.86], 0.44, stahl);
  mensch(L.welt([0.2, 0.1, 0.2]), 50 + 120, { haltung: 'stehen' });
  L.nimm(kasten(1.4, 0.05, 0.2, 0.02), kuehl, [0, 2.9, -0.8]);

  /* ---------------------------------------------------------------- Straße, Auto, Funkzellen */
  const weg = new THREE.CatmullRomCurve3(
    (
      [
        [-31, 0, 13.5],
        [-22, 0, 12.6],
        [-13, 0, 11.6],
        [-4.5, 0, 9.8],
        [3.4, 0, 5.4],
        [8.8, 0, -1.2],
        [15, 0, -4.6],
        [22, 0, -7.6],
        [30.5, 0, -11.4],
      ] as V3[]
    ).map((p) => new THREE.Vector3(...p)),
  );
  const quer = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0),
    Q5 = 7;
  const band = (breite: number, hoch: number, versatz = 0, von = 0, bis = 1, n = 150): Geo => {
    const p: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = von + ((bis - von) * i) / n,
        m = weg.getPointAt(t);
      quer.crossVectors(weg.getTangentAt(t), up).normalize();
      for (let k = 0; k < Q5; k++) {
        const q = m.clone().addScaledVector(quer, versatz + (k / (Q5 - 1) - 0.5) * breite),
          R = Math.hypot(q.x, q.z);
        if (R > r - 0.02) q.multiplyScalar((r - 0.02) / R);
        p.push(q.x, Y(q.x, q.z) + hoch, q.z);
      }
      if (i < n)
        for (let k = 0; k + 1 < Q5; k++) {
          const o = i * Q5 + k;
          idx.push(o, o + 1, o + Q5, o + 1, o + Q5 + 1, o + Q5);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  const strasse = new THREE.Mesh(
    band(4.2, 0.14),
    new THREE.MeshStandardMaterial({ color: '#3a3c40', roughness: 0.9, side: THREE.DoubleSide }),
  );
  strasse.receiveShadow = true;
  g.add(strasse);
  const strich = new THREE.MeshStandardMaterial({ color: '#d9d6c8', roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 22; i++)
    g.add(new THREE.Mesh(band(0.16, 0.17, 0, (i + 0.2) / 22, (i + 0.65) / 22, 4), strich));
  const nah = (x: number, q: number): number => {
    let m = 99;
    for (let i = 0; i <= 60; i++) {
      const p = weg.getPointAt(i / 60);
      m = Math.min(m, Math.hypot(p.x - x, p.z - q));
    }
    return m;
  };
  // Fünf Zellen; diejenige, in der das Auto fährt, ist aktiv
  const zellen = [0.13, 0.31, 0.49, 0.67, 0.86].map((t) => {
    const m = weg.getPointAt(t),
      R = 6.3,
      w0 = 0.26;
    const ecken = Array.from({ length: 7 }, (_, i): V3 => [
      m.x + R * Math.cos(w0 + (i * Math.PI) / 3),
      0,
      m.z + R * Math.sin(w0 + (i * Math.PI) / 3),
    ]);
    const l: THREE.Vector3[] = [];
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 8; k++) {
        const x = ecken[i]![0] + ((ecken[i + 1]![0] - ecken[i]![0]) * k) / 8,
          q = ecken[i]![2] + ((ecken[i + 1]![2] - ecken[i]![2]) * k) / 8,
          d = Math.min(1, (r - 0.1) / Math.hypot(x, q));
        l.push(new THREE.Vector3(x * d, Math.max(gel.wasser, Y(x * d, q * d)) + 0.16, q * d));
      }
    const m1 = new THREE.LineBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(l), m1));
    const f: number[] = [];
    for (let i = 0; i < l.length; i++) {
      const p = l[i]!,
        q = l[(i + 1) % l.length]!;
      f.push(m.x, Y(m.x, m.z) + 0.15, m.z, q.x, q.y - 0.01, q.z, p.x, p.y - 0.01, p.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(f, 3));
    const m2 = new THREE.MeshBasicMaterial({
      color: '#bfe6ff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const o = new THREE.Mesh(geo, m2);
    o.renderOrder = 3;
    g.add(o);
    // Mast neben der Straße
    quer.crossVectors(weg.getTangentAt(t), up).normalize();
    const a = m.clone().addScaledVector(quer, -3.1),
      y0 = Y(a.x, a.z),
      hh = 8.4;
    W.nimm(zyl(0.13, 0.07, hh, 8), stahl, [a.x, y0 + hh / 2, a.z]);
    rundum(
      3,
      (w) =>
        void W.nimm(
          kasten(0.26, 1.4, 0.1, 0.03),
          'weiss',
          [a.x + 0.36 * Math.sin(w * GRAD), y0 + hh - 0.5, a.z + 0.36 * Math.cos(w * GRAD)],
          [0, w, 0],
        ),
    );
    W.nimm(kugel(0.09, [1, 1, 1], 8), stoff('glatt', { farbe: '#400', glut: '#ff3a28', glutstaerke: 5 }), [
      a.x,
      y0 + hh + 0.12,
      a.z,
    ]);
    return { t, m1, m2, wert: 0, kopf: new THREE.Vector3(a.x, y0 + hh - 0.5, a.z) };
  });
  // Auto: an den beiden Enden der Straße von einer Ebene abgeschnitten
  const enden = [new THREE.Plane(), new THREE.Plane()],
    endenOrt = [
      new THREE.Plane(new THREE.Vector3(0.914, 0, -0.406), 29.6),
      new THREE.Plane(new THREE.Vector3(-0.936, 0, 0.352), 29.7),
    ];
  const auto = <M extends THREE.Material>(m: M): M => {
    m.clippingPlanes = enden;
    return m;
  };
  const AU = new Werk(new Platz(b, [0, 0, 0]));
  const lackA = auto(neuerStoff('glatt', { farbe: '#a8352c', rau: 0.25, metall: 0.1 })),
    glasA = auto(neuerStoff('glatt', { farbe: '#1a2229', rau: 0.1, metall: 0.4 })),
    gummiA = auto(neuerStoff('gummi', { farbe: '#17181a' })),
    lichtA = auto(neuerStoff('glatt', { farbe: '#fff', glut: '#fff1cf', glutstaerke: 6 })),
    rueckA = auto(neuerStoff('glatt', { farbe: '#500', glut: '#ff2a1c', glutstaerke: 4 }));
  const wagen = AU.teil((o) => {
    o.nimm(kasten(4.1, 0.62, 1.7, 0.16), lackA, [0, 0.66, 0])
      .nimm(
        extr(
          [
            [-1.7, 0],
            [1.05, 0],
            [0.45, 0.62],
            [-1.15, 0.62],
          ],
          1.5,
          { fase: 0.05 },
        ),
        glasA,
        [0, 0.95, 0],
      )
      .nimm(kasten(1.5, 0.07, 1.4, 0.03), lackA, [-0.35, 1.58, 0]);
    for (const x of [-1.25, 1.3])
      for (const s of [-1, 1])
        o.nimm(lege(zyl(0.32, 0.32, 0.24, 18), [0, 0, 0], [90, 0, 0]), gummiA, [x, 0.33, s * 0.78]);
    for (const s of [-1, 1])
      o.nimm(kasten(0.06, 0.16, 0.34, 0.02), lichtA, [2.04, 0.72, s * 0.58]).nimm(
        kasten(0.06, 0.16, 0.34, 0.02),
        rueckA,
        [-2.04, 0.76, s * 0.58],
      );
    o.nimm(stab([-1.2, 1.55, 0.4], [-1.45, 2.3, 0.4], 0.012, 4), gummiA);
  });
  const funk = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]),
    new THREE.LineDashedMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.6,
      dashSize: 0.16,
      gapSize: 0.16,
      depthWrite: false,
    }),
  );
  funk.frustumCulled = false;
  g.add(funk);

  /* ---------------------------------------------------------------- Das erste Mobiltelefon, zwölffach vergrößert */
  const DY = new Platz(b, [-9.4, Y(-9.4, 17.6), 17.6], 14),
    beige = stoff('kunststoff', { farbe: '#d8d2bf', rau: 0.5 });
  DY.nimm(kasten(2.2, 0.9, 1.9, 0.03), stoff('glatt', { farbe: '#2b3136', rau: 0.7 }), [0, 0.4, 0]);
  const TE = new Platz(b, DY.welt([0, 0.85, 0]), 14);
  TE.nimm(lege(kasten(0.62, 3.0, 0.95, 0.09), [0, 1.5, 0]), beige)
    .nimm(kasten(0.68, 0.5, 1.15, 0.1), beige, [0, 2.75, 0.05])
    .nimm(kasten(0.68, 0.45, 1.1, 0.1), beige, [0, 0.25, 0.04])
    .nimm(zyl(0.09, 0.055, 1.9, 12), dunkel, [-0.16, 3.9, -0.3]);
  const tasten = blatt(
    0.5,
    1.5,
    192,
    (c, w, hh) => {
      c.fillStyle = '#1d1f21';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = '#ff5a3c';
      c.font = '700 40px "Courier New", monospace';
      c.textAlign = 'center';
      c.fillText('212 555', w / 2, hh * 0.1, w * 0.86);
      for (let q = 0; q < 6; q++)
        for (let k = 0; k < 3; k++) {
          c.fillStyle = q > 3 ? '#a9a392' : '#e6e0cf';
          c.fillRect(w * (0.12 + k * 0.27), hh * (0.2 + q * 0.13), w * 0.21, hh * 0.09);
          c.fillStyle = '#1d1f21';
          c.font = '700 30px Arial, sans-serif';
          if (q < 4)
            c.fillText(
              ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'][q * 3 + k]!,
              w * (0.225 + k * 0.27),
              hh * (0.265 + q * 0.13),
            );
        }
    },
    { leuchtend: 0.5 },
  );
  b.dazu(tasten, TE.welt([0, 1.5, 0.482]), [0, 14, 0]);
  const PH = new Platz(b, [-6.1, Y(-6.1, 17.2), 17.2], -12);
  const [hand] = mensch(PH.pos, -12, {
    haltung: {
      huefte: [0, 0.92, 0],
      schulter: [0, 1.42, 0],
      kopf: [0.03, 0.235, 0.03],
      haende: [
        [0.17, 1.6, 0.12],
        [-0.26, 0.9, 0.1],
      ],
      fuesse: [
        [0.1, 0, 0.2],
        [-0.1, 0, -0.18],
      ],
    },
    gewand: 'kittel',
    gewandfarbe: '#6b6456',
    hosenfarbe: '#38342e',
    haar: 'kurz',
    haarfarbe: '#6e6a64',
  });
  b.nimm(kasten(0.06, 0.32, 0.1, 0.02), beige, [hand[0], hand[1] + 0.02, hand[2]], [-14, -12, 0]).nimm(
    stab([hand[0], hand[1] + 0.16, hand[2] - 0.04], [hand[0], hand[1] + 0.34, hand[2] - 0.08], 0.014, 5),
    dunkel,
  );

  /* ---------------------------------------------------------------- Kabelschiff und Seekabel */
  const SP: V3 = [18.4, -0.55, 11.6],
    S = new Platz(b, SP, 39);
  const rot = stoff('metall', {
      farbe: '#c04f36',
      farbe2: '#a03e2a',
      rau: 0.55,
      metall: 0.1,
      doppelseitig: true,
    }),
    weiss = stoff('glatt', { farbe: '#e4e2d8', rau: 0.5 });
  const RM = { lang: 13, breit: 3.2, hoch: 2.0, bug: 0.9, heck: 0.5, spiegel: 0.7 };
  S.nimm(rumpf(RM).schale, rot, [0, -0.5, 0]).nimm(deck(RM, 1.5, 0.04, 0.96), 'holz', [0, -0.5, 0]);
  S.nimm(kasten(2.8, 2.2, 2.3, 0.08), weiss, [3.0, 2.1, 0])
    .nimm(kasten(2.0, 1.1, 2.6, 0.08), weiss, [3.2, 3.6, 0])
    .nimm(quader(0.06, 0.5, 2.2, 'y'), nachtglas('#ffe0a8', 1.8), [4.22, 3.75, 0])
    .nimm(zyl(0.36, 0.3, 1.3, 16), rot, [2.1, 3.9, 0])
    .nimm(stab([3.4, 4.1, 0], [3.4, 6.2, 0], 0.05, 6), weiss);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      S.nimm(kasten(0.34, 0.34, 0.04, 0.02), nachtglas('#ffe0a8', 1.6), [2.0 + i * 0.62, 2.4, s * 1.17]);
  for (const x of [-0.6, -3.0])
    S.nimm(
      dreh(
        [
          [0.5, 0],
          [0.95, 0],
          [1.05, 0.15],
          [1.05, 0.9],
          [0.95, 1.0],
          [0.5, 1.0],
        ],
        30,
      ),
      stoff('seil', { farbe: '#22262a', farbe2: '#3a4046' }),
      [x, 1.05, 0],
    );
  S.nimm(lege(zyl(0.62, 0.62, 0.34, 26), [0, 0, 0], [90, 0, 0]), 'stahl', [-6.3, 1.7, 0]).nimm(
    kasten(1.0, 0.2, 0.9, 0.03),
    weiss,
    [-5.8, 1.2, 0],
  );
  const kabel = stoff('gummi', { farbe: '#15181a' });
  const ab1 = S.welt([-6.9, 1.8, 0]),
    ein = S.welt([-9.2, 0.0, 0]);
  b.nimm(
    rohr([S.welt([-4, 1.75, 0]), S.welt([-6.2, 2.34, 0]), ab1, [ein[0], -0.8, ein[2]]], 0.07, { seg: 6 }),
    kabel,
  );
  mensch(S.welt([-4.6, 1.0, 0.9]), 39 + 200, {
    haltung: 'arbeiten',
    gewandfarbe: '#d9762e',
    hut: 'helm',
    hutfarbe: '#e8e4d8',
  });
  mensch(S.welt([-1.9, 1.0, -0.95]), 39 + 90, {
    haltung: 'zeigen',
    gewandfarbe: '#d9762e',
    hut: 'helm',
    hutfarbe: '#e8e4d8',
  });
  // Kabel am Meeresgrund, sichtbar an der Schnittkante; vorn ein aufgeschnittenes, stark vergrößertes Stück
  const kante = (w: number): V3 => {
    const x = (r + 0.05) * Math.cos(w),
      q = (r + 0.05) * Math.sin(w);
    return [x, Math.min(gel.wasser - 0.5, Y(x * 0.99, q * 0.99) + 0.12), q];
  };
  const seepunkte = Array.from({ length: 40 }, (_, i) => kante(-0.24 + (i / 39) * 1.62));
  b.nimm(rohr(seepunkte, 0.1, { seg: 7, stuecke: 160 }), kabel);
  const KA = 0.98,
    QX = Math.cos(KA),
    QZ = Math.sin(KA),
    Q = new Platz(b, [(r - 1.1) * QX, -1.55, (r - 1.1) * QZ], 90 - KA / GRAD);
  const lage = (R: number, l: number, st: Parameters<Bau['nimm']>[1]): void =>
    void Q.nimm(lege(zyl(R, R, l, 36), [0, 0, l / 2], [90, 0, 0]), st);
  lage(1.0, 2.0, stoff('gummi', { farbe: '#1c2023' }));
  rundum(
    18,
    (w) =>
      void Q.nimm(
        lege(
          zyl(0.12, 0.12, 2.5, 10),
          [0.8 * Math.cos(w * GRAD), 0.8 * Math.sin(w * GRAD), 1.25],
          [90, 0, 0],
        ),
        'stahl',
      ),
  );
  lage(0.62, 2.75, 'kupferNeu');
  lage(0.44, 3.0, stoff('glatt', { farbe: '#3a4a52', rau: 0.3 }));
  const FASER = ['#8fe8ff', '#ffd27a', '#ffffff', '#9dffc8', '#ff9fb0', '#c9b0ff'];
  const pulse = FASER.map((f, i) => {
    const m = neuerStoff('glatt', { farbe: '#20303a', glut: f, glutstaerke: 3 }),
      w = i * 60 * GRAD;
    const o = new THREE.Mesh(
      lege(zyl(0.075, 0.075, 3.5, 10), [0.24 * Math.cos(w), 0.24 * Math.sin(w), 1.75], [90, 0, 0]),
      m,
    );
    b.dazu(o, Q.pos, [0, Q.dreh, 0]);
    return m;
  });
  // Landungsstation, wo das Kabel an Land kommt
  const F = new Platz(b, [8.4, Y(8.4, 8.6), 8.6], 40);
  F.nimm(kasten(3.4, 2.2, 2.6, 0.05), beton, [0, 1.1, 0])
    .nimm(kasten(3.8, 0.25, 3.0, 0.04), beton, [0, 2.3, 0])
    .nimm(quader(0.9, 1.7, 0.08, 'y'), stahl, [-0.8, 0.9, 1.32])
    .nimm(kasten(0.9, 0.5, 0.06, 0.02), nachtglas('#ffe0a8', 1.6), [0.7, 1.5, 1.32]);

  /* ---------------------------------------------------------------- Das Netz: Knoten, Fasern, Pakete */
  const KN: Record<string, V3> = {
    a: [...G.welt([2.0, 0, 4.0])] as V3,
    l: [...L.welt([1.6, 0, 3.4])] as V3,
    c: [...C.welt([2.2, 0, 5.6])] as V3,
    d: [9.6, 0, -6.6],
    f: [...F.welt([0.4, 0, 2.6])] as V3,
    h: [-9.8, 0, 3.2],
    e: [0.6, 0, 0.2],
    i: [-1.6, 0, 14.6],
    m: [-14.8, 0, -3.4],
  };
  for (const k of Object.values(KN)) k[1] = Y(k[0], k[2]);
  const kern = stoff('glatt', { farbe: '#0f2229', glut: '#5fd2e6', glutstaerke: 0.85 });
  const wege = new Map<string, THREE.CatmullRomCurve3>();
  const faser = (a: string, c: string, bauch = 0): void => {
    const A = KN[a]!,
      B = KN[c]!,
      dx = B[0] - A[0],
      dz = B[2] - A[2];
    const p = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10,
        s = Math.sin(Math.PI * t) * bauch,
        x = A[0] + dx * t - dz * s,
        q = A[2] + dz * t + dx * s;
      return new THREE.Vector3(x, Y(x, q) + 0.2, q);
    });
    const k = new THREE.CatmullRomCurve3(p);
    wege.set(a + c, k);
    b.nimm(
      rohr(
        p.map((v): V3 => [v.x, v.y - 0.12, v.z]),
        0.2,
        { seg: 6, stuecke: 30, flach: 0.4 },
      ),
      dunkel,
    ).nimm(
      rohr(
        p.map((v): V3 => [v.x, v.y + 0.02, v.z]),
        0.06,
        { seg: 5, stuecke: 30 },
      ),
      kern,
    );
  };
  faser('a', 'h', 0.06);
  faser('a', 'i', -0.1);
  faser('l', 'm', 0.05);
  faser('m', 'c', -0.05);
  faser('m', 'h', 0.04);
  faser('h', 'c', 0.08);
  faser('h', 'e', -0.06);
  faser('e', 'c', 0.05);
  faser('e', 'd', 0.06);
  faser('c', 'd', -0.05);
  faser('e', 'f', -0.05);
  faser('d', 'f', 0.1);
  faser('i', 'f', 0.12);
  faser('h', 'i', 0.1);
  faser('i', 'e', 0.05);
  for (const [k, p] of Object.entries(KN)) {
    W.nimm(
      kasten(1.05, 1.15, 0.6, 0.06),
      stoff('metall', { farbe: '#6d7a7c', farbe2: '#5a6668', rau: 0.6, metall: 0.25 }),
      [p[0], p[1] + 0.6, p[2]],
      [0, k.charCodeAt(0) * 23, 0],
    );
    W.nimm(kugel(0.1, [1, 1, 1], 8), stoff('glatt', { farbe: '#123', glut: '#9dffc8', glutstaerke: 4 }), [
      p[0],
      p[1] + 1.28,
      p[2],
    ]);
  }
  /** Eine Nachricht: sechs Stufen, jede ein Paket. Sie reisen getrennt und stehen am Ziel wieder in ihrer Reihenfolge. */
  interface Nachricht {
    ziel: string;
    routen: string[];
    farbe: string;
    start: number;
  }
  const strecke = (route: string): { l: number; ort: (s: number, v: THREE.Vector3) => void } => {
    const teile: { k: THREE.CatmullRomCurve3; um: boolean; l: number }[] = [];
    for (let i = 0; i + 1 < route.length; i++) {
      const vor = wege.get(route[i]! + route[i + 1]!),
        k = vor ?? wege.get(route[i + 1]! + route[i]!)!;
      teile.push({ k, um: !vor, l: k.getLength() });
    }
    return {
      l: teile.reduce((s, t) => s + t.l, 0),
      ort: (s, v) => {
        for (const t of teile) {
          if (s <= t.l || t === teile.at(-1)) {
            const q = Math.min(1, Math.max(0, s / t.l));
            t.k.getPointAt(t.um ? 1 - q : q, v);
            return;
          }
          s -= t.l;
        }
      },
    };
  };
  const NACH: Nachricht[] = [
    { ziel: 'c', routen: ['ahc', 'aifec', 'ahec', 'ahmc', 'aiec', 'ahefdc'], farbe: '#ffb84d', start: 0 },
    {
      ziel: 'f',
      routen: ['lmcdf', 'lmhef', 'lmcef', 'lmhif', 'lmcedf', 'lmhef'],
      farbe: '#8feaff',
      start: 9,
    },
  ];
  const packen = NACH.map((n, j) => {
    const s = n.routen.map(strecke),
      Z = KN[n.ziel]!,
      w = j ? -0.7 : 0.09;
    const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.5, 1, 0.5).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({
        color: '#20303a',
        emissive: new THREE.Color(n.farbe),
        emissiveIntensity: 1.5,
        roughness: 0.4,
      }),
      6,
    );
    mesh.frustumCulled = false;
    g.add(mesh);
    return {
      n,
      s,
      mesh,
      platz: n.routen.map((_, i): V3 => [
        Z[0] + Math.cos(w) * (i * 0.72 - 1.8),
        Z[1] + (j ? 0.1 : 0.1),
        Z[2] + 1.3 + Math.sin(w) * (i * 0.72 - 1.8) * -1,
      ]),
    };
  });

  /* ---------------------------------------------------------------- Lampen, Bänke, Bäume */
  for (const t of [0.22, 0.4, 0.6, 0.77]) {
    const m = weg.getPointAt(t);
    quer.crossVectors(weg.getTangentAt(t), up).normalize();
    const a = m.clone().addScaledVector(quer, 2.7),
      y0 = Y(a.x, a.z);
    b.nimm(
      rohr(
        [
          [a.x, y0, a.z],
          [a.x, y0 + 4.2, a.z],
          [a.x - quer.x * 0.5, y0 + 4.7, a.z - quer.z * 0.5],
          [a.x - quer.x * 1.2, y0 + 4.75, a.z - quer.z * 1.2],
        ],
        0.05,
        { seg: 6 },
      ),
      stahl,
    ).nimm(kasten(0.5, 0.08, 0.24, 0.02), warm, [a.x - quer.x * 1.2, y0 + 4.68, a.z - quer.z * 1.2]);
  }
  const BA = new Platz(b, [4.4, Y(4.4, -9.2), -9.2], -20);
  BA.nimm(kasten(1.9, 0.07, 0.5, 0.02), 'holz', [0, 0.45, 0]).nimm(
    kasten(1.9, 0.4, 0.06, 0.02),
    'holz',
    [0, 0.78, -0.26],
  );
  for (const s of [-1, 1]) BA.nimm(quader(0.07, 0.45, 0.45, 'y'), stahl, [s * 0.75, 0.22, 0]);
  mensch(BA.welt([-0.3, 0, -0.02]), -20, { haltung: 'hochsitz', haar: 'lang' });
  BA.nimm(kasten(0.36, 0.02, 0.26, 0.005), dunkel, [-0.3, 0.68, 0.42]).nimm(
    quader(0.36, 0.24, 0.015, 'y'),
    stoff('glatt', { farbe: '#101820', glut: '#d6ecff', glutstaerke: 1.4 }),
    [-0.3, 0.8, 0.56],
    [18, 0, 0],
  );
  mensch([1.8, Y(1.8, -5.4), -5.4], 60, { haltung: 'gehen' });
  mensch([2.6, Y(2.6, -5.0), -5.0], 60, { haltung: 'gehen' });
  mensch([9.8, Y(9.8, -8.6), -8.6], 170, { haltung: 'zeigen' });
  mensch(F.welt([-2.4, 0, 1.4]), 120, { gewandfarbe: '#d9762e', hut: 'helm', hutfarbe: '#e8e4d8' });
  g.add(b.fertig());

  const frei = (x: number, q: number): boolean =>
    kueste(x, q) < -3 &&
    nah(x, q) > 3.6 &&
    Object.values(KN).every((p) => Math.hypot(p[0] - x, p[2] - q) > 1.8);
  const baeume = gel.streuung(
    u.stufe === 'niedrig' ? 26 : 44,
    5,
    (x, q) =>
      frei(x, q) &&
      Math.hypot(x, q) < 28.6 &&
      (q < -17.5 || x < -25.5) &&
      Math.hypot(x - KU[0], q - KU[2]) > 8.6,
  );
  g.add(
    wald(
      baeume.filter((_, i) => i % 3 > 0),
      4.6,
      'nadel',
      4,
      ['#23402f', '#2f5240', '#1b3226'],
    ),
    wald(
      baeume.filter((_, i) => i % 3 === 0),
      3.8,
      'laub',
      9,
      ['#3f5a34', '#55703f', '#2f4427'],
    ),
  );
  const n = u.stufe === 'niedrig' ? 700 : u.stufe === 'mittel' ? 1900 : 3400;
  const haeuser: [V3, number][] = [
    [C.pos, 9.4],
    [G.pos, 5],
    [L.pos, 4.4],
    [KU, 7.4],
    [F.pos, 2.7],
    [DY.pos, 1.7],
  ];
  g.add(
    gras(
      gel.streuung(
        n,
        14,
        (x, q) => frei(x, q) && haeuser.every(([p, R]) => Math.hypot(p[0] - x, p[2] - q) > R),
      ),
      0.42,
      '#47603a',
      '#7f8f55',
      { wind: 0.1, halme: 8, breite: 0.035 },
    ),
  );
  const dampf = rauch({ h: 3, r: 0.25, n: 24, farbe: '#c9c4bc', deck: 0.2, tempo: 0.12, wind: 0.5, seed: 4 });
  const sch = S.welt([2.1, 4.6, 0]);
  dampf.position.set(...sch);
  g.add(dampf);

  const licht = (p: V3, f: string, s: number): void => {
    const l = new THREE.PointLight(f, s, 0, 1.9);
    l.position.set(...p);
    g.add(l);
  };
  licht(C.welt([-1, CH + 2.7, 2.4]), '#ffe2b4', 13);
  licht(G.welt([-0.5, 2.3, 0.2]), '#ffdca4', 7);
  licht(L.welt([0.3, 2.4, 0.9]), '#dcecff', 6);
  licht([-7.6, 5.2, 21], '#ffe6c0', 9);
  licht([13, 4, -5.6], '#ffb06a', 9);

  const www = O1.welt([-5.6, 1.95, -0.5]),
    v = new THREE.Vector3(),
    M = new THREE.Matrix4(),
    klein = new THREE.Vector3(),
    quat = new THREE.Quaternion(),
    tang = new THREE.Vector3();
  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#0b1c29',
      horizont: '#3f727c',
      boden: '#1a2a30',
      sonne: '#f08f4e',
      richtung: [0.1, -0.02, -0.995],
      staerke: 0.3,
    },
    sonne: { farbe: '#a9c9d8', staerke: 1.0, richtung: [-0.45, 0.8, 0.5] },
    umgebung: 0.55,
    belichtung: 1.14,
    sterne: sterne(90, 420, 5),
    kamera: { azimut: 0.0, hoehe: 0.42, abstand: 24, ziel: [0, 1.6, 0] },
    punkte: {
      internet: [KN.h![0], KN.h![1] + 1.9, KN.h![2]],
      glasfaser: [Q.pos[0] + QX * 2, -0.4, Q.pos[2] + QZ * 2],
      www,
      pc: AL.welt([0, 1.0, 0.4]),
      mobiltelefon: TE.welt([0, 2.6, 0.5]),
    },
    takt: (_dt, t) => {
      g.updateWorldMatrix(true, false);
      enden.forEach((e, i) => e.copy(endenOrt[i]!).applyMatrix4(g.matrixWorld));
      const s = (t * 0.026 + 0.3) % 1;
      weg.getPointAt(s, v);
      weg.getTangentAt(s, tang);
      quer.crossVectors(tang, up).normalize();
      wagen.position.set(v.x + quer.x * 1.05, Y(v.x, v.z) + 0.15, v.z + quer.z * 1.05);
      wagen.rotation.y = Math.atan2(-tang.z, tang.x);
      let nr = 0;
      zellen.forEach((q, i) => {
        if (Math.abs(q.t - s) < Math.abs(zellen[nr]!.t - s)) nr = i;
      });
      zellen.forEach((q, i) => {
        q.wert += ((i === nr ? 1 : 0) - q.wert) * 0.12;
        q.m1.opacity = 0.2 + 0.6 * q.wert;
        q.m2.opacity = 0.13 * q.wert;
      });
      const fp = funk.geometry.getAttribute('position') as THREE.BufferAttribute,
        k = zellen[nr]!.kopf;
      fp.setXYZ(0, wagen.position.x, wagen.position.y + 1.9, wagen.position.z);
      fp.setXYZ(1, k.x, k.y, k.z);
      fp.needsUpdate = true;
      funk.computeLineDistances();
      pulse.forEach(
        (m, i) => (m.emissiveIntensity = 0.5 + 3.4 * (Math.sin(t * (5 + i * 1.7) + i) > 0.1 ? 1 : 0)),
      );
      for (const { n: na, s: st, mesh, platz } of packen) {
        const T = 21,
          p = (t + na.start + 6) % T;
        for (let i = 0; i < 6; i++) {
          const weit = (p - i * 0.55) * 4.6,
            l = st[i]!.l,
            an = Math.min(1, Math.max(0, weit / 0.8)),
            aus = 1 - Math.min(1, Math.max(0, (p - T + 1.2) / 1));
          const ziel = platz[i]!,
            ein2 = Math.min(1, Math.max(0, (weit - l) / 2.4));
          st[i]!.ort(Math.min(weit, l), v);
          v.set(
            v.x + (ziel[0] - v.x) * ein2,
            v.y + (ziel[1] - v.y) * ein2 + Math.sin(Math.PI * ein2) * 0.9,
            v.z + (ziel[2] - v.z) * ein2,
          );
          const hh = (0.45 + i * 0.3) * an * aus;
          mesh.setMatrixAt(
            i,
            M.compose(v, quat.identity(), klein.set(an * aus + 1e-4, hh + 1e-4, an * aus + 1e-4)),
          );
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
};
export default bau;
