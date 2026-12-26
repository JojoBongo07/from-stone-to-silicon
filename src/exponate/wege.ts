import * as THREE from 'three';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { figur } from '../three/figuren.ts';
import {
  Bau,
  dreh,
  extr,
  gefaess,
  kasten,
  kreis,
  kugel,
  kurve,
  quader,
  rechteck,
  ring,
  rohr,
  strang,
  tuch,
  unruhe,
  verforme,
  zahnrad,
  zyl,
  type P2,
  type V3,
} from '../three/kit.ts';
import { gras, rauch, streu } from '../three/landschaft.ts';
import { flamme } from '../three/natur.ts';
import { stoff } from '../three/stoff.ts';
import { deck, rumpf, segel, wasserrad } from '../reise/szenen/teile.ts';
import { holz, offen } from './stoffe.ts';
import {
  Faeden,
  HAN,
  Schwarm,
  altern,
  aufschrift,
  bildflaeche,
  bildtext,
  bogen,
  buch,
  formbar,
  han,
  haufen,
  linie,
  relief,
  schirm,
  teil,
  wickel,
  zeilen,
  type Maler,
} from './teile.ts';
import type { Exponatbau } from './index.ts';

const messing = () =>
  stoff('metall', { farbe: '#d2a75a', farbe2: '#94703a', p: [0.12, 0, 0, 0], rau: 0.34, metall: 0.72 });
const eisen = () => stoff('guss', { farbe: '#4b4f53', rau: 0.5 });
const kalk = (f = '#d3c5a2', f2 = '#b7a67e') => stoff('stein', { farbe: f, farbe2: f2, relief: 0.4 });
const wasser = () => stoff('wasser', { farbe: '#4f8a94', farbe2: '#2b5963' });
const klarglas = (f = '#cfe2dc', d = 0.3) => stoff('glas', { farbe: f, deckkraft: d, doppelseitig: true });
const G = Math.PI / 180;

