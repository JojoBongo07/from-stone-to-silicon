import * as THREE from 'three';
import { zufall, zwischen } from '../core/zufall.ts';
import {
  Bau,
  dreh,
  extr,
  gefaess,
  kugel,
  kurve,
  ring,
  rohr,
  strang,
  tuch,
  unruhe,
  verforme,
  zyl,
  type P2,
  type V3,
} from '../three/kit.ts';
import { flamme, feldstein } from '../three/natur.ts';
import { geroell, STEINE, steinNetz, zweiseitig } from '../three/stein.ts';
import { stoff } from '../three/stoff.ts';
import { auflegen } from './schlag.ts';
import { bildflaeche, handform, haufen, linie, wickel } from './teile.ts';
import type { Exponatbau } from './index.ts';

const pech = () => stoff('glatt', { farbe: '#15110e', rau: 0.28 });
const sehne = () => stoff('seil', { farbe: '#c9b184', farbe2: '#8d7446', skala: 3 });
const bast = () => stoff('seil', { farbe: '#b0915c', farbe2: '#6d5530', skala: 2 });
const knochen = () => stoff('knochen', { farbe: '#dccfae', farbe2: '#b1955f', relief: 1 });
const schaftholz = () => stoff('holz', { farbe: '#9a7750', farbe2: '#5f4329', relief: 1.8 });

