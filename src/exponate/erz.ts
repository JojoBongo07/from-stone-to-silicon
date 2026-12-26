import * as THREE from 'three';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  gefaess,
  huelse,
  kasten,
  kugel,
  kurve,
  lege,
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
import { flamme, glut } from '../three/natur.ts';
import { stoff } from '../three/stoff.ts';
import { gras } from '../three/landschaft.ts';
import { deck, rumpf, segel, segelpunkt, speichenrad } from '../reise/szenen/teile.ts';
import { holz } from './stoffe.ts';
import {
  Faeden,
  Schwarm,
  altern,
  bildflaeche,
  bildtext,
  bogen,
  formbar,
  haufen,
  keil,
  keilzahl,
  lehne,
  linie,
  relief,
  scheibenrelief,
  tafel,
  weich,
  wickel,
  zeilen,
  type Maler,
} from './teile.ts';
import { pferdekoerper } from './pferd.ts';
import type { Exponatbau } from './index.ts';

const ton = (f = '#b98f64', f2 = '#94694a', relief = 0.6) => stoff('ton', { farbe: f, farbe2: f2, relief });
const kohle = () =>
  stoff('stein', { farbe: '#221f1d', farbe2: '#121110', farbe3: '#3a3633', relief: 1.3, rau: 0.9 });
const erde = (f = '#8a7048', f2 = '#665235') => stoff('erde', { farbe: f, farbe2: f2 });
const kalk = () => stoff('stein', { farbe: '#d3c5a2', farbe2: '#b7a67e', relief: 0.35 });
/** Vieleck auf dem Zeichengrund */
const form = (
  c: CanvasRenderingContext2D,
  p: readonly (readonly [number, number])[],
  x: number,
  y: number,
  s: number,
  voll = true,
): void => {
  c.beginPath();
  p.forEach(([a, b], i) => (i ? c.lineTo(x + a * s, y + b * s) : c.moveTo(x + a * s, y + b * s)));
  if (voll) {
    c.closePath();
    c.fill();
  } else c.stroke();
};