const exponate: Record<string, Exponatbau> = {
  porzellan: () => {
    const g = new THREE.Group(),
      b = new Bau();
    const p = kurve(
      [
        [0.3, 0],
        [0.33, 0.06],
        [0.4, 0.3],
        [0.62, 0.85],
        [0.68, 1.3],
        [0.5, 1.72],
        [0.2, 1.9],
        [0.19, 2.08],
        [0.25, 2.14],
      ],
      80,
    );
    // Kobaltblau unter der Glasur: Wellen, Ranken, Lappenkranz
    const maler: Maler = (c, B, H) => {
      const blau = (d: number): string => `rgba(27,58,132,${d})`;
      c.lineCap = 'round';
      const ring_ = (y: number, w = 0.006): void => {
        c.fillStyle = blau(0.85);
        c.fillRect(0, H * y, B, H * w);
      };
      for (const y of [0.03, 0.045, 0.16, 0.175, 0.3, 0.72, 0.735, 0.955, 0.97]) ring_(y);
      for (let i = 0; i < 26; i++) {
        const x = ((i + 0.5) / 26) * B,
          w = B / 58;
        c.strokeStyle = blau(0.8);
        c.lineWidth = B / 420;
        c.beginPath();
        c.moveTo(x - w, H * 0.945);
        c.quadraticCurveTo(x - w, H * 0.77, x, H * 0.755);
        c.quadraticCurveTo(x + w, H * 0.77, x + w, H * 0.945);
        c.stroke();
        c.fillStyle = blau(0.28);
        c.fill();
      }
      for (let i = 0; i < 16; i++) {
        const x = ((i + 0.5) / 16) * B,
          w = B / 34;
        c.fillStyle = blau(0.55);
        c.beginPath();
        c.moveTo(x - w, H * 0.18);
        c.bezierCurveTo(x - w, H * 0.26, x - w * 0.3, H * 0.25, x, H * 0.29);
        c.bezierCurveTo(x + w * 0.3, H * 0.25, x + w, H * 0.26, x + w, H * 0.18);
        c.fill();
      }
      for (let i = 0; i < 22; i++) {
        const x = (i / 22) * B;
        c.strokeStyle = blau(0.75);
        c.lineWidth = B / 480;
        for (let k = 0; k < 3; k++) {
          c.beginPath();
          c.arc(x + B / 44, H * 0.15, (B / 60) * (1 - k * 0.28), Math.PI, 0);
          c.stroke();
        }
      }
      const n = 5;
      c.strokeStyle = blau(0.85);
      c.lineWidth = B / 300;
      c.beginPath();
      for (let i = 0; i <= 400; i++) {
        const x = (i / 400) * B,
          y = H * (0.51 + 0.1 * Math.sin((i / 400) * 6.283 * n));
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.stroke();
      for (let i = 0; i < n * 2; i++) {
        const x = ((i + 0.5) / (n * 2)) * B,
          y = H * (0.51 - (i % 2 ? -1 : 1) * 0.03),
          r = B / 46;
        for (let k = 0; k < 9; k++) {
          const a = k * 0.698;
          c.fillStyle = blau(0.5 + 0.3 * (k % 2));
          c.beginPath();
          c.ellipse(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.55, r * 0.26, a, 0, 7);
          c.fill();
        }
        c.fillStyle = '#f4f7fa';
        c.beginPath();
        c.arc(x, y, r * 0.34, 0, 7);
        c.fill();
        c.strokeStyle = blau(0.9);
        c.stroke();
        for (let k = 0; k < 4; k++) {
          const a = k * 1.571 + 0.78,
            q = r * 1.75;
          c.fillStyle = blau(0.65);
          c.beginPath();
          c.ellipse(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9, r * 0.5, r * 0.18, a, 0, 7);
          c.fill();
        }
      }
    };
    const mantel = bildflaeche(
      4.2,
      2.3,
      2048,
      maler,
      (u, v) => {
        const [r, y] = p[Math.min(p.length - 1, Math.round(v * (p.length - 1)))]!,
          a = -u * 6.2832;
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      },
      { grund: '#eef2f4', rau: 0.1, nu: 90, nv: 80 },
    );
    g.add(mantel);
    b.nimm(
      gefaess(p, 0.03, 70),
      stoff('glatt', { farbe: '#e9eef0', rau: 0.12 }),
      [0, 0.001, 0],
      [0, 0, 0],
      [0.995, 0.999, 0.995],
    );
    // Dünnwandige Schale, Kaolin und Scherbe
    b.nimm(
      gefaess(
        kurve(
          [
            [0.12, 0],
            [0.14, 0.07],
            [0.34, 0.24],
            [0.46, 0.5],
          ],
          40,
        ),
        0.012,
        60,
      ),
      stoff('glatt', { farbe: '#f3f5f2', rau: 0.1, glut: '#ffe9cf', glutstaerke: 0.14 }),
      [1.25, 0, 0.35],
    );
    b.nimm(
      unruhe(kugel(0.26, [1.2, 0.75, 1], 14), 0.06, 5),
      stoff('stein', { farbe: '#efece4', farbe2: '#d8d0c0', relief: 0.6 }),
      [0.72, 0.17, 1.0],
    );
    b.nimm(
      unruhe(kugel(0.17, [1.1, 0.8, 1], 12), 0.05, 6),
      stoff('stein', { farbe: '#d9b8a5', farbe2: '#b68f7c', relief: 0.6 }),
      [1.22, 0.12, 1.12],
    );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.15, 0.22, 1] };
  },

  'zahl-null': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#7a5638', '#4a3220');
    b.nimm(kasten(3.3, 0.1, 2.3, 0.03), h, [0, 0.05, 0]);
    for (const s of [-1, 1]) {
      b.nimm(kasten(3.3, 0.12, 0.09, 0.02), h, [0, 0.13, s * 1.1]);
      b.nimm(kasten(0.09, 0.12, 2.12, 0.02), h, [s * 1.6, 0.13, 0]);
    }
    for (const x of [-0.78, 0, 0.78]) b.nimm(quader(0.03, 0.05, 2.1), h, [x, 0.12, 0]);
    b.nimm(
      quader(3.1, 0.03, 2.1),
      stoff('sand', { farbe: '#d3b98a', farbe2: '#b99b69', relief: 0.8 }),
      [0, 0.1, 0],
    );
    g.add(b.fertig());
    const steine = new THREE.InstancedMesh(
        unruhe(kugel(0.1, [1, 0.6, 0.9], 20), 0.012, 7),
        stoff('stein', { farbe: '#6f7f86', farbe2: '#4c5a61', relief: 0.3 }),
        36,
      ),
      o = new THREE.Object3D(),
      z = zufall(3);
    steine.castShadow = true;
    steine.frustumCulled = false;
    const zeile = schirm(3.1, 0.62, 1000, { durchsichtig: true });
    zeile.mesh.rotation.x = -Math.PI / 2;
    zeile.mesh.position.set(0, 0.121, 0.75);
    g.add(steine, zeile.mesh);
    const dreh_ = Array.from({ length: 36 }, () => [z() * 6, zwischen(z, 0.85, 1.12)] as const);
    const stelle = (s: number): void => {
      const n = Math.round(s * 9999),
        d = [3, 2, 1, 0].map((k) => Math.floor(n / 10 ** k) % 10);
      for (let i = 0; i < 36; i++) {
        const sp = Math.floor(i / 9),
          k = i % 9,
          da = k < d[sp]!;
        o.position.set(-1.17 + sp * 0.78 + ((k % 3) - 1) * 0.22, 0.17, -0.72 + Math.floor(k / 3) * 0.36);
        o.rotation.set(0, dreh_[i]![0], 0);
        o.scale.setScalar(da ? dreh_[i]![1] : 0);
        o.updateMatrix();
        steine.setMatrixAt(i, o.matrix);
      }
      steine.instanceMatrix.needsUpdate = true;
      zeile.male((c, B, H) => {
        c.fillStyle = c.strokeStyle = '#4a3218';
        c.font = `600 ${H * 0.86}px 'Geologica Variable', sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        d.forEach((q, i) => {
          const x = B * (0.5 + (-1.17 + i * 0.78) / 3.1);
          if (q) c.fillText(String(q), x, H * 0.54);
          else {
            c.beginPath();
            c.arc(x, H * 0.5, H * 0.11, 0, 7);
            c.fill();
          }
        });
      });
    };
    stelle(0.6050001);
    return {
      gruppe: g,
      blick: [0, 1, 0.75],
      regler: { name: 'Zahl legen', wert: 0.6050001, stelle },
      hinweis:
        'Zählbrett mit vier Stellen als Denkmodell. Die leere Spalte bekommt den Punkt, der in Indien und Kambodscha für Null stand.',
    };
  },

  blockdruck: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(5),
      text = Array.from({ length: 48 }, () => HAN[Math.floor(z() * HAN.length)]!);
    const satz =
      (spiegel: boolean, farbe: string): Maler =>
      (c, B, H) => {
        c.strokeStyle = farbe;
        c.fillStyle = farbe;
        c.lineWidth = B * 0.008;
        for (const m of [0.045, 0.06]) c.strokeRect(B * m, H * m * 1.3, B * (1 - 2 * m), H * (1 - 2.6 * m));
        text.forEach((t, i) => {
          const sp = Math.floor(i / 6),
            x = B * (0.09 + (spiegel ? sp : 7 - sp) * 0.104),
            y = H * (0.115 + (i % 6) * 0.13);
          c.strokeStyle = farbe;
          han(c, t, x, y, B * 0.075, spiegel, 0.12);
        });
      };
    // Druckstock: Zeichen stehen spiegelverkehrt erhaben
    b.nimm(
      relief(
        1.9,
        1.25,
        1100,
        0.038,
        (c, B, H) => {
          c.fillStyle = '#000';
          c.fillRect(0, 0, B, H);
          satz(true, '#fff')(c, B, H);
        },
        (u, v, d) => [
          (u - 0.5) * 1.9,
          u < 0.003 || u > 0.997 || v < 0.004 || v > 0.996 ? 0 : 0.17 + d,
          (0.5 - v) * 1.25,
        ],
        { nu: 300, weich: 1, dunkel: 0 },
      ),
      stoff('holz', { farbe: '#a07a50', farbe2: '#6d4e30' }),
      [-0.75, 0, 0.1],
      [0, 8, 0],
    );
    const schwarz = schirm(1.9, 1.25, 1100, { durchsichtig: true, rau: 0.25 });
    schwarz.male((c, B, H) => satz(true, '#0d0c0c')(c, B, H));
    schwarz.mesh.rotation.set(-Math.PI / 2, 0, 8 * G);
    schwarz.mesh.position.set(-0.75, 0.212, 0.1);
    g.add(schwarz.mesh);
    const druck = bogen(
      1.9,
      1.25,
      1100,
      (c, B, H) => {
        altern(c, B, H, 3, 0.8);
        satz(false, 'rgba(24,20,17,.9)')(c, B, H);
      },
      { grund: '#e9dfc4', welle: 0.03, seed: 4 },
    );
    druck.position.set(1.2, 0.01, -0.35);
    druck.rotation.y = -0.16;
    // Bürste, Reiber, Tusche
    b.nimm(
      rohr(
        [
          [0.75, 0.22, 0.95],
          [1.35, 0.3, 0.8],
        ],
        0.045,
      ),
      holz(),
    );
    b.nimm(
      verforme(zyl(0.13, 0.075, 0.3, 26), (v) => {
        v.y += 0.02 * Math.sin(v.x * 90) * (v.y < 0 ? 1 : 0);
      }),
      stoff('stroh', { farbe: '#8a6d45', farbe2: '#4f3c26' }),
      [0.62, 0.16, 0.98],
      [0, 0, 74],
    );
    b.nimm(
      kasten(0.5, 0.1, 0.36, 0.05),
      stoff('stein', { farbe: '#3b3c3e', farbe2: '#2a2b2d', relief: 0.2 }),
      [1.75, 0.05, 0.85],
      [0, -12, 0],
    );
    b.nimm(
      kugel(0.15, [1.1, 0.05, 0.75], 26),
      stoff('glatt', { farbe: '#0c0c0e', rau: 0.08 }),
      [1.72, 0.1, 0.85],
      [0, -12, 0],
    );
    b.nimm(
      kasten(0.3, 0.07, 0.11, 0.015),
      stoff('glatt', { farbe: '#17171a', rau: 0.4 }),
      [2.2, 0.04, 0.72],
      [0, 30, 0],
    );
    g.add(b.fertig(), druck);
    return { gruppe: g, blick: [0.02, 1, 0.8] };
  },

  krankenhaus: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      w = stoff('mauer', {
        farbe: '#d8bf93',
        farbe2: '#b89a68',
        farbe3: '#c8ab78',
        skala: 0.9,
        relief: 0.35,
      }),
      putz = stoff('lehm', { farbe: '#e4d3b0', farbe2: '#cdb88f', relief: 0.2 }),
      laken = [
        stoff('gewebe', { farbe: '#e9e2d2', farbe2: '#d6ccb6' }),
        stoff('gewebe', { farbe: '#7f9aa0', farbe2: '#60797f' }),
        stoff('gewebe', { farbe: '#b06a48', farbe2: '#8a4d33' }),
      ];
    b.nimm(quader(4.6, 0.1, 4.6), stoff('raster', { farbe: '#cdbb95', farbe2: '#a8946c' }), [0, -0.05, 0]);
    b.nimm(quader(1.9, 0.02, 1.9), stoff('raster', { farbe: '#e6ddca', farbe2: '#8a6f55' }), [0, 0.005, 0]);
    // Wasserbecken
    b.nimm(
      extr(kreis(0.36, 8), 0.1, { loecher: [kreis(0.3, 8)] }),
      stoff('glatt', { farbe: '#e8e4da', rau: 0.35 }),
      [0, 0.06, 0],
      [90, 22.5, 0],
    );
    b.nimm(zyl(0.3, 0.3, 0.02, 8), wasser(), [0, 0.07, 0], [0, 22.5, 0]);
    b.nimm(
      dreh(
        [
          [0.05, 0],
          [0.03, 0.12],
          [0.1, 0.2],
          [0, 0.19],
        ],
        20,
      ),
      stoff('glatt', { farbe: '#e8e4da', rau: 0.35 }),
      [0, 0.06, 0],
    );
    const spitz = (r: number, x: number, h0: number): P2[] => {
      const p: P2[] = [
        [x - r, 0.001],
        [x - r, h0],
      ];
      for (let i = 1; i < 9; i++) p.push([x - r + (r * i) / 9, h0 + r * 1.15 * Math.sin((i / 9) * 1.5)]);
      p.push([x, h0 + r * 1.2]);
      for (let i = 8; i > 0; i--) p.push([x + r - (r * i) / 9, h0 + r * 1.15 * Math.sin((i / 9) * 1.5)]);
      p.push([x + r, h0], [x + r, 0.001]);
      return p;
    };
    for (let i = 0; i < 4; i++) {
      const vorn = i === 0,
        q = new Bau();
      // Hofwand mit großem Bogen, vorn niedrig geschnitten
      if (!vorn)
        q.nimm(
          extr(rechteck(1.96, 1.25, 0, 0.625), 0.09, {
            loecher: [spitz(0.42, 0, 0.55), spitz(0.14, -0.72, 0.4), spitz(0.14, 0.72, 0.4)],
          }),
          putz,
          [0, 0, -0.98],
        );
      else
        q.nimm(
          extr(
            [
              [-0.98, 0],
              [-0.86, 0],
              [-0.86, 0.2],
              [-0.98, 0.2],
            ],
            0.09,
          ),
          putz,
          [0, 0, -0.98],
        );
      const hoch = vorn ? 0.24 : i === 2 ? 1.05 : 0.7;
      q.nimm(quader(4.6, hoch, 0.1, 'y'), w, [0, hoch / 2, -2.25]);
      for (const s of [-1, 1])
        q.nimm(quader(0.09, vorn ? 0.24 : 0.7, 1.26, 'y'), w, [s * 0.55, (vorn ? 0.24 : 0.7) / 2, -1.6]);
      // Betten im Saal und in der Eckkammer
      for (const [x, z] of [
        [-1.55, -1.95],
        [-1.02, -1.95],
        [-2.02, -1.45],
        [1.02, -1.95],
      ] as const) {
        q.nimm(kasten(0.3, 0.09, 0.58, 0.015), holz(), [x, 0.09, z], [0, x < -1.8 ? 90 : 0, 0]);
        q.nimm(
          kasten(0.27, 0.06, x < -1.8 ? 0.54 : 0.54, 0.025),
          laken[(i + Math.round(x * 4 + 20)) % 3]!,
          [x, 0.155, z],
          [0, x < -1.8 ? 90 : 0, 0],
        );
      }
      if (i === 2)
        for (let k = 0; k < 14; k++)
          q.nimm(
            dreh(
              [
                [0, 0],
                [0.035, 0],
                [0.045, 0.05],
                [0.025, 0.1],
                [0.032, 0.12],
                [0, 0.12],
              ],
              14,
            ),
            stoff('ton', { farbe: ['#a5633a', '#5f8a86', '#c9a368'][k % 3]!, farbe2: '#6d4028' }),
            [-0.42 + (k % 7) * 0.14, 0.32 + Math.floor(k / 7) * 0.24, -2.15],
          );
      if (i === 2) for (const y of [0.31, 0.55]) q.nimm(quader(1.0, 0.02, 0.14, 'x'), holz(), [0, y, -2.14]);
      const o = q.fertig();
      o.rotation.y = i * (Math.PI / 2) + Math.PI;
      g.add(o);
    }
    figur(b, [-0.35, 0, 0.62], -60, {
      groesse: 0.48,
      gewand: 'lang',
      gewandfarbe: '#3f5f66',
      hut: 'tuch',
      hutfarbe: '#ece5d5',
      haltung: 'zeigen',
    });
    figur(b, [0.12, 0, 0.72], -110, {
      groesse: 0.46,
      gewand: 'lang',
      gewandfarbe: '#8a5a3a',
      hut: 'tuch',
      hutfarbe: '#d8cdb4',
    });
    figur(b, [0.3, 0, 0.45], -130, {
      groesse: 0.46,
      gewand: 'lang',
      gewandfarbe: '#c4b48e',
      hut: 'tuch',
      hutfarbe: '#ece5d5',
    });
    figur(b, [-0.75, 0, -1.5], 30, {
      groesse: 0.47,
      gewand: 'lang',
      gewandfarbe: '#59704a',
      hut: 'tuch',
      hutfarbe: '#ece5d5',
      haltung: 'arbeiten',
    });
    g.add(b.fertig());
    return { gruppe: g, blick: [0.45, 0.95, 1] };
  },

  algebra: () => {
    // x² + 10x = 39: vier Streifen und vier Ecken ergänzen das Quadrat zu 64
    const g = new THREE.Group(),
      x = 1.05,
      s = 0.55,
      H = 0.13;
    const teil = (b: number, t: number, f: string, text: string): THREE.Group => {
      const q = new Bau(),
        o = new THREE.Group();
      q.nimm(kasten(b - 0.015, H, t - 0.015, 0.02), stoff('holz', { farbe: f, farbe2: f, relief: 0.4 }));
      o.add(q.fertig());
      const p = schirm(b * 0.9, t * 0.9, 256, { durchsichtig: true });
      p.male((c, B, Hh) => {
        c.fillStyle = '#1d1712';
        c.font = `600 ${Math.min(B, Hh) * 0.42}px 'Geologica Variable', sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.translate(B / 2, Hh / 2);
        if (b < t * 0.7) c.rotate(-Math.PI / 2);
        c.fillText(text, 0, 0);
      });
      p.mesh.rotation.x = -Math.PI / 2;
      p.mesh.position.y = H / 2 + 0.003;
      o.add(p.mesh);
      g.add(o);
      return o;
    };
    const mitte = teil(x, x, '#c79a5b', 'x²'),
      streifen = [0, 1, 2, 3].map((i) => teil(i % 2 ? s : x, i % 2 ? x : s, '#8fa08a', '2½ x')),
      ecken = [0, 1, 2, 3].map(() => teil(s, s, '#b8694a', '6¼'));
    const b = new Bau();
    b.nimm(kasten(5.2, 0.08, 3.3, 0.03), stoff('glatt', { farbe: '#3b444a', rau: 0.85 }), [0.4, -0.04, 0]);
    g.add(b.fertig());
    const zeile = aufschrift(g, 4.9, 0.42, [0.4, 0.004, 1.38]);
    const d = (x + s) / 2,
      weich = (q: number): number => {
        const t = klemme(q, 0, 1);
        return t * t * (3 - 2 * t);
      };
    const stelle = (r: number): void => {
      const a = weich(r / 0.5),
        e = weich((r - 0.5) / 0.5);
      mitte.position.set(-0.8, H / 2, -0.25);
      streifen.forEach((o, i) => {
        const w = i * 90 * G,
          zx = -0.8 + Math.sin(w) * d,
          zz = -0.25 - Math.cos(w) * d;
        o.position.set(
          1.15 + (i % 2 ? 0.95 + (i > 1 ? 0.62 : 0) : 0) * (1 - a) + (zx - 1.15) * a,
          H / 2 + 0.5 * Math.sin(Math.PI * a),
          (i % 2 ? -0.65 : i ? -0.1 : -0.75) * (1 - a) + zz * a,
        );
      });
      ecken.forEach((o, i) => {
        const sx = i % 2 ? 1 : -1,
          sz = i > 1 ? 1 : -1;
        o.position.set(
          (0.92 + i * 0.585) * (1 - e) + (-0.8 + sx * d) * e,
          H / 2 + 0.6 * Math.sin(Math.PI * e),
          0.75 * (1 - e) + (-0.25 + sz * d) * e,
        );
      });
      zeile(
        e > 0.98
          ? '39 + 25 = 64, die Seite misst 8, also x = 3'
          : a > 0.98
            ? 'Zusammen 39, es fehlen vier Ecken'
            : 'x² + 10 x = 39',
      );
    };
    stelle(0.5);
    return { gruppe: g, blick: [0.05, 1, 0.7], regler: { name: 'Quadrat ergänzen', wert: 0.5, stelle } };
  },

  destillation: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      glas = klarglas('#bcd6cd', 0.32);
    b.nimm(
      unruhe(
        dreh(
          [
            [0.42, 0],
            [0.62, 0],
            [0.58, 0.85],
            [0.42, 0.95],
            [0.34, 0.92],
            [0.4, 0.8],
            [0.42, 0.1],
          ],
          60,
          { von: 1.95, bis: 7.45, knick: 0.6 },
        ),
        0.015,
        5,
      ),
      stoff('lehm', { farbe: '#b07a54', farbe2: '#855638', relief: 0.5 }),
      [-0.75, 0, 0],
    );
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      b.nimm(
        unruhe(kugel(0.075, [1.2, 0.8, 1], 8), 0.02, 9, i),
        stoff('stein', { farbe: '#2a2624', farbe2: '#161413' }),
        [-0.75 + Math.cos(a) * 0.2, 0.08, Math.sin(a) * 0.2],
      );
    }
    b.dazu(flamme(0.42, 0.18, 5, 8), [-0.75, 0.12, 0]);
    // Kolben mit Wein, Helm mit Schnabel, Vorlage
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.22, 0.03],
            [0.36, 0.26],
            [0.32, 0.5],
            [0.16, 0.75],
            [0.14, 1.0],
          ],
          50,
        ),
        0.018,
        50,
      ),
      glas,
      [-0.75, 0.62, 0],
    );
    b.nimm(
      dreh(
        [
          ...kurve(
            [
              [0, 0.02],
              [0.2, 0.05],
              [0.335, 0.26],
            ],
            24,
          ),
          [0, 0.26],
        ],
        50,
      ),
      stoff('glatt', { farbe: '#8a2f3a', rau: 0.08 }),
      [-0.75, 0.62, 0],
    );
    b.nimm(
      dreh(
        kurve(
          [
            [0.17, 0],
            [0.3, 0.05],
            [0.33, 0.2],
            [0.2, 0.42],
            [0.05, 0.48],
            [0.03, 0.56],
            [0, 0.57],
          ],
          50,
        ),
        50,
      ),
      glas,
      [-0.75, 1.58, 0],
    );
    b.nimm(
      dreh(
        [
          [0.16, 0],
          [0.18, 0.03],
          [0.16, 0.06],
        ],
        40,
      ),
      stoff('lehm', { farbe: '#c9b79a', farbe2: '#a8957a' }),
      [-0.75, 1.55, 0],
    );
    b.nimm(
      rohr(
        [
          [-0.46, 1.68, 0],
          [-0.1, 1.55, 0.05],
          [0.45, 1.12, 0.1],
          [0.72, 0.86, 0.1],
        ],
        (t) => 0.055 - 0.028 * t,
        { seg: 18 },
      ),
      glas,
    );
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.2, 0.02],
            [0.3, 0.2],
            [0.24, 0.38],
            [0.07, 0.5],
            [0.065, 0.68],
            [0.09, 0.71],
          ],
          50,
        ),
        0.014,
        50,
      ),
      glas,
      [0.76, 0.12, 0.1],
    );
    b.nimm(
      dreh(
        [
          [0, 0.02],
          [0.18, 0.03],
          [0.265, 0.15],
          [0, 0.15],
        ],
        40,
      ),
      stoff('glatt', { farbe: '#d9e4dc', rau: 0.05 }),
      [0.76, 0.12, 0.1],
    );
    b.nimm(
      ring(0.2, 0.05, 40, 10),
      stoff('stroh', { farbe: '#b39a5e', farbe2: '#806a3a' }),
      [0.76, 0.1, 0.1],
      [90, 0, 0],
    );
    g.add(b.fertig());
    const l = new THREE.PointLight('#ff8a3c', 1.6, 0, 1.7);
    l.position.set(-0.75, 0.42, 0.25);
    const perlen = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.014, 10, 8),
        stoff('glatt', { farbe: '#e6eee9', rau: 0.05 }),
        5,
      ),
      o = new THREE.Object3D();
    perlen.frustumCulled = false;
    const dampf = rauch({
      h: 1.05,
      r: 0.12,
      n: 26,
      farbe: '#dfe6e2',
      deck: 0.16,
      tempo: 0.35,
      wind: 0,
      seed: 5,
    });
    dampf.position.set(-0.75, 0.95, 0);
    g.add(l, perlen, dampf);
    const weg: V3[] = linie(
      [
        [-0.35, 1.62, 0.01],
        [-0.1, 1.51, 0.05],
        [0.45, 1.08, 0.1],
        [0.74, 0.83, 0.1],
        [0.75, 0.6, 0.1],
        [0.76, 0.28, 0.1],
      ],
      60,
    );
    const setze = (t: number): void => {
      for (let i = 0; i < 5; i++) {
        const q = (t * 0.22 + i / 5) % 1,
          p = weg[Math.min(59, Math.floor((q < 0.75 ? q * 0.9 : 0.675 + (q - 0.75) * 1.3) * 60))]!;
        o.position.set(...p);
        o.updateMatrix();
        perlen.setMatrixAt(i, o.matrix);
      }
      perlen.instanceMatrix.needsUpdate = true;
      l.intensity = 1.6 + Math.sin(t * 11) * 0.25;
    };
    setze(0.3);
    return { gruppe: g, blick: [0.05, 0.2, 1], laeuft: true, takt: (_d, t) => (setze(t), true) };
  },

  schiesspulver: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      schale = stoff('ton', { farbe: '#8f7f68', farbe2: '#6a5b48' });
    // Drei Zutaten im späteren Mischungsverhältnis nach Gewicht: 75, 10, 15
    for (const [x, zz, r, R, h, f, f2, name] of [
      [-1.05, 0.55, 0.52, 0.4, 0.3, '#ece9e1', '#cfcabd', 1],
      [0.02, 0.85, 0.3, 0.2, 0.14, '#dcc238', '#a8901f', 2],
      [0.88, 0.72, 0.36, 0.26, 0.17, '#2b2827', '#151313', 3],
    ] as const) {
      b.nimm(
        gefaess(
          [
            [0, 0],
            [r * 0.6, 0],
            [r, 0.12],
          ],
          0.025,
          40,
        ),
        schale,
        [x, 0, zz],
      );
      g.add(
        haufen(
          unruhe(kugel(0.028, [1, 0.8, 1], 5), 0.008, 30),
          stoff('glatt', { farbe: f, farbe2: f2, rau: 0.9 }),
          420,
          R,
          h,
          [x, 0.06, zz],
          { seed: name },
        ),
      );
    }
    // Feuerlanze: Bambusrohr am Speer
    const bam = stoff('holz', { farbe: '#b9a05c', farbe2: '#86713a' });
    b.nimm(
      rohr(
        [
          [-2.0, 0.35, -0.55],
          [0.6, 1.2, -0.55],
        ],
        0.032,
      ),
      holz(),
    );
    b.nimm(
      rohr(
        [
          [-0.62, 0.93, -0.53],
          [0.52, 1.3, -0.53],
        ],
        0.095,
        { seg: 26 },
      ),
      bam,
    );
    for (const t of [0.02, 0.36, 0.7, 0.97])
      b.nimm(ring(0.097, 0.013, 30, 8), bam, [-0.62 + 1.14 * t, 0.93 + 0.37 * t, -0.53], [0, 90, 18]);
    for (const t of [0.14, 0.55, 0.88])
      b.nimm(
        wickel(
          [-0.62 + 1.14 * t, 0.9 + 0.37 * t, -0.54],
          [-0.54 + 1.14 * t, 0.926 + 0.37 * t, -0.54],
          0.125,
          5,
          0.012,
        ),
        'seil',
      );
    b.nimm(
      extr(
        [
          [0, -0.035],
          [0.34, -0.07],
          [0.62, 0],
          [0.34, 0.07],
          [0, 0.035],
        ],
        0.025,
        { fase: 0.01 },
      ),
      eisen(),
      [0.58, 1.19, -0.55],
      [0, 0, 18],
    );
    for (const [x, h] of [
      [-1.5, 0.52],
      [0.1, 1.05],
    ] as const)
      for (const s of [-1, 1])
        b.nimm(
          rohr(
            [
              [x + s * 0.03, h + 0.08, -0.55 - s * 0.05],
              [x - s * 0.03, 0, -0.55 + s * 0.3],
            ],
            0.026,
          ),
          holz(),
        );
    g.add(b.fertig());
    // Flammenstrahl mit Funken
    const strahl = flamme(1.15, 0.17, 5, 12);
    strahl.position.set(0.52, 1.3, -0.53);
    strahl.rotation.z = -72 * G;
    const z = zufall(9),
      n = 90,
      f = Array.from(
        { length: n },
        () => [zwischen(z, 0.8, 2.1), zwischen(z, -0.45, 0.5), zwischen(z, -0.4, 0.4), z()] as const,
      ),
      funken = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.011, 6, 5),
        new THREE.MeshBasicMaterial({ color: '#ffd08a' }),
        n,
      ),
      o = new THREE.Object3D(),
      l = new THREE.PointLight('#ff9a4a', 2.4, 0, 1.6);
    funken.frustumCulled = false;
    l.position.set(0.95, 1.5, -0.2);
    g.add(strahl, funken, l);
    const setze = (t: number): void => {
      f.forEach(([vx, vy, vz, p], i) => {
        const q = (t * 0.9 + p) % 1;
        o.position.set(0.52 + vx * q * 0.95, 1.3 + (vx * 0.32 + vy) * q - 0.9 * q * q, -0.53 + vz * q);
        o.scale.setScalar(1.2 - q);
        o.updateMatrix();
        funken.setMatrixAt(i, o.matrix);
      });
      funken.instanceMatrix.needsUpdate = true;
      l.intensity = 2.4 + Math.sin(t * 17) * 0.4 + Math.sin(t * 41) * 0.3;
    };
    setze(0.5);
    return { gruppe: g, blick: [0.1, 0.45, 1], laeuft: true, takt: (_d, t) => (setze(t), true) };
  },

  astrolab: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      R = 0.74,
      C = R * Math.tan(((90 + 23.44) / 2) * G),
      P = 33.3 * G;
    // Stereografische Projektion für 33 Grad Nord, die Breite von Bagdad
    b.nimm(
      dreh(
        [
          [C + 0.02, 0],
          [C + 0.2, 0],
          [C + 0.2, 0.14],
          [C + 0.03, 0.14],
          [C + 0.02, 0.05],
        ],
        120,
        { knick: 0.4 },
      ),
      m,
      [0, 0, 0],
      [90, 0, 0],
    );
    b.nimm(zyl(C + 0.2, C + 0.2, 0.05, 120), m, [0, 0, -0.01], [90, 0, 0]);
    b.nimm(
      extr(
        [
          [-0.34, 0],
          [0.34, 0],
          [0.2, 0.2],
          [0.09, 0.28],
          [0.06, 0.4],
          [-0.06, 0.4],
          [-0.09, 0.28],
          [-0.2, 0.2],
        ],
        0.1,
        { fase: 0.02 },
      ),
      m,
      [0, C + 0.17, 0.05],
    );
    b.nimm(ring(0.13, 0.022, 40, 10), m, [0, C + 0.68, 0.05]);
    g.add(b.fertig());
    const W = (C + 0.2) * 2;
    g.add(
      (() => {
        const s = schirm(W, W, 1600, { durchsichtig: true, metall: 0.35, rau: 0.5 });
        s.male((c, B) => {
          const k = B / W,
            X = B / 2,
            Y = B / 2;
          c.strokeStyle = '#4a3212';
          c.fillStyle = '#4a3212';
          c.lineWidth = 2.4;
          c.save();
          c.beginPath();
          c.arc(X, Y, C * k, 0, 7);
          c.clip();
          for (const r of [R, R * Math.tan(((90 - 23.44) / 2) * G)]) {
            c.beginPath();
            c.arc(X, Y, r * k, 0, 7);
            c.stroke();
          }
          for (let a = 0; a < 90; a += 6) {
            const q = Math.sin(P) + Math.sin(a * G);
            c.lineWidth = a ? 1.8 : 4;
            c.beginPath();
            c.arc(X, Y - ((R * Math.cos(P)) / q) * k, ((R * Math.cos(a * G)) / q) * k, 0, 7);
            c.stroke();
          }
          // Azimutkreise durch Zenit und Nadir
          const ze = R * Math.tan((Math.PI / 2 - P) / 2),
            na = -R / Math.tan((Math.PI / 2 - P) / 2),
            mi = (ze + na) / 2,
            ra = (ze - na) / 2;
          c.save();
          c.beginPath();
          c.arc(X, Y - (R / Math.tan(P)) * k, (R / Math.sin(P)) * k, 0, 7);
          c.clip();
          c.lineWidth = 1.5;
          for (let a = 0; a < 180; a += 15) {
            if (a === 90) {
              c.beginPath();
              c.moveTo(X, 0);
              c.lineTo(X, B);
              c.stroke();
              continue;
            }
            const d = ra * Math.tan(a * G),
              r = ra / Math.cos(a * G);
            c.beginPath();
            c.arc(X + d * k, Y - mi * k, Math.abs(r) * k, 0, 7);
            c.stroke();
          }
          c.restore();
          c.restore();
          for (let a = 0; a < 360; a += 5) {
            const w = a * G,
              r0 = C + 0.045,
              r1 = C + (a % 15 ? 0.09 : 0.16);
            c.lineWidth = a % 15 ? 2 : 3.4;
            c.beginPath();
            c.moveTo(X + Math.cos(w) * r0 * k, Y + Math.sin(w) * r0 * k);
            c.lineTo(X + Math.cos(w) * r1 * k, Y + Math.sin(w) * r1 * k);
            c.stroke();
          }
        });
        s.mesh.position.z = 0.018;
        const rand = s.mesh.clone();
        rand.position.z = 0.142;
        rand.geometry = new THREE.RingGeometry(C + 0.03, C + 0.2, 120);
        const uv = rand.geometry.getAttribute('uv'),
          po = rand.geometry.getAttribute('position');
        for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + po.getX(i) / W, 0.5 + po.getY(i) / W);
        const beide = new THREE.Group();
        beide.add(s.mesh, rand);
        return beide;
      })(),
    );
    // Netz mit Ekliptik und Sternzeigern
    const n = new Bau(),
      hell = stoff('metall', { farbe: '#e8c87e', farbe2: '#b08c4a', rau: 0.3, metall: 0.7 }),
      K = R * Math.tan(((90 - 23.44) / 2) * G),
      er = (C + K) / 2,
      em = (C - K) / 2;
    const ringe = (r: number, w: number, x: number, y: number): void =>
      void n.nimm(extr(kreis(r, 90), 0.022, { loecher: [kreis(r - w, 90)] }), hell, [x, y, 0]);
    ringe(C, 0.055, 0, 0);
    ringe(er, 0.1, 0, -em);
    n.nimm(quader(2 * C - 0.06, 0.05, 0.022), hell);
    n.nimm(quader(0.05, C + K - 0.04, 0.022), hell, [0, (C - K) / 2 - 0.02, 0]);
    for (const [ra, de] of [
      [101, -16.7],
      [279, 38.8],
      [69, 16.5],
      [152, 12],
      [201, -11],
      [214, 19],
      [298, 8.9],
      [78, -8.2],
      [115, 5.2],
      [310, 45.3],
      [37, 23],
      [263, 12.5],
    ] as const) {
      const r = R * Math.tan(((90 - de) / 2) * G),
        x = Math.cos(ra * G) * r,
        y = Math.sin(ra * G) * r;
      // Fuß des Zeigers am nächsten Ring
      const dx = x,
        dy = y + em,
        l = Math.hypot(dx, dy) || 1,
        f = er - 0.05,
        a =
          Math.abs(l - er) < Math.abs(r - C) || r < 0.4
            ? [(dx / l) * f, (dy / l) * f - em]
            : [(x / r) * (C - 0.03), (y / r) * (C - 0.03)];
      n.nimm(
        rohr(
          [
            [a[0]!, a[1]!, 0],
            [(a[0]! + x) / 2 + (y - a[1]!) * 0.3, (a[1]! + y) / 2 - (x - a[0]!) * 0.3, 0.004],
            [x, y, 0.008],
          ],
          (t) => 0.034 * (1 - t) + 0.004,
          { flach: 0.4 },
        ),
        hell,
      );
      n.nimm(kugel(0.014), 'silber', [x, y, 0.012]);
    }
    const netz = n.fertig();
    netz.position.z = 0.075;
    const zb = new Bau();
    zb.nimm(kasten(2 * C + 0.3, 0.05, 0.018, 0.006), hell);
    zb.nimm(
      dreh(
        [
          [0, 0],
          [0.07, 0],
          [0.06, 0.07],
          [0.03, 0.09],
          [0, 0.09],
        ],
        24,
      ),
      hell,
      [0, 0, 0],
      [90, 0, 0],
    );
    const zeiger = zb.fertig();
    zeiger.position.z = 0.16;
    g.add(netz, zeiger);
    const stelle = (s: number): void => {
      netz.rotation.z = -s * 6.2832;
      zeiger.rotation.z = -s * 6.2832 + 0.7;
    };
    stelle(0.18);
    return { gruppe: g, blick: [0.35, 0.12, 1], regler: { name: 'Himmel drehen', wert: 0.18, stelle } };
  },

  windmuehle: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      lehm = stoff('lehm', { farbe: '#c99f6c', farbe2: '#a47d4c', relief: 0.6 });
    // Untergeschoss mit Mahlgang, darüber der Windkanal
    b.nimm(unruhe(quader(2.6, 0.12, 2.2), 0.01, 4), lehm, [0, 0.06, 0]);
    b.nimm(quader(2.6, 1.0, 0.24), lehm, [0, 0.62, -0.98]);
    for (const s of [-1, 1]) b.nimm(quader(0.24, 1.0, 1.0), lehm, [s * 1.18, 0.62, -0.5]);
    b.nimm(
      unruhe(
        extr(rechteck(2.6, 2.2), 0.14, { loecher: [kreis(0.08, 16), rechteck(1.7, 0.72, 0, -0.74)] }),
        0.008,
        4,
      ),
      lehm,
      [0, 1.18, 0],
      [-90, 0, 0],
    );
    for (const s of [-1, 1])
      for (const zz of [0.55, 0.95])
        b.nimm(
          rohr(
            [
              [s * 1.1, 0.1, zz],
              [s * 1.1, 1.12, zz],
            ],
            0.07,
          ),
          holz(),
        );
    // Wände: Der Schlitz lässt den Wind nur auf eine Hälfte
    const wand = (x: number, z: number, br: number, t: number): void =>
      void b.nimm(unruhe(quader(br, 1.75, t), 0.012, 4, x * 3 + z), lehm, [x, 2.12, z]);
    wand(-1.18, 0, 0.22, 1.9);
    wand(1.18, 0, 0.22, 1.9);
    wand(-0.52, -0.98, 1.1, 0.2);
    b.nimm(
      rohr(
        [
          [-1.25, 3.02, 0],
          [1.25, 3.02, 0],
        ],
        0.06,
      ),
      holz(),
    );
    b.nimm(
      unruhe(
        dreh(
          [
            [0.07, 0],
            [0.55, 0],
            [0.55, 0.14],
            [0.07, 0.14],
          ],
          50,
          { knick: 0.5 },
        ),
        0.007,
        6,
      ),
      stoff('stein', { farbe: '#8f8676', farbe2: '#6d6455' }),
      [0, 0.14, 0],
    );
    b.nimm(
      dreh(
        [
          [0.56, 0],
          [0.68, 0],
          [0.68, 0.1],
          [0.56, 0.1],
          [0.56, 0],
        ],
        50,
      ),
      lehm,
      [0, 0.13, 0],
    );
    g.add(b.fertig());
    const r = new Bau(),
      schilf = stoff('stroh', { farbe: '#cbb06d', farbe2: '#957b40', doppelseitig: true });
    r.nimm(
      rohr(
        [
          [0, 0.3, 0],
          [0, 3.08, 0],
        ],
        0.055,
      ),
      holz(),
    );
    r.nimm(
      unruhe(
        dreh(
          [
            [0.07, 0],
            [0.54, 0],
            [0.54, 0.16],
            [0.1, 0.2],
            [0.07, 0.2],
          ],
          50,
          { knick: 0.5 },
        ),
        0.007,
        6,
      ),
      stoff('stein', { farbe: '#a89f8f', farbe2: '#837a6a' }),
      [0, 0.3, 0],
    );
    for (let i = 0; i < 6; i++) {
      const f = new Bau();
      for (const y of [1.45, 2.1, 2.75])
        f.nimm(
          rohr(
            [
              [0, y, 0],
              [0.92, y, 0],
            ],
            0.024,
          ),
          holz(),
        );
      f.nimm(
        tuch(1.4, 0.6, (u, v) => [0.3 + v * 0.6, 1.38 + u * 1.45, 0.025 * Math.sin(v * 3.1)], 20, 8),
        schilf,
      );
      r.dazu(f.fertig(), [0, 0, 0], [0, i * 60, 0]);
    }
    const rad = r.fertig();
    g.add(rad);
    const mensch = new Bau();
    figur(mensch, [0.98, 0.12, 0.62], -120, {
      groesse: 0.9,
      gewand: 'lang',
      gewandfarbe: '#6a7d80',
      hut: 'tuch',
      hutfarbe: '#e5dcc6',
      haltung: 'tragen',
    });
    g.add(mensch.fertig());
    return {
      gruppe: g,
      blick: [0.5, 0.42, 1],
      laeuft: true,
      takt: (dt) => ((rad.rotation.y += dt * 0.9), true),
    };
  },

  universitaet: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#7a5638', '#4a3220');
    b.nimm(quader(4.4, 0.1, 3.0), stoff('raster', { farbe: '#b9a98d', farbe2: '#8f7f66' }), [0, -0.05, 0]);
    // Katheder mit Baldachin
    b.nimm(kasten(0.9, 0.36, 0.95, 0.02), h, [-1.7, 0.18, 0]);
    b.nimm(kasten(0.1, 1.95, 0.95, 0.02), h, [-2.1, 1.3, 0]);
    b.nimm(
      extr(
        [
          [-0.5, 0],
          [0.5, 0],
          [0.42, 0.12],
          [0, 0.42],
          [-0.42, 0.12],
        ],
        1.0,
        { fase: 0.02 },
      ),
      h,
      [-1.75, 2.3, 0],
      [0, 90, 0],
    );
    b.nimm(kasten(0.14, 0.62, 0.95, 0.02), h, [-1.28, 0.66, 0]);
    b.nimm(kasten(0.34, 0.04, 0.72, 0.01), h, [-1.28, 1.02, 0], [0, 0, 18]);
    b.nimm(kasten(0.4, 0.4, 0.6, 0.02), h, [-1.85, 0.55, 0]);
    const kb = buch(
      (c, B, H) => zeilen(c, B * 0.15, H * 0.1, B * 0.7, 18, H * 0.044, '#2a1d12', 3, 0.4),
      (c, B, H) => zeilen(c, B * 0.15, H * 0.1, B * 0.7, 18, H * 0.044, '#2a1d12', 9, 0.4),
      { einband: '#6b2f22', mass: 0.2, dick: 0.2, px: 300 },
    );
    kb.position.set(-1.27, 1.06, 0);
    kb.rotation.set(0, Math.PI / 2, 0);
    figur(b, [-1.78, 0.36, 0], 90, {
      gewand: 'lang',
      gewandfarbe: '#7c2f2a',
      hut: 'krempe',
      hutfarbe: '#5a221f',
      haltung: 'hochsitz',
      groesse: 1.3,
    });
    // Bänke: Man hört zu, schreibt mit, schwatzt und schläft
    const farben = ['#3f5f66', '#8a5a3a', '#59704a', '#6b4a6a', '#a07a3a', '#4a5a7a'],
      z = zufall(12);
    for (let r = 0; r < 3; r++) {
      const x = -0.35 + r * 0.92;
      b.nimm(kasten(0.3, 0.05, 2.5, 0.01), h, [x + 0.3, 0.4, 0]);
      b.nimm(kasten(0.05, 0.62, 2.5, 0.01), h, [x - 0.1, 0.31, 0]);
      b.nimm(kasten(0.34, 0.035, 2.5, 0.01), h, [x - 0.03, 0.66, 0], [0, 0, -14]);
      for (let i = 0; i < 4; i++) {
        const zz = -0.92 + i * 0.61,
          schlaeft = r === 2 && i === 1,
          schwatzt = r === 2 && i >= 2;
        figur(b, [x + 0.32, 0, zz], schwatzt ? (i === 2 ? 0 : 180) : -90, {
          groesse: 1.24,
          gewand: 'lang',
          gewandfarbe: farben[Math.floor(z() * 6)]!,
          haltung: 'hochsitz',
          ...((i + r) % 3 ? { hut: 'tuch' as const } : {}),
          hutfarbe: farben[Math.floor(z() * 6)]!,
          haar: 'kurz',
        });
        if (!schlaeft && !schwatzt)
          b.nimm(quader(0.24, 0.012, 0.3), 'papier', [x - 0.02, 0.685, zz], [0, 0, -14]);
      }
    }
    g.add(b.fertig(), kb);
    return { gruppe: g, blick: [0.35, 0.5, 1] };
  },

  quipu: () => {
    const b = new Bau(),
      farben = ['#c9a26a', '#8a5a34', '#e3d5b4', '#a8643c', '#5f4a38'].map((f) =>
        stoff('seil', { farbe: f, farbe2: f }),
      ),
      z = zufall(7);
    // Oben die Summe 456, darunter 132, 48, 205 und 71
    const knoten = (
      x: number,
      y: number,
      zz: number,
      n: number,
      einer: boolean,
      st: THREE.Material,
    ): void => {
      if (!n) return;
      if (einer && n === 1)
        b.nimm(
          rohr(
            [
              [x - 0.03, y + 0.03, zz],
              [x + 0.03, y, zz + 0.02],
              [x - 0.03, y - 0.03, zz],
              [x + 0.03, y - 0.05, zz + 0.02],
            ],
            0.02,
          ),
          st,
          [0, 0, 0],
        );
      else if (einer) b.nimm(wickel([x, y + n * 0.018, zz], [x, y - n * 0.018, zz], 0.034, n, 0.024), st);
      else for (let i = 0; i < n; i++) b.nimm(kugel(0.052, [1, 0.8, 1], 12), st, [x, y - i * 0.085, zz]);
    };
    b.nimm(
      strang(
        [
          [-1.7, 2.32, 0],
          [-0.8, 2.26, 0.02],
          [0, 2.24, 0],
          [0.8, 2.26, 0.02],
          [1.7, 2.32, 0],
        ],
        0.05,
        { litzen: 3, gang: 0.2 },
      ),
      farben[1]!,
    );
    const schnur = (
      x: number,
      y0: number,
      l: number,
      werte: [number, number, number],
      i: number,
      r = 0.019,
    ): void => {
      const st = farben[i % farben.length]!,
        zz = 0.04 * Math.sin(i * 2.1),
        s = l > 0 ? 1 : -1;
      b.nimm(
        strang(
          [
            [x, y0, 0.03],
            [x + 0.01, y0 - 0.3 * s, zz],
            [x - 0.015, y0 - l * 0.6, zz],
            [x + zwischen(z, -0.03, 0.03), y0 - l, zz],
          ],
          r,
          { litzen: 2, gang: 0.08 },
        ),
        st,
      );
      b.nimm(ring(0.062, 0.02, 22, 8), st, [x, 2.26, 0], [0, 90, 0]);
      werte.forEach((n, k) =>
        knoten(x, y0 - s * (0.5 + (s < 0 ? 2 - k : k) * 0.48) + (s < 0 ? 0.32 : 0), zz, n, k === 2, st),
      );
    };
    const reihe: [number, number, number][] = [
      [1, 3, 2],
      [0, 4, 8],
      [2, 0, 5],
      [0, 7, 1],
    ];
    schnur(-1.25, 2.26, -1.35, [4, 5, 6], 2, 0.022);
    reihe.forEach((w, i) => schnur(-0.95 + i * 0.3, 2.24, 1.85 - (i % 2) * 0.1, w, i));
    (
      [
        [3, 1, 0],
        [1, 2, 4],
        [0, 6, 3],
        [2, 2, 2],
        [0, 0, 7],
        [1, 5, 0],
      ] as [number, number, number][]
    ).forEach((w, i) => schnur(0.42 + i * 0.2, 2.25, 1.75 - (i % 3) * 0.12, w, i + 1));
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [s * 1.72, 0, 0],
            [s * 1.72, 2.5, 0],
          ],
          0.035,
        ),
        holz(),
      );
      b.nimm(kasten(0.3, 0.06, 0.7, 0.02), holz(), [s * 1.72, 0.03, 0]);
    }
    return {
      gruppe: b.fertig(),
      blick: [0.12, 0.05, 1],
      naehe: 0.86,
      hinweis: 'Die vier Schnüre links ergeben zusammen 456, die Zahl auf der Schnur, die nach oben zeigt.',
    };
  },

  optik: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      putz = stoff('lehm', { farbe: '#8f877a', farbe2: '#6f685c', relief: 0.25 }),
      h = holz();
    // Drei Lampen, ein Loch, drei Lichtflecke
    b.nimm(quader(4.4, 0.08, 2.4), stoff('dielen', { farbe: '#7c6a54', farbe2: '#54463a' }), [0, -0.04, 0]);
    b.nimm(
      extr(rechteck(2.3, 1.7, 0, 0.85), 0.1, { loecher: [kreis(0.045, 20, 0, 0.86)] }),
      putz,
      [0, 0, 0],
      [0, 90, 0],
    );
    b.nimm(quader(0.08, 1.7, 2.3), stoff('glatt', { farbe: '#cfc7b6', rau: 0.95 }), [1.85, 0.85, 0]);
    b.nimm(quader(0.42, 0.05, 2.0), h, [-1.75, 0.55, 0]);
    for (const s of [-1, 1]) b.nimm(quader(0.34, 0.54, 0.06), h, [-1.75, 0.27, s * 0.85]);
    const L = [-0.62, 0, 0.62],
      flecke: THREE.Mesh[] = [],
      kegel: THREE.Mesh[] = [],
      lichter: THREE.Object3D[] = [];
    for (const zz of L) {
      b.nimm(
        dreh(
          [
            [0, 0],
            [0.1, 0],
            [0.13, 0.05],
            [0.06, 0.1],
            [0.03, 0.12],
            [0, 0.12],
          ],
          26,
        ),
        stoff('ton', { farbe: '#b0714a', farbe2: '#7c4b30' }),
        [-1.75, 0.58, zz],
      );
      const f = flamme(0.19, 0.04, 2, 3 + zz * 5);
      f.position.set(-1.75, 0.69, zz);
      g.add(f);
      lichter.push(f);
      // Strahlen durch das Loch, danach vertauscht
      const y0 = 0.76,
        zi = -(zz * 1.8) / 1.75,
        yi = 0.86 + ((0.86 - y0) * 1.8) / 1.75,
        st = new THREE.MeshBasicMaterial({
          color: '#ffcf8a',
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
      const k = new THREE.Mesh(
        tuch(
          1,
          1,
          (u, v) => {
            const a = v * 6.283,
              t = u,
              x = -1.75 + 3.55 * t,
              d = 1.75 / 3.55,
              r = t < d ? 0.03 : 0.035 + ((t - d) / (1 - d)) * 0.055;
            return [x, y0 + ((0.86 - y0) * t) / d + Math.sin(a) * r, zz * (1 - t / d) + Math.cos(a) * r];
          },
          12,
          18,
        ),
        st,
      );
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(0.11, 40),
        new THREE.MeshBasicMaterial({ color: '#ffe2ac' }),
      );
      m.position.set(1.808, yi, zi);
      m.rotation.y = -Math.PI / 2;
      flecke.push(m);
      kegel.push(k);
      g.add(k, m);
    }
    g.add(b.fertig());
    const sb = new Bau();
    sb.nimm(quader(0.025, 0.5, 0.34), stoff('gewebe', { farbe: '#3f4a52', farbe2: '#2b343a' }), [0, 0.86, 0]);
    sb.nimm(
      rohr(
        [
          [0, 0.04, 0],
          [0, 1.1, 0],
        ],
        0.02,
      ),
      h,
      [0, 0, 0.18],
    );
    sb.nimm(kasten(0.2, 0.05, 0.3, 0.01), h, [0, 0.025, 0.18]);
    const schild = sb.fertig();
    g.add(schild);
    const stelle = (s: number): void => {
      const zz = 1.12 - s * 2.1;
      schild.position.set(-1.28, 0, zz);
      L.forEach((q, i) => {
        const zu = Math.abs(q * 0.73 - zz) < 0.17;
        flecke[i]!.visible = !zu;
        (kegel[i]!.material as THREE.MeshBasicMaterial).opacity = zu ? 0.0 : 0.2;
      });
    };
    stelle(0.3);
    return {
      gruppe: g,
      blick: [-0.55, 0.62, 1],
      laeuft: true,
      takt: () => true,
      regler: { name: 'Lampe abschirmen', wert: 0.3, stelle },
    };
  },

  papiergeld: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(11);
    const schein: Maler = (c, B, H) => {
      altern(c, B, H, 5, 1.6);
      const t = 'rgba(28,26,30,.86)';
      c.strokeStyle = c.fillStyle = t;
      c.lineWidth = B * 0.012;
      for (const m of [0.05, 0.17])
        c.strokeRect(
          B * m,
          B * m + (m > 0.1 ? H * 0.08 : 0),
          B * (1 - 2 * m),
          H - 2 * B * m - (m > 0.1 ? H * 0.08 : 0),
        );
      // Randornament
      c.lineWidth = B * 0.006;
      for (let i = 0; i < 46; i++) {
        const q = i / 46;
        for (const x of [0.11, 0.89]) {
          c.beginPath();
          c.arc(B * x, H * (0.15 + q * 0.8), B * 0.028, q * 40, q * 40 + 4.2);
          c.stroke();
        }
      }
      for (let i = 0; i < 6; i++)
        han(c, HAN[(i * 5) % HAN.length]!, B * (0.17 + i * 0.115), H * 0.055, B * 0.09, false, 0.13);
      for (let i = 0; i < 2; i++)
        han(c, HAN[(i * 7 + 2) % HAN.length]!, B * (0.35 + i * 0.17), H * 0.18, B * 0.12, false, 0.14);
      // Zehn Schnüre Münzen als Wertangabe
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 5; i++)
          for (let k = 0; k < 9; k++) {
            c.lineWidth = B * 0.005;
            c.beginPath();
            c.ellipse(
              B * (0.26 + i * 0.12),
              H * (0.3 + r * 0.115 + k * 0.0105),
              B * 0.036,
              B * 0.012,
              0,
              0,
              7,
            );
            c.stroke();
          }
      c.strokeRect(B * 0.2, H * 0.55, B * 0.6, H * 0.37);
      c.strokeStyle = t;
      for (let s = 0; s < 7; s++)
        for (let i = 0; i < 9 - (s % 3); i++)
          han(
            c,
            HAN[Math.floor(z() * HAN.length)]!,
            B * (0.72 - s * 0.082),
            H * (0.565 + i * 0.038),
            B * 0.055,
            false,
            0.13,
          );
      // Rote Siegel
      for (const [x, y] of [
        [0.36, 0.33],
        [0.4, 0.66],
      ] as const) {
        c.strokeStyle = c.fillStyle = 'rgba(176,42,26,.72)';
        c.lineWidth = B * 0.02;
        c.strokeRect(B * x, H * y, B * 0.3, B * 0.3);
        for (let i = 0; i < 4; i++)
          for (let k = 0; k < 3; k++) {
            c.lineWidth = B * 0.011;
            c.strokeRect(B * (x + 0.035 + k * 0.085), H * y + B * (0.03 + i * 0.064), B * 0.05, B * 0.036);
          }
      }
    };
    const s = bogen(1.35, 2.1, 1000, schein, { grund: '#8f8a7c', welle: 0.05, seed: 6 });
    s.position.set(-0.55, 0.01, 0);
    s.rotation.y = 0.1;
    g.add(s);
    // Eine Schnur Käsch-Münzen: schwer im Vergleich zum Blatt
    const loch = rechteck(0.05, 0.05),
      geo = extr(kreis(0.12, 36), 0.02, { loecher: [loch], fase: 0.004 }),
      geld = stoff('metall', {
        farbe: '#a57f45',
        farbe2: '#4d6b57',
        p: [0.35, 0, 0, 0],
        rau: 0.45,
        metall: 0.7,
      }),
      w = linie(
        [
          [0.55, 0.1, 0.95],
          [0.95, 0.1, 0.55],
          [0.95, 0.1, -0.05],
          [1.3, 0.1, -0.5],
          [1.75, 0.1, -0.45],
          [1.8, 0.1, 0.1],
          [1.5, 0.1, 0.65],
        ],
        96,
      ),
      m = new THREE.InstancedMesh(geo, geld, 92),
      o = new THREE.Object3D();
    m.castShadow = true;
    for (let i = 0; i < 92; i++) {
      const p = w[i + 2]!,
        q = w[Math.min(95, i + 3)]!;
      o.position.set(p[0], 0.125, p[2]);
      o.lookAt(q[0], 0.125 + zwischen(z, -0.012, 0.012), q[2]);
      o.rotateZ(z() * 6);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    g.add(m);
    b.nimm(rohr([...w.slice(0, 96)], 0.014, { stuecke: 90 }), 'seil');
    b.nimm(rohr([w[95]!, [1.35, 0.04, 0.85], [1.15, 0.015, 1.1]], 0.014), 'seil');
    for (let i = 0; i < 4; i++)
      b.nimm(
        geo.clone(),
        geld,
        [0.25 + i * 0.17, 0.02 + (i % 2) * 0.01, 1.2 - i * 0.05],
        [-90 + i * 3, 0, i * 40],
      );
    // Siegelstock
    b.nimm(kasten(0.34, 0.16, 0.34, 0.02), geld, [1.35, 0.08, 1.25], [0, 24, 0]);
    b.nimm(kasten(0.12, 0.34, 0.2, 0.03), geld, [1.35, 0.32, 1.25], [0, 24, 0]);
    g.add(b.fertig());
    return { gruppe: g, blick: [0.05, 1, 0.7] };
  },

  'bewegliche-lettern': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(8),
      text = Array.from({ length: 40 }, () => HAN[Math.floor(z() * HAN.length)]!),
      ton = stoff('ton', { farbe: '#a88467', farbe2: '#7d5e47', relief: 0.3, p: [0, 0, 0, 0] });
    b.nimm(kasten(2.3, 0.07, 1.6, 0.02), eisen(), [0, 0.035, 0]);
    for (const s of [-1, 1]) {
      b.nimm(kasten(2.3, 0.16, 0.08, 0.015), eisen(), [0, 0.14, s * 0.76]);
      b.nimm(kasten(0.08, 0.16, 1.5, 0.015), eisen(), [s * 1.11, 0.14, 0]);
    }
    b.nimm(quader(2.1, 0.03, 1.44), stoff('glatt', { farbe: '#3d2c20', rau: 0.3 }), [0, 0.12, 0]);
    // Gesetzte Typen, erhaben und seitenverkehrt; einige Plätze sind noch frei
    const type = (t: string, i: number): THREE.BufferGeometry =>
      relief(
        0.24,
        0.24,
        72,
        0.028,
        (c, B) => {
          c.fillStyle = '#000';
          c.fillRect(0, 0, B, B);
          c.strokeStyle = '#fff';
          han(c, t, B * 0.12, B * 0.12, B * 0.76, true, 0.13);
        },
        (u, v, d) => {
          const r = u < 0.03 || u > 0.97 || v < 0.03 || v > 0.97;
          return [(u - 0.5) * 0.225, r ? -0.22 : 0.0 + d + 0.004 * Math.sin(i), (0.5 - v) * 0.225];
        },
        { nu: 34, weich: 1, dunkel: 0 },
      );
    text.forEach((t, i) => {
      const sp = Math.floor(i / 5),
        zl = i % 5;
      if (sp > 6 && zl > 1) return;
      b.nimm(type(t, i), ton, [-0.88 + sp * 0.25, 0.335 + zwischen(z, -0.006, 0.006), -0.52 + zl * 0.262]);
    });
    const schwarz = schirm(2.1, 1.44, 1100, { durchsichtig: true, rau: 0.3 });
    schwarz.male((c, B) => {
      const k = B / 2.1;
      c.strokeStyle = '#120f0d';
      text.forEach((t, i) => {
        const sp = Math.floor(i / 5),
          zl = i % 5;
        if (sp > 6 && zl > 1) return;
        han(
          c,
          t,
          (1.05 - 0.88 + sp * 0.25 - 0.0855) * k,
          (0.72 - 0.52 + zl * 0.262 - 0.0855) * k,
          0.171 * k,
          true,
          0.13,
        );
      });
    });
    schwarz.mesh.rotation.x = -Math.PI / 2;
    schwarz.mesh.position.y = 0.372;
    g.add(schwarz.mesh);
    for (let i = 0; i < 9; i++)
      b.nimm(
        type(HAN[(i * 3) % HAN.length]!, i),
        ton,
        [1.45 + (i % 3) * 0.32, 0.235, -0.35 + Math.floor(i / 3) * 0.36],
        [0, zwischen(z, -25, 25), 0],
      );
    g.add(b.fertig());
    const d = bogen(
      1.9,
      1.35,
      900,
      (c, B, H) => {
        altern(c, B, H, 4, 0.8);
        c.strokeStyle = 'rgba(24,20,17,.9)';
        c.lineWidth = 3;
        c.strokeRect(B * 0.05, H * 0.06, B * 0.9, H * 0.88);
        text.slice(0, 40).forEach((t, i) => {
          const sp = Math.floor(i / 5),
            zl = i % 5;
          if (sp > 6 && zl > 1) return;
          han(c, t, B * (0.83 - sp * 0.108), H * (0.1 + zl * 0.165), B * 0.085, false, 0.12);
        });
      },
      { grund: '#ece3ca', welle: 0.05, seed: 2 },
    );
    d.position.set(0.15, 0.01, 1.65);
    d.rotation.y = 0.06;
    g.add(d);
    return { gruppe: g, blick: [0.12, 1, 0.85] };
  },

  kompass: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      schale = new THREE.Group(),
      s = new Bau();
    s.nimm(
      gefaess(
        kurve(
          [
            [0.4, 0],
            [0.45, 0.06],
            [0.95, 0.3],
            [1.1, 0.62],
            [1.14, 0.64],
          ],
          40,
        ),
        0.05,
        80,
      ),
      stoff('glatt', { farbe: '#a9c0ae', rau: 0.14 }),
    );
    s.nimm(
      zyl(1.0, 1.0, 0.012, 80),
      stoff('wasser', { farbe: '#5f959b', farbe2: '#3a6a72', relief: 0.3 }),
      [0, 0.46, 0],
    );
    schale.add(s.fertig());
    // 24 Richtungen auf dem Rand
    const rand = schirm(3.0, 3.0, 1200, { durchsichtig: true });
    rand.male((c, B) => {
      c.translate(B / 2, B / 2);
      c.strokeStyle = '#2f2418';
      for (let i = 0; i < 24; i++) {
        c.save();
        c.rotate((i * Math.PI) / 12);
        han(c, HAN[i % HAN.length]!, -B * 0.026, -B * 0.475, B * 0.052, false, 0.13);
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, -B * 0.41);
        c.lineTo(0, -B * 0.395);
        c.stroke();
        c.restore();
      }
      c.lineWidth = 4;
      for (const r of [0.395, 0.485]) {
        c.beginPath();
        c.arc(0, 0, B * r, 0, 7);
        c.stroke();
      }
    });
    rand.mesh.rotation.x = -Math.PI / 2;
    rand.mesh.position.y = 0.105;
    const br = new Bau();
    br.nimm(
      dreh(
        [
          [0.9, 0],
          [1.5, 0],
          [1.5, 0.1],
          [0.9, 0.1],
          [0.9, 0],
        ],
        90,
        { knick: 0.4 },
      ),
      stoff('holz', { farbe: '#c79d62', farbe2: '#93693a' }),
    );
    schale.add(br.fertig(), rand.mesh);
    g.add(schale);
    const n = new Bau();
    n.nimm(
      rohr(
        [
          [0, 0, -0.62],
          [0, 0, 0.62],
        ],
        (t) => 0.02 * Math.sin(Math.PI * Math.min(0.96, t + 0.04)) + 0.003,
      ),
      stoff('metall', { farbe: '#aeb3b5', rau: 0.3, metall: 0.7 }),
    );
    n.nimm(
      rohr(
        [
          [0, 0, 0.3],
          [0, 0, 0.62],
        ],
        (t) => 0.021 * (1 - t) + 0.006,
      ),
      stoff('glatt', { farbe: '#b5402c', rau: 0.5 }),
    );
    for (const zz of [-0.24, 0.24])
      n.nimm(
        rohr(
          [
            [-0.12, -0.005, zz],
            [0.12, -0.005, zz],
          ],
          0.035,
        ),
        stoff('stroh', { farbe: '#c9b36f', farbe2: '#93803f' }),
      );
    const nadel = n.fertig();
    nadel.position.y = 0.485;
    g.add(nadel);
    // Magnetstein mit Eisenspänen
    b.nimm(
      unruhe(kugel(0.3, [1.2, 0.85, 1], 16), 0.07, 5),
      stoff('stein', { farbe: '#4a4644', farbe2: '#2d2a29', farbe3: '#6b5148', relief: 0.8 }),
      [1.95, 0.2, 0.75],
    );
    const z = zufall(4),
      st = stoff('metall', { farbe: '#8d9294', rau: 0.4, metall: 0.7 });
    for (let i = 0; i < 90; i++) {
      const pol = i % 2 ? 1 : -1,
        a = z() * 6.283,
        w = z() * 0.75,
        d: V3 = [pol * Math.cos(w), Math.sin(w) * Math.cos(a) * 0.8, Math.sin(w) * Math.sin(a)],
        q: V3 = [1.95 + d[0] * 0.33, 0.2 + d[1] * 0.26, 0.75 + d[2] * 0.3];
      b.nimm(
        rohr([q, [q[0] + d[0] * 0.1, q[1] + d[1] * 0.1, q[2] + d[2] * 0.1]], 0.006, { seg: 4, stuecke: 1 }),
        st,
      );
    }
    g.add(b.fertig());
    let soll = 0.12;
    const stelle = (r: number): void => {
      schale.rotation.y = r * 6.2832;
      soll = 0.12;
      nadel.rotation.y = soll + 0.35 * Math.sin(r * 14);
    };
    stelle(0.1);
    let w = 0.4,
      v = 0;
    return {
      gruppe: g,
      blick: [0.12, 0.9, 1],
      laeuft: true,
      takt: (dt, t) => {
        const h = Math.min(dt, 0.05);
        v += (-(w - 0.02 * Math.sin(t * 0.7)) * 5 - v * 1.1) * h;
        w += v * h;
        nadel.rotation.y = soll + w;
        return true;
      },
      regler: {
        name: 'Schale drehen',
        wert: 0.1,
        stelle: (r) => {
          schale.rotation.y = r * 6.2832;
          v += 0.25;
        },
      },
    };
  },

  raederuhr: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      e = stoff('metall', { farbe: '#7d7f80', farbe2: '#5b4436', p: [0.25, 0, 0, 0], rau: 0.5, metall: 0.7 }),
      Y1 = 0.85,
      Y2 = 1.62;
    for (const x of [-0.75, 0.75])
      for (const zz of [-0.42, 0.42]) {
        b.nimm(
          rohr(
            [
              [x, 0, zz],
              [x, 2.35, zz],
            ],
            0.04,
            { seg: 4 },
          ),
          e,
        );
        b.nimm(kugel(0.06), e, [x, 2.38, zz]);
      }
    for (const y of [0.12, 2.25]) {
      for (const zz of [-0.42, 0.42]) b.nimm(quader(1.5, 0.07, 0.05), e, [0, y, zz]);
      for (const x of [-0.75, 0.75]) b.nimm(quader(0.05, 0.07, 0.84), e, [x, y, 0]);
    }
    for (const zz of [-0.42, 0.42]) b.nimm(quader(0.07, 2.13, 0.04), e, [0, 1.18, zz]);
    b.nimm(
      rohr(
        [
          [-0.75, 2.25, 0.0],
          [0, 2.25, 0],
          [0.75, 2.25, 0],
        ],
        0.03,
      ),
      e,
    );
    g.add(b.fertig());
    const rad = (f: (q: Bau) => void, y: number, zz: number): THREE.Group => {
      const q = new Bau();
      f(q);
      const o = q.fertig();
      o.position.set(0, y, zz);
      g.add(o);
      return o;
    };
    const fenster: P2[][] = [0, 1, 2, 3].map((i) => {
      const p: P2[] = [];
      for (let k = 0; k <= 8; k++) {
        const a = i * 1.571 + 0.14 + (k / 8) * 1.29;
        p.push([Math.cos(a) * 0.5, Math.sin(a) * 0.5]);
      }
      for (let k = 8; k >= 0; k--) {
        const a = i * 1.571 + 0.3 + (k / 8) * 0.97;
        p.push([Math.cos(a) * 0.17, Math.sin(a) * 0.17]);
      }
      return p;
    });
    const gross = rad(
      (q) => {
        q.nimm(extr(zahnrad(72, 0.64, 0.045, 0.6), 0.05, { loecher: fenster }), e, [0, 0, -0.05]);
        q.nimm(zyl(0.17, 0.17, 0.26, 40), holz(), [0, 0, 0.13], [90, 0, 0]);
        q.nimm(wickel([0, 0, 0.02], [0, 0, 0.24], 0.19, 7, 0.018), 'seil');
        q.nimm(
          rohr(
            [
              [0, 0, -0.5],
              [0, 0, 0.5],
            ],
            0.03,
          ),
          e,
        );
      },
      Y1,
      0,
    );
    // Steigrad mit Zähnen parallel zur Achse
    const steig = rad(
      (q) => {
        q.nimm(
          dreh(
            [
              [0.33, 0],
              [0.37, 0],
              [0.37, 0.07],
              [0.33, 0.07],
              [0.33, 0],
            ],
            60,
            { knick: 0.4 },
          ),
          e,
          [0, 0, 0.02],
          [90, 0, 0],
        );
        for (let i = 0; i < 4; i++) q.nimm(quader(0.68, 0.04, 0.03), e, [0, 0, 0.05], [0, 0, i * 45]);
        for (let i = 0; i < 15; i++) {
          const a = (i / 15) * 6.283;
          q.nimm(
            extr(
              [
                [-0.05, 0],
                [0.05, 0],
                [0.045, 0.11],
              ],
              0.035,
            ),
            e,
            [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.09],
            [90, 0, (a * 180) / Math.PI + 90],
          );
        }
        for (const zz of [-0.12, 0.0]) q.nimm(zyl(0.13, 0.13, 0.02, 26), e, [0, 0, zz], [90, 0, 0]);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 6.283;
          q.nimm(
            rohr(
              [
                [Math.cos(a) * 0.105, Math.sin(a) * 0.105, -0.12],
                [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0],
              ],
              0.016,
            ),
            e,
          );
        }
        q.nimm(
          rohr(
            [
              [0, 0, -0.45],
              [0, 0, 0.2],
            ],
            0.022,
          ),
          e,
        );
      },
      Y2,
      0.01,
    );
    // Spindel mit zwei Lappen, oben der schwingende Balken
    const w = new Bau();
    w.nimm(
      rohr(
        [
          [0, -0.6, 0],
          [0, 0.95, 0],
        ],
        0.022,
      ),
      e,
    );
    for (const [y, a] of [
      [0.35, 45],
      [-0.35, -45],
    ] as const)
      w.nimm(
        kasten(0.13, 0.09, 0.02, 0.005),
        e,
        [Math.sin(a * G) * 0.055, y, -Math.cos(a * G) * 0.055 + 0.02],
        [0, -a + 90, 0],
      );
    w.nimm(quader(1.7, 0.045, 0.035), e, [0, 0.92, 0]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) w.nimm(quader(0.018, 0.05, 0.05), e, [s * (0.55 + i * 0.055), 0.95, 0]);
      w.nimm(zyl(0.065, 0.075, 0.16, 20), stoff('metall', { farbe: '#8f8b85', rau: 0.6, metall: 0.5 }), [
        s * 0.72,
        0.8,
        0,
      ]);
    }
    const waag = w.fertig();
    waag.position.set(0, Y2, 0.26);
    g.add(waag);
    const gb = new Bau();
    gb.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.16, 0.02],
            [0.19, 0.2],
            [0.13, 0.36],
            [0, 0.38],
          ],
          30,
        ),
        0.02,
        5,
      ),
      stoff('stein', { farbe: '#a89f8f', farbe2: '#7f7665' }),
    );
    gb.nimm(ring(0.05, 0.014, 20, 8), e, [0, 0.41, 0]);
    const last = gb.fertig(),
      seil = new Faeden(1, 0.016, stoff('seil'));
    g.add(last, seil.netz);
    const setze = (t: number): void => {
      const T = 1.5,
        q = (t / T) % 1,
        halb = Math.floor(t / T) + (q < 0.12 ? q / 0.12 : 1);
      waag.rotation.y = 0.72 * Math.sin((t / T) * Math.PI + 0.4);
      steig.rotation.z = (halb * Math.PI) / 15;
      gross.rotation.z = -(steig.rotation.z * 8) / 72;
      const y = 0.52 - ((halb * 0.0044) % 0.42);
      last.position.set(-0.19, y - 0.42, 0.17);
      seil.setze(0, [-0.19, y, 0.17], [-0.19, Y1, 0.17]);
    };
    setze(0.6);
    return { gruppe: g, blick: [0.55, 0.22, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.6), true) };
  },

  dschunke: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = { lang: 4.2, breit: 1.35, hoch: 0.72, bug: 0.42, heck: 0.62, spiegel: 0.62, flach: 0.12 },
      r = rumpf(m),
      planken = stoff('holz', { farbe: '#8a5f3a', farbe2: '#4f351f', doppelseitig: true }),
      innen = stoff('holz', { farbe: '#b98d58', farbe2: '#7f5a33' });
    // Vordere Bordwand geöffnet: man sieht die Schotten
    b.nimm(r.stueck(0, 1, 0, 0.6), planken);
    b.nimm(r.stueck(0, 0.16, 0.6, 1), planken);
    b.nimm(r.stueck(0.8, 1, 0.6, 1), planken);
    for (let i = 0; i < 12; i++) b.nimm(r.schott(0.06 + i * 0.075, 0.97, 0.035), innen);
    // Eine geflutete Kammer, die Nachbarn bleiben trocken
    b.nimm(r.schott(0.4725, 0.8, 0.265), stoff('glatt', { farbe: '#3f8794', rau: 0.08 }));
    const z = zufall(5);
    for (let i = 0; i < 12; i++) {
      const k = [0.25, 0.32, 0.4, 0.55, 0.62, 0.7][i % 6]!;
      b.nimm(
        unruhe(kasten(0.16, 0.14, 0.26, 0.02), 0.01, 7, i),
        i % 3 ? stoff('gewebe', { farbe: '#b8a07a', farbe2: '#8f7853' }) : holz('#a57a48', '#6f4d2a'),
        [(k - 0.5) * 4.2 - 0.0, 0.2 + (i % 2) * 0.15, zwischen(z, -0.05, 0.22)],
      );
    }
    b.nimm(deck(m, 0.74, 0.04, 0.24), innen);
    b.nimm(deck(m, 0.74, 0.78, 0.93), innen);
    b.nimm(kasten(0.6, 0.34, 0.8, 0.02), holz('#a5744a', '#6b4526'), [-1.72, 1.02, 0]);
    b.nimm(
      tuch(
        0.75,
        1.0,
        (u, v) => [-2.1 + u * 0.76, 1.2 + 0.09 * Math.cos((v - 0.5) * 3), (v - 0.5) * 0.96],
        4,
        12,
      ),
      stoff('schindel', { farbe: '#5f6a63', farbe2: '#3f4843', doppelseitig: true }),
    );
    // Mattensegel mit Bambuslatten
    const matte = stoff('stroh', { farbe: '#c79a5c', farbe2: '#94693a', doppelseitig: true });
    for (const [x, h, br, y0] of [
      [1.25, 2.2, 0.95, 1.05],
      [0.05, 2.9, 1.35, 1.0],
      [-1.25, 1.75, 0.85, 1.4],
    ] as const) {
      b.nimm(
        rohr(
          [
            [x, 0.15, 0],
            [x - 0.05, y0 + h + 0.2, 0],
          ],
          (t) => 0.05 - 0.02 * t,
        ),
        holz(),
      );
      const e: [V3, V3, V3, V3] = [
        [x - br * 0.3, y0, 0.07],
        [x + br * 0.7, y0 + 0.05, -0.32],
        [x + br * 0.52, y0 + h * 0.86, -0.28],
        [x - br * 0.34, y0 + h, 0.05],
      ];
      b.nimm(segel(e, [0, 0, 0.12], 16, 20), matte);
      for (let i = 0; i <= 7; i++) {
        const v = i / 7,
          p = (u: number): V3 =>
            [0, 1, 2].map(
              (k) =>
                (e[0][k]! * (1 - u) + e[1][k]! * u) * (1 - v) +
                (e[3][k]! * (1 - u) + e[2][k]! * u) * v +
                (k === 2
                  ? 0.12 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.06)) + 0.012
                  : 0),
            ) as V3;
        b.nimm(rohr([p(0), p(0.33), p(0.66), p(1)], 0.017), 'bambus');
      }
    }
    b.nimm(
      extr(
        [
          [-0.08, 0.72],
          [0.1, 0.72],
          [0.06, -0.2],
          [-0.42, -0.2],
          [-0.4, 0.2],
          [-0.1, 0.34],
        ],
        0.05,
        { fase: 0.01 },
      ),
      holz('#6d4a2e', '#432c1a'),
      [-2.12, 0.12, 0],
    );
    for (const [u, s] of [
      [0.86, 1],
      [0.86, -1],
    ] as const) {
      b.nimm(kugel(0.065, [1, 1, 0.3]), 'weiss', [(u - 0.5) * 4.2, r.bord(u) - 0.16, s * r.breite(u) * 0.97]);
      b.nimm(kugel(0.032, [1, 1, 0.5]), 'schwarz', [
        (u - 0.5) * 4.2,
        r.bord(u) - 0.16,
        s * (r.breite(u) * 0.97 + 0.02),
      ]);
    }
    for (const x of [-1.2, 0.9])
      b.nimm(
        extr(
          [
            [-0.45, 0],
            [0.45, 0],
            [0.1, 0.3],
            [-0.1, 0.3],
          ],
          0.08,
          { fase: 0.01, achse: 'x' },
        ),
        holz('#4a3a2c', '#2d231a'),
        [x, -0.12, 0],
        [0, 90, 0],
      );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.25, 0.32, 1] };
  },

  trockenmauer: () => {
    const g = new THREE.Group(),
      z = zufall(13),
      geo = unruhe(kasten(1, 1, 1, 0.09), 0.025, 3),
      steine = [
        stoff('granit', { farbe: '#a59a86', farbe2: '#7f7565', relief: 0.5 }),
        stoff('granit', { farbe: '#8f8878', farbe2: '#6b6456', relief: 0.5 }),
        stoff('granit', { farbe: '#b8a98c', farbe2: '#8d7f65', relief: 0.5 }),
      ],
      lagen: THREE.Matrix4[][] = [[], [], []],
      o = new THREE.Object3D();
    const setz = (x: number, y: number, zz: number, w: number, m: V3, kipp = 0): void => {
      o.position.set(x, y, zz);
      o.rotation.set(0, w, kipp, 'YXZ');
      o.scale.set(...m);
      o.updateMatrix();
      lagen[Math.floor(z() * 3)]!.push(o.matrix.clone());
    };
    const H = 0.105;
    // Geschwungene Mauer: jede Lage springt ein wenig zurück
    for (let k = 0; k < 19; k++)
      for (const seite of [1, -1]) {
        const R = 4.1 + seite * (0.42 - k * 0.0105),
          n = Math.round((R * 0.86) / 0.21);
        for (let i = 0; i < n; i++) {
          const a = -0.43 + ((i + (k % 2) * 0.5) / n) * 0.86,
            w = zwischen(z, 0.19, 0.205);
          if (k === 16 || k === 17) continue;
          setz(Math.sin(a) * R - 0.55, H * (k + 0.5), Math.cos(a) * R - 4.1, a, [
            w,
            H * zwischen(z, 0.9, 0.97),
            0.2,
          ]);
        }
        // Zickzackband
        if (k === 16)
          for (let i = 0; i < 38; i++) {
            const a = -0.42 + (i / 37) * 0.84;
            setz(
              Math.sin(a) * R - 0.55,
              H * 17,
              Math.cos(a) * R - 4.1,
              a,
              [0.075, 0.2, 0.17],
              i % 2 ? 0.7 : -0.7,
            );
          }
      }
    // Kegelturm
    for (let k = 0; k < 24; k++) {
      const R = 0.72 - k * 0.0125,
        n = Math.round((R * 6.283) / 0.2);
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) * 0.5) / n) * 6.283;
        setz(1.15 + Math.sin(a) * R, H * (k + 0.5), -1.35 + Math.cos(a) * R, a, [
          zwischen(z, 0.18, 0.195),
          H * zwischen(z, 0.9, 0.97),
          0.2,
        ]);
      }
    }
    lagen.forEach((l, i) => {
      const m = new THREE.InstancedMesh(geo, steine[i]!, l.length);
      l.forEach((q, k) => m.setMatrixAt(k, q));
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    });
    const b = new Bau(),
      kern = stoff('stein', { farbe: '#6d6455', farbe2: '#4b4438', relief: 1.2 });
    // Kern aus losem Bruch
    b.nimm(
      verforme(quader(3.55, H * 18.6, 0.5), (v) => {
        const a = v.x / 4.1,
          R = 4.1 + v.z * (1 - (v.y / (H * 18.6) + 0.5) * 0.3);
        v.set(Math.sin(a) * R - 0.55, v.y, Math.cos(a) * R - 4.1);
      }),
      kern,
      [0, H * 9.3, 0],
    );
    b.nimm(
      dreh(
        [
          [0.66, 0],
          [0.36, H * 23.6],
          [0, H * 23.8],
        ],
        40,
      ),
      kern,
      [1.15, 0, -1.35],
    );
    b.nimm(
      unruhe(zyl(2.55, 2.6, 0.08, 60), 0.02, 3),
      stoff('erde', { farbe: '#a07a50', farbe2: '#7a5a38' }),
      [0.1, -0.04, -0.6],
    );
    figur(b, [0.45, 0, 0.75], 200, {
      farbe: '#4a3022',
      gewand: 'lang',
      gewandfarbe: '#d9c9a5',
      groesse: 0.62,
    });
    g.add(b.fertig());
    const gr: V3[] = Array.from({ length: 160 }, () => {
      const a = z() * 6.283,
        r = Math.sqrt(z()) * 2.4;
      return [0.1 + Math.cos(a) * r, 0, -0.6 + Math.sin(a) * r] as V3;
    }).filter(([x, , zz]) => Math.hypot(x - 1.15, zz + 1.35) > 0.85 && (zz > 0.7 || zz < -0.9));
    g.add(gras(gr, 0.2, '#8f8142', '#c9b768', { halme: 6, breite: 0.012 }));
    return { gruppe: g, blick: [0.35, 0.3, 1] };
  },

  chinampa: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(6);
    b.nimm(quader(4.2, 0.18, 3.0), stoff('erde', { farbe: '#4a4236', farbe2: '#332d25' }), [0, 0.09, 0]);
    b.nimm(quader(4.2, 0.32, 3.0), stoff('glas', { farbe: '#4f8a86', deckkraft: 0.55 }), [0, 0.34, 0]);
    // Beete aus Schlammschichten und Flechtwerk
    const beete = [-1.35, 0, 1.35];
    for (const x of beete) {
      const dreieck = [
        ['#3b3126', 0.18, 0.32],
        ['#5a4a33', 0.32, 0.46],
        ['#2f271e', 0.46, 0.6],
        ['#4d3b28', 0.6, 0.72],
      ] as const;
      for (const [f, u, o] of dreieck)
        b.nimm(
          unruhe(quader(0.86, o - u, 2.96), 0.012, 6, u * 9 + x),
          stoff('erde', { farbe: f, farbe2: '#241d16' }),
          [x, (u + o) / 2, 0],
        );
      for (const s of [-1, 1]) {
        for (let i = 0; i < 13; i++)
          b.nimm(
            rohr(
              [
                [x + s * 0.46, 0.12, -1.42 + i * 0.236],
                [x + s * 0.45, 0.8, -1.42 + i * 0.236],
              ],
              0.018,
            ),
            'holzDunkel',
          );
        for (let k = 0; k < 5; k++)
          b.nimm(
            rohr(
              linie(
                Array.from(
                  { length: 14 },
                  (_, i) =>
                    [
                      x + s * (0.46 + (i % 2 ? 0.02 : -0.02) * (k % 2 ? 1 : -1)),
                      0.26 + k * 0.1,
                      -1.45 + i * 0.224,
                    ] as V3,
                ),
                40,
              ),
              0.012,
            ),
            stoff('rinde', { farbe: '#8a6d48', farbe2: '#5a452c' }),
          );
      }
      // Weiden halten mit ihren Wurzeln das Ufer
      for (const zz of [-1.15, 0.15]) {
        const px = x + (zz < 0 ? 0.4 : -0.4),
          h = zwischen(z, 1.35, 1.6);
        b.nimm(
          rohr(
            [
              [px, 0.6, zz],
              [px + 0.02, 0.6 + h * 0.5, zz],
              [px, 0.6 + h, zz],
            ],
            (t) => 0.045 * (1 - 0.7 * t),
          ),
          stoff('rinde', { farbe: '#7d6f58', farbe2: '#4e4334' }),
        );
        for (let i = 0; i < 7; i++)
          b.nimm(
            unruhe(kugel(0.16, [0.85, 1.5, 0.85], 16), 0.05, 6, i + zz),
            stoff('laub', { farbe: '#6f8f45', farbe2: '#45602c', farbe3: '#a3b765' }),
            [px + zwischen(z, -0.05, 0.05), 0.95 + i * h * 0.115, zz + zwischen(z, -0.05, 0.05)],
            [0, i * 50, 0],
            1.05 - i * 0.07,
          );
      }
    }
    g.add(b.fertig());
    // Mais, Bohnen und Setzlinge
    const orte = (x: number, z0: number, z1: number, n: number, reihen: number): V3[] =>
      Array.from(
        { length: n },
        (_, i) =>
          [
            x - 0.3 + ((i % reihen) / (reihen - 1)) * 0.6 + zwischen(z, -0.03, 0.03),
            0.71,
            z0 + ((z1 - z0) * Math.floor(i / reihen)) / Math.max(1, n / reihen - 1),
          ] as V3,
      );
    g.add(
      gras(orte(-1.35, -1.3, 1.35, 60, 4), 0.62, '#5f8034', '#a9b95a', {
        halme: 5,
        breite: 0.05,
        seed: 3,
        neigung: 0.5,
      }),
      gras(orte(0, -1.3, 1.35, 90, 5), 0.24, '#4f7a3a', '#8fae58', {
        halme: 7,
        breite: 0.05,
        seed: 5,
        neigung: 0.8,
      }),
      gras(orte(1.35, -1.3, 0.3, 40, 4), 0.55, '#5f8034', '#a9b95a', {
        halme: 5,
        breite: 0.05,
        seed: 8,
        neigung: 0.5,
      }),
      gras(orte(1.35, 0.5, 1.35, 60, 6), 0.09, '#5f8a3a', '#a3c060', { halme: 4, breite: 0.03, seed: 9 }),
    );
    // Einbaum mit Stake
    const k = new Bau(),
      rm = rumpf({ lang: 1.25, breit: 0.3, hoch: 0.14, bug: 0.08, heck: 0.08, spiegel: 0.3, flach: 0.6 });
    k.nimm(rm.schale, stoff('holz', { farbe: '#7a5636', farbe2: '#4a321e', doppelseitig: true }));
    for (let i = 0; i < 9; i++)
      k.nimm(
        unruhe(kugel(0.045, [1, 1, 1], 10), 0.008, 9, i),
        stoff('glatt', { farbe: ['#c9542f', '#d9b13c', '#7a9a3f'][i % 3]!, rau: 0.5 }),
        [0.12 + (i % 5) * 0.075, 0.12 + Math.floor(i / 5) * 0.05, (i % 2) * 0.07 - 0.035],
      );
    figur(k, [-0.3, 0.05, 0], 90, {
      farbe: '#7a4a30',
      gewandfarbe: '#e3d8bf',
      gewand: 'schurz',
      groesse: 0.62,
      haltung: 'arbeiten',
    });
    k.nimm(
      rohr(
        [
          [-0.1, 0.4, 0.05],
          [-0.42, -0.2, 0.16],
        ],
        0.012,
      ),
      'bambus',
    );
    k.nimm(
      rohr(
        [
          [-0.1, 0.4, 0.05],
          [0.14, 0.86, -0.04],
        ],
        0.012,
      ),
      'bambus',
    );
    const kahn = k.fertig();
    kahn.position.set(0.68, 0.46, 0.62);
    kahn.rotation.y = Math.PI / 2;
    g.add(kahn);
    return { gruppe: g, blick: [0.4, 0.55, 1] };
  },

  spinnrad: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      R = 0.86,
      X = 0.75,
      Y = 1.35,
      SX = -1.15,
      SY = 0.98;
    b.nimm(kasten(2.7, 0.09, 0.26, 0.02), h, [-0.2, 0.55, 0], [0, 0, -3]);
    for (const [x, zz] of [
      [0.95, 0.3],
      [0.95, -0.3],
      [-1.35, 0.2],
      [-1.35, -0.2],
    ] as const)
      b.nimm(
        rohr(
          [
            [x * 0.92, 0.55, zz * 0.3],
            [x, 0, zz],
          ],
          0.035,
        ),
        h,
      );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [X, 0.55, s * 0.1],
            [X, Y + 0.08, s * 0.1],
          ],
          0.04,
        ),
        h,
      );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [SX, 0.6, s * 0.1],
            [SX, SY + 0.12, s * 0.1],
          ],
          0.03,
        ),
        h,
      );
    g.add(b.fertig());
    const q = new Bau();
    q.nimm(
      dreh(
        [
          [R - 0.05, -0.05],
          [R, -0.05],
          [R - 0.012, 0],
          [R, 0.05],
          [R - 0.05, 0.05],
          [R - 0.05, -0.05],
        ],
        90,
        { knick: 0.4 },
      ),
      h,
      [0, 0, 0],
      [90, 0, 0],
    );
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283;
      q.nimm(
        rohr(
          [
            [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0],
            [Math.cos(a) * (R - 0.04), Math.sin(a) * (R - 0.04), 0],
          ],
          (t) => 0.016 + 0.01 * Math.sin(t * 9) ** 2,
        ),
        h,
      );
    }
    q.nimm(zyl(0.09, 0.09, 0.14, 24), h, [0, 0, 0], [90, 0, 0]);
    q.nimm(
      rohr(
        [
          [0, 0, -0.18],
          [0, 0, 0.2],
          [0.22, 0, 0.22],
          [0.22, 0, 0.36],
        ],
        0.018,
      ),
      eisen(),
    );
    const rad = q.fertig();
    rad.position.set(X, Y, 0);
    const s = new Bau();
    s.nimm(
      rohr(
        [
          [0, 0, -0.16],
          [0, 0, 0.62],
        ],
        (t) => 0.016 - 0.011 * Math.max(0, t - 0.6) * 2.5,
      ),
      eisen(),
    );
    s.nimm(
      dreh(
        [
          [0.02, -0.03],
          [0.045, -0.03],
          [0.03, 0],
          [0.045, 0.03],
          [0.02, 0.03],
        ],
        20,
      ),
      h,
      [0, 0, 0],
      [90, 0, 0],
    );
    s.nimm(
      verforme(
        dreh(
          [
            [0.012, 0],
            [0.07, 0.07],
            [0.06, 0.2],
            [0.015, 0.3],
          ],
          26,
        ),
        (v) => {
          v.x *= 1 + 0.03 * Math.sin(v.y * 160);
        },
      ),
      stoff('seil', { farbe: '#efe8d8', farbe2: '#d6ccb4' }),
      [0, 0, 0.16],
      [90, 0, 0],
    );
    s.nimm(quader(0.012, 0.1, 0.012), stoff('glatt', { farbe: '#b5402c' }), [0.045, 0, 0.1]);
    const spindel = s.fertig();
    spindel.position.set(SX, SY, 0);
    g.add(rad, spindel);
    // Treibschnur und Faden zur Hand
    const t = new Bau();
    const w = Math.atan2(Y - SY, X - SX);
    for (const sg of [1, -1])
      t.nimm(
        rohr(
          [
            [SX + Math.sin(w) * 0.032 * -sg, SY + Math.cos(w) * 0.032 * sg, 0],
            [X - Math.sin(w) * R * sg, Y + Math.cos(w) * R * sg, 0],
          ],
          0.008,
          { seg: 6, stuecke: 1 },
        ),
        'seil',
      );
    t.nimm(
      rohr(
        [
          [SX, SY, 0.6],
          [SX - 0.42, SY + 0.12, 1.0],
          [SX - 0.62, SY + 0.2, 1.2],
        ],
        (u) => 0.005 + 0.012 * Math.max(0, u - 0.8) * 5,
      ),
      stoff('gewebe', { farbe: '#efe8d8', farbe2: '#d6ccb4' }),
    );
    t.nimm(
      unruhe(kugel(0.13, [1.7, 0.8, 0.9], 22), 0.04, 7),
      stoff('fell', { farbe: '#f0eadc', farbe2: '#d9cfb9', skala: 1.5, relief: 0.3 }),
      [SX - 0.78, SY + 0.27, 1.34],
      [0, 45, 12],
    );
    for (let i = 0; i < 6; i++)
      t.nimm(
        unruhe(kugel(0.11, [1, 0.8, 1], 14), 0.04, 7, i),
        stoff('fell', { farbe: '#f0eadc', farbe2: '#d9cfb9', skala: 1.5, relief: 0.3 }),
        [-0.35 + (i % 3) * 0.17, 0.12 + Math.floor(i / 3) * 0.12, 0.95 + (i % 2) * 0.12],
      );
    t.nimm(
      gefaess(
        [
          [0, 0],
          [0.3, 0],
          [0.38, 0.2],
        ],
        0.03,
        34,
      ),
      stoff('stroh', { farbe: '#b08f52', farbe2: '#7c6233', doppelseitig: true }),
      [-0.2, 0, 1.0],
    );
    g.add(t.fertig());
    return {
      gruppe: g,
      blick: [-0.12, 0.25, 1],
      laeuft: true,
      takt: (dt) => ((rad.rotation.z -= dt * 1.3), (spindel.rotation.z -= dt * 1.3 * 9), true),
      hinweis:
        'Die Spindel dreht sich hier neunmal je Radumdrehung. Bei einem echten Rad sind es mehrere Dutzend Mal, das wäre nicht mehr zu sehen.',
    };
  },

  kurbelwelle: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      Y = 1.0,
      E = 0.26,
      L = 1.45;
    for (const zz of [-0.62, 0.42]) {
      b.nimm(
        rohr(
          [
            [-1.55, 0, zz - 0.2],
            [-1.4, Y - 0.05, zz],
          ],
          0.045,
        ),
        h,
      );
      b.nimm(
        rohr(
          [
            [-1.25, 0, zz + 0.2],
            [-1.4, Y - 0.05, zz],
          ],
          0.045,
        ),
        h,
      );
    }
    // Steinblock mit Sägeschnitt, Führung für den Rahmen
    b.nimm(unruhe(kasten(0.95, 0.72, 0.42, 0.02), 0.008, 5), kalk('#ddd3bb', '#bfb393'), [1.05, 0.36, 0.34]);
    b.nimm(
      unruhe(kasten(0.95, 0.72, 0.3, 0.02), 0.008, 5, 2),
      kalk('#ddd3bb', '#bfb393'),
      [1.05, 0.36, 0.73],
    );
    for (const x of [0.36, 1.74])
      for (const s of [-1, 1])
        b.nimm(
          rohr(
            [
              [x, 0, 0.55 + s * 0.42],
              [x, 1.32, 0.55 + s * 0.42],
            ],
            0.035,
          ),
          h,
        );
    for (const x of [0.36, 1.74])
      b.nimm(
        rohr(
          [
            [x, 1.28, 0.1],
            [x, 1.28, 1.0],
          ],
          0.03,
        ),
        h,
      );
    g.add(b.fertig());
    const w = new Bau();
    wasserrad(0.95, 0.32, { schaufeln: 16, kranz: 0.2, st: 'holz' })(w);
    w.nimm(
      rohr(
        [
          [0, 0, -0.35],
          [0, 0, 1.12],
        ],
        0.06,
      ),
      h,
    );
    w.nimm(zyl(0.36, 0.36, 0.07, 44), h, [0, 0, 1.12], [90, 0, 0]);
    w.nimm(zyl(0.035, 0.035, 0.22, 16), eisen(), [E, 0, 1.24], [90, 0, 0]);
    const welle = w.fertig();
    welle.position.set(-1.4, Y, -0.57);
    const p = new Bau();
    p.nimm(kasten(L, 0.07, 0.045, 0.012), h, [L / 2, 0, 0]);
    for (const x of [0, L])
      p.nimm(
        dreh(
          [
            [0.045, -0.035],
            [0.085, -0.035],
            [0.085, 0.035],
            [0.045, 0.035],
            [0.045, -0.035],
          ],
          24,
        ),
        eisen(),
        [x, 0, 0],
        [90, 0, 0],
      );
    const stange = p.fertig(),
      sb = new Bau();
    sb.nimm(quader(1.9, 0.05, 0.05), h, [0.95, 0.42, 0]);
    for (const x of [0.02, 1.88]) sb.nimm(quader(0.05, 0.62, 0.05), h, [x, 0.12, 0]);
    sb.nimm(
      quader(1.86, 0.11, 0.012),
      stoff('metall', { farbe: '#9a9d9e', rau: 0.4, metall: 0.7 }),
      [0.95, -0.14, 0],
    );
    sb.nimm(
      rohr(
        [
          [0.02, 0.44, 0],
          [1.88, 0.44, 0],
        ],
        0.012,
      ),
      'seil',
    );
    const saege = sb.fertig();
    g.add(welle, stange, saege);
    const setze = (t: number): void => {
      const a = -t * 1.5,
        kx = -1.4 + Math.cos(a) * E,
        ky = Y + Math.sin(a) * E,
        yy = 0.86,
        sx = kx + Math.sqrt(L * L - (yy - ky) ** 2);
      welle.rotation.z = a;
      stange.position.set(kx, ky, 0.68);
      stange.rotation.z = Math.atan2(yy - ky, sx - kx);
      saege.position.set(sx, yy, 0.565);
    };
    setze(0.7);
    return { gruppe: g, blick: [0.25, 0.32, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.7), true) };
  },

  brille: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      horn = stoff('glatt', { farbe: '#7a4f2c', rau: 0.3 }),
      text = [
        'Non è ancora venti anni',
        'che si trovò l’arte di fare',
        'gli occhiali, che fanno',
        'vedere bene, ch’è una delle',
        'migliori arti e delle più',
        'necessarie che ’l mondo abbia',
      ];
    const satz =
      (gross: number, mx: number, my: number): Maler =>
      (c, B, H) => {
        c.fillStyle = '#2a1c10';
        c.save();
        c.translate(mx * B, my * H);
        c.scale(gross, gross);
        c.translate(-mx * B, -my * H);
        c.font = `400 ${H * 0.077}px 'Literata Variable', serif`;
        text.forEach((t, i) => c.fillText(t, B * 0.09, H * (0.17 + i * 0.118)));
        c.fillStyle = '#9c3420';
        c.font = `500 ${H * 0.062}px 'Literata Variable', serif`;
        c.fillText('Firenze, 1306', B * 0.09, H * 0.9);
        c.restore();
      };
    const blatt = bogen(
      2.7,
      2.0,
      1500,
      (c, B, H) => {
        altern(c, B, H, 4, 1.8);
        satz(1, 0, 0)(c, B, H);
      },
      { grund: '#e6d5ae', seed: 3 },
    );
    g.add(blatt);
    // Zwei gerahmte Linsen am Niet
    const R = 0.44,
      orte: [number, number][] = [
        [-0.68, -0.12],
        [0.36, 0.02],
      ];
    for (const [x, zz] of orte) {
      const s = schirm(2.7, 2.0, 1500, { durchsichtig: true });
      s.male((c, B, H) => {
        const mx = 0.5 + x / 2.7,
          my = 0.5 + zz / 2.0;
        c.save();
        c.beginPath();
        c.arc(mx * B, my * H, ((R - 0.03) / 2.7) * B, 0, 7);
        c.clip();
        c.fillStyle = '#efe2c2';
        c.fillRect(0, 0, B, H);
        satz(1.75, mx, my)(c, B, H);
        c.restore();
      });
      s.mesh.rotation.x = -Math.PI / 2;
      s.mesh.position.y = 0.07;
      g.add(s.mesh);
      b.nimm(ring(R, 0.045, 70, 14), horn, [x, 0.12, zz], [90, 0, 0]);
      b.nimm(kugel(R - 0.02, [1, 0.12, 1], 40), stoff('glas', { farbe: '#e9f3ee', deckkraft: 0.16 }), [
        x,
        0.13,
        zz,
      ]);
    }
    const niet: V3 = [-0.08, 0.15, -0.84];
    for (const [i, [x, zz]] of orte.entries()) {
      const d = Math.hypot(niet[0] - x, niet[2] - zz),
        n: V3 = [x + ((niet[0] - x) / d) * R, 0.12 + i * 0.03, zz + ((niet[2] - zz) / d) * R];
      b.nimm(
        rohr(
          [
            n,
            [(n[0] + niet[0]) / 2, 0.13 + i * 0.03, (n[2] + niet[2]) / 2],
            [niet[0], 0.12 + i * 0.05, niet[2]],
          ],
          (t) => 0.05 + 0.02 * t,
          { flach: 0.5 },
        ),
        horn,
      );
    }
    b.nimm(zyl(0.04, 0.04, 0.17, 20), 'messing', [niet[0], 0.15, niet[2]]);
    b.nimm(kugel(0.055, [1, 0.5, 1]), 'messing', [niet[0], 0.235, niet[2]]);
    g.add(b.fertig());
    return {
      gruppe: g,
      blick: [0.05, 1, 0.55],
      hinweis:
        'Auf dem Blatt steht der Satz aus der Predigt von Giordano da Pisa: „Es ist noch keine zwanzig Jahre her, dass man die Kunst fand, Brillen zu machen.“',
    };
  },

  feuerwaffe: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      br = stoff('metall', {
        farbe: '#a88748',
        farbe2: '#4e7560',
        p: [0.35, 0, 0, 0],
        rau: 0.42,
        metall: 0.72,
      });
    // Handrohr aus Bronze, vorn aufgeschnitten: Lauf, Pulverkammer, Tülle
    const p: P2[] = [
      [0.13, -0.95],
      [0.19, -0.95],
      [0.2, -0.55],
      [0.23, -0.42],
      [0.31, -0.3],
      [0.33, -0.12],
      [0.27, 0.06],
      [0.21, 0.14],
      [0.2, 0.5],
      [0.23, 0.52],
      [0.23, 0.58],
      [0.2, 0.6],
      [0.195, 1.3],
      [0.25, 1.34],
      [0.25, 1.45],
      [0.13, 1.45],
      [0.13, 0.2],
      [0.12, 0.12],
      [0.12, -0.18],
      [0.0, -0.2],
      [0.0, -0.4],
      [0.13, -0.42],
      [0.13, -0.95],
    ];
    b.nimm(dreh(p, 60, { von: 2.2, bis: 6.95, knick: 0.4 }), br, [0, 0.95, 0], [0, 0, -90]);
    b.nimm(
      rohr(
        [
          [-2.3, 0.95, 0],
          [-0.5, 0.95, 0],
        ],
        0.115,
      ),
      holz(),
    );
    b.nimm(
      dreh(
        [
          [0, -0.17],
          [0.113, -0.17],
          [0.113, 0.1],
          [0, 0.1],
        ],
        30,
        { von: 0, bis: 6.283 },
      ),
      stoff('stein', { farbe: '#2b2827', farbe2: '#171515', relief: 0.8 }),
      [0, 0.95, 0],
      [0, 0, -90],
    );
    for (const x of [-1.6, 0.85])
      for (const s of [-1, 1])
        b.nimm(
          rohr(
            [
              [x + s * 0.03, 0.88, -s * 0.05],
              [x - s * 0.04, 0, s * 0.34],
            ],
            0.032,
          ),
          holz(),
        );
    for (let i = 0; i < 5; i++)
      b.nimm(unruhe(kugel(0.11, [1, 1, 1], 18), 0.012, 9, i), kalk('#b9ad97', '#94876f'), [
        0.35 + (i % 3) * 0.23 + (i > 2 ? 0.11 : 0),
        0.11 + (i > 2 ? 0.18 : 0),
        0.85,
      ]);
    g.add(b.fertig());
    const kugel_ = new THREE.Mesh(unruhe(kugel(0.118, [1, 1, 1], 22), 0.008, 9), kalk('#b9ad97', '#94876f')),
      gas = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 1, 30, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#ffb35c',
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
      feuer = flamme(0.9, 0.2, 5, 6),
      l = new THREE.PointLight('#ff9a4a', 0, 0, 1.6);
    kugel_.castShadow = true;
    gas.rotation.z = Math.PI / 2;
    feuer.position.set(1.42, 0.95, 0);
    feuer.rotation.z = -Math.PI / 2;
    l.position.set(0.6, 1.1, 0.5);
    g.add(kugel_, gas, feuer, l);
    const stelle = (s: number): void => {
      const q = klemme((s - 0.12) / 0.88, 0, 1),
        x = 0.24 + q * q * 2.1 + q * 0.15,
        ende = Math.min(x - 0.09, 1.44),
        an = s > 0.12;
      kugel_.position.set(x, 0.95 - Math.max(0, x - 1.45) * 0.06, 0);
      gas.visible = an;
      gas.scale.set(1, Math.max(0.05, ende + 0.17), 1);
      gas.position.set((ende - 0.17) / 2, 0.95, 0);
      const m = gas.material as THREE.MeshBasicMaterial;
      m.opacity = 0.85 * (1 - 0.72 * q);
      m.color.set('#ffdf9c').lerp(new THREE.Color('#d9612a'), q);
      feuer.visible = x > 1.5;
      l.intensity = an ? 2.2 * (1 - 0.5 * q) : 0;
    };
    stelle(0.62);
    return {
      gruppe: g,
      blick: [0.25, 0.3, 1],
      laeuft: true,
      takt: () => true,
      regler: { name: 'Zünden', wert: 0.62, stelle },
    };
  },
  schleuse: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      mauer = stoff('mauer', {
        farbe: '#b9a583',
        farbe2: '#8d7a5c',
        farbe3: '#756549',
        skala: 0.8,
        relief: 0.6,
      }),
      erde = stoff('erde', { farbe: '#8a7350', farbe2: '#6a5639' }),
      eiche = holz('#7d5a3a', '#4b3320');
    const W = 0.72,
      X = 1.75,
      UNTEN = 0.5,
      OBEN = 1.3,
      KANTE = 1.62;
    // Kammer mit Rückwand; vorn bleibt nur der Sockel stehen
    b.nimm(quader(2 * X + 3.0, 0.14, 2 * W + 0.5, 'y'), mauer, [0, 0.07, 0]);
    b.nimm(quader(2 * X + 0.5, KANTE, 0.26, 'y'), mauer, [0, KANTE / 2, -W - 0.13]);
    for (const s of [-1, 1])
      b.nimm(quader(1.35, s < 0 ? UNTEN + 0.32 : KANTE, 0.26, 'y'), mauer, [
        s * (X + 0.92),
        (s < 0 ? UNTEN + 0.32 : KANTE) / 2,
        -W - 0.13,
      ]);
    b.nimm(quader(1.55, OBEN - 0.42, 2 * W, 'y'), mauer, [X + 0.85, (OBEN - 0.42) / 2 + 0.05, 0]);
    b.nimm(quader(2 * X + 0.6, 0.05, 0.4), stoff('stein', { farbe: '#c9b893', farbe2: '#a8966f' }), [
      0,
      KANTE + 0.025,
      -W - 0.16,
    ]);
    b.nimm(unruhe(quader(2 * X + 3.0, 0.5, 0.9), 0.03, 4), erde, [0, 0.25, -W - 0.7]).nimm(
      unruhe(quader(2 * X + 0.4, KANTE - 0.1, 0.7), 0.03, 4),
      erde,
      [0.3, (KANTE - 0.1) / 2, -W - 0.6],
    );
    g.add(b.fertig());
    // Wasser: zwei feste Haltungen und die Kammer dazwischen
    const spiegelstoff = stoff('wasser', { farbe: '#4f8a94', farbe2: '#2b5963' }),
      koerper = stoff('glas', { farbe: '#4d8790', deckkraft: 0.5 });
    const becken = (x0: number, x1: number, y0: number): { setze: (y: number) => void } => {
      const v = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1, 2 * W).translate(0, 0.5, 0), koerper),
        o = new THREE.Mesh(quader(x1 - x0, 0.006, 2 * W, 'y'), spiegelstoff);
      v.position.set((x0 + x1) / 2, y0, 0);
      o.position.set((x0 + x1) / 2, y0, 0);
      g.add(v, o);
      return {
        setze: (y) => {
          v.scale.y = y - y0;
          o.position.y = y;
        },
      };
    };
    const TOR = 0.22;
    becken(-X - 1.5, -X + TOR, 0.14).setze(UNTEN);
    becken(X + TOR, X + 1.5, OBEN - 0.32).setze(OBEN);
    const kammer = becken(-X + TOR, X + TOR, 0.14);
    // Stemmtore mit Drehbäumen; geschlossen zeigen sie als flacher Winkel gegen das obere Wasser
    const fluegel = (x: number, y0: number, h: number, s: number): THREE.Group => {
      const L = Math.hypot(W, TOR),
        o = teil(
          g,
          (q) => {
            for (let i = 0; i < 5; i++)
              q.nimm(kasten(L / 5 - 0.006, h, 0.05, 0.006), eiche, [(i + 0.5) * (L / 5), y0 + h / 2, 0]);
            for (const y of [0.1, 0.5, 0.92])
              q.nimm(kasten(L, 0.075, 0.09, 0.01), holz('#6b4a2e', '#3f2a19'), [L / 2, y0 + h * y, 0]);
            q.nimm(zyl(0.045, 0.045, h + 0.24, 16), eiche, [0, y0 + h / 2 + 0.08, 0]);
            if (s < 0) q.nimm(kasten(1.5, 0.1, 0.1, 0.012), 'holzHell', [-0.2, y0 + h + 0.17, 0]);
          },
          [x, 0, s * W],
        );
      return o;
    };
    const ZU = Math.atan2(TOR, W),
      tore = [
        [-X, 0.14, KANTE - 0.2],
        [X, OBEN - 0.34, KANTE - OBEN + 0.3],
      ].map(([x, y0, h]) => [1, -1].map((s) => ({ o: fluegel(x!, y0!, h!, s), s })));
    /** auf = 0: Flügel stehen quer im Winkel, auf = 1: sie liegen an der Wand */
    const tor = (i: number, auf: number): void => {
      for (const { o, s } of tore[i]!) o.rotation.y = s * THREE.MathUtils.lerp(Math.PI / 2 - ZU, 0.03, auf);
    };
    // Reiskahn mit Mattendach
    const m = { lang: 1.75, breit: 0.66, hoch: 0.3, bug: 0.14, heck: 0.12, spiegel: 0.6, flach: 0.6 },
      r = rumpf(m),
      kahn = teil(g, (q) => {
        q.nimm(r.schale, stoff('holz', { farbe: '#8f6540', farbe2: '#573a23', doppelseitig: true }));
        q.nimm(deck(m, 0.17, 0.08, 0.92), 'holzHell');
        q.nimm(
          tuch(
            0.62,
            0.7,
            (u, v) => [-0.52 + u * 0.62, 0.27 + 0.3 * Math.sin(Math.PI * v), (0.5 - v) * 0.56],
            4,
            16,
          ),
          stoff('stroh', { farbe: '#c2a062', farbe2: '#8f7040', doppelseitig: true }),
        );
        for (let i = 0; i < 8; i++)
          q.nimm(
            unruhe(kugel(0.1, [1.15, 0.75, 0.85], 14), 0.015, 9, i),
            stoff('gewebe', { farbe: '#cdbb94', farbe2: '#a8956d' }),
            [
              0.24 + (i % 3) * 0.17,
              0.235 + (i > 5 ? 0.12 : 0),
              i > 5 ? -0.06 + (i - 6) * 0.13 : -0.12 + Math.floor(i / 3) * 0.2,
            ],
          );
        figur(q, [-0.68, 0.17, 0], 90, {
          groesse: 0.42,
          gewand: 'kurz',
          gewandfarbe: '#5b6b66',
          farbe: '#a87a55',
          hut: 'krempe',
          hutfarbe: '#b89a5e',
        });
      });
    // Strahl aus dem Schieber im oberen Tor
    const zz = zufall(31),
      N = 130,
      tropfen = new Schwarm(g, N, 0.026, stoff('glatt', { farbe: '#e3efee', rau: 0.25 }), [X, 0.9, 0]),
      los = Array.from({ length: N }, (): V3 => [zz(), zz(), zz()]);
    let voll = 0;
    const spritze = (t: number): void => {
      const pegel = UNTEN + (OBEN - UNTEN) * voll,
        AUS = 1.02,
        fall = Math.max(0, AUS - pegel),
        tf = Math.sqrt(fall / 1.6),
        druck = (OBEN - Math.max(pegel, AUS)) / (OBEN - AUS),
        an = voll > 0.01 && voll < 0.985;
      los.forEach(([a, c, d], i) => {
        if (!an) {
          tropfen.setze(i, null);
          return;
        }
        // Erst Fall in einem Bogen, dann treibt der Schaum auf dem Spiegel davon
        const q = ((t * 0.8 + a) % 1) * (tf + 0.55),
          v = (0.45 + 0.35 * d) * Math.sqrt(druck),
          nach = Math.max(0, q - tf),
          breit = (c - 0.5) * (0.2 + 1.1 * nach);
        tropfen.setze(
          i,
          [X - 0.05 - v * q, q < tf ? AUS - 1.6 * q * q + (d - 0.5) * 0.05 : pegel + 0.004, breit],
          (q < tf ? 0.7 + 0.5 * d : 1.1 - 1.7 * nach) * (0.55 + 0.45 * druck),
        );
      });
    };
    const text = bildtext(g),
      zwischenwert = (s: number, a: number, c: number): number => {
        const q = klemme((s - a) / (c - a), 0, 1);
        return q * q * (3 - 2 * q);
      },
      stelle = (s: number): void => {
        const rein = zwischenwert(s, 0, 0.2),
          zu = zwischenwert(s, 0.2, 0.32),
          auf = zwischenwert(s, 0.7, 0.8),
          raus = zwischenwert(s, 0.8, 1);
        voll = klemme((s - 0.34) / 0.34, 0, 1);
        const pegel = UNTEN + (OBEN - UNTEN) * voll;
        kammer.setze(pegel - 0.002);
        tor(0, 1 - zu);
        tor(1, auf);
        kahn.position.set(-X - 0.78 + (X + 0.78) * rein + (X + 0.8) * raus, pegel - 0.11, 0);
        spritze(1.7);
        text(
          s < 0.02
            ? 'Der Kahn wartet im unteren Kanal'
            : s < 0.2
              ? 'Der Kahn fährt in die Kammer'
              : s < 0.34
                ? 'Das untere Tor schließt sich'
                : s < 0.69
                  ? 'Ein Schieber geht auf. Oberes Wasser läuft herein und hebt den Kahn'
                  : s < 0.8
                    ? 'Gleich hoch: Jetzt lässt sich das obere Tor öffnen'
                    : s < 0.99
                      ? 'Der Kahn fährt weiter'
                      : 'Oben. Gekostet hat es eine Kammer voll Wasser',
        );
      };
    stelle(0.5);
    return {
      gruppe: g,
      blick: [-0.22, 0.42, 1],
      naehe: 0.86,
      laeuft: true,
      takt: (_d, t) => {
        kahn.rotation.x = 0.012 * Math.sin(t * 1.3);
        spritze(t);
        return true;
      },
      regler: { name: 'Durchfahrt', wert: 0.5, stelle },
      hinweis:
        'Die vordere Kammerwand fehlt, damit du hineinsehen kannst. Gezeigt sind Stemmtore, wie sie sich in Europa durchsetzten. Qiao Weiyues Tore hingen in Führungen.',
    };
  },
  'glas-ife': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(21),
      ton = stoff('lehm', { farbe: '#cbb99b', farbe2: '#a8926f', farbe3: '#bca88a', relief: 0.6 }),
      blau = stoff('glatt', { farbe: '#1f4f86', rau: 0.06 }),
      tuerkis = stoff('glatt', { farbe: '#2d8291', rau: 0.08 }),
      stufe = (a: number, c: number, x: number): number => {
        const t = klemme((x - a) / (c - a));
        return t * t * (3 - 2 * t);
      };
    // Tiegel, aufgeschnitten: dicke helle Wand, innen ein Rest Glas
    const CX = -1.15,
      wand: P2[] = [
        [0, 0],
        [0.2, 0.02],
        [0.4, 0.14],
        [0.52, 0.42],
        [0.54, 0.86],
        [0.46, 1.22],
        [0.38, 1.36],
        [0.26, 1.36],
        [0.3, 1.2],
        [0.38, 0.86],
        [0.37, 0.46],
        [0.28, 0.24],
        [0.14, 0.16],
        [0, 0.15],
      ];
    b.nimm(unruhe(dreh(wand, 72, { ...offen(150), knick: 0.7 }), 0.012, 6, 4), ton, [CX, 0.12, 0]);
    // Glas: Schmelze am Boden, Haut an der Wand, Tropfen außen
    b.nimm(
      dreh(
        [
          [0, 0.155],
          [0.14, 0.165],
          [0.28, 0.245],
          [0.355, 0.42],
          [0.36, 0.5],
          [0.3, 0.47],
          [0, 0.455],
        ],
        72,
        { ...offen(150), knick: 0.7 },
      ),
      blau,
      [CX, 0.12, 0],
    );
    b.nimm(
      dreh(
        [
          [0.362, 0.46],
          [0.376, 0.86],
          [0.33, 1.1],
          [0.322, 1.1],
          [0.366, 0.86],
          [0.352, 0.46],
        ],
        72,
        { ...offen(150), knick: 0.7 },
      ),
      tuerkis,
      [CX, 0.12, 0],
    );
    for (const [w, l] of [
      [3.3, 0.5],
      [3.75, 0.34],
      [-0.2, 0.42],
    ] as const)
      b.nimm(
        rohr(
          [0, 0.4, 0.75, 1].map((t): V3 => {
            const y = 1.3 - t * l,
              r = 0.385 + 0.135 * Math.sin(Math.PI * klemme((1.46 - y) / 1.15));
            return [CX + Math.cos(w) * r, 0.12 + y, Math.sin(w) * r];
          }),
          (t) => 0.02 + 0.014 * t,
          { seg: 10 },
        ),
        tuerkis,
      );
    // Bett aus Asche und Holzkohle
    b.nimm(
      unruhe(kugel(0.86, [1, 0.17, 0.9], 44), 0.045, 5, 6),
      stoff('erde', { farbe: '#5d554c', farbe2: '#393430' }),
      [CX, 0.04, 0],
    );
    for (let i = 0; i < 16; i++) {
      const w = i * 2.4,
        r = 0.52 + (i % 4) * 0.08;
      b.nimm(
        unruhe(kasten(0.13, 0.08, 0.1, 0.015), 0.014, 10, i),
        stoff('stein', { farbe: '#2a2624', farbe2: '#191615', farbe3: '#383330' }),
        [CX + Math.cos(w) * r, 0.17, Math.sin(w) * r],
        [i * 31, i * 47, i * 13],
      );
    }
    // Zwei Gabeln tragen die Eisen, an denen das Glas hängt
    const MX = 0.95,
      Y = 0.98,
      ZR = -0.1,
      GABEL = 1.42;
    for (const s of [-1, 1]) {
      const x = MX + s * GABEL,
        st = holz();
      b.nimm(kasten(0.34, 0.08, 0.34, 0.02), st, [x, 0.04, ZR]);
      b.nimm(
        rohr(
          [
            [x, 0.06, ZR],
            [x, Y - 0.17, ZR],
          ],
          0.034,
        ),
        st,
      );
      for (const q of [-1, 1])
        b.nimm(
          rohr(
            [
              [x, Y - 0.19, ZR],
              [x, Y - 0.1, ZR + q * 0.055],
              [x, Y + 0.09, ZR + q * 0.075],
            ],
            0.021,
          ),
          st,
        );
    }
    // Fertige Perlen auf der Schnur
    const kette = linie(
        [
          [-0.05, 0.05, 0.98],
          [0.55, 0.05, 1.28],
          [1.3, 0.05, 1.05],
          [2.0, 0.05, 1.25],
          [2.45, 0.05, 0.85],
          [1.75, 0.05, 0.68],
          [0.95, 0.05, 0.78],
          [0.3, 0.05, 0.66],
        ],
        90,
        true,
      ),
      perle = dreh(
        [
          [0.018, -0.032],
          [0.042, -0.034],
          [0.056, -0.02],
          [0.058, 0.012],
          [0.046, 0.033],
          [0.018, 0.032],
          [0.018, -0.032],
        ],
        20,
      ),
      farben = ['#173f78', '#1f5c92', '#2b7f8f', '#132c57'].map((f) =>
        stoff('glatt', { farbe: f, rau: 0.09 }),
      ),
      o = new THREE.Object3D();
    b.nimm(rohr([...kette, kette[0]!], 0.009, { seg: 6, stuecke: 260 }), 'seil');
    g.add(b.fertig());
    farben.forEach((m, f) => {
      const teil_ = kette.filter((_, i) => i % 4 === f),
        n = new THREE.InstancedMesh(perle, m, teil_.length);
      teil_.forEach((p, i) => {
        const k = kette.indexOf(p),
          q = kette[(k + 1) % kette.length]!;
        o.position.set(...p);
        o.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(),
        );
        o.scale.setScalar(zwischen(z, 0.82, 1.12));
        o.updateMatrix();
        n.setMatrixAt(i, o.matrix);
      });
      n.castShadow = n.receiveShadow = true;
      g.add(n);
    });
    // Der gezogene Faden: Das Volumen bleibt gleich, also wird er dünner; die Blase wird zum Loch.
    // Vorn ist ein Keil herausgeschnitten, damit man hineinsieht.
    const L0 = 0.46,
      L1 = 2.3,
      R0 = 0.29,
      N = 15,
      AUF = 115 * G,
      MITTE = 28 * G,
      glas = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0, side: THREE.DoubleSide }),
      winkel = (v: number): number => MITTE + AUF / 2 + v * (Math.PI * 2 - AUF);
    let l = L0,
      r = R0,
      zug = 0;
    const halbmesser = (u: number): number => {
        const q = 2 * u - 1,
          rund = Math.sqrt(Math.max(0, 1 - q * q * 0.985)),
          lang = 1 - 0.16 * Math.cos(q * Math.PI * 0.5) + 0.25 * Math.abs(q) ** 14;
        return r * (rund * (1 - zug) + lang * zug);
      },
      hohl = (u: number): number => {
        const q = Math.abs(2 * u - 1) / (0.62 + 0.4 * zug);
        return 0.4 * r * Math.sqrt(Math.max(0, 1 - Math.min(1, q) ** (2 + 20 * zug)));
      },
      punkt = (u: number, w: number, d: number): V3 => [
        MX + (u - 0.5) * l,
        Y + Math.sin(w) * d,
        ZR + Math.cos(w) * d,
      ],
      waende = [
        formbar(2, 1, () => [0, 0, 0], 60, 40),
        formbar(2, 0.4, () => [0, 0, 0], 60, 30),
        formbar(2, 0.2, () => [0, 0, 0], 60, 1),
        formbar(2, 0.2, () => [0, 0, 0], 60, 1),
      ],
      roehre = new THREE.Group();
    for (const w of waende) {
      const m = new THREE.Mesh(w.geo, glas);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      roehre.add(m);
    }
    g.add(roehre);
    // Nach dem Erkalten: gleich lange Stücke auf einer Schnur
    const faden = new THREE.InstancedMesh(
        dreh(
          [
            [0.4, -0.5],
            [0.9, -0.5],
            [1, -0.42],
            [1, 0.42],
            [0.9, 0.5],
            [0.4, 0.5],
            [0.4, -0.5],
          ],
          40,
          { knick: 0.5 },
        ),
        glas,
        N,
      ),
      schnur = new THREE.Mesh(
        rohr(
          [
            [MX - GABEL, Y + 0.01, ZR],
            [MX, Y, ZR],
            [MX + GABEL, Y + 0.01, ZR],
          ],
          0.012,
        ),
        stoff('seil'),
      ),
      eisenstab = [-1, 1].map(() => {
        const m = new THREE.Mesh(zyl(0.026, 0.026, 1, 14), eisen());
        m.rotation.z = Math.PI / 2;
        m.castShadow = true;
        g.add(m);
        return m;
      }),
      // Glühend, dunkelrot, dann in der eigenen Farbe
      farbe = ['#a83600', '#47140c', '#1c4c84'].map((f) => new THREE.Color(f)) as [
        THREE.Color,
        THREE.Color,
        THREE.Color,
      ],
      text = bildtext(g);
    faden.castShadow = faden.receiveShadow = true;
    faden.frustumCulled = false;
    g.add(faden, schnur);
    const stelle = (s: number): void => {
      const kuehl = stufe(0.42, 0.7, s),
        geteilt = s > 0.73,
        luecke = 0.03 * stufe(0.72, 0.92, s);
      zug = stufe(0.04, 0.62, s);
      l = L0 * (L1 / L0) ** zug;
      r = R0 * Math.sqrt(L0 / l);
      roehre.visible = !geteilt;
      faden.visible = schnur.visible = geteilt;
      if (!geteilt) {
        waende[0]!.form((u, v) => punkt(u, winkel(v), halbmesser(u)));
        waende[1]!.form((u, v) => punkt(u, winkel(1 - v), hohl(u)));
        waende[2]!.form((u, v) => punkt(u, winkel(0), hohl(u) + (halbmesser(u) - hohl(u)) * v));
        waende[3]!.form((u, v) => punkt(u, winkel(1), halbmesser(u) + (hohl(u) - halbmesser(u)) * v));
      } else {
        for (let i = 0; i < N; i++) {
          o.position.set(MX + ((i + 0.5) / N - 0.5) * (l + luecke * N), Y, ZR);
          o.rotation.set(0, 0, -Math.PI / 2);
          o.scale.set(r * 0.92, l / N, r * 0.92);
          o.updateMatrix();
          faden.setMatrixAt(i, o.matrix);
        }
        faden.instanceMatrix.needsUpdate = true;
      }
      if (kuehl < 0.55) glas.color.copy(farbe[0]).lerp(farbe[1], kuehl / 0.55);
      else glas.color.copy(farbe[1]).lerp(farbe[2], (kuehl - 0.55) / 0.45);
      glas.emissive.set('#ff6a12').multiplyScalar(0.5 * Math.max(0, 1 - kuehl * 1.5) ** 1.6);
      eisenstab.forEach((m, i) => {
        const q = i ? 1 : -1,
          a = l / 2 - 0.04,
          e = GABEL + 0.42;
        m.visible = !geteilt;
        m.scale.y = e - a;
        m.position.set(MX + (q * (a + e)) / 2, Y, ZR);
      });
      text(
        s < 0.06
          ? 'Ein Klumpen heißes Glas mit einer Luftblase darin'
          : s <= 0.73
            ? 'Beim Ziehen wird er lang und dünn, das Loch bleibt'
            : 'Erkaltet und zerteilt: Jedes Stück ist eine Perle mit Loch',
      );
    };
    stelle(0.5);
    return {
      gruppe: g,
      blick: [0.12, 0.55, 1],
      regler: { name: 'Röhre ziehen', wert: 0.5, stelle },
      hinweis:
        'Perlen und Röhre sind stark vergrößert, der Tiegel ist verkleinert. Die Eisen sind nach heutiger Praxis ergänzt.',
    };
  },
  zink: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(31),
      ziegel = stoff('mauer', { farbe: '#9c6248', farbe2: '#6f3d2d' }),
      ton = stoff('lehm', { farbe: '#a08670', farbe2: '#786152', farbe3: '#8d7562', relief: 0.45 }),
      B = 2.7,
      T = 1.5,
      YP = 0.95;
    // Kühle Kammer unten: Rückwand, Seiten, vorn offen
    b.nimm(kasten(B + 0.3, 0.1, T + 0.2, 0.02), ziegel, [0, 0.05, 0]);
    b.nimm(quader(B + 0.3, YP - 0.16, 0.16), ziegel, [0, 0.1 + (YP - 0.16) / 2, -T / 2]);
    for (const s of [-1, 1])
      b.nimm(quader(0.16, YP - 0.16, T), ziegel, [(s * (B + 0.14)) / 2, 0.1 + (YP - 0.16) / 2, 0]);
    // Gelochte Platte
    const loch: P2[][] = [],
      XS = [-0.99, -0.33, 0.33, 0.99];
    for (const x of XS)
      for (const y of [-0.36, 0.3]) {
        loch.push(kreis(0.085, 24, x, y));
        loch.push(kreis(0.05, 16, x + 0.32, y + 0.3));
      }
    b.nimm(
      extr(rechteck(B + 0.3, T + 0.1), 0.13, { loecher: loch }),
      stoff('lehm', { farbe: '#b07a5a', farbe2: '#8a5b43', farbe3: '#9e6b4e' }),
      [0, YP, 0],
      [90, 0, 0],
    );
    // Feuerraum darüber: nach oben enger, vorn aufgeschnitten
    const HO = 1.5,
      schraeg = (q: THREE.Vector3): void => {
        const h = (q.y - YP) / HO;
        q.x *= 1 - 0.17 * h;
        q.z = -T / 2 + (q.z + T / 2) * (1 - 0.3 * h) + 0.16 * h;
      },
      wand = (b_: number, t_: number, x: number, y: number): void => {
        b.nimm(
          verforme(new THREE.BoxGeometry(b_, HO, t_, 8, 10, 8).translate(x, YP + 0.06 + HO / 2, y), schraeg),
          ziegel,
        );
      };
    wand(B + 0.3, 0.16, 0, -T / 2);
    for (const s of [-1, 1]) wand(0.16, T * 0.86, (s * (B + 0.14)) / 2, -T * 0.07);
    // Gefäße wie Auberginen, Hals nach unten. Vorn aufgeschnitten, hinten ganz
    const koerper: P2[] = [
        [0.045, -0.42],
        [0.075, -0.42],
        [0.08, -0.1],
        [0.13, 0.02],
        [0.215, 0.22],
        [0.245, 0.48],
        [0.215, 0.74],
        [0.12, 0.9],
        [0, 0.945],
      ],
      innen: P2[] = [
        [0, 0.88],
        [0.09, 0.85],
        [0.175, 0.71],
        [0.2, 0.48],
        [0.172, 0.24],
        [0.09, 0.06],
        [0.045, -0.06],
        [0.045, -0.42],
      ];
    const fuellung = stoff('erde', { farbe: '#8d8272', farbe2: '#514a41' });
    for (const x of XS) {
      b.nimm(dreh(koerper, 40), ton, [x, YP + 0.06, -0.36]);
      b.nimm(dreh([...koerper, ...innen], 48, { ...offen(155), knick: 0.7 }), ton, [x, YP + 0.06, 0.3]);
      // Kugeln aus Erz und Brennstoff
      for (let i = 0; i < 30; i++) {
        const h = 0.16 + (i / 30) * 0.6,
          rm = 0.17 * Math.sin(Math.PI * klemme((h - 0.02) / 0.86)) ** 0.6,
          w = i * 2.4,
          r = rm * Math.sqrt(((i * 7) % 10) / 10);
        b.nimm(unruhe(kugel(0.042, [1, 0.9, 1], 9), 0.008, 20, i), fuellung, [
          x + Math.cos(w) * r,
          YP + 0.06 + h,
          0.3 + Math.sin(w) * r * 0.9 - 0.02,
        ]);
      }
    }
    // Auffangschalen
    const schale = (x: number, y: number): void => {
      b.nimm(
        gefaess(
          kurve(
            [
              [0, 0],
              [0.13, 0.01],
              [0.2, 0.09],
              [0.215, 0.17],
            ],
            24,
          ),
          0.022,
          36,
        ),
        ton,
        [x, 0.1, y],
      );
    };
    for (const x of XS) {
      schale(x, 0.3);
      schale(x, -0.36);
    }
    // Glut zwischen den Gefäßen
    const kohlen: V3[] = [];
    for (let i = 0; i < 150; i++) {
      const x = zwischen(z, -1.3, 1.3),
        y = zwischen(z, -0.62, 0.66);
      if (XS.some((q) => Math.hypot(x - q, y - 0.3) < 0.2 || Math.hypot(x - q, y + 0.36) < 0.2)) continue;
      kohlen.push([x, YP + 0.1 + zwischen(z, 0, 0.1), y]);
    }
    const brocken = unruhe(kasten(0.13, 0.085, 0.1, 0.015), 0.014, 10, 3);
    g.add(
      streu(brocken, stoff('stein', { farbe: '#2b2725', farbe2: '#191615', farbe3: '#3a3431' }), kohlen, {
        seed: 4,
        neigung: 1.4,
        schatten: true,
      }),
    );
    const glut_ = streu(
        brocken.clone(),
        stoff('glut', { p: [0.95, 2.6, 0, 0], skala: 3 }),
        kohlen.filter((_, i) => i % 2 === 0),
        { seed: 9, neigung: 1.4, mass: [0.9, 1.35] },
      ),
      feuer = new THREE.Group();
    g.add(glut_);
    [-0.66, 0, 0.66].forEach((x, i) => {
      for (const y of [-0.05, -0.55]) {
        const f = flamme(0.72, 0.17, 5, i + 3);
        f.position.set(x, YP + 0.1, y);
        feuer.add(f);
      }
    });
    g.add(feuer, b.fertig());
    // Zinkdampf, Tropfen und die wachsenden Pfützen in den Schalen
    const zinkstoff = stoff('glatt', { farbe: '#c9d2d8', rau: 0.16, metall: 0.75 }),
      DAMPF = 26,
      TROPF = 5,
      dampf = new Schwarm(
        g,
        XS.length * DAMPF,
        0.03,
        new THREE.MeshStandardMaterial({
          color: '#a9cbe0',
          transparent: true,
          opacity: 0.5,
          roughness: 1,
          depthWrite: false,
        }),
      ),
      tropfen = new Schwarm(g, XS.length * TROPF, 0.028, zinkstoff),
      pfuetze = XS.map((x) => {
        const m = new THREE.Mesh(zyl(1, 1, 0.008, 36), zinkstoff);
        m.position.set(x, 0.12, 0.3);
        g.add(m);
        return m;
      }),
      text = bildtext(g);
    let menge = 0;
    const grad = (s: number): number => 20 + s * 1180;
    const zeige = (t: number, s: number): void => {
      const T_ = grad(s),
        stark = klemme((T_ - 960) / 140);
      XS.forEach((x, j) => {
        for (let i = 0; i < DAMPF; i++) {
          const u = (t * 0.22 + i / DAMPF + j * 0.13) % 1,
            w = i * 2.4 + t * 0.6,
            // Im Bauch schwebt der Dampf, dann strömt er durch den Hals nach unten
            y = u < 0.55 ? 0.72 - (u / 0.55) * 0.7 : 0.02 - ((u - 0.55) / 0.45) * 0.46,
            r = u < 0.55 ? 0.15 * Math.sin(Math.PI * (0.25 + u)) : 0.022;
          dampf.setze(
            j * DAMPF + i,
            i / DAMPF < stark
              ? [x + Math.cos(w) * r, YP + 0.06 + y, 0.3 + Math.abs(Math.sin(w)) * r * 0.8 + 0.04]
              : null,
            (u < 0.55 ? 1.15 : 0.75) * klemme(u * 8) * klemme((1 - u) * 6),
          );
        }
        for (let i = 0; i < TROPF; i++) {
          const u = (t * 0.55 + i / TROPF + j * 0.21) % 1,
            fall = klemme((u - 0.35) / 0.65);
          tropfen.setze(
            j * TROPF + i,
            i / TROPF < stark ? [x, YP - 0.38 - 0.4 * fall * fall, 0.3] : null,
            u < 0.35 ? u / 0.35 : 1,
          );
        }
      });
    };
    const stelle = (s: number): void => {
      const T_ = grad(s),
        an = klemme((T_ - 380) / 500);
      glut_.visible = an > 0.02;
      feuer.visible = an > 0.02;
      feuer.scale.y = 0.35 + 0.75 * an;
      feuer.position.y = (1 - feuer.scale.y) * (YP + 0.1);
      menge = klemme((T_ - 960) / 240);
      pfuetze.forEach((m) => {
        m.visible = menge > 0.01;
        m.scale.set(0.1 + 0.082 * menge ** 0.6, 1, 0.1 + 0.082 * menge ** 0.6);
        m.position.y = 0.128 + 0.095 * menge;
      });
      const zahl_ = Math.round(T_ / 10) * 10;
      text(
        T_ < 900
          ? `${zahl_} Grad: Das Erz gibt noch nichts her`
          : T_ < 990
            ? `${zahl_} Grad: Zink würde schon sieden, aber noch ist es an Sauerstoff gebunden`
            : `${zahl_.toLocaleString('de-DE', { useGrouping: false })} Grad: Dampf strömt nach unten und wird in der Kühle zu Metall`,
      );
      zeige(0, s);
    };
    stelle(0.93);
    return {
      gruppe: g,
      blick: [0.16, 0.3, 1],
      naehe: 0.92,
      regler: { name: 'Hitze im Ofen', wert: 0.93, stelle },
      takt: (_dt, t, s) => (zeige(t, s), true),
      laeuft: true,
      hinweis: 'Vorn aufgeschnitten und auf acht Gefäße verkleinert. In Zawar standen 36 in jedem Ofen.',
    };
  },
};
export default exponate;
