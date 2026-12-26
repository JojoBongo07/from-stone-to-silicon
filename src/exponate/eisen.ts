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
  kugel,
  quader,
  ring,
  rohr,
  tuch,
  unruhe,
  zyl,
  type P2,
  type V3,
} from '../three/kit.ts';
import { gras, palme } from '../three/landschaft.ts';
import { glut } from '../three/natur.ts';
import { stoff } from '../three/stoff.ts';
import {
  altern,
  bildflaeche,
  bildtext,
  formbar,
  haufen,
  linie,
  scheibenrelief,
  type Maler,
} from './teile.ts';
import type { Exponatbau } from './index.ts';

const lehm = (f = '#a8784f', f2 = '#7a5235') => stoff('lehm', { farbe: f, farbe2: f2, relief: 0.8 });
const holz = () => stoff('holz', { farbe: '#8c6a45', farbe2: '#553c25' });
const kohle = () => stoff('stein', { farbe: '#24211f', farbe2: '#131211', farbe3: '#3a3633', relief: 1.2 });
const erz = () => stoff('stein', { farbe: '#8a4a2c', farbe2: '#5d2f1c', farbe3: '#b57a4c', relief: 1 });
const weich = (a: number, b: number, x: number): number => {
  const t = klemme((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const exponate: Record<string, Exponatbau> = {
  eisen: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(5),
      von = 2.35,
      bis = 6.6;
    // Rennofen, vorn geöffnet
    b.nimm(
      unruhe(
        dreh(
          [
            [0.5, 0],
            [0.86, 0],
            [0.8, 0.8],
            [0.6, 1.7],
            [0.52, 2.0],
            [0.34, 2.0],
            [0.4, 1.65],
            [0.56, 0.8],
            [0.52, 0.12],
          ],
          70,
          { von, bis, knick: 0.6 },
        ),
        0.025,
        4,
      ),
      lehm(),
    );
    b.nimm(
      unruhe(zyl(1.25, 1.35, 0.12, 50), 0.03, 3),
      stoff('erde', { farbe: '#6d5539', farbe2: '#4b3a27' }),
      [0, -0.02, 0],
    );
    // Schichten aus Holzkohle und Erz, unten in Glut
    const heiss = glut(0.7),
      k = kohle(),
      e = erz();
    for (let i = 0; i < 330; i++) {
      const y = zwischen(z, 0.5, 1.85),
        r = (0.53 - 0.13 * weich(0.8, 1.9, y)) * Math.sqrt(z()),
        a = z() * 6.283,
        lage = Math.floor((y - 0.5) / 0.15) % 2;
      const m = y < 0.62 + 0.3 * z() ? heiss : lage && y > 0.85 ? e : k;
      b.nimm(
        unruhe(kugel(zwischen(z, 0.05, 0.085), [1.2, 0.8, 1], 6), 0.02, 11, i),
        m,
        [Math.cos(a) * r, y, Math.sin(a) * r],
        [z() * 90, z() * 360, 0],
      );
    }
    // Luppe und auslaufende Schlacke
    b.nimm(
      unruhe(kugel(0.4, [1.05, 0.62, 1], 34), 0.09, 5),
      stoff('metall', {
        farbe: '#7a3a1c',
        farbe2: '#3b2620',
        glut: '#ff5208',
        glutstaerke: 0.42,
        p: [0.4, 0, 0, 0],
        rau: 0.7,
      }),
      [0, 0.34, 0],
    );
    b.nimm(
      unruhe(
        rohr(
          [
            [0.1, 0.12, 0.4],
            [0.18, 0.08, 0.85],
            [0.42, 0.06, 1.15],
          ],
          (t) => 0.1 + 0.06 * t,
          { flach: 0.4 },
        ),
        0.025,
        8,
      ),
      stoff('glatt', { farbe: '#1f1c1b', rau: 0.25, glut: '#ff4a10', glutstaerke: 0.12 }),
    );
    // Düse und zwei Schalenbälge
    b.nimm(
      rohr(
        [
          [-0.35, 0.42, 0.05],
          [-1.0, 0.44, 0.1],
        ],
        0.07,
      ),
      lehm('#8d5f40', '#5f3d28'),
    );
    const haut = stoff('leder', { farbe: '#9b6d45', farbe2: '#65432a', doppelseitig: true }),
      blasen: THREE.Group[] = [];
    for (const s of [-1, 1]) {
      const p: V3 = [-1.5, 0, 0.12 + s * 0.34];
      b.nimm(
        unruhe(
          dreh(
            [
              [0, 0],
              [0.27, 0],
              [0.31, 0.3],
              [0.25, 0.32],
              [0, 0.32],
            ],
            34,
          ),
          0.01,
          6,
        ),
        lehm('#8d5f40', '#5f3d28'),
        p,
      );
      b.nimm(
        rohr(
          [
            [-1.25, 0.2, p[2]],
            [-1.08, 0.36, 0.12 + s * 0.08],
            [-0.95, 0.42, 0.1],
          ],
          0.045,
        ),
        lehm('#8d5f40', '#5f3d28'),
      );
      const q = new Bau();
      q.nimm(
        unruhe(
          dreh(
            [
              [0.29, 0],
              [0.24, 0.13],
              [0.1, 0.24],
              [0.03, 0.27],
              [0, 0.27],
            ],
            34,
          ),
          0.012,
          7,
        ),
        haut,
      );
      q.nimm(
        rohr(
          [
            [0, 0.24, 0],
            [0.02, 0.95, 0],
          ],
          0.02,
        ),
        holz(),
      );
      const o = q.fertig();
      o.position.set(p[0], 0.31, p[2]);
      blasen.push(o);
      g.add(o);
    }
    g.add(b.fertig());
    const l = new THREE.PointLight('#ff7a2c', 2, 0, 1.7);
    l.position.set(0.1, 0.6, 0.75);
    g.add(l);
    const setze = (t: number): void => {
      blasen.forEach((o, i) => {
        o.scale.y = 0.62 + 0.38 * Math.sin(t * 3.4 + i * Math.PI);
      });
      l.intensity = 2 + Math.sin(t * 6.8) * 0.3 + Math.sin(t * 19) * 0.12;
    };
    setze(0.4);
    return { gruppe: g, blick: [0.12, 0.35, 1], laeuft: true, takt: (_d, t) => (setze(t), true) };
  },

  qanat: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(4),
      X = 2.7;
    const oben = (x: number): number => 0.72 + 1.45 * (1 - weich(-2.7, 1.6, x)) + 0.03 * Math.sin(x * 5),
      gang = (x: number): number => 0.6 - 0.02 * x,
      grund = (x: number): number => 1.02 - 0.17 * (x + X);
    const schicht = stoff('erde', { farbe: '#b5925f', farbe2: '#8c6c42' }),
      schaechte = [-1.75, -1.15, -0.55, 0.05, 0.65, 1.2],
      w = 0.055,
      ende = 1.75;
    const ueber = (a: number, c: number, n = 16): P2[] =>
      Array.from({ length: n + 1 }, (_, i) => {
        const x = a + ((c - a) * i) / n;
        return [x, oben(x)] as P2;
      });
    // Hintere Hälfte massiv, vordere aufgeschnitten
    b.nimm(
      unruhe(extr([[-X, 0], [X, 0], ...ueber(X, -X, 40)], 1.3, { fase: 0.01 }), 0.012, 5),
      schicht,
      [0, 0, -0.65],
    );
    b.nimm(
      extr(
        [
          [-X, 0],
          [X, 0],
          [X, oben(X)],
          [ende, oben(ende)],
          [ende, gang(ende)],
          [-2.05, gang(-2.05)],
          [-2.05, gang(-2.05) + 0.17],
          [schaechte[0]! - w, gang(-1.8) + 0.17],
          ...ueber(schaechte[0]! - w, -X, 10),
        ],
        0.34,
      ),
      schicht,
      [0, 0, 0.17],
    );
    for (let i = 0; i < schaechte.length; i++) {
      const a = schaechte[i]! + w,
        c = (schaechte[i + 1] ?? ende + 0.02) - w;
      b.nimm(
        extr([[a, gang(a) + 0.17], [c, Math.min(oben(c) - 0.01, gang(c) + 0.17)], ...ueber(c, a, 8)], 0.34),
        schicht,
        [0, 0, 0.17],
      );
      // Aushubring um jeden Schacht
      b.nimm(
        unruhe(
          dreh(
            [
              [0.07, 0.02],
              [0.1, 0.09],
              [0.24, 0],
            ],
            26,
          ),
          0.012,
          9,
        ),
        stoff('sand', { farbe: '#cbaa74', farbe2: '#a98a58' }),
        [schaechte[i]!, oben(schaechte[i]!) - 0.02, -0.04],
      );
    }
    b.nimm(
      quader(X + ende - 0.65, 0.05, 0.3, 'y'),
      stoff('wasser', { farbe: '#4f8f9b', farbe2: '#2c5d68' }),
      [-0.15, gang(0) + 0.025, 0.16],
      [0, 0, -1.15],
    );
    b.nimm(
      extr(
        [
          [-X, 0],
          [0.7, 0],
          [0.55, grund(0.55)],
          [-X, grund(-X)],
        ],
        0.012,
      ),
      stoff('glas', { farbe: '#3f7f92', deckkraft: 0.42 }),
      [0, 0, 0.352],
    );
    // Offener Kanal, Oase
    b.nimm(quader(X - ende, 0.02, 0.13, 'y'), stoff('wasser', { farbe: '#4f8f9b', farbe2: '#2c5d68' }), [
      (X + ende) / 2,
      oben(2.2) + 0.03,
      0.05,
    ]);
    for (const [x, zz, h] of [
      [1.95, -0.35, 0.7],
      [2.3, -0.75, 0.85],
      [2.5, -0.3, 0.6],
    ] as const)
      palme(b, [x, oben(x), zz], h, Math.round(x * 10));
    for (const [x, zz, s] of [
      [1.55, -0.85, 0.24],
      [1.85, -1.0, 0.2],
    ] as const)
      b.nimm(kasten(s, s * 0.75, s * 0.9, 0.01), lehm('#c9a572', '#a8865a'), [x, oben(x) + s * 0.34, zz]);
    g.add(b.fertig());
    const o: V3[] = Array.from({ length: 220 }, () => {
      const x = zwischen(z, 1.95, 2.65);
      return [x, oben(x), zwischen(z, -0.12, 0.02) + (z() < 0.5 ? 0.24 : -0.18)];
    });
    g.add(gras(o, 0.13, '#5f7a34', '#a3b050', { halme: 4, breite: 0.012 }));
    return { gruppe: g, blick: [0.12, 0.35, 1] };
  },

  stahl: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      eisen = stoff('guss', { farbe: '#4a4e52', rau: 0.5 });
    // Kleiner Steckamboss im Holzklotz, Bottich daneben
    b.nimm(unruhe(zyl(0.42, 0.46, 0.75, 30), 0.012, 5), holz(), [-0.75, 0.375, 0]);
    b.nimm(
      extr(
        [
          [-0.5, 0.2],
          [-0.5, 0.3],
          [0.42, 0.3],
          [0.42, 0.2],
          [0.2, 0.14],
          [0.17, 0],
          [-0.17, 0],
          [-0.2, 0.14],
        ],
        0.34,
        { fase: 0.02 },
      ),
      eisen,
      [-0.75, 0.75, 0],
    );
    const fass = stoff('holz', { farbe: '#7a5a3a', farbe2: '#4b3420', doppelseitig: true });
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.5, 0],
          [0.56, 0.78],
        ],
        0.05,
        40,
      ),
      fass,
      [0.75, 0, 0],
    );
    for (const y of [0.16, 0.6])
      b.nimm(
        dreh(
          [
            [0.515 + y * 0.08, 0],
            [0.53 + y * 0.08, 0],
            [0.532 + y * 0.08, 0.07],
            [0.517 + y * 0.08, 0.07],
          ],
          40,
        ),
        eisen,
        [0.75, y, 0],
      );
    b.nimm(
      zyl(0.5, 0.5, 0.02, 40),
      stoff('wasser', { farbe: '#48646a', farbe2: '#2b4146' }),
      [0.75, 0.62, 0],
    );
    g.add(b.fertig());
    // Klinge mit eigener Farbe je Punkt: Glühfarben, danach Anlassfarben
    const geo = extr(
      [
        [-0.55, -0.035],
        [-0.1, -0.045],
        [-0.08, -0.1],
        [0.5, -0.085],
        [0.75, 0.0],
        [0.86, 0.075],
        [-0.08, 0.075],
        [-0.1, 0.035],
        [-0.55, 0.03],
      ],
      0.035,
      { fase: 0.012 },
    );
    const farbe = new Float32Array(geo.getAttribute('position').count * 3),
      ort = geo.getAttribute('position');
    geo.setAttribute('color', new THREE.BufferAttribute(farbe, 3));
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.62,
      roughness: 0.3,
      emissive: new THREE.Color('#ff5a12'),
      emissiveIntensity: 0,
    });
    const klinge = new THREE.Mesh(geo, mat),
      halter = new THREE.Group(),
      zb = new Bau();
    klinge.castShadow = true;
    for (const s of [-1, 1])
      zb.nimm(
        rohr(
          [
            [-0.42, 0, s * 0.03],
            [-0.62, 0, s * 0.045],
            [-0.72, 0, -s * 0.02],
            [-1.5, 0.03, -s * 0.12],
          ],
          0.022,
        ),
        eisen,
      );
    halter.add(klinge, zb.fertig());
    g.add(halter);
    const tafel: [number, string][] = [
        [200, '#b4b8bb'],
        [222, '#e3cf86'],
        [242, '#d5a03c'],
        [262, '#a3602f'],
        [280, '#7d3b66'],
        [298, '#3a4fa0'],
        [318, '#6c9cc6'],
        [345, '#8b949a'],
      ],
      a = new THREE.Color(),
      c = new THREE.Color();
    const stelle = (s: number): void => {
      const tauch = Math.sin(Math.PI * klemme((s - 0.18) / 0.34, 0, 1)),
        wg = weich(0.12, 0.3, s) * (1 - weich(0.4, 0.55, s));
      halter.position.set(
        -0.75 + 1.5 * wg,
        1.09 + 0.6 * wg - 1.05 * tauch * weich(0.24, 0.35, s) * (1 - weich(0.36, 0.46, s)),
        0.02,
      );
      halter.rotation.z = -1.2 * wg;
      const glueh = 1 - weich(0.28, 0.36, s),
        an = weich(0.6, 1, s);
      mat.emissiveIntensity = glueh * 0.95;
      for (let i = 0; i < ort.count; i++) {
        const T = 200 + an * (170 - 95 * klemme((ort.getX(i) + 0.1) / 0.95, 0, 1)),
          k = Math.max(0, tafel.findIndex(([q], j) => T <= q || j === tafel.length - 1) - 1),
          [t0, f0] = tafel[k]!,
          [t1, f1] = tafel[k + 1]!;
        a.set(f0).lerp(c.set(f1), klemme((T - t0) / (t1 - t0), 0, 1));
        if (an === 0) a.set(glueh > 0.5 ? '#7a3520' : '#8e9396');
        farbe.set([a.r, a.g, a.b], i * 3);
      }
      geo.getAttribute('color').needsUpdate = true;
    };
    stelle(0.86);
    return {
      gruppe: g,
      blick: [0.1, 0.45, 1],
      regler: { name: 'Glühen, abschrecken, anlassen', wert: 0.86, stelle },
    };
  },

  'eisen-afrika': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = lehm('#a66a44', '#74452b');
    // Hoher Naturzugofen mit vielen Düsen am Fuß
    b.nimm(
      unruhe(
        dreh(
          [
            [0.55, 0],
            [0.92, 0],
            [0.98, 0.5],
            [0.85, 1.3],
            [0.6, 2.4],
            [0.46, 3.0],
            [0.4, 3.05],
            [0.3, 3.0],
            [0.36, 2.4],
            [0.6, 1.3],
            [0.66, 0.4],
          ],
          60,
          { knick: 0.8 },
        ),
        0.03,
        3,
      ),
      m,
    );
    for (const [y, r] of [
      [0.75, 0.96],
      [1.55, 0.795],
      [2.35, 0.61],
    ] as const)
      b.nimm(
        unruhe(
          dreh(
            [
              [r - 0.02, -0.06],
              [r + 0.045, 0],
              [r - 0.02, 0.06],
            ],
            60,
          ),
          0.012,
          5,
        ),
        m,
        [0, y, 0],
      );
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * 6.283 + 0.2,
        p = (r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
      if (Math.abs(a - 1.45) < 0.3) continue;
      b.nimm(rohr([p(0.8, 0.26), p(1.28, 0.2)], 0.055), lehm('#c0855a', '#8f5a3a'));
      b.nimm(zyl(0.036, 0.036, 0.01, 12), 'schwarz', p(1.286, 0.199), [90, 90 - (a * 180) / Math.PI, 0]);
    }
    // Öffnung für die Luppe
    b.nimm(kugel(0.3, [1, 0.95, 0.3], 24), glut(0.9), [0.12, 0.2, 0.86], [0, 8, 0]);
    b.nimm(
      unruhe(
        rohr(
          [
            [-0.2, 0, 0.9],
            [-0.18, 0.36, 0.9],
            [0.12, 0.52, 0.88],
            [0.42, 0.36, 0.84],
            [0.44, 0, 0.84],
          ],
          0.07,
        ),
        0.01,
        7,
      ),
      m,
    );
    b.nimm(
      unruhe(kugel(0.26, [1.15, 0.7, 1], 28), 0.07, 6),
      stoff('rost', { farbe: '#4c4541', farbe2: '#7a4a30' }),
      [0.95, 0.16, 1.35],
    );
    b.nimm(
      extr(
        [
          [-0.2, 0.1],
          [-0.17, -0.22],
          [0, -0.3],
          [0.17, -0.22],
          [0.2, 0.1],
          [0.05, 0.16],
          [0.05, 0.34],
          [-0.05, 0.34],
          [-0.05, 0.16],
        ],
        0.025,
        { fase: 0.008 },
      ),
      stoff('metall', { farbe: '#6d6f70', farbe2: '#6b4030', p: [0.35, 0, 0, 0], rau: 0.5 }),
      [1.55, 0.03, 1.1],
      [-90, 0, 30],
    );
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.26, 0],
          [0.36, 0.3],
        ],
        0.03,
        30,
      ),
      stoff('stroh', { farbe: '#b08f52', farbe2: '#7c6233', doppelseitig: true }),
      [-1.35, 0, 0.95],
    );
    b.nimm(
      unruhe(zyl(2.05, 2.1, 0.08, 60), 0.02, 2),
      stoff('erde', { farbe: '#9a6a45', farbe2: '#6f4a2f' }),
      [0, -0.04, 0.2],
    );
    figur(b, [-1.4, 0, 0.1], 60, {
      farbe: '#4a3022',
      gewandfarbe: '#8d5a3a',
      gewand: 'schurz',
      haltung: 'zeigen',
    });
    g.add(
      b.fertig(),
      haufen(unruhe(kugel(0.07, [1.2, 0.8, 1], 6), 0.02, 9), kohle(), 90, 0.29, 0.16, [-1.35, 0.24, 0.95], {
        seed: 4,
      }),
    );
    return { gruppe: g, blick: [0.2, 0.25, 1] };
  },

  muenze: () => {
    const b = new Bau(),
      el = stoff('metall', { farbe: '#e0b458', farbe2: '#a87f34', rau: 0.36, metall: 0.7 }),
      eisen = stoff('metall', { farbe: '#6c6d6e', farbe2: '#5f3b2b', p: [0.3, 0, 0, 0], rau: 0.55 });
    const pfad = (
      c: CanvasRenderingContext2D,
      p: readonly (readonly [number, number])[],
      B: number,
    ): void => {
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo : c.moveTo).call(c, B / 2 + x * B * 0.4, B / 2 + y * B * 0.4));
      c.closePath();
    };
    const loewe: Maler = (c, B) => {
      // Löwenkopf nach rechts, wie auf lydischen Drittelstateren
      const g = c.createRadialGradient(B * 0.48, B * 0.45, 0, B * 0.48, B * 0.5, B * 0.42);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.75, '#ddd');
      g.addColorStop(1, '#a5a5a5');
      c.fillStyle = g;
      pfad(
        c,
        linie(
          [
            [-0.85, 0.5, 0],
            [-0.98, 0.1, 0],
            [-0.9, -0.4, 0],
            [-0.6, -0.78, 0],
            [-0.15, -0.9, 0],
            [0.18, -0.78, 0],
            [0.38, -0.55, 0],
            [0.58, -0.44, 0],
            [0.78, -0.38, 0],
            [0.88, -0.22, 0],
            [0.8, -0.05, 0],
            [0.58, 0.0, 0],
            [0.36, 0.05, 0],
            [0.26, 0.15, 0],
            [0.4, 0.27, 0],
            [0.6, 0.25, 0],
            [0.74, 0.36, 0],
            [0.6, 0.55, 0],
            [0.28, 0.58, 0],
            [0.02, 0.76, 0],
            [-0.42, 0.84, 0],
          ],
          160,
          true,
        ).map(([x, y]) => [x, y] as const),
        B,
      );
      c.fill();
      // Mähne in zwei Reihen Locken
      c.strokeStyle = '#a2a2a2';
      c.lineCap = 'round';
      for (const [r0, r1, n, v] of [
        [0.17, 0.25, 11, 0],
        [0.27, 0.36, 15, 0.12],
      ] as const)
        for (let i = 0; i < n; i++) {
          const a = 1.7 + v + (i * 3.3) / n;
          c.lineWidth = B * 0.016;
          c.beginPath();
          c.moveTo(B * (0.42 + Math.cos(a) * r0), B * (0.48 + Math.sin(a) * r0));
          c.quadraticCurveTo(
            B * (0.42 + Math.cos(a + 0.16) * r1 * 0.86),
            B * (0.48 + Math.sin(a + 0.16) * r1 * 0.86),
            B * (0.42 + Math.cos(a) * r1),
            B * (0.48 + Math.sin(a) * r1),
          );
          c.stroke();
        }
      c.fillStyle = '#777';
      c.beginPath();
      c.ellipse(B * 0.6, B * 0.365, B * 0.034, B * 0.022, 0.25, 0, 7);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(B * 0.602, B * 0.364, B * 0.013, 0, 7);
      c.fill();
      c.beginPath();
      c.ellipse(B * 0.42, B * 0.3, B * 0.045, B * 0.07, -0.5, 0, 7);
      c.fill();
      for (const [x, y, s] of [
        [0.48, 0.03, 1],
        [0.7, -0.02, 1],
        [0.5, 0.29, -1],
        [0.62, 0.28, -1],
      ] as const) {
        pfad(
          c,
          [
            [x - 0.05, y],
            [x + 0.05, y],
            [x, y + s * 0.13],
          ],
          B,
        );
        c.fill();
      }
      for (let i = 0; i < 7; i++) {
        c.save();
        c.translate(B * 0.67, B * 0.235);
        c.rotate(-2.3 + i * 0.36);
        c.fillRect(B * 0.018, -B * 0.006, B * 0.05, B * 0.012);
        c.restore();
      }
    };
    const punze: Maler = (c, B) => {
      for (const [x, y, s, w] of [
        [0.4, 0.52, 0.2, 0.1],
        [0.62, 0.5, 0.17, -0.12],
      ] as const) {
        c.save();
        c.translate(B * x, B * y);
        c.rotate(w);
        c.fillStyle = '#000';
        c.fillRect(-B * s * 0.5, -B * s * 0.8, B * s, B * s * 1.6);
        c.strokeStyle = '#555';
        c.lineWidth = B * 0.012;
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.moveTo(-B * s * 0.4, B * (-0.12 + i * 0.07));
          c.lineTo(B * s * 0.4, B * (-0.08 + i * 0.05));
          c.stroke();
        }
        c.restore();
      }
    };
    b.nimm(
      scheibenrelief(0.72, 0.3, 640, 0.13, loewe, { nu: 260, weich: 3, unrund: 0.022, dunkel: 0 }),
      el,
      [-0.85, 0, 0.1],
    );
    b.nimm(
      scheibenrelief(0.68, 0.3, 480, 0.13, punze, { nu: 200, weich: 2, unrund: 0.026, dunkel: 0 }),
      el,
      [0.62, 0, 0.45],
      [0, 30, 0],
    );
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.4, 0.02],
            [0.52, 0.16],
            [0.38, 0.32],
            [0, 0.35],
          ],
          40,
        ),
        0.02,
        4,
      ),
      el,
      [1.65, 0, -0.35],
    );
    // Punzen und Hammer
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.12, 0],
          [0.17, 0.16],
          [0.19, 0.9],
          [0.24, 0.98],
          [0, 1.02],
        ],
        8,
        { knick: 0.2 },
      ),
      eisen,
      [0.35, 0.19, -0.75],
      [90, 0, 74],
    );
    b.nimm(kasten(0.72, 0.34, 0.34, 0.04), eisen, [-0.9, 0.18, -1.15], [0, 16, 0]);
    b.nimm(
      rohr(
        [
          [-0.9, 0.18, -1.15],
          [0.55, 0.13, -1.55],
        ],
        0.06,
      ),
      holz(),
    );
    return { gruppe: b.fertig(), blick: [0, 1, 0.75] };
  },

  'terra-preta': () => {
    const g = new THREE.Group(),
      z = zufall(8),
      B = 1.05,
      H = 1.75;
    const saeule = (x: number, preta: boolean): void => {
      const maler: Maler = (c, w, h) => {
        const v = c.createLinearGradient(0, 0, 0, h);
        if (preta) {
          v.addColorStop(0, '#1d1712');
          v.addColorStop(0.55, '#2a2019');
          v.addColorStop(0.72, '#5b3d23');
          v.addColorStop(1, '#b07437');
        } else {
          v.addColorStop(0, '#6d5133');
          v.addColorStop(0.07, '#a0713f');
          v.addColorStop(0.2, '#bd8443');
          v.addColorStop(1, '#c78a42');
        }
        c.fillStyle = v;
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) {
          c.fillStyle = z() < 0.5 ? 'rgba(0,0,0,.14)' : 'rgba(255,225,170,.08)';
          const s = zwischen(z, 1, 5);
          c.fillRect(z() * w, z() * h, s, s);
        }
        if (preta) {
          for (let i = 0; i < 90; i++) {
            c.fillStyle = '#080605';
            const s = zwischen(z, 3, 11);
            c.fillRect(z() * w, z() * h * 0.62, s * 1.3, s);
          }
          for (let i = 0; i < 13; i++) {
            c.save();
            c.translate(z() * w, h * zwischen(z, 0.08, 0.6));
            c.rotate(z() * 3);
            c.fillStyle = ['#a5633a', '#c08150', '#8d4f2e'][i % 3]!;
            c.beginPath();
            c.moveTo(-18, -6);
            c.lineTo(16, -10);
            c.lineTo(20, 5);
            c.lineTo(-10, 9);
            c.fill();
            c.restore();
          }
        }
        altern(c, w, h, preta ? 4 : 7, 0.8);
      };
      const wand = (dreh_: number): THREE.Mesh => {
        const m = bildflaeche(
          B,
          H,
          420,
          maler,
          (u, v) => [(u - 0.5) * B, v * H, B / 2 + 0.012 * Math.sin(u * 23 + v * 31) * Math.sin(v * 17)],
          { nu: 30, nv: 40, rau: 1 },
        );
        m.rotation.y = dreh_;
        m.position.x = x;
        return m;
      };
      g.add(wand(0), wand(Math.PI / 2), wand(-Math.PI / 2), wand(Math.PI));
      const b = new Bau();
      b.nimm(
        unruhe(quader(B, 0.03, B), 0.01, 7),
        stoff('erde', { farbe: preta ? '#2a2019' : '#7d5c38', farbe2: preta ? '#15100c' : '#5b4126' }),
        [x, H, 0],
      );
      // Maniok: kräftig auf dunkler Erde, kümmerlich daneben
      const st = stoff('rinde', { farbe: '#7d6a4a', farbe2: '#4b3d2a' }),
        blatt = stoff('laub', {
          farbe: preta ? '#4f8a3a' : '#a39a4a',
          farbe2: preta ? '#2f5f28' : '#7c7434',
          doppelseitig: true,
        });
      for (const [px, pz, h] of preta
        ? ([
            [-0.25, 0.1, 0.95],
            [0.25, -0.15, 1.1],
            [0.1, 0.32, 0.7],
          ] as const)
        : ([
            [-0.15, 0.1, 0.42],
            [0.25, -0.1, 0.34],
          ] as const)) {
        b.nimm(
          rohr(
            [
              [x + px, H, pz],
              [x + px + 0.03, H + h * 0.55, pz],
              [x + px + 0.08, H + h, pz + 0.04],
            ],
            0.02,
          ),
          st,
        );
        const n = preta ? 11 : 5;
        for (let i = 0; i < n; i++) {
          const a = i * 2.4,
            y = H + h * (0.45 + (0.55 * i) / n),
            L = preta ? 0.26 : 0.15,
            k: V3 = [x + px + 0.05 + Math.cos(a) * L, y + 0.05, pz + Math.sin(a) * L];
          b.nimm(rohr([[x + px + 0.05, y, pz], k], 0.007), st);
          for (let q = -2; q <= 2; q++) {
            const w = a + q * 0.5,
              l = L * (0.85 - Math.abs(q) * 0.12);
            b.nimm(
              rohr(
                [
                  k,
                  [k[0] + Math.cos(w) * l * 0.55, k[1] + 0.01, k[2] + Math.sin(w) * l * 0.55],
                  [k[0] + Math.cos(w) * l, k[1] - 0.06, k[2] + Math.sin(w) * l],
                ],
                (t) => 0.004 + 0.028 * Math.sin(Math.PI * Math.min(0.97, t + 0.03)),
                { flach: 0.18, seg: 8, stuecke: 8 },
              ),
              blatt,
            );
          }
        }
      }
      g.add(b.fertig());
    };
    saeule(-0.78, false);
    saeule(0.78, true);
    const s = new Bau();
    for (let i = 0; i < 5; i++)
      s.nimm(
        unruhe(
          extr(
            [
              [-0.13, -0.07],
              [0.1, -0.1],
              [0.14, 0.05],
              [-0.06, 0.1],
            ],
            0.03,
            { fase: 0.008 },
          ),
          0.006,
          9,
        ),
        stoff('ton', { farbe: ['#a5633a', '#c08150', '#8d4f2e'][i % 3]!, farbe2: '#5f3520' }),
        [0.35 + i * 0.24, 0.02, 0.95 + (i % 2) * 0.17],
        [-90, 0, i * 63],
      );
    g.add(s.fertig());
    return { gruppe: g, blick: [0.35, 0.3, 1] };
  },
  navigation: () => {
    const g = new THREE.Group(),
      F = 3.4,
      WELLE = 0.36,
      K = (Math.PI * 2) / WELLE,
      /** Halbmesser des Riffs, an dem die Dünung langsamer wird */
      R = 0.6,
      // Winkel, unter dem die beiden Hälften hinter der Insel zusammenlaufen
      COS = Math.cos(0.5),
      SIN = Math.sin(0.5);
    /**
     * Dünung von Osten (+x). Über dem flachen Riff bleibt jeder Kamm zurück, seine Enden eilen voraus: Er
     * biegt sich um die Insel. Dahinter laufen beide Hälften schräg aufeinander zu.
     */
    const verzug = (x: number, y: number): number =>
      0.78 * WELLE * Math.exp(-((x * x + y * y) / (R * R)) * 1.1);
    const lee = (x: number, y: number): number =>
      klemme((-x - 0.12) / 0.5) * Math.exp(-((y / (0.3 + 0.34 * Math.max(0, -x))) ** 2));
    const druck = (x: number, y: number, t: number): number => {
      const l = lee(x, y),
        r = Math.hypot(x, y),
        an = klemme((r - 0.3) / 0.16),
        gerade = Math.cos(K * (x - verzug(x, y)) + t),
        // Hinter der Insel: zwei Wellenzüge, je von einer Seite herumgebogen
        links = Math.cos(K * (x * COS + (y + 0.1) * SIN) + t),
        rechts = Math.cos(K * (x * COS - (y - 0.1) * SIN) + t);
      return an * ((1 - l) * gerade + l * 0.62 * (links + rechts));
    };
    const N = 118,
      see = formbar(F, F, (u, v) => [(u - 0.5) * F, 0, (0.5 - v) * F], N, N),
      meer = new THREE.Mesh(see.geo, stoff('glatt', { farbe: '#34626e', rau: 0.24 }));
    meer.receiveShadow = true;
    g.add(meer);
    const b = new Bau();
    b.nimm(quader(F, 0.16, F, 'y'), stoff('glatt', { farbe: '#1c3f4a', rau: 0.4 }), [0, -0.115, 0]);
    // Atoll: Riff, Sand, Palmen
    b.nimm(
      unruhe(kugel(0.33, [1, 0.17, 1.2], 40), 0.03, 6, 5),
      stoff('erde', { farbe: '#d9c79a', farbe2: '#b39a68' }),
      [0, 0.0, 0],
    );
    const z = zufall(4),
      laub = stoff('stroh', { farbe: '#5f7c3c', farbe2: '#3d5426', doppelseitig: true });
    for (let i = 0; i < 9; i++) {
      const w = i * 2.4,
        r = 0.06 + (i / 9) * 0.17,
        x = Math.cos(w) * r,
        q = Math.sin(w) * r * 1.15,
        h = zwischen(z, 0.2, 0.31),
        n = zwischen(z, -0.05, 0.05);
      b.nimm(
        rohr(
          [
            [x, 0.03, q],
            [x + n * 0.4, 0.03 + h * 0.5, q],
            [x + n, 0.03 + h, q],
          ],
          (t) => 0.0085 - 0.003 * t,
          { seg: 6 },
        ),
        stoff('holz', { farbe: '#8a7354', farbe2: '#5a4730' }),
      );
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + i,
          l = 0.095;
        b.nimm(
          tuch(
            l,
            0.03,
            (u, v) => [
              x +
                n +
                Math.cos(a) * u * l -
                Math.sin(a) * (v - 0.5) * 0.028 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12)),
              0.03 + h + 0.03 * Math.sin(u * 2.2) - 0.05 * u * u,
              q +
                Math.sin(a) * u * l +
                Math.cos(a) * (v - 0.5) * 0.028 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12)),
            ],
            6,
            2,
          ),
          laub,
        );
      }
    }
    g.add(b.fertig());
    // Stabkarte: gerade Rippen als Rahmen, gebogene folgen den Kämmen
    const karte = new THREE.Group(),
      k = new Bau(),
      rippe = stoff('holz', { farbe: '#c3a56d', farbe2: '#8d6f3e', relief: 0.5 }),
      band = stoff('seil', { farbe: '#8a6b41', farbe2: '#5c4527' });
    const H = 1.42,
      stab = (p: V3[], r = 0.017): void => {
        k.nimm(rohr(p, r, { seg: 8, stuecke: 40 }), rippe);
      },
      knoten = (x: number, y: number): void => {
        k.nimm(ring(0.026, 0.011, 14, 6), band, [x, 0, y], [0, 45, 0]);
        k.nimm(ring(0.026, 0.011, 14, 6), band, [x, 0, y], [0, -45, 0]);
      };
    for (const s of [-1, 1]) {
      stab([
        [-H, 0, s * H],
        [0, 0, s * H],
        [H, 0, s * H],
      ]);
      stab([
        [s * H, 0.024, -H],
        [s * H, 0.024, 0],
        [s * H, 0.024, H],
      ]);
      for (const q of [-1, 1]) knoten(s * H, q * H);
    }
    // Gerade Kämme weit vor der Insel, gebogene dicht an ihr: Orte gleicher Phase
    const kamm = (x0: number, bis: number): V3[] => {
      const p: V3[] = [];
      for (let i = 0; i <= 24; i++) {
        const y = -bis + (2 * bis * i) / 24;
        let x = x0;
        for (let j = 0; j < 12; j++) x = x0 + verzug(x, y);
        p.push([x, 0.012, y]);
      }
      return p;
    };
    const lagen = [3, 2, 1].map((n) => n * WELLE);
    for (const x0 of lagen) stab(kamm(x0, H));
    // Hinter der Insel kreuzen sich die Kämme beider Seiten
    for (const s of [-1, 1])
      for (const n of [1, 2, 3]) {
        const p: V3[] = [];
        for (let i = 0; i <= 12; i++) {
          const y = -0.34 + (i / 12) * 1.15;
          p.push([(-n * WELLE - (y + 0.1) * SIN) / COS, 0.018 + 0.01 * s, s * y]);
        }
        stab(
          p.filter((q) => q[0] > -H - 0.03),
          0.014,
        );
      }
    // Die Linie der Kreuzungen führt zur Insel
    stab([
      [-H, -0.012, 0],
      [-0.7, -0.012, 0],
      [H, -0.012, 0],
    ]);
    for (const x0 of lagen) knoten(x0, 0);
    const kauri = unruhe(kugel(0.062, [1.25, 0.62, 0.86], 22), 0.004, 9, 2),
      schale = stoff('glatt', { farbe: '#efe6d2', rau: 0.22 });
    k.nimm(kauri, schale, [0, 0.03, 0], [0, 24, 0]);
    for (const [x, y] of [
      [-H, 0.86],
      [H, -0.86],
      [-0.98, -H],
    ] as const)
      k.nimm(kauri.clone(), schale, [x, 0.03, y], [0, 70 * x, 0]);
    karte.add(k.fertig());
    g.add(karte);
    const text = bildtext(g);
    let phase = 0;
    const bewege = (): void =>
      see.form((u, v) => {
        const x = (u - 0.5) * F,
          y = (0.5 - v) * F;
        return [x, 0.034 * druck(x, y, phase), y];
      });
    const stelle = (s: number): void => {
      const f = weich(0, 1, s);
      karte.position.y = 0.09 + f * 0.85;
      karte.rotation.x = f * 0.16;
      karte.visible = s > 0.02;
      text(
        s < 0.02
          ? 'Die Dünung biegt sich um die Insel und kreuzt sich dahinter'
          : s < 0.35
            ? 'Die gebogenen Rippen liegen auf den Wellenkämmen'
            : 'Die Stabkarte: Rippen für die Dünung, Schnecken für Inseln',
      );
    };
    bewege();
    stelle(0.5);
    return {
      gruppe: g,
      blick: [0.35, 0.95, 1],
      naehe: 0.86,
      regler: { name: 'Vom Meer zur Karte', wert: 0.5, stelle },
      takt: (dt, _t, s) => {
        // Unter der aufliegenden Karte steht die Welle still, damit man vergleichen kann
        if (s > 0.02 && s < 0.35) phase = 0;
        else phase += dt * 1.5;
        bewege();
        return true;
      },
      laeuft: true,
      hinweis:
        'Vereinfacht auf eine einzige Dünung und eine Insel. Eine Lehrkarte zeigt Muster, keine Entfernungen, und blieb an Land.',
    };
  },
};
export default exponate;
