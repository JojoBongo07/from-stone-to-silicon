import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur } from '../../three/figuren.ts';
import { Bau, dreh, kasten, quader, rohr, tuch, type V3 } from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  gras,
  huegel,
  laubbaum,
  rauch,
  stab,
  stufe,
  randStoff,
} from '../../three/landschaft.ts';
import { stoff } from '../../three/stoff.ts';
import { tier } from '../../three/tiere.ts';
import type { Szenenbau } from '../welt.ts';

/** Morgen in Çatalhöyük: Häuser Wand an Wand, Einstieg durchs Dach, davor die Felder. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 17;
  const h = huegel(23, 0.3, 7);
  const imDorf = (x: number, z: number): number =>
    stufe(8.6, 6.8, Math.hypot((x + 4.6) * 0.92, (z + 4.4) * 1.05));
  const gel = new Gelaende(
    r,
    (x, z) => {
      const bach = Math.exp(-(((x - 11.4 + Math.sin(z * 0.3) * 1.3) / 1.15) ** 2));
      return h(x, z) * (1 - imDorf(x, z)) * 0.7 + imDorf(x, z) * 0.75 - bach * 0.95;
    },
    -0.42,
  );
  const feld = (x: number, z: number): boolean =>
    x > 1.4 && x < 9.2 && z > 0.4 && z < 12.4 && Math.hypot(x, z) < r - 0.7;
  const gruen = (x: number, z: number): number => (feld(x, z) ? 0 : (1 - imDorf(x, z)) * 0.75);
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#9a7b55', farbe2: '#b39564', farbe3: '#7e8645', skala: 0.7 }),
      gruen,
      96,
    ),
  );
  g.add(
    gel.rand(randStoff('#8b6d4c', '#4b4037', '#2f5560'), 1.35 * 1.7),
    gel.spiegel({ farbe: '#33545c', farbe2: '#7fa3a3', skala: 0.4 }),
  );

  const b = new Bau();
  const z = zufall(12);
  const wand = [
    stoff('lehm', { farbe: '#c7a77c', farbe2: '#b08f64', skala: 0.5 }),
    stoff('lehm', { farbe: '#bd9b70', farbe2: '#a18058', skala: 0.5 }),
    stoff('lehm', { farbe: '#d1b48b', farbe2: '#b99a70', skala: 0.5 }),
  ];
  const dach = stoff('lehm', { farbe: '#a98a62', farbe2: '#8f7250', skala: 0.4 });
  const daecher: V3[] = [];
  const spalten = [3.1, 2.7, 3.3, 2.9],
    reihen = [2.7, 3.0, 2.5, 2.8];
  let q = -9.6;
  reihen.forEach((t, j) => {
    let x = -11;
    spalten.forEach((w, i) => {
      const mx = x + w / 2,
        mz = q + t / 2;
      const hoch = 2.05 + ((i * 7 + j * 5) % 4) * 0.42 + z() * 0.12;
      x += w;
      if ((i === 3 && j === 3) || (i === 0 && j === 0) || (i === 2 && j === 1)) return;
      const y = gel.y(mx, mz) - 0.2;
      b.nimm(
        kasten(w - 0.1, hoch, t - 0.1, 0.07),
        wand[(i + j) % 3]!,
        [mx, y + hoch / 2, mz],
        [0, zwischen(z, -1, 1), 0],
      );
      b.nimm(kasten(w + 0.02, 0.17, t + 0.02, 0.06), dach, [mx, y + hoch + 0.05, mz]);
      // Einstieg mit Leiter
      const ex = mx + w * 0.2,
        ez = mz + t * 0.18;
      b.nimm(kasten(0.72, 0.2, 0.72, 0.03), dach, [ex, y + hoch + 0.18, ez]);
      b.nimm(quader(0.54, 0.02, 0.54), stoff('glatt', { farbe: '#17120d' }), [ex, y + hoch + 0.285, ez]);
      for (const s of [-0.17, 0.17])
        b.nimm(
          stab([ex + s, y + hoch - 0.6, ez + 0.14], [ex + s * 0.86, y + hoch + 1.25, ez - 0.24], 0.032),
          'holz',
        );
      for (let k = 0; k < 4; k++)
        b.nimm(
          stab(
            [ex - 0.19, y + hoch + 0.32 + k * 0.26, ez - 0.04 - k * 0.052],
            [ex + 0.19, y + hoch + 0.32 + k * 0.26, ez - 0.04 - k * 0.052],
            0.02,
          ),
          'holz',
        );
      daecher.push([mx, y + hoch + 0.14, mz]);
    });
    q += t;
  });
  // Leben auf den Dächern
  const d = (i: number, dx = 0, dz = 0): V3 => [daecher[i]![0] + dx, daecher[i]![1], daecher[i]![2] + dz];
  figur(b, d(9, -0.6, 0.4), 40, {
    haltung: 'knien',
    gewand: 'kurz',
    gewandfarbe: '#b19873',
    farbe: '#8d6647',
  });
  figur(b, d(7, 0.4, 0.5), 120, {
    haltung: 'gehen',
    gewand: 'lang',
    gewandfarbe: '#8a6a4d',
    farbe: '#8d6647',
  });
  figur(b, d(4, -0.5, 0.2), 200, {
    haltung: 'zeigen',
    gewand: 'kurz',
    gewandfarbe: '#a35f3f',
    farbe: '#7f5a3e',
  });
  // Webstuhl mit Gewichten an der Dorfseite
  const wx = 0.35,
    wz = -2.2,
    wy = gel.y(wx, wz);
  for (const s of [-0.8, 0.8])
    b.nimm(stab([wx + s, wy, wz + 0.35], [wx + s, wy + 1.95, wz - 0.12], 0.05), 'holz');
  b.nimm(stab([wx - 0.98, wy + 1.9, wz - 0.1], [wx + 0.98, wy + 1.9, wz - 0.1], 0.055), 'holz');
  b.nimm(
    tuch(1.3, 0.72, (a, c) => [wx - 0.65 + a * 1.3, wy + 1.84 - c * 0.72, wz - 0.06 + c * 0.13]),
    stoff('gewebe', { farbe: '#c8b48c', farbe2: '#a2683f', doppelseitig: true, skala: 0.7 }),
  );
  for (let i = 0; i < 14; i++) {
    const x = wx - 0.62 + i * 0.095;
    b.nimm(stab([x, wy + 1.14, wz + 0.08], [x, wy + 0.42, wz + 0.3], 0.006, 4), 'leinen');
    if (i % 2)
      b.nimm(
        dreh(
          [
            [0.03, -0.07],
            [0.062, -0.03],
            [0.05, 0.04],
            [0.02, 0.07],
          ],
          10,
        ),
        'ton',
        [x - 0.04, wy + 0.36, wz + 0.31],
      );
  }
  figur(b, [wx - 0.2, wy, wz + 0.85], 176, {
    haltung: 'heben',
    gewand: 'lang',
    gewandfarbe: '#9c7650',
    farbe: '#8d6647',
    groesse: 1.58,
  });
  // Speicherkrüge und Mahlplatz
  for (const [i, p] of (
    [
      [1.9, -4.1, 1],
      [2.55, -4.5, 0.8],
      [2.2, -3.3, 0.6],
    ] as const
  ).entries())
    b.nimm(
      dreh(
        [
          [0.12, 0],
          [0.3, 0.12],
          [0.4, 0.42],
          [0.34, 0.75],
          [0.2, 0.88],
          [0.22, 0.98],
        ],
        28,
      ),
      i % 2 ? 'ton' : 'tonHell',
      [p[0], gel.y(p[0], p[1]) - 0.03, p[1]],
      [0, 0, 0],
      p[2],
    );
  // Ernte
  figur(b, [3.1, gel.y(3.1, 3.9), 3.9], 20, {
    haltung: 'buecken',
    gewand: 'schurz',
    gewandfarbe: '#b9a37a',
    farbe: '#7f5a3e',
  });
  figur(b, [5.4, gel.y(5.4, 5.6), 5.6], -30, {
    haltung: 'buecken',
    gewand: 'kurz',
    gewandfarbe: '#8f7048',
    farbe: '#8d6647',
  });
  figur(b, [0.6, gel.y(0.6, 2.9), 2.9], -140, {
    haltung: 'tragen',
    gewand: 'kurz',
    gewandfarbe: '#a98c60',
    farbe: '#7f5a3e',
  });
  const garbe = (x: number, q2: number): void => {
    b.nimm(
      dreh(
        [
          [0.17, 0],
          [0.09, 0.34],
          [0.2, 0.86],
          [0.02, 0.9],
        ],
        16,
      ),
      'stroh',
      [x, gel.y(x, q2), q2],
      [zwischen(z, -5, 5), 0, zwischen(z, -5, 5)],
    );
  };
  for (const [x, q2] of [
    [2.2, 5.4],
    [2.8, 6.4],
    [2.1, 7.5],
    [3.6, 7.9],
    [2.6, 9.2],
    [3.8, 5.2],
  ] as const)
    garbe(x, q2);
  // Pferch
  const px = -8.4,
    pz = 7.2;
  const pfosten: V3[] = [];
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * 6.283,
      x = px + Math.cos(a) * 3.1,
      q2 = pz + Math.sin(a) * 2.5;
    pfosten.push([x, gel.y(x, q2), q2]);
    b.nimm(stab([x, gel.y(x, q2) - 0.2, q2], [x, gel.y(x, q2) + 1.0, q2], 0.05), 'holzDunkel');
  }
  pfosten.forEach((p, i) => {
    if (i === 12) return;
    const n = pfosten[(i + 1) % 15]!;
    for (const y of [0.42, 0.82])
      b.nimm(
        rohr(
          [
            [p[0], p[1] + y, p[2]],
            [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2 + y + 0.05, (p[2] + n[2]) / 2],
            [n[0], n[1] + y, n[2]],
          ],
          0.028,
          { seg: 6 },
        ),
        'holz',
      );
  });
  tier(b, 'schaf', [px - 0.9, gel.y(px - 0.9, pz), pz], 30, { frisst: true });
  tier(b, 'schaf', [px + 0.8, gel.y(px + 0.8, pz + 0.9), pz + 0.9], 200);
  tier(b, 'ziege', [px + 0.3, gel.y(px, pz - 1), pz - 1], 120);
  tier(b, 'schaf', [px - 1.2, gel.y(px - 1.2, pz + 1.4), pz + 1.4], -60, { frisst: true, mass: 0.7 });
  figur(b, [px + 3.7, gel.y(px + 3.7, pz - 1.2), pz - 1.2], -70, {
    haltung: 'stehen',
    gewand: 'kurz',
    gewandfarbe: '#7d5c3e',
    farbe: '#7f5a3e',
  });
  laubbaum(b, [13.1, gel.y(13.1, -4.6), -4.6], 5.2, 2, LAUB.olive);
  laubbaum(b, [9.1, gel.y(9.1, -8.4), -8.4], 5.8, 5, LAUB.frisch);
  laubbaum(b, [14.2, gel.y(14.2, 3.2), 3.2], 4.4, 9, LAUB.frisch);
  laubbaum(b, [4.6, gel.y(4.6, -13.2), -13.2], 5, 13, LAUB.olive);
  g.add(b.fertig());

  const n = u.stufe === 'niedrig' ? 1000 : u.stufe === 'mittel' ? 2200 : 4200;
  const aehren = gel.streuung(
    n,
    3,
    (x, q2) => feld(x, q2) && !(x < 4.2 && q2 > 4.4) && Math.abs(((x * 1.9) % 1) - 0.5) < 0.42,
  );
  g.add(gras(aehren, 0.92, '#94742f', '#e0bd62', { wind: 0.14, halme: 6, breite: 0.03, neigung: 0.16 }));
  g.add(
    gras(
      gel.streuung(Math.round(n * 0.5), 8, (x, q2) => gruen(x, q2) > 0.5),
      0.34,
      '#5f6a34',
      '#a5a558',
      { wind: 0.16 },
    ),
  );
  g.add(
    gras(
      gel.streuung(Math.round(n * 0.1), 9, (x, _q, y) => x > 8 && y < -0.1),
      1.3,
      '#4c6236',
      '#93a457',
      { wind: 0.14, halme: 8, neigung: 0.2 },
    ),
  );
  for (const [i, k] of [
    [3, 0.5],
    [8, 0.42],
  ] as const) {
    const q3 = rauch({ h: 4, r: 0.2, n: 26, farbe: '#d8cfc0', deck: 0.15, tempo: 0.07, wind: k });
    q3.position.set(...d(i, 0.6, 0.5));
    g.add(q3);
  }

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#6f9fc4',
      horizont: '#f0d9ae',
      boden: '#a08d72',
      sonne: '#ffd08a',
      richtung: [0.7, 0.2, -0.55],
      staerke: 0.7,
    },
    sonne: { farbe: '#ffdca8', staerke: 3.1, richtung: [0.75, 0.52, -0.18] },
    umgebung: 0.75,
    belichtung: 0.98,
    kamera: { azimut: 0.3, hoehe: 0.42, abstand: 24, ziel: [-0.4, 0.3, 0.4] },
    punkte: {
      ackerbau: [5.4, 1.2, 7.4],
      lehmziegel: d(5, 1, 1),
      webstuhl: [wx, wy + 1.7, wz],
      speicher: [2.2, 1.2, -4],
      viehhaltung: [px, 1.1, pz],
    },
  };
};
export default bau;
