import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur } from '../../three/figuren.ts';
import { Bau, kugel, lege, verbinde, type V3 } from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  akazie,
  busch,
  gras,
  huegel,
  streu,
  stufe,
  randStoff,
} from '../../three/landschaft.ts';
import { feldstein } from '../../three/natur.ts';
import { stoff } from '../../three/stoff.ts';
import type { Szenenbau } from '../welt.ts';

/** Blaue Stunde am Turkana-See: Jemand schlägt Basalt auf Basalt. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 8.2;
  const h = huegel(3, 0.34, 4.2);
  const gel = new Gelaende(
    r,
    (x, z) => {
      const ufer = stufe(-1.6, -5.6, x * 0.72 + z * 0.55 + Math.sin(z * 0.8) * 0.5);
      return h(x, z) * (1 - ufer) + 0.12 - ufer * 1.1 + stufe(3.5, 7.5, x * 0.6 - z * 0.75) * 0.9;
    },
    -0.32,
  );
  const gruen = (x: number, z: number): number => stufe(1.2, 4.2, Math.hypot(x - 0.4, z - 0.6)) * 0.75;
  g.add(
    gel.flaeche(stoff('erde', { farbe: '#8a6f52', farbe2: '#a58a62', farbe3: '#8b8449', skala: 1.1 }), gruen),
  );
  g.add(
    gel.rand(randStoff('#7d6148', '#3e3630', '#27424c'), 1.4 / 1.22 + 0.05),
    gel.spiegel({ farbe: '#2a4452', farbe2: '#5d7d8a' }),
  );

  const b = new Bau();
  akazie(b, [3.6, gel.y(3.6, -3.4), -3.4], 4.6, 5);
  akazie(b, [-0.8, gel.y(-0.8, -5.9), -5.9], 3.7, 9);
  akazie(b, [6.4, gel.y(6.4, 0.4), 0.4], 3.1, 12);
  for (const [i, p] of (
    [
      [5.2, 3.4],
      [2.1, -5.6],
      [6.6, -2.4],
      [-2.9, 5.9],
    ] as const
  ).entries())
    busch(b, [p[0], gel.y(p[0], p[1]), p[1]], 0.5 + (i % 2) * 0.2, i + 2, LAUB.savanne);
  // Amboss, Kerne und Schläger
  const basalt = stoff('stein', { farbe: '#5a5654', farbe2: '#423f3e', farbe3: '#7d7872' });
  b.nimm(feldstein(0.42, 5, 0.42), basalt, [0.42, gel.y(0.42, 0.95) + 0.08, 0.95], [0, 30, 0]);
  figur(b, [0.1, gel.y(0.1, 0.35), 0.35], 20, {
    groesse: 1.14,
    farbe: '#4a3a30',
    haltung: {
      huefte: [0, 0.24, -0.12],
      schulter: [0, 0.72, 0.06],
      haende: [
        [0.24, 1.02, 0.34],
        [-0.1, 0.5, 0.5],
      ],
      fuesse: [
        [0.2, 0, 0.14],
        [-0.2, 0, 0.14],
      ],
      knie: 0.8,
    },
  });
  b.nimm(feldstein(0.13, 8, 0.8), basalt, [0.42, gel.y(0.1, 0.35) + 0.78, 0.62]);
  figur(b, [1.75, gel.y(1.75, 0.6), 0.6], -62, { groesse: 1.05, farbe: '#54423a', haltung: 'hocken' });
  figur(b, [-1.5, gel.y(-1.5, -1.3), -1.3], 150, { groesse: 1.2, farbe: '#46372e', haltung: 'gehen' });
  const z = zufall(4);
  for (let i = 0; i < 16; i++) {
    const a = z() * 6.28,
      d = zwischen(z, 0.35, 1.1),
      x = 0.42 + Math.cos(a) * d,
      q = 0.95 + Math.sin(a) * d;
    b.nimm(
      feldstein(zwischen(z, 0.03, 0.09), i + 20, 0.3),
      basalt,
      [x, gel.y(x, q) + 0.02, q],
      [0, z() * 360, z() * 20],
    );
  }
  // Rippen und Langknochen einer Antilope
  const kn = stoff('knochen', { skala: 2 });
  for (let i = 0; i < 5; i++) {
    const rippe = new THREE.TorusGeometry(0.24, 0.016, 6, 14, 2.2);
    b.nimm(rippe, kn, [2.45 + i * 0.11, gel.y(2.6, 1.9) + 0.05, 1.95], [0, 82, 20]);
  }
  b.nimm(
    verbinde([
      lege(kugel(0.05, [1, 1, 1], 8), [0, 0.22, 0]),
      lege(kugel(0.045, [1, 1, 1], 8), [0, -0.22, 0]),
      new THREE.CylinderGeometry(0.026, 0.024, 0.44, 8),
    ]),
    kn,
    [2.1, gel.y(2.1, 2.2) + 0.05, 2.25],
    [0, 30, 88],
  );
  g.add(b.fertig());

  const dichte = u.stufe === 'niedrig' ? 420 : u.stufe === 'mittel' ? 900 : 1700;
  g.add(
    gras(
      gel.streuung(dichte, 7, (x, q) => gruen(x, q) > 0.2 && z() < gruen(x, q) + 0.2),
      0.34,
      '#5d5434',
      '#b7a164',
      { wind: 0.22 },
    ),
  );
  g.add(
    gras(
      gel.streuung(Math.round(dichte / 6), 21, (_x, _z, y) => y < -0.05),
      0.9,
      '#3c4a30',
      '#8a9558',
      { wind: 0.16, halme: 8, neigung: 0.24 },
    ),
  );
  g.add(
    streu(
      feldstein(0.16, 3),
      stoff('stein', { farbe: '#77695c', farbe2: '#5a4e45' }),
      gel.streuung(60, 31, (x, q) => Math.hypot(x, q) > 1.8),
      { mass: [0.3, 1.5], schatten: true },
    ),
  );

  const P = (x: number, q: number, y = 0.25): V3 => [x, gel.y(x, q) + y, q];
  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#2c4a72',
      horizont: '#e3b49a',
      boden: '#5b5f78',
      sonne: '#ffa56b',
      richtung: [-0.62, 0.06, -0.78],
      staerke: 0.6,
    },
    sonne: { farbe: '#ffd9b8', staerke: 2.3, richtung: [-0.8, 0.45, -0.1] },
    umgebung: 0.9,
    belichtung: 1.12,
    kamera: { azimut: 0.32, hoehe: 0.3, abstand: 24.5, ziel: [0.3, 0.7, 0] },
    punkte: { lomekwi: P(0.42, 0.95, 0.45), oldowan: P(-0.5, 1.7, 0.15), zerlegen: P(2.5, 2, 0.3) },
  };
};
export default bau;
