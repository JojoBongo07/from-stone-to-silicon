import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur } from '../../three/figuren.ts';
import { Bau, rohr, type V3 } from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  gras,
  huegel,
  laubbaum,
  rauch,
  sterne,
  streu,
  stufe,
  randStoff,
} from '../../three/landschaft.ts';
import { feldstein, feuerstelle } from '../../three/natur.ts';
import { stoff } from '../../three/stoff.ts';
import { STEINE, steinNetz, zweiseitig } from '../../three/stein.ts';
import { fisch } from '../../exponate/feuer.ts';
import type { Szenenbau } from '../welt.ts';

/** Nacht am Hula-See, Gesher Benot Ya’akov: Das Feuer schafft einen Raum aus Licht. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 7.4;
  const h = huegel(11, 0.26, 3.6);
  const gel = new Gelaende(
    r,
    (x, z) => {
      const see = stufe(2.2, 5.6, -z * 0.86 + x * 0.42 + Math.sin(x * 0.9) * 0.4);
      return h(x, z) * (1 - see) * stufe(0.6, 2.4, Math.hypot(x, z - 0.6)) - see * 1.05;
    },
    -0.3,
  );
  const gruen = (x: number, z: number): number => stufe(2, 4.4, Math.hypot(x, z - 0.6)) * 0.85;
  g.add(gel.flaeche(stoff('erde', { farbe: '#6e5a45', farbe2: '#8a7556', farbe3: '#5c6b3a' }), gruen));
  g.add(
    gel.rand(randStoff('#665140', '#38322e', '#1b3340'), 1.05),
    gel.spiegel({ farbe: '#16303e', farbe2: '#3b5c6c' }),
  );

  const b = new Bau();
  laubbaum(b, [-4.6, gel.y(-4.6, 0.2), 0.2], 4.2, 3, LAUB.olive);
  laubbaum(b, [4.9, gel.y(4.9, 1.8), 1.8], 3.6, 6, LAUB.olive);
  laubbaum(b, [-3.6, gel.y(-3.6, 4.7), 4.7], 3, 8, LAUB.olive);
  const mitte: V3 = [0, 0, 0.6];
  const licht = feuerstelle(b, 0.52, { pos: mitte, flammen: 1.7, licht: 0 });
  // Fische an Spießen
  for (const [i, w] of [35, 70, 150].entries()) {
    const a = (w * Math.PI) / 180,
      x = Math.cos(a) * 0.82,
      z = 0.6 + Math.sin(a) * 0.82;
    b.nimm(
      rohr(
        [
          [x, -0.04, z],
          [x * 0.72, 0.6, 0.6 + (z - 0.6) * 0.72],
        ],
        0.011,
        { seg: 6 },
      ),
      'holz',
    );
    fisch(b, [x * 0.82, 0.42, 0.6 + (z - 0.6) * 0.82], [0, -w + 90, 180 + 8 * i], 0.34, 1);
  }
  figur(b, [1.55, 0, 1.15], -110, { farbe: '#6b4c39', haltung: 'sitzen', groesse: 1.62 });
  // Eine Lanze aus Holz, deren Spitze über der Glut getrocknet wird
  const [greif] = figur(b, [-1.5, 0, 0.95], 104, { farbe: '#5d4233', haltung: 'hocken', groesse: 1.7 });
  const spitze: V3 = [-0.36, 0.34, 0.7];
  const laenge = (t: number): V3 => [0, 1, 2].map((i) => spitze[i]! + (greif[i]! - spitze[i]!) * t) as V3;
  b.nimm(
    rohr([spitze, laenge(0.3), laenge(1), laenge(2.5)], (t) => (t < 0.12 ? 0.003 + t * 0.13 : 0.0185), {
      seg: 8,
      stuecke: 30,
    }),
    'holzHell',
  );
  figur(b, [0.95, 0, -0.7], -38, { farbe: '#70513d', haltung: 'sitzen', groesse: 1.12 });
  const [hand] = figur(b, [-0.8, 0, 2.15], 158, { farbe: '#644737', haltung: 'hockenschlag', groesse: 1.72 });
  b.nimm(feldstein(0.07, 4), 'basalt', hand);
  figur(b, [2.5, gel.y(2.5, -2.1), -2.1], 15, { farbe: '#5a4032', haltung: 'tragen', groesse: 1.6 });
  // Reisig
  const z = zufall(6);
  for (let i = 0; i < 16; i++) {
    const x = -2.1 + zwischen(z, -0.25, 0.25),
      q = -0.7 + zwischen(z, -0.16, 0.16),
      a = zwischen(z, -0.4, 0.4),
      l = zwischen(z, 0.35, 0.6);
    b.nimm(
      rohr(
        [
          [x - Math.cos(a) * l, 0.04 + i * 0.012, q - Math.sin(a) * l],
          [x + Math.cos(a) * l, 0.06 + i * 0.014, q + Math.sin(a) * l],
        ],
        0.024,
        { seg: 6 },
      ),
      'holzDunkel',
    );
  }
  g.add(b.fertig());
  const keil = steinNetz(zweiseitig(7, { schlaege: 9, retusche: 14, dicke: 0.32 }), STEINE.basalt, 26);
  keil.scale.setScalar(0.15);
  keil.position.set(-0.28, 0.05, 1.72);
  keil.rotation.set(-1.45, 0, 0.6);
  g.add(keil);

  const n = u.stufe === 'niedrig' ? 420 : u.stufe === 'mittel' ? 900 : 1600;
  g.add(
    gras(
      gel.streuung(n, 7, (x, q) => gruen(x, q) > 0.35),
      0.3,
      '#3a4326',
      '#76804a',
      { wind: 0.18 },
    ),
  );
  g.add(
    gras(
      gel.streuung(Math.round(n / 4), 13, (_x, _q, y) => y < -0.04),
      1.05,
      '#33402a',
      '#7a8452',
      { halme: 8, neigung: 0.2 },
    ),
  );
  g.add(
    streu(
      feldstein(0.13, 5),
      stoff('stein', { farbe: '#4e4d4b', farbe2: '#3a3a39' }),
      gel.streuung(46, 5, (x, q) => Math.hypot(x, q - 0.6) > 2.6),
      { mass: [0.4, 1.6], schatten: true },
    ),
  );
  const qualm = rauch({ h: 4.4, r: 0.16, n: 34, farbe: '#8c8781', deck: 0.16, tempo: 0.09, wind: 0.4 });
  qualm.position.set(0, 0.7, 0.6);
  g.add(qualm);

  // Der Feuerschein trägt die ganze Szene
  const schein = new THREE.PointLight('#ff8b3d', 60, 0, 1.9);
  schein.position.set(0, 0.95, 0.6);
  schein.castShadow = u.stufe !== 'niedrig';
  schein.shadow.mapSize.set(512, 512);
  schein.shadow.bias = -0.004;
  schein.shadow.radius = 4;
  g.add(schein);
  if (licht) licht.visible = false;

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#0b1422',
      horizont: '#34435c',
      boden: '#141c28',
      sonne: '#a05a48',
      richtung: [-0.6, -0.02, -0.8],
      staerke: 0.55,
    },
    sonne: { farbe: '#9db4dc', staerke: 0.75, richtung: [0.55, 0.75, -0.45] },
    umgebung: 0.62,
    belichtung: 1.25,
    sterne: sterne(300, 900),
    kamera: { azimut: -0.28, hoehe: 0.3, abstand: 22, ziel: [0, 0.6, 0.1] },
    punkte: {
      feuernutzung: [0, 0.85, 0.6],
      faustkeil: [-0.28, 0.2, 1.72],
      kochen: [0.55, 0.62, 1.15],
      speer: laenge(1.9),
    },
    takt: (_dt, t) => {
      schein.intensity =
        60 * (1 + Math.sin(t * 9) * 0.05 + Math.sin(t * 21 + 1) * 0.05 + Math.sin(t * 3.1) * 0.05);
      schein.position.x = Math.sin(t * 7) * 0.03;
    },
  };
};
export default bau;
