import * as THREE from 'three';
import { zahl } from '../core/time.ts';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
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
  ring,
  rohr,
  strang,
  tuch,
  unruhe,
  verforme,
  zyl,
  type Geo,
  type P2,
  type V3,
} from '../three/kit.ts';
import { gras, rauch, streu } from '../three/landschaft.ts';
import { feldstein, flamme } from '../three/natur.ts';
import { stoff } from '../three/stoff.ts';
import { tier } from '../three/tiere.ts';
import { Faeden, bildtext, haufen, linie, wickel } from './teile.ts';
import type { Exponatbau } from './index.ts';

const lehm = (f = '#b08a5e', f2 = '#8a6843') => stoff('lehm', { farbe: f, farbe2: f2 });
const holz = () => stoff('holz', { farbe: '#8c6a45', farbe2: '#553c25', relief: 1.6 });
const korn = (f = '#c89a4c'): THREE.Material => stoff('glatt', { farbe: f, rau: 0.65 });

/** Ähre mit Grannen; steht im Ursprung, Spitze bei etwa y = lang */
export function aehre(
  b: Bau,
  pos: V3,
  rot: V3,
  w: { lang?: number; farbe?: string; grannen?: number; reihen?: number } = {},
): void {
  const { lang = 1, farbe = '#cda24f', grannen = 0.55, reihen = 11 } = w,
    z = zufall(Math.round(pos[0] * 91 + pos[2] * 37 + 5));
  b.teil(
    'aehre',
    (q) => {
      const st = stoff('stroh', { farbe, farbe2: '#8c6a2c', skala: 2 }),
        m = korn(farbe);
      q.nimm(
        rohr(
          [
            [0, -lang * 1.6, 0],
            [0.02, -lang * 0.6, 0],
            [0, 0, 0],
            [0, lang * 0.98, 0],
          ],
          0.018,
        ),
        st,
      );
      for (let i = 0; i < reihen; i++)
        for (const s of [-1, 1]) {
          const y = (i + (s > 0 ? 0.5 : 0)) * (lang / reihen),
            r = 1 - 0.35 * (i / reihen);
          q.nimm(kugel(0.05 * r, [1, 2.1, 0.95], 8), m, [s * 0.055 * r, y, 0], [0, 0, s * -24]);
          q.nimm(kugel(0.04 * r, [1, 2, 0.9], 8), m, [0, y + 0.02, s * 0.05 * r], [s * 24, 0, 0]);
          if (grannen)
            q.nimm(
              rohr(
                [
                  [s * 0.075, y + 0.09, 0],
                  [s * (0.13 + z() * 0.05), y + 0.09 + grannen * 0.5, zwischen(z, -0.05, 0.05)],
                  [s * (0.17 + z() * 0.07), y + 0.09 + grannen, zwischen(z, -0.09, 0.09)],
                ],
                (t) => 0.007 * (1 - 0.8 * t),
                { seg: 4, stuecke: 6 },
              ),
              st,
            );
        }
    },
    pos,
    rot,
  );
}

