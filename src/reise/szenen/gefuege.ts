import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur } from '../../three/figuren.ts';
import {
  Bau,
  GRAD,
  dreh,
  kugel,
  ring,
  rohr,
  strang,
  tuch,
  unruhe,
  verforme,
  zusatz,
  type Geo,
  type V3,
} from '../../three/kit.ts';
import {
  Gelaende,
  gras,
  huegel,
  nadelbaum,
  randStoff,
  rauch,
  stab,
  streu,
  stufe,
} from '../../three/landschaft.ts';
import { feldstein, feuerstelle } from '../../three/natur.ts';
import { stoff } from '../../three/stoff.ts';
import { mammut } from '../../three/tiere.ts';
import type { Szenenbau } from '../welt.ts';

/** Sonnenaufgang über der Eiszeitsteppe, Dolní Věstonice: Zelte aus Häuten, beschwert mit Mammutknochen. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 11.5;
  const h = huegel(31, 0.34, 5);
  // Hinten steigt der Kalkrücken der Pollauer Berge an, rechts vorn liegt ein zugefrorener Bach
  const berg = (x: number, z: number): number => stufe(3.5, 10.5, -x * 0.55 - z * 0.83);
  const bach = (x: number, z: number): number =>
    Math.exp(-(((x - 7.6 - Math.sin(z * 0.45) * 0.8) / 0.95) ** 2));
  const gel = new Gelaende(
    r,
    (x, z) =>
      h(x, z) * stufe(1.6, 4, Math.hypot(x - 0.4, z - 0.6)) +
      berg(x, z) * (2.1 + h(z * 1.4, x * 1.4) * 1.6) -
      bach(x, z) * 0.62,
    -0.36,
  );
  const kahl = (x: number, z: number): number =>
    0.25 + 0.75 * stufe(4.2, 1.4, Math.hypot(x - 0.4, z - 0.8)) + berg(x, z) * 0.25;
  g.add(
    gel.flaeche(
      stoff('schnee', { farbe: '#e3e6e6', farbe2: '#b7c4d2', farbe3: '#8b7a5c', skala: 1.1 }),
      kahl,
      96,
    ),
  );
  g.add(gel.rand(randStoff('#a78e66', '#6d5a43', '#8fb0bd'), 1.55));
  const eis = gel.spiegel({ farbe: '#a9c6d2', farbe2: '#dfeaee', skala: 0.3, relief: 0.15, rau: 0.22 });
  g.add(eis);

  const b = new Bau(),
    z = zufall(5);
  const y = (x: number, q: number): number => gel.y(x, q);
  const haeute = ['#8a6646', '#a07a55', '#725038', '#94704c', '#7d5b40'].map((f) =>
    stoff('leder', { farbe: f, farbe2: '#4f3726', skala: 0.7, doppelseitig: true }),
  );
  /** Kuppelzelt: Häute über Stangen, unten mit Knochen beschwert; Öffnung bei `auf` Grad */
  const zelt = (p: V3, R: number, H: number, auf: number, n = 10): void => {
    for (let i = 0; i < n; i++) {
      const a0 = auf + 24 + (i * (360 - 48)) / n,
        a1 = auf + 24 + ((i + 1.12) * (360 - 48)) / n,
        k = zwischen(z, 0.97, 1.03);
      const bahn = tuch(
        1.2,
        H,
        (q, v) => {
          const a = (a0 + (a1 - a0) * q) * GRAD,
            t = v * 0.93,
            rr = R * k * (1 - t ** 2.3 * 0.86) * (1 + 0.025 * Math.sin(q * Math.PI));
          return [Math.cos(a) * rr, H * t + (v > 0.9 ? 0.05 * i * 0.2 : 0), -Math.sin(a) * rr];
        },
        5,
        12,
      );
      b.nimm(bahn, haeute[i % 5]!, p);
    }
    for (let i = 0; i < 9; i++) {
      const a = (auf + 15 + i * 41) * GRAD,
        q = zwischen(z, 0.8, 1.2);
      b.nimm(
        stab(
          [p[0] + Math.cos(a) * R * 0.28, p[1] + H * 0.82, p[2] - Math.sin(a) * R * 0.28],
          [p[0] - Math.cos(a) * 0.36 * q, p[1] + H * (1.1 + 0.06 * q), p[2] + Math.sin(a) * 0.36 * q],
          0.035,
          6,
        ),
        'holzDunkel',
      );
    }
    for (let i = 0; i < 26; i++) {
      const a = (auf + 30 + (i * 300) / 25) * GRAD,
        x = p[0] + Math.cos(a) * R * 1.05,
        q = p[2] - Math.sin(a) * R * 1.05;
      if (i % 3 === 0) b.nimm(feldstein(zwischen(z, 0.14, 0.22), i + 3), 'kalkstein', [x, y(x, q) + 0.06, q]);
      else
        b.nimm(
          knochen(zwischen(z, 0.6, 1)),
          'knochen',
          [x, y(x, q) + 0.1, q],
          [zwischen(z, -8, 8), a / GRAD + 90 + zwischen(z, -22, 22), 0],
        );
    }
  };
  const gross: V3 = [1.7, 0, -1.9];
  gross[1] = y(gross[0], gross[2]) - 0.05;
  zelt(gross, 2.25, 2.5, -105, 11);
  zelt([-3.9, y(-3.9, -0.9) - 0.05, -0.9], 1.7, 2.0, -40, 9);
  zelt([6.0, y(6, -5.4) - 0.05, -5.4], 1.6, 1.9, -120, 9);
  // Stoßzähne am Eingang; der linke trägt Ritzungen
  const zahn = (s: number, L = 2.1): Geo =>
    rohr(
      [
        [0, -0.1, 0],
        [s * 0.1, L * 0.42, 0.1],
        [s * 0.42, L * 0.82, 0.05],
        [s * 0.95, L * 1.02, -0.1],
      ],
      (t) => 0.105 * (1 - 0.72 * t),
      { seg: 12, stuecke: 26 },
    );
  const ex = 1.05,
    ez = 0.42;
  const geritzt: V3 = [ex - 0.95, y(ex - 0.95, ez), ez];
  b.nimm(zahn(1), 'elfenbein', geritzt).nimm(zahn(-1), 'elfenbein', [ex + 0.95, y(ex + 0.95, ez), ez + 0.02]);
  for (let i = 0; i < 9; i++) {
    const t = 0.32 + i * 0.085;
    b.nimm(
      rohr(
        Array.from({ length: 9 }, (_, k): V3 => [
          Math.cos((k / 8) * 3.6 - 0.4) * 0.092,
          Math.sin((k / 8) * 12) * 0.028,
          Math.sin((k / 8) * 3.6 - 0.4) * 0.092,
        ]),
        0.0055,
        { seg: 4, stuecke: 16 },
      ),
      stoff('glatt', { farbe: '#4b2a1c' }),
      [geritzt[0] + 0.03 + t * 0.1, geritzt[1] + t * 1.1, geritzt[2] + 0.07],
    );
  }

  // Näherin auf einem Fell vor dem Eingang, der Faden spannt sich
  const nx = 2.75,
    nz = 1.15;
  b.nimm(
    verforme(unruhe(kugel(0.72, [1.1, 0.07, 0.8], 22), 0.05, 3, 2), (v) => void (v.y = Math.max(v.y, 0))),
    'fell',
    [nx, y(nx, nz) + 0.01, nz],
  );
  const [nh1, nh2] = figur(b, [nx, y(nx, nz) + 0.03, nz], -28, {
    farbe: '#6f4c37',
    haltung: 'schneidersitz',
    gewand: 'hose',
    gewandfarbe: '#8d6a49',
    groesse: 1.62,
  });
  b.nimm(
    tuch(0.7, 0.6, (a, c) => [
      nh2[0] - 0.12 + a * 0.62,
      nh2[1] - 0.02 - c * 0.26 - Math.sin(a * 5) * 0.03,
      nh2[2] - 0.02 + c * 0.42 + a * 0.05,
    ]),
    haeute[1]!,
  );
  b.nimm(rohr([nh1, [nh1[0] + 0.02, nh1[1] + 0.13, nh1[2] + 0.02]], 0.006, { seg: 5 }), 'knochen');
  b.nimm(
    rohr(
      [
        [nh1[0] + 0.02, nh1[1] + 0.13, nh1[2] + 0.02],
        [nh1[0] - 0.1, nh1[1] + 0.05, nh1[2] + 0.09],
        [nh2[0] + 0.1, nh2[1], nh2[2] + 0.08],
      ],
      0.0035,
      { seg: 4 },
    ),
    'leinen',
  );

  // Feuer in der Mitte: hier wird Pech erwärmt und eine Klinge geschäftet
  const fx = -0.35,
    fz = 2.25;
  const licht = feuerstelle(b, 0.42, { pos: [fx, y(fx, fz), fz], flammen: 1.3, licht: 9 });
  if (licht) licht.castShadow = false;
  const sx = -1.35,
    sz = 1.75;
  b.nimm(feldstein(0.3, 9, 0.8), 'kalkstein', [sx - 0.08, y(sx, sz) + 0.1, sz]);
  const [s1, s2] = figur(b, [sx, y(sx, sz) - 0.06, sz], 66, {
    farbe: '#66442f',
    haltung: 'hochsitz',
    gewand: 'hose',
    gewandfarbe: '#775539',
    groesse: 1.72,
  });
  const speer: V3 = [s1[0] - s2[0], 0, s1[2] - s2[2]],
    sl = Math.hypot(speer[0], speer[2]),
    e: V3 = [speer[0] / sl, 0.18, speer[2] / sl];
  b.nimm(
    stab(
      [s2[0] - e[0] * 1.15, s2[1] - e[1] * 1.15, s2[2] - e[2] * 1.15],
      [s1[0] + e[0] * 0.42, s1[1] + e[1] * 0.42, s1[2] + e[2] * 0.42],
      0.017,
    ),
    'holzHell',
  );
  const spitze: V3 = [s1[0] + e[0] * 0.42, s1[1] + e[1] * 0.42, s1[2] + e[2] * 0.42];
  b.nimm(
    dreh(
      [
        [0, 0],
        [0.034, 0.03],
        [0.03, 0.1],
        [0, 0.2],
      ],
      5,
    ),
    stoff('stein', { farbe: '#3e4348', farbe2: '#2b2f33', rau: 0.35 }),
    spitze,
    [0, Math.atan2(e[0], e[2]) / GRAD, 0],
    [0.6, 1, 1],
  );
  b.nimm(
    strang(
      [
        [spitze[0] - e[0] * 0.09, spitze[1] - e[1] * 0.09, spitze[2] - e[2] * 0.09],
        [spitze[0] + e[0] * 0.03, spitze[1] + 0.005, spitze[2] + e[2] * 0.03],
      ],
      0.026,
      { litzen: 4 },
    ),
    stoff('leder', { farbe: '#2f2119', farbe2: '#1a120d' }),
  );
  // Flötenspieler auf einem Wirbel
  const mx = 0.75,
    mz = 3.2;
  b.nimm(kugel(0.24, [1, 0.95, 1], 14), 'knochen', [mx, y(mx, mz) + 0.16, mz]);
  figur(b, [mx, y(mx, mz) - 0.02, mz], 214, {
    farbe: '#71503a',
    haltung: {
      huefte: [0, 0.46, 0],
      schulter: [0, 0.96, 0.03],
      haende: [
        [0.05, 1.0, 0.34],
        [-0.04, 0.88, 0.42],
      ],
      fuesse: [
        [0.16, 0, 0.42],
        [-0.14, 0, 0.46],
      ],
      knie: 1,
    },
    gewand: 'hose',
    gewandfarbe: '#8a6b4d',
    groesse: 1.66,
  });
  const fw = 214 * GRAD,
    vor = (k: number, hoch: number): V3 => [mx + Math.sin(fw) * k, y(mx, mz) + hoch, mz + Math.cos(fw) * k];
  b.nimm(rohr([vor(0.13, 1.14), vor(0.5, 0.82)], 0.013, { seg: 7 }), 'elfenbein');
  figur(b, [-0.1, y(-0.1, 3.75), 3.75], 170, {
    farbe: '#6a4734',
    haltung: 'sitzen',
    gewand: 'hose',
    gewandfarbe: '#97744f',
    groesse: 1.12,
  });

  // Ofen am Hang; auf der Steinplatte trocknen Figuren
  const kx = -5.6,
    kz = 3.5,
    ky = y(kx, kz);
  b.nimm(
    zusatz(
      unruhe(
        dreh(
          [
            [0.95, -0.15],
            [0.92, 0.25],
            [0.7, 0.62],
            [0.36, 0.86],
            [0.2, 0.92],
            [0.17, 0.86],
            [0, 0.6],
          ],
          30,
        ),
        0.06,
        3,
        8,
      ),
      0.2,
    ),
    stoff('lehm', { farbe: '#9c7a55', farbe2: '#6f5238', farbe3: '#c5a470', skala: 1 }),
    [kx, ky, kz],
  );
  // Schürloch: Glut tief in einem verrußten Lehmkragen
  b.nimm(
    kugel(0.21, [1.15, 0.95, 0.4], 14),
    stoff('glut', { p: [1.1, 3, 0, 0] }),
    [kx + 0.69, ky + 0.23, kz + 0.53],
    [0, 52, 0],
  );
  b.nimm(
    unruhe(ring(0.265, 0.075, 30, 9), 0.02, 6, 3),
    stoff('lehm', { farbe: '#3a2a20', farbe2: '#1d1612', farbe3: '#6f5238', skala: 2 }),
    [kx + 0.755, ky + 0.23, kz + 0.58],
    [-12, 52, 0],
    [1.12, 0.95, 1.5],
  );
  figur(b, [kx + 1.75, y(kx + 1.75, kz + 0.75), kz + 0.75], -112, {
    farbe: '#6d4a35',
    haltung: 'knien',
    gewand: 'hose',
    gewandfarbe: '#7f5d40',
    groesse: 1.6,
  });
  const px = kx + 1.35,
    pz = kz + 1.75,
    py = y(px, pz);
  b.nimm(unruhe(kugel(0.5, [1.15, 0.22, 0.75], 18), 0.05, 3, 5), 'kalkstein', [px, py + 0.1, pz]);
  const lehm = stoff('ton', { farbe: '#8d5a41', farbe2: '#5f3d2e', skala: 3 });
  // Frauenfigur, Löwenkopf, Bär: gut handgroß, hier etwas vergrößert
  b.nimm(
    dreh(
      [
        [0, 0],
        [0.028, 0.01],
        [0.034, 0.08],
        [0.062, 0.14],
        [0.078, 0.17],
        [0.06, 0.21],
        [0.05, 0.24],
        [0.058, 0.27],
        [0.03, 0.31],
        [0.034, 0.36],
        [0.02, 0.39],
        [0, 0.39],
      ],
      16,
    ),
    lehm,
    [px - 0.24, py + 0.19, pz],
    [0, 0, 0],
    [1, 1, 0.8],
  );
  for (const s of [-1, 1])
    b.nimm(kugel(0.034, [1, 1.4, 1], 9), lehm, [px - 0.24 + s * 0.026, py + 0.41, pz + 0.045]);
  b.nimm(kugel(0.075, [1.2, 0.9, 0.85], 12), lehm, [px + 0.06, py + 0.27, pz + 0.05]).nimm(
    kugel(0.045, [1, 0.9, 1], 9),
    lehm,
    [px + 0.15, py + 0.28, pz + 0.05],
  );
  b.nimm(kugel(0.08, [1.5, 0.9, 0.8], 12), lehm, [px + 0.34, py + 0.28, pz - 0.04]).nimm(
    kugel(0.045, [1.1, 1, 1], 9),
    lehm,
    [px + 0.46, py + 0.32, pz - 0.04],
  );
  for (const [a, c] of [
    [0.27, 0.03],
    [0.41, 0.03],
    [0.27, -0.1],
    [0.41, -0.1],
  ] as const)
    b.nimm(stab([px + a, py + 0.18, pz + c], [px + a, py + 0.26, pz + c], 0.02, 6), lehm);

  // Knochenhaufen am Bach
  for (let i = 0; i < 34; i++) {
    const x = 5.5 + zwischen(z, -0.95, 0.95),
      q = 3.4 + zwischen(z, -0.8, 0.8);
    b.nimm(
      i % 7 === 0 ? zahn(i % 2 ? 1 : -1, 1.4) : knochen(zwischen(z, 0.55, 1.1)),
      i % 7 === 0 ? 'elfenbein' : 'knochen',
      [x, y(x, q) + 0.08 + z() * 0.36, q],
      [zwischen(z, -26, 26), z() * 360, i % 7 === 0 ? 76 : zwischen(z, -20, 20)],
    );
  }
  figur(b, [4.4, y(4.4, 4.6), 4.6], 60, {
    farbe: '#66442f',
    haltung: 'schulterlast',
    gewand: 'hose',
    gewandfarbe: '#8b6644',
    groesse: 1.74,
  });
  b.nimm(knochen(1.3), 'knochen', [4.42, y(4.4, 4.6) + 1.56, 4.62], [0, 150, 8]);

  // Mammuts auf dem Rücken
  mammut(b, [-6.7, y(-6.7, -5.5), -5.5], 205, 0.82);
  mammut(b, [-3.4, y(-3.4, -8.6), -8.6], 190, 0.76);
  mammut(b, [-8.6, y(-8.6, -2.9), -2.9], 215, 0.5);
  // Kalkfelsen
  for (let i = 0; i < 9; i++) {
    const a = (218 + i * 7) * GRAD,
      q = r * zwischen(z, 0.84, 0.95),
      x = Math.cos(a) * q * 0.8,
      w = Math.sin(a) * q;
    b.nimm(
      unruhe(kugel(zwischen(z, 0.7, 1.3), [1, 0.9, 0.8], 14), 0.24, 1.4, i),
      'kalkstein',
      [x, y(x, w) + 0.15, w],
      [0, i * 50, 0],
    );
  }
  for (const [x, q, k] of [
    [8.9, -4.6, 3.1],
    [9.8, -1.6, 2.6],
    [7.4, -7.6, 3.4],
    [2.6, -9.6, 2.8],
    [4.6, -8.9, 2.2],
    [9.4, 4.4, 2.4],
    [-9.7, 3.2, 2.5],
  ] as const)
    nadelbaum(b, [x, y(x, q), q], k, Math.round(k * 10), ['#5b6b5f', '#36453f', '#c9d5d8']);
  g.add(b.fertig());

  const n = u.stufe === 'niedrig' ? 700 : u.stufe === 'mittel' ? 1500 : 2800;
  g.add(
    gras(
      gel.streuung(n, 4, (x, q) => Math.hypot(x - 0.4, q - 0.8) > 3.2 && berg(x, q) < 0.8),
      0.32,
      '#8a7146',
      '#dcc68f',
      { wind: 0.2, halme: 6 },
    ),
  );
  g.add(
    streu(
      feldstein(0.12, 6),
      stoff('stein', { farbe: '#a9a08d', farbe2: '#c9c4b5' }),
      gel.streuung(70, 9, (x, q) => Math.hypot(x, q) > 3.4),
      { mass: [0.4, 1.7], schatten: true },
    ),
  );
  for (const [p, o] of [
    [[kx, ky + 0.9, kz], { h: 4.4, r: 0.14, n: 34, farbe: '#d9cdc2', deck: 0.26, tempo: 0.07, wind: 0.55 }],
    [
      [fx, y(fx, fz) + 0.5, fz],
      { h: 3, r: 0.1, n: 22, farbe: '#d5c8bd', deck: 0.14, tempo: 0.09, wind: 0.5 },
    ],
    [
      [gross[0], gross[1] + 2.6, gross[2]],
      { h: 2.6, r: 0.12, n: 22, farbe: '#e2d6cb', deck: 0.18, tempo: 0.08, wind: 0.5 },
    ],
  ] as const) {
    const q = rauch(o);
    q.position.set(p[0]!, p[1]!, p[2]!);
    g.add(q);
  }

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#5d80ac',
      horizont: '#f4c3a2',
      boden: '#93a3b5',
      sonne: '#ffb27c',
      richtung: [0.86, 0.06, -0.5],
      staerke: 0.95,
    },
    sonne: { farbe: '#ffbd8a', staerke: 3.2, richtung: [0.86, 0.3, -0.32] },
    umgebung: 0.85,
    belichtung: 0.96,
    kamera: { azimut: 0.12, hoehe: 0.34, abstand: 23.5, ziel: [0, 0.55, 0.2] },
    punkte: {
      schaeftung: [s1[0], s1[1] + 0.1, s1[2]],
      nadel: [nh1[0], nh1[1] + 0.12, nh1[2]],
      floete: [mx, y(mx, mz) + 1.15, mz],
      bildkunst: [geritzt[0] + 0.12, geritzt[1] + 1.0, geritzt[2]],
      keramik: [px, py + 0.4, pz],
    },
    takt: (_dt, t) => {
      if (licht) licht.intensity = 9 * (1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 21 + 1) * 0.07);
    },
  };
};

/** Langknochen mit verdickten Enden, Achse x */
function knochen(l: number): Geo {
  return rohr(
    [
      [-l / 2, 0, 0],
      [0, l * 0.03, 0],
      [l / 2, 0, 0],
    ],
    (t) => l * (0.05 + 0.05 * Math.abs(t * 2 - 1) ** 4),
    { seg: 8, stuecke: 12 },
  );
}
export default bau;
