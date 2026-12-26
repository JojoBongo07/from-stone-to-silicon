import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur } from '../../three/figuren.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  kasten,
  kugel,
  polar,
  quader,
  ring,
  rohr,
  rundum,
  tuch,
  unruhe,
  zyl,
  type P2,
  type V3,
} from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  akazie,
  busch,
  gras,
  huegel,
  laubbaum,
  randStoff,
  stab,
  streu,
  stufe,
} from '../../three/landschaft.ts';
import { feldstein } from '../../three/natur.ts';
import { S, stoff } from '../../three/stoff.ts';
import { tier } from '../../three/tiere.ts';
import type { Szenenbau } from '../welt.ts';
import { Platz, arkade, karren, kiste, krug, sack, wasserrad } from './teile.ts';

/** Mittag bei Arles: Eine Wasserleitung treibt sechzehn Räder; daneben Kran, Gussmauer und Fernstraße. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 26;
  const h = huegel(23, 0.5, 8);
  // Die Mühle steht schräg im Bild: örtlich +z hangabwärts, +x die sichtbare Seite
  const WINKEL = -38,
    a = WINKEL * GRAD,
    MX = 4.6,
    MZ = -3.4,
    HOCH = 13.6,
    HALB = 8.8,
    STUFE = 1.7,
    LANG = 2.2;
  const ort = (x: number, z: number): [number, number] => {
    const dx = x - MX,
      dz = z - MZ;
    return [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)];
  };
  // Straße und Abflusskanal als Linien in der Ebene
  const strasse = (t: number): [number, number] => [-26 + 34.5 * t, 3.2 + 9.5 * t + 12.2 * t ** 3];
  const kanal = (t: number): [number, number] => [-3.2 - 9.6 * t - 1.1 * Math.sin(t * 5), 6.2 + 17.6 * t];
  const naehe = (f: (t: number) => [number, number], x: number, z: number): number => {
    let d = 99;
    for (let i = 0; i <= 40; i++) {
      const p = f(i / 40);
      d = Math.min(d, Math.hypot(p[0] - x, p[1] - z));
    }
    return d;
  };
  const gel = new Gelaende(
    r,
    (x, z) => {
      const [lx, lz] = ort(x, z);
      const hang = HOCH * Math.min(1, Math.max(0, (HALB - lz) / (2 * HALB)));
      const seite = stufe(-15, -6.4, lx) * (1 - 0.88 * stufe(7.5, 17, lx));
      const flur = naehe(strasse, x, z),
        graben = naehe(kanal, x, z);
      const bauplatz = stufe(8, 4, Math.hypot(x - 14.5, z - 8.5));
      const roh =
        hang * seite * (1 - bauplatz) +
        h(x, z) * stufe(2.4, 6, flur) * (1 - bauplatz) * stufe(1.5, 4, graben);
      const unter = Math.abs(lx) < 6.2 && Math.abs(lz) < HALB + 0.4 ? 0.7 : 0;
      return roh - unter - 1.25 * stufe(1.7, 0.95, graben);
    },
    -0.55,
  );
  const kahl = (x: number, z: number): number => {
    const [lx, lz] = ort(x, z);
    return Math.max(
      stufe(3.4, 2.4, naehe(strasse, x, z)),
      stufe(7.6, 5, Math.hypot(x - 14.5, z - 8.5)),
      stufe(8.4, 6.4, Math.abs(lx)) * stufe(12.5, 10.2, Math.abs(lz)),
    );
  };
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#b19a70', farbe2: '#cdb88f', farbe3: '#8b8a4c', skala: 0.5 }),
      (x, z) => 0.85 * (1 - kahl(x, z)),
      130,
    ),
  );
  g.add(gel.rand(randStoff('#a38c64', '#c9bfa2', '#5b8791'), 1.35 * 2.6));
  g.add(gel.spiegel({ farbe: '#4d8088', farbe2: '#a9c6c4', skala: 0.4 }));

  const b = new Bau(),
    z = zufall(12),
    y = (x: number, q: number): number => gel.y(x, q);
  const kalk = stoff('mauer', {
    farbe: '#d3c4a0',
    farbe2: '#b3a27c',
    farbe3: '#e2d6b8',
    p: [0.78, 0.38, 0.024, 0],
    skala: 1,
  });
  const klein = stoff('mauer', {
    farbe: '#c9b78f',
    farbe2: '#a8946b',
    farbe3: '#dccfa9',
    p: [0.44, 0.21, 0.018, 0],
    skala: 1,
  });
  const ziegel = stoff('schindel', {
    farbe: '#b3714c',
    farbe2: '#96593a',
    farbe3: '#cf8357',
    p: [0.42, 0.55, 0, 0],
    skala: 1,
  });
  const wasser = stoff('wasser', { farbe: '#5f959b', farbe2: '#cfe3e0', skala: 1.2 });
  const gischt = stoff('wasser', {
    farbe: '#b9d6d8',
    farbe2: '#ffffff',
    skala: 2.6,
    doppelseitig: true,
    deckkraft: 0.86,
  });
  const dunkel = stoff('glatt', { farbe: '#2a221b' });

  /* ----------------------------------------------------------------- Die Mühle */
  const M = new Platz(b, [MX, 0, MZ], WINKEL);
  // Treppe in der Mitte
  const treppe: P2[] = [
      [-HALB, -2],
      [-HALB, HOCH],
    ],
    n = 48;
  for (let i = 0; i < n; i++)
    treppe.push(
      [-HALB + ((i + 1) * 2 * HALB) / n, HOCH - (i * HOCH) / n],
      [-HALB + ((i + 1) * 2 * HALB) / n, HOCH - ((i + 1) * HOCH) / n],
    );
  treppe.push([HALB, -2]);
  M.nimm(extr(treppe, 2.4), 'kalkstein', [0, 0, 0], [0, -90, 0]);
  const raeder: THREE.Object3D[] = [];
  let muster: THREE.Group | null = null;
  const OFFEN = 7;
  for (let i = 0; i < 8; i++) {
    const boden = HOCH - STUFE * (i + 1),
      q = -HALB + LANG * (i + 0.5);
    for (const s of [-1, 1]) {
      const auf = i === OFFEN && s > 0;
      // Mahlkammer mit Pultdach; die unterste rechts ist aufgeschnitten
      const H = 2.95;
      M.nimm(quader(3.0, 2.2, LANG, 'y'), kalk, [s * 2.72, boden - 1.1, q]);
      if (!auf) {
        M.nimm(quader(3.0, H, LANG - 0.02, 'y'), klein, [s * 2.72, boden + H / 2, q]);
        M.nimm(quader(3.3, 0.14, LANG + 0.55, 'y'), ziegel, [s * 2.72, boden + H + 0.12, q + 0.1], [9, 0, 0]);
        M.nimm(quader(0.6, 0.62, 0.06, 'y'), dunkel, [s * 2.72, boden + H - 0.75, q + LANG / 2 + 0.01]);
      } else {
        M.nimm(quader(0.24, H, LANG, 'y'), klein, [s * 1.34, boden + H / 2, q]);
        M.nimm(quader(3.0, 0.9, 0.2, 'y'), klein, [s * 2.72, boden + 0.45, q - LANG / 2 + 0.1]);
      }
      // Radgrube: Sohle mit Wasser, niedrige Außenwand mit Pfeilern, damit die Räder zu sehen sind
      M.nimm(quader(1.5, 2.6, LANG, 'y'), kalk, [s * 5.0, boden - 1.32, q]);
      M.nimm(quader(0.3, 0.55, LANG, 'y'), kalk, [s * 5.62, boden + 0.25, q]);
      M.nimm(quader(0.42, 1.25, 0.42, 'y'), kalk, [s * 5.62, boden + 0.55, q]);
      M.nimm(quader(0.5, 0.12, 0.5), 'kalkstein', [s * 5.62, boden + 1.2, q]);
      M.nimm(quader(0.9, 0.03, LANG, 'y'), wasser, [s * 4.86, boden + 0.0, q]);
      // Gerinne über dem Rad
      M.nimm(quader(0.98, 0.1, LANG * 0.62), 'holz', [s * 4.86, boden + STUFE - 0.02, q - LANG * 0.3]);
      for (const k of [-1, 1])
        M.nimm(quader(0.06, 0.26, LANG * 0.62), 'holz', [
          s * 4.86 + k * 0.46,
          boden + STUFE + 0.1,
          q - LANG * 0.3,
        ]);
      M.nimm(quader(0.86, 0.05, LANG * 0.62, 'y'), wasser, [s * 4.86, boden + STUFE + 0.08, q - LANG * 0.3]);
      M.nimm(
        tuch(
          0.7,
          2,
          (v, w) => {
            const k = w * 1.62;
            return [
              s * 4.86 + (v - 0.5) * 0.66,
              boden + STUFE + 0.09 - 0.12 * k - 0.52 * k * k,
              q + 0.02 + k * 0.56,
            ];
          },
          6,
          12,
        ),
        gischt,
      );
      // Rad
      const p = M.welt([s * 4.86, boden + 0.84, q]);
      if (!muster) {
        muster = b.teil('rad', wasserrad(0.78, 0.62, { schaufeln: 16 }), p, [0, 90 + WINKEL, 0]);
        raeder.push(muster);
      } else {
        const k = muster.clone();
        k.position.set(...p);
        k.rotation.set(0, (90 + WINKEL) * GRAD, 0);
        g.add(k);
        raeder.push(k);
      }
      M.nimm(stab([s * 4.2, boden + 0.84, q], [s * 5.62, boden + 0.84, q], 0.05), 'holzDunkel');
    }
  }
  // Aufgeschnittene Kammer: Kammrad, Stockgetriebe, Mühlstein, Trichter
  const bod = HOCH - STUFE * 8,
    zq = -HALB + LANG * 7.5;
  const kammrad = M.teil(
    'kamm',
    (o) => {
      o.nimm(ring(0.46, 0.055, 26, 8), 'holz').nimm(stab([0, 0, -0.5], [0, 0, 0.5], 0.055), 'holzDunkel');
      rundum(18, (w) =>
        o.nimm(
          stab(
            [...polar(0.46, w)].map((v, k) => [v, polar(0.46, w)[2], 0][k]!) as V3,
            [polar(0.46, w)[0], polar(0.46, w)[2], 0.13],
            0.02,
            5,
          ),
          'holzHell',
        ),
      );
      for (const w of [0, 45, 90, 135])
        o.nimm(
          stab(
            [polar(0.44, w)[0], polar(0.44, w)[2], 0],
            [polar(0.44, w + 180)[0], polar(0.44, w + 180)[2], 0],
            0.03,
            5,
          ),
          'holz',
        );
    },
    [3.55, bod + 0.84, zq],
    [0, 90, 0],
  );
  M.nimm(stab([3.2, bod + 0.84, zq], [4.5, bod + 0.84, zq], 0.05), 'holzDunkel');
  const stein = M.teil(
    'stein',
    (o) => {
      o.nimm(stab([0, -0.75, 0], [0, 0.1, 0], 0.03), 'schmiedeeisen').nimm(
        zyl(0.5, 0.5, 0.2, 30, 0.03),
        'basalt',
        [0, 0.16, 0],
      );
      for (let i = 0; i < 6; i++)
        o.nimm(
          stab(
            [polar(0.12, i * 60)[0], -0.62, polar(0.12, i * 60)[2]],
            [polar(0.12, i * 60)[0], -0.38, polar(0.12, i * 60)[2]],
            0.02,
            5,
          ),
          'holzHell',
        );
      for (const s of [-0.63, -0.37]) o.nimm(zyl(0.16, 0.16, 0.03, 16), 'holz', [0, s, 0]);
      o.nimm(quader(0.5, 0.02, 0.06), 'schmiedeeisen', [0, 0.27, 0]);
    },
    [3.22, bod + 1.72, zq],
  );
  M.nimm(quader(1.6, 0.1, 1.7), 'holz', [2.9, bod + 1.52, zq]).nimm(
    zyl(0.52, 0.52, 0.18, 30, 0.02),
    'basalt',
    [3.22, bod + 1.66, zq],
  );
  for (const x of [2.2, 3.6])
    for (const k of [-0.75, 0.75])
      M.nimm(quader(0.12, 1.5, 0.12, 'y'), 'holzDunkel', [x, bod + 0.75, zq + k]);
  M.nimm(
    dreh(
      [
        [0.08, 0],
        [0.36, 0.42],
        [0.33, 0.42],
        [0.06, 0.03],
      ],
      4,
    ),
    'holzHell',
    [3.22, bod + 2.15, zq],
    [0, 45, 0],
  );
  M.nimm(kugel(0.3, [1, 0.3, 1], 12), stoff('sand', { farbe: '#dbb766', farbe2: '#c29c47' }), [
    3.22,
    bod + 2.5,
    zq,
  ]);
  figur(b, M.welt([2.0, bod + 0.02, zq + 0.3]), WINKEL + 75, {
    haltung: 'heben',
    gewand: 'kurz',
    gewandfarbe: '#c8b58d',
    farbe: '#a57a56',
  });
  // Verteiler oben und Zulauf der Leitung
  M.nimm(quader(11.6, 2.4, 2.6, 'y'), kalk, [0, HOCH - 0.6, -HALB - 1.3]);
  M.nimm(quader(10.7, 0.05, 1.5, 'y'), wasser, [0, HOCH + 0.62, -HALB - 1.35]);
  for (const k of [-0.62, 2.0])
    M.nimm(quader(11.6, 0.5, 0.3, 'y'), 'kalkstein', [0, HOCH + 0.7, -HALB - k - 0.4]);
  for (const s of [-1, 1])
    M.nimm(quader(0.3, 0.5, 2.9, 'y'), 'kalkstein', [s * 5.65, HOCH + 0.7, -HALB - 1.1]).nimm(
      quader(0.86, 0.05, 1.3, 'y'),
      wasser,
      [s * 4.86, HOCH + 0.16, -HALB - 0.3],
    );
  for (const s of [-1, 1])
    M.nimm(
      tuch(
        0.8,
        1,
        (v, w) => [s * 4.86 + (v - 0.5) * 0.8, HOCH + 0.62 - 0.46 * w * w, -HALB - 0.62 + w * 0.5],
        4,
        6,
      ),
      gischt,
    );

  /* Bogenbrücke der Wasserleitung über das Tal */
  const E = M.welt([-4.2, 0, -HALB - 1.4]),
    WA = 12,
    laenge = 24;
  const A = new Platz(
    b,
    [E[0] - Math.cos(WA * GRAD) * (laenge / 2), 0, E[2] + Math.sin(WA * GRAD) * (laenge / 2) - 0.4],
    WA,
  );
  const oben = HOCH + 0.35;
  A.nimm(
    arkade({ n: 5, weite: 3.35, pfeiler: 1.1, h: oben, kaempfer: oben - 2.9, tief: 1.7, rand: 1.4 }),
    kalk,
    [0, 0, 0],
  );
  A.nimm(quader(laenge, 0.24, 2.0, 'x'), 'kalkstein', [0, oben - 0.02, 0]);
  for (const s of [-1, 1]) A.nimm(quader(laenge, 0.62, 0.34, 'x'), klein, [0, oben + 0.38, s * 0.72]);
  A.nimm(quader(laenge, 0.05, 1.1, 'y'), wasser, [0, oben + 0.44, 0]);
  // Ein Stück der Leitung ist noch abgedeckt
  for (let i = 0; i < 9; i++)
    A.nimm(quader(1.14, 0.16, 1.9, 'x'), 'kalkstein', [-laenge / 2 + 0.7 + i * 1.2, oben + 0.78, 0]);
  for (let i = 0; i < 6; i++)
    A.nimm(quader(1.5, 0.3, 2.0, 'x'), 'kalkstein', [-laenge / 2 + 0.72 + i * 4.45, oben - 3.05, 0]);

  /* ----------------------------------------------------------------- Straße */
  const platte = dreh(
      [
        [0, 0],
        [0.36, 0],
        [0.34, 0.07],
        [0.3, 0.09],
        [0, 0.09],
      ],
      6,
    ),
    lagen: V3[] = [],
    rand: V3[] = [];
  const weg: { p: [number, number]; q: [number, number]; s: number }[] = [];
  let s0 = 0,
    alt = strasse(0);
  for (let i = 1; i <= 400; i++) {
    const p = strasse(i / 400);
    s0 += Math.hypot(p[0] - alt[0], p[1] - alt[1]);
    weg.push({ p, q: [p[0] - alt[0], p[1] - alt[1]], s: s0 });
    alt = p;
  }
  let naechst = 0,
    reihe = 0;
  const strassenhoehe = (x: number, q: number): number => Math.max(-0.02, y(x, q)) + 0.12;
  for (const w of weg) {
    if (w.s < naechst) continue;
    naechst += 0.56;
    reihe++;
    const l = Math.hypot(...w.q),
      nx = -w.q[1] / l,
      nz = w.q[0] / l;
    for (let k = -3; k <= 3; k++) {
      const d = k * 0.6 + (reihe % 2 ? 0.3 : 0) + zwischen(z, -0.05, 0.05);
      const x = w.p[0] + nx * d,
        q = w.p[1] + nz * d;
      if (Math.hypot(x, q) < r - 0.35) lagen.push([x, strassenhoehe(x, q) - 0.06 - Math.abs(d) * 0.03, q]);
    }
    for (const s of [-1, 1]) {
      const x = w.p[0] + nx * s * 2.36,
        q = w.p[1] + nz * s * 2.36;
      if (Math.hypot(x, q) < r - 0.3) rand.push([x, strassenhoehe(x, q) - 0.06, q]);
    }
  }
  g.add(
    streu(
      platte,
      stoff('stein', { farbe: '#8d857a', farbe2: '#6f685f', farbe3: '#a69d8e', skala: 0.8 }),
      lagen,
      { mass: [0.86, 1.08], seed: 4, neigung: 0.03 },
    ),
  );
  g.add(
    streu(unruhe(kasten(0.5, 0.3, 0.34, 0.05), 0.03, 4), S.kalkstein(), rand, { mass: [0.8, 1.1], seed: 8 }),
  );
  // Schnitt durch den Straßenkörper am Scheibenrand: Bruchstein, Schotter, Kies, Pflaster
  const [ex, ez] = strasse(0.985),
    mitteW = Math.atan2(ex, ez);
  (
    [
      [-1.95, -1.15, 'mauer', '#9a8f7c', '#746a59'],
      [-1.15, -0.62, 'granit', '#7f7463', '#5e5446'],
      [-0.62, -0.12, 'sand', '#8a6f4c', '#735a3b'],
    ] as const
  ).forEach(([y0, y1, art, f1, f2], i) => {
    const w = (2.7 - i * 0.14) / r;
    b.nimm(
      tuch(
        4.6,
        y1 - y0,
        (v, k) => {
          const q = mitteW - w + 2 * w * v;
          return [Math.sin(q) * (r + 0.04), y0 + (y1 - y0) * k + 0.03, Math.cos(q) * (r + 0.04)];
        },
        24,
        2,
      ),
      stoff(art, {
        farbe: f1,
        farbe2: f2,
        farbe3: i === 1 ? '#c9bda4' : '#4e4435',
        p: [0.62, 0.4, 0.06, 0],
        doppelseitig: true,
      }),
    );
  });
  // Brücke über den Abfluss
  const kreuz = kanal(0.36),
    B = new Platz(b, [kreuz[0], -1.0, kreuz[1]], -28);
  for (const s of [-1, 1])
    B.nimm(arkade({ n: 1, weite: 2.3, pfeiler: 0.7, h: 1.28, kaempfer: 0.02, tief: 0.4, rand: 1.1 }), kalk, [
      0,
      0,
      s * 2.3,
    ]).nimm(quader(4.6, 0.3, 0.5, 'x'), 'kalkstein', [0, 1.42, s * 2.36]);
  B.nimm(quader(4.6, 0.12, 4.4), 'kalkstein', [0, 1.05, 0]);

  // Reisewagen, Fußgänger, Meilenstein
  const W1 = strasse(0.3),
    R = new Platz(b, [W1[0], strassenhoehe(W1[0], W1[1]) + 0.04, W1[1]], -20);
  karren(R, { r: 0.58, b: 2.2, t: 1.15, bord: 0.4 });
  for (let i = 0; i < 5; i++)
    R.nimm(sack(0.28), stoff('gewebe', { farbe: '#c4a876', farbe2: '#9d8354' }), [
      -0.75 + (i % 3) * 0.6,
      0.74,
      i > 2 ? 0.28 : -0.26,
    ]);
  for (const s of [-1, 1])
    tier(b, 'pferd', R.welt([2.75, -0.02, s * 0.42]), R.dreh, {
      mass: 0.88,
      farbe: s > 0 ? '#6b4a32' : '#8a6a4a',
      schritt: 0.7,
    });
  figur(b, R.welt([1.05, 0.82, 0.1]), R.dreh + 90, {
    haltung: 'hochsitz',
    gewand: 'kurz',
    gewandfarbe: '#8f4a34',
    farbe: '#a57a56',
  });
  const W2 = strasse(0.62);
  figur(b, [W2[0] - 0.6, strassenhoehe(W2[0], W2[1]) + 0.03, W2[1]], 40, {
    haltung: 'gehen',
    gewand: 'lang',
    gewandfarbe: '#e4dcc6',
    farbe: '#a87d59',
  });
  figur(b, [W2[0] + 0.4, strassenhoehe(W2[0], W2[1]) + 0.03, W2[1] - 0.7], 44, {
    haltung: 'gehen',
    gewand: 'lang',
    gewandfarbe: '#7d8c86',
    farbe: '#a57a56',
    groesse: 1.62,
  });
  const W3 = strasse(0.52),
    meile: V3 = [W3[0] + 1.6, y(W3[0] + 1.6, W3[1] - 3.1), W3[1] - 3.1];
  b.nimm(zyl(0.29, 0.26, 2.0, 24, 0.03), 'kalkstein', [meile[0], meile[1] + 1.35, meile[2]]).nimm(
    kasten(0.78, 0.5, 0.78, 0.04),
    'kalkstein',
    [meile[0], meile[1] + 0.2, meile[2]],
  );
  for (let i = 0; i < 6; i++)
    b.nimm(
      quader(i % 2 ? 0.26 : 0.34, 0.045, 0.02),
      stoff('glatt', { farbe: '#7d3a27' }),
      [
        meile[0] + Math.sin(12 * GRAD) * 0.275,
        meile[1] + 2.05 - i * 0.14,
        meile[2] + Math.cos(12 * GRAD) * 0.275,
      ],
      [0, 12, 0],
    );

  /* ----------------------------------------------------------------- Kran mit Tretrad */
  const K = new Platz(b, [12.2, y(12.2, 9.6), 9.6], 24),
    SP: V3 = [0, 9.2, 2.5];
  for (const s of [-1, 1])
    K.nimm(
      rohr(
        [
          [s * 1.15, 0, 0],
          [s * 0.62, 4.6, 1.25],
          [s * 0.16, 9.3, 2.52],
        ],
        (t) => 0.15 - 0.03 * t,
        { seg: 9 },
      ),
      'holz',
    );
  for (const t of [0.24, 0.46, 0.68, 0.86])
    K.nimm(
      stab([-1.15 + t * 0.99 - 0.12, t * 9.2, t * 2.5], [1.15 - t * 0.99 + 0.12, t * 9.2, t * 2.5], 0.07),
      'holzDunkel',
    );
  for (const s of [-1, 1])
    K.nimm(stab(SP, [s * 3.6, 0.05, -5.2], 0.03, 6), 'seil').nimm(
      stab([s * 3.6, -0.2, -5.2], [s * 3.55, 0.6, -5.3], 0.07),
      'holzDunkel',
    );
  K.nimm(quader(3.6, 0.24, 0.3), 'holzDunkel', [0.5, 0.12, 0]);
  const RAD: V3 = [2.3, 2.05, 0];
  const tretrad = K.teil(
    'tretrad',
    (o) => {
      for (const s of [-0.52, 0.52]) {
        o.nimm(
          dreh(
            [
              [1.72, -0.05],
              [1.9, -0.05],
              [1.9, 0.05],
              [1.72, 0.05],
              [1.72, -0.05],
            ],
            44,
          ),
          'holz',
          [0, 0, s],
          [90, 0, 0],
        );
        for (let i = 0; i < 4; i++)
          o.nimm(
            stab(
              [polar(1.75, i * 45)[0], polar(1.75, i * 45)[2], s],
              [polar(1.75, i * 45 + 180)[0], polar(1.75, i * 45 + 180)[2], s],
              0.06,
              6,
            ),
            'holzDunkel',
          );
      }
      for (let i = 0; i < 30; i++)
        o.nimm(
          quader(0.34, 0.04, 1.06, 'z'),
          'holzHell',
          [polar(1.8, i * 12)[0], polar(1.8, i * 12)[2], 0],
          [0, 0, i * 12 + 90],
        );
      o.nimm(stab([0, 0, -2.9], [0, 0, 0.8], 0.14, 14), 'holzDunkel');
    },
    RAD,
    [0, 90, 0],
  );
  for (const x of [1.55, 3.05])
    K.nimm(stab([x, 0, -0.8], [x, 2.05, 0], 0.09), 'holzDunkel').nimm(
      stab([x, 0, 0.8], [x, 2.05, 0], 0.09),
      'holzDunkel',
    );
  figur(b, K.welt([2.3, 0.28, 0.3]), 24, {
    haltung: 'gehen',
    gewand: 'schurz',
    gewandfarbe: '#c9b487',
    farbe: '#a07450',
  });
  figur(b, K.welt([2.55, 0.3, -0.42]), 24, {
    haltung: 'gehen',
    gewand: 'schurz',
    gewandfarbe: '#b59d6c',
    farbe: '#8f6545',
  });
  const last = K.teil(
    'last',
    (o) => {
      o.nimm(quader(1.35, 0.72, 0.82, 'x'), 'kalkstein');
      for (const s of [-1, 1]) o.nimm(stab([0, 1.05, 0], [s * 0.5, 0.36, 0], 0.028, 6), 'seil');
      for (const s of [-0.12, 0, 0.12])
        o.nimm(
          dreh(
            [
              [0, -0.03],
              [0.17, -0.03],
              [0.14, 0],
              [0.17, 0.03],
              [0, 0.03],
            ],
            18,
          ),
          'holzHell',
          [s, 1.18, 0],
          [0, 0, 90],
        );
      o.nimm(kasten(0.4, 0.42, 0.16, 0.02), 'holzDunkel', [0, 1.18, 0]);
    },
    [SP[0], 4.2, SP[2]],
  );
  const seile = K.teil(
    'seile',
    (o) => {
      for (const s of [-0.13, -0.04, 0.05, 0.14]) o.nimm(stab([s, -1, 0], [s, 0, 0], 0.022, 6), 'seil');
    },
    [SP[0], SP[1] - 0.1, SP[2]],
  );
  K.nimm(kasten(0.5, 0.5, 0.26, 0.03), 'holzDunkel', [SP[0], SP[1] - 0.15, SP[2]]).nimm(
    stab([0.2, SP[1] - 0.2, SP[2] - 0.1], [0.4, 2.15, 0.1], 0.024, 6),
    'seil',
  );
  // Quadermauer, auf die der Block kommt
  for (const [lage, zahl] of [
    [0, 4],
    [1, 4],
    [2, 3],
  ] as const)
    for (let i = 0; i < zahl; i++)
      K.nimm(kasten(1.38, 0.7, 0.86, 0.03, 'x'), 'kalkstein', [
        -2.1 + i * 1.42 + (lage % 2) * 0.35,
        0.35 + lage * 0.72,
        2.5,
      ]);
  figur(b, K.welt([-1.6, 1.44 + 0.72, 2.4]), 24 + 110, {
    haltung: 'zeigen',
    gewand: 'kurz',
    gewandfarbe: '#d8ccb0',
    farbe: '#a57a56',
  });

  /* ----------------------------------------------------------------- Gussmauer aus Beton */
  const C = new Platz(b, [18.2, y(18.2, 4.2), 4.2], -24),
    beton = stoff('beton', { farbe: '#a69b88', farbe2: '#867b69', farbe3: '#c0b6a2', skala: 1.6 });
  const back = stoff('mauer', {
    farbe: '#ab6f56',
    farbe2: '#8f5641',
    farbe3: '#cbb297',
    p: [0.42, 0.13, 0.02, 0],
  });
  // Von links nach rechts: fertig, halb hoch, in Schalung
  for (const [x, w, hh] of [
    [-2.6, 1.7, 2.7],
    [-1.0, 1.5, 1.9],
    [0.4, 1.3, 1.15],
  ] as const) {
    C.nimm(quader(w, hh, 0.86, 'y'), beton, [x, hh / 2 - 0.05, 0]);
    for (const s of [-1, 1]) C.nimm(quader(w, hh - 0.12, 0.12, 'y'), back, [x, hh / 2 - 0.1, s * 0.48]);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      C.nimm(quader(2.6, 0.27, 0.05, 'x'), i % 2 ? 'holz' : 'holzHell', [2.35, 0.16 + i * 0.29, s * 0.55]);
    for (const x of [1.3, 2.35, 3.4])
      C.nimm(quader(0.09, 1.7, 0.09, 'y'), 'holzDunkel', [x, 0.8, s * 0.62]).nimm(
        stab([x, 1.3, s * 0.66], [x, 0.02, s * 1.5], 0.04),
        'holz',
      );
  }
  C.nimm(
    unruhe(quader(2.4, 0.9, 1.04), 0.03, 3),
    stoff('beton', { farbe: '#8d8475', farbe2: '#6f6657', skala: 2, rau: 0.4 }),
    [2.35, 0.42, 0],
  );
  const [ka] = figur(b, C.welt([2.0, 0, 1.75]), C.dreh + 176, {
    haltung: 'heben',
    gewand: 'schurz',
    gewandfarbe: '#b8a071',
    farbe: '#8f6545',
  });
  b.nimm(
    dreh(
      [
        [0, 0],
        [0.16, 0],
        [0.24, 0.2],
        [0.22, 0.2],
      ],
      14,
    ),
    'stroh',
    [ka[0], ka[1], ka[2]],
    [30, 0, 20],
  );
  // Mischplatz: Kalk, Puzzolan, Trog
  const X = new Platz(b, [15.6, y(15.6, 12.6), 12.6], 12);
  X.nimm(
    unruhe(
      dreh(
        [
          [0.95, 0],
          [0.6, 0.35],
          [0.2, 0.68],
          [0, 0.7],
        ],
        22,
      ),
      0.05,
      3,
    ),
    stoff('sand', { farbe: '#7c6a63', farbe2: '#5d4f4a' }),
    [1.4, 0, 0.2],
  );
  X.nimm(
    unruhe(
      dreh(
        [
          [0.7, 0],
          [0.42, 0.28],
          [0.14, 0.48],
          [0, 0.5],
        ],
        20,
      ),
      0.04,
      4,
    ),
    stoff('sand', { farbe: '#eee9df', farbe2: '#d8d1c2' }),
    [-1.5, 0, -0.2],
  );
  for (const [bb, t, x, q] of [
    [2.0, 0.08, 0, -0.6],
    [2.0, 0.08, 0, 0.6],
    [0.08, 1.2, -1, 0],
    [0.08, 1.2, 1, 0],
  ] as const)
    X.nimm(quader(bb, 0.34, t), 'holz', [x, 0.17, q]);
  X.nimm(quader(1.9, 0.2, 1.1), beton, [0, 0.1, 0]);
  const [xa] = figur(b, X.welt([0.1, 0, 1.3]), X.dreh + 180, {
    haltung: 'arbeiten',
    gewand: 'schurz',
    gewandfarbe: '#a98f5e',
    farbe: '#a07450',
  });
  b.nimm(stab([xa[0], xa[1] + 0.35, xa[2] + 0.1], X.welt([0.05, 0.22, 0.1]), 0.022), 'holzHell');
  X.nimm(krug(0.75), 'ton', [-0.6, 0, -1.3]).nimm(krug(0.62), 'tonHell', [0, 0, -1.4]);

  /* ----------------------------------------------------------------- Träger, Korn, Vorplatz */
  const stufeY = (lz: number): number => HOCH * Math.min(1, Math.max(0, (HALB - lz) / (2 * HALB)));
  for (const [x, lz, w, art] of [
    [0.45, 5.4, 180, 'schulterlast'],
    [-0.5, 1.2, 180, 'schulterlast'],
    [0.5, -4.4, 0, 'gehen'],
  ] as const) {
    const [hh] = figur(b, M.welt([x, stufeY(lz) + 0.05, lz]), WINKEL + w, {
      haltung: art,
      gewand: 'kurz',
      gewandfarbe: art === 'gehen' ? '#a2744b' : '#cbb88c',
      farbe: '#a07450',
    });
    if (art !== 'gehen')
      b.nimm(
        sack(0.24),
        stoff('gewebe', { farbe: '#c9ae7c', farbe2: '#a08656' }),
        [hh[0], hh[1] - 0.12, hh[2]],
        [90, WINKEL, 0],
      );
  }
  for (const [x, q, k] of [
    [-1.7, 10.4, 0.34],
    [-0.9, 10.6, 0.3],
    [-1.4, 11.1, 0.32],
    [1.9, 10.2, 0.34],
    [2.6, 10.7, 0.3],
  ] as const) {
    const p = M.welt([x, 0, q]);
    b.nimm(
      sack(k),
      stoff('gewebe', { farbe: '#c9ae7c', farbe2: '#a08656' }),
      [p[0], y(p[0], p[2]) - 0.02, p[2]],
      [0, x * 40, 0],
    );
  }
  const esel = M.welt([3.6, 0, 11.6]);
  tier(b, 'pferd', [esel[0], y(esel[0], esel[2]), esel[2]], 150, { mass: 0.66, farbe: '#80746a' });
  const f1 = M.welt([0.3, 0, 11.3]);
  figur(b, [f1[0], y(f1[0], f1[2]), f1[2]], WINKEL + 150, {
    haltung: 'zeigen',
    gewand: 'lang',
    gewandfarbe: '#ece4d0',
    farbe: '#a87d59',
  });
  b.nimm(kiste(0.8, 0.5, 0.5), 'holz', [f1[0] + 1.6, y(f1[0] + 1.6, f1[2]) + 0.25, f1[2] + 0.4], [0, 20, 0]);

  /* ----------------------------------------------------------------- Bewuchs */
  const zypresse = (x: number, q: number, k: number, i: number): void => {
    const p: V3 = [x, y(x, q), q];
    b.nimm(stab([x, p[1] - 0.2, q], [x, p[1] + k * 0.3, q], k * 0.022), 'holzDunkel');
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [k * 0.09, k * 0.05],
            [k * 0.13, k * 0.28],
            [k * 0.105, k * 0.62],
            [k * 0.04, k * 0.92],
            [0, k],
          ],
          12,
        ),
        k * 0.035,
        1.6,
        i,
      ),
      stoff('laub', { farbe: '#33482c', farbe2: '#4a6038', farbe3: '#25361f' }),
      [x, p[1] + k * 0.1, q],
    );
  };
  for (const [x, q, k] of [
    [-9.6, -7.2, 6.4],
    [-11.4, -5.6, 5.4],
    [-7.6, -4.8, 5.0],
    [20.4, -8.6, 6.6],
    [22.4, -5.4, 5.8],
    [21.9, -11.0, 5.4],
    [-19.6, 10.4, 6.0],
    [-17.8, 12.6, 5.0],
  ] as const)
    zypresse(x, q, k, Math.round(x * 3));
  for (const [x, q, k] of [
    [-16.4, -1.8, 4.0],
    [-20.4, -3.4, 3.6],
    [-13.6, 1.2, 3.6],
    [-20.2, 16.0, 3.8],
    [-3.4, 21.6, 3.8],
    [22.8, -2.6, 3.9],
    [20.6, 15.0, 3.0],
  ] as const)
    laubbaum(b, [x, y(x, q), q], k, Math.round(x + q), LAUB.olive);
  akazie(b, [17.6, y(17.6, -14.4), -14.4], 6.4, 4, LAUB.nadel);
  akazie(b, [-18.4, y(-18.4, -9.4), -9.4], 6.0, 7, LAUB.nadel);
  for (const [x, q, k] of [
    [13.4, -3.2, 0.9],
    [16.4, -4.6, 0.8],
    [11.8, -1.0, 0.7],
    [-3.8, -6.4, 0.9],
    [-5.8, -3.4, 0.7],
    [8.6, 21.8, 0.8],
    [-15, 20, 0.8],
  ] as const)
    busch(b, [x, y(x, q), q], k, Math.round(x * 5), LAUB.olive);
  for (const [x, q, k] of [
    [13.2, -8.4, 1.3],
    [15.8, -7.2, 0.9],
    [-1.4, -8.8, 1.2],
    [-3.0, -11.2, 1.0],
  ] as const)
    b.nimm(feldstein(k, Math.round(x + 20)), 'kalkstein', [x, y(x, q) + k * 0.2, q]);
  g.add(b.fertig());
  const m = u.stufe === 'niedrig' ? 600 : u.stufe === 'mittel' ? 1400 : 2600;
  g.add(
    gras(
      gel.streuung(m, 7, (x, q, yy) => kahl(x, q) < 0.25 && yy > -0.2),
      0.44,
      '#7b8145',
      '#cdbd78',
      { wind: 0.14 },
    ),
  );
  g.add(
    gras(
      gel.streuung(Math.round(m * 0.3), 19, (x, q) => naehe(kanal, x, q) < 1.7 && naehe(kanal, x, q) > 1.05),
      1.15,
      '#5d7038',
      '#a3a75c',
      { wind: 0.12, halme: 8 },
    ),
  );
  g.add(
    streu(
      feldstein(0.2, 5),
      stoff('stein', { farbe: '#cabd9f', farbe2: '#a89a7c' }),
      gel.streuung(90, 5, (x, q, yy) => kahl(x, q) < 0.2 && yy > 0.1),
      { mass: [0.4, 1.8], schatten: true },
    ),
  );

  const lw = M.welt([4.86, 3.4, HALB - LANG * 2]);
  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#4b8cc2',
      horizont: '#e3e4d6',
      boden: '#b8a988',
      sonne: '#fff3cf',
      richtung: [0.2, 0.9, 0.2],
      staerke: 0.35,
    },
    sonne: { farbe: '#fff3dc', staerke: 3.7, richtung: [0.42, 0.9, 0.42] },
    umgebung: 0.82,
    belichtung: 0.92,
    kamera: { azimut: 0.3, hoehe: 0.37, abstand: 24.5, ziel: [-0.4, 4.0, -1.2] },
    punkte: {
      wassermuehle: [lw[0], lw[1], lw[2]],
      aquaedukt: A.welt([-3, oben + 0.6, 0.8]),
      beton: C.welt([2.35, 1.6, 0.4]),
      flaschenzug: K.welt([SP[0], SP[1] - 1.2, SP[2]]),
      strasse: [strasse(0.8)[0], 0.4, strasse(0.8)[1]],
    },
    takt: (_dt, t) => {
      for (const o of raeder) o.rotation.z = t * 1.05;
      kammrad.rotation.z = t * 1.05;
      stein.rotation.y = M.dreh * GRAD + t * 2.9;
      const hub = Math.sin(t * 0.11) * 0.55;
      last.position.y = K.pos[1] + 4.6 + hub;
      seile.scale.y = SP[1] - 0.1 - (4.6 + hub + 1.3);
      tretrad.rotation.z = (hub * 4) / 0.3;
    },
  };
};
export default bau;