const exponate: Record<string, Exponatbau> = {
  brot: () => {
    const b = new Bau(),
      z = zufall(3);
    b.nimm(
      unruhe(kugel(1.5, [1, 0.13, 0.82], 40), 0.05, 3),
      stoff('stein', { farbe: '#4f4a45', farbe2: '#36322e' }),
      [0, 0.17, 0],
    );
    const krume = stoff('ton', { farbe: '#c99a5e', farbe2: '#5c3a1f', skala: 1.5, relief: 1.6, rau: 0.95 });
    const fladen = (r: number, s: number): Geo =>
      unruhe(unruhe(kugel(r, [1, 0.13, 0.94], 40), 0.05, 4, s), 0.02, 13, s);
    b.nimm(fladen(0.72, 2), krume, [-0.35, 0.42, -0.12], [3, 0, -3]);
    b.nimm(fladen(0.62, 5), krume, [0.55, 0.5, 0.16], [-6, 40, 9]);
    b.nimm(
      verforme(fladen(0.55, 8), (v) => {
        if (v.x > 0.12) v.x = 0.12 + 0.05 * Math.sin(v.z * 21);
      }),
      krume,
      [-0.75, 0.13, 1.25],
      [0, 25, 0],
    );
    for (let i = 0; i < 9; i++)
      b.nimm(unruhe(kugel(zwischen(z, 0.02, 0.05), [1, 0.7, 1], 6), 0.01, 20), krume, [
        zwischen(z, -0.5, 0.1),
        0.03,
        zwischen(z, 1.1, 1.5),
      ]);
    aehre(b, [1.0, 0.09, 1.25], [90, 0, 64], { lang: 0.8, farbe: '#b98d43' });
    aehre(b, [1.25, 0.09, 1.0], [90, 0, 48], { lang: 0.75, farbe: '#c79c50' });
    return { gruppe: b.fertig(), blick: [0.15, 0.8, 1] };
  },

  fermentation: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      ton = stoff('ton', { farbe: '#a9764f', farbe2: '#6b4630', doppelseitig: true });
    // Gefäß im Schnitt
    const p: P2[] = kurve(
        [
          [0, 0],
          [0.42, 0.05],
          [0.9, 0.7],
          [0.92, 1.25],
          [0.52, 1.85],
          [0.46, 2.1],
          [0.56, 2.25],
        ],
        40,
      ),
      innen = p.map(([r, y]) => [Math.max(0, r - 0.08), y + 0.06 * (1 - y / 2.25)] as P2).reverse();
    b.nimm(dreh([...p, ...innen], 60, { von: Math.PI * 0.35, bis: Math.PI * 1.75 }), ton);
    const saft: P2[] = [
      [0, 0.08],
      ...p
        .filter(([, y]) => y > 0.06 && y < 1.42)
        .map(([r, y]) => [Math.max(0, r - 0.085), Math.max(0.08, y)] as P2),
      [0, 1.42],
    ];
    b.nimm(dreh(saft, 60), stoff('glatt', { farbe: '#a8671f', rau: 0.15 }));
    b.nimm(
      unruhe(kugel(0.72, [1, 0.12, 1], 36), 0.05, 9),
      stoff('ton', { farbe: '#efe2c2', farbe2: '#cbb387', skala: 3, relief: 1.6 }),
      [0, 1.44, 0],
    );
    g.add(b.fertig());
    const n = 70,
      blasen = new THREE.InstancedMesh(
        new THREE.SphereGeometry(1, 10, 8),
        stoff('glatt', { farbe: '#f3dfae', rau: 0.1 }),
        n,
      ),
      z = zufall(4),
      o = new THREE.Object3D();
    const bahn = Array.from({ length: n }, () => ({
      w: zwischen(z, -0.9, 2.1),
      r: Math.sqrt(z()) * 0.8,
      v: zwischen(z, 0.1, 0.3),
      t: z() * 9,
      g: zwischen(z, 0.012, 0.038),
    }));
    const setze = (t: number): void => {
      bahn.forEach((q, i) => {
        const h = ((q.t + t * q.v) % 1.32) + 0.1,
          rad = Math.min(q.r, h < 0.7 ? 0.35 + h * 0.62 : 0.84 - Math.max(0, h - 1.2) * 0.9) + 0.006,
          w = Math.PI * 1.05 + Math.PI + q.w - 0.55;
        o.position.set(Math.cos(w) * rad, h, Math.sin(w) * rad);
        // Nur an der Schnittfläche vorn sichtbar
        o.scale.setScalar(q.g * (0.6 + 0.5 * h));
        o.updateMatrix();
        blasen.setMatrixAt(i, o.matrix);
      });
      blasen.instanceMatrix.needsUpdate = true;
    };
    setze(3);
    blasen.frustumCulled = false;
    g.add(blasen);
    const k = new Bau();
    aehre(k, [1.55, 0.08, 0.6], [90, 0, 40], { lang: 0.8 });
    g.add(k.fertig());
    return { gruppe: g, blick: [0.9, 0.35, 0.75], laeuft: true, takt: (_d, t) => (setze(3 + t), true) };
  },

  spindel: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      flachs = stoff('seil', { farbe: '#d8c79f', farbe2: '#a48d5e', skala: 3 });
    b.nimm(
      rohr(
        [
          [0, -1.25, 0],
          [0, 0, 0],
          [0, 1.25, 0],
        ],
        (t) => 0.035 + 0.022 * Math.sin(Math.PI * t),
      ),
      holz(),
    );
    b.nimm(
      unruhe(
        dreh(
          [
            [0.05, -0.12],
            [0.36, -0.1],
            [0.44, 0],
            [0.36, 0.1],
            [0.05, 0.12],
          ],
          40,
          { knick: 1 },
        ),
        0.012,
        6,
      ),
      stoff('stein', { farbe: '#cfc2a4', farbe2: '#a2906b' }),
      [0, -0.78, 0],
    );
    // aufgewickelter Faden
    b.nimm(
      wickel(
        [0, -0.62, 0],
        [0, 0.35, 0],
        (t) => 0.06 + 0.17 * Math.sin(Math.PI * Math.min(0.98, t * 0.95 + 0.03)),
        26,
        0.026,
        { seg: 6 },
      ),
      flachs,
    );
    b.nimm(
      wickel([0, 0.35, 0], [0, 1.18, 0], (t) => 0.056 - 0.01 * t, 4, 0.012, { seg: 5 }),
      flachs,
    );
    const s = b.fertig();
    g.add(s);
    const o = new Bau();
    o.nimm(
      rohr(
        [
          [0.03, 1.18, 0],
          [0.02, 1.7, 0],
          [0, 2.3, 0],
        ],
        0.011,
      ),
      flachs,
    );
    const z = zufall(6),
      wolle = stoff('fell', { farbe: '#e6dcc4', farbe2: '#c3b48f', skala: 2, relief: 0.7 });
    o.nimm(
      unruhe(
        verforme(kugel(0.3, [1, 1.3, 0.9], 30), (v) => {
          if (v.y < 0) {
            v.x *= 1 + v.y * 1.9;
            v.z *= 1 + v.y * 1.9;
          }
        }),
        0.06,
        6,
      ),
      wolle,
      [0, 2.72, 0],
    );
    for (let i = 0; i < 26; i++) {
      const w = z() * 6.28,
        r = zwischen(z, 0.2, 0.36);
      o.nimm(
        rohr(
          [
            [Math.cos(w) * 0.2, 2.75 + zwischen(z, -0.1, 0.3), Math.sin(w) * 0.2],
            [Math.cos(w) * r, 2.7 + zwischen(z, -0.1, 0.4), Math.sin(w) * r],
            [Math.cos(w + 0.5) * r * 1.15, 2.8 + zwischen(z, -0.3, 0.4), Math.sin(w + 0.5) * r * 1.15],
          ],
          0.007,
          { seg: 4, stuecke: 8 },
        ),
        flachs,
      );
    }
    g.add(o.fertig());
    return {
      gruppe: g,
      blick: [0.5, 0.15, 1],
      schwebt: true,
      laeuft: true,
      takt: (dt) => ((s.rotation.y += dt * 9), true),
    };
  },

  ackerbau: () => {
    const g = new THREE.Group(),
      b = new Bau();
    for (let i = 0; i < 9; i++)
      aehre(b, [-1.15 + (i % 3) * 0.12, 0.09 + (i % 3) * 0.09, -0.75 + i * 0.13], [90, 0, -78 + i * 4], {
        lang: 0.95,
        farbe: ['#c89c4b', '#b98a3d', '#d3ab5c'][i % 3]!,
      });
    b.nimm(wickel([-1.75, 0.14, -0.55], [-1.7, 0.14, 0.25], 0.1, 3, 0.02), 'seil');
    // Sichel: gebogener Holzgriff mit Klingen aus Feuerstein
    const bg: V3[] = [
      [-0.35, 0.1, 1.35],
      [0.35, 0.1, 1.5],
      [1.1, 0.1, 1.25],
      [1.6, 0.1, 0.62],
      [1.65, 0.1, -0.1],
    ];
    b.nimm(
      unruhe(
        rohr(bg, (t) => 0.1 - 0.035 * t, { seg: 14, stuecke: 60 }),
        0.008,
        8,
      ),
      holz(),
    );
    const p = linie(bg, 40);
    for (let i = 0; i < 6; i++) {
      const a = p[15 + i * 4]!,
        c = p[18 + i * 4]!,
        w = (Math.atan2(c[2] - a[2], c[0] - a[0]) * 180) / Math.PI;
      b.nimm(
        extr(
          [
            [-0.13, 0],
            [0.13, 0],
            [0.12, -0.16],
            [0.02, -0.19],
            [-0.12, -0.16],
          ],
          0.035,
          { fase: 0.012 },
        ),
        stoff('stein', { farbe: '#c9b48c', farbe2: '#8f7b56', rau: 0.25, relief: 0.4 }),
        [
          (a[0] + c[0]) / 2 - 0.05 * Math.sin((w * Math.PI) / 180) * -1,
          0.1,
          (a[2] + c[2]) / 2 - 0.05 * Math.cos((w * Math.PI) / 180),
        ],
        [90, 0, w],
      );
    }
    g.add(b.fertig());
    g.add(
      haufen(kugel(0.05, [1.7, 0.75, 0.8], 7), korn('#c4954a'), 380, 0.68, 0.3, [0.45, 0, 0.1], { seed: 4 }),
    );
    g.add(
      haufen(kugel(0.05, [1, 0.5, 1], 8), korn('#7a6a3c'), 120, 0.36, 0.12, [0.95, 0, -0.85], { seed: 8 }),
    );
    return { gruppe: g, blick: [0.1, 0.9, 1] };
  },

  goebekli: () => {
    const b = new Bau(),
      k = stoff('stein', { farbe: '#cdbb95', farbe2: '#a8936a', relief: 0.75, skala: 0.9 }),
      rel = stoff('stein', { farbe: '#d3c39d', farbe2: '#b7a479', relief: 0.16, skala: 0.7 });
    const pfeiler = (h: number): Geo =>
      unruhe(
        extr(
          [
            [-0.34, 0],
            [0.34, 0],
            [0.3, h * 0.72],
            [0.86, h * 0.75],
            [0.82, h],
            [-0.8, h * 0.985],
            [-0.84, h * 0.76],
            [-0.3, h * 0.72],
          ],
          0.3,
          { fase: 0.04 },
        ),
        0.02,
        2,
      );
    b.nimm(pfeiler(3.2), rel, [-0.45, 0, 0.1], [0, 18, 0]);
    b.nimm(pfeiler(2.9), rel, [1.15, 0, -1.15], [0, 32, 0]);
    // Fuchs im Flachrelief
    const fuchs: P2[] = linie(
      [
        [-0.5, 0.05, 0],
        [-0.3, 0.13, 0],
        [-0.27, 0.27, 0],
        [-0.19, 0.14, 0],
        [0.1, 0.17, 0],
        [0.3, 0.12, 0],
        [0.62, 0.3, 0],
        [0.72, 0.24, 0],
        [0.4, 0.02, 0],
        [0.33, -0.28, 0],
        [0.24, -0.28, 0],
        [0.18, -0.04, 0],
        [-0.08, -0.03, 0],
        [-0.13, -0.28, 0],
        [-0.22, -0.27, 0],
        [-0.24, 0, 0],
      ],
      110,
      true,
    ).map(([x, y]) => [(x - 0.1) * 0.56, y * 0.8]);
    const w = (18 * Math.PI) / 180;
    b.nimm(
      extr(fuchs, 0.1, { fase: 0.035, rund: 2 }),
      rel,
      [-0.45 + Math.sin(w) * 0.17, 1.5, 0.1 + Math.cos(w) * 0.17],
      [0, 18, 14],
    );
    // Ringmauer mit Bank
    const z = zufall(5);
    for (let lage = 0; lage < 5; lage++)
      for (let i = 0; i < 17; i++) {
        const a = -2.75 + i * 0.165 + (lage % 2) * 0.08,
          R = 2.75 - lage * 0.015;
        b.nimm(
          unruhe(kasten(0.42, 0.2, 0.36, 0.04), 0.02, 5, i + lage * 17),
          k,
          [Math.cos(a) * R + 0.2, 0.1 + lage * 0.205, Math.sin(a) * R + 0.35],
          [zwischen(z, -3, 3), (-a * 180) / Math.PI + 90, zwischen(z, -3, 3)],
        );
      }
    b.nimm(
      unruhe(zyl(2.9, 2.95, 0.08, 60), 0.02, 3),
      stoff('erde', { farbe: '#9b8157', farbe2: '#75603f' }),
      [0.15, -0.04, 0.2],
    );
    return { gruppe: b.fertig(), blick: [0.25, 0.42, 1] };
  },

  speicher: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      wand = lehm('#b9946a', '#957350'),
      v = Math.PI * 0.3,
      w = Math.PI * 1.85;
    const kreisel = (r: number, y: number, h: number, n: number): void =>
      rundumPf(n, (a) =>
        b.nimm(
          unruhe(kasten(0.24, h, 0.2, 0.05), 0.03, 6, a),
          stoff('stein', { farbe: '#9c8f7b', farbe2: '#74695a' }),
          [Math.cos(a) * r, y, Math.sin(a) * r],
          [0, a * 57, 0],
        ),
      );
    const rundumPf = (n: number, f: (a: number) => void): void => {
      for (let i = 0; i < n; i++) f((i / n) * 6.283);
    };
    kreisel(1.15, 0.24, 0.48, 9);
    kreisel(0.55, 0.24, 0.48, 5);
    // Schwebender Boden aus Hölzern und Lehm
    for (let i = 0; i < 13; i++) {
      const x = -1.3 + i * 0.217,
        l = Math.sqrt(Math.max(0.1, 1.42 ** 2 - x * x)) * 2;
      b.nimm(
        rohr(
          [
            [x, 0.55, -l / 2],
            [x, 0.55, l / 2],
          ],
          0.07,
        ),
        holz(),
      );
    }
    b.nimm(unruhe(zyl(1.42, 1.42, 0.1, 60), 0.015, 5), wand, [0, 0.68, 0]);
    b.nimm(
      unruhe(
        dreh(
          [
            [1.18, 0],
            [1.4, 0],
            [1.4, 1.35],
            [1.18, 1.35],
          ],
          60,
          { von: v, bis: w, knick: 0.5 },
        ),
        0.02,
        4,
      ),
      wand,
      [0, 0.72, 0],
    );
    // Flaches Dach aus Balken, Schilf und Lehm, vorn aufgebrochen
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [1.62, 0],
            [1.6, 0.16],
            [0, 0.2],
          ],
          60,
          { von: v + 0.15, bis: w - 0.25, knick: 0.5 },
        ),
        0.02,
        4,
      ),
      wand,
      [0, 2.1, 0],
    );
    for (let i = 0; i < 7; i++)
      b.nimm(
        rohr(
          [
            [-1.3 + i * 0.42, 2.05, -1.35],
            [-1.3 + i * 0.42, 2.05, 0.4 - Math.abs(i - 3) * 0.1],
          ],
          0.055,
        ),
        holz(),
      );
    g.add(b.fertig());
    g.add(
      haufen(kugel(0.05, [1.6, 0.8, 0.8], 6), korn('#c99c4e'), 2200, 1.1, 0.75, [0, 0.74, 0], { seed: 5 }),
    );
    return { gruppe: g, blick: [0.95, 0.5, 0.8] };
  },

  kupfer: () => {
    const b = new Bau(),
      cu = stoff('metall', {
        farbe: '#b8714a',
        farbe2: '#4d6a55',
        p: [0.35, 0, 0, 0],
        rau: 0.42,
        skala: 1.3,
      }),
      z = zufall(7);
    // Gediegenes Kupfer: knollig verästelt
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = 0.13 * Math.sqrt(i),
        h = 0.62 - r * 0.62;
      b.nimm(
        unruhe(kugel(zwischen(z, 0.2, 0.36), [1, zwischen(z, 0.7, 1.3), 1], 16), 0.07, 5, i),
        cu,
        [-0.55 + Math.cos(a) * r * 1.25, h * zwischen(z, 0.55, 1) + 0.12, -0.15 + Math.sin(a) * r],
        [i * 30, i * 50, 0],
      );
    }
    const glanz = stoff('gehaemmert', { farbe: '#c97f52', farbe2: '#8c4f31', rau: 0.28 });
    // Gehämmerte Ahle und gerollte Perlen
    b.nimm(
      rohr(
        [
          [0.45, 0.06, 1.2],
          [1.15, 0.07, 0.95],
          [1.85, 0.05, 0.75],
        ],
        (t) => 0.012 + 0.055 * Math.sin(Math.PI * Math.min(0.97, 0.04 + t * 0.94)),
        { seg: 5 },
      ),
      glanz,
    );
    for (let i = 0; i < 6; i++)
      b.nimm(
        dreh(
          [
            [0.07, -0.11],
            [0.12, -0.11],
            [0.125, 0.11],
            [0.07, 0.11],
          ],
          20,
          { knick: 0.5, bis: 6.0 },
        ),
        glanz,
        [0.85 + (i % 3) * 0.33, 0.125, -0.2 + Math.floor(i / 3) * 0.4 + (i % 2) * 0.08],
        [90, 0, i * 34],
      );
    for (let i = 0; i < 4; i++)
      b.nimm(
        unruhe(kugel(zwischen(z, 0.13, 0.24), [1.2, 0.8, 1], 18), 0.05, 8, i),
        stoff('stein', { farbe: '#2f7a5a', farbe2: '#1d5140', farbe3: '#69b18c', rau: 0.4 }),
        [-1.25 + i * 0.42, 0.14, 1.05 + (i % 2) * 0.24],
      );
    return { gruppe: b.fertig(), blick: [0.2, 0.7, 1] };
  },

  viehhaltung: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(5);
    b.nimm(
      unruhe(zyl(2.3, 2.35, 0.14, 60), 0.03, 3),
      stoff('erde', { farbe: '#8a7450', farbe2: '#65543a' }),
      [0, -0.07, 0],
    );
    tier(b, 'schaf', [-0.72, 0, 0.75], 25, { mass: 1.1 });
    tier(b, 'ziege', [0.95, 0, 0.5], 150, { mass: 1.1 });
    tier(b, 'schaf', [0.05, 0, -0.75], 160, { mass: 0.75, frisst: true });
    // Flechtzaun hinten
    const st = holz(),
      rute = stoff('rinde', { farbe: '#7f684a', farbe2: '#4b3b28' });
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI + (i / 14) * Math.PI;
      b.nimm(
        rohr(
          [
            [Math.cos(a) * 2, 0, Math.sin(a) * 2],
            [Math.cos(a) * 2, 0.95 + z() * 0.12, Math.sin(a) * 2],
          ],
          0.04,
        ),
        st,
      );
    }
    for (let j = 0; j < 9; j++) {
      const p: V3[] = [];
      for (let i = 0; i <= 56; i++) {
        const a = Math.PI + (i / 56) * Math.PI,
          r = 2 + 0.05 * Math.sin((i / 4) * Math.PI + j * Math.PI);
        p.push([Math.cos(a) * r, 0.1 + j * 0.092, Math.sin(a) * r]);
      }
      b.nimm(rohr(p, 0.035, { seg: 6, stuecke: 112 }), rute);
    }
    g.add(b.fertig());
    const o: V3[] = Array.from({ length: 260 }, () => {
      const a = z() * 6.28,
        r = Math.sqrt(z()) * 2.15;
      return [Math.cos(a) * r, 0, Math.sin(a) * r];
    });
    g.add(gras(o, 0.16, '#6d7a3a', '#a3a555', { halme: 5, breite: 0.022, seed: 3 }));
    return { gruppe: g, blick: [0.2, 0.4, 1] };
  },

  lehmziegel: () => {
    const b = new Bau(),
      m = lehm('#b48c5d', '#8f6b43'),
      z = zufall(3),
      nass = lehm('#7d5c3b', '#5f442b');
    const ziegel = (): Geo => unruhe(kasten(0.95, 0.24, 0.46, 0.035), 0.014, 5, z() * 50);
    for (let lage = 0; lage < 4; lage++)
      for (let i = 0; i < 3 - (lage > 2 ? 1 : 0); i++)
        b.nimm(
          ziegel(),
          m,
          [-1.5 + i * 0.99 + (lage % 2) * 0.45, 0.13 + lage * 0.255, -0.6 + zwischen(z, -0.02, 0.02)],
          [0, zwischen(z, -2, 2), 0],
        );
    // Form mit frischem Ziegel
    b.nimm(ziegel(), nass, [0.85, 0.125, 0.75], [0, -14, 0]);
    b.teil(
      'form',
      (q) => {
        for (const s of [-1, 1]) {
          q.nimm(kasten(1.5, 0.26, 0.07, 0.01), holz(), [0, 0, s * 0.285]);
          q.nimm(kasten(0.07, 0.26, 0.5, 0.01), holz(), [s * 0.53, 0, 0]);
        }
      },
      [0.85, 0.14, 0.75],
      [0, -14, 0],
    );
    // Fingermulden auf einem frühen, von Hand geformten Ziegel
    b.nimm(
      verforme(unruhe(kugel(0.62, [1.1, 0.27, 0.46], 40), 0.012, 5), (v) => {
        for (const s of [-1, 0, 1])
          v.y -= 0.045 * Math.exp(-(((v.x - s * 0.34) / 0.09) ** 2) - (v.z / 0.12) ** 2) * (v.y > 0 ? 1 : 0);
      }),
      m,
      [-0.85, 0.16, 0.85],
      [0, 12, 0],
    );
    const stroh = stoff('stroh', { farbe: '#c7a55a', farbe2: '#8a6c30' });
    for (let i = 0; i < 46; i++) {
      const x = zwischen(z, -0.1, 0.35),
        y = zwischen(z, 1.25, 1.65),
        a = zwischen(z, -0.6, 0.6);
      b.nimm(
        rohr(
          [
            [x - Math.cos(a) * 0.35, 0.02 + z() * 0.09, y - Math.sin(a) * 0.35],
            [x + Math.cos(a) * 0.35, 0.02 + z() * 0.09, y + Math.sin(a) * 0.35],
          ],
          0.012,
          { seg: 5, stuecke: 2 },
        ),
        stroh,
      );
    }
    return { gruppe: b.fertig(), blick: [0.35, 0.6, 1] };
  },

  kalkputz: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(4),
      kalk = stoff('stein', { farbe: '#d2c7ae', farbe2: '#b1a486' });
    // Bodenaufbau im Schnitt: Steinlage, grober Mörtel, feiner Putz, rot poliert
    for (let i = 0; i < 30; i++)
      b.nimm(
        feldstein(zwischen(z, 0.13, 0.19), i, 0.75),
        stoff('stein', { farbe: '#8e8371', farbe2: '#6b6152' }),
        [-1.35 + (i % 10) * 0.235, 0.14, -0.75 + Math.floor(i / 10) * 0.42],
      );
    b.nimm(
      unruhe(kasten(2.5, 0.24, 1.35, 0.04), 0.03, 5),
      stoff('beton', { farbe: '#b3a88f', farbe2: '#8d826b', relief: 1.4 }),
      [-0.3, 0.37, -0.35],
    );
    b.nimm(
      unruhe(
        extr(
          [
            [-1.25, -0.66],
            [0.95, -0.66],
            [1.02, -0.3],
            [0.72, 0.1],
            [0.85, 0.5],
            [0.4, 0.64],
            [-1.25, 0.66],
          ],
          0.09,
          { fase: 0.012 },
        ),
        0.006,
        5,
      ),
      stoff('glatt', { farbe: '#efe8d8', rau: 0.45 }),
      [-0.3, 0.535, -0.35],
      [-90, 0, 0],
    );
    b.nimm(
      extr(
        [
          [-1.25, -0.64],
          [0.4, -0.64],
          [0.55, -0.2],
          [0.2, 0.3],
          [0.28, 0.62],
          [-1.25, 0.64],
        ],
        0.02,
        { fase: 0.004 },
      ),
      stoff('glatt', { farbe: '#a5412c', rau: 0.2 }),
      [-0.3, 0.59, -0.35],
      [-90, 0, 0],
    );
    b.nimm(
      unruhe(kugel(0.2, [1.25, 0.6, 0.9], 24), 0.01, 4),
      stoff('stein', { farbe: '#4b4a49', farbe2: '#36363a', rau: 0.3, relief: 0.2 }),
      [-0.35, 0.72, -0.25],
    );
    for (let i = 0; i < 4; i++)
      b.nimm(feldstein(zwischen(z, 0.17, 0.27), i + 70, 0.8), kalk, [
        -1.3 + i * 0.4,
        0.17,
        0.95 + (i % 2) * 0.2,
      ]);
    g.add(b.fertig());
    g.add(
      haufen(
        kugel(0.03, [1, 0.8, 1], 5),
        stoff('glatt', { farbe: '#f1ece0', rau: 1 }),
        420,
        0.52,
        0.3,
        [0.85, 0, 0.95],
        { seed: 9, mass: [0.4, 1.4] },
      ),
    );
    return { gruppe: g, blick: [0.3, 0.7, 1] };
  },

  reis: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(6),
      halm = stoff('stroh', { farbe: '#a7a04e', farbe2: '#6e6a2c' }),
      rispe = korn('#d2ae56');
    // Büschel mit überhängenden Rispen
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28 + z() * 0.4,
        r = zwischen(z, 0.45, 0.85),
        h = zwischen(z, 1.9, 2.3),
        sp: V3 = [Math.cos(a) * r, h, Math.sin(a) * r],
        e: V3 = [Math.cos(a) * (r + 0.62), h - 0.62, Math.sin(a) * (r + 0.62)];
      b.nimm(
        rohr(
          [
            [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
            [Math.cos(a) * r * 0.5, h * 0.6, Math.sin(a) * r * 0.5],
            sp,
            e,
          ],
          (t) => 0.024 - 0.015 * t,
          { seg: 6 },
        ),
        halm,
      );
      const p = linie(
        [sp, [(sp[0] + e[0]) / 2 + Math.cos(a) * 0.08, h - 0.12, (sp[2] + e[2]) / 2 + Math.sin(a) * 0.08], e],
        26,
      );
      p.forEach((q, k) => {
        for (let s = 0; s < 2; s++)
          b.nimm(
            kugel(0.036, [0.8, 1.9, 0.8], 6),
            rispe,
            [q[0] + zwischen(z, -0.05, 0.05), q[1] - 0.05 - z() * 0.05, q[2] + zwischen(z, -0.05, 0.05)],
            [zwischen(z, -20, 20), k * 40, zwischen(z, -20, 20)],
          );
      });
      const w = a + 0.35;
      b.nimm(
        tuch(
          0.1,
          1.4,
          (u, v) => {
            const t = v * 1.4,
              k = 0.1 + t * 0.5;
            return [
              Math.cos(w) * k + (u - 0.5) * 0.09 * (1 - v) * -Math.sin(w),
              0.1 + 1.75 * Math.sin(v * 1.9) * 0.92,
              Math.sin(w) * k + (u - 0.5) * 0.09 * (1 - v) * Math.cos(w),
            ];
          },
          2,
          14,
        ),
        stoff('laub', { farbe: '#8a9440', farbe2: '#5f6b2b', doppelseitig: true }),
      );
    }
    b.nimm(wickel([0, 0.5, 0], [0, 0.62, 0], 0.27, 3, 0.022), 'seil');
    b.nimm(unruhe(kugel(0.42, [1, 0.35, 1], 24), 0.05, 5), lehm('#5b4a35', '#3f3425'), [0, 0.02, 0]);
    g.add(b.fertig());
    g.add(
      haufen(kugel(0.042, [1.9, 0.75, 0.75], 6), korn('#eee6d0'), 420, 0.52, 0.22, [1.35, 0, 0.85], {
        seed: 3,
      }),
    );
    g.add(
      haufen(kugel(0.045, [1.9, 0.75, 0.75], 6), korn('#b98f45'), 300, 0.42, 0.17, [0.35, 0, 1.45], {
        seed: 4,
      }),
    );
    return { gruppe: g, blick: [0.25, 0.4, 1] };
  },

  mais: () => {
    const b = new Bau();
    // Vom Wildgras zum Kolben: vier Stufen
    const kolben = (x: number, l: number, r: number, reihen: number, farben: string[]): void => {
      b.teil(
        'kolben',
        (q) => {
          const k = Math.round(l / 0.085);
          q.nimm(
            dreh(
              kurve(
                [
                  [0, 0],
                  [r * 0.8, 0.02],
                  [r * 0.92, l * 0.3],
                  [r * 0.7, l * 0.8],
                  [0, l],
                ],
                24,
              ),
              24,
            ),
            stoff('glatt', { farbe: '#d9c48c', rau: 0.8 }),
          );
          for (let i = 0; i < reihen; i++)
            for (let j = 0; j < k; j++) {
              const v = (j + 0.5) / k,
                w = (i / reihen) * 6.283,
                R = r * (0.93 - 0.42 * v ** 3.2) * (v < 0.08 ? 0.85 : 1),
                breit = (R * Math.PI) / reihen;
              q.nimm(
                kugel(1, [breit * 1.03, 0.045, 0.05], 8),
                korn(farben[(i * 7 + j * 3 + ((i * j) % 5)) % farben.length]!),
                [Math.cos(w) * R, v * l, Math.sin(w) * R],
                [0, (-w * 180) / Math.PI + 90, 0],
              );
            }
          q.nimm(
            rohr(
              [
                [0, -0.22, 0],
                [0, 0.03, 0],
              ],
              r * 0.34,
            ),
            stoff('stroh', { farbe: '#a99556' }),
          );
        },
        [x, r + 0.02, 0.25],
        [90, 0, 0],
      );
    };
    // Teosinte: eine Reihe harter Kapseln
    b.teil(
      'teosinte',
      (q) => {
        for (let i = 0; i < 9; i++)
          q.nimm(
            extr(
              [
                [-0.05, 0],
                [0.05, 0.015],
                [0.04, 0.12],
                [-0.04, 0.1],
              ],
              0.07,
              { fase: 0.02 },
            ),
            stoff('glatt', { farbe: i % 2 ? '#5c4226' : '#7a5b35', rau: 0.35 }),
            [(i % 2 ? 1 : -1) * 0.018, i * 0.105, 0],
            [0, 0, i % 2 ? 10 : -10],
          );
        q.nimm(
          rohr(
            [
              [0, -0.5, 0],
              [0, 0, 0],
            ],
            0.014,
          ),
          stoff('stroh', { farbe: '#8c8a45' }),
        );
      },
      [-1.75, 0.05, -0.2],
      [90, 0, 0],
    );
    kolben(-1.15, 0.55, 0.13, 8, ['#a5522c', '#8c3f22', '#b9713a']);
    kolben(-0.4, 1.05, 0.21, 10, ['#d9b04a', '#c79433', '#8f3b24', '#e3c36a']);
    kolben(0.6, 1.75, 0.31, 14, ['#e8bd45', '#dca92f', '#f0cc62']);
    // Hüllblätter am großen Kolben
    for (const s of [-1, 1])
      b.nimm(
        tuch(
          0.5,
          1.6,
          (u, v) => [
            0.6 +
              s * (0.2 + 0.42 * Math.sin(v * 1.6)) +
              (u - 0.5) * 0.36 * Math.sin(Math.PI * Math.min(0.99, v * 0.9 + 0.1)),
            0.05 + 0.24 * Math.sin(v * 2.6) * (1 - Math.abs(u - 0.5)),
            0.2 + v * 1.25,
          ],
          8,
          20,
        ),
        stoff('laub', { farbe: '#b9b06a', farbe2: '#8c8443', doppelseitig: true }),
      );
    return { gruppe: b.fertig(), blick: [0.05, 1, 0.75] };
  },

  kartoffel: () => {
    const b = new Bau(),
      z = zufall(8);
    const f = [
      ['#c9a468', '#94723c'],
      ['#8c3f46', '#5e2831'],
      ['#4a3a5a', '#2e2440'],
      ['#d0b37a', '#9c7c47'],
      ['#a5553f', '#6d3428'],
    ];
    const knolle = (r: number, s: number, m: V3): Geo =>
      verforme(unruhe(kugel(r, m, 30), r * 0.14, 2.6 / r, s), (v) => {
        for (let i = 0; i < 5; i++) {
          const w = i * 2.1 + s,
            c = new THREE.Vector3(Math.cos(w) * r, Math.sin(i * 1.3 + s) * r * 0.7, Math.sin(w) * r);
          const d = v.distanceTo(c);
          if (d < r * 0.4) v.multiplyScalar(1 - 0.1 * Math.exp(-((d / (r * 0.13)) ** 2)));
        }
      });
    [
      [-0.9, -0.3, 0.42],
      [0.05, -0.5, 0.48],
      [0.95, -0.25, 0.4],
      [-0.35, 0.35, 0.36],
      [0.55, 0.45, 0.33],
      [0.1, -0.08, 0.35],
    ].forEach(([x, zz, r], i) => {
      const [a, c] = f[i % 5]!;
      b.nimm(
        knolle(r!, i + 2, [1.25, 0.85, 0.95]),
        stoff('ton', { farbe: a!, farbe2: c!, relief: 0.6, skala: 1.4 }),
        [x!, i === 5 ? 0.92 : r! * 0.82, zz!],
        [0, i * 50, zwischen(z, -12, 12)],
      );
    });
    // Aufgeschnitten und als Chuño gefriergetrocknet
    b.nimm(
      verforme(knolle(0.4, 9, [1.2, 0.85, 0.95]), (v) => {
        v.z = Math.min(v.z, 0);
      }),
      stoff('ton', { farbe: '#c9a468', farbe2: '#94723c' }),
      [-1.35, 0.3, 0.75],
      [-28, 20, 0],
    );
    b.nimm(
      extr(
        kreis(0.37, 40).map(([x, y]) => [x * 1.2, y * 0.84]),
        0.012,
        { fase: 0.004 },
      ),
      stoff('glatt', { farbe: '#efdfa9', rau: 0.6 }),
      [-1.35 + 0.0, 0.303, 0.752],
      [-28, 20, 0],
    );
    for (let i = 0; i < 9; i++)
      b.nimm(
        unruhe(kugel(zwischen(z, 0.1, 0.15), [1.2, 0.75, 1], 16), 0.05, 9, i),
        stoff('stein', { farbe: '#3a322c', farbe2: '#201b18', relief: 1.2 }),
        [0.75 + (i % 3) * 0.27, 0.11, 1.1 + Math.floor(i / 3) * 0.22],
      );
    return { gruppe: b.fertig(), blick: [0.1, 0.75, 1] };
  },

  kuk: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(4),
      erde = stoff('erde', { farbe: '#5a4632', farbe2: '#3d2f21' });
    // Beete mit Gräben dazwischen
    b.nimm(
      unruhe(
        tuch(
          3.6,
          2.8,
          (u, v) => {
            const x = (u - 0.5) * 3.6,
              y = (v - 0.5) * 2.8,
              h =
                Math.min(1, Math.max(0, (0.5 - Math.abs(((x + 1.8) % 1.2) - 0.6)) / 0.16)) *
                Math.min(1, Math.max(0, (0.6 - Math.abs(((y + 1.4) % 1.4) - 0.7)) / 0.16));
            return [x, 0.42 + 0.3 * h + 0.05 * h * Math.cos(x * 5) * Math.cos(y * 4.4), -y];
          },
          120,
          90,
        ),
        0.02,
        6,
      ),
      erde,
    );
    b.nimm(quader(3.6, 0.42, 2.8), erde, [0, 0.21, 0]);
    b.nimm(
      quader(3.56, 0.02, 2.76, 'y'),
      stoff('wasser', { farbe: '#3f5a5a', farbe2: '#24383a' }),
      [0, 0.5, 0],
    );
    const blatt = stoff('laub', { farbe: '#5f8a3f', farbe2: '#3b5f2a', doppelseitig: true });
    const taro = (x: number, zz: number, m: number): void => {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + z(),
          l = m * zwischen(z, 0.55, 0.85),
          sp: V3 = [x + Math.cos(a) * l * 0.55, 0.74 + l, zz + Math.sin(a) * l * 0.55];
        b.nimm(
          rohr(
            [[x, 0.72, zz], [x + Math.cos(a) * l * 0.2, 0.74 + l * 0.65, zz + Math.sin(a) * l * 0.2], sp],
            0.016 * m,
          ),
          stoff('laub', { farbe: '#7c9a52', farbe2: '#5d7a3b' }),
        );
        // herzförmiges Blatt
        b.teil(
          'blatt',
          (q) =>
            q.nimm(
              tuch(
                0.5,
                0.6,
                (u, v) => {
                  const s = (u - 0.5) * 2,
                    w = Math.sin(Math.PI * Math.min(1, v * 0.78 + 0.22)) ** 0.8 * 0.3;
                  return [
                    s * w * m,
                    0.1 * m * (Math.abs(s) * 0.7 - v * v * 0.9),
                    (v * 0.62 - 0.16 + (1 - v) * 0.1 * Math.abs(s) * -1) * m,
                  ];
                },
                10,
                12,
              ),
              blatt,
            ),
          sp,
          [0, 90 - (a * 180) / Math.PI, 0],
        );
      }
      b.nimm(
        unruhe(kugel(0.12 * m, [1, 1.1, 1], 14), 0.02, 9),
        stoff('rinde', { farbe: '#6b5038', farbe2: '#3e2d1e' }),
        [x, 0.73, zz],
      );
    };
    for (const [x, y, m] of [
      [-1.2, -0.7, 0.9],
      [0, -0.7, 1.05],
      [1.2, -0.7, 0.85],
      [-1.2, 0.7, 0.8],
      [0, 0.7, 0.7],
      [1.2, 0.7, 0.95],
    ] as const)
      taro(x, y, m);
    b.nimm(
      rohr(
        [
          [1.05, 0.45, 1.5],
          [1.55, 1.3, 1.25],
          [2.0, 2.1, 1.0],
        ],
        (t) => 0.035 + 0.012 * Math.sin(t * 9),
      ),
      holz(),
    );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.45, 0.65, 1] };
  },

  bohrer: () => {
    const g = new THREE.Group(),
      b = new Bau();
    b.nimm(unruhe(kasten(1.9, 0.18, 0.8, 0.03), 0.01, 5), holz(), [0, 0.09, 0]);
    b.nimm(
      kugel(0.17, [1, 0.85, 1]),
      stoff('stein', { farbe: '#b2452c', farbe2: '#7d2a1b', rau: 0.25 }),
      [0, 0.3, 0],
    );
    for (const x of [-0.62, 0.55, 0.75])
      b.nimm(
        kugel(0.13, [1, 0.8, 1]),
        stoff('stein', { farbe: x > 0.6 ? '#3e6c75' : '#b85a34', farbe2: '#7d3a22', rau: 0.25 }),
        [x, 0.28, 0.1],
      );
    b.nimm(
      unruhe(kugel(0.24, [1.15, 0.6, 0.85]), 0.02, 5),
      stoff('stein', { farbe: '#77716a', farbe2: '#565049' }),
      [0, 2.42, 0],
    );
    g.add(b.fertig());
    const s = new Bau();
    s.nimm(
      rohr(
        [
          [0, 0.62, 0],
          [0, 2.36, 0],
        ],
        0.065,
      ),
      stoff('holz', { farbe: '#b08a5a', farbe2: '#74522f' }),
    );
    s.nimm(
      dreh(
        [
          [0, 0.38],
          [0.045, 0.52],
          [0.05, 0.7],
          [0, 0.72],
        ],
        5,
        { knick: 0.3 },
      ),
      stoff('stein', { farbe: '#c9c2b2', farbe2: '#8f887a', rau: 0.3 }),
    );
    s.nimm(wickel([0, 0.58, 0], [0, 0.74, 0], 0.07, 5, 0.013), 'seil');
    const stab = s.fertig(),
      bg = new Bau();
    bg.nimm(
      rohr(
        [
          [-1.45, 0, 0.25],
          [-0.7, 0, 0.52],
          [0.5, 0, 0.5],
          [1.45, 0, 0.12],
        ],
        (t) => 0.05 - 0.012 * t,
      ),
      holz(),
    );
    bg.nimm(
      rohr(
        [
          [-1.4, 0, 0.24],
          [-0.5, 0.0, 0.1],
          [-0.02, 0.02, 0.085],
          [0.085, 0.05, 0],
          [0, 0.07, -0.085],
          [-0.085, 0.09, 0],
          [0, 0.1, 0.085],
          [0.5, 0.08, 0.12],
          [1.42, 0, 0.12],
        ],
        0.016,
        { seg: 6, stuecke: 90 },
      ),
      'seil',
    );
    const bogen = bg.fertig();
    bogen.position.y = 1.45;
    g.add(stab, bogen);
    const setze = (t: number): void => {
      const x = Math.sin(t * 5) * 0.72;
      bogen.position.x = x;
      stab.rotation.y = x / 0.075;
    };
    setze(0.1);
    return { gruppe: g, blick: [0.5, 0.5, 1], laeuft: true, takt: (_d, t) => (setze(t), true) };
  },

  siegel: () => {
    const b = new Bau(),
      ton = stoff('ton', { farbe: '#b08a62', farbe2: '#8a6644', relief: 0.8 }),
      stein = stoff('stein', { farbe: '#4f5a55', farbe2: '#35403c', rau: 0.3, relief: 0.3 });
    // Stempelsiegel, umgedreht, und Tonklumpen mit Abdruck
    b.nimm(
      verforme(kugel(0.46, [1, 0.42, 1], 40), (v) => {
        v.y = Math.max(v.y, -0.1);
      }),
      stein,
      [-1.05, 0.24, 0.5],
    );
    b.nimm(ring(0.13, 0.05, 24, 10), stein, [-1.05, 0.44, 0.5], [0, 30, 0]);
    b.nimm(
      verforme(unruhe(kugel(0.78, [1.15, 0.45, 0.95], 44), 0.03, 4), (v) => {
        v.y = Math.min(v.y, 0.24);
      }),
      ton,
      [0.3, 0.26, 0.1],
    );
    const R: V3 = [0.3, 0.5, 0.12];
    const abdruck = stoff('ton', { farbe: '#8d6a48', farbe2: '#6d4e33', relief: 0.5 });
    b.nimm(zyl(0.42, 0.42, 0.04, 48), abdruck, [R[0], R[1] - 0.012, R[2]]);
    b.nimm(ring(0.42, 0.05, 48, 12), ton, R, [90, 0, 0], [1, 1, 1]);
    for (let i = 0; i < 4; i++)
      b.nimm(
        rohr(
          [
            [-0.34, 0, 0],
            [0.34, 0, 0],
          ],
          0.034,
        ),
        ton,
        [R[0], R[1] + 0.012, R[2]],
        [0, i * 45, 0],
      );
    for (let i = 0; i < 8; i++)
      b.nimm(kugel(0.04), ton, [
        R[0] + Math.cos(i * 0.785 + 0.39) * 0.27,
        R[1] + 0.012,
        R[2] + Math.sin(i * 0.785 + 0.39) * 0.27,
      ]);
    b.nimm(
      rohr(
        [
          [-0.65, 0.05, -0.55],
          [-0.25, 0.22, -0.15],
          [0.3, 0.3, 0.05],
          [0.85, 0.2, 0.2],
          [1.5, 0.04, -0.1],
        ],
        0.03,
      ),
      'seil',
    );
    // Zählmarken: Kegel, Kugel, Scheibe, Zylinder
    const m = stoff('ton', { farbe: '#c4a074', farbe2: '#96724a' });
    for (let i = 0; i < 4; i++) {
      b.nimm(
        dreh(
          [
            [0, 0],
            [0.13, 0.01],
            [0.02, 0.27],
            [0, 0.28],
          ],
          24,
        ),
        m,
        [-0.35 + i * 0.36, 0, 1.05 + (i % 2) * 0.1],
      );
      b.nimm(kugel(0.12), m, [-0.2 + i * 0.36, 0.12, 1.42]);
    }
    for (let i = 0; i < 3; i++) b.nimm(zyl(0.16, 0.16, 0.07, 28), m, [1.3, 0.04, 0.55 + i * 0.38], [0, 0, 0]);
    return { gruppe: b.fertig(), blick: [0.1, 0.85, 1] };
  },

  webstuhl: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      W = 1.15,
      H = 3,
      n = 44;
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [s * W, 0, 0.55],
            [s * W, H + 0.12, -0.35],
          ],
          0.07,
        ),
        h,
      );
      b.nimm(
        rohr(
          [
            [s * W, 1.62, 0.1],
            [s * W, 1.7, 0.62],
          ],
          0.045,
        ),
        h,
      );
    }
    b.nimm(
      rohr(
        [
          [-W - 0.25, H - 0.08, -0.33],
          [W + 0.25, H - 0.08, -0.33],
        ],
        0.085,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [-W - 0.05, 0.72, 0.36],
          [W + 0.05, 0.72, 0.36],
        ],
        0.05,
      ),
      h,
    );
    // fertiges Gewebe hängt oben
    b.nimm(
      tuch(
        2,
        1,
        (u, v) => [(u - 0.5) * 1.72, H - 0.12 - (1 - v) * 0.86, -0.26 + ((1 - v) * 0.24 * 0.86) / 0.9],
        20,
        10,
      ),
      stoff('gewebe', { farbe: '#d9c9a4', farbe2: '#a5512f', p: [0.7, 0, 0, 0], doppelseitig: true }),
    );
    g.add(b.fertig());
    const stab = new Bau();
    stab.nimm(
      rohr(
        [
          [-W - 0.12, 0, 0],
          [W + 0.12, 0, 0],
        ],
        0.04,
      ),
      h,
    );
    const litze = stab.fertig(),
      faden = stoff('seil', { farbe: '#d8c9a5', farbe2: '#a8956a' }),
      vorn = new Faeden(n, 0.009, faden),
      hinten = new Faeden(n * 2, 0.009, faden),
      schlinge = new Faeden(n, 0.005, faden);
    const gew = stoff('ton', { farbe: '#a77750', farbe2: '#6e4a31' }),
      gb = new Bau();
    for (let i = 0; i < 11; i++)
      for (const s of [0, 1])
        gb.nimm(
          unruhe(
            dreh(
              [
                [0, -0.16],
                [0.1, -0.15],
                [0.12, 0],
                [0.05, 0.17],
                [0, 0.18],
              ],
              16,
            ),
            0.01,
            6,
            i,
          ),
          gew,
          [-0.8 + i * 0.16, 0.36, s ? 0.12 : 0.56],
        );
    g.add(litze, vorn.netz, hinten.netz, schlinge.netz, gb.fertig());
    const stelle = (q: number): void => {
      litze.position.set(0, 1.66, 0.14 + q * 0.42);
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1) - 0.5) * 1.68,
          o: V3 = [x, H - 0.98, -0.04];
        vorn.setze(i, o, [x, 0.52, 0.56]);
        // Der hintere Faden läuft durch die Schlinge am Stab und wird mit ihm nach vorn gezogen
        const k: V3 = [x + 0.016, 1.66, 0.06 + q * 0.44 - 0.02],
          d: V3 = [x + 0.016, 0.52, 0.12];
        hinten.setze(i * 2, [o[0] + 0.016, o[1], o[2]], k);
        hinten.setze(i * 2 + 1, k, d);
        schlinge.setze(i, k, [x + 0.016, 1.66, 0.14 + q * 0.42]);
      }
    };
    stelle(0.7);
    return { gruppe: g, blick: [0.75, 0.3, 1], regler: { name: 'Fach wechseln', wert: 0.7, stelle } };
  },

  toepferofen: () => {
    const b = new Bau(),
      m = lehm('#a8714b', '#7d4f33'),
      v = Math.PI * 0.28,
      w = Math.PI * 1.72;
    const p: P2[] = kurve(
        [
          [1.35, 0],
          [1.38, 0.9],
          [1.3, 1.7],
          [0.95, 2.35],
          [0.42, 2.68],
        ],
        30,
      ),
      innen = p.map(([r, y]) => [Math.max(0.28, r - 0.17), y - (y > 2 ? 0.1 : 0)] as P2).reverse();
    b.nimm(unruhe(dreh([...p, ...innen], 72, { von: v, bis: w, knick: 0.6 }), 0.02, 4), m);
    // Lochtenne auf Mittelstütze
    b.nimm(
      extr(kreis(1.2, 60), 0.14, {
        loecher: [...rundeLoecher(6, 0.5), ...rundeLoecher(11, 0.92)],
        fase: 0.015,
      }),
      m,
      [0, 1.0, 0],
      [90, 0, 0],
    );
    b.nimm(unruhe(zyl(0.32, 0.26, 0.95, 24), 0.02, 4), m, [0, 0.48, 0]);
    b.nimm(unruhe(zyl(1.75, 1.8, 0.1, 60), 0.02, 3), lehm('#7a5f43', '#5b4630'), [0, -0.03, 0]);
    // Ware
    const krug = (h: number): Geo =>
      gefaess(
        kurve([
          [0, 0],
          [h * 0.22, 0.01],
          [h * 0.4, h * 0.42],
          [h * 0.3, h * 0.78],
          [h * 0.2, h * 0.88],
          [h * 0.26, h],
        ]),
        0.03,
        36,
      );
    [
      [0.35, 0.35, 0.72],
      [-0.45, 0.4, 0.62],
      [0.05, -0.45, 0.8],
      [0.72, -0.3, 0.52],
      [-0.72, -0.25, 0.5],
    ].forEach(([x, z, h], i) =>
      b.nimm(
        krug(h!),
        stoff('ton', {
          farbe: ['#c98a58', '#b9764a', '#d09a68'][i % 3]!,
          farbe2: '#7d4a30',
          glut: '#ff5a1c',
          glutstaerke: 0.22,
        }),
        [x!, 1.07, z!],
      ),
    );
    const zz = zufall(3);
    for (let i = 0; i < 12; i++)
      b.nimm(
        rohr(
          [
            [zwischen(zz, 0.5, 1.7), 0.08 + z8(i), zwischen(zz, -0.35, 0.45)],
            [zwischen(zz, 0.5, 0.95), 0.12 + z8(i), zwischen(zz, -0.6, 0.6)],
          ],
          0.06,
        ),
        stoff('rinde', { farbe: '#4a392b', farbe2: '#241b14' }),
      );
    for (const [x, z, h] of [
      [0.6, 0.25, 0.75],
      [0.62, -0.3, 0.7],
      [-0.4, 0.55, 0.65],
      [-0.35, -0.55, 0.65],
      [0.15, 0.72, 0.6],
    ] as const)
      b.dazu(flamme(h, 0.2, 4, x * 10), [x, 0.12, z]);
    const l = new THREE.PointLight('#ff8636', 5, 0, 1.6);
    b.dazu(l, [0.6, 0.55, 0]);
    return {
      gruppe: b.fertig(),
      blick: [1, 0.3, 0.12],
      laeuft: true,
      takt: (_d, t) => ((l.intensity = 5 + Math.sin(t * 9) * 0.5 + Math.sin(t * 23) * 0.3), true),
    };
  },

  bewaesserung: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(5),
      erde = stoff('erde', { farbe: '#a58858', farbe2: '#7f6640' }),
      wasser = stoff('wasser', { farbe: '#4f7f86', farbe2: '#2c5259' });
    // Block Land: links der Fluss, dann Damm, Hauptgraben, Felder mit Stichgräben
    const h = (x: number, y: number): number => {
      const fluss = -0.4 * (1 - st(-2.05, -1.65, x)),
        damm = 0.2 * Math.exp(-(((x + 1.35) / 0.17) ** 2)) * (Math.abs(y - 0.1) < 0.13 ? 0.05 : 1);
      const haupt = x > -1.2 && x < 2.3 ? -0.2 * Math.exp(-(((y - 0.1) / 0.09) ** 4)) : 0,
        stich =
          x > -0.7
            ? -0.14 *
              Math.exp(-(((((x + 0.7) % 1.0) - 0.5) / 0.07) ** 4)) *
              (Math.abs(y - 0.1) > 0.08 ? 1 : 0)
            : 0;
      return fluss + damm + (x > -1.25 ? haupt + stich * (Math.abs(y) < 1.35 ? 1 : 0) : 0);
    };
    const st = (a: number, c: number, x: number): number => {
      const t = Math.min(1, Math.max(0, (x - a) / (c - a)));
      return t * t * (3 - 2 * t);
    };
    b.nimm(
      unruhe(
        tuch(
          4.6,
          3,
          (u, v) => {
            const x = (u - 0.5) * 4.6,
              y = (v - 0.5) * 3;
            return [x, 0.6 + h(x, y), -y];
          },
          190,
          130,
        ),
        0.012,
        7,
      ),
      erde,
    );
    for (const s of [-1, 1]) {
      b.nimm(
        tuch(
          4.6,
          0.6,
          (u, v) => {
            const x = (u - 0.5) * 4.6 * s;
            return [x, (0.6 + h(x, -1.5 * s)) * v, 1.5 * s];
          },
          120,
          2,
        ),
        erde,
      );
      b.nimm(
        tuch(
          3,
          0.6,
          (u, v) => {
            const y = (u - 0.5) * 3 * s;
            return [2.3 * s, (0.6 + h(2.3 * s, y)) * v, -y];
          },
          90,
          2,
        ),
        erde,
      );
    }
    b.nimm(quader(0.72, 0.02, 3, 'y'), wasser, [-1.95, 0.44, 0]);
    b.nimm(quader(3.75, 0.02, 0.17, 'y'), wasser, [0.42, 0.485, -0.1]);
    for (let i = 0; i < 3; i++) b.nimm(quader(0.11, 0.02, 2.62, 'y'), wasser, [-0.2 + i, 0.51, 0]);
    // Schieber am Einlass
    b.nimm(kasten(0.05, 0.42, 0.34, 0.01), holz(), [-1.33, 0.82, -0.1]);
    for (const s of [-1, 1]) b.nimm(quader(0.09, 0.56, 0.07), holz(), [-1.33, 0.75, -0.1 + s * 0.2]);
    g.add(b.fertig());
    const o: V3[] = [];
    for (let i = 0; i < 1500; i++) {
      const x = zwischen(z, -1.05, 2.22),
        y = zwischen(z, -1.42, 1.42);
      if (Math.abs(y - 0.1) < 0.17 || (x > -0.7 && Math.abs(((x + 0.7) % 1) - 0.5) < 0.11)) continue;
      o.push([Math.round(x / 0.085) * 0.085, 0.6, -y]);
    }
    g.add(gras(o, 0.27, '#5f7a34', '#b3a24d', { halme: 4, breite: 0.018, seed: 4 }));
    return { gruppe: g, blick: [0.1, 0.7, 1] };
  },

  kaese: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      ton = stoff('ton', { farbe: '#a87350', farbe2: '#6d4732', relief: 1.2 }),
      loch = stoff('glatt', { farbe: '#1c120c' }),
      bruch = stoff('glatt', { farbe: '#f0e7cc', rau: 0.6 }),
      z = zufall(5);
    const R = (y: number): number => 0.5 + 0.42 * Math.pow(Math.min(1, y / 1.0), 0.7);
    b.nimm(
      unruhe(
        gefaess(
          kurve([
            [0, 0],
            [0.45, 0.01],
            [R(0.3), 0.3],
            [R(0.7), 0.7],
            [R(1), 1],
          ]),
          0.06,
          60,
        ),
        0.014,
        5,
      ),
      ton,
      [0, 0.55, 0],
    );
    // Löcher in Reihen
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 26; i++) {
        const y = 0.16 + j * 0.14,
          w = (i + (j % 2) * 0.5) * (6.283 / 26);
        b.nimm(
          kugel(0.026, [1, 1, 0.45], 8),
          loch,
          [Math.cos(w) * (R(y) + 0.004), 0.55 + y, Math.sin(w) * (R(y) + 0.004)],
          [0, 90 - (w * 180) / Math.PI, 0],
        );
      }
    for (let i = 0; i < 80; i++) {
      const r = Math.sqrt(z()) * 0.76,
        a = z() * 6.28;
      b.nimm(unruhe(kugel(zwischen(z, 0.07, 0.13), [1, 0.8, 1], 8), 0.03, 9, i), bruch, [
        Math.cos(a) * r,
        1.38 + 0.14 * (1 - r) + z() * 0.06,
        Math.sin(a) * r,
      ]);
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      b.nimm(
        rohr(
          [
            [Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95],
            [Math.cos(a) * 0.55, 0.66, Math.sin(a) * 0.55],
          ],
          0.05,
        ),
        holz(),
      );
    }
    b.nimm(ring(0.6, 0.045, 40, 10), holz(), [0, 0.6, 0], [90, 0, 0]);
    b.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.42, 0.01],
          [0.58, 0.12],
          [0.62, 0.26],
        ]),
        0.05,
        50,
      ),
      ton,
      [0, 0, 0],
    );
    b.nimm(zyl(0.55, 0.55, 0.02, 40), stoff('glatt', { farbe: '#e9ecd8', rau: 0.15 }), [0, 0.2, 0]);
    // Reifer Laib, angeschnitten
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.5, 0.01],
            [0.55, 0.1],
            [0.55, 0.26],
            [0.49, 0.34],
            [0, 0.35],
          ],
          50,
          { von: 0.5, bis: 5.9, knick: 0.7 },
        ),
        0.008,
        7,
      ),
      stoff('ton', { farbe: '#d8b873', farbe2: '#a98343', skala: 1.6 }),
      [1.55, 0, 0.55],
    );
    b.nimm(
      dreh(
        [
          [0, 0.01],
          [0.54, 0.02],
          [0.54, 0.33],
          [0, 0.34],
        ],
        40,
        { von: 0.52, bis: 5.88 },
      ),
      stoff('glatt', { farbe: '#efdca2', rau: 0.6 }),
      [1.55, 0, 0.55],
      [0, 0, 0],
      0.985,
    );
    const tropfen = Array.from({ length: 5 }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 8, 6),
        stoff('glatt', { farbe: '#eef0de', rau: 0.1 }),
      );
      m.userData.t = i / 5;
      const a = i * 2.3;
      m.position.set(Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3);
      g.add(m);
      return m;
    });
    g.add(b.fertig());
    return {
      gruppe: g,
      blick: [0.35, 0.4, 1],
      laeuft: true,
      takt: (_d, t) => {
        for (const m of tropfen) {
          const q = (t * 0.9 + (m.userData.t as number)) % 1;
          m.position.y = 0.54 - 0.33 * q * q;
        }
        return true;
      },
    };
  },

  brunnen: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      eiche = stoff('holz', { farbe: '#7c6143', farbe2: '#4a3722', relief: 2 }),
      erde = stoff('erde', { farbe: '#6d553a', farbe2: '#4b3926' }),
      tief = stoff('erde', { farbe: '#8a7350', farbe2: '#6a5738' }),
      z = zufall(6);
    // Verkämmter Bohlenkasten
    const B = 0.95,
      lagen = 13,
      hh = 0.235;
    for (let i = 0; i < lagen; i++) {
      const y = 0.12 + i * hh;
      for (const s of [-1, 1]) {
        b.nimm(
          unruhe(kasten(B + 0.42, hh * 0.96, 0.13, 0.012), 0.008, 6, i),
          eiche,
          [0, y, s * B * 0.5],
          [zwischen(z, -0.6, 0.6), 0, zwischen(z, -0.5, 0.5)],
        );
        b.nimm(
          unruhe(kasten(0.13, hh * 0.96, B + 0.42, 0.012), 0.008, 6, i + 40),
          eiche,
          [s * B * 0.5, y + hh * 0.5, 0],
          [zwischen(z, -0.5, 0.5), 0, 0],
        );
      }
    }
    b.nimm(
      quader(B - 0.12, 0.02, B - 0.12, 'y'),
      stoff('wasser', { farbe: '#38545a', farbe2: '#1c3034' }),
      [0, 0.75, 0],
    );
    // Boden, vorn aufgeschnitten
    b.nimm(unruhe(quaderMitLoch(3, 2.1, 0.72), 0.02, 4), tief, [0, 1.0, 0]);
    b.nimm(unruhe(quaderMitLoch(3, 0.62, 0.74), 0.03, 4), erde, [0, 2.4, 0]);
    // Seil mit Eimer aus Rinde
    b.nimm(
      strang(
        [
          [0.05, 3.9, 0],
          [0.04, 3, 0],
          [0.02, 2.05, 0],
        ],
        0.028,
        { litzen: 3 },
      ),
      'seil',
    );
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.19, 0],
          [0.22, 0.4],
        ],
        0.02,
        30,
      ),
      stoff('rinde', { farbe: '#8a6f50', farbe2: '#4d3a28', doppelseitig: true }),
      [0.02, 1.52, 0],
    );
    b.nimm(ring(0.21, 0.018, 30, 6, Math.PI), 'seil', [0.02, 1.9, 0]);
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [s * 0.95, 2.6, -0.1],
            [s * 0.05, 4.05, 0],
            [-s * 0.18, 4.35, 0.02],
          ],
          0.05,
        ),
        eiche,
      );
    b.nimm(
      rohr(
        [
          [0, 2.6, -1.1],
          [0.02, 4.05, 0],
        ],
        0.05,
      ),
      eiche,
    );
    g.add(b.fertig());
    const o: V3[] = Array.from({ length: 170 }, () => {
      let x = 0,
        y = 0;
      do {
        x = zwischen(z, -1.45, 1.45);
        y = zwischen(z, -1.45, 0.05);
      } while (Math.hypot(x, y) < 0.95);
      return [x, 2.71, y];
    });
    g.add(gras(o, 0.16, '#5d7038', '#93994c', { halme: 5, breite: 0.02 }));
    return { gruppe: g, blick: [0.55, 0.4, 1] };
  },
  salz: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(17),
      ton = stoff('ton', { farbe: '#a8654a', farbe2: '#77432f', relief: 1.1 }),
      innen = stoff('ton', { farbe: '#8e5340', farbe2: '#5f3527', relief: 0.8 });
    const L = 2.1,
      T = 0.95,
      H = 0.46,
      Y = 0.62;
    // Trog aus Ton auf Stützen, die vordere Wand ist abgenommen
    b.nimm(unruhe(kasten(L, 0.09, T, 0.03), 0.012, 5), ton, [0, Y, 0]);
    b.nimm(unruhe(kasten(L, H, 0.09, 0.03), 0.014, 5, 2), innen, [0, Y + H / 2, -T / 2 + 0.045]);
    for (const s of [-1, 1])
      b.nimm(
        unruhe(
          extr(
            [
              [-T / 2, 0],
              [T / 2, 0],
              [T / 2, 0.1],
              [T * 0.36, 0.2],
              [T * 0.22, H * 0.94],
              [-T / 2, H],
            ],
            0.09,
            { fase: 0.015 },
          ),
          0.01,
          6,
          s,
        ),
        ton,
        [s * (L / 2 - 0.045), Y, 0],
        [0, -90, 0],
      );
    for (const x of [-0.8, 0, 0.8])
      for (const zz of [-0.26, 0.26])
        b.nimm(
          unruhe(
            dreh(
              [
                [0, 0],
                [0.15, 0],
                [0.09, 0.12],
                [0.075, 0.42],
                [0.13, Y - 0.04],
                [0, Y - 0.04],
              ],
              20,
            ),
            0.012,
            6,
            x,
          ),
          ton,
          [x, 0, zz],
        );
    // Glut und Scheite
    b.nimm(
      unruhe(kugel(1, [1.15, 0.09, 0.62], 30), 0.05, 5),
      stoff('glut', { p: [0.5, 1.7, 0, 0] }),
      [0, 0.02, 0],
    );
    for (let i = 0; i < 9; i++) {
      const a = zwischen(z, -0.5, 0.5),
        x = zwischen(z, -0.95, 0.95);
      b.nimm(
        rohr(
          [
            [x - Math.cos(a) * 0.3, 0.09, 0.62 + zwischen(z, -0.1, 0.1)],
            [x + Math.cos(a) * 0.3, 0.12, Math.sin(a) * 0.4],
          ],
          0.05,
          { seg: 9 },
        ),
        stoff('holz', { farbe: '#3a2c22', farbe2: '#1d1511' }),
      );
    }
    // Holzstoß: ohne ihn kein Salz
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 5 - r; i++)
        b.nimm(
          zyl(0.105, 0.1, 0.95, 14),
          holz(),
          [1.72 + i * 0.215 + r * 0.108, 0.105 + r * 0.185, -0.45 + zwischen(z, -0.04, 0.04)],
          [90, 0, 0],
        );
    // Fertige Salzkuchen, einer noch in der zerschlagenen Form
    const salzstoff = stoff('stein', {
        farbe: '#e9e6dc',
        farbe2: '#d3cfc3',
        farbe3: '#f6f4ee',
        relief: 0.5,
        rau: 0.6,
      }),
      kuchen = (): Geo =>
        unruhe(
          dreh(
            [
              [0, 0],
              [0.2, 0],
              [0.225, 0.03],
              [0.165, 0.5],
              [0.13, 0.53],
              [0, 0.535],
            ],
            40,
          ),
          0.012,
          9,
        );
    b.nimm(kuchen(), salzstoff, [-1.62, 0, 0.35])
      .nimm(kuchen(), salzstoff, [-2.08, 0, 0.02])
      .nimm(kuchen(), salzstoff, [-1.55, 0.18, -0.42], [0, 40, 78]);
    b.nimm(kuchen(), salzstoff, [-2.05, 0, 0.72]);
    b.nimm(
      unruhe(
        dreh(
          [
            [0.215, 0],
            [0.26, 0.0],
            [0.21, 0.56],
            [0.18, 0.56],
          ],
          40,
          { von: 2.4, bis: 5.6, knick: 0.7 },
        ),
        0.012,
        8,
      ),
      ton,
      [-2.05, 0, 0.72],
    );
    for (let i = 0; i < 7; i++)
      b.nimm(
        unruhe(kasten(zwischen(z, 0.1, 0.2), 0.035, zwischen(z, 0.08, 0.16), 0.01), 0.012, 9, i),
        ton,
        [-1.75 + zwischen(z, -0.35, 0.4), 0.02, 0.98 + zwischen(z, -0.08, 0.14)],
        [zwischen(z, -8, 8), z() * 180, zwischen(z, -8, 8)],
      );
    g.add(b.fertig());
    // Sole und Kristalle
    const B0 = Y + 0.045,
      sole = new THREE.Mesh(
        new THREE.BoxGeometry(L - 0.19, 1, T - 0.13).translate(0, 0.5, 0),
        stoff('glas', { farbe: '#5f9a9a', deckkraft: 0.55 }),
      ),
      spiegel = new THREE.Mesh(
        quader(L - 0.19, 0.008, T - 0.13, 'y'),
        stoff('wasser', { farbe: '#7fb0ab', farbe2: '#4c7f7d', relief: 1.4 }),
      );
    sole.position.set(0, B0, 0.03);
    spiegel.position.set(0, B0, 0.03);
    const n = 1500,
      korn = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: 0.4 }),
        n,
      ),
      o = new THREE.Object3D();
    const orte = Array.from({ length: n }, () => ({
      x: zwischen(z, -1, 1) * (L / 2 - 0.13),
      z: zwischen(z, -1, 1) * (T / 2 - 0.1) + 0.03,
      y: z(),
      g: zwischen(z, 0.028, 0.062),
      a: z() * 6.28,
      b: z() * 0.8,
    }));
    korn.castShadow = korn.receiveShadow = true;
    const dampf = rauch({ h: 1.5, r: 0.34, n: 40, farbe: '#dfe3df', deck: 0.17, tempo: 0.22, wind: 0.22 }),
      licht = new THREE.PointLight('#ff8238', 0.4, 1.8, 1.4);
    dampf.position.set(0, Y + 0.4, 0);
    licht.position.set(0, 0.3, 0.72);
    g.add(sole, spiegel, korn, dampf, licht);
    const text = bildtext(g),
      SALZ = 350,
      stelle = (s: number): void => {
        // Gesättigt sind 36 Gramm Kochsalz auf 100 Gramm Wasser
        const w = 10 * (1 - s),
          fest = Math.max(0, SALZ - 360 * w),
          k = fest / SALZ,
          h = 0.36 * (w / 10);
        sole.visible = spiegel.visible = w > 0.02;
        sole.scale.y = Math.max(0.001, h);
        spiegel.position.y = B0 + h;
        dampf.visible = w > 0.02;
        orte.forEach((q, i) => {
          const da = klemme(k * 1.25 - (i / n) * 0.25, 0, 1),
            m = q.g * da;
          o.position.set(q.x, B0 + m * 0.4 + q.y * 0.1 * k, q.z);
          o.rotation.set(q.b, q.a, 0);
          o.scale.setScalar(m);
          o.updateMatrix();
          korn.setMatrixAt(i, o.matrix);
        });
        korn.instanceMatrix.needsUpdate = true;
        text(
          w >= 9.95
            ? 'Zehn Liter Meerwasser. Darin sind 350 Gramm Salz gelöst'
            : w <= 0.02
              ? 'Trocken. Übrig bleiben 350 Gramm Salz'
              : fest <= 0
                ? `Noch ${zahl(w, 1)} Liter, und kein Korn zu sehen`
                : `Noch ${zahl(w, 1)} Liter. ${zahl(Math.round(fest), 0)} Gramm Salz sind ausgefallen`,
        );
      };
    stelle(0.95);
    return {
      gruppe: g,
      blick: [0.12, 0.42, 1],
      naehe: 0.9,
      laeuft: true,
      takt: () => true,
      regler: { name: 'Eindampfen', wert: 0.95, stelle },
      hinweis:
        'Gerechnet mit reinem Kochsalz. Echtes Meerwasser enthält auch Gips, der früher ausfällt, und bittere Magnesiumsalze, die bis zuletzt gelöst bleiben.',
    };
  },
  aalteich: () => {
    const g = new THREE.Group(),
      z = zufall(11),
      erde = stoff('erde', { farbe: '#6f6a4c', farbe2: '#4a4a34' }),
      basalt = stoff('stein', { farbe: '#55565a', farbe2: '#3b3c40', farbe3: '#7d7f7c', relief: 1.2 }),
      st = (a: number, c: number, x: number): number => {
        const t = klemme((x - a) / (c - a));
        return t * t * (3 - 2 * t);
      };
    const B = 5,
      T = 3.1,
      GRUND = 0.74;
    /** Abstand zu einer Rinne zwischen zwei Punkten */
    const rinne = (x: number, y: number, [ax, ay]: P2, [bx, by]: P2, w: number): number => {
      const t = klemme(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      return 1 - st(w * 0.55, w, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
    };
    const becken = (x: number, y: number, mx: number, my: number, rx: number, ry: number): number =>
      1 - st(0.72, 1, Math.hypot((x - mx) / rx, (y - my) / ry));
    // Links der See, dann zwei Becken, verbunden durch schmale Kanäle
    const h = (x: number, y: number): number =>
      GRUND -
      Math.max(
        0.56 * (1 - st(-1.95, -1.45, x + 0.12 * Math.sin(y * 3))),
        0.33 * rinne(x, y, [-1.7, 0.42], [-0.7, 0.3], 0.19),
        0.5 * becken(x, y, -0.15, 0.12, 0.78, 0.86),
        0.31 * rinne(x, y, [0.35, -0.12], [1.2, -0.3], 0.25),
        0.5 * becken(x, y, 1.66, -0.28, 0.62, 0.8),
      );
    const b = new Bau();
    b.nimm(
      unruhe(
        tuch(
          B,
          T,
          (u, v) => {
            const x = (u - 0.5) * B,
              y = (v - 0.5) * T;
            return [x, h(x, y), -y];
          },
          170,
          110,
        ),
        0.018,
        6,
      ),
      erde,
    );
    for (const s of [-1, 1]) {
      b.nimm(
        tuch(
          B,
          0.7,
          (u, v) => {
            const x = (u - 0.5) * B * s;
            return [x, h(x, (-T / 2) * s) * v, (T / 2) * s];
          },
          110,
          2,
        ),
        erde,
      );
      b.nimm(
        tuch(
          T,
          0.7,
          (u, v) => {
            const y = (u - 0.5) * T * s;
            return [(B / 2) * s, h((B / 2) * s, y) * v, -y];
          },
          80,
          2,
        ),
        erde,
      );
    }
    // Mauern aus losen Blöcken: beide Seiten der Kanäle, dazu Bögen um die Becken
    const orte: V3[] = [];
    const reihe = (a: P2, c: P2, lagen: number): void => {
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]),
        n = Math.max(2, Math.round(l / 0.12));
      for (let k = 0; k < lagen; k++)
        for (let i = 0; i < n - k; i++) {
          const t = (i + 0.5 + k * 0.5) / n,
            x = a[0] + (c[0] - a[0]) * t + zwischen(z, -0.02, 0.02),
            y = a[1] + (c[1] - a[1]) * t + zwischen(z, -0.02, 0.02);
          orte.push([x, Math.max(h(x, y), GRUND - 0.14) + 0.045 + k * 0.085, -y]);
        }
    };
    // Vorn niedriger, damit man in den Kanal sieht
    for (const s of [-1, 1]) {
      reihe([-1.5, 0.4 + s * 0.24], [-0.86, 0.32 + s * 0.24], s > 0 ? 2 : 1);
      reihe([0.5, -0.155 + s * 0.27], [1.05, -0.28 + s * 0.27], s > 0 ? 3 : 1);
    }
    const kranz = (mx: number, my: number, rx: number, ry: number, von: number, bis: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const w = von + ((bis - von) * i) / (n - 1),
          w2 = von + ((bis - von) * (i + 1)) / (n - 1);
        if (i < n - 1)
          reihe(
            [mx + Math.cos(w) * rx, my + Math.sin(w) * ry],
            [mx + Math.cos(w2) * rx, my + Math.sin(w2) * ry],
            1 + (i % 2),
          );
      }
    };
    kranz(-0.15, 0.12, 0.84, 0.92, -2.5, -0.5, 7);
    kranz(1.66, -0.28, 0.68, 0.87, -2.4, 0.5, 8);
    const block = unruhe(kasten(0.15, 0.1, 0.13, 0.02), 0.014, 9, 2);
    g.add(streu(block, basalt, orte, { seed: 3, neigung: 0.16, mass: [0.75, 1.2], schatten: true }));
    // Verstreute Lavabrocken
    const lose: V3[] = [];
    while (lose.length < 60) {
      const x = zwischen(z, -1.4, 2.4),
        y = zwischen(z, -1.45, 1.45),
        q = h(x, y);
      if (q > GRUND - 0.04) lose.push([x, q + 0.02, -y]);
    }
    g.add(streu(block, basalt, lose, { seed: 8, neigung: 0.5, mass: [0.35, 1.5], schatten: true }));
    // Geflochtene Reuse im Durchlass: weite Öffnung zum oberen Becken, enger Hals zum unteren
    const korb = stoff('stroh', { farbe: '#8d7746', farbe2: '#5f4c28' }),
      qa = new THREE.Vector3(0.5, 0.64, 0.155),
      qb = new THREE.Vector3(1.24, 0.58, 0.32),
      richt = new THREE.Group(),
      k = new Bau();
    const l = qa.distanceTo(qb),
      rk = (t: number): number => 0.17 * (1 - t) ** 0.7 + 0.055;
    for (let i = 0; i < 16; i++) {
      const w = (i / 16) * Math.PI * 2;
      k.nimm(
        rohr(
          [0, 0.25, 0.5, 0.75, 1].map((t): V3 => [t * l, Math.cos(w) * rk(t), Math.sin(w) * rk(t)]),
          0.0055,
          { seg: 5 },
        ),
        korb,
      );
    }
    for (let i = 0; i <= 8; i++)
      k.nimm(ring(rk(i / 8), i ? 0.006 : 0.016, 30, 7), korb, [(i / 8) * l, 0, 0], [0, 90, 0]);
    richt.add(k.fertig());
    richt.position.copy(qa);
    richt.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), qb.clone().sub(qa).normalize());
    g.add(b.fertig(), richt);
    // Riedgras am Ufer
    const ried: V3[] = [];
    while (ried.length < 260) {
      const x = zwischen(z, -1.7, 2.4),
        y = zwischen(z, -1.45, 1.45),
        q = h(x, y);
      if (q < GRUND - 0.03 && q > GRUND - 0.2 && rinne(x, y, [0.35, -0.12], [1.15, -0.3], 0.3) < 0.1)
        ried.push([x, q, -y]);
    }
    g.add(gras(ried, 0.34, '#4f6032', '#a9a35a', { halme: 6, breite: 0.012, seed: 6, neigung: 0.35 }));
    // Drei Wasserflächen: Fällt der See, hält jedes Becken, was über der Sohle seines Kanals steht
    const nass = stoff('wasser', { farbe: '#4d7f7c', farbe2: '#2a565a', deckkraft: 0.52 }),
      wasser = [
        { von: -B / 2 + 0.006, bis: -1.12, sohle: 0 },
        { von: -1.12, bis: 0.86, sohle: GRUND - 0.33 },
        { von: 0.86, bis: B / 2 - 0.3, sohle: GRUND - 0.31 },
      ].map((w) => {
        const m = new THREE.Mesh(quader(w.bis - w.von, 1, T - 0.012, 'y'), nass);
        m.position.x = (w.von + w.bis) / 2;
        m.renderOrder = 2;
        m.castShadow = false;
        g.add(m);
        return { ...w, m, stand: 0 };
      });
    // Aale: vom See ins obere Becken, die größten bis in die Reuse
    const haut = stoff('glatt', { farbe: '#3d3a26', rau: 0.35 }),
      aale = Array.from({ length: 7 }, (_, i) => {
        const lang = 0.46 + (i % 3) * 0.1,
          m = new THREE.Mesh(
            rohr(
              [-0.5, -0.25, 0, 0.25, 0.5].map((t, j): V3 => [
                t * lang,
                0,
                Math.sin(j * 1.9 + i) * lang * 0.09 * (1 - t),
              ]),
              (t) => 0.034 * Math.sin(Math.PI * Math.min(0.97, 0.12 + t * 0.8)) ** 0.6,
              { seg: 9 },
            ),
            haut,
          );
        g.add(m);
        return m;
      });
    const wege = aale.map((_, i) => {
      const s = (i % 4) - 1.5,
        ziel: V3[] =
          i < 2
            ? [
                [0.1, 0, 0.0 + i * 0.05],
                [0.5, 0, 0.16],
                [1.0 - i * 0.24, 0, 0.27 - i * 0.05],
              ]
            : [[-0.2 + s * 0.16, 0, -0.12 - s * 0.24]];
      return new THREE.CatmullRomCurve3(
        ([[-2.2, 0, -0.5 - s * 0.3], [-1.6, 0, -0.42], [-0.8, 0, -0.31], ...ziel] as V3[]).map(
          (p) => new THREE.Vector3(...p),
        ),
      );
    });
    const text = bildtext(g),
      p = new THREE.Vector3(),
      r = new THREE.Vector3(),
      x = new THREE.Vector3(1, 0, 0);
    const lege_ = (t: number, s: number): void =>
      aale.forEach((a, i) => {
        const u = klemme((s - 0.2 - i * 0.035) / 0.34);
        wege[i]!.getPointAt(Math.min(0.999, u), p);
        wege[i]!.getTangentAt(Math.min(0.999, u), r);
        // Im Ziel stehen sie fast still und halten sich gegen die Strömung
        const stand = wasser.find((w) => p.x < w.bis)!.stand - 0.02,
          // Wer in der Reuse steckt, bleibt auf ihrer Höhe
          y = Math.max(stand, 0.63 * klemme((p.x - 0.3) / 0.2));
        a.position.set(p.x, Math.max(y, h(p.x, -p.z) + 0.035), p.z + Math.sin(t * 1.4 + i) * 0.012);
        a.quaternion.setFromUnitVectors(x, r.setY(0).normalize());
        a.rotateY(Math.sin(t * 2.2 + i * 1.7) * 0.1);
      });
    const stelle = (s: number): void => {
      const flut = Math.sin(Math.PI * klemme((s - 0.08) / 0.84)) ** 0.8;
      for (const w of wasser) {
        w.stand = Math.max(0.27 + 0.38 * flut, w.sohle);
        w.m.scale.y = w.stand;
        w.m.position.y = w.stand / 2;
      }
      text(
        s < 0.16
          ? 'Trockenzeit: See und Becken sind getrennt'
          : s < 0.62
            ? 'Das Wasser steigt, die Aale schwimmen mit'
            : s < 0.86
              ? 'Große Aale bleiben in der Reuse'
              : 'Das Wasser fällt, die Aale bleiben im Becken',
      );
      lege_(0, s);
    };
    stelle(0.55);
    return {
      gruppe: g,
      blick: [0.2, 1.05, 1],
      naehe: 0.92,
      regler: { name: 'Im Lauf des Jahres', wert: 0.55, stelle },
      takt: (_dt, t, s) => (lege_(t, s), true),
      laeuft: true,
      hinweis:
        'Verkleinert und verdichtet: Am Muldoons-Fallenkomplex sind die Kanäle zusammen über 350 Meter lang.',
    };
  },
};
function rundeLoecher(n: number, r: number): P2[][] {
  return Array.from({ length: n }, (_, i) =>
    kreis(0.1, 16, Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r),
  );
}
const z8 = (i: number): number => (i % 4) * 0.075;
/** Erdblock um den Schacht, Vorderhälfte weggenommen */
function quaderMitLoch(b: number, h: number, frei: number): Geo {
  return extr(
    [
      [-b / 2, 0],
      [-frei, 0],
      [-frei, -frei * 1.0],
      [frei, -frei * 1.0],
      [frei, 0],
      [b / 2, 0],
      [b / 2, -b / 2],
      [-b / 2, -b / 2],
    ].map(([x, y]) => [x!, -y!] as P2),
    h,
    { achse: 'z' },
  ).rotateX(-Math.PI / 2);
}
export default exponate;