const exponate: Record<string, Exponatbau> = {
  levallois: () => {
    const g = new THREE.Group(),
      f = STEINE.obsidian;
    g.add(
      auflegen(
        steinNetz(
          zweiseitig(14, { laenge: 1.7, breite: 1.45, dicke: 0.55, basis: 0.92, schlaege: 11, retusche: 8 }),
          STEINE.feuerstein,
          58,
        ),
        -0.45,
        -0.1,
        [-78, 0, 20],
      ),
    );
    g.add(
      auflegen(
        steinNetz(
          zweiseitig(9, { laenge: 1.35, breite: 0.72, dicke: 0.15, basis: 0.75, schlaege: 4, retusche: 16 }),
          f,
          52,
        ),
        0.95,
        0.55,
        [-70, 0, -24],
      ),
    );
    return { gruppe: g, blick: [0.15, 0.95, 0.9] };
  },

  ocker: () => {
    const b = new Bau(),
      rot = stoff('glatt', { farbe: '#8e2f1b', rau: 0.7 });
    // Muschelschale eines Seeohrs, innen Perlmutt, gefüllt mit Farbe
    const schale = unruhe(
      gefaess(
        kurve([
          [0, 0],
          [0.5, 0.06],
          [0.95, 0.32],
          [1.08, 0.5],
        ]),
        0.05,
      ),
      0.035,
      5,
    );
    b.nimm(
      schale,
      stoff('stein', {
        farbe: '#a7a79c',
        farbe2: '#c9b7a4',
        farbe3: '#7f8f8c',
        skala: 2.4,
        relief: 0.7,
        rau: 0.4,
      }),
      [0, 0.03, 0],
      [0, 20, 5],
      [1.15, 0.9, 0.82],
    );
    b.nimm(unruhe(kugel(0.86, [1.12, 0.1, 0.8]), 0.05, 7), rot, [0, 0.28, 0], [0, 20, 5]);
    b.nimm(
      unruhe(
        rohr(
          [
            [-0.7, 0.36, 0.1],
            [0.25, 0.5, -0.18],
            [1.35, 0.82, -0.5],
          ],
          (t) => 0.035 + 0.045 * t,
        ),
        0.008,
        9,
      ),
      knochen(),
    );
    b.nimm(
      feldstein(0.42, 11, 0.7),
      stoff('stein', { farbe: '#8c3b22', farbe2: '#5f2214', relief: 1.4 }),
      [-1.35, 0.28, 0.75],
      [0, 30, 0],
    );
    b.nimm(
      feldstein(0.2, 12, 0.7),
      stoff('stein', { farbe: '#a04a2a', farbe2: '#6f2a18', relief: 1.4 }),
      [-0.85, 0.13, 1.15],
    );
    const g = b.fertig();
    g.add(
      haufen(kugel(0.028, [1, 0.7, 1], 5), rot, 220, 0.42, 0.1, [0.85, 0, 1.05], {
        seed: 3,
        mass: [0.4, 1.3],
      }),
    );
    return { gruppe: g, blick: [0.2, 0.95, 1] };
  },

  schaeftung: () => {
    const g = new THREE.Group();
    const schaft = new Bau(),
      spitze = new THREE.Group(),
      kitt = new Bau(),
      band = new Bau();
    schaft.nimm(
      unruhe(
        rohr(
          [
            [-2.6, 0, 0],
            [0, 0, 0],
          ],
          (t) => 0.075 + 0.012 * t,
        ),
        0.006,
        9,
      ),
      schaftholz(),
    );
    const s = steinNetz(
      zweiseitig(18, { laenge: 1.25, breite: 0.52, dicke: 0.13, basis: 0.6, schlaege: 6, retusche: 26 }),
      STEINE.honig,
      54,
    );
    s.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
    s.position.set(0.5, 0, 0);
    spitze.add(s);
    kitt.nimm(unruhe(kugel(0.17, [1.7, 0.75, 0.95]), 0.02, 6), pech(), [0.02, 0, 0]);
    band.nimm(
      wickel([-0.5, 0, 0], [0, 0, 0], (t) => 0.1 + 0.05 * t, 11, 0.022),
      sehne(),
    );
    band.nimm(
      wickel([-0.32, 0, 0], [0.13, 0, 0], (t) => 0.13 + 0.045 * t, 6, 0.022, { von: 2 }),
      sehne(),
    );
    const a = schaft.fertig(),
      k = kitt.fertig(),
      w = band.fertig();
    g.add(a, spitze, k, w);
    g.rotation.z = 0.42;
    const stelle = (q: number): void => {
      spitze.position.x = q * 1.35;
      k.position.x = q * 0.55;
      w.position.set(-q * 0.15, q * 0.42, 0);
      a.position.x = -q * 0.35;
    };
    return { gruppe: g, blick: [0.35, 0.4, 1], schwebt: true, regler: { name: 'Auseinandernehmen', stelle } };
  },

  birkenpech: () => {
    const b = new Bau();
    const birke = stoff('rinde', {
      farbe: '#d8d2c4',
      farbe2: '#6b6258',
      relief: 0.5,
      skala: 0.8,
      doppelseitig: true,
    });
    const rolle = (r: number, l: number, n: number): THREE.BufferGeometry => {
      const p: P2[] = [],
        q: P2[] = [];
      for (let i = 0; i <= 60; i++) {
        const w = (i / 60) * n * Math.PI * 2,
          R = r * (0.45 + (0.55 * i) / 60);
        p.push([Math.cos(w) * R, Math.sin(w) * R]);
        q.unshift([Math.cos(w) * (R - 0.022), Math.sin(w) * (R - 0.022)]);
      }
      return extr([...p, ...q], l, { fase: 0.004, achse: 'z' });
    };
    b.nimm(rolle(0.3, 2.1, 2.3), birke, [-0.35, 0.3, -0.35], [0, 68, 0]);
    b.nimm(rolle(0.21, 1.5, 1.8), birke, [0.25, 0.21, 0.3], [0, 96, 0]);
    b.nimm(unruhe(kugel(0.36, [1.25, 0.62, 1]), 0.05, 4), pech(), [-0.95, 0.2, 0.85]);
    b.nimm(unruhe(kugel(0.13, [1.4, 0.5, 1]), 0.03, 6), pech(), [-0.38, 0.06, 1.2]);
    const g = b.fertig();
    g.add(
      auflegen(
        steinNetz(
          zweiseitig(41, { laenge: 0.95, breite: 0.5, dicke: 0.16, basis: 0.7, schlaege: 5, retusche: 10 }),
          STEINE.feuerstein,
          46,
        ),
        0.75,
        1.05,
        [-84, 0, 60],
      ),
    );
    const k = new Bau();
    k.nimm(unruhe(kugel(0.24, [1.2, 0.8, 0.9]), 0.04, 6), pech(), [0.36, 0.15, 1.2]);
    g.add(k.fertig());
    return { gruppe: g, blick: [0.1, 0.8, 1] };
  },

  schmuck: () => {
    const b = new Bau(),
      z = zufall(3);
    // Reusenschnecke: hohes Gewinde, dicke Mündung, ein gebohrtes Loch
    const schnecke = (): THREE.BufferGeometry => {
      const p: P2[] = [[0, -0.5]];
      for (let i = 0; i < 6; i++) {
        const y = -0.36 + i * 0.15,
          r = [0.2, 0.27, 0.25, 0.19, 0.12, 0.06][i]!;
        p.push([r * 0.94, y - 0.06], [r, y], [r * 0.9, y + 0.055]);
      }
      p.push([0, 0.52]);
      return verforme(dreh(p, 26, { knick: 2 }), (v) => {
        const w = Math.atan2(v.z, v.x);
        v.y += (w / 6.28) * 0.15;
      });
    };
    const n = 17,
      form = schnecke();
    const kette = linie(
      [
        [-1.5, 0.2, -0.5],
        [-1.15, 0.2, 0.6],
        [0, 0.2, 1.05],
        [1.2, 0.2, 0.6],
        [1.5, 0.2, -0.45],
        [0.9, 0.2, -1.05],
        [-0.8, 0.2, -1.1],
      ],
      200,
      true,
    );
    b.nimm(rohr(kette, 0.03, { seg: 7, stuecke: 200, zu: true }), sehne());
    for (let i = 0; i < n; i++) {
      const j = Math.round(20 + (i / (n - 1)) * 128),
        p = kette[j]!,
        q = kette[(j + 2) % 200]!,
        w = (Math.atan2(q[2] - p[2], q[0] - p[0]) * 180) / Math.PI,
        rot = i % 5 === 1;
      b.nimm(
        form.clone(),
        stoff('stein', {
          farbe: rot ? '#b9684a' : '#d9c6a2',
          farbe2: rot ? '#8c3f28' : '#a98a5e',
          skala: 3,
          relief: 0.35,
          rau: 0.35,
        }),
        [p[0], 0.2, p[2]],
        [zwischen(z, 70, 96), -w, zwischen(z, -14, 14)],
        zwischen(z, 0.62, 0.74),
      );
      b.nimm(zyl(0.05, 0.05, 0.02, 12), stoff('glatt', { farbe: '#33261a' }), [p[0], 0.36, p[2]]);
    }
    return { gruppe: b.fertig(), blick: [0.12, 1, 0.8] };
  },

  kleidung: () => {
    const b = new Bau(),
      h = stoff('holz', { farbe: '#7b5f41', farbe2: '#4a3524', relief: 2 }),
      W = 1.25,
      H = 1.75;
    b.nimm(
      rohr(
        [
          [-W, 0, 0.12],
          [-W * 0.96, H * 2 + 0.2, 0],
        ],
        0.07,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [W, 0, 0.12],
          [W * 0.95, H * 2 + 0.25, 0],
        ],
        0.07,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [-W - 0.25, 0.28, 0.12],
          [W + 0.25, 0.32, 0.12],
        ],
        0.06,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [-W - 0.25, H * 2, 0],
          [W + 0.25, H * 2 - 0.05, 0],
        ],
        0.06,
      ),
      h,
    );
    b.nimm(
      rohr(
        [
          [0.1, 0, -1.2],
          [0, H * 1.9, -0.03],
        ],
        0.05,
      ),
      h,
    );
    // Aufgespannte Haut: Beinzipfel oben und unten, dazwischen der Rumpf
    const breite = (v: number): number =>
        0.62 + 0.3 * Math.exp(-(((v - 0.06) / 0.1) ** 2)) + 0.26 * Math.exp(-(((v - 0.93) / 0.09) ** 2)),
      umriss: P2[] = [];
    b.nimm(
      tuch(
        2,
        3,
        (u, v) => {
          const q = 2 * u - 1,
            x = q * breite(v),
            zipfel =
              v < 0.1
                ? 0.28 * (1 - Math.abs(q)) * (1 - v / 0.1)
                : v > 0.9
                  ? -0.24 * (1 - Math.abs(q)) * ((v - 0.9) / 0.1)
                  : 0;
          return [
            x * (1 + 0.02 * Math.sin(v * 31)),
            H + 0.1 + (v - 0.5) * 2.75 + zipfel,
            0.05 + 0.05 * Math.sin(u * 7 + v * 4),
          ];
        },
        40,
        60,
      ),
      stoff('leder', { farbe: '#a9835a', farbe2: '#6c4a2b', skala: 0.9, relief: 0.8, doppelseitig: true }),
    );
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1])
        umriss.push([s * breite(0.03 + (i / 7) * 0.94) * 0.98, (0.03 + (i / 7) * 0.94 - 0.5) * 2.75]);
    const seil = sehne();
    for (const [x, y] of umriss) {
      const ecke = Math.abs(y) > 1.2;
      b.nimm(
        rohr(
          [
            [x * 0.97, H + 0.1 + y * 0.99, 0.08],
            ecke
              ? [x * 1.12, y > 0 ? H * 2 - 0.02 : 0.31, 0.06]
              : [Math.sign(x) * W * 0.98, H + 0.1 + y * 1.08, 0.06],
          ],
          0.014,
        ),
        seil,
      );
    }
    const g = b.fertig();
    g.add(
      auflegen(
        steinNetz(
          zweiseitig(52, { laenge: 0.7, breite: 0.5, dicke: 0.2, basis: 0.8, schlaege: 5, retusche: 16 }),
          STEINE.feuerstein,
          40,
        ),
        0.75,
        0.85,
        [-82, 0, 30],
      ),
    );
    return { gruppe: g, blick: [0.35, 0.22, 1] };
  },

  reibstein: () => {
    const b = new Bau(),
      sand = stoff('stein', { farbe: '#b08d62', farbe2: '#8c6b45', relief: 1.1, skala: 1.6 });
    const platte = unruhe(
      verforme(kugel(1, [1.75, 0.42, 1.1], 60), (v) => {
        const r = Math.hypot(v.x / 1.25, v.z / 0.72);
        if (v.y > 0) v.y = Math.min(v.y, 0.3) - 0.17 * Math.exp(-r * r * 1.3);
      }),
      0.035,
      3,
    );
    b.nimm(platte, sand, [0, 0.36, 0]);
    b.nimm(
      unruhe(kugel(0.4, [1.25, 0.55, 0.85]), 0.03, 4, 7),
      stoff('stein', { farbe: '#8b7d6c', farbe2: '#65594b', relief: 0.8 }),
      [0.42, 0.68, -0.05],
      [0, 24, 12],
    );
    const g = b.fertig();
    g.add(
      haufen(
        kugel(0.03, [1, 0.8, 1], 5),
        stoff('glatt', { farbe: '#efe3c4', rau: 1 }),
        260,
        0.5,
        0.06,
        [-0.35, 0.5, 0.05],
        { seed: 6, mass: [0.3, 1] },
      ),
    );
    g.add(
      haufen(
        kugel(0.055, [1, 0.65, 0.62], 6),
        stoff('glatt', { farbe: '#a87b3c', rau: 0.6 }),
        210,
        0.62,
        0.24,
        [1.35, 0, 1.15],
        { seed: 9 },
      ),
    );
    return { gruppe: g, blick: [0.15, 0.85, 1] };
  },

  bildkunst: () => {
    const g = new THREE.Group(),
      hand = handform();
    const wand = (u: number, v: number): V3 => [
      (u - 0.5) * 3.4,
      v * 2.6,
      0.16 * Math.sin(u * 5.2 + 1) * Math.cos(v * 3.1) +
        0.05 * Math.sin(u * 13 + v * 9) * Math.sin(v * 7) -
        0.5 * (u - 0.5) ** 2,
    ];
    g.add(
      bildflaeche(
        3.4,
        2.6,
        1500,
        (c, b, h) => {
          const z = zufall(4);
          for (let i = 0; i < 900; i++) {
            c.fillStyle = `rgba(${zwischen(z, 120, 214)},${zwischen(z, 104, 186)},${zwischen(z, 82, 150)},.1)`;
            c.beginPath();
            c.ellipse(
              z() * b,
              z() * h,
              zwischen(z, 20, 190),
              zwischen(z, 8, 60),
              zwischen(z, -0.4, 0.4),
              0,
              7,
            );
            c.fill();
          }
          // Gesprühte Farbe auf eigener Fläche, die Hand bleibt ausgespart
          const k = document.createElement('canvas');
          k.width = b;
          k.height = h;
          const s = k.getContext('2d')!;
          const lege = (x: number, y: number, m: number, w: number, spiegel: number, farbe: string): void => {
            for (let i = 0; i < 26000; i++) {
              const a = z() * 6.283,
                r = m * (0.1 + 0.75 * Math.pow(z(), 0.8)),
                d = zwischen(z, 0.8, 3.6);
              s.globalAlpha = Math.max(0, 0.95 - (r / m) * 0.8);
              s.fillStyle = farbe;
              s.beginPath();
              s.arc(x + Math.cos(a) * r * 0.86, y - m * 0.42 + Math.sin(a) * r * 1.02, d, 0, 7);
              s.fill();
            }
            s.save();
            s.globalAlpha = 1;
            s.globalCompositeOperation = 'destination-out';
            s.translate(x, y);
            s.rotate(w);
            s.scale(spiegel * m * 0.92, -m * 0.92);
            for (const p of hand) {
              s.beginPath();
              p.forEach(([u, v], i) => (i ? s.lineTo(u, v) : s.moveTo(u, v)));
              s.fill();
            }
            s.restore();
          };
          lege(b * 0.36, h * 0.72, h * 0.5, -0.14, 1, '#8c2f1e');
          lege(b * 0.7, h * 0.64, h * 0.42, 0.2, -1, '#7a2a1c');
          c.drawImage(k, 0, 0);
        },
        wand,
        { grund: '#b79f7c', nu: 90, nv: 70 },
      ),
    );
    return { gruppe: g, blick: [0.12, 0.06, 1], schwebt: true, naehe: 0.86 };
  },

  bogen: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      holz = stoff('holz', { farbe: '#a06f3f', farbe2: '#6a4324', relief: 1.2 });
    const bogenform = (s: number): V3[] => {
      const o: V3[] = [],
        k = 0.95 + 1.15 * s,
        L = 3.4;
      // Kreisbogen gleicher Länge: stärker gespannt heißt stärker gekrümmt
      for (let i = 0; i <= 40; i++) {
        const w = (i / 40 - 0.5) * k,
          r = L / k;
        o.push([r * (1 - Math.cos(w)), r * Math.sin(w), 0]);
      }
      return o;
    };
    const dick = (t: number): number =>
      0.028 + 0.05 * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), 0.7);
    const stab = new THREE.Mesh(rohr(bogenform(0), dick, { seg: 14, stuecke: 80 }), holz),
      sehneNetz = new THREE.Mesh(new THREE.BufferGeometry(), sehne());
    stab.castShadow = sehneNetz.castShadow = true;
    const pf = b.teil('pfeil', (q) => {
      q.nimm(
        rohr(
          [
            [0, 0, 0],
            [-2.3, 0, 0],
          ],
          0.022,
        ),
        stoff('holz', { farbe: '#c4a26c', farbe2: '#8d6b3c' }),
      );
      q.nimm(
        extr(
          [
            [-2.24, 0.07],
            [-2.6, 0],
            [-2.24, -0.07],
          ],
          0.04,
          { fase: 0.015 },
        ),
        stoff('stein', { farbe: '#d8d2c6', farbe2: '#a9a294', rau: 0.3 }),
      );
      q.nimm(wickel([-2.12, 0, 0], [-2.27, 0, 0], 0.032, 6, 0.01), sehne());
      for (const w of [0, 120, 240])
        q.nimm(
          extr(
            [
              [-0.12, 0.02],
              [-0.2, 0.12],
              [-0.5, 0.1],
              [-0.58, 0.02],
            ],
            0.006,
            { fase: 0.001 },
          ),
          stoff('gewebe', { farbe: '#8a8378', farbe2: '#5d564c', doppelseitig: true }),
          [0, 0, 0],
          [w, 0, 0],
        );
    });
    g.add(stab, sehneNetz, b.fertig());
    const stelle = (s: number): void => {
      const p = bogenform(s),
        a = p[0]!,
        e = p[40]!,
        zug: V3 = [a[0] + 0.02 + s * 1.05, 0, 0];
      stab.geometry.dispose();
      stab.geometry = rohr(p, dick, { seg: 14, stuecke: 80 });
      sehneNetz.geometry.dispose();
      sehneNetz.geometry = rohr(
        [a, [(a[0] + zug[0]) / 2, a[1] / 2, 0], zug, [(e[0] + zug[0]) / 2, e[1] / 2, 0], e],
        0.014,
        { seg: 6, spannung: 0, stuecke: 60 },
      );
      pf.position.x = zug[0];
    };
    stelle(0.55);
    return {
      gruppe: g,
      blick: [0.25, 0.12, 1],
      schwebt: true,
      regler: { name: 'Spannen', wert: 0.55, stelle },
    };
  },

  schnur: () => {
    const b = new Bau(),
      f = bast(),
      z = zufall(5);
    b.nimm(
      strang(
        [
          [-2.3, 0.24, 0.5],
          [-1.2, 0.24, 0.05],
          [-0.1, 0.24, 0.12],
          [0.3, 0.24, 0.14],
        ],
        0.23,
        { litzen: 3, gang: 0.9 },
      ),
      f,
    );
    // Die drei Litzen laufen auseinander, jede löst sich in Fasern auf
    const enden: V3[] = [
      [1.55, 0.34, -0.75],
      [1.75, 0.2, 0.2],
      [1.45, 0.2, 1.05],
    ];
    enden.forEach((e, i) => {
      const start: V3 = [0.24, 0.24 + 0.11 * Math.cos(i * 2.1), 0.14 + 0.11 * Math.sin(i * 2.1)],
        m: V3 = [0.75, 0.32 + 0.05 * i, start[2] * 0.6 + e[2] * 0.4];
      b.nimm(strang([start, m, e], 0.105, { litzen: 2, gang: 0.34 }), f);
      for (let k = 0; k < 16; k++) {
        const l = zwischen(z, 0.4, 0.9),
          w = zwischen(z, -0.55, 0.55);
        b.nimm(
          rohr(
            [
              [e[0] - 0.12, e[1], e[2]],
              [e[0] + l * 0.5, e[1] + zwischen(z, -0.08, 0.12), e[2] + w * 0.4],
              [e[0] + l, Math.max(0.02, e[1] - 0.16 + zwischen(z, -0.1, 0.2)), e[2] + w],
            ],
            (t) => 0.014 * (1 - 0.7 * t),
            { seg: 5, stuecke: 12 },
          ),
          f,
        );
      }
    });
    for (let k = 0; k < 40; k++) {
      const x = zwischen(z, -1.9, -0.9),
        y = zwischen(z, 1.05, 1.5);
      b.nimm(
        rohr(
          [
            [x - 0.8, 0.03, y + zwischen(z, -0.1, 0.1)],
            [x, 0.05 + z() * 0.12, y],
            [x + 0.9, 0.03, y + zwischen(z, -0.2, 0.2)],
          ],
          0.012,
          { seg: 5, stuecke: 10 },
        ),
        stoff('stroh', { farbe: '#a98f5a', farbe2: '#6f5a31' }),
      );
    }
    return { gruppe: b.fertig(), blick: [0.1, 0.85, 1] };
  },

  boot: () => {
    const b = new Bau(),
      z = zufall(8),
      seil = bast();
    const halm = (l: number, r: number): THREE.BufferGeometry => {
      const p: P2[] = [[0, -l / 2]];
      for (let y = -l / 2; y < l / 2; y += 0.42)
        p.push([r, y], [r, y + 0.36], [r * 1.1, y + 0.39], [r * 1.02, y + 0.41]);
      p.push([r, l / 2], [r * 0.8, l / 2], [r * 0.8, l / 2 - 0.12], [0, l / 2 - 0.12]);
      return dreh(p, 16, { knick: 1 });
    };
    for (let lage = 0; lage < 2; lage++)
      for (let i = 0; i < 9 - lage; i++) {
        const y = 0.15 + lage * 0.25,
          zz = (i - (8 - lage) / 2) * 0.3;
        b.nimm(
          halm(4.6 - Math.abs(zz) * 0.35 + zwischen(z, -0.12, 0.12), 0.14),
          stoff('holz', { farbe: ['#b7a15c', '#a8904b', '#9c9450'][i % 3]!, farbe2: '#6f6232', relief: 0.6 }),
          [zwischen(z, -0.1, 0.1), y, zz],
          [zwischen(z, 0, 90), 0, 90],
        );
      }
    for (const x of [-1.5, 0, 1.5]) {
      b.nimm(halm(2.7, 0.09), 'bambus', [x, 0.62, 0], [90, 0, 0]);
      for (let i = 0; i < 8; i++)
        b.nimm(ring(0.17, 0.02, 18, 6), seil, [x, 0.52, (i - 3.5) * 0.31], [0, 90, 0], [1, 1.35, 1]);
    }
    b.nimm(
      rohr(
        [
          [-1.2, 0.72, 0.55],
          [1.3, 0.84, 0.2],
        ],
        0.035,
      ),
      schaftholz(),
    );
    b.nimm(kugel(0.2, [1.7, 0.16, 0.75]), schaftholz(), [1.5, 0.86, 0.18], [0, 8, 4]);
    return {
      gruppe: b.fertig(),
      blick: [0.55, 0.55, 1],
      hinweis: 'Kein Boot dieser Zeit ist erhalten. Das Bambusfloß ist eine Vermutung.',
    };
  },

  steinbeil: () => {
    const b = new Bau();
    const klinge = verforme(kugel(1, [0.3, 0.88, 0.16], 40), (v) => {
      const t = v.y / 0.88;
      v.x *= 1 + 0.42 * Math.max(0, -t) - 0.18 * Math.max(0, t);
      v.z *= 1 - 0.55 * Math.max(0, -t) ** 2;
    });
    b.nimm(
      klinge.clone(),
      stoff('stein', {
        farbe: '#4e6a57',
        farbe2: '#36503f',
        farbe3: '#7f9a83',
        skala: 1.1,
        relief: 0.1,
        rau: 0.2,
      }),
      [1.35, 1.32, 0],
      [0, 90, 0],
    );
    b.nimm(
      klinge,
      stoff('stein', {
        farbe: '#3f4a48',
        farbe2: '#2b3432',
        farbe3: '#66736d',
        skala: 1.1,
        relief: 0.1,
        rau: 0.22,
      }),
      [-0.45, 0.17, 0.95],
      [90, 0, 64],
      0.92,
    );
    b.nimm(
      unruhe(
        rohr(
          [
            [-1.75, 0.72, 0],
            [-0.6, 1.02, 0],
            [0.6, 1.24, 0],
            [1.2, 1.38, 0],
            [1.72, 1.52, 0],
          ],
          (t) =>
            t < 0.7
              ? 0.085 + 0.02 * Math.cos(t * 20) * 0.2
              : 0.085 + 0.17 * Math.max(0, Math.sin(((t - 0.7) / 0.3) * Math.PI)) ** 0.7,
          { seg: 20, stuecke: 80 },
        ),
        0.01,
        7,
      ),
      schaftholz(),
    );
    b.nimm(wickel([1.02, 1.34, 0], [1.2, 1.38, 0], 0.235, 5, 0.022), sehne());
    b.nimm(wickel([1.5, 1.45, 0], [1.64, 1.49, 0], 0.2, 4, 0.022), sehne());
    b.nimm(
      feldstein(0.42, 5, 0.8),
      stoff('stein', { farbe: '#8d8272', farbe2: '#6a5f50' }),
      [-1.6, 0.3, -0.05],
    );
    return { gruppe: b.fertig(), blick: [0.3, 0.45, 1] };
  },

  nadel: () => {
    const b = new Bau(),
      k = knochen();
    b.nimm(
      rohr(
        [
          [-1.55, 0.42, 0.45],
          [0, 0.62, 0.18],
          [1.42, 0.8, -0.05],
        ],
        (t) => 0.004 + 0.075 * Math.pow(t, 0.55),
        { seg: 16, stuecke: 60 },
      ),
      k,
    );
    b.nimm(ring(0.085, 0.045, 28, 10), k, [1.5, 0.81, -0.06], [0, 14, 7], [1.7, 1, 0.8]);
    b.nimm(
      rohr(
        [
          [2.4, 0.06, 0.9],
          [2, 0.3, 0.5],
          [1.55, 0.8, 0.18],
          [1.52, 0.81, -0.06],
          [1.45, 0.74, -0.35],
          [0.9, 0.3, -0.75],
          [0.2, 0.16, -0.7],
        ],
        0.022,
        { seg: 7, stuecke: 80 },
      ),
      sehne(),
    );
    // Zwei Lederstücke, mit überwendlichen Stichen verbunden
    const leder = stoff('leder', { farbe: '#8c6440', farbe2: '#573a22', skala: 1.6, doppelseitig: true });
    const lappen = (s: number): P2[] =>
      linie(
        [
          [-1.7, s * 0.02, 0],
          [1.3, s * 0.03, 0],
          [1.5, s * 0.55, 0],
          [0.9, s * 1.05, 0],
          [-0.6, s * 0.95, 0],
          [-1.6, s * 0.75, 0],
        ],
        60,
        true,
      ).map(([x, y]) => [x, y]);
    b.nimm(unruhe(extr(lappen(1), 0.05, { fase: 0.015 }), 0.02, 4), leder, [-0.3, 0.05, -0.72], [-90, 0, 0]);
    b.nimm(
      unruhe(extr(lappen(-1), 0.05, { fase: 0.015 }), 0.02, 4, 3),
      stoff('leder', { farbe: '#7a5636', farbe2: '#4b311c', skala: 1.6 }),
      [-0.3, 0.05, -0.74],
      [-90, 0, 0],
    );
    for (let i = 0; i < 13; i++)
      b.nimm(ring(0.085, 0.02, 14, 6, Math.PI), sehne(), [-1.85 + i * 0.16, 0.07, -0.73], [0, 72, 0]);
    return { gruppe: b.fertig(), blick: [0.1, 0.6, 1] };
  },

  bergbau: () => {
    const b = new Bau(),
      z = zufall(6);
    b.nimm(
      unruhe(feldstein(1.05, 8, 0.75), 0.05, 5),
      stoff('stein', { farbe: '#6f4335', farbe2: '#4a2a22', relief: 1.6 }),
      [-0.35, 0.7, -0.35],
    );
    const glanz = stoff('metall', { farbe: '#7d828d', farbe2: '#4b3b40', rau: 0.2, p: [0.3, 0, 0, 0] });
    for (let i = 0; i < 110; i++) {
      // Eine schräge Ader aus Eisenglanz
      const w = zwischen(z, 0.2, 2.6),
        y = -0.35 + w * 0.42 + zwischen(z, -0.13, 0.13),
        r = Math.sqrt(Math.max(0.1, 1 - y * y * 0.8)) * 0.95;
      b.nimm(
        new THREE.BoxGeometry(zwischen(z, 0.05, 0.16), 0.02, zwischen(z, 0.05, 0.12)),
        glanz,
        [-0.35 + Math.cos(w) * r * 1.03, 0.72 + y * 0.78, -0.35 + Math.sin(w) * r * 1.02],
        [z() * 180, z() * 180, z() * 180],
      );
    }
    const geweih = stoff('knochen', { farbe: '#b99a6d', farbe2: '#7a5c38', relief: 2 });
    b.nimm(
      unruhe(
        rohr(
          [
            [-1.5, 0.12, 1.35],
            [-0.3, 0.16, 1.15],
            [0.9, 0.2, 1],
            [1.55, 0.5, 0.72],
          ],
          (t) => 0.11 - 0.055 * t,
          { seg: 14 },
        ),
        0.012,
        9,
      ),
      geweih,
    );
    b.nimm(
      rohr(
        [
          [0.72, 0.2, 1.03],
          [0.95, 0.55, 1.3],
          [1.05, 0.85, 1.55],
        ],
        (t) => 0.08 * (1 - 0.92 * t),
        { seg: 12 },
      ),
      geweih,
    );
    b.nimm(
      rohr(
        [
          [1.5, 0.46, 0.76],
          [1.75, 0.8, 0.5],
          [1.7, 1.12, 0.3],
        ],
        (t) => 0.055 * (1 - 0.92 * t),
        { seg: 12 },
      ),
      geweih,
    );
    for (let i = 0; i < 9; i++)
      b.nimm(
        feldstein(zwischen(z, 0.07, 0.16), i + 50, 0.7),
        stoff('stein', { farbe: '#7a3a2a', farbe2: '#4e2219' }),
        [zwischen(z, -1.3, 1.1), 0.07, zwischen(z, 0.5, 1)],
      );
    const g = b.fertig();
    g.add(
      auflegen(
        steinNetz(
          geroell(23, 0.42, 0.52, 0.36),
          { ...STEINE.basalt, rinde: '#5c6262', rinde2: '#3f4646' },
          30,
        ),
        1.35,
        -0.35,
      ),
    );
    return { gruppe: g, blick: [0.35, 0.6, 1] };
  },

  kerbstock: () => {
    const b = new Bau();
    b.nimm(
      unruhe(
        rohr(
          [
            [-1.7, 0.2, 0.05],
            [0, 0.23, 0],
            [1.7, 0.2, -0.05],
          ],
          (t) => 0.15 + 0.05 * Math.pow(Math.abs(2 * t - 1), 2.4),
          { seg: 24, stuecke: 70 },
        ),
        0.012,
        6,
      ),
      stoff('knochen', { farbe: '#a77f4d', farbe2: '#6e4c28', relief: 1 }),
    );
    const dunkel = stoff('glatt', { farbe: '#2c1c10' }),
      z = zufall(9);
    // 29 Kerben in Gruppen
    let x = -1.42;
    for (let i = 0; i < 29; i++) {
      const w = zwischen(z, -0.025, 0.025),
        l = zwischen(z, 0.75, 1.15),
        r = 0.166 + 0.05 * Math.pow(Math.abs(x / 1.7), 2.4),
        my = 0.23 - 0.03 * (x / 1.7) ** 2,
        p: V3[] = [];
      for (let k = 0; k <= 8; k++) {
        const a = 0.45 + (k / 8) * l;
        p.push([x + w * (k / 4 - 1), my + Math.sin(a) * r, Math.cos(a) * r - x * 0.03]);
      }
      b.nimm(
        rohr(p, (t) => 0.004 + 0.017 * Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, t))), { seg: 6 }),
        dunkel,
      );
      x += [4, 10, 15, 21].includes(i) ? 0.21 : 0.085;
    }
    const g = b.fertig();
    g.add(
      auflegen(
        steinNetz(
          zweiseitig(61, { laenge: 0.8, breite: 0.3, dicke: 0.1, basis: 0.7, schlaege: 4, retusche: 10 }),
          STEINE.obsidian,
          40,
        ),
        0.7,
        0.75,
        [-86, 0, 62],
      ),
    );
    return { gruppe: g, blick: [0.05, 0.95, 0.75] };
  },

  floete: () => {
    const b = new Bau(),
      k = stoff('knochen', { farbe: '#c9a56b', farbe2: '#8d6636', relief: 0.8, rau: 0.4 }),
      d = stoff('glatt', { farbe: '#1c120a' });
    const r = (t: number): number => 0.115 + 0.035 * Math.pow(Math.abs(2 * t - 1), 3),
      mitte = (x: number): number => 0.17 + 0.05 * Math.cos(x * 0.75);
    b.nimm(
      unruhe(
        rohr(
          [
            [-1.95, mitte(-1.95), 0.06],
            [-1, mitte(-1), 0],
            [0, mitte(0), -0.03],
            [1, mitte(1), 0],
            [1.95, mitte(1.95), 0.06],
          ],
          r,
          { seg: 26, stuecke: 80 },
        ),
        0.006,
        5,
      ),
      k,
    );
    for (const [i, x] of [-1.05, -0.42, 0.2, 0.78, 1.36].entries()) {
      b.nimm(kugel(0.062, [1.15, 0.35, 0.95]), d, [
        x,
        mitte(x) + r((x + 1.95) / 3.9) - 0.006,
        i % 2 ? 0.01 : -0.01,
      ]);
      b.nimm(
        ring(0.068, 0.012, 20, 6),
        k,
        [x, mitte(x) + r((x + 1.95) / 3.9) - 0.002, i % 2 ? 0.01 : -0.01],
        [90, 0, 0],
        [1.15, 1, 1],
      );
      // feine Ritzlinien neben den Löchern: Maße des Flötenbauers
      b.nimm(new THREE.BoxGeometry(0.008, 0.006, 0.09), d, [
        x + 0.13,
        mitte(x) + r((x + 1.95) / 3.9) - 0.002,
        0,
      ]);
    }
    for (const s of [-1, 1]) b.nimm(kugel(0.1, [0.12, 0.95, 0.95]), d, [s * 1.955, mitte(1.95), 0.06]);
    return { gruppe: b.fertig(), blick: [-0.2, 0.75, 1], naehe: 0.92 };
  },

  keramik: () => {
    const b = new Bau(),
      ton = stoff('ton', { farbe: '#a4714c', farbe2: '#5f4230', relief: 1.4 });
    b.nimm(
      unruhe(
        gefaess(
          kurve([
            [0, 0],
            [0.34, 0.1],
            [0.68, 0.55],
            [0.82, 1.15],
            [0.8, 1.6],
            [0.84, 1.72],
          ]),
          0.06,
        ),
        0.028,
        4,
      ),
      ton,
      [-0.55, 0.02, -0.25],
    );
    // Schnurabdrücke
    for (let i = 0; i < 7; i++)
      b.nimm(
        ring([0.62, 0.7, 0.76, 0.8, 0.815, 0.815, 0.81][i]!, 0.013, 64, 6),
        stoff('ton', { farbe: '#6d4a33', farbe2: '#3f2a1c' }),
        [-0.55, 0.45 + i * 0.17, -0.25],
        [90, 0, i * 3],
      );
    // Kleiner Bär wie aus Dolní Věstonice
    const bt = stoff('ton', { farbe: '#8d6b4f', farbe2: '#4a382b', relief: 1 });
    const T = (r: number, m: V3, p: V3): void =>
      void b.nimm(unruhe(kugel(r, m, 20), 0.012, 7, r * 50), bt, [p[0] + 1.05, p[1], p[2] + 0.75]);
    T(0.3, [1.35, 0.95, 0.9], [0, 0.42, 0]);
    T(0.22, [1, 1, 0.95], [-0.3, 0.56, 0]);
    T(0.17, [1.1, 0.95, 0.95], [-0.52, 0.62, 0]);
    T(0.075, [1.5, 0.8, 0.9], [-0.68, 0.57, 0]);
    for (const s of [-1, 1]) {
      T(0.05, [0.7, 1, 0.8], [-0.46, 0.79, s * 0.1]);
      T(0.095, [1, 2.1, 1], [-0.3, 0.19, s * 0.15]);
      T(0.1, [1, 2, 1], [0.28, 0.19, s * 0.15]);
    }
    b.nimm(
      unruhe(
        extr(
          [
            [-0.3, -0.2],
            [0.25, -0.25],
            [0.3, 0.12],
            [-0.05, 0.28],
            [-0.28, 0.1],
          ],
          0.07,
          { fase: 0.02 },
        ),
        0.02,
        6,
      ),
      ton,
      [0.35, 0.06, 1.15],
      [-88, 0, 20],
    );
    return { gruppe: b.fertig(), blick: [0.25, 0.5, 1] };
  },

  angelhaken: () => {
    const b = new Bau(),
      perl = stoff('stein', {
        farbe: '#e4ddcf',
        farbe2: '#c7b9b4',
        farbe3: '#b9cbc6',
        skala: 1.6,
        relief: 0.15,
        rau: 0.18,
      });
    const haken: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      // Vom Schenkel oben links herum bis zur Spitze rechts
      const w = 1.95 + (i / 40) * 4.35,
        r = 0.95 - 0.13 * (i / 40);
      haken.push([Math.cos(w) * r, 1.05 + Math.sin(w) * r, 0]);
    }
    b.nimm(
      rohr(haken, (t) => 0.012 + 0.15 * Math.pow(Math.sin(Math.PI * (0.22 + 0.775 * t)), 0.75), {
        seg: 18,
        stuecke: 90,
        flach: 0.62,
      }),
      perl,
    );
    const e = haken[0]!;
    b.nimm(wickel([e[0] - 0.14, e[1] - 0.05, 0], [e[0] + 0.02, e[1] + 0.03, 0], 0.115, 5, 0.018), sehne());
    b.nimm(
      rohr(
        [
          [e[0] - 0.05, e[1], 0.05],
          [e[0] + 0.12, e[1] + 0.4, 0.06],
          [e[0] + 0.02, e[1] + 0.95, 0],
          [e[0] + 0.5, e[1] + 1.35, -0.1],
        ],
        0.018,
      ),
      sehne(),
    );
    return { gruppe: b.fertig(), blick: [0.35, 0.15, 1], schwebt: true };
  },

  lampe: () => {
    const b = new Bau(),
      sand = stoff('stein', { farbe: '#94604c', farbe2: '#6e4436', relief: 0.7, skala: 1.8 });
    const form = verforme(
      gefaess(
        kurve([
          [0, 0],
          [0.55, 0.04],
          [0.84, 0.24],
          [0.92, 0.42],
        ]),
        0.2,
      ),
      () => undefined,
    );
    b.nimm(unruhe(form, 0.02, 4), sand, [-0.55, 0, 0]);
    b.nimm(
      unruhe(
        rohr(
          [
            [0.15, 0.24, 0],
            [0.8, 0.25, 0],
            [2.05, 0.27, 0],
          ],
          (t) => 0.2 - 0.05 * t,
          { seg: 22 },
        ),
        0.012,
        5,
      ),
      sand,
    );
    const ritz = stoff('glatt', { farbe: '#5d2719' });
    for (const x of [0.85, 1.05, 1.5])
      for (const s of [-1, 1])
        b.nimm(
          rohr(
            [
              [x, 0.43, 0],
              [x + 0.16, 0.4, s * 0.1],
            ],
            0.011,
          ),
          ritz,
        );
    b.nimm(kugel(0.68, [1, 0.1, 1]), stoff('glatt', { farbe: '#dcc98f', rau: 0.3 }), [-0.55, 0.3, 0]);
    b.nimm(
      rohr(
        [
          [-0.72, 0.3, 0.05],
          [-0.62, 0.44, 0],
          [-0.55, 0.52, 0],
        ],
        0.03,
      ),
      stoff('glatt', { farbe: '#1d1611' }),
    );
    const f = flamme(0.62, 0.13, 3, 5);
    b.dazu(f, [-0.54, 0.48, 0]);
    const l = new THREE.PointLight('#ff9a48', 2.4, 0, 1.8);
    b.dazu(l, [-0.5, 1.05, 0.15]);
    return {
      gruppe: b.fertig(),
      blick: [0.3, 0.6, 1],
      laeuft: true,
      takt: (_d, t) => {
        l.intensity = 2.4 + Math.sin(t * 9) * 0.2 + Math.sin(t * 21) * 0.15;
        return true;
      },
    };
  },

  speerschleuder: () => {
    const g = new THREE.Group(),
      geweih = stoff('knochen', { farbe: '#cdb488', farbe2: '#8f7145', relief: 1.4 });
    const arm = new Bau();
    // Handgriff im Ursprung, Haken am anderen Ende
    arm.nimm(
      unruhe(
        rohr(
          [
            [0.25, -0.02, 0],
            [-0.9, 0.02, 0],
            [-1.95, 0.06, 0],
          ],
          (t) => 0.095 - 0.035 * t,
          { seg: 16 },
        ),
        0.006,
        8,
      ),
      geweih,
    );
    arm.nimm(
      rohr(
        [
          [-1.9, 0.05, 0],
          [-2.02, 0.2, 0],
          [-1.93, 0.27, 0],
        ],
        (t) => 0.06 * (1 - 0.75 * t),
      ),
      geweih,
    );
    arm.nimm(
      wickel([0.18, -0.02, 0], [-0.25, 0, 0], 0.1, 9, 0.022),
      stoff('leder', { farbe: '#6d4a2d', farbe2: '#402a18' }),
    );
    const a = arm.fertig(),
      sp = new Bau();
    sp.nimm(
      rohr(
        [
          [0, 0, 0],
          [3.4, 0, 0],
        ],
        (t) => 0.048 - 0.012 * t,
      ),
      schaftholz(),
    );
    sp.nimm(
      extr(
        [
          [3.36, 0.06],
          [3.85, 0],
          [3.36, -0.06],
        ],
        0.045,
        { fase: 0.015 },
      ),
      stoff('knochen', { farbe: '#e2d6b8', farbe2: '#b39b68' }),
    );
    sp.nimm(wickel([3.18, 0, 0], [3.42, 0, 0], 0.048, 7, 0.012), sehne());
    for (const w of [0, 180])
      sp.nimm(
        extr(
          [
            [0.12, 0.03],
            [0.2, 0.14],
            [0.62, 0.1],
            [0.7, 0.03],
          ],
          0.008,
          { fase: 0.002 },
        ),
        stoff('gewebe', { farbe: '#8f8678', farbe2: '#5f574b', doppelseitig: true }),
        [0, 0, 0],
        [w, 0, 0],
      );
    const s = sp.fertig();
    g.add(a, s);
    const stelle = (q: number): void => {
      // Der Stab klappt um den Griff nach vorn, das Speerende hängt am Haken
      const w = -0.06 - q * 1.35;
      a.rotation.z = w;
      const hx = -1.92,
        hy = 0.24;
      s.position.set(hx * Math.cos(w) - hy * Math.sin(w), hx * Math.sin(w) + hy * Math.cos(w), 0);
      s.rotation.z = 0.02 - q * 0.05;
    };
    stelle(0.4);
    return { gruppe: g, blick: [0.1, 0.1, 1], schwebt: true, regler: { name: 'Schwung', wert: 0.4, stelle } };
  },

  hund: () => {
    const b = new Bau(),
      fell = stoff('fell', { farbe: '#8f7a60', farbe2: '#54432f', skala: 1.5, relief: 0.7 }),
      hell = stoff('fell', { farbe: '#c7b597', farbe2: '#8d775a', skala: 1.5, relief: 0.6 }),
      d = stoff('glatt', { farbe: '#15110e', rau: 0.25 });
    // Sitzender Hund, wolfsähnlich
    b.nimm(
      unruhe(
        rohr(
          [
            [-0.62, 0.34, 0],
            [-0.4, 0.62, 0],
            [0.02, 1.02, 0],
            [0.26, 1.36, 0],
          ],
          (t) => 0.36 - 0.03 * t + 0.03 * Math.sin(t * 6),
          { seg: 24, stuecke: 50 },
        ),
        0.02,
        5,
      ),
      fell,
    );
    b.nimm(unruhe(kugel(0.33, [0.85, 1.15, 0.92]), 0.02, 5), hell, [0.24, 1.1, 0], [0, 0, -14]);
    b.nimm(
      unruhe(
        rohr(
          [
            [0.2, 1.28, 0],
            [0.4, 1.62, 0],
            [0.47, 1.82, 0],
          ],
          (t) => 0.27 - 0.06 * t,
          { seg: 20 },
        ),
        0.015,
        6,
      ),
      fell,
    );
    b.nimm(kugel(0.225, [1.1, 0.95, 0.95]), fell, [0.52, 1.9, 0]);
    b.nimm(
      rohr(
        [
          [0.6, 1.86, 0],
          [0.8, 1.8, 0],
          [0.98, 1.77, 0],
        ],
        (t) => 0.15 - 0.065 * t,
        { seg: 16 },
      ),
      hell,
    );
    b.nimm(kugel(0.045, [0.9, 0.8, 1.1]), d, [1.0, 1.81, 0]);
    b.nimm(
      rohr(
        [
          [0.98, 1.74, 0.03],
          [0.84, 1.72, 0.09],
          [0.72, 1.76, 0.12],
        ],
        0.008,
      ),
      d,
    );
    for (const s of [-1, 1]) {
      b.nimm(kugel(0.026), d, [0.7, 1.96, s * 0.125]);
      b.nimm(
        dreh(
          [
            [0.105, 0],
            [0.09, 0.1],
            [0.045, 0.22],
            [0, 0.3],
          ],
          14,
        ),
        fell,
        [0.44, 2.03, s * 0.13],
        [s * 14, 0, 8],
        [0.62, 1, 1],
      );
      // Vorderlauf, Hinterlauf angewinkelt
      b.nimm(
        rohr(
          [
            [0.26, 1.02, s * 0.2],
            [0.33, 0.55, s * 0.18],
            [0.36, 0.08, s * 0.18],
          ],
          (t) => 0.14 - 0.065 * Math.min(1, t * 1.6),
          { seg: 14 },
        ),
        fell,
      );
      b.nimm(kugel(0.1, [1.35, 0.6, 0.95]), hell, [0.42, 0.06, s * 0.18]);
      b.nimm(unruhe(kugel(0.33, [1.1, 0.95, 0.6]), 0.015, 5), fell, [-0.4, 0.38, s * 0.27], [0, 0, 24]);
      b.nimm(
        rohr(
          [
            [-0.62, 0.12, s * 0.31],
            [-0.25, 0.085, s * 0.34],
            [0.02, 0.07, s * 0.33],
          ],
          (t) => 0.085 - 0.01 * t,
          { seg: 12 },
        ),
        hell,
      );
    }
    b.nimm(
      unruhe(
        rohr(
          [
            [-0.78, 0.2, 0],
            [-1.12, 0.13, 0.16],
            [-1.2, 0.12, 0.6],
            [-0.9, 0.12, 0.92],
          ],
          (t) => 0.08 + 0.09 * Math.sin(Math.PI * Math.min(0.97, 0.1 + t * 0.85)),
          { seg: 16, stuecke: 40 },
        ),
        0.025,
        7,
      ),
      fell,
    );
    const k = knochen();
    b.nimm(
      rohr(
        [
          [0.85, 0.09, 0.85],
          [1.3, 0.09, 0.6],
        ],
        0.05,
        { seg: 12 },
      ),
      k,
    );
    for (const [x, z] of [
      [0.82, 0.8],
      [0.86, 0.92],
      [1.29, 0.53],
      [1.34, 0.66],
    ] as const)
      b.nimm(kugel(0.075), k, [x, 0.09, z]);
    return { gruppe: b.fertig(), blick: [0.75, 0.22, 1] };
  },
};
export default exponate;
