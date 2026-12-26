import * as THREE from 'three';
import { zufall } from '../../core/zufall.ts';
import {
  Bau,
  blatt,
  extr,
  kasten,
  kugel,
  lege,
  quader,
  ring,
  rundeck,
  zyl,
  type Geo,
} from '../../three/kit.ts';
import { stoff } from '../../three/stoff.ts';

/** Breite, Höhe und Eckradius des Telefons in Einheiten der Szene */
export const PB = 2.35,
  PH = 4.9,
  PR = 0.4;
export interface Telefonschicht {
  name: string;
  o: THREE.Group;
  /** Ort der Schicht, wenn das Gerät ganz auseinandergezogen ist; vorn ist das Glas */
  z: number;
}

/** Ein Smartphone in sechs Schichten, von vorn nach hinten: gemeinsam genutzt von Szene und Exponat */
export function telefonSchichten(): Telefonschicht[] {
  const dunkel = stoff('glatt', { farbe: '#1a1d20', rau: 0.45 }),
    lagen: Telefonschicht[] = [];
  const lageN = (name: string, z: number, f: (o: Bau) => void): THREE.Group => {
    const o = new Bau();
    f(o);
    const q = o.fertig();
    lagen.push({ o: q, z, name });
    return q;
  };
  const platte = (d: number, e = 0): Geo =>
    extr(rundeck(PB - e, PH - e, PR - e / 2), d, { fase: Math.min(0.012, d / 4), achse: 'z' });
  lageN('Glas', 3.2, (o) => void o.nimm(platte(0.04), stoff('glas', { farbe: '#cfe4ec', deckkraft: 0.28 })));
  const schirm = lageN('Bildschirm', 2.35, (o) => void o.nimm(platte(0.05, 0.1), dunkel));
  // Bildschirm: eine Karte, ein Weg, eine Lage – die Reise in der Hand
  const bild = blatt(
    PB - 0.2,
    PH - 0.2,
    384,
    (c, w, h) => {
      const q = zufall(4);
      c.fillStyle = '#dfe5df';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#a9c8cf';
      c.beginPath();
      c.moveTo(0, h * 0.56);
      c.bezierCurveTo(w * 0.3, h * 0.5, w * 0.5, h * 0.72, w, h * 0.6);
      c.lineTo(w, h * 0.74);
      c.bezierCurveTo(w * 0.6, h * 0.84, w * 0.3, h * 0.62, 0, h * 0.69);
      c.fill();
      c.strokeStyle = '#ffffff';
      for (let i = 0; i < 15; i++) {
        c.lineWidth = i % 4 ? 5 : 12;
        c.beginPath();
        if (i % 2) {
          c.moveTo(0, h * (0.08 + q() * 0.84));
          c.lineTo(w, h * (0.08 + q() * 0.84));
        } else {
          c.moveTo(w * q(), 0);
          c.lineTo(w * q(), h);
        }
        c.stroke();
      }
      c.strokeStyle = '#1d5fd0';
      c.lineWidth = 15;
      c.lineJoin = c.lineCap = 'round';
      c.beginPath();
      c.moveTo(w * 0.24, h * 0.84);
      c.lineTo(w * 0.3, h * 0.6);
      c.lineTo(w * 0.62, h * 0.5);
      c.lineTo(w * 0.56, h * 0.3);
      c.lineTo(w * 0.76, h * 0.2);
      c.stroke();
      c.fillStyle = '#1d5fd0';
      c.beginPath();
      c.arc(w * 0.24, h * 0.84, 22, 0, 7);
      c.fill();
      c.fillStyle = '#c8402e';
      c.beginPath();
      c.arc(w * 0.76, h * 0.165, 24, 0, 7);
      c.moveTo(w * 0.76 - 22, h * 0.172);
      c.lineTo(w * 0.76, h * 0.215);
      c.lineTo(w * 0.76 + 22, h * 0.172);
      c.fill();
      c.fillStyle = 'rgba(20,26,30,.9)';
      c.fillRect(0, 0, w, h * 0.045);
      c.fillStyle = '#fff';
      c.font = "600 24px 'Geologica Variable', Arial, sans-serif";
      c.fillText('06:12', w * 0.08, h * 0.033);
    },
    { leuchtend: 0.75, rau: 0.25 },
  );
  bild.position.z = 0.03;
  bild.castShadow = false;
  schirm.add(bild);
  lageN('Rahmen', 1.45, (o) => {
    o.nimm(
      extr(rundeck(PB, PH, PR), 0.17, {
        fase: 0.03,
        loecher: [rundeck(PB - 0.18, PH - 0.18, PR - 0.08)],
        achse: 'z',
      }),
      'aluminium',
    )
      .nimm(kasten(0.05, 0.6, 0.09, 0.02), 'aluminium', [PB / 2 + 0.02, 0.9, 0])
      .nimm(
        quader(PB - 0.2, PH - 0.3, 0.02, 'y'),
        stoff('metall', { farbe: '#8b9196', farbe2: '#777d82', rau: 0.5, metall: 0.4 }),
        [0, 0, 0.05],
      );
    for (const [x, y] of [
      [-0.7, -1.9],
      [0.7, -1.9],
      [-0.7, 2.0],
      [0.7, 0.4],
    ] as const)
      o.nimm(lege(zyl(0.05, 0.05, 0.04, 10), [0, 0, 0], [90, 0, 0]), 'messing', [x, y, 0.07]);
  });
  lageN('Akku und Platine', 0.55, (o) => {
    o.nimm(kasten(1.25, 2.75, 0.13, 0.05), stoff('glatt', { farbe: '#1f2326', rau: 0.5 }), [-0.42, -0.55, 0])
      .nimm(quader(1.0, 0.5, 0.01, 'y'), stoff('glatt', { farbe: '#d9d9d2', rau: 0.7 }), [-0.42, -1.0, 0.072])
      .nimm(kasten(1.25, 0.12, 0.14, 0.02), stoff('glatt', { farbe: '#c98a3a', rau: 0.5 }), [-0.42, 0.88, 0]);
    o.nimm(kasten(0.72, 4.2, 0.05, 0.01), stoff('schalttafel', { p: [9, 0, 0, 0] }), [0.72, 0.15, 0]).nimm(
      kasten(1.3, 0.95, 0.05, 0.01),
      stoff('schalttafel', { p: [9, 0, 0, 0] }),
      [-0.38, 1.78, 0],
    );
    o.nimm(kasten(0.5, 0.5, 0.08, 0.01), dunkel, [0.72, 0.95, 0.06]).nimm(
      quader(0.32, 0.32, 0.02, 'y'),
      stoff('chip', { p: [24, 0, 0, 0] }),
      [0.72, 0.95, 0.11],
    );
    for (const [x, y, bb, hh] of [
      [0.72, 0.2, 0.44, 0.6],
      [0.72, -0.6, 0.4, 0.36],
      [0.72, -1.25, 0.3, 0.42],
      [-0.6, 1.8, 0.4, 0.4],
      [-0.05, 1.8, 0.32, 0.5],
      [0.72, 1.7, 0.36, 0.3],
    ] as const)
      o.nimm(kasten(bb, hh, 0.07, 0.01), dunkel, [x, y, 0.05]);
  });
  lageN('Kameras und Ladespule', -0.4, (o) => {
    o.nimm(
      kasten(1.05, 1.05, 0.09, 0.08),
      stoff('metall', { farbe: '#3a3f44', farbe2: '#2d3236', rau: 0.4, metall: 0.4 }),
      [-0.5, 1.7, 0],
    );
    for (const [x, y] of [
      [-0.74, 1.94],
      [-0.74, 1.46],
      [-0.24, 1.7],
    ] as const)
      o.nimm(lege(zyl(0.2, 0.2, 0.24, 26), [0, 0, 0], [90, 0, 0]), dunkel, [x, y, 0]).nimm(
        lege(kugel(0.14, [1, 1, 0.45], 18), [0, 0, 0]),
        stoff('glatt', { farbe: '#2a2f55', rau: 0.05, metall: 0.5 }),
        [x, y, 0.11],
      );
    for (let i = 0; i < 6; i++) o.nimm(ring(0.42 + i * 0.075, 0.022, 50, 5), 'kupferNeu', [0, -0.35, 0]);
  });
  lageN(
    'Rückseite',
    -1.2,
    (o) => void o.nimm(platte(0.05), stoff('glatt', { farbe: '#3d4a52', rau: 0.2, klarlack: 0.6 })),
  );
  return lagen;
}