const exponate: Record<string, Exponatbau> = {
  kupferverhuettung: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(3),
      lehm = stoff('lehm', { farbe: '#a47650', farbe2: '#704a30' });
    b.nimm(
      unruhe(
        dreh(
          [
            [0.95, 0],
            [1.25, 0],
            [1.2, 0.36],
            [1.02, 0.42],
            [0.86, 0.3],
            [0.7, 0.06],
          ],
          60,
        ),
        0.035,
        4,
      ),
      lehm,
    );
    // Tontiegel mit flüssigem Kupfer
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.24, 0.02],
            [0.4, 0.2],
            [0.44, 0.42],
            [0.38, 0.42],
            [0.33, 0.22],
            [0.2, 0.09],
            [0, 0.07],
          ],
          40,
        ),
        0.012,
        6,
      ),
      stoff('ton', { farbe: '#8a5236', farbe2: '#4b2c20', glut: '#ff5a18', glutstaerke: 0.35 }),
      [0, 0.26, 0],
    );
    b.nimm(
      zyl(0.35, 0.35, 0.02, 30),
      stoff('glatt', { farbe: '#ff9a4a', glut: '#ff6a12', glutstaerke: 0.85, rau: 0.2 }),
      [0, 0.56, 0],
    );
    for (let i = 0; i < 3; i++) {
      // Blasrohre mit Tondüsen
      const a = i * 2.094 + 0.7,
        p = (r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
      b.nimm(
        rohr([p(2.35, 1.35), p(1.5, 0.95), p(0.98, 0.72)], 0.035),
        stoff('stroh', { farbe: '#c2a35c', farbe2: '#87692f' }),
      );
      b.nimm(
        rohr([p(1.06, 0.76), p(0.62, 0.55)], (t) => 0.075 - 0.02 * t),
        lehm,
      );
    }
    for (let i = 0; i < 5; i++)
      b.nimm(
        unruhe(kugel(zwischen(z, 0.14, 0.24), [1.1, 0.85, 1], 20), 0.05, 7, i),
        stoff('stein', { farbe: '#2f8a63', farbe2: '#1b5a44', farbe3: '#7cc39d', rau: 0.45, relief: 0.8 }),
        [-1.65 + (i % 3) * 0.32, 0.15, 0.85 + Math.floor(i / 2) * 0.24],
      );
    for (let i = 0; i < 9; i++)
      b.nimm(
        unruhe(kugel(zwischen(z, 0.05, 0.1), [1.1, 0.75, 1], 12), 0.02, 14, i),
        stoff('metall', { farbe: '#c4774b', farbe2: '#5a3a2a', p: [0.25, 0, 0, 0], rau: 0.35 }),
        [1.25 + zwischen(z, -0.25, 0.35), 0.06, 1.1 + zwischen(z, -0.25, 0.25)],
      );
    g.add(b.fertig());
    const stueck = unruhe(kasten(0.2, 0.15, 0.16, 0.03), 0.04, 9);
    g.add(
      haufen(stueck, kohle(), 170, 0.98, 0.34, [0, 0.12, 0], { seed: 4, mass: [0.6, 1.2] }),
      haufen(stueck.clone(), glut(1.1), 46, 0.72, 0.3, [0, 0.16, 0], { seed: 8, mass: [0.6, 1.1] }),
    );
    for (const [x, zz, h] of [
      [0.3, 0.3, 0.6],
      [-0.4, 0.1, 0.7],
      [0.1, -0.4, 0.65],
      [0.45, -0.15, 0.5],
    ] as const) {
      const f = flamme(h, 0.16, 3, x * 7);
      f.position.set(x, 0.4, zz);
      g.add(f);
    }
    const l = new THREE.PointLight('#ff8a3c', 5, 0, 1.7);
    l.position.set(0, 1, 0.2);
    g.add(l);
    return {
      gruppe: g,
      blick: [0.2, 0.55, 1],
      laeuft: true,
      takt: (_d, t) => ((l.intensity = 5 + Math.sin(t * 8) * 0.6 + Math.sin(t * 21) * 0.4), true),
    };
  },

  toepferscheibe: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      basalt = stoff('stein', { farbe: '#57544f', farbe2: '#3b3935', farbe3: '#7d786f' });
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.82, 0],
            [0.9, 0.14],
            [0.72, 0.3],
            [0.2, 0.3],
          ],
          50,
        ),
        0.02,
        4,
      ),
      basalt,
    );
    g.add(b.fertig());
    const o = new Bau(),
      t = ton('#b27a52', '#8c5a3a', 0.8);
    o.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.14, 0],
            [0.16, 0.1],
            [1.0, 0.12],
            [1.06, 0.22],
            [1.0, 0.34],
            [0, 0.34],
          ],
          60,
        ),
        0.014,
        5,
      ),
      basalt,
      [0, 0.28, 0],
    );
    const scheibe = o.fertig(),
      topf = new THREE.Mesh(new THREE.BufferGeometry(), t);
    topf.castShadow = topf.receiveShadow = true;
    scheibe.add(topf);
    g.add(scheibe);
    const stelle = (s: number): void => {
      // Von gestapelten Wülsten zur geglätteten Schale
      const n = 7,
        m = 84,
        H = 0.72 + 0.24 * s,
        aussen: P2[] = [
          [0, 0.62],
          [0.4, 0.62],
        ],
        innen: P2[] = [];
      for (let i = 0; i <= m; i++) {
        const v = i / m,
          w = Math.abs(Math.sin(v * n * Math.PI)),
          r = 0.42 + 0.36 * v ** 0.8 * (0.55 + 0.45 * s),
          d = 0.05 * (1 - s) * (w - 0.5);
        aussen.push([r + d, 0.62 + v * H]);
        innen.push([r - (0.13 - 0.06 * s) - d * 0.7, 0.62 + Math.max(0.07, v * H)]);
      }
      topf.geometry.dispose();
      topf.geometry = dreh([...aussen, ...innen.reverse(), [0, 0.69]], 60);
    };
    stelle(0.35);
    return {
      gruppe: g,
      blick: [0.4, 0.5, 1],
      laeuft: true,
      takt: (dt) => ((scheibe.rotation.y -= dt * 1.4), true),
      regler: { name: 'Wülste glätten', wert: 0.35, stelle },
    };
  },

  wachsguss: () => {
    const b = new Bau(),
      cu = stoff('metall', { farbe: '#c5764a', farbe2: '#3f6b5b', p: [0.3, 0, 0, 0], rau: 0.4 }),
      wachs = stoff('glatt', { farbe: '#d79a3a', rau: 0.35 });
    // Radförmiges Amulett von Mehrgarh: Ring und sechs Speichen
    const amulett = (m: typeof cu, pos: V3, rot: V3): void =>
      void b.teil(
        'amulett',
        (q) => {
          q.nimm(unruhe(ring(0.5, 0.085, 60, 16), 0.012, 9), m);
          for (let i = 0; i < 3; i++)
            q.nimm(
              unruhe(
                rohr(
                  [
                    [-0.5, 0, 0],
                    [0, 0, 0.05],
                    [0.5, 0, 0],
                  ],
                  0.066,
                  { seg: 12 },
                ),
                0.01,
                9,
                i,
              ),
              m,
              [0, 0, 0],
              [0, 0, i * 60 + 12],
            );
        },
        pos,
        rot,
      );
    amulett(wachs, [-1.55, 0.09, 0.15], [-90, 0, 0]);
    b.nimm(
      rohr(
        [
          [-1.15, 0.1, -0.22],
          [-0.95, 0.1, -0.42],
        ],
        0.05,
      ),
      wachs,
    );
    // Tonform, aufgeschnitten: der Hohlraum bleibt zurück
    const hohl: Maler = (c, B) => {
      c.strokeStyle = c.fillStyle = '#000';
      c.lineWidth = B * 0.1;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(B / 2, B / 2, B * 0.29, 0, 7);
      for (let i = 0; i < 3; i++) {
        const a = ((i * 60 + 12) * Math.PI) / 180;
        c.moveTo(B / 2 - Math.cos(a) * B * 0.29, B / 2 - Math.sin(a) * B * 0.29);
        c.lineTo(B / 2 + Math.cos(a) * B * 0.29, B / 2 + Math.sin(a) * B * 0.29);
      }
      c.moveTo(B * 0.7, B * 0.29);
      c.lineTo(B * 0.98, B * 0.04);
      c.stroke();
    };
    b.nimm(
      scheibenrelief(0.86, 0.36, 512, 0.14, hohl, { unrund: 0.02, weich: 3 }),
      ton('#a97350', '#7d5038'),
      [0.15, 0, -0.1],
    );
    amulett(cu, [1.85, 0.09, 0.2], [-90, 0, 20]);
    for (let i = 0; i < 7; i++)
      b.nimm(
        unruhe(kasten(0.22, 0.1, 0.17, 0.02), 0.03, 7, i),
        ton('#8d6148', '#64412f'),
        [1.2 + (i % 4) * 0.33, 0.05, 1.05 + (i % 2) * 0.2],
        [0, i * 47, 0],
      );
    return { gruppe: b.fertig(), blick: [0.05, 1, 0.85] };
  },

  pflug: () => {
    const b = new Bau(),
      h = holz(),
      z = zufall(2);
    b.nimm(
      unruhe(
        tuch(
          4.6,
          2.2,
          (u, v) => {
            const x = (u - 0.5) * 4.6,
              y = (v - 0.5) * 2.2,
              alt = 0.05 * Math.cos(y * 17) * (y > 0.12 ? 1 : 0.25),
              neu =
                -0.17 * Math.exp(-(((y + 0.02) / 0.1) ** 2)) * (x < 0.2 ? 1 : 0) +
                0.09 * Math.exp(-(((Math.abs(y + 0.02) - 0.2) / 0.08) ** 2)) * (x < 0.2 ? 1 : 0);
            return [x, 0.3 + alt + neu, -y];
          },
          180,
          90,
        ),
        0.03,
        7,
      ),
      erde('#7d6242', '#55432d'),
    );
    b.nimm(quader(4.6, 0.27, 2.2), erde('#7d6242', '#55432d'), [0, 0.13, 0]);
    // Haken: Sohle, Baum und Sterz
    b.nimm(
      rohr(
        [
          [0.32, 0.14, 0.02],
          [-0.35, 0.34, 0.02],
          [-0.75, 0.62, 0.02],
        ],
        (t) => 0.035 + 0.06 * Math.min(1, t * 3),
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [-0.4, 0.42, 0.02],
          [0.2, 0.95, 0.02],
          [1.3, 1.12, 0.02],
          [2.6, 1.2, 0.02],
        ],
        (t) => 0.075 - 0.02 * t,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [-0.7, 0.56, 0.02],
          [-0.95, 1.05, 0.02],
          [-1.15, 1.55, 0.02],
        ],
        0.045,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [-1.15, 1.5, -0.2],
          [-1.15, 1.53, 0.24],
        ],
        0.04,
      ),
      h,
    );
    b.nimm(wickel([-0.42, 0.4, 0.02], [-0.3, 0.52, 0.02], 0.1, 5, 0.018), 'leder');
    // Doppeljoch
    b.nimm(
      rohr(
        [
          [2.55, 1.2, -1.0],
          [2.55, 1.34, -0.55],
          [2.55, 1.2, 0],
          [2.55, 1.34, 0.55],
          [2.55, 1.2, 1.0],
        ],
        0.06,
      ),
      h,
    );
    for (const s of [-0.78, -0.34, 0.34, 0.78])
      b.nimm(
        rohr(
          [
            [2.55, 1.3, s],
            [2.55, 0.86, s * 0.98],
          ],
          0.022,
        ),
        h,
      );
    b.nimm(wickel([2.42, 1.19, 0.02], [2.68, 1.2, 0.02], 0.09, 5, 0.016), 'leder');
    for (let i = 0; i < 26; i++)
      b.nimm(
        unruhe(kugel(zwischen(z, 0.03, 0.08), [1, 0.8, 1], 7), 0.02, 12, i),
        erde('#6d5438', '#4a3a27'),
        [zwischen(z, -2.1, 0.2), 0.37, zwischen(z, -0.3, 0.32)],
      );
    return { gruppe: b.fertig(), blick: [-0.45, 0.4, 1] };
  },

  segel: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = { lang: 4.2, breit: 1.05, hoch: 0.5, bug: 0.85, heck: 1.15, spiegel: 0.12, flach: 0.35 },
      r = rumpf(m),
      h = holz('#9a7347', '#6a4a2a');
    b.nimm(r.schale, stoff('holz', { farbe: '#a67d4e', farbe2: '#6f4c2b', doppelseitig: true }), [0, 0.3, 0]);
    b.nimm(
      deck(m, 0.4, 0.1, 0.9),
      stoff('dielen', { farbe: '#b08a5b', farbe2: '#7a5733', doppelseitig: true }),
      [0, 0.3, 0],
    );
    // Zweibeinmast, Rah und Segel
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [0.5, 0.65, s * 0.34],
            [0.42, 3.1, 0],
          ],
          (t) => 0.05 - 0.018 * t,
        ),
        h,
      );
    b.nimm(
      rohr(
        [
          [0.58, 2.92, -1.0],
          [0.58, 2.96, 0],
          [0.58, 2.92, 1.0],
        ],
        0.035,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [0.58, 1.05, -0.95],
          [0.58, 1.02, 0],
          [0.58, 1.05, 0.95],
        ],
        0.032,
      ),
      h,
    );
    const e: [V3, V3, V3, V3] = [
      [0.6, 1.07, 0.93],
      [0.6, 1.07, -0.93],
      [0.6, 2.9, -0.96],
      [0.6, 2.9, 0.96],
    ];
    b.nimm(
      segel(e, [0.42, 0, 0], 26, 26),
      stoff('gewebe', { farbe: '#e4d7b6', farbe2: '#cdbb90', skala: 1.4, relief: 0.4, doppelseitig: true }),
    );
    const f = segelpunkt(e, [0.43, 0, 0]);
    for (const v of [0.33, 0.66])
      b.nimm(
        rohr(
          Array.from({ length: 13 }, (_, i) => f(i / 12, v)),
          0.009,
        ),
        'seil',
      );
    for (const [a, c] of [
      [
        [0.42, 3.08, 0],
        [1.95, 1.45, 0],
      ],
      [
        [0.42, 3.08, 0],
        [-1.85, 1.6, 0],
      ],
      [
        [0.58, 2.92, 1.0],
        [-1.3, 0.95, 0.35],
      ],
      [
        [0.58, 2.92, -1.0],
        [-1.3, 0.95, -0.35],
      ],
      [
        [0.6, 1.07, 0.95],
        [-0.7, 0.82, 0.48],
      ],
      [
        [0.6, 1.07, -0.95],
        [-0.7, 0.82, -0.48],
      ],
    ] as [V3, V3][])
      b.nimm(rohr([a, c], 0.011), 'seil');
    // Steuerruder und Kajüte aus Matten
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [-1.35, 1.45, s * 0.38],
            [-2.1, 0.25, s * 0.46],
          ],
          0.028,
        ),
        h,
      );
      b.nimm(kasten(0.13, 0.5, 0.025, 0.01), h, [-2.2, 0.12, s * 0.465], [0, 0, -32]);
    }
    b.nimm(
      tuch(
        1,
        2,
        (u, v) => [-0.95 + u * 0.75, 0.7 + Math.sin(v * Math.PI) * 0.52, Math.cos(v * Math.PI) * 0.33],
        10,
        20,
      ),
      stoff('stroh', { farbe: '#c5a663', farbe2: '#8f7038', doppelseitig: true }),
    );
    for (const x of [-1, 1])
      b.nimm(
        extr(
          [
            [-0.4, 0],
            [0.4, 0],
            [0.3, 0.42],
            [0.16, 0.3],
            [0, 0.26],
            [-0.16, 0.3],
            [-0.3, 0.42],
          ],
          0.09,
          { fase: 0.01 },
        ),
        holz('#4a3a2c', '#2d231a'),
        [x, 0, 0],
        [0, 90, 0],
      );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.75, 0.25, 1] };
  },

  rad: () => {
    const g = new THREE.Group(),
      rad = new Bau(),
      esche = holz('#8f6f4b', '#5a4229'),
      eiche = holz('#6f5439', '#3f2d1d'),
      R = 0.95;
    // Pfahlbaurad: zwei Bohlen, vier Einschubleisten, viereckiges Achsloch
    for (const s of [-1, 1]) {
      const p: P2[] = [];
      for (let i = 0; i <= 30; i++) {
        const a = -Math.PI / 2 + (i / 30) * Math.PI;
        p.push([s * (Math.cos(a) * R * 0.995 + 0.006), Math.sin(a) * R]);
      }
      p.push([s * 0.006, 0.09], [s * 0.09, 0.09], [s * 0.09, -0.09], [s * 0.006, -0.09]);
      rad.nimm(extr(s > 0 ? p : p.reverse(), 0.12, { fase: 0.012 }), esche);
    }
    for (const y of [-0.56, -0.24, 0.24, 0.56]) {
      const l = Math.sqrt(R * R - y * y) * 0.8;
      rad.nimm(
        extr(
          [
            [-l, -0.045],
            [l, -0.06],
            [l, 0.06],
            [-l, 0.045],
          ],
          0.05,
          { fase: 0.008 },
        ),
        eiche,
        [0, y, 0.062],
      );
    }
    const vorn = rad.fertig(),
      hinten = vorn.clone(),
      achse = new THREE.Group(),
      a = new Bau();
    a.nimm(
      rohr(
        [
          [0, 0, -1.05],
          [0, 0, 1.05],
        ],
        0.085,
        { seg: 14 },
      ),
      eiche,
    );
    for (const s of [-1, 1]) {
      a.nimm(quader(0.165, 0.165, 0.34), eiche, [0, 0, s * 1.08]);
      a.nimm(quader(0.09, 0.32, 0.05, 'y'), esche, [0, 0, s * 1.2]);
    }
    vorn.position.z = 1.05;
    hinten.position.z = -1.05;
    achse.add(vorn, hinten, a.fertig());
    achse.position.y = R;
    g.add(achse);
    const b = new Bau();
    // A-förmiger Rahmen ruht mit Klötzen auf der drehenden Achse
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [-0.6, R + 0.17, s * 0.78],
            [1.2, R + 0.24, s * 0.4],
            [3.0, R + 0.3, s * 0.06],
          ],
          0.07,
        ),
        esche,
      );
      b.nimm(
        extr(
          [
            [-0.24, -0.02],
            [-0.12, -0.02],
            [-0.1, 0.1],
            [0.1, 0.1],
            [0.12, -0.02],
            [0.24, -0.02],
            [0.24, 0.19],
            [-0.24, 0.19],
          ],
          0.16,
          { fase: 0.01 },
        ),
        eiche,
        [0, R, s * 0.72],
      );
    }
    for (const [x, w] of [
      [-0.45, 0.8],
      [0.5, 0.62],
      [1.3, 0.42],
    ] as const)
      b.nimm(
        rohr(
          [
            [x, R + 0.26, -w],
            [x, R + 0.26, w],
          ],
          0.05,
        ),
        esche,
      );
    b.nimm(
      rohr(
        [
          [3.0, 0, 0],
          [2.94, R + 0.3, 0],
        ],
        0.045,
      ),
      esche,
    );
    g.add(b.fertig());
    return {
      gruppe: g,
      blick: [0.55, 0.3, 1],
      laeuft: true,
      takt: (dt) => ((achse.rotation.z -= dt * 0.7), true),
    };
  },

  stadt: () => {
    const b = new Bau(),
      z = zufall(11),
      haus = stoff('lehm', { farbe: '#c19c6c', farbe2: '#a57f52', skala: 0.5, relief: 0.5 }),
      dach = stoff('lehm', { farbe: '#d3b283', farbe2: '#b79566', skala: 0.5, relief: 0.4 }),
      A = 2.9,
      B = 2.1;
    const drin = (x: number, y: number, m = 1): boolean => (x / A) ** 2 + (y / B) ** 2 < m;
    b.nimm(
      unruhe(
        verforme(zyl(3.7, 3.7, 0.2, 80), (v) => {
          v.z *= 0.76;
        }),
        0.03,
        2,
      ),
      erde('#9a8152', '#75613c'),
      [0, -0.1, 0],
    );
    b.nimm(
      unruhe(
        verforme(
          dreh(
            [
              [0, 0],
              [1, 0],
              [0.96, 0.14],
              [0, 0.2],
            ],
            70,
          ),
          (v) => {
            v.x *= A;
            v.z *= B;
          },
        ),
        0.03,
        2,
      ),
      erde('#a98c5e', '#86704a'),
    );
    // Kanal quer durch die Stadt
    const kanal = (x: number): number => 0.55 + 0.35 * Math.sin(x * 0.9);
    b.nimm(
      tuch(
        7,
        0.3,
        (u, v) => {
          const x = (u - 0.5) * 7.1;
          return [x, 0.2 + (Math.abs(x) > 2.7 ? -0.18 : 0), kanal(x) + (0.5 - v) * 0.26];
        },
        80,
        2,
      ),
      stoff('wasser', { farbe: '#4a7a80', farbe2: '#2a5056' }),
    );
    for (let i = -11; i <= 11; i++)
      for (let j = -9; j <= 9; j++) {
        const x = i * 0.255 + zwischen(z, -0.03, 0.03),
          y = j * 0.235 + zwischen(z, -0.03, 0.03);
        if (
          !drin(x, y, 0.8) ||
          Math.abs(y - kanal(x)) < 0.24 ||
          (Math.abs(x + 0.35) < 0.95 && y > -1.25 && y < 0.1) ||
          z() < 0.06 ||
          i % 4 === 0
        )
          continue;
        const w = zwischen(z, 0.15, 0.24),
          t = zwischen(z, 0.15, 0.22),
          h = zwischen(z, 0.12, 0.26);
        b.nimm(kasten(w, h, t, 0.008), haus, [x, 0.16 + h / 2, y], [0, zwischen(z, -5, 5), 0]);
        b.nimm(quader(w * 0.84, 0.012, t * 0.84), dach, [x, 0.17 + h, y]);
      }
    // Tempelterrasse mit gegliederter Fassade
    const weiss = stoff('glatt', { farbe: '#e9e0cb', rau: 0.9 }),
      T: V3 = [-0.35, 0, -0.58];
    b.nimm(
      verforme(quader(1.7, 0.5, 1.1), (v) => {
        if (v.y > 0) {
          v.x *= 0.9;
          v.z *= 0.86;
        }
      }),
      haus,
      [T[0], 0.4, T[2]],
    );
    b.nimm(quader(0.95, 0.36, 0.5), weiss, [T[0], 0.82, T[2] - 0.05]);
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1])
        b.nimm(quader(0.055, 0.37, 0.05), weiss, [T[0] - 0.44 + i * 0.11, 0.82, T[2] - 0.05 + s * 0.27]);
    for (let i = 0; i < 9; i++)
      b.nimm(quader(0.3, 0.06 + i * 0.058, 0.075), dach, [T[0], 0.17 + i * 0.029, 0.28 - i * 0.05]);
    // Mauer mit Türmen
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * 6.283,
        x = Math.cos(a) * A * 0.99,
        y = Math.sin(a) * B * 0.99;
      if (Math.abs(y - kanal(x)) < 0.16) continue;
      const w = (Math.atan2(Math.cos(a) * B, -Math.sin(a) * A) * -180) / Math.PI,
        turm = i % 5 === 0;
      b.nimm(
        quader(0.18, turm ? 0.42 : 0.28, turm ? 0.2 : 0.1),
        haus,
        [x, 0.12 + (turm ? 0.18 : 0.12), y],
        [0, w, 0],
      );
    }
    return { gruppe: b.fertig(), blick: [0.25, 0.7, 1] };
  },

  bronze: () => {
    const b = new Bau(),
      cu = stoff('metall', { farbe: '#a9603d', farbe2: '#4a7a66', p: [0.45, 0, 0, 0], rau: 0.55 }),
      z = zufall(5);
    // Ochsenhautbarren: Kupfer, wie es über See gehandelt wurde
    const haut: P2[] = linie(
      [
        [-0.85, 0.62, 0],
        [-0.4, 0.42, 0],
        [0.4, 0.42, 0],
        [0.85, 0.62, 0],
        [0.98, 0.45, 0],
        [0.7, 0.2, 0],
        [0.7, -0.2, 0],
        [0.98, -0.45, 0],
        [0.85, -0.62, 0],
        [0.4, -0.42, 0],
        [-0.4, -0.42, 0],
        [-0.85, -0.62, 0],
        [-0.98, -0.45, 0],
        [-0.7, -0.2, 0],
        [-0.7, 0.2, 0],
        [-0.98, 0.45, 0],
      ],
      90,
      true,
    ).map(([x, y]) => [x, y]);
    b.nimm(
      unruhe(extr(haut, 0.13, { fase: 0.045, rund: 2 }), 0.02, 9),
      cu,
      [-1.05, 0.08, -0.35],
      [-90, 0, 12],
    );
    // Zinn: Barren und Zinnstein
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.3, 0.02],
            [0.36, 0.1],
            [0.27, 0.19],
            [0, 0.21],
          ],
          40,
        ),
        0.015,
        7,
      ),
      stoff('metall', { farbe: '#c3c6c8', farbe2: '#77736c', p: [0.2, 0, 0, 0], rau: 0.42 }),
      [0.55, 0, -0.75],
    );
    for (let i = 0; i < 9; i++)
      b.nimm(
        unruhe(kugel(zwischen(z, 0.05, 0.09), [1, 0.8, 1], 8), 0.03, 11, i),
        stoff('stein', { farbe: '#3a2a22', farbe2: '#1f1714', rau: 0.3 }),
        [1.05 + zwischen(z, -0.16, 0.2), 0.06, -0.65 + zwischen(z, -0.2, 0.2)],
      );
    // Gussform aus Stein und das fertige Beil
    const beil: P2[] = [
      [-0.12, 0.62],
      [0.12, 0.62],
      [0.12, 0.05],
      [0.17, -0.3],
      [0.34, -0.56],
      [0.2, -0.64],
      [0, -0.67],
      [-0.2, -0.64],
      [-0.34, -0.56],
      [-0.17, -0.3],
      [-0.12, 0.05],
    ];
    const hohl: Maler = (c, B, H) => {
      c.fillStyle = '#000';
      form(
        c,
        beil.map(([x, y]) => [x, -y] as const),
        B / 2,
        H / 2,
        H * 0.6,
      );
      c.fillRect(B / 2 - B * 0.09, 0, B * 0.18, H * 0.2);
    };
    b.nimm(
      relief(
        0.95,
        1.6,
        320,
        0.09,
        hohl,
        (u, v, d) => [
          (u - 0.5) * 0.95,
          u < 0.004 || u > 0.996 || v < 0.004 || v > 0.996 ? 0 : 0.27 + d,
          (0.5 - v) * 1.6,
        ],
        { weich: 2, nu: 130 },
      ),
      stoff('ton', { farbe: '#8d8174', farbe2: '#6b6155', relief: 0.3, p: [0, 0, 0, 0] }),
      [0.35, 0, 0.62],
      [0, -8, 0],
    );
    b.nimm(
      extr(
        beil.map(([x, y]) => [x * 0.95, y * 0.95]),
        0.09,
        { fase: 0.035 },
      ),
      stoff('metall', { farbe: '#c99a55', farbe2: '#7a5a2d', p: [0.1, 0, 0, 0], rau: 0.24 }),
      [1.45, 0.07, 0.6],
      [-90, 0, 24],
    );
    return { gruppe: b.fertig(), blick: [0.1, 0.85, 1] };
  },

  keilschrift: () => {
    const b = new Bau(),
      t = ton('#b9946a', '#96704b', 0.35);
    // Verwaltungstafel: Felder mit Zahleindrücken und Bildzeichen
    const m: Maler = (c, B, H) => {
      c.strokeStyle = '#3a3a3a';
      c.lineWidth = B * 0.007;
      const L = (x: number, y: number, u: number, v: number): void => {
        c.beginPath();
        c.moveTo(x * B, y * H);
        c.lineTo(u * B, v * H);
        c.stroke();
      };
      for (const y of [0.29, 0.52, 0.75]) L(0.05, y, 0.95, y);
      L(0.52, 0.06, 0.52, 0.94);
      const loch = (x: number, y: number, s: number, rund: boolean): void => {
        const g = c.createRadialGradient(x * B, y * H, 0, x * B, y * H, s * B);
        g.addColorStop(0, '#000');
        g.addColorStop(0.8, '#202020');
        g.addColorStop(1, '#707070');
        c.fillStyle = g;
        c.beginPath();
        if (rund) c.arc(x * B, y * H, s * B, 0, 7);
        else c.ellipse(x * B, y * H, s * B * 0.62, s * B * 1.15, 0, 0, Math.PI);
        c.fill();
      };
      const zahlen: [number, number, number, number][] = [
        [0.1, 0.13, 2, 3],
        [0.57, 0.13, 1, 4],
        [0.1, 0.37, 0, 5],
        [0.57, 0.37, 3, 1],
        [0.1, 0.6, 1, 2],
        [0.57, 0.6, 0, 3],
        [0.1, 0.83, 2, 1],
      ];
      for (const [x, y, zehn, eins] of zahlen) {
        for (let i = 0; i < zehn; i++) loch(x + 0.02 + i * 0.055, y - 0.02, 0.021, true);
        for (let i = 0; i < eins; i++) loch(x + 0.02 + i * 0.05, y + 0.055, 0.021, false);
      }
      c.lineWidth = B * 0.008;
      c.strokeStyle = '#101010';
      const strich = (x: number, y: number, s: number, p: readonly (readonly [number, number])[]): void =>
        form(c, p, x * B, y * H, s * B, false);
      const aehre = (x: number, y: number): void => {
        strich(x, y, 0.1, [
          [0, 0.75],
          [0, -0.75],
        ]);
        for (let i = 0; i < 4; i++)
          for (const s of [-1, 1])
            strich(x, y, 0.1, [
              [0, -0.1 - i * 0.18],
              [s * 0.36, -0.4 - i * 0.18],
            ]);
      };
      const krug = (x: number, y: number): void => {
        strich(x, y, 0.1, [
          [-0.22, -0.7],
          [-0.45, -0.1],
          [0, 0.75],
          [0.45, -0.1],
          [0.22, -0.7],
          [-0.22, -0.7],
        ]);
        strich(x, y, 0.1, [
          [-0.38, -0.05],
          [0.38, -0.05],
        ]);
        strich(x, y, 0.1, [
          [-0.25, 0.25],
          [0.25, 0.25],
        ]);
      };
      const rind = (x: number, y: number): void => {
        strich(x, y, 0.1, [
          [-0.5, -0.65],
          [-0.32, -0.2],
          [0, 0.65],
          [0.32, -0.2],
          [0.5, -0.65],
        ]);
        strich(x, y, 0.1, [
          [-0.32, -0.2],
          [0.32, -0.2],
        ]);
      };
      const schale = (x: number, y: number): void =>
        strich(x, y, 0.1, [
          [-0.45, -0.35],
          [0.45, -0.35],
          [0, 0.45],
          [-0.45, -0.35],
        ]);
      const fisch = (x: number, y: number): void => {
        strich(x, y, 0.1, [
          [-0.6, 0],
          [-0.2, -0.28],
          [0.35, 0],
          [0.65, -0.28],
          [0.65, 0.28],
          [0.35, 0],
          [-0.2, 0.28],
          [-0.6, 0],
        ]);
      };
      aehre(0.42, 0.17);
      krug(0.86, 0.17);
      rind(0.42, 0.41);
      aehre(0.86, 0.41);
      schale(0.42, 0.63);
      fisch(0.84, 0.63);
      krug(0.42, 0.86);
      aehre(0.66, 0.86);
      aehre(0.82, 0.86);
    };
    b.nimm(tafel(1.75, 1.5, 0.26, 700, 0.05, m, { nu: 300, weich: 2 }), t, [-0.55, 0, 0.05], [0, 7, 0]);
    // Spätere Tafel in voll entwickelter Keilschrift
    const n: Maler = (c, B, H) => {
      const z = zufall(9);
      for (let i = 0; i < 9; i++) {
        c.strokeStyle = '#6a6a6a';
        c.lineWidth = B * 0.005;
        c.beginPath();
        c.moveTo(B * 0.06, H * (0.145 + i * 0.093));
        c.lineTo(B * 0.94, H * (0.145 + i * 0.093));
        c.stroke();
        let x = 0.09;
        while (x < 0.86) {
          const y = 0.075 + i * 0.093,
            k = Math.floor(z() * 4);
          if (k < 2) for (let j = 0; j <= k; j++) keil(c, (x + j * 0.034) * B, y * H, B * 0.066, 90);
          if (k !== 1) keil(c, (x + 0.012) * B, (y + 0.022) * H, B * 0.075, 0);
          if (k > 2) keil(c, (x + 0.01) * B, (y + 0.045) * H, B * 0.075, -8);
          x += 0.085 + z() * 0.03;
        }
      }
    };
    b.nimm(
      tafel(0.95, 1.25, 0.2, 520, 0.03, n, { nu: 240, weich: 1 }),
      ton('#a87e58', '#81593a', 0.3),
      [1.05, 0, -0.1],
      [0, -10, 0],
    );
    // Griffel aus Schilfrohr
    b.nimm(
      verforme(
        rohr(
          [
            [0, 0, 0],
            [0, 0, 1.5],
          ],
          0.055,
          { seg: 12, stuecke: 30 },
        ),
        (v) => {
          if (v.z > 1.15) v.y = Math.min(v.y, 0.055 - (v.z - 1.15) * 0.22);
        },
      ),
      stoff('stroh', { farbe: '#c7a75e', farbe2: '#8b6c33' }),
      [0.15, 0.06, 0.95],
      [0, 74, 0],
    );
    return { gruppe: b.fertig(), blick: [0.05, 0.95, 0.8] };
  },

  hieroglyphen: () => {
    const g = new THREE.Group();
    const berg = (c: CanvasRenderingContext2D, x: number, y: number, s: number): void =>
      form(
        c,
        [
          [-0.5, 0.2],
          [-0.44, 0],
          [-0.33, -0.1],
          [-0.22, 0],
          [-0.17, 0.08],
          [-0.11, 0],
          [0, -0.1],
          [0.11, 0],
          [0.17, 0.08],
          [0.22, 0],
          [0.33, -0.1],
          [0.44, 0],
          [0.5, 0.2],
        ],
        x,
        y,
        s,
      );
    const elefant = (c: CanvasRenderingContext2D, x: number, y: number, s: number): void =>
      form(
        c,
        [
          [-0.42, 0.3],
          [-0.42, -0.1],
          [-0.34, -0.26],
          [-0.05, -0.3],
          [0.18, -0.26],
          [0.3, -0.34],
          [0.42, -0.24],
          [0.47, -0.05],
          [0.5, 0.2],
          [0.44, 0.27],
          [0.42, 0.1],
          [0.38, 0],
          [0.34, 0.03],
          [0.44, 0.14],
          [0.3, 0.06],
          [0.22, 0.04],
          [0.22, 0.3],
          [0.1, 0.3],
          [0.1, 0.06],
          [-0.2, 0.06],
          [-0.24, 0.3],
          [-0.34, 0.3],
          [-0.36, 0.05],
          [-0.39, 0.3],
        ],
        x,
        y,
        s,
      );
    const storch = (c: CanvasRenderingContext2D, x: number, y: number, s: number): void => {
      form(
        c,
        [
          [-0.4, 0.02],
          [-0.2, -0.12],
          [0.06, -0.14],
          [0.16, -0.34],
          [0.25, -0.44],
          [0.34, -0.42],
          [0.62, -0.3],
          [0.34, -0.33],
          [0.27, -0.3],
          [0.22, -0.06],
          [0.08, 0.08],
          [-0.1, 0.1],
        ],
        x,
        y,
        s,
      );
      c.fillRect(x - 0.06 * s, y + 0.06 * s, 0.035 * s, 0.4 * s);
      c.fillRect(x + 0.04 * s, y + 0.06 * s, 0.035 * s, 0.4 * s);
    };
    const thron = (c: CanvasRenderingContext2D, x: number, y: number, s: number): void =>
      form(
        c,
        [
          [-0.24, 0.32],
          [-0.24, -0.34],
          [-0.12, -0.34],
          [-0.12, 0.02],
          [0.24, 0.02],
          [0.24, 0.32],
        ],
        x,
        y,
        s,
      );
    const taefel: [number, number, number, number, number, Maler][] = [
      [
        -0.95,
        -0.35,
        1.15,
        1.0,
        5,
        (c, B, H) => {
          elefant(c, B * 0.46, H * 0.36, B * 0.62);
          berg(c, B * 0.48, H * 0.76, B * 0.68);
        },
      ],
      [
        0.45,
        -0.45,
        1.2,
        1.02,
        -4,
        (c, B, H) => {
          storch(c, B * 0.36, H * 0.5, B * 0.62);
          thron(c, B * 0.76, H * 0.6, B * 0.5);
        },
      ],
      [
        -0.75,
        0.85,
        0.95,
        0.9,
        -8,
        (c, B, H) => {
          berg(c, B * 0.5, H * 0.72, B * 0.72);
          c.lineWidth = B * 0.05;
          c.beginPath();
          c.moveTo(B * 0.14, H * 0.42);
          c.bezierCurveTo(B * 0.3, H * 0.2, B * 0.42, H * 0.6, B * 0.58, H * 0.36);
          c.quadraticCurveTo(B * 0.68, H * 0.24, B * 0.82, H * 0.3);
          c.stroke();
        },
      ],
      [
        0.6,
        0.82,
        1.0,
        0.86,
        6,
        (c, B, H) => {
          c.lineWidth = B * 0.045;
          c.beginPath();
          for (let i = 0; i < 90; i++) {
            const a = i * 0.16,
              r = B * (0.02 + i * 0.0021);
            if (i) c.lineTo(B * 0.3 + Math.cos(a) * r, H * 0.55 + Math.sin(a) * r);
            else c.moveTo(B * 0.3, H * 0.55);
          }
          c.stroke();
          for (let i = 0; i < 5; i++) c.fillRect(B * (0.58 + i * 0.072), H * 0.34, B * 0.036, H * 0.42);
        },
      ],
    ];
    for (const [x, z, b, t, w, f] of taefel) {
      const o = new THREE.Group(),
        k = new Bau();
      o.add(
        bildflaeche(
          b,
          t,
          420,
          (c, B, H) => {
            altern(c, B, H, 3, 2.4);
            c.fillStyle = c.strokeStyle = '#2a1c14';
            c.lineCap = c.lineJoin = 'round';
            f(c, B, H);
            c.fillStyle = '#120c08';
            c.beginPath();
            c.arc(B * 0.91, H * 0.11, B * 0.045, 0, 7);
            c.fill();
          },
          (u, v) => [(u - 0.5) * b, 0.135, (0.5 - v) * t],
          { grund: '#e6d8b6', rau: 0.5, nu: 2, nv: 2 },
        ),
      );
      k.nimm(kasten(b + 0.02, 0.13, t + 0.02, 0.02), 'elfenbein', [0, 0.066, 0]);
      o.add(k.fertig());
      o.position.set(x, 0, z);
      o.rotation.y = (w * Math.PI) / 180;
      g.add(o);
    }
    const s = new Bau();
    s.nimm(
      rohr(
        [
          [-0.43, 0.15, -0.79],
          [-0.3, 0.22, -1.0],
          [0.0, 0.03, -1.2],
          [0.5, 0.03, -1.15],
          [0.85, 0.2, -1.05],
          [0.94, 0.15, -0.83],
        ],
        0.016,
      ),
      'seil',
    );
    g.add(s.fertig());
    return { gruppe: g, blick: [0.05, 1, 0.65] };
  },

  staudamm: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(7),
      lehm = stoff('lehm', { farbe: '#8d7550', farbe2: '#6b573a' }),
      gras2 = stoff('stroh', { farbe: '#9a8f52', farbe2: '#6a6234', skala: 1.6 });
    b.nimm(quader(5, 0.3, 2.2), erde('#74603f', '#54452e'), [0, 0.15, 0]);
    // Dammkörper aus graswickelten Lehmpaketen, im Verband geschichtet
    const lagen = 9;
    for (let j = 0; j < lagen; j++) {
      const halb = 1.35 - j * 0.125,
        n = Math.floor((halb * 2) / 0.27);
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 4; k++) {
          const x = -halb + (i + 0.5) * ((halb * 2) / n) + (j % 2 ? 0.06 : -0.06),
            t = 0.52;
          if (k < 3 && i > 0 && i < n - 1 && j < lagen - 1) continue;
          b.nimm(
            unruhe(kugel(0.5, [0.27, 0.19, t], 9), 0.018, 9, i + j * 13 + k),
            i % 3 ? gras2 : lehm,
            [x, 0.38 + j * 0.155, -0.83 + k * 0.55],
            [zwischen(z, -3, 3), zwischen(z, -4, 4), 0],
          );
        }
    }
    b.nimm(
      verforme(quader(2.6, 1.4, 1.95), (v) => {
        if (v.y > 0) v.x *= 0.2;
      }),
      lehm,
      [0, 0.98, -0.1],
    );
    // Erdabdeckung hinten und oben
    b.nimm(
      unruhe(
        extr(
          [
            [-1.62, 0],
            [1.62, 0],
            [0.42, 1.52],
            [-0.42, 1.52],
          ],
          1.1,
          { fase: 0.03 },
        ),
        0.03,
        4,
      ),
      erde('#8a7547', '#6a5a37'),
      [0, 0.3, -0.62],
    );
    b.nimm(
      extr(
        [
          [-2.5, 0],
          [-1.38, 0],
          [-0.58, 1.02],
          [-2.5, 1.02],
        ],
        2.16,
      ),
      stoff('glas', { farbe: '#4f8a94', deckkraft: 0.6 }),
      [0, 0.31, 0],
    );
    b.nimm(
      quader(1.9, 0.02, 2.17, 'y'),
      stoff('wasser', { farbe: '#4f828a', farbe2: '#2c555d' }),
      [-1.55, 1.335, 0],
    );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.3, 0.35, 1] };
  },

  waage: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#7d5b3a', '#4a3421'),
      cu = stoff('metall', { farbe: '#c08a4e', farbe2: '#6b4c2a', p: [0.15, 0, 0, 0], rau: 0.35 });
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.62, 0],
          [0.62, 0.07],
          [0.2, 0.13],
          [0.07, 0.26],
          [0.055, 2.3],
          [0, 2.32],
        ],
        40,
        { knick: 0.6 },
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [0, 2.24, 0],
          [0, 2.36, 0.12],
          [0, 2.3, 0.24],
        ],
        0.03,
      ),
      h,
    );
    const stein = stoff('stein', {
      farbe: '#9b8d7b',
      farbe2: '#6f6253',
      farbe3: '#c9bda6',
      rau: 0.35,
      relief: 0.2,
    });
    // Gewichtssatz der Induskultur: jede Stufe doppelt so schwer
    const satz = [0.13, 0.165, 0.205, 0.26, 0.33];
    satz.forEach((s, i) =>
      b.nimm(kasten(s, s, s, 0.012), stein, [
        -0.95 + satz.slice(0, i).reduce((a, q) => a + q + 0.12, 0),
        s / 2,
        1.0,
      ]),
    );
    g.add(b.fertig());
    const bk = new Bau();
    bk.nimm(
      rohr(
        [
          [-1.35, 0, 0],
          [0, 0.05, 0],
          [1.35, 0, 0],
        ],
        (t) => 0.03 + 0.025 * Math.sin(Math.PI * t),
      ),
      h,
    );
    bk.nimm(
      rohr(
        [
          [0, 0.07, 0],
          [0, 0.2, 0],
        ],
        0.012,
      ),
      'seil',
    );
    const balken = bk.fertig();
    balken.position.set(0, 2.06, 0.24);
    g.add(balken);
    const schale = (inhalt: (q: Bau) => void): THREE.Group => {
      const q = new Bau();
      q.nimm(
        gefaess(
          kurve([
            [0, 0],
            [0.3, 0.02],
            [0.44, 0.13],
          ]),
          0.02,
          40,
        ),
        cu,
        [0, -1.2, 0],
      );
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        q.nimm(
          rohr(
            [
              [0, 0, 0],
              [Math.cos(a) * 0.43, -1.08, Math.sin(a) * 0.43],
            ],
            0.01,
          ),
          'seil',
        );
      }
      inhalt(q);
      const o = q.fertig();
      g.add(o);
      return o;
    };
    const links = schale(() => {}),
      rechts = schale((q) =>
        q.nimm(
          unruhe(
            dreh(
              [
                [0, 0],
                [0.2, 0.01],
                [0.25, 0.14],
                [0.15, 0.3],
                [0.07, 0.36],
                [0.1, 0.42],
                [0, 0.42],
              ],
              26,
            ),
            0.02,
            6,
          ),
          stoff('gewebe', { farbe: '#d2c09a', farbe2: '#b5a076' }),
          [0, -1.18, 0],
        ),
      );
    const w: THREE.Group[] = [0.27, 0.2, 0.15, 0.12].map((s, i) => {
      const q = new Bau();
      q.nimm(kasten(s, s, s, 0.012), stein);
      const o = q.fertig();
      o.position.set([-0.12, 0.13, 0.02, 0.08][i]!, -1.16 + s / 2, [0.03, -0.1, 0.16, 0.19][i]!);
      links.add(o);
      return o;
    });
    const stelle = (s: number): void => {
      const n = Math.round(s * 4),
        last = [0, 0.27, 0.2, 0.15, 0.12].slice(0, n + 1).reduce((a, q) => a + q ** 3, 0),
        soll = 0.27 ** 3 + 0.2 ** 3 + 0.15 ** 3;
      w.forEach((o, i) => {
        o.visible = i < n;
      });
      const k = klemme((last - soll) / soll, -1, 1) * 0.2;
      balken.rotation.z = k;
      links.position.set(-1.33 * Math.cos(k), 2.06 - 1.33 * Math.sin(k), 0.24);
      rechts.position.set(1.33 * Math.cos(k), 2.06 + 1.33 * Math.sin(k), 0.24);
    };
    stelle(0.75);
    return { gruppe: g, blick: [0.3, 0.3, 1], regler: { name: 'Gewichte auflegen', wert: 0.75, stelle } };
  },

  auslegerkanu: () => {
    const b = new Bau(),
      h = holz('#7a5a3b', '#4a3422'),
      m = { lang: 4.4, breit: 0.5, hoch: 0.5, bug: 0.35, heck: 0.35, spiegel: 0.05, flach: 0.1 },
      r = rumpf(m);
    b.nimm(r.schale, stoff('holz', { farbe: '#7f5c3a', farbe2: '#4b331f', doppelseitig: true }), [0, 0.1, 0]);
    b.nimm(deck(m, 0.42, 0.06, 0.94), h, [0, 0.1, 0]);
    // Genähte Planken
    for (let i = 0; i < 26; i++) {
      const u = 0.13 + i * 0.03;
      for (const s of [-1, 1])
        b.nimm(
          rohr(
            [
              [(u - 0.5) * 4.4, r.bord(u) - 0.08, s * (r.breite(u) + 0.012)],
              [(u - 0.5) * 4.4 + 0.03, r.bord(u) + 0.02, s * (r.breite(u) + 0.012)],
            ],
            0.009,
          ),
          'seil',
        );
    }
    b.nimm(
      rohr(
        [
          [-1.5, 0.2, 1.75],
          [-1.2, 0.12, 1.75],
          [1.2, 0.12, 1.75],
          [1.65, 0.26, 1.75],
        ],
        (t) => 0.02 + 0.085 * Math.sin(Math.PI * Math.min(0.98, t * 0.9 + 0.06)),
      ),
      h,
    );
    for (const x of [-0.65, 0.55]) {
      b.nimm(
        rohr(
          [
            [x, 0.68, -0.4],
            [x, 0.7, 0.6],
            [x, 0.56, 1.75],
          ],
          0.032,
        ),
        holz('#a8844f', '#75572f'),
      );
      for (const s of [-1, 1])
        b.nimm(
          rohr(
            [
              [x + s * 0.05, 0.58, 1.72],
              [x + s * 0.13, 0.18, 1.75],
            ],
            0.014,
          ),
          h,
        );
      b.nimm(wickel([x, 0.55, 1.66], [x, 0.57, 1.84], 0.05, 4, 0.012), 'seil');
    }
    for (let i = 0; i < 9; i++)
      b.nimm(
        rohr(
          [
            [-0.62 + i * 0.145, 0.735, 0.2],
            [-0.62 + i * 0.145, 0.7, 1.05],
          ],
          0.022,
        ),
        stoff('stroh', { farbe: '#b99a58', farbe2: '#866a35' }),
      );
    // Krebsscherensegel aus Pandanusmatten
    const a: V3 = [1.35, 0.62, -0.02],
      o: V3 = [0.05, 3.5, -0.12],
      u: V3 = [-1.75, 1.75, -0.35];
    const rand = (p: V3, q: V3, w: number): V3[] =>
      linie([p, [(p[0] + q[0]) / 2 + w * 0.55, (p[1] + q[1]) / 2 + w * 0.42, (p[2] + q[2]) / 2], q], 24);
    const oben = rand(a, o, 0.42),
      unten = rand(a, u, -0.42);
    b.nimm(
      tuch(
        2,
        2,
        (s, v) => {
          const i = v * 23,
            k = Math.floor(Math.min(22, i)),
            f = i - k,
            P = (l: V3[]): V3 => [0, 1, 2].map((d) => l[k]![d]! * (1 - f) + l[k + 1]![d]! * f) as V3,
            p = P(oben),
            q = P(unten),
            w = Math.sin(Math.PI * s) * v,
            ein = Math.sin(Math.PI * s) * 0.55 * v ** 5;
          return [
            p[0] * (1 - s) + q[0] * s + ein * 0.75,
            p[1] * (1 - s) + q[1] * s - ein * 0.75,
            p[2] * (1 - s) + q[2] * s - w * 0.34,
          ];
        },
        24,
        40,
      ),
      stoff('gewebe', { farbe: '#c9a767', farbe2: '#9a7a41', skala: 0.8, doppelseitig: true }),
    );
    for (const l of [oben, unten]) b.nimm(rohr(l, 0.028), holz('#a8844f', '#75572f'));
    b.nimm(
      rohr(
        [
          [0.35, 0.55, 0],
          [0.5, 2.3, 0],
        ],
        0.036,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [0.5, 2.3, 0],
          [0.55, 0.62, 1.72],
        ],
        0.01,
      ),
      'seil',
    );
    b.nimm(
      rohr(
        [
          [-1.2, 1.85, -0.28],
          [-1.5, 0.75, 0.1],
        ],
        0.01,
      ),
      'seil',
    );
    return { gruppe: b.fertig(), blick: [0.4, 0.35, 1] };
  },

  papyrus: () => {
    const g = new THREE.Group(),
      L = 2.6,
      H = 1.15,
      r0 = 0.13;
    // Teilweise geöffnete Rolle: die Fläche läuft in die Windung hinein
    const ort = (u: number, v: number): V3 => {
      const s = u * L,
        y = (0.5 - v) * H;
      if (s < 1.9)
        return [s - 1.2, 0.012 + 0.02 * Math.sin(s * 5) ** 2 + 0.05 * Math.max(0, 0.25 - s) * 4, y];
      const a = (s - 1.9) / r0;
      return [0.7 + Math.sin(a) * r0, 0.012 + r0 - Math.cos(a) * r0, y];
    };
    g.add(
      bildflaeche(
        L,
        H,
        1100,
        (c, B, h) => {
          // Zwei Lagen Streifen, kreuzweise
          const z = zufall(4);
          for (let i = 0; i < 46; i++) {
            c.fillStyle = `rgba(${z() < 0.5 ? '142,108,52' : '236,214,158'},${0.05 + z() * 0.09})`;
            c.fillRect(0, (i / 46) * h, B, h / 46 - 1);
          }
          for (let i = 0; i < 90; i++) {
            c.fillStyle = `rgba(120,88,42,${z() * 0.07})`;
            c.fillRect((i / 90) * B, 0, B / 180, h);
          }
          altern(c, B, h, 4, 1.6);
          for (let s = 0; s < 2; s++)
            zeilen(c, B * (0.06 + s * 0.31), h * 0.12, B * 0.27, 11, h * 0.073, '#231a12', 5 + s, 0.34);
          zeilen(c, B * 0.06, h * 0.12, B * 0.1, 1, h * 0.073, '#8f2c1c', 3, 0.34);
          zeilen(c, B * 0.37, h * 0.485, B * 0.12, 1, h * 0.073, '#8f2c1c', 8, 0.34);
        },
        ort,
        { grund: '#d9bd82', nu: 160, nv: 4 },
      ),
    );
    const b = new Bau(),
      pa = stoff('papyrus', { farbe: '#d2b577', farbe2: '#a98a4b' });
    b.nimm(
      rohr(
        [
          [0.7, 0.135, -H / 2 + 0.01],
          [0.7, 0.135, H / 2 - 0.01],
        ],
        0.115,
        { seg: 30 },
      ),
      pa,
    );
    // Stängel: dreikantig, mit Schopf
    const halm = stoff('glatt', { farbe: '#7d9450', rau: 0.6 });
    for (let i = 0; i < 3; i++) {
      const z = -0.95 - i * 0.16,
        e = 0.95 - i * 0.12;
      b.nimm(
        rohr(
          [
            [-1.5 - i * 0.05, 0.06, z],
            [e, 0.06, z - 0.02],
          ],
          0.055,
          { seg: 3 },
        ),
        halm,
      );
      for (let k = 0; k < 30; k++) {
        const a = (k / 30) * 6.283;
        b.nimm(
          rohr(
            [
              [e, 0.06, z],
              [e + 0.3, 0.09 + Math.max(0, Math.sin(a)) * 0.13, z + Math.cos(a) * 0.13],
              [e + 0.62, 0.05 + Math.max(0, Math.sin(a)) * 0.24, z + Math.cos(a) * 0.3],
            ],
            0.008,
            { seg: 4, stuecke: 6 },
          ),
          halm,
        );
      }
    }
    for (let i = 0; i < 6; i++)
      b.nimm(
        quader(0.9, 0.012, 0.09),
        stoff('papyrus', { farbe: '#dcd1a0', farbe2: '#b7a567' }),
        [-1.05 + (i % 2) * 0.05, 0.01 + i * 0.012, 0.95 + i * 0.035],
        [0, i * 9 - 20, 0],
      );
    // Binse und Farbnapf
    b.nimm(
      rohr(
        [
          [0.5, 0.03, 0.85],
          [1.3, 0.03, 1.05],
        ],
        0.02,
      ),
      'stroh',
    );
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.13, 0.01],
          [0.16, 0.1],
        ],
        0.02,
        24,
      ),
      stoff('stein', { farbe: '#cfc7b5' }),
      [0.2, 0, 1.05],
    );
    b.nimm(zyl(0.12, 0.12, 0.01, 20), 'schwarz', [0.2, 0.065, 1.05]);
    g.add(b.fertig());
    return { gruppe: g, blick: [0.1, 0.9, 0.9] };
  },

  seide: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(3),
      kokon = stoff('fell', { farbe: '#efe6cf', farbe2: '#d2c39d', skala: 0.7, relief: 0.35 }),
      h = holz();
    const k = (): Geo =>
      dreh(
        kurve(
          [
            [0, -0.17],
            [0.085, -0.13],
            [0.1, -0.02],
            [0.095, 0.03],
            [0.1, 0.09],
            [0.07, 0.15],
            [0, 0.17],
          ],
          20,
        ),
        16,
      );
    b.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.42, 0.01],
          [0.72, 0.2],
          [0.8, 0.44],
        ]),
        0.05,
        50,
      ),
      ton('#6b5444', '#45352a'),
      [-0.95, 0, 0.2],
    );
    b.nimm(
      zyl(0.72, 0.72, 0.02, 40),
      stoff('wasser', { farbe: '#5a6f70', farbe2: '#384a4c' }),
      [-0.95, 0.35, 0.2],
    );
    const start: V3[] = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.18 * Math.sqrt(i) + 0.05,
        p: V3 = [-0.95 + Math.cos(a) * r, 0.38, 0.2 + Math.sin(a) * r];
      b.nimm(k(), kokon, p, [zwischen(z, 70, 100), i * 47, 0]);
      start.push(p);
    }
    for (let i = 0; i < 6; i++)
      b.nimm(k(), kokon, [0.05 + (i % 3) * 0.3, 0.1, 1.0 + Math.floor(i / 3) * 0.24], [88, 0, i * 57]);
    // Gestell mit Haspel
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [0.95, 0, s * 0.62],
            [1.1, 1.25, s * 0.55],
          ],
          0.045,
        ),
        h,
      );
      b.nimm(
        rohr(
          [
            [1.5, 0, s * 0.62],
            [1.1, 1.25, s * 0.55],
          ],
          0.045,
        ),
        h,
      );
    }
    b.nimm(
      rohr(
        [
          [-0.4, 0, 0],
          [-0.38, 1.35, 0],
        ],
        0.035,
      ),
      h,
    );
    b.nimm(ring(0.045, 0.012, 20, 8), 'messing', [-0.38, 1.38, 0], [0, 90, 0]);
    g.add(b.fertig());
    const hb = new Bau();
    hb.nimm(
      rohr(
        [
          [0, 0, -0.72],
          [0, 0, 0.72],
        ],
        0.04,
      ),
      h,
    );
    hb.nimm(
      rohr(
        [
          [0, 0, 0.72],
          [0.16, 0.2, 0.74],
          [0.17, 0.22, 0.95],
        ],
        0.025,
      ),
      h,
    );
    for (let i = 0; i < 6; i++) {
      const a = i * 60;
      for (const s of [-1, 1])
        hb.nimm(
          rohr(
            [
              [0, 0, s * 0.3],
              [0.62, 0, s * 0.3],
            ],
            0.024,
          ),
          h,
          [0, 0, 0],
          [0, 0, a],
        );
      hb.nimm(
        rohr(
          [
            [0.62, 0, -0.38],
            [0.62, 0, 0.38],
          ],
          0.026,
        ),
        h,
        [0, 0, 0],
        [0, 0, a],
      );
    }
    const sechs = (r: number): V3[] =>
      Array.from({ length: 7 }, (_, i) => [
        Math.cos((i * Math.PI) / 3) * r,
        Math.sin((i * Math.PI) / 3) * r,
        0,
      ]);
    const seide = stoff('glatt', { farbe: '#f3ead0', rau: 0.28 });
    for (let i = 0; i < 15; i++) {
      const l = sechs(0.655 + (i % 3) * 0.012);
      for (let q = 0; q < 6; q++)
        hb.nimm(rohr([l[q]!, l[q + 1]!], 0.012, { seg: 5, stuecke: 1 }), seide, [0, 0, -0.1 + i * 0.014]);
    }
    const haspel = hb.fertig();
    haspel.position.set(1.1, 1.29, 0);
    g.add(haspel);
    const f = new Faeden(start.length + 1, 0.0045, seide);
    start.forEach((p, i) => f.setze(i, [p[0], 0.4, p[2]], [-0.38, 1.38, 0]));
    g.add(f.netz);
    const zieh = (w: number): void => {
      haspel.rotation.z = -w;
      const r = 0.6 + 0.05 * Math.abs(Math.cos(w * 3));
      f.setze(start.length, [-0.38, 1.38, 0], [1.1 - 0.1, 1.29 + r, 0]);
    };
    zieh(0.2);
    return { gruppe: g, blick: [0.3, 0.4, 1], laeuft: true, takt: (_d, t) => (zieh(t * 1.3), true) };
  },

  pyramide: () => {
    const b = new Bau(),
      z = zufall(3),
      N = 22,
      s = 0.17,
      stein = stoff('stein', { farbe: '#c9b588', farbe2: '#a48f63', relief: 0.5 });
    b.nimm(quader(6.2, 0.1, 6.2), stoff('sand', { farbe: '#cdb07a', farbe2: '#a98d58' }), [0.4, -0.05, 0.4]);
    // Kernblöcke Lage für Lage; nur sichtbare Steine werden gebaut
    const hoch = 15;
    for (let j = 0; j < hoch; j++) {
      const n = N - j,
        h = n * s * 0.5;
      for (let i = 0; i < n; i++)
        for (let k = 0; k < n; k++) {
          const rand = i === 0 || k === 0 || i === n - 1 || k === n - 1;
          if (!rand && j < hoch - 1) continue;
          if (j === hoch - 1 && z() < 0.25) continue;
          b.nimm(
            kasten(
              s * zwischen(z, 0.93, 0.99),
              0.155 * zwischen(z, 0.94, 1),
              s * zwischen(z, 0.93, 0.99),
              0.008,
            ),
            stein,
            [-h + (i + 0.5) * s, 0.08 + j * 0.155, -h + (k + 0.5) * s],
          );
        }
    }
    // Verkleidung aus feinem Kalkstein, links unten begonnen
    const W = ((N + 1) * s) / 2 + 0.035,
      H = (N + 1) * 0.155,
      d = (y: number): number => W * (1 - y / H);
    b.nimm(
      tuch(
        3,
        1,
        (u, v) => {
          const y = v * 1.15,
            q = d(y);
          return [-q, y, -q + u * 2 * q];
        },
        2,
        2,
      ),
      stoff('stein', { farbe: '#e6dcc0', farbe2: '#d3c7a4', relief: 0.12, rau: 0.6, doppelseitig: true }),
    );
    b.nimm(
      tuch(
        3,
        1,
        (u, v) => {
          const y = v * 1.15,
            q = d(y);
          return [-q + u * q * 0.8, y, q];
        },
        2,
        2,
      ),
      stoff('stein', { farbe: '#e6dcc0', farbe2: '#d3c7a4', relief: 0.12, rau: 0.6, doppelseitig: true }),
    );
    // Rampe entlang der Vorderseite
    const ramp: P2[] = [
      [-1.2, 0],
      [3.2, 0],
      [-1.2, 1.35],
    ];
    b.nimm(
      unruhe(extr(ramp, 0.5, { fase: 0.01 }), 0.015, 5),
      stoff('lehm', { farbe: '#a98a58', farbe2: '#86693f' }),
      [0.55, 0, 2.45],
    );
    // Schlitten mit Block
    for (const [x, y] of [
      [2.4, 0.42],
      [1.3, 0.76],
    ] as const) {
      b.teil(
        'schlitten',
        (q) => {
          q.nimm(kasten(0.26, 0.17, 0.2, 0.01), kalk(), [0, 0.13, 0]);
          for (const u of [-1, 1])
            q.nimm(
              rohr(
                [
                  [0.2, 0.02, u * 0.075],
                  [-0.16, 0.02, u * 0.075],
                  [-0.24, 0.07, u * 0.075],
                ],
                0.018,
              ),
              holz(),
            );
          q.nimm(
            rohr(
              [
                [-0.22, 0.06, 0],
                [-0.75, 0.1, 0],
              ],
              0.008,
            ),
            'seil',
          );
        },
        [x, y, 2.45],
        [0, 0, -17],
      );
    }
    for (let i = 0; i < 14; i++)
      b.nimm(
        kasten(0.18, 0.15, 0.17, 0.01),
        kalk(),
        [2.5 + (i % 4) * 0.24, 0.075, 1.0 + Math.floor(i / 4) * 0.25],
        [0, zwischen(z, -12, 12), 0],
      );
    return { gruppe: b.fertig(), blick: [0.45, 0.5, 1] };
  },

  kanalisation: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(5),
      ziegel = [
        stoff('ton', { farbe: '#b5714c', farbe2: '#8c4f35', relief: 0.8 }),
        stoff('ton', { farbe: '#a4603f', farbe2: '#7d452e', relief: 0.8 }),
      ];
    const Z = (x: number, y: number, zz: number, quer = false, b2 = 0.27): void =>
      void b.nimm(
        kasten(quer ? 0.13 : b2 * 0.97, 0.064, quer ? b2 * 0.97 : 0.13, 0.006),
        ziegel[z() < 0.6 ? 0 : 1]!,
        [x, y, zz],
        [0, zwischen(z, -0.8, 0.8), 0],
      );
    b.nimm(
      extr(
        [
          [-1.6, 0],
          [1.6, 0],
          [1.6, 0.9],
          [0.52, 0.9],
          [0.52, 0.2],
          [-0.02, 0.2],
          [-0.02, 0.9],
          [-1.6, 0.9],
        ],
        3.4,
      ),
      erde('#95794f', '#725c3b'),
      [0, 0, 0],
      [0, 0, 0],
    );
    // Rinne aus gebrannten Ziegeln
    for (let k = 0; k < 13; k++) {
      const q = -1.57 + k * 0.262;
      for (let j = 0; j < 10; j++) {
        Z(0.03, 0.27 + j * 0.068, q + (j % 2) * 0.13, true);
        Z(0.47, 0.27 + j * 0.068, q + (j % 2) * 0.13, true);
      }
      for (let i = 0; i < 3; i++) Z(0.12 + i * 0.13, 0.225, q, true);
    }
    b.nimm(
      quader(0.31, 0.015, 3.36, 'y'),
      stoff('wasser', { farbe: '#5c6a55', farbe2: '#3b463a' }),
      [0.25, 0.31, 0],
    );
    // Deckplatten, vorn abgenommen
    for (let k = 0; k < 6; k++)
      b.nimm(
        unruhe(kasten(0.72, 0.09, 0.3, 0.015), 0.012, 6, k),
        kalk(),
        [0.25, 0.97, -1.52 + k * 0.32],
        [0, zwischen(z, -2, 2), 0],
      );
    b.nimm(unruhe(kasten(0.72, 0.09, 0.3, 0.015), 0.012, 6, 9), kalk(), [1.05, 1.0, 0.95], [0, 34, 5]);
    // Hauswand mit Auslass
    for (let j = 0; j < 17; j++)
      for (let k = 0; k < 13; k++) {
        const y = 0.94 + j * 0.068,
          q = -1.57 + k * 0.262 + (j % 2) * 0.13;
        if (q > 1.6 || (j < 4 && Math.abs(q - 0.55) < 0.16) || (j > 13 && q > 0.7 + z() * 0.5)) continue;
        Z(-0.55, y, q, true);
      }
    b.nimm(huelse(0.12, 0.085, 0.9), ton('#b9794f', '#8f5637'), [-0.32, 0.98, 0.55], [0, 0, 62]);
    g.add(b.fertig());
    return { gruppe: g, blick: [0.7, 0.6, 0.85] };
  },

  kalender: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      stein = stoff('stein', { farbe: '#cbb98f', farbe2: '#ab966a', relief: 0.35 }),
      farben = ['#4f7f86', '#7a8f45', '#c08a3c'];
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [1.72, 0],
            [1.76, 0.07],
            [1.72, 0.15],
            [0, 0.15],
          ],
          90,
          { knick: 0.5 },
        ),
        0.008,
        4,
      ),
      stein,
    );
    // Zwölf Monate zu dreißig Tagen; drei Jahreszeiten zu vier Monaten
    const punkte: V3[] = [];
    for (let m = 0; m < 12; m++) {
      for (let d = 0; d < 30; d++) {
        const q = Math.floor(d / 10),
          e = d % 10,
          W = ((m + 0.19 + q * 0.31) / 12) * 6.283 - Math.PI / 2,
          R = 0.62 + e * 0.094;
        const p: V3 = [Math.cos(W) * R, 0.16, Math.sin(W) * R];
        punkte.push(p);
        b.nimm(
          kugel(0.026, [1, 0.6, 1], 8),
          stoff('glatt', { farbe: farben[Math.floor(m / 4)]!, rau: 0.5 }),
          p,
        );
      }
      const w = (m / 12) * 360;
      b.nimm(
        quader(1.12, 0.012, m % 4 ? 0.012 : 0.034),
        stoff('glatt', { farbe: '#4a3a26' }),
        [
          Math.cos((w * Math.PI) / 180 - Math.PI / 2) * 1.05,
          0.153,
          Math.sin((w * Math.PI) / 180 - Math.PI / 2) * 1.05,
        ],
        [0, 90 - w, 0],
      );
    }
    // Fünf Zusatztage außerhalb der Monate
    for (let i = 0; i < 5; i++) {
      const W = -Math.PI / 2 + (i - 2) * 0.24,
        p: V3 = [Math.cos(W) * 0.36, 0.17, Math.sin(W) * 0.36];
      punkte.push(p);
      b.nimm(kugel(0.045, [1, 0.6, 1], 10), stoff('glatt', { farbe: '#a5412c', rau: 0.4 }), p);
    }
    b.nimm(kugel(0.13, [1, 0.45, 1]), 'gold', [0, 0.17, 0]);
    g.add(b.fertig());
    const q = new Bau();
    q.nimm(
      dreh(
        [
          [0, 0],
          [0.02, 0.05],
          [0.028, 0.5],
          [0, 0.52],
        ],
        16,
      ),
      'schwarz',
    );
    q.nimm(kugel(0.1), 'gold', [0, 0.56, 0]);
    const stift = q.fertig();
    g.add(stift);
    const stelle = (s: number): void => {
      stift.position.set(...punkte[Math.min(364, Math.floor(s * 365))]!);
    };
    stelle(0.12);
    return { gruppe: g, blick: [0, 1, 0.75], regler: { name: 'Tag im Jahr', wert: 0.12, stelle } };
  },

  glas: () => {
    const g = new THREE.Group(),
      b = new Bau();
    // Sandkerngefäß: Lotosbecher-Amphore mit gekämmten Fäden
    const p = kurve(
        [
          [0.1, 0],
          [0.3, 0.1],
          [0.5, 0.55],
          [0.46, 0.95],
          [0.24, 1.25],
          [0.19, 1.55],
          [0.27, 1.72],
        ],
        70,
      ),
      laenge = p.length - 1;
    g.add(
      bildflaeche(
        3,
        2,
        1400,
        (c, B, H) => {
          c.fillStyle = '#17489a';
          c.fillRect(0, 0, B, H);
          const reihe = (y0: number, y1: number, farben: string[], n: number): void => {
            for (let i = 0; i < n; i++) {
              c.strokeStyle = farben[i % farben.length]!;
              c.lineWidth = H * 0.0135;
              c.beginPath();
              for (let x = 0; x <= B; x += 3) {
                const k = (x / B) * 26,
                  w = Math.abs((k % 2) - 1),
                  y = H * (1 - (y0 + ((y1 - y0) * (i + 0.5)) / n) + (w ** 1.6 - 0.4) * 0.035);
                if (x) c.lineTo(x, y);
                else c.moveTo(x, y);
              }
              c.stroke();
            }
          };
          reihe(0.3, 0.62, ['#e8c23e', '#dfe9ea', '#58b3bd'], 9);
          reihe(0.83, 0.9, ['#e8c23e', '#58b3bd'], 2);
          c.fillStyle = '#e8c23e';
          c.fillRect(0, 0, B, H * 0.022);
          c.fillRect(0, H * 0.972, B, H * 0.03);
        },
        (u, v) => {
          const i = v * laenge,
            k = Math.min(laenge - 1, Math.floor(i)),
            f = i - k,
            r = p[k]![0] * (1 - f) + p[k + 1]![0] * f,
            y = p[k]![1] * (1 - f) + p[k + 1]![1] * f,
            a = u * 6.2832;
          return [-0.55 + Math.cos(a) * r, 0.16 + y, -Math.sin(a) * r];
        },
        { rau: 0.18, nu: 90, nv: 80 },
      ),
    );
    const blau = stoff('glatt', { farbe: '#17489a', rau: 0.16, klarlack: 1 }),
      gelb = stoff('glatt', { farbe: '#e8c23e', rau: 0.2 });
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.3, 0],
          [0.26, 0.05],
          [0.09, 0.1],
          [0.1, 0.18],
        ],
        40,
      ),
      blau,
      [-0.55, 0, 0],
    );
    b.nimm(ring(0.27, 0.025, 40, 10), gelb, [-0.55, 1.88, 0], [90, 0, 0]);
    b.nimm(
      dreh(
        [
          [0.25, 0],
          [0.18, -0.12],
          [0, -0.13],
        ],
        30,
      ),
      stoff('glatt', { farbe: '#0b1f45', rau: 0.3, doppelseitig: true }),
      [-0.55, 1.87, 0],
    );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [-0.55 + s * 0.2, 1.62, 0],
            [-0.55 + s * 0.42, 1.58, 0],
            [-0.55 + s * 0.45, 1.3, 0],
          ],
          0.032,
        ),
        blau,
      );
    // Rohglasbarren und die Zutaten
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.42, 0.01],
            [0.46, 0.14],
            [0.42, 0.26],
            [0, 0.27],
          ],
          50,
          { knick: 0.6 },
        ),
        0.012,
        6,
      ),
      stoff('glatt', { farbe: '#1d55ae', rau: 0.12, klarlack: 1 }),
      [0.75, 0, -0.35],
    );
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.42, 0.01],
            [0.46, 0.14],
            [0.42, 0.26],
            [0, 0.27],
          ],
          50,
          { knick: 0.6, von: 0.4, bis: 5.2 },
        ),
        0.012,
        6,
      ),
      stoff('glatt', { farbe: '#9c2a24', rau: 0.14, klarlack: 1 }),
      [1.55, 0, 0.35],
    );
    g.add(b.fertig());
    g.add(
      haufen(
        kugel(0.02, [1, 0.9, 1], 5),
        stoff('glatt', { farbe: '#e6dcc4', rau: 0.6 }),
        420,
        0.36,
        0.2,
        [0.25, 0, 0.85],
        { seed: 4 },
      ),
      haufen(
        kugel(0.02, [1, 0.7, 1], 5),
        stoff('glatt', { farbe: '#77716a', rau: 1 }),
        320,
        0.3,
        0.15,
        [-0.45, 0, 1.0],
        { seed: 5 },
      ),
    );
    return { gruppe: g, blick: [0.15, 0.45, 1] };
  },

  schaduf: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      lehm = stoff('lehm', { farbe: '#a88455', farbe2: '#80613c' });
    const profil: P2[] = [
      [-2.3, 0],
      [2.3, 0],
      [2.3, 0.4],
      [1.35, 0.42],
      [1.05, 0.85],
      [-0.4, 1.0],
      [-2.3, 1.02],
    ];
    b.nimm(unruhe(extr(profil, 1.8, { fase: 0.02 }), 0.02, 4), erde('#a08150', '#7b623c'));
    b.nimm(
      quader(1.05, 0.02, 1.76, 'y'),
      stoff('wasser', { farbe: '#4f8088', farbe2: '#2c535b' }),
      [1.8, 0.47, 0],
    );
    b.nimm(
      quader(1.6, 0.02, 0.2, 'y'),
      stoff('wasser', { farbe: '#4f8088', farbe2: '#2c535b' }),
      [-1.4, 1.03, 0.45],
    );
    for (const s of [-1, 1])
      b.nimm(
        unruhe(
          dreh(
            [
              [0, 0],
              [0.16, 0],
              [0.12, 1.2],
              [0.09, 1.4],
              [0, 1.42],
            ],
            18,
          ),
          0.012,
          6,
        ),
        lehm,
        [-0.15, 0.95, s * 0.42],
      );
    b.nimm(
      rohr(
        [
          [-0.15, 2.28, -0.5],
          [-0.15, 2.28, 0.5],
        ],
        0.045,
      ),
      h,
    );
    g.add(b.fertig());
    const bk = new Bau();
    bk.nimm(
      rohr(
        [
          [-1.35, 0, 0],
          [0, 0.03, 0],
          [1.95, 0, 0],
        ],
        (t) => 0.06 - 0.025 * t,
      ),
      h,
    );
    bk.nimm(unruhe(kugel(0.27, [1.15, 1, 1], 24), 0.03, 6), lehm, [-1.3, -0.06, 0]);
    const balken = bk.fertig(),
      eb = new Bau();
    balken.position.set(-0.15, 2.38, 0);
    eb.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.12, 0.02],
          [0.17, 0.16],
          [0.15, 0.27],
        ]),
        0.015,
        30,
      ),
      stoff('leder', { farbe: '#6d4a30', farbe2: '#432c1b', doppelseitig: true }),
    );
    eb.nimm(ring(0.15, 0.015, 30, 8, Math.PI), 'seil', [0, 0.26, 0]);
    const eimer = eb.fertig(),
      seil = new Faeden(1, 0.014, stoff('seil'));
    g.add(balken, eimer, seil.netz);
    const stelle = (s: number): void => {
      // Hinunterziehen, füllen, heben lassen
      const w = -0.32 + 0.62 * s;
      balken.rotation.z = w;
      const o: V3 = [-0.15 + Math.cos(w) * 1.93, 2.38 + Math.sin(w) * 1.93, 0],
        y = 0.32 + s * 1.12;
      eimer.position.set(o[0], y, 0);
      seil.setze(0, [o[0], y + 0.4, 0], o);
    };
    stelle(0.55);
    return { gruppe: g, blick: [0.2, 0.3, 1], regler: { name: 'Eimer heben', wert: 0.55, stelle } };
  },

  pferd: () => {
    const b = new Bau();
    pferdekoerper(b);
    // Zaum mit Geweihknebeln
    const leder = stoff('leder', { farbe: '#c08a50', farbe2: '#8a5c30' });
    const um = (x: number, y: number, r: number, w: number, fl: number): void =>
      void b.nimm(ring(r, 0.011, 30, 8), leder, [x, y, 0], [90, 0, w], [1, fl, 1]);
    um(1.27, 1.65, 0.108, -44, 0.86);
    um(1.03, 1.88, 0.15, -14, 0.76);
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [1.03, 1.95, s * 0.1],
            [1.17, 1.76, s * 0.105],
            [1.3, 1.6, s * 0.09],
          ],
          0.01,
        ),
        leder,
      );
      b.nimm(
        rohr(
          [
            [1.24, 1.52, s * 0.098],
            [1.31, 1.59, s * 0.102],
            [1.34, 1.7, s * 0.098],
          ],
          (t) => 0.018 - 0.009 * t,
        ),
        'horn',
      );
      b.nimm(
        rohr(
          [
            [1.3, 1.6, s * 0.1],
            [1.05, 1.45, s * 0.2],
            [0.72, 1.62, s * 0.16],
            [0.62, 1.66, 0],
          ],
          0.009,
        ),
        leder,
      );
    }
    return { gruppe: b.fertig(), blick: [0.55, 0.16, 1] };
  },

  streitwagen: () => {
    const b = new Bau(),
      h = holz('#a87c4c', '#6f4c2b'),
      R = 0.82,
      haut = stoff('leder', { farbe: '#a5482f', farbe2: '#6f2c1c', doppelseitig: true });
    for (const s of [-1, 1]) {
      b.nimm(speichenrad(R, { speichen: 6, felge: 0.075, breit: 0.075, nabe: 0.095 }), h, [
        -0.15,
        R,
        s * 0.98,
      ]);
      b.nimm(ring(R, 0.02, 70, 8), 'leder', [-0.15, R, s * 0.98]);
      b.nimm(zyl(0.11, 0.09, 0.32, 24), h, [-0.15, R, s * 1.02], [90, 0, 0]);
    }
    b.nimm(
      rohr(
        [
          [-0.15, R, -1.25],
          [-0.15, R, 1.25],
        ],
        0.05,
      ),
      h,
    );
    // Leichter Korb mit Boden aus Lederriemen
    const D: V3[] = linie(
      [
        [-0.45, R + 0.1, 0.55],
        [0.35, R + 0.1, 0.55],
        [0.55, R + 0.1, 0],
        [0.35, R + 0.1, -0.55],
        [-0.45, R + 0.1, -0.55],
      ],
      50,
    );
    b.nimm(rohr([...D, D[0]!], 0.035), h);
    for (let i = 0; i < 11; i++)
      b.nimm(quader(0.92, 0.012, 0.05), 'leder', [
        0.02 - Math.abs(i - 5) * 0.012,
        R + 0.11,
        -0.45 + i * 0.09,
      ]);
    const O = D.map(([x, y, z]) => [x * 1.05, y + 0.72 - 0.12 * Math.max(0, -x), z * 1.02] as V3);
    b.nimm(rohr(O, 0.028), h);
    for (let i = 4; i < 50; i += 7) b.nimm(rohr([D[i]!, O[i]!], 0.022), h);
    b.nimm(
      tuch(
        2,
        0.6,
        (u, v) => {
          const i = 10 + u * 29,
            k = Math.floor(i),
            f = i - k,
            a = D[k]!,
            c = D[Math.min(49, k + 1)]!,
            x = a[0] * (1 - f) + c[0] * f,
            z = a[2] * (1 - f) + c[2] * f;
          return [x * (1.01 + 0.04 * v), R + 0.12 + v * 0.55, z * 1.01];
        },
        40,
        6,
      ),
      haut,
    );
    // Deichsel und Joch
    b.nimm(
      rohr(
        [
          [-0.5, R + 0.04, 0],
          [0.7, R + 0.02, 0],
          [1.5, R + 0.42, 0],
          [2.9, R + 0.52, 0],
        ],
        0.042,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [2.8, R + 0.42, -0.85],
          [2.8, R + 0.62, -0.45],
          [2.8, R + 0.56, 0],
          [2.8, R + 0.62, 0.45],
          [2.8, R + 0.42, 0.85],
        ],
        0.036,
      ),
      h,
    );
    for (const s of [-1, 1])
      for (const q of [-0.16, 0.16])
        b.nimm(
          rohr(
            [
              [2.8, R + 0.66, s * 0.45],
              [2.82, R + 0.4, s * 0.45 + q],
              [2.82, R + 0.12, s * 0.45 + q * 1.5],
            ],
            0.024,
          ),
          h,
        );
    b.nimm(
      rohr(
        [
          [2.8, 0, 0],
          [2.78, R + 0.5, 0],
        ],
        0.03,
      ),
      holz('#4a3a2c', '#2d231a'),
    );
    // Köcher
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.07, 0],
          [0.09, 0.62],
        ],
        0.012,
        20,
      ),
      haut,
      [0.15, R + 0.12, 0.66],
      [-6, 0, 24],
    );
    return { gruppe: b.fertig(), blick: [0.45, 0.3, 1] };
  },

  sexagesimal: () => {
    const b = new Bau();
    // Nach der Tafel YBC 7289: Quadrat, Diagonale und √2 zur Basis 60
    const m: Maler = (c, B) => {
      c.strokeStyle = '#2c2c2c';
      c.lineWidth = B * 0.012;
      const o = B * 0.47,
        r = B * 0.33;
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI) / 2 - Math.PI / 2 + 0.06;
        c.lineTo(o + Math.cos(a) * r, o + Math.sin(a) * r);
      }
      c.moveTo(o - r, o + 0.0);
      c.lineTo(o + r, o);
      c.moveTo(o, o - r);
      c.lineTo(o, o + r);
      c.stroke();
      const s = B * 0.092;
      c.save();
      c.translate(B * 0.2, B * 0.3);
      c.rotate(-0.72);
      keilzahl(c, 0, 0, s * 1.1, 30);
      c.restore();
      let x = B * 0.17;
      for (const n of [1, 24, 51, 10]) x += keilzahl(c, x, o - B * 0.012, s, n) + B * 0.045;
      x = B * 0.31;
      for (const n of [42, 25, 35]) x += keilzahl(c, x, o + B * 0.12, s * 0.86, n) + B * 0.04;
    };
    b.nimm(
      scheibenrelief(1, 0.3, 900, 0.045, m, { nu: 340, weich: 2, unrund: 0.012 }),
      ton('#a9835b', '#856140', 0.3),
    );
    b.nimm(
      verforme(
        rohr(
          [
            [0, 0, 0],
            [0, 0, 1.25],
          ],
          0.05,
          { seg: 12, stuecke: 30 },
        ),
        (v) => {
          if (v.z > 0.95) v.y = Math.min(v.y, 0.05 - (v.z - 0.95) * 0.24);
        },
      ),
      stoff('stroh', { farbe: '#c7a75e', farbe2: '#8b6c33' }),
      [1.25, 0.05, -0.5],
      [0, -14, 0],
    );
    return { gruppe: b.fertig(), blick: [0.08, 1, 0.6] };
  },

  alphabet: () => {
    const b = new Bau();
    // Fünf Zeichen auf ihrem Weg: protosinaitisch, phönizisch, lateinisch
    const m: Maler = (c, B, H) => {
      c.strokeStyle = c.fillStyle = '#080808';
      c.lineCap = c.lineJoin = 'round';
      c.lineWidth = B * 0.013;
      const S = B * 0.075,
        X = (i: number): number => B * (0.13 + i * 0.185),
        Y = [H * 0.2, H * 0.51, H * 0.81];
      const zug = (i: number, j: number, ...l: (readonly [number, number])[][]): void =>
        l.forEach((p) => form(c, p, X(i), Y[j]!, S, false));
      const kreis2 = (i: number, j: number, r: number, voll = false): void => {
        c.beginPath();
        c.arc(X(i), Y[j]!, r * S, 0, 7);
        if (voll) c.fill();
        else c.stroke();
      };
      zug(
        0,
        0,
        [
          [-0.8, -0.8],
          [-0.62, -0.25],
          [-0.3, -0.1],
          [0.3, -0.1],
          [0.62, -0.25],
          [0.8, -0.8],
        ],
        [
          [-0.36, -0.08],
          [0, 0.95],
          [0.36, -0.08],
        ],
      );
      zug(
        0,
        1,
        [
          [0.75, -0.75],
          [-0.7, 0],
          [0.75, 0.75],
        ],
        [
          [0.3, -1],
          [0.3, 1],
        ],
      );
      zug(
        0,
        2,
        [
          [-0.75, 0.95],
          [0, -0.95],
          [0.75, 0.95],
        ],
        [
          [-0.46, 0.25],
          [0.46, 0.25],
        ],
      );
      zug(1, 0, [
        [-0.7, 0.75],
        [-0.7, -0.75],
        [0.7, -0.75],
        [0.7, 0.75],
        [-0.2, 0.75],
      ]);
      zug(1, 1, [
        [-0.45, 0.95],
        [0.45, 0.55],
        [0.5, -0.9],
        [-0.35, -0.55],
        [0.48, -0.1],
      ]);
      zug(
        1,
        2,
        [
          [-0.5, 0.95],
          [-0.5, -0.95],
          [0.2, -0.95],
          [0.5, -0.7],
          [0.5, -0.3],
          [0.2, -0.05],
          [-0.5, -0.05],
        ],
        [
          [0.2, -0.05],
          [0.62, 0.2],
          [0.62, 0.7],
          [0.3, 0.95],
          [-0.5, 0.95],
        ],
      );
      zug(2, 0, [
        [-1, 0.2],
        [-0.66, -0.3],
        [-0.33, 0.2],
        [0, -0.3],
        [0.33, 0.2],
        [0.66, -0.3],
        [1, 0.2],
      ]);
      zug(2, 1, [
        [-0.75, -0.3],
        [-0.4, -0.75],
        [-0.1, -0.25],
        [0.2, -0.75],
        [0.5, -0.2],
        [0.3, 1],
      ]);
      zug(2, 2, [
        [-0.75, 0.95],
        [-0.6, -0.95],
        [0, 0.3],
        [0.6, -0.95],
        [0.75, 0.95],
      ]);
      c.beginPath();
      c.ellipse(X(3), Y[0]!, S * 0.95, S * 0.5, 0, 0, 7);
      c.stroke();
      kreis2(3, 0, 0.17, true);
      kreis2(3, 1, 0.72);
      kreis2(3, 2, 0.88);
      c.beginPath();
      c.arc(X(4) + S * 0.1, Y[0]! - S * 0.2, S * 0.62, 0.9, 6.0);
      c.stroke();
      zug(
        4,
        0,
        [
          [0.5, 0.3],
          [0.35, 0.95],
        ],
        [
          [-0.35, 0.3],
          [-0.3, 0.95],
        ],
        [
          [0.7, -0.35],
          [0.9, -0.05],
          [0.6, 0.02],
        ],
      );
      zug(4, 1, [
        [0.45, 1],
        [0.4, -0.85],
        [-0.55, -0.35],
        [0.4, 0.1],
      ]);
      zug(
        4,
        2,
        [
          [-0.5, 0.95],
          [-0.5, -0.95],
          [0.25, -0.95],
          [0.55, -0.65],
          [0.55, -0.25],
          [0.25, 0.02],
          [-0.5, 0.02],
        ],
        [
          [0.1, 0.02],
          [0.65, 0.95],
        ],
      );
      c.lineWidth = B * 0.004;
      c.strokeStyle = '#4a4a4a';
      for (const y of [0.355, 0.66]) {
        c.beginPath();
        c.moveTo(B * 0.05, H * y);
        c.lineTo(B * 0.95, H * y);
        c.stroke();
      }
    };
    const o = new Bau(),
      st = stoff('ton', { farbe: '#c39a68', farbe2: '#9f774a', relief: 0.6, p: [0, 0, 0, 0] });
    o.nimm(
      relief(
        2.6,
        1.75,
        1000,
        0.045,
        m,
        (u, v, d) => {
          const k = Math.max(0, 1 - Math.abs(2 * u - 1) ** 16) * Math.max(0, 1 - Math.abs(2 * v - 1) ** 16);
          return [
            (u - 0.5) * 2.6 + 0.03 * Math.sin(v * 9),
            v * 1.75 + 0.03 * Math.sin(u * 11),
            0.06 + 0.1 * k ** 0.4 + d,
          ];
        },
        { nu: 320, weich: 2 },
      ),
      st,
    );
    o.nimm(unruhe(kasten(2.56, 1.72, 0.3, 0.05), 0.02, 3), st, [0, 0.875, -0.08]);
    lehne(b, o.fertig(), 1.75, 12);
    return { gruppe: b.fertig(), blick: [0.12, 0.25, 1] };
  },

  chirurgie: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      br = stoff('metall', { farbe: '#c49a5a', farbe2: '#6d5a36', p: [0.2, 0, 0, 0], rau: 0.32 });
    g.add(
      bogen(
        2.5,
        1.35,
        1100,
        (c, B, H) => {
          const z = zufall(4);
          for (let i = 0; i < 60; i++) {
            c.fillStyle = `rgba(120,86,40,${z() * 0.09})`;
            c.fillRect(0, (i / 60) * H, B, H / 90);
          }
          altern(c, B, H, 4, 1.5);
          for (let s = 0; s < 2; s++) {
            zeilen(c, B * (0.05 + s * 0.47), H * 0.1, B * 0.42, 13, H * 0.064, '#231a12', 5 + s, 0.36);
            for (const j of [0, 5, 9]) {
              c.fillStyle = '#d8bd84';
              c.fillRect(B * (0.05 + s * 0.47), H * (0.095 + j * 0.064), B * 0.17, H * 0.032);
              zeilen(
                c,
                B * (0.05 + s * 0.47),
                H * (0.1 + j * 0.064),
                B * 0.16,
                1,
                H * 0.064,
                '#93301f',
                8 + j + s,
                0.36,
              );
            }
          }
        },
        { grund: '#d8bd84', welle: 0.05 },
      ),
    );
    // Messer, Pinzette, Schienen, Binde und Honig
    const kl: P2[] = [
      [-0.07, 0],
      [0.07, 0],
      [0.12, 0.42],
      [0.07, 0.62],
      [-0.02, 0.7],
      [-0.09, 0.5],
    ];
    b.nimm(extr(kl, 0.025, { fase: 0.01 }), br, [-0.55, 0.05, 1.0], [-90, 0, -70]);
    b.nimm(
      rohr(
        [
          [-0.55, 0.05, 1.0],
          [-1.1, 0.05, 1.19],
        ],
        0.045,
      ),
      holz('#5a4230', '#33241a'),
    );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [0.35, 0.05, 1.08],
            [0.7, 0.05, 1.06 + s * 0.07],
            [1.05, 0.05, 1.06 + s * 0.02],
          ],
          0.02,
          { flach: 0.5 },
        ),
        br,
      );
    const lein = stoff('gewebe', { farbe: '#e6dcc3', farbe2: '#cfc09c', skala: 1.6 });
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.26, 0],
          [0.26, 0.3],
          [0, 0.3],
        ],
        40,
        { knick: 0.7 },
      ),
      lein,
      [1.55, 0, 0.45],
    );
    b.nimm(
      tuch(
        0.8,
        0.3,
        (u, v) => [1.55 + 0.1 + u * 0.75, 0.005 + 0.01 * Math.sin(u * 8), 0.72 + (0.5 - v) * 0.3],
        20,
        3,
      ),
      lein,
    );
    b.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.2, 0.01],
          [0.3, 0.2],
          [0.24, 0.42],
          [0.27, 0.5],
        ]),
        0.03,
        40,
      ),
      stoff('stein', { farbe: '#e2d6bd', farbe2: '#c4b393', relief: 0.15, rau: 0.4 }),
      [1.5, 0, -0.45],
    );
    b.nimm(
      zyl(0.23, 0.23, 0.02, 30),
      stoff('glatt', { farbe: '#b8741c', rau: 0.08, klarlack: 1 }),
      [1.5, 0.4, -0.45],
    );
    for (let i = 0; i < 3; i++)
      b.nimm(
        quader(1.25, 0.03, 0.12),
        holz('#b08c5b', '#7c5c37'),
        [-1.55 + i * 0.05, 0.02 + i * 0.03, 0.1 + i * 0.05],
        [0, 82 + i * 5, 0],
      );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.05, 0.9, 0.9] };
  },

  kautschuk: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(4),
      gummi = stoff('gummi', { farbe: '#3b2a20', farbe2: '#1f1610', rau: 0.55 });
    b.nimm(
      unruhe(zyl(0.34, 0.4, 1.9, 30), 0.03, 4),
      stoff('rinde', { farbe: '#8f8672', farbe2: '#5c5444' }),
      [-1.35, 0.95, -0.4],
    );
    const latex = stoff('glatt', { farbe: '#f4f0e2', rau: 0.15 });
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        const p: V3[] = [];
        for (let k = 0; k <= 8; k++) {
          const a = Math.PI / 2 - 0.3 + s * (k / 8) * 1.0,
            y = 0.72 + i * 0.25 + (k / 8) * 0.24;
          p.push([-1.35 + Math.cos(a) * (0.385 - y * 0.012), y, -0.4 + Math.sin(a) * (0.385 - y * 0.012)]);
        }
        b.nimm(rohr(p, 0.015), latex);
      }
    b.nimm(
      rohr(
        [
          [-1.235, 1.5, -0.03],
          [-1.23, 0.72, -0.02],
          [-1.2, 0.36, 0.05],
        ],
        0.017,
      ),
      latex,
    );
    b.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.2, 0.01],
          [0.34, 0.16],
          [0.36, 0.3],
        ]),
        0.03,
        40,
      ),
      ton('#a3613f', '#74402a'),
      [-1.18, 0, 0.25],
    );
    b.nimm(zyl(0.32, 0.32, 0.02, 30), latex, [-1.18, 0.24, 0.25]);
    // Prunkwinde
    const laub = stoff('laub', { farbe: '#5f8545', farbe2: '#3e5f2f', doppelseitig: true });
    const ranke = linie(
      [
        [-0.55, 0.04, 1.15],
        [-0.1, 0.12, 0.95],
        [0.3, 0.05, 1.25],
        [0.75, 0.12, 1.05],
      ],
      30,
    );
    b.nimm(rohr(ranke, 0.016), laub);
    for (let i = 3; i < 30; i += 6) {
      const p = ranke[i]!;
      b.nimm(
        tuch(
          0.3,
          0.3,
          (u, v) => {
            const s = (u - 0.5) * 2,
              w = Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.2));
            return [s * w * 0.15, 0.03 * (1 - s * s), v * 0.26];
          },
          6,
          8,
        ),
        laub,
        p,
        [0, i * 57, 0],
      );
    }
    for (const i of [8, 22])
      b.nimm(
        dreh(
          [
            [0.012, 0],
            [0.025, 0.14],
            [0.06, 0.2],
            [0.15, 0.25],
          ],
          20,
        ),
        stoff('glatt', { farbe: '#e8e2f0', rau: 0.7, doppelseitig: true }),
        ranke[i]!,
        [zwischen(z, -20, 20), 0, 15],
      );
    g.add(b.fertig());
    // Ball, aus Streifen gewickelt
    const kb = new Bau();
    kb.nimm(kugel(0.4, [1, 1, 1], 40), gummi);
    for (let i = 0; i < 9; i++) kb.nimm(ring(0.386, 0.03, 60, 8), gummi, [0, 0, 0], [i * 47, i * 83, 0]);
    const ball = kb.fertig();
    g.add(ball);
    const setze = (t: number): void => {
      // Schiefer Wurf mit elastischem Stoß; beim Aufprall wird der Ball kurz flach
      const T = 1.05,
        q = (t % T) / T,
        h = 4 * q * (1 - q),
        druck = Math.max(0, 1 - Math.min(q, 1 - q) / 0.07);
      ball.position.set(0.75, 0.41 + h * 1.25 - druck * 0.07, 0);
      ball.scale.set(1 + druck * 0.12, 1 - druck * 0.18, 1 + druck * 0.12);
    };
    setze(0.3);
    return { gruppe: g, blick: [0.25, 0.3, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.3), true) };
  },

  wasseruhr: () => {
    const g = new THREE.Group(),
      H = 1.5,
      ro = 1.05,
      ru = 0.58,
      d = 0.09,
      r = (y: number): number => ru + ((ro - ru) * y) / H,
      alab = stoff('stein', {
        farbe: '#e6dcc6',
        farbe2: '#cdbd9b',
        farbe3: '#f4eee0',
        relief: 0.12,
        rau: 0.35,
        skala: 0.7,
      });
    const b = new Bau(),
      v = Math.PI * 0.62,
      w = Math.PI * 2.14;
    b.nimm(
      dreh(
        [
          [0.02, 0],
          [r(0) + 0, 0],
          [r(H), H],
          [r(H) - d, H],
          [r(0.1) - d, 0.1],
          [0.02, 0.1],
        ],
        90,
        { von: v, bis: w, knick: 0.4 },
      ),
      alab,
      [0, 0.62, 0],
    );
    // Innen: Skalen aus Punkten, zwölf Stunden je Monat
    const strich = stoff('glatt', { farbe: '#5b4630' });
    for (let m = 0; m < 12; m++) {
      const a = v + 0.22 + (m / 11.6) * (w - v - 0.44);
      for (let i = 0; i < 12; i++) {
        const y = H - 0.12 - i * (0.098 + 0.012 * Math.cos((m / 12) * 6.283));
        b.nimm(kugel(0.014, [1, 1, 1], 6), strich, [
          Math.cos(a) * (r(y) - d - 0.004),
          0.62 + y,
          Math.sin(a) * (r(y) - d - 0.004),
        ]);
      }
    }
    // Sockel und Auffanggefäß
    b.nimm(
      kasten(1.35, 0.61, 1.05, 0.02),
      stoff('stein', { farbe: '#a58f6c', farbe2: '#87734f', relief: 0.4 }),
      [0, 0.305, -0.15],
    );
    b.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.26, 0.01],
          [0.36, 0.16],
          [0.34, 0.3],
        ]),
        0.03,
        40,
      ),
      ton('#a86c48', '#7a4830'),
      [0.42, 0, 0.85],
    );
    g.add(b.fertig());
    const wasser = new THREE.Mesh(
        new THREE.BufferGeometry(),
        stoff('glatt', { farbe: '#4d8790', rau: 0.08 }),
      ),
      unten = new THREE.Mesh(zyl(0.31, 0.27, 0.02, 30), stoff('glatt', { farbe: '#4d8790', rau: 0.08 }));
    const strahl = new Faeden(1, 0.012, stoff('glatt', { farbe: '#a9cdd1', rau: 0.05 }));
    strahl.setze(0, [0.3, 0.7, 0.5], [0.42, 0.12, 0.85]);
    g.add(wasser, unten, strahl.netz);
    const stelle = (s: number): void => {
      const y = Math.max(0.12, (H - 0.12) * (1 - s * 0.9));
      wasser.geometry.dispose();
      wasser.geometry = lege(
        dreh(
          [
            [0.02, 0.1],
            [r(0.1) - d - 0.004, 0.1],
            [r(y) - d - 0.004, y],
            [0.02, y],
          ],
          90,
          { knick: 0.4 },
        ),
        [0, 0.62, 0],
      );
      unten.position.set(0.42, 0.05 + s * 0.21, 0.85);
    };
    stelle(0.35);
    return { gruppe: g, blick: [0.55, 0.45, 1], regler: { name: 'Stunden der Nacht', wert: 0.35, stelle } };
  },

  orakelschrift: () => {
    const b = new Bau(),
      panzer = stoff('ton', {
        farbe: '#d8c08e',
        farbe2: '#b08d55',
        farbe3: '#3a1f12',
        relief: 0.35,
        rau: 0.5,
        p: [0, 0, 0, 0],
      });
    // Bauchpanzer einer Schildkröte mit Rissen und Zeichen
    const m: Maler = (c, B, H) => {
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = '#4a4a4a';
      c.lineWidth = B * 0.008;
      c.beginPath();
      c.moveTo(B * 0.5, 0);
      c.lineTo(B * 0.5, H);
      for (const y of [0.18, 0.36, 0.55, 0.74]) {
        c.moveTo(B * 0.02, H * (y + 0.03));
        c.quadraticCurveTo(B * 0.28, H * (y - 0.03), B * 0.5, H * (y + 0.01));
        c.quadraticCurveTo(B * 0.72, H * (y - 0.03), B * 0.98, H * (y + 0.03));
      }
      c.stroke();
      // Hitzerisse: senkrecht mit einem Seitenast
      c.strokeStyle = '#0c0c0c';
      for (const [x, y, s] of [
        [0.36, 0.28, -1],
        [0.64, 0.28, 1],
        [0.35, 0.65, -1],
        [0.65, 0.65, 1],
        [0.36, 0.47, -1],
      ] as const) {
        c.lineWidth = B * 0.007;
        c.beginPath();
        c.moveTo(B * x, H * (y - 0.045));
        c.lineTo(B * (x + 0.006), H * (y + 0.05));
        c.moveTo(B * x, H * y);
        c.lineTo(B * (x - s * -0.06), H * (y - 0.014));
        c.stroke();
      }
      c.strokeStyle = '#000';
      c.lineWidth = B * 0.0105;
      const S = B * 0.036,
        zug = (x: number, y: number, ...l: (readonly [number, number])[][]): void =>
          l.forEach((p) => form(c, p, x * B, y * H, S, false));
      const zeichen: ((x: number, y: number) => void)[] = [
        (x, y) =>
          zug(
            x,
            y,
            [
              [-0.7, -0.7],
              [0.7, -0.7],
              [0.7, 0.8],
              [-0.7, 0.8],
              [-0.7, -0.7],
            ],
            [
              [-0.25, 0.05],
              [0.25, 0.05],
            ],
          ), // Sonne
        (x, y) =>
          zug(
            x,
            y,
            [
              [0.2, -1],
              [-0.6, -0.4],
              [-0.6, 0.4],
              [0.2, 1],
              [0.1, 0.1],
              [0.2, -1],
            ],
            [
              [-0.25, -0.2],
              [-0.2, 0.3],
            ],
          ), // Mond
        (x, y) =>
          zug(x, y, [
            [-1, 0.7],
            [-0.6, -0.3],
            [-0.3, 0.6],
            [0, -0.8],
            [0.3, 0.6],
            [0.6, -0.3],
            [1, 0.7],
            [-1, 0.7],
          ]), // Berg
        (x, y) =>
          zug(
            x,
            y,
            [
              [0, -1],
              [0, 1],
            ],
            [
              [-0.7, -0.75],
              [0, -0.1],
              [0.7, -0.75],
            ],
            [
              [-0.7, 0.85],
              [0, 0.2],
              [0.7, 0.85],
            ],
          ), // Baum
        (x, y) =>
          zug(
            x,
            y,
            [
              [-0.9, -0.8],
              [0.9, -0.8],
            ],
            ...[-0.6, 0, 0.6].map(
              (q) =>
                [
                  [q, -0.3],
                  [q, 0.1],
                ] as (readonly [number, number])[],
            ),
            ...[-0.6, 0, 0.6].map(
              (q) =>
                [
                  [q, 0.4],
                  [q, 0.8],
                ] as (readonly [number, number])[],
            ),
          ), // Regen
        (x, y) =>
          zug(
            x,
            y,
            [
              [0.4, -1],
              [-0.1, -0.2],
              [0.05, 1],
            ],
            [
              [-0.05, -0.25],
              [-0.6, 0.45],
            ],
          ), // Mensch
        (x, y) =>
          zug(
            x,
            y,
            [
              [-0.8, -0.8],
              [0.8, -0.8],
              [0.8, 0.8],
              [-0.8, 0.8],
              [-0.8, -0.8],
            ],
            [
              [0, -0.8],
              [0, 0.8],
            ],
            [
              [-0.8, 0],
              [0.8, 0],
            ],
          ), // Feld
      ];
      const orte: [number, number, number][] = [
        [0.14, 0.27, 0],
        [0.14, 0.325, 4],
        [0.23, 0.27, 5],
        [0.77, 0.27, 1],
        [0.86, 0.27, 2],
        [0.86, 0.325, 3],
        [0.14, 0.45, 6],
        [0.22, 0.45, 0],
        [0.76, 0.45, 5],
        [0.85, 0.45, 4],
        [0.85, 0.51, 6],
        [0.15, 0.64, 2],
        [0.23, 0.64, 1],
        [0.23, 0.7, 3],
        [0.78, 0.64, 0],
        [0.86, 0.64, 5],
        [0.3, 0.83, 4],
        [0.7, 0.83, 6],
      ];
      for (const [x, y, i] of orte) zeichen[i]!(x, y);
    };
    const breit = (v: number): number => {
      const t = 1 - v;
      return (
        0.72 +
        0.2 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.8) -
        0.16 * Math.exp(-(((t - 0.5) / 0.12) ** 2)) -
        0.3 * Math.max(0, t - 0.86) * 4 -
        0.55 * Math.max(0, 0.07 - t) * 8
      );
    };
    b.nimm(
      relief(
        1.7,
        2.5,
        1000,
        0.035,
        m,
        (u, v, d) => {
          const q = 2 * u - 1,
            x = q * breit(v),
            k = Math.max(0, 1 - Math.abs(q) ** 12) ** 0.5 * Math.max(0, 1 - Math.abs(2 * v - 1) ** 24) ** 0.5;
          return [x, 0.015 + (0.07 + 0.09 * q * q) * k + d * k, (0.5 - v) * 2.5];
        },
        { nu: 320, weich: 1, dunkel: 1.5 },
      ),
      panzer,
    );
    b.nimm(
      rohr(
        [
          [1.15, 0.05, 0.9],
          [1.35, 0.05, 0.1],
          [1.45, 0.05, -0.45],
        ],
        (t) => 0.045 - 0.03 * t ** 3,
      ),
      stoff('metall', { farbe: '#a98a4c', farbe2: '#5a7a62', p: [0.35, 0, 0, 0], rau: 0.4 }),
    );
    return { gruppe: b.fertig(), blick: [0.05, 1, 0.55] };
  },

  gold: () => {
    const b = new Bau(),
      au = stoff('metall', { farbe: '#f2bf45', farbe2: '#b8842a', rau: 0.34, metall: 0.72 }),
      blech = stoff('gehaemmert', {
        farbe: '#f3c24b',
        farbe2: '#b8842a',
        rau: 0.34,
        metall: 0.72,
        relief: 0.5,
      }),
      z = zufall(6);
    // Zepter mit Goldhülsen, Armreife, Zierscheiben, Perlen: Funde wie in Warna
    b.nimm(
      rohr(
        [
          [-1.6, 0.06, -0.55],
          [1.25, 0.06, -0.75],
        ],
        0.05,
      ),
      holz('#4b3827', '#2c2016'),
    );
    for (const t of [0.06, 0.3, 0.62, 0.86]) {
      const x = -1.6 + 2.85 * t,
        zz = -0.55 - 0.2 * t;
      b.nimm(huelse(0.075, 0.052, 0.24), au, [x, 0.06, zz], [0, 4, 90]);
    }
    b.nimm(
      unruhe(kugel(0.16, [1.5, 0.9, 0.9]), 0.01, 5),
      stoff('stein', { farbe: '#4c4a47', farbe2: '#343230', rau: 0.3, relief: 0.2 }),
      [1.42, 0.13, -0.76],
    );
    for (const [x, zz, r] of [
      [-0.95, 0.35, 0.36],
      [-0.62, 0.55, 0.36],
      [0.05, 0.3, 0.3],
    ] as const)
      b.nimm(
        dreh(
          [
            [r - 0.02, 0],
            [r + 0.03, 0.01],
            [r + 0.03, 0.17],
            [r - 0.02, 0.18],
            [r - 0.035, 0.09],
            [r - 0.02, 0],
          ],
          60,
        ),
        au,
        [x, 0, zz],
        [x > -0.7 && x < -0.5 ? 14 : 0, 0, x > -0.7 && x < -0.5 ? 12 : 0],
      );
    for (let i = 0; i < 7; i++) {
      const x = 0.62 + (i % 4) * 0.33,
        zz = 0.05 + Math.floor(i / 4) * 0.36 + (i % 2) * 0.05;
      b.nimm(
        verforme(
          dreh(
            [
              [0.03, 0],
              [0.14, 0.012],
              [0.14, 0.022],
              [0.03, 0.012],
            ],
            36,
          ),
          (v) => {
            v.y += 0.18 * (v.x * v.x + v.z * v.z);
          },
        ),
        blech,
        [x, 0.01, zz],
        [zwischen(z, -5, 5), 0, zwischen(z, -5, 5)],
      );
    }
    // Rinderförmiges Blech mit gestanztem Rand
    b.nimm(
      extr(
        [
          [-0.3, -0.02],
          [-0.28, -0.24],
          [-0.2, -0.24],
          [-0.17, -0.05],
          [0.12, -0.05],
          [0.15, -0.24],
          [0.23, -0.24],
          [0.24, 0.02],
          [0.36, 0.05],
          [0.4, 0.13],
          [0.33, 0.18],
          [0.4, 0.3],
          [0.33, 0.33],
          [0.27, 0.2],
          [0.14, 0.14],
          [-0.22, 0.13],
        ],
        0.02,
        { fase: 0.006 },
      ),
      blech,
      [0.95, 0.02, 0.98],
      [-90, 0, 8],
    );
    const kette = linie(
      [
        [-1.7, 0.045, 0.75],
        [-1.45, 0.045, 1.15],
        [-0.7, 0.045, 1.25],
        [-0.1, 0.045, 1.0],
        [0.25, 0.045, 1.2],
      ],
      46,
    );
    kette.forEach((p, i) =>
      b.nimm(
        dreh(
          [
            [0.012, -0.03],
            [0.042, -0.018],
            [0.042, 0.018],
            [0.012, 0.03],
          ],
          12,
        ),
        i % 7 === 3 ? stoff('stein', { farbe: '#b2452c', rau: 0.25 }) : au,
        p,
        [90, 0, i * 9],
      ),
    );
    return { gruppe: b.fertig(), blick: [0.05, 0.85, 1] };
  },

  baumwolle: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(8),
      zweig = stoff('rinde', { farbe: '#7a5a3a', farbe2: '#4a3422' }),
      watte = stoff('fell', { farbe: '#f5f1e6', farbe2: '#d9d1bd', skala: 0.8, relief: 0.35 }),
      braun = stoff('laub', { farbe: '#8a6538', farbe2: '#5b4022', doppelseitig: true });
    b.nimm(
      rohr(
        [
          [-1.7, 0.1, 0.3],
          [-0.9, 0.22, 0.0],
          [0, 0.16, -0.25],
          [0.9, 0.12, -0.6],
        ],
        (t) => 0.045 - 0.022 * t,
      ),
      zweig,
    );
    const kapsel = (x: number, y: number, zz: number, w: number): void => {
      b.teil(
        'kapsel',
        (q) => {
          for (let i = 0; i < 4; i++) {
            const a = i * 1.571 + 0.4;
            q.nimm(unruhe(kugel(0.2, [1, 1.15, 1], 22), 0.045, 7, i), watte, [
              Math.cos(a) * 0.15,
              0.22,
              Math.sin(a) * 0.15,
            ]);
          }
          q.nimm(unruhe(kugel(0.2, [1, 1, 1], 22), 0.05, 7, 7), watte, [0, 0.36, 0]);
          for (let i = 0; i < 5; i++)
            q.nimm(
              tuch(
                0.3,
                0.4,
                (u, v) => {
                  const k = (u - 0.5) * 2;
                  return [
                    k * 0.12 * Math.sin(Math.PI * Math.min(1, v * 0.75 + 0.25)),
                    -0.02 + 0.06 * v * v * 3 * 0.5,
                    0.05 + v * 0.36,
                  ];
                },
                5,
                8,
              ),
              braun,
              [0, 0.03, 0],
              [0, i * 72, 0],
            );
        },
        [x, y, zz],
        [w * 0.4, w * 3, w],
      );
    };
    kapsel(-1.0, 0.25, 0.15, -14);
    kapsel(-0.25, 0.22, -0.2, 10);
    kapsel(0.55, 0.18, -0.45, -8);
    for (const [a, c] of [
      [
        [-0.9, 0.22, 0],
        [-1.0, 0.27, 0.15],
      ],
      [
        [-0.3, 0.19, -0.17],
        [-0.25, 0.24, -0.2],
      ],
      [
        [0.5, 0.14, -0.43],
        [0.55, 0.2, -0.45],
      ],
    ] as [V3, V3][])
      b.nimm(rohr([a, c], 0.03), zweig);
    g.add(b.fertig());
    // Gewebe mit indigoblauen Streifen, wie aus Huaca Prieta
    g.add(
      bildflaeche(
        2.2,
        1.1,
        1000,
        (c, B, H) => {
          for (let i = 0; i < 22; i++) {
            c.fillStyle = i % 6 === 2 || i % 6 === 3 ? '#2f4f7c' : i % 6 === 5 ? '#7d6a4a' : '#d9cba9';
            c.fillRect((i / 22) * B, 0, B / 22 + 1, H);
          }
          for (let y = 0; y < H; y += 4) {
            c.fillStyle = `rgba(30,22,12,${0.08 + 0.08 * ((y / 4) % 2)})`;
            c.fillRect(0, y, B, 2);
          }
          for (let x = 0; x < B; x += 4) {
            c.fillStyle = 'rgba(255,245,220,.07)';
            c.fillRect(x, 0, 2, H);
          }
          altern(c, B, H, 4, 2);
        },
        (u, v) => [
          (u - 0.5) * 2.2 - 0.25,
          0.02 + 0.045 * (1 + Math.sin(u * 9 + v * 2)) * (0.4 + 0.6 * Math.sin(v * 3)),
          1.0 + (0.5 - v) * 1.05 + 0.05 * Math.sin(u * 4),
        ],
        { nu: 90, nv: 40, rau: 1 },
      ),
    );
    const k = new Bau();
    k.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.24, 0.01],
          [0.36, 0.14],
          [0.38, 0.28],
        ]),
        0.03,
        40,
      ),
      ton('#a86c48', '#7a4830'),
      [1.35, 0, 0.35],
    );
    k.nimm(zyl(0.345, 0.345, 0.02, 30), stoff('glatt', { farbe: '#22375f', rau: 0.1 }), [1.35, 0.22, 0.35]);
    for (let i = 0; i < 5; i++)
      k.nimm(kugel(zwischen(z, 0.03, 0.045), [1, 0.8, 1.3], 8), stoff('glatt', { farbe: '#3a2a1c' }), [
        1.0 + i * 0.11,
        0.03,
        -0.25 + (i % 2) * 0.1,
      ]);
    g.add(k.fertig());
    return { gruppe: g, blick: [0.1, 0.75, 1] };
  },
  terrassenfeld: () => {
    const g = new THREE.Group(),
      z = zufall(17),
      N = 6,
      W = 0.72,
      X0 = -2.05,
      T = 2.5,
      L = 4.7;
    const hang = (x: number): number => 0.34 + 1.95 * klemme((x + 2.35) / L) ** 1.12;
    const hoehe = Array.from({ length: N }, (_, i) => hang(X0 + (i + 0.62) * W));
    /** Baufortschritt je Stufe, gebaut wird von unten */
    const bau = new Array<number>(N).fill(0);
    const stufe = (x: number): number => Math.floor((x - X0) / W);
    /** Rinnen, die der Regen in den ungeschützten Hang gräbt */
    const rinne = (x: number, zz: number): number =>
      0.07 *
      Math.max(0, Math.sin(zz * 5.3 + Math.sin(x * 2.1) * 0.8) - 0.35) *
      klemme((x + 2.3) / 0.8) *
      klemme((2.3 - x) / 0.5);
    const boden = (x: number, zz: number): number => {
      const i = stufe(x),
        roh = hang(x) - rinne(x, zz);
      return i < 0 || i >= N ? roh : roh * (1 - bau[i]!) + hoehe[i]! * bau[i]!;
    };
    // Stützstellen dicht beiderseits jeder Mauer, damit die Stufe scharf bleibt
    const xs: number[] = [-L / 2];
    for (let i = 0; i <= N; i++) {
      const w = X0 + i * W;
      xs.push(w - 0.004, w + 0.004);
      if (i < N) for (let k = 1; k < 6; k++) xs.push(w + (k / 6) * W);
    }
    xs.push(L / 2);
    const nu = xs.length - 1,
      X = (u: number): number => xs[Math.round(u * nu)]!;
    const GUT = 0.075;
    const unterkante = (x: number, zz: number): number => {
      const i = stufe(x),
        t = boden(x, zz);
      return i < 0 || i >= N ? t - GUT : Math.min(t - GUT, hang(x) - GUT - 0.05 * bau[i]!);
    };
    const oben = (u: number, v: number): V3 => {
      const x = X(u),
        zz = (0.5 - v) * T;
      return [x, boden(x, zz), zz];
    };
    const streifen =
      (s: number, von: (x: number, zz: number) => number, bis: (x: number, zz: number) => number) =>
      (u: number, v: number): V3 => {
        const x = X(s > 0 ? u : 1 - u),
          zz = (s * T) / 2,
          a = von(x, zz);
        return [x, a + (bis(x, zz) - a) * v, zz];
      };
    const krume = stoff('erde', { farbe: '#5a4631', farbe2: '#3b2c1e' }),
      schutt = stoff('stein', { farbe: '#8d8674', farbe2: '#5f594b', relief: 1.8, skala: 2.4 }),
      fels = stoff('erde', { farbe: '#8c7758', farbe2: '#604f39' }),
      feld = stoff('stein', { farbe: '#9b9484', farbe2: '#6d6657', farbe3: '#b9b29f' });
    const formen: (() => void)[] = [];
    const flaeche = (
      f: (u: number, v: number) => V3,
      b: number,
      h: number,
      nv: number,
      m: THREE.Material,
    ) => {
      const q = formbar(b, h, f, nu, nv, nv < 40),
        netz = new THREE.Mesh(q.geo, m);
      netz.castShadow = netz.receiveShadow = true;
      netz.frustumCulled = false;
      g.add(netz);
      formen.push(() => q.form(f));
    };
    flaeche(oben, L, T, 40, krume);
    for (const s of [-1, 1]) {
      flaeche(
        streifen(s, () => 0, unterkante),
        L,
        1.4,
        4,
        fels,
      );
      flaeche(
        streifen(s, unterkante, (x, zz) => boden(x, zz) - GUT),
        L,
        0.4,
        2,
        schutt,
      );
      flaeche(
        streifen(s, (x, zz) => boden(x, zz) - GUT, boden),
        L,
        GUT,
        1,
        krume,
      );
    }
    const b = new Bau();
    b.nimm(quader(0.02, hang(L / 2) - 0.02, T, 'y'), fels, [L / 2 - 0.012, hang(L / 2) / 2 - 0.01, 0]);
    b.nimm(quader(0.02, hang(-L / 2) - 0.02, T, 'y'), fels, [-L / 2 + 0.012, hang(-L / 2) / 2 - 0.01, 0]);
    g.add(b.fertig());
    // Trockenmauern: Lage um Lage, leicht zum Hang geneigt
    const LAGEN = 6,
      block = unruhe(kasten(0.1, 0.085, 0.16, 0.02), 0.012, 11, 3),
      steine: { i: number; k: number; p: V3; w: number; m: number }[] = [];
    for (let i = 0; i < N; i++) {
      const fuss = i ? hoehe[i - 1]! : hang(X0),
        h = hoehe[i]! + 0.03 - fuss;
      for (let k = 0; k < LAGEN; k++)
        for (let j = 0; j < 17; j++)
          steine.push({
            i,
            k,
            p: [
              X0 + i * W - 0.045 + (k / LAGEN) * 0.05 + zwischen(z, -0.008, 0.008),
              fuss + ((k + 0.5) / LAGEN) * h,
              (j + 0.5 + (k % 2) * 0.5 - 8.5) * 0.146,
            ],
            w: zwischen(z, -0.25, 0.25),
            m: zwischen(z, 0.88, 1.1) * (h / LAGEN / 0.075),
          });
    }
    // Grober Schutt hinter der Mauer, im Schnitt zu sehen
    for (let i = 0; i < N; i++)
      for (const s of [-1, 1])
        for (let k = 0; k < 14; k++) {
          const x = X0 + i * W + zwischen(z, 0.03, 0.42),
            lo = hang(x) - 0.05,
            hi = hoehe[i]! - GUT - 0.04;
          if (hi - lo > 0.05)
            steine.push({
              i,
              k: 2 + (k % 3),
              p: [x, zwischen(z, lo, hi), (s * T) / 2],
              w: zwischen(z, -3, 3),
              m: zwischen(z, 0.35, 0.62),
            });
        }
    const netz = new THREE.InstancedMesh(block, feld, steine.length),
      o = new THREE.Object3D();
    netz.castShadow = netz.receiveShadow = true;
    netz.frustumCulled = false;
    g.add(netz);
    // Mais auf den fertigen Stufen, dürres Gras auf dem Hang
    const pflanzen = Array.from({ length: N }, (_, i) => {
      const m: V3[] = [],
        w: V3[] = [];
      for (let k = 0; k < 6; k++)
        for (let j = 0; j < 15; j++)
          m.push([
            X0 + (i + 0.17 + k * 0.145) * W + zwischen(z, -0.01, 0.01),
            0,
            (j - 7) * 0.158 + zwischen(z, -0.02, 0.02),
          ]);
      for (let k = 0; k < 26; k++) {
        const x = X0 + (i + z()) * W,
          zz = zwischen(z, -1.15, 1.15);
        w.push([x, boden(x, zz), zz]);
      }
      const mais = gras(m, 0.34, '#5d7c34', '#c3b25a', {
          halme: 5,
          breite: 0.022,
          seed: i + 3,
          neigung: 0.42,
        }),
        wild = gras(w, 0.13, '#7d7446', '#b8a566', { halme: 5, breite: 0.01, seed: i + 9 });
      mais.position.y = hoehe[i]!;
      g.add(mais, wild);
      return { mais, wild };
    });
    // Regen: Auf dem Hang läuft er davon, auf der Stufe bleibt er stehen und versickert
    const REGEN = 170,
      wasser = new Schwarm(g, REGEN, 0.025, stoff('glatt', { farbe: '#7fb4c9', rau: 0.12 })),
      truebe = new Schwarm(g, REGEN, 0.025, stoff('glatt', { farbe: '#8a6a45', rau: 0.4 })),
      tropfen = Array.from({ length: REGEN }, () => ({
        x: zwischen(z, -2.2, 2.25),
        z: zwischen(z, -1.2, 1.2),
        t: z() * 3,
        schlamm: z() < 0.45,
      }));
    const rinnt = (dt: number): void =>
      tropfen.forEach((d, i) => {
        const k = stufe(d.x),
          fest = k >= 0 && k < N ? bau[k]! : 0;
        d.x -= dt * (1.25 * (1 - fest) + 0.03);
        // Rinnen sammeln das Wasser
        if (fest < 0.5) d.z += dt * 0.9 * Math.cos(d.z * 5.3 + Math.sin(d.x * 2.1) * 0.8);
        d.t += dt * (0.35 + fest * 0.35);
        const weg_ = klemme(d.t / 2.2);
        if (d.x < -2.3 || weg_ >= 1) {
          d.x = zwischen(z, -1.9, 2.28);
          d.z = zwischen(z, -1.2, 1.2);
          d.t = 0;
        }
        const r = Math.sin(Math.PI * klemme(d.t / 2.2)) ** 0.5,
          p: V3 = [d.x, boden(d.x, d.z) + 0.012, klemme(d.z, -1.22, 1.22)],
          erde = d.schlamm && fest < 0.5;
        wasser.setze(i, erde ? null : p, r);
        truebe.setze(i, erde ? p : null, r * 0.85);
      });
    const text = bildtext(g);
    const stelle = (s: number): void => {
      const f = s * (N + 1);
      for (let i = 0; i < N; i++) bau[i] = weich(klemme(f - i));
      for (const q of formen) q();
      steine.forEach((q, j) => {
        const da = klemme((bau[q.i]! * LAGEN - q.k) * 1.6);
        o.position.set(...q.p);
        o.rotation.set(q.w * 0.3, q.w, q.w * 0.2);
        o.scale.setScalar(da * q.m);
        o.updateMatrix();
        netz.setMatrixAt(j, o.matrix);
      });
      netz.instanceMatrix.needsUpdate = true;
      pflanzen.forEach((p, i) => {
        const reif = klemme(f - i - 1);
        p.mais.visible = reif > 0.02;
        p.mais.scale.y = Math.max(0.02, reif);
        p.wild.visible = bau[i]! < 0.15;
      });
      const fertig = bau.filter((q) => q > 0.98).length;
      text(
        s < 0.03
          ? 'Der Regen läuft davon und nimmt Erde mit'
          : fertig < N
            ? `Stufe ${Math.min(N, fertig + 1)} von ${N}: Mauer, Schutt, gute Erde`
            : 'Der Regen bleibt stehen und sickert ein',
      );
      rinnt(0);
    };
    stelle(0.62);
    return {
      gruppe: g,
      blick: [-0.78, 0.6, 1.1],
      naehe: 0.93,
      regler: { name: 'Vom Hang zur Terrasse', wert: 0.62, stelle },
      takt: (dt) => (rinnt(Math.min(dt, 0.05)), true),
      laeuft: true,
      hinweis: 'Die vordere Seite ist ein Schnitt: hinter der Mauer grober Schutt, obenauf die gute Erde.',
    };
  },
  kajak: () => {
    const g = new THREE.Group(),
      L = 5.2,
      latte = stoff('holz', { farbe: '#a98a5f', farbe2: '#6f5535', relief: 0.7 }),
      sehne = stoff('seil', { farbe: '#d8c9a4', farbe2: '#9c8a62' }),
      bein = stoff('knochen', { farbe: '#e4dabf', farbe2: '#b7a881' }),
      haut = stoff('leder', { farbe: '#b39a6c', farbe2: '#7d6440', doppelseitig: true, relief: 0.35 });
    // Linien des Rumpfs über der Länge: Dollbord, Kimm, Kiel, Decksmitte
    const e = (u: number): number => Math.abs(2 * u - 1),
      halb = (u: number): number => 0.27 * Math.max(0, 1 - e(u) ** 2.3) ** 0.85,
      bord = (u: number): number => 0.235 + 0.16 * e(u) ** 2.6,
      kiel = (u: number): number => 0.02 + 0.2 * e(u) ** 3.4,
      kimmY = (u: number): number => kiel(u) + 0.05 * (1 - e(u) ** 3),
      deckY = (u: number): number => bord(u) + 0.012 + 0.075 * Math.exp(-(((u - 0.585) / 0.075) ** 2)),
      X = (u: number): number => (u - 0.5) * L;
    const spant = (u: number, aussen = 0): V3[] => {
      const w = halb(u) + aussen;
      return [
        [X(u), bord(u), w],
        [X(u), kimmY(u) - aussen, w * 0.68],
        [X(u), kiel(u) - aussen, 0],
        [X(u), kimmY(u) - aussen, -w * 0.68],
        [X(u), bord(u), -w],
      ];
    };
    const b = new Bau(),
      stellen = linie(
        [0, 0.25, 0.5, 0.75, 1].map((u): V3 => [u, 0, 0]),
        60,
      ).map((p) => p[0]);
    const laengs = (f: (u: number) => V3, r: number, von = 0.012, bis = 0.988): Geo =>
      rohr(
        stellen.map((u) => f(von + u * (bis - von))),
        r,
        { seg: 7, stuecke: 70 },
      );
    for (const s of [-1, 1]) {
      // Dollborde sind Bretter, hochkant
      for (const dy of [0, 0.022, 0.044])
        b.nimm(
          laengs((u) => [X(u), bord(u) - dy, s * halb(u) * (1 - dy * 2)], 0.015),
          latte,
        );
      b.nimm(
        laengs((u) => [X(u), kimmY(u), s * halb(u) * 0.68], 0.012, 0.03, 0.97),
        latte,
      );
    }
    b.nimm(
      laengs((u) => [X(u), kiel(u), 0], 0.016),
      latte,
    );
    const N = 21;
    for (let i = 0; i < N; i++) {
      const u = 0.07 + (0.86 * i) / (N - 1);
      b.nimm(rohr(linie(spant(u), 22), 0.0095, { seg: 7 }), latte);
      for (const p of [spant(u)[1]!, spant(u)[2]!, spant(u)[3]!])
        b.nimm(kugel(0.016, [0.9, 1, 1.15], 8), sehne, p);
      // Decksbalken; über den Knien liegt der hohe, gebogene, in der Luke keiner
      if (i % 2 === 0 && !(u > 0.44 && u < 0.56))
        b.nimm(
          rohr(
            [
              [X(u), bord(u) - 0.01, -halb(u)],
              [X(u), deckY(u) - 0.012, 0],
              [X(u), bord(u) - 0.01, halb(u)],
            ],
            0.0115,
            { seg: 7 },
          ),
          latte,
        );
    }
    b.nimm(
      laengs((u) => [X(u), deckY(u) - 0.008, 0], 0.01, 0.56, 0.95),
      latte,
    );
    b.nimm(
      laengs((u) => [X(u), deckY(u) - 0.008, 0], 0.01, 0.05, 0.43),
      latte,
    );
    // Steven verbinden Kiel und Dollborde, außen schützt sie eine Knochenleiste
    for (const s of [-1, 1]) {
      const d = 0.5 + s * 0.488;
      b.nimm(
        rohr(
          [
            [X(d), kiel(d) - 0.01, 0],
            [X(d + s * 0.004), (kiel(d) + bord(d)) / 2, 0],
            [X(d + s * 0.006), bord(d) + 0.01, 0],
          ],
          0.02,
          { seg: 8 },
        ),
        latte,
      );
      b.nimm(
        rohr(
          [
            [X(0.5 + s * 0.44), kiel(0.5 + s * 0.44) - 0.034, 0],
            [X(0.5 + s * 0.475), kiel(0.5 + s * 0.475) - 0.036, 0],
            [X(d + s * 0.01), kiel(d) + 0.0, 0],
            [X(d + s * 0.014), bord(d) - 0.02, 0],
          ],
          0.012,
          { seg: 7 },
        ),
        bein,
      );
    }
    // Lukenring, Paddel, Harpune
    const lu = X(0.5),
      ringY = deckY(0.53) + 0.03;
    b.nimm(ring(0.235, 0.016, 44, 9), latte, [lu, ringY, 0], [90, 0, 4], [1.05, 0.86, 1]);
    b.nimm(huelse(0.25, 0.225, 0.055, 44), latte, [lu, ringY - 0.03, 0], [0, 0, 4], [1.05, 1, 0.86]);
    g.add(b.fertig());
    const zeug = new Bau(),
      blattform = (t: number): number =>
        0.017 + 0.028 * Math.max(0, (Math.abs(t - 0.5) - 0.13) / 0.37) ** 0.6;
    zeug.nimm(
      lege(
        rohr(
          [
            [-1.05, 0, 0],
            [-0.5, 0, 0],
            [0, 0, 0],
            [0.5, 0, 0],
            [1.05, 0, 0],
          ],
          blattform,
          { seg: 12, stuecke: 60 },
        ),
        [0, 0, 0],
        [0, 0, 0],
        [1, 0.42, 1.25],
      ),
      stoff('holz', { farbe: '#9b7a50', farbe2: '#624727', relief: 0.6 }),
      [lu + 0.06, ringY + 0.045, 0],
      [0, 74, 0],
    );
    for (const s of [-1, 1])
      zeug.nimm(
        kugel(0.024, [1.4, 0.5, 1.6], 10),
        bein,
        [lu + 0.06 + s * 1.03 * Math.cos(74 * GRAD), ringY + 0.045, -s * 1.03 * Math.sin(74 * GRAD)],
        [0, 74, 0],
      );
    zeug.nimm(
      rohr(
        [
          [X(0.575), deckY(0.575) + 0.02, -0.13],
          [X(0.88), deckY(0.88) + 0.035, -0.045],
        ],
        0.013,
      ),
      latte,
    );
    zeug.nimm(
      rohr(
        [
          [X(0.88), deckY(0.88) + 0.035, -0.045],
          [X(0.93), deckY(0.93) + 0.03, -0.028],
        ],
        (t) => 0.014 * (1 - t) + 0.002,
      ),
      bein,
    );
    // Aufgewickelte Fangleine auf ihrem Gestell, dahinter der luftgefüllte Balg
    zeug.nimm(wickel([X(0.64), 0.4, 0.06], [X(0.64), 0.435, 0.06], 0.095, 6, 0.0075), sehne);
    for (const [dx, dz] of [
      [0.08, 0.08],
      [-0.08, 0.08],
      [0.0, -0.1],
    ] as const)
      zeug.nimm(
        rohr(
          [
            [X(0.64) + dx, deckY(0.64) - 0.0, 0.06 + dz],
            [X(0.64) + dx * 0.4, 0.4, 0.06 + dz * 0.4],
          ],
          0.008,
        ),
        latte,
      );
    zeug.nimm(
      unruhe(kugel(0.135, [1.75, 0.86, 1], 26), 0.012, 5, 4),
      stoff('leder', { farbe: '#8c7650', farbe2: '#5b4a30' }),
      [X(0.35), deckY(0.35) + 0.12, 0],
    );
    const zeugs = zeug.fertig();
    g.add(zeugs);
    // Haut: Reihen quer zum Boot, damit sie sich vom Bug her aufspannen lässt
    const NV = 96,
      NU = 24;
    const haelfte = (u: number): V3[] => {
      const p = spant(u, 0.024);
      p[0]![1] = p[4]![1] = bord(u) + 0.02;
      return [[X(u), deckY(u) + 0.018, 0], ...p, [X(u), deckY(u) + 0.018, 0]];
    };
    const huelle = tuch(
      1.1,
      L,
      (a, v) => {
        const u = 0.004 + 0.992 * (1 - v),
          p = haelfte(u),
          i = Math.min(5, Math.floor(a * 6)),
          f = a * 6 - i;
        return [0, 1, 2].map((k) => p[i]![k]! * (1 - f) + p[i + 1]![k]! * f) as V3;
      },
      NU,
      NV,
    );
    const fell = new THREE.Mesh(huelle, haut);
    fell.castShadow = fell.receiveShadow = true;
    // Loch für die Luke: Dreiecke darüber fallen weg
    const idx = huelle.getIndex()!,
      pos = huelle.getAttribute('position'),
      reihe: number[][] = Array.from({ length: NV }, () => []);
    for (let i = 0; i < idx.count; i += 3) {
      const t = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)] as const,
        mx = (pos.getX(t[0]) + pos.getX(t[1]) + pos.getX(t[2])) / 3 - lu,
        my = (pos.getY(t[0]) + pos.getY(t[1]) + pos.getY(t[2])) / 3,
        mz = (pos.getZ(t[0]) + pos.getZ(t[1]) + pos.getZ(t[2])) / 3;
      if (my > 0.2 && (mx / 0.235) ** 2 + (mz / 0.19) ** 2 < 1) continue;
      reihe[Math.floor(i / (NU * 6))]!.push(...t);
    }
    huelle.setIndex(reihe.flat());
    const bis: number[] = [0];
    for (const r of reihe) bis.push(bis.at(-1)! + r.length);
    g.add(fell);
    const naht = new THREE.Group();
    g.add(naht);
    // Quernähte zwischen den Häuten und die lange Naht auf dem Deck
    const naehte = [0.2, 0.37, 0.72, 0.87].map((u) => {
      const m = new THREE.Mesh(
        strang(
          haelfte(u).map(([x, y, q]): V3 => [x, y + (y > 0.2 ? 0.006 : -0.006), q * 1.02]),
          0.008,
          { spannung: 0.05 },
        ),
        sehne,
      );
      naht.add(m);
      return { u, m };
    });
    const text = bildtext(g);
    const stelle = (s: number): void => {
      const n = Math.round(klemme(s) * NV);
      huelle.setDrawRange(0, bis[n]!);
      fell.visible = n > 0;
      for (const q of naehte) q.m.visible = q.u < s - 0.01;
      zeugs.visible = s > 0.97;
      text(
        s < 0.03
          ? 'Gerüst aus Treibholz, mit Sehnen gebunden'
          : s > 0.97
            ? 'Bereit zur Jagd: Harpune, Leine und Balg an Deck'
            : 'Nasse Robbenhaut wird über das Gerüst genäht',
      );
    };
    stelle(0.52);
    return {
      gruppe: g,
      blick: [0.86, 0.6, 1],
      naehe: 0.93,
      regler: { name: 'Bespannen', wert: 0.52, stelle },
      hinweis:
        'Nach grönländischen Jagdkajaks der letzten Jahrhunderte. Von den frühesten sind nur Bruchstücke erhalten.',
    };
  },
};
export default exponate;
