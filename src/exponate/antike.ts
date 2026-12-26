import * as THREE from 'three';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { figur } from '../three/figuren.ts';
import {
  Bau,
  GRAD,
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
  rundeck,
  strang,
  tuch,
  unruhe,
  verforme,
  zahnrad,
  zyl,
  type Geo,
  type P2,
  type V3,
} from '../three/kit.ts';
import { streu } from '../three/landschaft.ts';
import { flamme } from '../three/natur.ts';
import { Pfeil } from '../three/pfeil.ts';
import { neuerStoff, stoff } from '../three/stoff.ts';
import { arkade, wasserrad } from '../reise/szenen/teile.ts';
import { pferdekoerper } from './pferd.ts';
import { holz, matt, offen } from './stoffe.ts';
import {
  Faeden,
  altern,
  bildflaeche,
  bildtext,
  buch,
  linie,
  relief,
  teil,
  wickel,
  zeilen,
  type Maler,
} from './teile.ts';
import type { Exponatbau } from './index.ts';

const bronze = () =>
  stoff('metall', { farbe: '#c0934f', farbe2: '#4f7a66', p: [0.22, 0, 0, 0], rau: 0.36, metall: 0.85 });
const eisen = () => stoff('guss', { farbe: '#4b4f53', rau: 0.5 });
const kalk = (f = '#d3c5a2', f2 = '#b7a67e') => stoff('stein', { farbe: f, farbe2: f2, relief: 0.4 });
const wasser = () => stoff('wasser', { farbe: '#4f8a94', farbe2: '#2b5963' });

const exponate: Record<string, Exponatbau> = {
  flaschenzug: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      spitze: V3 = [0.75, 3.1, 0],
      z = zufall(3);
    // Zweibein mit Haspel
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [-0.55, 0, s * 0.75],
            [spitze[0], spitze[1] + 0.12, s * 0.06],
          ],
          0.075,
        ),
        h,
      );
    b.nimm(
      rohr(
        [
          [0.12, 1.6, -0.42],
          [0.12, 1.6, 0.42],
        ],
        0.045,
      ),
      h,
    );
    b.nimm(wickel([0.7, 3.04, -0.12], [0.7, 3.04, 0.12], 0.13, 6, 0.018), 'seil');
    for (const s of [-1, 1]) b.nimm(rohr([spitze, [-2.3, 0.05, s * 0.75]], 0.014), 'seil');
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [-2.3, 0, s * 0.75],
            [-2.36, 0.3, s * 0.78],
          ],
          0.04,
        ),
        h,
      );
    for (let i = 0; i < 5; i++)
      b.nimm(
        unruhe(kasten(0.72, 0.36, 0.5, 0.02), 0.01, 4, i),
        kalk(),
        [1.75 + (i % 2) * 0.76, 0.18 + Math.floor(i / 2) * 0.37, -0.2],
        [0, zwischen(z, -2, 2), 0],
      );
    g.add(b.fertig());
    const rolle = (n: number): THREE.Group => {
      const q = new Bau();
      for (const s of [-1, 1]) q.nimm(kasten(0.2, 0.34, 0.03, 0.01), h, [0, 0, s * 0.09]);
      for (let i = 0; i < n; i++)
        q.nimm(
          dreh(
            [
              [0, -0.03],
              [0.1, -0.03],
              [0.08, 0],
              [0.1, 0.03],
              [0, 0.03],
            ],
            26,
          ),
          'bronze',
          [0, (i - (n - 1) / 2) * 0.17, 0],
          [90, 0, 0],
        );
      return q.fertig();
    };
    const oben = rolle(2),
      unten = rolle(1),
      trommel = new Bau();
    trommel.nimm(
      rohr(
        [
          [0, 0, -0.72],
          [0, 0, 0.72],
        ],
        0.09,
      ),
      h,
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i++)
        trommel.nimm(
          rohr(
            [
              [-0.45, 0, s * 0.52],
              [0.45, 0, s * 0.52],
            ],
            0.026,
          ),
          h,
          [0, 0, 0],
          [0, 0, i * 90],
        );
    trommel.nimm(wickel([0, 0, -0.16], [0, 0, 0.16], 0.105, 7, 0.02), 'seil');
    const haspel = trommel.fertig();
    haspel.position.set(-0.37, 0.72, 0);
    oben.position.set(0.75, 2.78, 0);
    const lb = new Bau();
    lb.nimm(unruhe(kasten(0.82, 0.42, 0.56, 0.02), 0.01, 4), kalk());
    lb.nimm(
      rohr(
        [
          [-0.1, 0.18, 0],
          [-0.07, 0.34, 0],
          [0, 0.42, 0],
          [0.07, 0.34, 0],
          [0.1, 0.18, 0],
        ],
        0.025,
      ),
      eisen(),
    );
    const last = lb.fertig(),
      seile = new Faeden(4, 0.015, stoff('seil'));
    g.add(oben, unten, haspel, last, seile.netz);
    const stelle = (s: number): void => {
      const y = 0.22 + s * 1.5,
        u = y + 0.72;
      last.position.set(0.75, y, 0);
      unten.position.set(0.75, u, 0);
      // Drei tragende Seilstücke, das vierte läuft zur Haspel
      seile.setze(0, [0.66, u, 0], [0.66, 2.7, 0]);
      seile.setze(1, [0.84, u, 0], [0.84, 2.86, 0]);
      seile.setze(2, [0.75, u + 0.15, 0], [0.75, 2.6, 0]);
      seile.setze(3, [0.66, 2.86, 0], [-0.3, 0.78, 0]);
      haspel.rotation.z = (s * 1.5 * 3) / 0.105;
    };
    stelle(0.45);
    return { gruppe: g, blick: [0.3, 0.2, 1], regler: { name: 'Haspel drehen', wert: 0.45, stelle } };
  },

  gusseisen: () => {
    const b = new Bau(),
      ge = stoff('guss', { farbe: '#53575a', rau: 0.5, relief: 1.4 }),
      rost = stoff('rost', { farbe: '#4d4a48', farbe2: '#6f4530', farbe3: '#8a5a38' });
    // Dreifußkessel, zweiteilige Gussform mit Hackenblatt, Bruchstück
    b.nimm(
      gefaess(
        kurve([
          [0, 0.3],
          [0.45, 0.33],
          [0.72, 0.6],
          [0.7, 0.95],
          [0.78, 1.02],
        ]),
        0.06,
        60,
      ),
      rost,
      [-0.95, 0.1, -0.35],
    );
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      b.nimm(
        rohr(
          [
            [-0.95 + Math.cos(a) * 0.45, 0.5, -0.35 + Math.sin(a) * 0.45],
            [-0.95 + Math.cos(a) * 0.62, 0, -0.35 + Math.sin(a) * 0.62],
          ],
          (t) => 0.1 - 0.03 * t,
        ),
        rost,
      );
    }
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [-0.95 + s * 0.7, 1.08, -0.52],
            [-0.95 + s * 0.73, 1.38, -0.5],
            [-0.95 + s * 0.73, 1.38, -0.2],
            [-0.95 + s * 0.7, 1.08, -0.18],
          ],
          0.045,
        ),
        rost,
      );
    const blatt: P2[] = [
      [-0.34, 0.5],
      [0.34, 0.5],
      [0.42, -0.35],
      [0.3, -0.5],
      [-0.3, -0.5],
      [-0.42, -0.35],
    ];
    const hohl: Maler = (c, B, H) => {
      c.fillStyle = '#000';
      c.beginPath();
      for (const [x, y] of blatt) c.lineTo(B / 2 + x * B * 0.72, H * 0.54 - y * H * 0.62);
      c.fill();
      c.fillRect(B * 0.43, 0, B * 0.14, H * 0.25);
    };
    b.nimm(
      relief(
        1.1,
        1.35,
        300,
        0.09,
        hohl,
        (u, v, d) => [
          (u - 0.5) * 1.1,
          u < 0.004 || u > 0.996 || v < 0.004 || v > 0.996 ? 0 : 0.24 + d,
          (0.5 - v) * 1.35,
        ],
        { nu: 130, weich: 2 },
      ),
      stoff('ton', { farbe: '#a07a5c', farbe2: '#7c5c44', relief: 0.4, p: [0, 0, 0, 0] }),
      [0.55, 0, 0.35],
      [0, -12, 0],
    );
    b.nimm(
      extr(
        blatt.map(([x, y]) => [x * 0.95, y]),
        0.1,
        { fase: 0.03 },
      ),
      ge,
      [1.65, 0.06, 0.55],
      [-90, 0, 18],
    );
    // Weißer Bruch: spröde, kristallin
    b.nimm(
      unruhe(
        verforme(kasten(0.55, 0.2, 0.4, 0.03), (v) => {
          if (v.x > 0.1) v.x = 0.18 + 0.07 * Math.sin(v.z * 23) + 0.05 * Math.sin(v.y * 31);
        }),
        0.012,
        8,
      ),
      ge,
      [-0.15, 0.1, 1.2],
      [0, -20, 0],
    );
    b.nimm(
      unruhe(
        verforme(kasten(0.45, 0.2, 0.4, 0.03), (v) => {
          if (v.x < -0.1) v.x = -0.12 + 0.07 * Math.sin(v.z * 23) + 0.05 * Math.sin(v.y * 31);
        }),
        0.012,
        8,
      ),
      ge,
      [0.42, 0.1, 1.42],
      [0, -34, 0],
    );
    return { gruppe: b.fertig(), blick: [0.1, 0.65, 1] };
  },

  armbrust: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#6d4a30', '#3f2819'),
      br = bronze();
    b.nimm(
      extr(
        [
          [-1.35, -0.16],
          [-1.0, -0.2],
          [-0.75, -0.08],
          [1.25, -0.08],
          [1.3, 0.05],
          [-0.62, 0.06],
          [-0.9, 0.03],
          [-1.3, 0.02],
        ],
        0.15,
        { fase: 0.025 },
      ),
      h,
    );
    b.nimm(quader(1.75, 0.015, 0.028), stoff('glatt', { farbe: '#2a1a10' }), [0.38, 0.056, 0]);
    // Abzug: Visier mit zwei Haken, Zwischenhebel, Zunge
    const nuss = new Bau();
    nuss.nimm(
      extr(
        [
          [-0.05, -0.1],
          [0.05, -0.1],
          [0.07, 0.02],
          [0.12, 0.1],
          [0.06, 0.13],
          [0.02, 0.05],
          [-0.03, 0.06],
          [-0.05, 0.28],
          [-0.1, 0.28],
          [-0.09, 0],
        ],
        0.1,
        { fase: 0.01 },
      ),
      br,
    );
    const haken = nuss.fertig(),
      zb = new Bau();
    zb.nimm(
      extr(
        [
          [-0.03, 0.05],
          [0.03, 0.05],
          [0.03, -0.12],
          [-0.03, -0.3],
          [-0.08, -0.28],
          [-0.03, -0.12],
        ],
        0.05,
        { fase: 0.01 },
      ),
      br,
    );
    const zunge = zb.fertig();
    haken.position.set(-0.52, 0.06, 0);
    zunge.position.set(-0.72, -0.1, 0);
    // Bolzen
    b.nimm(
      rohr(
        [
          [-0.42, 0.09, 0],
          [1.1, 0.09, 0],
        ],
        0.02,
      ),
      holz('#c5a16c', '#8f6c3f'),
    );
    b.nimm(
      dreh(
        [
          [0.026, 0],
          [0.034, 0.05],
          [0, 0.2],
        ],
        3,
        { knick: 0.1 },
      ),
      br,
      [1.1, 0.09, 0],
      [0, 0, -90],
    );
    for (let i = 0; i < 2; i++)
      b.nimm(
        extr(
          [
            [0, 0.02],
            [0.3, 0.02],
            [0.24, 0.085],
            [0.05, 0.085],
          ],
          0.006,
        ),
        stoff('glatt', { farbe: '#d9cdb2' }),
        [-0.38, 0.09, 0],
        [i * 180 - 90, 0, 0],
      );
    // Vergrößerter Abzug, zerlegt
    const gross: [P2[], number, number, number][] = [
      [
        [
          [-0.18, -0.3],
          [0.14, -0.3],
          [0.2, 0.04],
          [0.36, 0.28],
          [0.2, 0.38],
          [0.05, 0.13],
          [-0.08, 0.17],
          [-0.13, 0.8],
          [-0.3, 0.8],
          [-0.27, 0],
        ],
        -0.95,
        0.95,
        0,
      ],
      [
        [
          [-0.08, 0.3],
          [0.1, 0.26],
          [0.08, -0.05],
          [0.16, -0.24],
          [0, -0.28],
          [-0.1, 0],
        ],
        -0.25,
        1.15,
        10,
      ],
      [
        [
          [-0.1, 0.2],
          [0.1, 0.2],
          [0.1, -0.3],
          [-0.06, -0.75],
          [-0.22, -0.7],
          [-0.1, -0.3],
        ],
        0.4,
        0.95,
        0,
      ],
    ];
    for (const [p, x, zz, w] of gross) b.nimm(extr(p, 0.12, { fase: 0.03 }), br, [x, -0.56, zz], [-90, 0, w]);
    for (const x of [0.85, 1.1]) b.nimm(zyl(0.05, 0.05, 0.36, 18), br, [x, -0.57, 1.0], [90, 0, 12]);
    g.add(b.fertig(), haken, zunge);
    const mat = stoff('holz', { farbe: '#a9763f', farbe2: '#6b4522' }),
      arm = [
        new THREE.Mesh(new THREE.BufferGeometry(), mat),
        new THREE.Mesh(new THREE.BufferGeometry(), mat),
      ],
      sehne = new Faeden(2, 0.012, stoff('seil'));
    arm.forEach((m) => {
      m.castShadow = true;
    });
    g.add(...arm, sehne.netz);
    const stelle = (s: number): void => {
      // Bis 0,85 spannen, dann lösen
      const zug = s < 0.85 ? s / 0.85 : 1 - klemme((s - 0.85) / 0.05, 0, 1),
        los = s > 0.85 ? 1 : 0;
      const x = 0.92 - 1.4 * zug,
        tip: V3 = [0.86 - 0.42 * zug, 0.02, 1.32 - 0.3 * zug];
      for (const [i, q] of [1, -1].entries()) {
        arm[i]!.geometry.dispose();
        arm[i]!.geometry = rohr(
          [
            [1.2, 0, 0],
            [1.17 - 0.05 * zug, 0.0, q * 0.5],
            [1.04 - 0.22 * zug, 0.01, q * (1.0 - 0.06 * zug)],
            [tip[0], tip[1], q * tip[2]],
          ],
          (t) => 0.055 - 0.028 * t,
          { flach: 0.65, seg: 12 },
        );
        sehne.setze(i, [tip[0], 0.02, q * tip[2]], [x, 0.09, 0]);
      }
      haken.rotation.z = -los * 0.9;
      zunge.rotation.z = los * 0.35;
    };
    stelle(0.8);
    return { gruppe: g, blick: [-0.35, 0.65, 1], regler: { name: 'Spannen und lösen', wert: 0.8, stelle } };
  },

  strasse: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(8),
      T = 2.2;
    const lage = (x0: number, x1: number, y0: number, y1: number, st: THREE.Material): void =>
      void b.nimm(unruhe(quader(x1 - x0, y1 - y0, T), 0.012, 6, y0 * 9), st, [
        (x0 + x1) / 2,
        (y0 + y1) / 2,
        0,
      ]);
    lage(-2.4, 2.4, 0, 0.34, stoff('erde', { farbe: '#8a6d47', farbe2: '#654d30' }));
    // Packlage aus Bruchstein
    lage(-2.4, 1.7, 0.34, 0.62, stoff('erde', { farbe: '#7d6a4d', farbe2: '#5c4c35' }));
    for (let i = 0; i < 26; i++)
      for (const s of [0, 1])
        b.nimm(
          unruhe(kugel(zwischen(z, 0.11, 0.16), [1.15, 0.85, 0.9], 10), 0.035, 7, i),
          stoff('stein', { farbe: '#8d8474', farbe2: '#6a6255' }),
          [-2.28 + i * 0.158, 0.48 + zwischen(z, -0.02, 0.02), s ? T / 2 - 0.06 : zwischen(z, -1, 1)],
        );
    for (let i = 0; i < 40; i++)
      b.nimm(
        unruhe(kugel(zwischen(z, 0.11, 0.17), [1.1, 0.8, 1], 10), 0.035, 7, i),
        stoff('stein', { farbe: '#8d8474', farbe2: '#6a6255' }),
        [1.7 - 0.62 * z(), 0.6, zwischen(z, -1.0, 1.0)],
      );
    // Schotter und Kies in Kalkmörtel
    lage(-2.4, 1.02, 0.62, 0.86, stoff('beton', { farbe: '#b3a78e', farbe2: '#8f836b', relief: 2 }));
    lage(-2.4, 0.4, 0.86, 1.02, stoff('sand', { farbe: '#c9b68e', farbe2: '#a69368', relief: 1.6 }));
    // Pflaster aus vieleckigen Platten, leicht gewölbt
    const basalt = [
      stoff('stein', { farbe: '#6d6a66', farbe2: '#4d4a47', relief: 0.5 }),
      stoff('stein', { farbe: '#7a766f', farbe2: '#56524d', relief: 0.5 }),
    ];
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 6; k++) {
        const x = -2.16 + i * 0.4 + (k % 2) * 0.16,
          q = -0.88 + k * 0.35,
          p: P2[] = [],
          n = 6;
        if (x > -0.05) continue;
        for (let a = 0; a < n; a++) {
          const w = (a / n) * 6.283 + 0.5,
            r = zwischen(z, 0.185, 0.225);
          p.push([Math.cos(w) * r, Math.sin(w) * r * 0.9]);
        }
        b.nimm(
          unruhe(extr(p, 0.15, { fase: 0.022, rund: 2 }), 0.008, 6, i + k * 7),
          basalt[(i + k) % 2]!,
          [x, 1.09 + 0.05 * Math.cos((q / 1.1) * 1.4), q],
          [-90, 0, 0],
        );
      }
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++)
        b.nimm(unruhe(kasten(0.39, 0.42, 0.15, 0.025), 0.01, 5, i), kalk('#a9a091', '#857c6d'), [
          -2.2 + i * 0.4,
          1.02,
          s * (T / 2 - 0.02),
        ]);
    // Meilenstein
    b.nimm(quader(0.5, 0.16, 0.5), kalk(), [2.0, 0.42, -0.75]);
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.2, 0],
            [0.185, 1.25],
            [0.16, 1.3],
            [0, 1.31],
          ],
          40,
          { knick: 0.6 },
        ),
        0.006,
        6,
      ),
      kalk(),
      [2.0, 0.5, -0.75],
    );
    g.add(b.fertig());
    g.add(
      bildflaeche(
        1,
        1,
        300,
        (c, B, H) => {
          c.fillStyle = '#4a3a28';
          c.font = `600 ${H * 0.2}px 'Geologica Variable', serif`;
          c.textAlign = 'center';
          for (const [i, s] of ['M P', 'XII'].entries()) c.fillText(s, B / 2, H * (0.36 + i * 0.3));
        },
        (u, v) => {
          const a = Math.PI / 2 - (u - 0.5) * 2.1;
          return [2.0 + Math.cos(a) * 0.199, 0.95 + v * 0.62, -0.75 + Math.sin(a) * 0.199];
        },
        { durchsichtig: true },
      ),
    );
    return { gruppe: g, blick: [0.55, 0.45, 1] };
  },

  aquaedukt: () => {
    const b = new Bau(),
      st = stoff('mauer', {
        farbe: '#d2b783',
        farbe2: '#ab8d5a',
        farbe3: '#8f7750',
        skala: 0.75,
        relief: 0.6,
      }),
      fels = stoff('stein', { farbe: '#a89670', farbe2: '#7f6e4d', relief: 1.5 }),
      z = zufall(4);
    // Drei Bogenreihen; oben der gedeckte Kanal
    b.nimm(
      arkade({ n: 4, weite: 0.82, pfeiler: 0.22, h: 1.05, kaempfer: 0.5, tief: 0.62 }),
      st,
      [0, 0.28, 0],
    );
    b.nimm(quader(4.45, 0.05, 0.7, 'y'), st, [0, 1.35, 0]);
    b.nimm(arkade({ n: 4, weite: 0.82, pfeiler: 0.22, h: 1.0, kaempfer: 0.5, tief: 0.46 }), st, [0, 1.37, 0]);
    b.nimm(quader(4.45, 0.05, 0.54, 'y'), st, [0, 2.39, 0]);
    b.nimm(
      arkade({ n: 12, weite: 0.235, pfeiler: 0.125, h: 0.42, kaempfer: 0.18, tief: 0.32 }),
      st,
      [0, 2.41, 0],
    );
    b.nimm(quader(4.4, 0.04, 0.38, 'y'), st, [0, 2.85, 0]);
    for (const s of [-1, 1]) b.nimm(quader(4.4, 0.2, 0.08, 'y'), st, [0, 2.96, s * 0.14]);
    b.nimm(quader(4.4, 0.02, 0.2, 'y'), wasser(), [0, 2.96, 0]);
    for (let i = 0; i < 8; i++)
      b.nimm(
        kasten(0.36, 0.06, 0.4, 0.01),
        kalk('#cbb384', '#a78d5c'),
        [-2.02 + i * 0.37, 3.09, 0],
        [0, zwischen(z, -0.8, 0.8), 0],
      );
    // Tal mit Fluss
    b.nimm(
      unruhe(
        extr(
          [
            [-2.6, 0],
            [2.6, 0],
            [2.6, 0.75],
            [2.1, 0.42],
            [1.2, 0.3],
            [0.62, 0.12],
            [-0.72, 0.12],
            [-1.2, 0.3],
            [-2.1, 0.42],
            [-2.6, 0.8],
          ],
          2.2,
          { fase: 0.02 },
        ),
        0.04,
        3,
      ),
      fels,
    );
    b.nimm(quader(1.42, 0.02, 2.22, 'y'), wasser(), [-0.05, 0.2, 0]);
    return { gruppe: b.fertig(), blick: [0.45, 0.35, 1] };
  },

  wootz: () => {
    const g = new THREE.Group(),
      b = new Bau();
    // Klinge mit gewässertem Muster
    const mitte = (u: number): V3 => [-1.6 + u * 3.2, 0.62 - 0.62 * (2 * u - 0.75) ** 2 * 0.72, 0],
      breit = (u: number): number => 0.16 * (1 - u ** 7) * (1 - 0.18 * u);
    const muster: Maler = (c, B, H) => {
      const bild = c.createImageData(B, H),
        z = zufall(5),
        w = Array.from({ length: 9 }, () => [
          zwischen(z, 0.008, 0.045),
          zwischen(z, 0.05, 0.15),
          z() * 6,
          zwischen(z, 0.5, 1.4),
        ]);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < B; x++) {
          let v = 0;
          for (const [a, q, p, s] of w)
            v += s! * Math.sin(x * a! + y * q! + p! + 1.6 * Math.sin(x * 0.011 + y * 0.05 + p!));
          const k = Math.sin(v * 2.4) * 0.5 + 0.5,
            h = 118 + 62 * k ** 1.5,
            i = (y * B + x) * 4;
          bild.data.set([h * 0.97, h, h * 1.04, 255], i);
        }
      c.putImageData(bild, 0, 0);
      // Blank geschliffene Schneide
      const g2 = c.createLinearGradient(0, H * 0.8, 0, H);
      g2.addColorStop(0, 'rgba(196,202,206,0)');
      g2.addColorStop(0.5, 'rgba(196,202,206,1)');
      c.fillStyle = g2;
      c.fillRect(0, H * 0.8, B, H * 0.2);
      c.fillStyle = '#9ca2a6';
      c.fillRect(0, 0, B, H * 0.06);
    };
    for (const s of [1, -1])
      g.add(
        bildflaeche(
          3.2,
          0.32,
          1500,
          muster,
          (u, v) => {
            const [x, y] = mitte(u),
              n = (v - 0.5) * 2;
            return [
              x + n * breit(u) * 0.35 * (2 * u - 0.75),
              y + n * breit(u),
              s * 0.024 * (1 - Math.abs(n) ** 2.4),
            ];
          },
          { rau: 0.3, metall: 0.5, nu: 160, nv: 16 },
        ),
      );
    // Gefäß und Griff
    const gold = stoff('metall', { farbe: '#d8ab52', farbe2: '#8f6a28', rau: 0.35, metall: 0.75 });
    const a = mitte(0);
    b.teil(
      'griff',
      (q) => {
        q.nimm(
          rohr(
            [
              [0.02, -0.02, 0],
              [-0.3, 0.02, 0],
              [-0.55, -0.02, 0],
              [-0.68, -0.16, 0],
            ],
            (t) => 0.055 + 0.02 * Math.sin(t * 5),
          ),
          'elfenbein',
        );
        q.nimm(
          rohr(
            [
              [0.02, -0.3, 0],
              [0.05, 0, 0],
              [0.02, 0.3, 0],
            ],
            (t) => 0.03 + 0.02 * Math.abs(t - 0.5),
          ),
          gold,
        );
        q.nimm(
          extr(
            [
              [-0.05, -0.05],
              [0.2, 0],
              [-0.05, 0.05],
            ],
            0.07,
            { fase: 0.01 },
          ),
          gold,
          [0.03, 0, 0],
        );
      },
      a,
      [0, 0, 28],
    );
    // Tiegel, aufgeschnitten, und der Gusskuchen
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.24, 0.03],
            [0.34, 0.3],
            [0.32, 0.62],
            [0.26, 0.62],
            [0.27, 0.3],
            [0.18, 0.1],
            [0, 0.08],
          ],
          40,
          { von: 1.9, bis: 6.6 },
        ),
        0.012,
        6,
      ),
      stoff('ton', { farbe: '#7a5442', farbe2: '#473029' }),
      [-0.75, -0.62, 0.65],
    );
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0.08],
            [0.17, 0.1],
            [0.24, 0.24],
            [0, 0.28],
          ],
          40,
        ),
        0.012,
        7,
      ),
      stoff('metall', { farbe: '#85898c', farbe2: '#4a4644', p: [0.2, 0, 0, 0], rau: 0.5 }),
      [-0.75, -0.62, 0.65],
    );
    for (let i = 0; i < 2; i++)
      b.nimm(
        unruhe(
          dreh(
            [
              [0, 0],
              [0.19, 0.02],
              [0.24, 0.1],
              [0.18, 0.17],
              [0, 0.18],
            ],
            40,
          ),
          0.014,
          7,
          i,
        ),
        stoff('metall', { farbe: '#85898c', farbe2: '#4a4644', p: [0.2, 0, 0, 0], rau: 0.5 }),
        [0.1 + i * 0.6, -0.62, 0.65 + i * 0.12],
      );
    for (const x of [-0.95, 0.85])
      b.nimm(
        extr(
          [
            [-0.14, -0.62],
            [0.14, -0.62],
            [0.05, -0.1],
            [0.05, mitte((x + 1.6) / 3.2)[1] - 0.18],
            [-0.05, mitte((x + 1.6) / 3.2)[1] - 0.18],
            [-0.05, -0.1],
          ],
          0.07,
          { fase: 0.01 },
        ),
        holz('#4a3a2c', '#2d231a'),
        [x, 0, -0.03],
      );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.12, 0.3, 1] };
  },

  'maya-schrift': () => {
    const b = new Bau();
    const m: Maler = (c, B, H) => {
      c.fillStyle = '#e8e8e8';
      c.strokeStyle = '#e8e8e8';
      // Lange Zählung nach Stele C von Tres Zapotes: 7.16.6.16.18
      const x = B * 0.24,
        zahl = (n: number, y: number): void => {
          const punkte = n % 5,
            balken = Math.floor(n / 5),
            s = B * 0.036;
          for (let i = 0; i < punkte; i++) {
            c.beginPath();
            c.arc(x + (i - (punkte - 1) / 2) * s * 2.5, y - s * 1.4, s * 0.95, 0, 7);
            c.fill();
          }
          for (let i = 0; i < balken; i++) {
            c.beginPath();
            c.roundRect(x - s * 4.6, y + i * s * 2, s * 9.2, s * 1.35, s * 0.6);
            c.fill();
          }
        };
      [7, 16, 6, 16, 18].forEach((n, i) => zahl(n, H * (0.125 + i * 0.178)));
      // Vier Tageszeichen: Ik', K'in, Ajaw und das Zeichen für null
      const feld = (X: number, Y: number): void => {
        c.lineWidth = B * 0.014;
        c.beginPath();
        c.roundRect(X - B * 0.115, Y - B * 0.115, B * 0.23, B * 0.23, B * 0.075);
        c.stroke();
      };
      const X = B * 0.66,
        Y = (i: number): number => H * (0.14 + i * 0.238);
      for (let i = 0; i < 4; i++) feld(X, Y(i));
      c.lineWidth = B * 0.03;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(X - B * 0.05, Y(0) - B * 0.05);
      c.lineTo(X + B * 0.05, Y(0) - B * 0.05);
      c.moveTo(X, Y(0) - B * 0.05);
      c.lineTo(X, Y(0) + B * 0.06);
      c.stroke();
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(X, Y(1));
        c.rotate((i * Math.PI) / 2 + Math.PI / 4);
        c.beginPath();
        c.ellipse(B * 0.045, 0, B * 0.034, B * 0.026, 0, 0, 7);
        c.fill();
        c.restore();
      }
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(X + s * B * 0.045, Y(2) - B * 0.025, B * 0.018, 0, 7);
        c.fill();
      }
      c.beginPath();
      c.arc(X, Y(2) + B * 0.045, B * 0.022, 0, 7);
      c.fill();
      c.fillRect(X - B * 0.008, Y(2) - B * 0.03, B * 0.016, B * 0.045);
      c.lineWidth = B * 0.016;
      c.beginPath();
      c.ellipse(X, Y(3), B * 0.078, B * 0.045, 0, 0, 7);
      c.stroke();
      for (const s of [-0.03, 0, 0.03]) {
        c.beginPath();
        c.moveTo(X + s * B, Y(3) - B * 0.03);
        c.quadraticCurveTo(X + s * B * 1.5, Y(3), X + s * B, Y(3) + B * 0.03);
        c.stroke();
      }
    };
    const st = stoff('stein', { farbe: '#a49a83', farbe2: '#7d745f', relief: 0.55 }),
      wand = (v: number): number => 0.03 * Math.sin(v * 9 + 1) + 0.02 * Math.sin(v * 21);
    b.nimm(
      relief(
        1.75,
        2.6,
        900,
        0.045,
        m,
        (u, v, d) => {
          const k =
            Math.max(0, 1 - Math.abs(2 * u - 1) ** 14) ** 0.5 *
            Math.max(0, 1 - Math.abs(2 * v - 1) ** 18) ** 0.5;
          return [
            (u - 0.5) * 1.75 * (1 - 0.1 * v ** 3) + wand(v),
            v * 2.6 - 0.1 * v ** 6 * (2 * u - 1) ** 2,
            0.02 + 0.19 * k + d * k,
          ];
        },
        { nu: 240, weich: 3 },
      ),
      st,
    );
    b.nimm(
      unruhe(
        verforme(kasten(1.72, 2.5, 0.36, 0.08), (v) => {
          v.x += wand(v.y / 2.6 + 0.5) - 0.05 * (v.y > 0.6 ? v.x : 0);
        }),
        0.03,
        3,
      ),
      st,
      [0, 1.25, -0.1],
    );
    b.nimm(
      unruhe(kugel(1, [1.15, 0.12, 0.6], 40), 0.04, 5),
      stoff('erde', { farbe: '#6a5a42', farbe2: '#483c2b' }),
      [0, 0, 0],
    );
    return { gruppe: b.fertig(), blick: [0.3, 0.12, 1] };
  },

  'archimedische-schraube': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      W = 32,
      L = 3.3,
      R = 0.36,
      gaenge = 6.5;
    b.nimm(kasten(1.5, 0.5, 1.2, 0.03), kalk('#a59777', '#81744f'), [-1.65, 0.25, 0]);
    b.nimm(quader(1.36, 0.02, 1.06, 'y'), wasser(), [-1.65, 0.505, 0]);
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.42, 0],
          [0.48, 0.42],
        ],
        0.05,
        40,
      ),
      holz('#7a5a3a', '#4b3420'),
      [1.72, 1.2, 0],
    );
    b.nimm(zyl(0.4, 0.4, 0.02, 34), wasser(), [1.72, 1.5, 0]);
    for (const s of [-1, 1])
      for (const [x, y] of [
        [1.45, 1.2],
        [1.98, 1.2],
      ] as const)
        b.nimm(
          rohr(
            [
              [x, 0, s * 0.3],
              [x, y, s * 0.3],
            ],
            0.045,
          ),
          h,
        );
    b.nimm(quader(0.85, 0.06, 0.85, 'x'), h, [1.72, 1.17, 0]);
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [0.55, 0, s * 0.5],
            [0.55, 1.55, s * 0.42],
          ],
          0.05,
        ),
        h,
      );
    g.add(b.fertig());
    // Schraube mit gläsernem Mantel, damit das Wasser sichtbar bleibt
    const achse = new THREE.Group(),
      dreher = new THREE.Group(),
      s = new Bau();
    s.nimm(
      rohr(
        [
          [-0.1, 0, 0],
          [L + 0.35, 0, 0],
        ],
        0.075,
      ),
      h,
    );
    s.nimm(
      tuch(
        9,
        0.3,
        (u, v) => {
          const a = u * gaenge * 6.283,
            r = 0.07 + v * (R - 0.08);
          return [u * L, Math.sin(a) * r, Math.cos(a) * r];
        },
        260,
        5,
      ),
      stoff('holz', { farbe: '#b08a57', farbe2: '#7b5a34', doppelseitig: true }),
    );
    s.nimm(
      rohr(
        [
          [L + 0.28, 0, 0],
          [L + 0.28, 0.32, 0],
          [L + 0.52, 0.32, 0],
        ],
        0.03,
      ),
      h,
    );
    dreher.add(s.fertig());
    const m = new Bau();
    m.nimm(
      tuch(
        1,
        1,
        (u, v) => {
          const a = v * 6.283;
          return [u * L, Math.sin(a) * R, Math.cos(a) * R];
        },
        2,
        50,
      ),
      stoff('glas', { farbe: '#c9dcd9', deckkraft: 0.16, doppelseitig: true }),
    );
    for (const x of [0, L * 0.33, L * 0.66, L])
      m.nimm(ring(R + 0.01, 0.022, 44, 8), h, [x, 0, 0], [0, 90, 0]);
    achse.add(dreher, m.fertig());
    achse.position.set(-1.55, 0.42, 0);
    achse.rotation.z = (W * Math.PI) / 180;
    // Eine Pfütze je Windung
    const pf = Array.from({ length: 7 }, () => {
      const k = new THREE.Mesh(
        kugel(1, [0.235, 0.085, 0.24], 22),
        stoff('glatt', { farbe: '#4d93a0', rau: 0.08 }),
      );
      g.add(k);
      return k;
    });
    g.add(achse);
    const cw = Math.cos((W * Math.PI) / 180),
      sw = Math.sin((W * Math.PI) / 180);
    const setze = (t: number): void => {
      const n = t * 0.32;
      dreher.rotation.x = -n * 6.283;
      pf.forEach((k, i) => {
        const q = (((i + n) % 7) / 6.5) * L,
          y = -R * 0.72;
        k.visible = q < L - 0.1;
        k.position.set(-1.55 + q * cw - y * sw - 0.08, 0.42 + q * sw + y * cw, 0.02);
        k.scale.setScalar(klemme(q / 0.25, 0.2, 1));
      });
    };
    setze(0.4);
    return { gruppe: g, blick: [0.05, 0.25, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.4), true) };
  },

  wassermuehle: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      R = 1.05,
      Y = 1.25;
    const welle = new THREE.Group(),
      w = new Bau();
    wasserrad(R, 0.5, { schaufeln: 18, kranz: 0.24, st: 'holz' })(w);
    const rad = w.fertig();
    rad.rotation.y = Math.PI / 2;
    rad.position.x = -1.35;
    const v = new Bau();
    v.nimm(
      rohr(
        [
          [-1.7, 0, 0],
          [0.75, 0, 0],
        ],
        0.075,
      ),
      h,
    );
    // Kammrad mit Zapfen greift in die Laterne
    v.nimm(
      dreh(
        [
          [0.08, -0.05],
          [0.62, -0.05],
          [0.62, 0.05],
          [0.08, 0.05],
        ],
        50,
        { knick: 0.4 },
      ),
      h,
      [0.35, 0, 0],
      [0, 0, 90],
    );
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283;
      v.nimm(
        zyl(0.028, 0.024, 0.13, 10),
        holz('#c5a06b', '#8c6a3e'),
        [0.46, Math.cos(a) * 0.55, Math.sin(a) * 0.55],
        [0, 0, 90],
      );
    }
    welle.add(rad, v.fertig());
    welle.position.y = Y;
    const lb = new Bau();
    lb.nimm(
      rohr(
        [
          [0, -0.4, 0],
          [0, 1.35, 0],
        ],
        0.045,
      ),
      eisen(),
    );
    for (const y of [-0.13, 0.13]) lb.nimm(zyl(0.19, 0.19, 0.045, 26), h, [0, y, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      lb.nimm(
        rohr(
          [
            [Math.cos(a) * 0.148, -0.13, Math.sin(a) * 0.148],
            [Math.cos(a) * 0.148, 0.13, Math.sin(a) * 0.148],
          ],
          0.024,
        ),
        holz('#c5a06b', '#8c6a3e'),
      );
    }
    lb.nimm(
      unruhe(
        dreh(
          [
            [0.1, 0],
            [0.62, 0],
            [0.62, 0.2],
            [0.12, 0.26],
            [0.1, 0.24],
          ],
          50,
          { knick: 0.5 },
        ),
        0.008,
        6,
      ),
      stoff('stein', { farbe: '#a89f8f', farbe2: '#837a6a' }),
      [0, 0.94, 0],
    );
    const laterne = lb.fertig();
    laterne.position.set(0.63, Y + 0.55, 0);
    g.add(welle, laterne);
    b.nimm(
      unruhe(
        dreh(
          [
            [0.07, 0],
            [0.62, 0],
            [0.62, 0.2],
            [0.07, 0.2],
          ],
          50,
          { knick: 0.5 },
        ),
        0.008,
        6,
      ),
      stoff('stein', { farbe: '#8f8676', farbe2: '#6d6455' }),
      [0.63, Y + 1.27, 0],
    );
    b.nimm(quader(1.7, 0.08, 1.6), stoff('dielen', { farbe: '#a07a4d', farbe2: '#6b4c2b' }), [
      0.75,
      Y + 1.22,
      0,
    ]);
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.09, 0],
          [0.34, 0.42],
        ],
        0.03,
        4,
      ),
      h,
      [0.63, Y + 1.85, 0],
      [0, 45, 0],
    );
    for (const [x, zz] of [
      [0.0, -0.7],
      [0.0, 0.7],
      [1.5, -0.7],
      [1.5, 0.7],
    ] as const)
      b.nimm(
        rohr(
          [
            [x, 0, zz],
            [x, Y + 1.2, zz],
          ],
          0.055,
        ),
        h,
      );
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [0.42 + s * 0.28, Y + 1.24, 0.5 * s],
            [0.62, Y + 1.98, 0.28 * s],
          ],
          0.024,
        ),
        h,
      );
    }
    for (const x of [-0.85, 0.72])
      for (const s of [-1, 1])
        b.nimm(
          rohr(
            [
              [x, 0, s * 0.32],
              [x, Y - 0.06, s * 0.1],
            ],
            0.05,
          ),
          h,
        );
    // Gerinne: Wasser fällt von oben auf das Rad
    b.nimm(quader(0.56, 0.05, 1.5), h, [-1.35, Y + R + 0.14, -1.0]);
    for (const s of [-1, 1]) b.nimm(quader(0.05, 0.22, 1.5), h, [-1.35 + s * 0.28, Y + R + 0.22, -1.0]);
    b.nimm(quader(0.5, 0.02, 1.5, 'y'), wasser(), [-1.35, Y + R + 0.26, -1.0]);
    b.nimm(
      tuch(
        1,
        1,
        (u, q) => {
          const t = 1 - q;
          return [-1.35 + (u - 0.5) * 0.48, Y + R + 0.265 - 0.75 * t * t, -0.26 + 0.72 * t];
        },
        6,
        16,
      ),
      stoff('glatt', { farbe: '#a7cdd2', rau: 0.1, doppelseitig: true }),
    );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [-1.35 + s * 0.32, 0, -1.55],
            [-1.35 + s * 0.32, Y + R + 0.12, -1.55],
          ],
          0.05,
        ),
        h,
      );
    b.nimm(quader(0.95, 0.06, 3.3), stoff('erde', { farbe: '#6d5a40', farbe2: '#4c3e2b' }), [-1.35, 0.03, 0]);
    b.nimm(quader(0.7, 0.02, 3.3, 'y'), wasser(), [-1.35, 0.08, 0]);
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.24, 0],
            [0.29, 0.16],
            [0.24, 0.42],
            [0.1, 0.52],
            [0.14, 0.6],
            [0, 0.58],
          ],
          24,
        ),
        0.02,
        6,
      ),
      stoff('gewebe', { farbe: '#d2c09a', farbe2: '#b5a076' }),
      [1.95, 0, 0.55],
    );
    g.add(b.fertig());
    const setze = (t: number): void => {
      welle.rotation.x = t * 0.8;
      laterne.rotation.y = t * 0.8 * 4;
    };
    return { gruppe: g, blick: [0.35, 0.28, 1], laeuft: true, takt: (_d, t) => (setze(t), true) };
  },

  beton: () => {
    const b = new Bau(),
      aussen = stoff('beton', { farbe: '#b9ab91', farbe2: '#978a70' }),
      innen = stoff('beton', { farbe: '#cfc2a8', farbe2: '#b3a588' }),
      von = Math.PI * 0.62,
      bis = Math.PI * 1.98,
      R = 1.6;
    // Pantheon im Schnitt: Kugel im Zylinder, Wand nach oben dünner
    const p: P2[] = [
      [R, 0],
      [R + 0.46, 0],
      [R + 0.46, 2.15],
      [R + 0.36, 2.2],
    ];
    for (let i = 0; i < 6; i++) {
      const a = 0.42 + i * 0.075,
        r = Math.cos(a) * (R + 0.42 - i * 0.03),
        y = R + Math.sin(a) * (R + 0.34 - i * 0.03) - 0.02;
      p.push([r, y], [r - 0.09, y + 0.01]);
    }
    for (let i = 0; i <= 14; i++) {
      const a = 0.88 + (i / 14) * 0.47;
      p.push([Math.cos(a) * (R + 0.14 - 0.04 * (i / 14)), R + Math.sin(a) * (R + 0.14 - 0.04 * (i / 14))]);
    }
    const k: P2[] = [];
    for (let i = 0; i <= 30; i++) {
      const a = 1.35 - (i / 30) * 1.35;
      k.push([Math.cos(a) * R, R + Math.sin(a) * R]);
    }
    b.nimm(dreh([...p, ...k, [R, 0]], 90, { von, bis, knick: 0.4 }), aussen);
    // Kassetten: Rippen auf der Innenseite
    const n = 28,
      rippe = (a: number, c: number, y0: number, y1: number, d: number): void => {
        const l: V3[] = [];
        for (let i = 0; i <= 12; i++) {
          const h = y0 + ((y1 - y0) * i) / 12,
            w = a + ((c - a) * i) / 12,
            r = Math.cos(h) * (R - 0.012);
          l.push([Math.cos(w) * r, R + Math.sin(h) * (R - 0.012), Math.sin(w) * r]);
        }
        b.nimm(rohr(l, d, { seg: 5, stuecke: 12 }), innen);
      };
    for (let i = 0; i <= n; i++) {
      const w = von + ((bis - von) * i) / n;
      rippe(w, w, 0.06, 1.12, 0.042);
    }
    for (const h of [0.06, 0.31, 0.54, 0.75, 0.94, 1.12]) {
      const l: V3[] = [];
      for (let i = 0; i <= 60; i++) {
        const w = von + ((bis - von) * i) / 60,
          r = Math.cos(h) * (R - 0.012);
        l.push([Math.cos(w) * r, R + Math.sin(h) * (R - 0.012), Math.sin(w) * r]);
      }
      b.nimm(rohr(l, 0.042, { seg: 5, stuecke: 60 }), innen);
    }
    // Säulen und Nischen angedeutet, Fußboden, Größenvergleich
    for (let i = 0; i < 15; i++) {
      const w = von + 0.15 + ((bis - von - 0.3) * i) / 14;
      b.nimm(
        dreh(
          [
            [0.075, 0],
            [0.06, 0.05],
            [0.055, 0.8],
            [0.08, 0.88],
            [0, 0.88],
          ],
          16,
        ),
        stoff('glatt', { farbe: '#a4593c', rau: 0.35 }),
        [Math.cos(w) * (R - 0.09), 0.02, Math.sin(w) * (R - 0.09)],
      );
    }
    b.nimm(
      dreh(
        [
          [R - 0.18, 0.9],
          [R + 0.02, 0.9],
          [R + 0.02, 1.0],
          [R - 0.2, 1.0],
        ],
        90,
        { von, bis },
      ),
      innen,
    );
    b.nimm(
      zyl(R + 0.5, R + 0.5, 0.05, 90),
      stoff('raster', { farbe: '#c9b691', farbe2: '#a18c66' }),
      [0, 0, 0],
    );
    figur(b, [0.2, 0.03, 0.4], -60, { groesse: 0.14, gewand: 'lang', gewandfarbe: '#e0d5bd' });
    return { gruppe: b.fertig(), blick: [0.55, 0.42, 0.9] };
  },

  antikythera: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      br = stoff('metall', {
        farbe: '#c79a52',
        farbe2: '#5b7f63',
        p: [0.25, 0, 0, 0],
        rau: 0.36,
        metall: 0.75,
      }),
      hell = stoff('metall', {
        farbe: '#d9b065',
        farbe2: '#8f6a35',
        p: [0.1, 0, 0, 0],
        rau: 0.34,
        metall: 0.75,
      });
    // Mondgetriebe mit den überlieferten Zähnezahlen: 64·38 | 48·24 | 127·32 = 254 Umläufe in 19 Jahren
    const m = 0.0205,
      rad = (z: number, d: number, loch: P2[][] = []): Geo =>
        extr(zahnrad(z, (m * z) / 2 + m * 0.5, m * 1.15, 0.7), d, { loecher: loch });
    const cB: [number, number] = [0, 0],
      cC: [number, number] = [0, (m * (64 + 38)) / 2],
      D = (m * (127 + 32)) / 2,
      bc = cC[1],
      cd = (m * (48 + 24)) / 2,
      y = (bc * bc + D * D - cd * cd) / (2 * bc),
      cD: [number, number] = [Math.sqrt(Math.max(0, D * D - y * y)), y];
    const teil = (c: [number, number], f: (q: Bau) => void): THREE.Group => {
      const q = new Bau();
      f(q);
      const o = q.fertig();
      o.position.set(c[0], c[1], 0);
      g.add(o);
      return o;
    };
    const sektoren: P2[][] = [0, 1, 2, 3].map((i) => {
      const p: P2[] = [];
      for (let k = 0; k <= 10; k++) {
        const a = (i * Math.PI) / 2 + 0.16 + (k / 10) * 1.25;
        p.push([Math.cos(a) * 1.05, Math.sin(a) * 1.05]);
      }
      for (let k = 10; k >= 0; k--) {
        const a = (i * Math.PI) / 2 + 0.36 + (k / 10) * 0.85;
        p.push([Math.cos(a) * 0.3, Math.sin(a) * 0.3]);
      }
      return p;
    });
    const sonne = teil(cB, (q) => {
      q.nimm(extr(zahnrad(223, 1.29, 0.026, 0.7), 0.045, { loecher: sektoren }), br, [0, 0, -0.16]);
      q.nimm(rad(64, 0.05), hell, [0, 0, 0]);
      q.nimm(zyl(0.05, 0.05, 0.75, 20), br, [0, 0, 0.12], [90, 0, 0]);
      q.nimm(
        extr(
          [
            [-0.02, 0],
            [0.02, 0],
            [0.012, 1.18],
            [0, 1.24],
            [-0.012, 1.18],
          ],
          0.012,
        ),
        'gold',
        [0, 0, 0.44],
      );
      q.nimm(kugel(0.055, [1, 1, 0.5]), 'gold', [0, 1.08, 0.45]);
    });
    const c = teil(cC, (q) => {
      q.nimm(rad(38, 0.05), hell);
      q.nimm(rad(48, 0.05), br, [0, 0, 0.09]);
      q.nimm(zyl(0.035, 0.035, 0.4, 16), br, [0, 0, 0.05], [90, 0, 0]);
    });
    const d = teil(cD, (q) => {
      q.nimm(rad(24, 0.05), hell, [0, 0, 0.09]);
      q.nimm(
        rad(
          127,
          0.05,
          [0, 1, 2, 3, 4].map((i) => kreis(0.3, 26, Math.cos(i * 1.257) * 0.72, Math.sin(i * 1.257) * 0.72)),
        ),
        br,
        [0, 0, 0.2],
      );
      q.nimm(zyl(0.035, 0.035, 0.5, 16), br, [0, 0, 0.1], [90, 0, 0]);
    });
    const mond = teil(cB, (q) => {
      q.nimm(rad(32, 0.05), hell, [0, 0, 0.2]);
      q.nimm(zyl(0.075, 0.075, 0.32, 20), br, [0, 0, 0.34], [90, 0, 0]);
      q.nimm(
        extr(
          [
            [-0.02, 0],
            [0.02, 0],
            [0.012, 0.9],
            [-0.012, 0.9],
          ],
          0.012,
        ),
        'silber',
        [0, 0, 0.5],
      );
      q.nimm(kugel(0.085), 'silber', [0, 0.93, 0.5]);
    });
    // Zifferblatt mit Tierkreisteilung
    b.nimm(
      dreh(
        [
          [1.4, -0.02],
          [1.68, -0.02],
          [1.68, 0.02],
          [1.4, 0.02],
          [1.4, -0.02],
        ],
        120,
        { knick: 0.4 },
      ),
      hell,
      [0, 0, 0.4],
      [90, 0, 0],
    );
    for (let i = 0; i < 72; i++) {
      const a = i * 5,
        l = i % 6 ? 0.08 : 0.24;
      b.nimm(
        quader(0.012, l, 0.012),
        stoff('glatt', { farbe: '#3a2a18' }),
        [
          Math.sin((a * Math.PI) / 180) * (1.41 + l / 2),
          Math.cos((a * Math.PI) / 180) * (1.41 + l / 2),
          0.42,
        ],
        [0, 0, -a],
      );
    }
    for (const [x, yy] of [
      [1.18, 1.18],
      [-1.18, 1.18],
      [1.18, -1.18],
      [-1.18, -1.18],
    ] as const)
      b.nimm(zyl(0.035, 0.035, 0.62, 14), br, [x, yy, 0.1], [90, 0, 0]);
    b.nimm(extr(rundeck(3.5, 3.5, 0.08), 0.05), holz('#5d4330', '#38281b'), [0, 0, -0.24]);
    b.nimm(
      extr(
        [
          [-1.1, -1.75],
          [1.1, -1.75],
          [0.95, -1.95],
          [-0.95, -1.95],
        ],
        0.9,
        { fase: 0.02 },
      ),
      holz('#4a3a2c', '#2d231a'),
    );
    g.add(b.fertig());
    // Eine Kurbeldrehung entspricht der Sonne; der Mond läuft 254/19-mal so schnell
    const stelle = (s: number): void => {
      const w = -s * 6.283 * 2;
      sonne.rotation.z = w;
      c.rotation.z = (-w * 64) / 38;
      d.rotation.z = (((w * 64) / 38) * 48) / 24;
      mond.rotation.z = (w * 254) / 19;
    };
    stelle(0.11);
    return { gruppe: g, blick: [0.45, 0.18, 1], regler: { name: 'Kurbel drehen', wert: 0.11, stelle } };
  },

  glasblasen: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      W = 0.42;
    const pfeife = new THREE.Group(),
      q = new Bau();
    q.nimm(
      rohr(
        [
          [0, 0, 0],
          [2.6, 0, 0],
        ],
        0.035,
      ),
      eisen(),
    );
    q.nimm(
      rohr(
        [
          [2.05, 0, 0],
          [2.6, 0, 0],
        ],
        0.05,
      ),
      holz(),
    );
    pfeife.add(q.fertig());
    const glas = neuerStoff('glatt', { farbe: '#c8e2d6', rau: 0.06, glut: '#ff6a16', glutstaerke: 1 }),
      blase = new THREE.Mesh(new THREE.BufferGeometry(), glas);
    glas.transparent = true;
    glas.side = THREE.DoubleSide;
    blase.rotation.z = Math.PI / 2;
    pfeife.add(blase);
    pfeife.position.set(-0.75, 1.0, 0);
    pfeife.rotation.z = W;
    g.add(pfeife);
    const stelle = (s: number): void => {
      // Vom zähen Posten zur dünnwandigen Flasche
      const r = 0.2 + 0.42 * s,
        l = 0.46 + 0.85 * s,
        d = 0.17 - 0.145 * s,
        p: P2[] = [],
        i2: P2[] = [];
      for (let i = 0; i <= 26; i++) {
        const v = i / 26,
          k = Math.sin(Math.PI * Math.min(1, v ** 0.8 * 0.93 + 0.07)) ** 0.85 * (1 - 0.35 * v * s);
        p.push([
          v > 0.98 ? 0 : Math.max(0.05 + (1 - v) * 0.001, k * r * (v < 0.12 ? 0.5 + v * 4.2 : 1)),
          v * l,
        ]);
      }
      p.forEach(([x, y]) => i2.push([Math.max(0, x - d), y - (y > l * 0.7 ? d * 0.7 : 0)]));
      blase.geometry.dispose();
      blase.geometry = dreh(s > 0.08 ? [...p, ...i2.reverse()] : p, 60);
      glas.emissiveIntensity = 0.95 * (1 - s) ** 1.6;
      glas.opacity = 1 - 0.55 * s;
      glas.color.set('#e07a34').lerp(new THREE.Color('#bfe0d2'), klemme(s * 1.3, 0, 1));
    };
    stelle(0.72);
    // Fertige Gefäße und ein Bock
    const farb = (f: string): THREE.Material =>
      stoff('glas', { farbe: f, deckkraft: 0.55, doppelseitig: true });
    b.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.24, 0.01],
          [0.34, 0.24],
          [0.26, 0.48],
          [0.07, 0.62],
          [0.065, 0.95],
          [0.12, 1.02],
        ]),
        0.018,
        50,
      ),
      farb('#7fc0ac'),
      [1.0, 0, 0.75],
    );
    b.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.2, 0.01],
          [0.24, 0.1],
          [0.22, 0.42],
          [0.3, 0.5],
        ]),
        0.02,
        50,
      ),
      farb('#c79a5a'),
      [1.75, 0, 0.5],
    );
    b.nimm(
      gefaess(
        kurve([
          [0, 0],
          [0.12, 0.01],
          [0.17, 0.14],
          [0.06, 0.28],
          [0.055, 0.42],
          [0.1, 0.46],
        ]),
        0.015,
        40,
      ),
      farb('#5f7fc0'),
      [0.45, 0, 0.95],
    );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [0.55, 0, s * 0.42],
            [0.55, 1.48, s * 0.05],
          ],
          0.045,
        ),
        holz(),
      );
    b.nimm(
      rohr(
        [
          [0.55, 0.55, -0.28],
          [0.55, 0.55, 0.28],
        ],
        0.035,
      ),
      holz(),
    );
    g.add(b.fertig());
    return {
      gruppe: g,
      blick: [-0.1, 0.25, 1],
      laeuft: true,
      takt: (dt) => ((pfeife.children[0]!.rotation.x += dt * 1.6), (blase.rotation.y += dt * 1.6), true),
      regler: { name: 'Blasen', wert: 0.72, stelle },
    };
  },

  aeolipile: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      cu = stoff('metall', {
        farbe: '#c98352',
        farbe2: '#6d4430',
        p: [0.12, 0, 0, 0],
        rau: 0.3,
        metall: 0.8,
      }),
      h = 2.02;
    b.nimm(
      dreh(
        [
          [0, 0.72],
          [0.5, 0.78],
          [0.78, 1.02],
          [0.82, 1.22],
          [0.86, 1.24],
          [0.82, 1.28],
          [0.4, 1.36],
          [0, 1.38],
        ],
        70,
        { knick: 0.5 },
      ),
      cu,
    );
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      b.nimm(
        rohr(
          [
            [Math.cos(a) * 0.62, 0.92, Math.sin(a) * 0.62],
            [Math.cos(a) * 0.85, 0.4, Math.sin(a) * 0.85],
            [Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95],
          ],
          0.045,
        ),
        eisen(),
      );
    }
    b.nimm(ring(0.8, 0.03, 60, 10), eisen(), [0, 0.98, 0], [90, 0, 0]);
    // Zwei Steigrohre, zugleich Lager
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [s * 0.62, 1.3, 0],
            [s * 0.62, 1.78, 0],
            [s * 0.6, h - 0.02, 0],
            [s * 0.36, h, 0],
          ],
          0.04,
        ),
        cu,
      );
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      b.nimm(
        rohr(
          [
            [Math.cos(a) * 0.55, 0.05, Math.sin(a) * 0.55],
            [Math.cos(a) * 0.1, 0.16, Math.sin(a) * 0.1],
          ],
          0.05,
        ),
        stoff('rinde', { farbe: '#4a392b', farbe2: '#241b14' }),
      );
    }
    for (const [x, zz, k] of [
      [0, 0, 0.62],
      [0.25, 0.15, 0.45],
      [-0.25, 0.1, 0.5],
    ] as const)
      b.dazu(flamme(k, 0.17, 4, k * 30), [x, 0.12, zz]);
    const l = new THREE.PointLight('#ff8a3c', 3, 0, 1.7);
    b.dazu(l, [0, 0.45, 0.35]);
    g.add(b.fertig());
    const kb = new Bau();
    kb.nimm(kugel(0.34, [1, 1, 1], 44), cu);
    kb.nimm(ring(0.342, 0.012, 60, 8), cu, [0, 0, 0], [0, 90, 0]);
    for (const s of [-1, 1])
      kb.nimm(
        rohr(
          [
            [0, s * 0.3, 0],
            [0, s * 0.54, 0],
            [0, s * 0.58, s * 0.05],
            [0, s * 0.58, s * 0.2],
          ],
          0.03,
        ),
        cu,
      );
    const kugelg = kb.fertig();
    kugelg.position.y = h;
    // Dampfstrahlen aus beiden Düsen
    const strahl = new THREE.MeshBasicMaterial({
      color: '#dfe6e6',
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    for (const s of [-1, 1])
      for (const [k, r] of [
        [0.42, 0.075],
        [0.62, 0.12],
      ] as const) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(r, k, 20, 1, true), strahl);
        c.position.set(0, s * 0.58, s * (0.2 + k / 2));
        c.rotation.x = (-s * Math.PI) / 2;
        kugelg.add(c);
      }
    g.add(kugelg);
    return {
      gruppe: g,
      blick: [0.45, 0.2, 1],
      laeuft: true,
      takt: (dt, t) => (
        (kugelg.rotation.x += dt * 5.5),
        (l.intensity = 3 + Math.sin(t * 9) * 0.4 + Math.sin(t * 23) * 0.25),
        true
      ),
    };
  },

  tiefbohrung: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      bam = stoff('holz', { farbe: '#b7a05a', farbe2: '#7f6d36' }),
      T = 2.3;
    // Schnitt durch den Untergrund
    const schichten: [number, number, string, string][] = [
      [0, 0.42, '#6c5a49', '#4d3f32'],
      [0.42, 0.85, '#9d7f58', '#79603f'],
      [0.85, 1.35, '#7d7d78', '#5e5e5a'],
      [1.35, 1.8, '#a98a5e', '#82683f'],
      [1.8, T, '#7a5e3d', '#583f27'],
    ];
    for (const [u, o, f, f2] of schichten) {
      b.nimm(unruhe(quader(2.6, o - u, 0.7), 0.014, 5, u * 7), stoff('erde', { farbe: f, farbe2: f2 }), [
        0,
        (u + o) / 2,
        -0.38,
      ]);
      for (const s of [-1, 1])
        b.nimm(
          unruhe(quader(1.23, o - u, 0.35), 0.014, 5, u * 7 + s),
          stoff('erde', { farbe: f, farbe2: f2 }),
          [s * 0.685, (u + o) / 2, 0.14],
        );
    }
    b.nimm(
      quader(0.13, 0.2, 0.3, 'y'),
      stoff('wasser', { farbe: '#5a8f97', farbe2: '#305a62' }),
      [0, 0.1, 0.13],
    );
    b.nimm(quader(0.15, 0.55, 0.05), bam, [0, T - 0.2, -0.0]);
    // Wippe auf Gerüst
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [-0.75, T, s * 0.4 - 0.1],
            [-0.6, T + 0.62, s * 0.12 - 0.1],
          ],
          0.035,
        ),
        h,
      );
      b.nimm(
        rohr(
          [
            [-0.42, T, s * 0.4 - 0.1],
            [-0.6, T + 0.62, s * 0.12 - 0.1],
          ],
          0.035,
        ),
        h,
      );
    }
    for (const s of [-1, 1])
      for (const zz of [-1, 1])
        b.nimm(
          rohr(
            [
              [s * 0.42, T, zz * 0.36 - 0.05],
              [s * 0.05, T + 1.9, -0.05],
            ],
            0.03,
          ),
          bam,
        );
    b.nimm(ring(0.09, 0.028, 24, 10), h, [0, T + 1.74, -0.0]);
    g.add(b.fertig());
    const wb = new Bau();
    wb.nimm(
      rohr(
        [
          [-0.75, 0, 0],
          [0.7, 0, 0],
        ],
        0.045,
      ),
      h,
    );
    const wippe = wb.fertig(),
      pb = new Bau();
    wippe.position.set(-0.6, T + 0.62, -0.02);
    figur(pb, [0, 0, 0], 90, { groesse: 0.85, gewandfarbe: '#5d6f7a', haar: 'knoten' });
    const mensch = pb.fertig(),
      mb = new Bau();
    mb.nimm(
      extr(
        [
          [-0.055, 0],
          [0.055, 0],
          [0.045, 0.12],
          [0.03, 0.5],
          [-0.03, 0.5],
          [-0.045, 0.12],
        ],
        0.07,
        { fase: 0.01 },
      ),
      eisen(),
    );
    const meissel = mb.fertig(),
      seil = new Faeden(1, 0.012, bam);
    g.add(wippe, mensch, meissel, seil.netz);
    const setze = (t: number): void => {
      const w = Math.sin(t * 3) * 0.16,
        spitze: V3 = [-0.6 + Math.cos(w) * 0.6, T + 0.62 + Math.sin(w) * 0.6, -0.02];
      wippe.rotation.z = w;
      mensch.position.set(-0.6 - Math.cos(w) * 0.62, T + 0.665 - Math.sin(w) * 0.62, -0.02);
      meissel.position.set(0, 0.22 + Math.max(0, w) * 1.5, 0.1);
      seil.setze(0, spitze, [0, 0.7 + Math.max(0, w) * 1.5, 0.1]);
    };
    setze(0.3);
    return { gruppe: g, blick: [0.35, 0.18, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.3), true) };
  },

  kodex: () => {
    const g = new THREE.Group();
    const seite =
      (s: number): Maler =>
      (c, B, H) => {
        altern(c, B, H, s, 2);
        for (let i = 0; i < 30; i++) {
          c.fillStyle = `rgba(110,80,40,${0.03 + (i % 3) * 0.02})`;
          c.fillRect(0, (i / 30) * H, B, H / 60);
        }
        for (const [i, x] of [0.13, 0.54].entries())
          zeilen(c, B * x, H * 0.1, B * 0.34, 24, H * 0.033, '#2a1d12', s * 3 + i, 0.4);
        if (s === 1) {
          c.fillStyle = '#8b2f1c';
          c.fillRect(B * 0.13, H * 0.06, B * 0.2, H * 0.014);
        }
      };
    const k = buch(seite(1), seite(2), { einband: '#7a4a2c', papier: '#d9c394', dick: 0.26, mass: 0.85 });
    k.position.set(-0.2, 0, -0.2);
    k.rotation.y = 0.12;
    g.add(k);
    // Zum Vergleich: die Rolle
    const r = bildflaeche(
      1.9,
      0.72,
      700,
      (c, B, H) => {
        altern(c, B, H, 6, 2);
        for (let i = 0; i < 4; i++)
          zeilen(c, B * (0.06 + i * 0.235), H * 0.12, B * 0.2, 12, H * 0.065, '#2a1d12', 20 + i, 0.38);
      },
      (u, v) => {
        const x = (u - 0.5) * 1.9;
        return [x, 0.01 + 0.16 * Math.exp(-(((Math.abs(x) - 0.95) / 0.12) ** 2)), (0.5 - v) * 0.72];
      },
      { grund: '#d6bf8d', nu: 90, nv: 3 },
    );
    const b = new Bau();
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [s * 1.0, 0.1, -0.36],
            [s * 1.0, 0.1, 0.36],
          ],
          0.1,
          { seg: 24 },
        ),
        stoff('papyrus', { farbe: '#cdb27a', farbe2: '#a3864a' }),
      );
      b.nimm(
        rohr(
          [
            [s * 1.0, 0.1, -0.5],
            [s * 1.0, 0.1, 0.5],
          ],
          0.025,
        ),
        holz(),
      );
    }
    const rolle = new THREE.Group();
    rolle.add(r, b.fertig());
    rolle.position.set(0.35, 0, 1.25);
    rolle.rotation.y = -0.1;
    g.add(rolle);
    return { gruppe: g, blick: [0.05, 0.85, 0.85] };
  },

  schubkarre: () => {
    const b = new Bau(),
      h = holz(),
      R = 0.62;
    // Großes Rad in der Mitte trägt fast die ganze Last
    b.nimm(
      dreh(
        [
          [R - 0.09, -0.045],
          [R, -0.045],
          [R, 0.045],
          [R - 0.09, 0.045],
          [R - 0.09, -0.045],
        ],
        60,
        { knick: 0.4 },
      ),
      h,
      [0, R, 0],
      [90, 0, 0],
    );
    b.nimm(ring(R, 0.016, 60, 8), eisen(), [0, R, 0]);
    for (let i = 0; i < 12; i++) {
      const a = i * 30;
      b.nimm(
        rohr(
          [
            [0.06, 0, 0],
            [R - 0.07, 0, 0],
          ],
          0.022,
        ),
        h,
        [0, R, 0],
        [0, 0, a],
      );
    }
    b.nimm(zyl(0.09, 0.09, 0.2, 20), h, [0, R, 0], [90, 0, 0]);
    b.nimm(
      rohr(
        [
          [0, R, -0.3],
          [0, R, 0.3],
        ],
        0.03,
      ),
      eisen(),
    );
    for (const s of [-1, 1]) {
      b.nimm(
        rohr(
          [
            [1.05, 0.86, s * 0.24],
            [0, 0.76, s * 0.26],
            [-1.1, 0.78, s * 0.3],
            [-1.75, 0.92, s * 0.36],
          ],
          (t) => 0.038 - 0.008 * t,
        ),
        h,
      );
      b.nimm(
        rohr(
          [
            [0, R, s * 0.24],
            [0, 0.77, s * 0.26],
          ],
          0.04,
        ),
        h,
      );
      b.nimm(
        rohr(
          [
            [-0.85, 0.77, s * 0.29],
            [-0.92, 0.02, s * 0.34],
          ],
          0.032,
        ),
        h,
      );
      b.nimm(quader(1.7, 0.035, 0.36, 'x'), h, [0, 0.79, s * 0.46]);
      for (const x of [-0.8, 0.8])
        b.nimm(
          rohr(
            [
              [x, 0.77, s * 0.24],
              [x, 0.77, s * 0.66],
            ],
            0.026,
          ),
          h,
        );
      // Rahmen über dem Rad
      b.nimm(
        rohr(
          [
            [-0.72, 0.8, s * 0.13],
            [-0.6, 1.38, s * 0.13],
            [0.6, 1.38, s * 0.13],
            [0.72, 0.84, s * 0.13],
          ],
          0.024,
        ),
        h,
      );
      const sack = (): Geo =>
        unruhe(
          dreh(
            [
              [0, 0],
              [0.24, 0.01],
              [0.28, 0.16],
              [0.24, 0.42],
              [0.09, 0.54],
              [0.12, 0.62],
              [0, 0.6],
            ],
            26,
          ),
          0.022,
          6,
          s * 3,
        );
      for (const x of [-0.42, 0.18])
        b.nimm(
          sack(),
          stoff('gewebe', { farbe: '#cdb98d', farbe2: '#a8946a' }),
          [x, 0.8, s * 0.46],
          [0, x * 90, s * -3],
        );
      b.nimm(
        rohr(
          [
            [-0.75, 1.15, s * 0.14],
            [-0.1, 1.12, s * 0.74],
            [0.5, 1.12, s * 0.5],
            [0.6, 1.3, s * 0.13],
          ],
          0.013,
        ),
        'seil',
      );
    }
    b.nimm(
      rohr(
        [
          [-1.0, 0.78, -0.3],
          [-1.0, 0.78, 0.3],
        ],
        0.026,
      ),
      h,
    );
    return { gruppe: b.fertig(), blick: [-0.45, 0.35, 1] };
  },

  papier: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz(),
      brei = stoff('glatt', { farbe: '#e6e0cc', rau: 0.25 });
    // Bütte, Schöpfsieb mit frischem Bogen, gepresster Stapel
    for (const s of [-1, 1]) {
      b.nimm(quader(2.0, 0.7, 0.07, 'x'), h, [-0.55, 0.35, s * 0.62]);
      b.nimm(quader(0.07, 0.7, 1.24), h, [-0.55 + s * 0.98, 0.35, 0]);
    }
    b.nimm(quader(1.9, 0.02, 1.2), brei, [-0.55, 0.5, 0]);
    b.teil(
      'sieb',
      (q) => {
        for (const s of [-1, 1]) {
          q.nimm(quader(1.34, 0.06, 0.05), h, [0, 0, s * 0.45]);
          q.nimm(quader(0.05, 0.06, 0.9), h, [s * 0.65, 0, 0]);
        }
        for (let i = 0; i < 42; i++)
          q.nimm(
            rohr(
              [
                [-0.64, -0.005, -0.43 + i * 0.021],
                [0.64, -0.005, -0.43 + i * 0.021],
              ],
              0.0075,
              { seg: 4, stuecke: 1 },
            ),
            'bambus',
          );
        for (const x of [-0.4, 0, 0.4])
          q.nimm(
            rohr(
              [
                [x, -0.03, -0.44],
                [x, -0.03, 0.44],
              ],
              0.02,
            ),
            h,
          );
        q.nimm(
          tuch(
            1.1,
            0.8,
            (u, v) => [
              (u - 0.5) * 1.12 + 0.012 * Math.sin(v * 40),
              0.016 + 0.004 * Math.sin(u * 30) * Math.sin(v * 26),
              (v - 0.5) * 0.8 + 0.01 * Math.sin(u * 37),
            ],
            40,
            30,
          ),
          stoff('papier', { farbe: '#efe9d6', farbe2: '#d8ceb2', relief: 5, doppelseitig: true }),
        );
      },
      [-0.45, 0.98, 0.05],
      [16, 6, -7],
    );
    // Tropfen
    const z = zufall(4),
      tr = Array.from({ length: 26 }, () => [zwischen(z, -1.0, 0.1), zwischen(z, -0.35, 0.4), z()] as const),
      mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), brei, tr.length),
      o = new THREE.Object3D();
    mesh.frustumCulled = false;
    g.add(mesh);
    const setze = (t: number): void => {
      tr.forEach(([x, zz, p], i) => {
        const q = (t * 0.8 + p) % 1;
        o.position.set(x, 0.92 - 0.42 * q * q, zz);
        o.scale.set(1, 1 + q, 1);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    setze(0);
    for (let i = 0; i < 26; i++)
      b.nimm(
        quader(1.15, 0.011, 0.82),
        stoff('papier', { farbe: i % 2 ? '#efe7d2' : '#e2d8bd', farbe2: '#cdbf9c' }),
        [1.4 + zwischen(z, -0.012, 0.012), 0.12 + i * 0.012, 0.25 + zwischen(z, -0.012, 0.012)],
        [0, zwischen(z, -1, 1), 0],
      );
    b.nimm(quader(1.4, 0.1, 1.0, 'x'), h, [1.4, 0.06, 0.25]);
    // Rohstoff: Bast des Papiermaulbeerbaums
    for (let i = 0; i < 9; i++)
      b.nimm(
        rohr(
          [
            [0.75 + i * 0.05, 0.03 + (i % 3) * 0.03, 1.1 + i * 0.02],
            [1.4, 0.06 + (i % 3) * 0.03, 1.2 + (i % 4) * 0.05],
            [2.0 + (i % 3) * 0.06, 0.03, 1.12 + i * 0.03],
          ],
          0.035,
          { flach: 0.25 },
        ),
        stoff('stroh', { farbe: '#c7ab72', farbe2: '#93753f' }),
      );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.25, 0.55, 1], laeuft: true, takt: (_d, t) => (setze(t), true) };
  },

  seismoskop: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      br = stoff('metall', {
        farbe: '#a9874a',
        farbe2: '#4e7560',
        p: [0.32, 0, 0, 0],
        rau: 0.4,
        metall: 0.8,
      }),
      dunkel = stoff('metall', {
        farbe: '#8f7038',
        farbe2: '#4e7560',
        p: [0.3, 0, 0, 0],
        rau: 0.45,
        metall: 0.8,
      });
    // Nachbildung nach der Beschreibung: Gefäß mit gewölbtem Deckel, acht Drachen, acht Kröten
    b.nimm(
      dreh(
        [
          ...kurve(
            [
              [0, 0],
              [0.72, 0.02],
              [0.78, 0.16],
              [0.7, 0.36],
              [0.98, 0.85],
              [1.0, 1.35],
              [0.72, 1.9],
              [0.62, 2.0],
            ],
            60,
          ),
          ...kurve(
            [
              [0.68, 2.03],
              [0.6, 2.2],
              [0.32, 2.42],
              [0.1, 2.48],
              [0.12, 2.6],
              [0, 2.66],
            ],
            24,
          ),
        ],
        90,
      ),
      br,
    );
    for (const [y, r] of [
      [0.92, 1.0],
      [1.5, 0.985],
      [1.98, 0.655],
    ] as const)
      b.nimm(ring(r, 0.02, 90, 8), dunkel, [0, y, 0], [90, 0, 0]);
    for (let i = 0; i < 8; i++) {
      const w = i * 45 + 22.5,
        a = (w * Math.PI) / 180,
        p = (r: number, y: number, q = 0): V3 => [
          Math.cos(a) * r - Math.sin(a) * q,
          y,
          Math.sin(a) * r + Math.cos(a) * q,
        ];
      b.nimm(
        rohr(
          [p(0.8, 1.9), p(1.0, 1.72, 0.05), p(1.02, 1.42, -0.03), p(1.16, 1.24)],
          (t) => 0.05 + 0.05 * Math.sin(t * 2.6),
          { seg: 14 },
        ),
        dunkel,
      );
      // Drachenkopf mit offenem Maul
      b.nimm(
        rohr(
          [p(1.08, 1.3), p(1.22, 1.33), p(1.36, 1.27), p(1.5, 1.24), p(1.56, 1.3)],
          (t) => 0.12 - 0.075 * t,
          { seg: 14 },
        ),
        dunkel,
      );
      b.nimm(
        rohr([p(1.12, 1.2), p(1.24, 1.1), p(1.42, 1.07), p(1.48, 1.09)], (t) => 0.06 - 0.03 * t, { seg: 10 }),
        dunkel,
      );
      for (const s of [-1, 1]) {
        b.nimm(
          rohr(
            [p(1.16, 1.4, s * 0.05), p(1.04, 1.55, s * 0.1), p(0.98, 1.56, s * 0.15)],
            (t) => 0.024 * (1 - 0.7 * t),
          ),
          dunkel,
        );
        b.nimm(kugel(0.028), br, p(1.27, 1.4, s * 0.075));
        b.nimm(
          rohr(
            [p(1.2, 1.24, s * 0.09), p(1.12, 1.12, s * 0.15), p(1.0, 1.1, s * 0.17)],
            (t) => 0.026 * (1 - 0.8 * t),
          ),
          dunkel,
        );
      }
      // Kröte
      b.nimm(unruhe(kugel(0.17, [1.1, 0.85, 1], 24), 0.012, 9, i), dunkel, p(1.42, 0.13));
      b.nimm(
        dreh(
          [
            [0.06, 0],
            [0.12, 0.03],
            [0.09, 0.1],
            [0.06, 0.08],
          ],
          24,
        ),
        dunkel,
        p(1.36, 0.27),
        [0, 0, 0],
      );
      for (const s of [-1, 1]) {
        b.nimm(kugel(0.032), br, p(1.44, 0.29, s * 0.1));
        b.nimm(
          rohr([p(1.42, 0.12, s * 0.13), p(1.56, 0.1, s * 0.19), p(1.55, 0.01, s * 0.17)], 0.035),
          dunkel,
        );
      }
      if (i !== 1) b.nimm(kugel(0.045), 'bronzeNeu', p(1.38, 1.15));
    }
    b.nimm(zyl(1.85, 1.9, 0.06, 90), holz('#4a3a2c', '#2d231a'), [0, -0.03, 0]);
    g.add(b.fertig());
    const kg = new Bau();
    kg.nimm(kugel(0.045), 'bronzeNeu');
    const ball = kg.fertig(),
      a1 = (67.5 * Math.PI) / 180;
    g.add(ball);
    const stelle = (s: number): void => {
      const q = klemme((s - 0.4) / 0.5, 0, 1),
        r = 1.38 - 0.02 * q;
      ball.position.set(Math.cos(a1) * r, 1.15 - 0.815 * q * q, Math.sin(a1) * r);
    };
    stelle(0);
    return { gruppe: g, blick: [0.35, 0.35, 1], regler: { name: 'Erschütterung', wert: 0, stelle } };
  },

  steigbuegel: () => {
    const b = new Bau(),
      h = holz(),
      fe = stoff('metall', { farbe: '#86837c', farbe2: '#6d4a35', p: [0.35, 0, 0, 0], rau: 0.5 }),
      gold = stoff('metall', {
        farbe: '#d2a350',
        farbe2: '#4e7a62',
        p: [0.25, 0, 0, 0],
        rau: 0.36,
        metall: 0.75,
      }),
      leder = stoff('leder', { farbe: '#8a5732', farbe2: '#55331d' });
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [s * 1.25, 0, 0],
            [s * 1.2, 2.75, 0],
          ],
          0.06,
        ),
        h,
      );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [s * 1.25, 0.03, -0.42],
            [s * 1.25, 0.03, 0.42],
          ],
          0.055,
        ),
        h,
      );
    b.nimm(
      rohr(
        [
          [-1.35, 2.7, 0],
          [1.35, 2.7, 0],
        ],
        0.065,
      ),
      h,
    );
    // Früher Bügel mit langem flachem Schaft und jüngerer aus Eisen
    const riemen = (x: number, y: number): void => {
      b.nimm(
        rohr(
          [
            [x - 0.05, 2.76, 0.05],
            [x, 2.2, 0.03],
            [x, y, 0.02],
          ],
          0.06,
          { flach: 0.28 },
        ),
        leder,
      );
      b.nimm(ring(0.08, 0.05, 30, 8), leder, [x, 2.7, 0], [0, 90, 0]);
    };
    riemen(-0.55, 1.95);
    b.nimm(
      extr(
        [
          [-0.09, 0],
          [0.09, 0],
          [0.12, 0.72],
          [0.08, 0.82],
          [-0.08, 0.82],
          [-0.12, 0.72],
        ],
        0.05,
        { fase: 0.012, loecher: [rundeck(0.1, 0.04, 0.015, 0, 0.72)] },
      ),
      gold,
      [-0.55, 1.2, 0],
    );
    b.nimm(
      rohr(
        linie(
          [
            [-0.55, 1.24, 0],
            [-0.86, 1.02, 0],
            [-0.9, 0.7, 0],
            [-0.72, 0.44, 0],
            [-0.38, 0.44, 0],
            [-0.2, 0.7, 0],
            [-0.24, 1.02, 0],
          ],
          60,
          true,
        ),
        0.05,
        { zu: true, flach: 0.8 },
      ),
      gold,
    );
    for (let i = 0; i < 6; i++) b.nimm(kugel(0.018), gold, [-0.55, 1.27 + i * 0.12, 0.03]);
    riemen(0.55, 1.4);
    b.nimm(ring(0.09, 0.024, 30, 10), fe, [0.55, 1.34, 0]);
    b.nimm(
      rohr(
        [
          [0.55, 1.28, 0],
          [0.24, 1.0, 0],
          [0.18, 0.6, 0],
          [0.24, 0.46, 0],
        ],
        (t) => 0.038 + 0.02 * t,
        { flach: 0.75 },
      ),
      fe,
    );
    b.nimm(
      rohr(
        [
          [0.55, 1.28, 0],
          [0.86, 1.0, 0],
          [0.92, 0.6, 0],
          [0.86, 0.46, 0],
        ],
        (t) => 0.038 + 0.02 * t,
        { flach: 0.75 },
      ),
      fe,
    );
    b.nimm(
      extr(rundeck(0.72, 0.34, 0.15), 0.045, {
        fase: 0.012,
        loecher: [kreis(0.06, 20, -0.18, 0), kreis(0.06, 20, 0, 0), kreis(0.06, 20, 0.18, 0)],
      }),
      fe,
      [0.55, 0.45, 0],
      [90, 0, 0],
    );
    return { gruppe: b.fertig(), blick: [0.4, 0.15, 1] };
  },
  zucker: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(23),
      ton = stoff('ton', { farbe: '#b0714c', farbe2: '#7e4c33', relief: 0.8 });
    const H = 1.5,
      R = (y: number): number => 0.05 + 0.44 * Math.pow(Math.max(0, y) / H, 0.82),
      Y = 0.74;
    const profil = (d: number): P2[] =>
      Array.from({ length: 31 }, (_, i): P2 => [R((i / 30) * H) + d, (i / 30) * H]);
    // Form und Melassetopf, vorn aufgeschnitten
    b.nimm(
      dreh(
        [
          ...profil(0.055),
          [R(H) + 0.075, H + 0.02],
          [R(H) + 0.075, H + 0.1],
          [R(H) + 0.012, H + 0.1],
          ...profil(0.008).reverse(),
          [0.105, 0],
        ],
        70,
        { ...offen(118), knick: 0.7 },
      ),
      ton,
      [0, Y, 0],
    );
    const bauch: P2[] = kurve(
      [
        [0.3, 0],
        [0.4, 0.05],
        [0.47, 0.3],
        [0.4, 0.6],
        [0.24, 0.76],
        [0.25, 0.84],
      ],
      30,
    );
    b.nimm(
      dreh(
        [[0, 0], ...bauch, ...bauch.map(([r, y]): P2 => [r - 0.045, y + 0.02]).reverse(), [0, 0.045]],
        70,
        { ...offen(118), knick: 0.7 },
      ),
      ton,
    );
    // Zuckerrohr mit Knoten und Blättern
    const rohrstoff = [
        stoff('holz', { farbe: '#a7a352', farbe2: '#7c7a35', p: [0.2, 0, 0, 0], rau: 0.5 }),
        stoff('holz', { farbe: '#8c5a4d', farbe2: '#63423a', p: [0.2, 0, 0, 0], rau: 0.5 }),
      ],
      knoten = matt('#5d5130'),
      blattgruen = stoff('stroh', { farbe: '#7d9049', farbe2: '#5b6e33', doppelseitig: true });
    const halm = (x: number, zz: number, h: number, neig: number, i: number): void => {
      const n = Math.round(h / 0.27),
        p = (t: number): V3 => [x + neig * t * t * 0.7, t * h, zz - 0.12 * t];
      b.nimm(
        rohr(
          Array.from({ length: 6 }, (_, k) => p(k / 5)),
          0.062,
          { seg: 14, stuecke: 30 },
        ),
        rohrstoff[i % 2]!,
      );
      for (let k = 1; k < n; k++) {
        const q = p(k / n);
        b.nimm(ring(0.063, 0.011, 24, 8), knoten, q, [90, 0, 0]);
      }
      for (let k = 0; k < 6; k++) {
        const q = p(0.72 + k * 0.055),
          a = k * 2.5 + i,
          l = zwischen(z, 0.9, 1.25);
        b.nimm(
          tuch(
            0.09,
            l,
            (u, v) => {
              const r = v * l * 0.8,
                w = 0.045 * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)) ** 0.6;
              return [
                q[0] + Math.cos(a) * r - Math.sin(a) * (u - 0.5) * 2 * w,
                q[1] + 0.62 * v * l - 0.75 * v * v * l + Math.abs(u - 0.5) * 0.03,
                q[2] + Math.sin(a) * r + Math.cos(a) * (u - 0.5) * 2 * w,
              ];
            },
            2,
            16,
          ),
          blattgruen,
        );
      }
    };
    halm(-1.35, -0.45, 2.25, -0.35, 0);
    halm(-1.62, -0.2, 2.0, -0.5, 1);
    halm(-1.12, -0.6, 2.45, -0.1, 1);
    halm(-1.8, -0.55, 2.15, -0.75, 0);
    for (const [x, zz, a, l] of [
      [-1.35, 0.55, 12, 0.85],
      [-1.2, 0.74, -8, 0.7],
    ] as const) {
      b.nimm(zyl(0.066, 0.066, l, 22), rohrstoff[1]!, [x, 0.066, zz], [0, a, 90]);
      for (const s of [-1, 1])
        b.nimm(
          zyl(0.057, 0.057, 0.008, 22),
          stoff('holz', { farbe: '#e6dfb4', farbe2: '#cfc58c' }),
          [
            x + s * Math.cos(a * GRAD) * (l / 2 + 0.002),
            0.066,
            zz - s * Math.sin(a * GRAD) * (l / 2 + 0.002),
          ],
          [0, a, 90],
        );
    }
    // Fertiger Hut in blauem Papier, dazu Zange und Brocken
    const weiss = matt('#f3efe4', 0.7),
      papier = stoff('papier', { farbe: '#4d5f80', farbe2: '#3d4c69' }),
      X = 1.35,
      h2 = 1.32,
      r2 = (y: number): number => 0.44 * Math.pow(1 - y / h2, 0.82) + 0.02;
    b.nimm(
      dreh(
        [
          [0, 0],
          ...Array.from({ length: 26 }, (_, i): P2 => [r2((i / 26) * h2), (i / 26) * h2]),
          [0, h2 + 0.01],
        ],
        60,
      ),
      weiss,
      [X, 0, -0.25],
    );
    b.nimm(
      unruhe(
        dreh(
          Array.from({ length: 16 }, (_, i): P2 => [
            r2((i / 15) * 0.72) + 0.012 + (i > 12 ? (i - 12) * 0.008 : 0),
            (i / 15) * 0.72,
          ]),
          46,
          { knick: 0.9 },
        ),
        0.014,
        8,
      ),
      papier,
      [X, 0, -0.25],
    );
    for (const y of [0.16, 0.46])
      b.nimm(ring(r2(y) + 0.024, 0.009, 60, 8), 'seil', [X, y, -0.25], [90, 0, 0]);
    for (let i = 0; i < 9; i++)
      b.nimm(
        unruhe(
          kasten(zwischen(z, 0.07, 0.14), zwischen(z, 0.06, 0.11), zwischen(z, 0.07, 0.13), 0.012),
          0.016,
          9,
          i,
        ),
        weiss,
        [X - 0.35 + zwischen(z, -0.28, 0.5), 0.045, 0.5 + zwischen(z, -0.12, 0.22)],
        [0, z() * 180, zwischen(z, -12, 12)],
      );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [X + 0.12, 0.05, 0.86 + s * 0.01],
            [X + 0.3, 0.05, 0.84 + s * 0.13],
            [X + 0.62, 0.05, 0.74 + s * 0.12],
            [X + 0.95, 0.05, 0.64 + s * 0.05],
          ],
          (t) => 0.024 - 0.008 * t,
          { seg: 10 },
        ),
        'schmiedeeisen',
      );
    b.nimm(zyl(0.034, 0.034, 0.05, 20), 'schmiedeeisen', [X + 0.95, 0.05, 0.64]);
    g.add(b.fertig());
    // Der Hut in der Form: Die Farbe wandert mit dem Wasser
    const hut = dreh([...profil(0), [0, H]], 64, { knick: 0.9 }),
      pos = hut.getAttribute('position'),
      farben = new Float32Array(pos.count * 3),
      attr = new THREE.BufferAttribute(farben, 3);
    hut.setAttribute('color', attr);
    const koerper = new THREE.Mesh(
      hut,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
    );
    koerper.position.y = Y;
    koerper.castShadow = koerper.receiveShadow = true;
    const melasse = new THREE.Mesh(
        zyl(0.4, 0.4, 1, 50, 0).translate(0, 0.5, 0),
        stoff('glatt', { farbe: '#2e1608', rau: 0.08 }),
      ),
      kappe = new THREE.Mesh(
        unruhe(zyl(0.475, 0.485, 0.085, 60), 0.018, 6),
        stoff('lehm', { farbe: '#7a6a58', farbe2: '#594c3f', rau: 0.35 }),
      );
    melasse.position.y = 0.045;
    kappe.position.y = Y + H + 0.045;
    const tropfen = Array.from({ length: 3 }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 10, 8),
        stoff('glatt', { farbe: '#3a1c0a', rau: 0.1 }),
      );
      m.userData.t = i / 3;
      m.userData.unberuecksichtigt = true;
      return m;
    });
    g.add(koerper, melasse, kappe, ...tropfen);
    const dunkel = new THREE.Color('#6e3d1a'),
      mittel = new THREE.Color('#c08a4a'),
      hell = new THREE.Color('#f5f1e6'),
      c = new THREE.Color(),
      text = bildtext(g);
    let s0 = 0,
      pegel = 0.1;
    const stelle = (s: number): void => {
      s0 = s;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          zz = pos.getZ(i),
          d = 1 - y / H + 0.03 * Math.sin(x * 17 + zz * 11) + 0.02 * Math.sin(y * 31 + x * 23),
          f = klemme((s * 0.94 - d) / 0.3 + 0.5, 0, 1);
        if (f < 0.5) c.lerpColors(dunkel, mittel, f * 2);
        else c.lerpColors(mittel, hell, f * 2 - 1);
        farben.set([c.r, c.g, c.b], i * 3);
      }
      attr.needsUpdate = true;
      pegel = 0.07 + 0.42 * s;
      melasse.scale.y = pegel;
      // Der Topf ist bauchig: Der Spiegel folgt seiner Wand
      const r =
        bauch.reduce(
          (a, [q, y]) => (Math.abs(y - pegel) < Math.abs(a[1] - pegel) ? [q, y] : a),
          bauch[0]!,
        )[0] - 0.05;
      melasse.scale.x = melasse.scale.z = Math.max(0.5, r / 0.4);
      kappe.visible = s > 0.04;
      text(
        s <= 0.04
          ? 'Frisch gegossen: Kristalle und Melasse sind noch gemischt'
          : s < 0.9
            ? 'Nasser Ton obenauf. Sein Wasser sickert durch und nimmt die Melasse mit'
            : 'Nach Wochen: oben weiß, an der Spitze noch braun',
      );
    };
    stelle(0.55);
    return {
      gruppe: g,
      blick: [0.1, 0.3, 1],
      naehe: 0.92,
      laeuft: true,
      takt: (_d, t) => {
        for (const m of tropfen) {
          const q = (t * 0.55 + (m.userData.t as number)) % 1;
          m.visible = s0 > 0.04 && s0 < 0.97;
          m.position.set(0, Y - 0.01 - (Y - pegel - 0.05) * q * q, 0);
        }
        return true;
      },
      regler: { name: 'Auswaschen', wert: 0.55, stelle },
      hinweis:
        'Form und Topf sind aufgeschnitten. In der Siederei dauerte das Auswaschen mehrere Wochen, der Ton wurde dabei erneuert.',
    };
  },
  kummet: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      dunkel = stoff('leder', { farbe: '#6b4227', farbe2: '#3f2615' }),
      hell = stoff('leder', { farbe: '#b07a45', farbe2: '#7a5029' }),
      h = holz('#a07a4e', '#6a4c2e');
    pferdekoerper(b);
    const halfter = (q: V3, r: number, w: number, fl: number): void =>
      void b.nimm(ring(r, 0.012, 30, 8), dunkel, q, [90, 0, w], [1, fl, 1]);
    halfter([1.27, 1.65, 0], 0.108, -44, 0.86);
    halfter([1.03, 1.88, 0], 0.15, -14, 0.76);
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [1.03, 1.95, s * 0.1],
            [1.17, 1.76, s * 0.105],
            [1.3, 1.6, s * 0.09],
          ],
          0.01,
        ),
        dunkel,
      );
    g.add(b.fertig());
    /** Geschlossener Riemen um den Körper: Mitte, erste Halbachse, Breite nach z */
    const oval = (m: V3, a: V3, bz: number, n = 40, ei = 0): V3[] =>
      Array.from({ length: n }, (_, i): V3 => {
        const t = (i / n) * 2 * Math.PI,
          c = Math.cos(t),
          s = Math.sin(t) * bz * (1 + ei * c);
        return [m[0] + a[0] * c, m[1] + a[1] * c, m[2] + a[2] * c + s];
      });
    const riemen = (q: Bau, m: V3, a: V3, bz: number, breit = 3.4): void =>
      void q.nimm(rohr(oval(m, a, bz), 0.013, { zu: true, stuecke: 80, seg: 10, flach: breit }), hell);
    /** Joch über dem Tier; links hängt es an der Deichsel */
    const joch = (q: Bau, x: number, y: number): void =>
      void q.nimm(
        rohr(
          linie(
            [
              [x, y + 0.02, -0.8],
              [x, y + 0.05, -0.55],
              [x, y + 0.045, -0.28],
              [x, y, 0],
              [x, y + 0.045, 0.24],
              [x, y + 0.12, 0.38],
            ],
            40,
          ),
          (t) => 0.036 - 0.01 * Math.abs(t - 0.5),
          { stuecke: 60, seg: 14 },
        ),
        h,
      );
    const pfeile: Pfeil[][] = [[], [], []],
      arten: THREE.Group[] = [];
    const zeig = (i: number, ort: V3, richtung: V3, lang = 0.34): void => {
      const p = new Pfeil('#f3f5f3', 0.017);
      p.setze(ort, richtung, lang);
      p.traverse((x) => (x.userData.unberuecksichtigt = true));
      g.add(p);
      pfeile[i]!.push(p);
    };
    // 1910: Riemen um den Hals, am Joch über dem Widerrist befestigt
    arten.push(
      teil(g, (q) => {
        riemen(q, [0.63, 1.385, 0], [0.172, -0.17, 0], 0.158, 2.6);
        riemen(q, [0.3, 1.12, 0], [-0.06, -0.375, 0], 0.315);
        joch(q, 0.44, 1.585);
        q.nimm(
          rohr(
            [
              [0.62, 1.6, -0.62],
              [-0.4, 1.35, -0.62],
              [-1.9, 0.86, -0.62],
            ],
            0.036,
          ),
          h,
        );
      }),
    );
    zeig(0, [1.1, 0.92, 0], [-0.7, 0.71, 0]);
    // Rom: Joch auf dem Rücken, Band vor der Brust
    arten.push(
      teil(g, (q) => {
        riemen(q, [0.06, 1.1, 0], [0, -0.355, 0], 0.325);
        joch(q, 0.06, 1.49);
        q.nimm(
          rohr(
            [
              [0.06, 1.25, -0.335],
              [0.4, 1.17, -0.335],
              [0.66, 1.12, -0.25],
              [0.775, 1.1, 0],
              [0.66, 1.12, 0.25],
              [0.4, 1.17, 0.335],
              [0.06, 1.25, 0.335],
            ],
            0.014,
            { stuecke: 80, seg: 10, flach: 4 },
          ),
          hell,
        );
        for (const s of [-1, 1])
          q.nimm(
            rohr(
              [
                [0.42, 1.18, s * 0.335],
                [0.38, 1.36, s * 0.24],
                [0.34, 1.5, 0],
              ],
              0.012,
              { flach: 2.4 },
            ),
            hell,
          );
        q.nimm(
          rohr(
            [
              [0.2, 1.52, -0.62],
              [-0.6, 1.3, -0.62],
              [-1.9, 0.86, -0.62],
            ],
            0.036,
          ),
          h,
        );
      }),
    );
    zeig(1, [1.2, 1.1, 0], [-1, 0, 0]);
    // Kummet: gepolsterter Ring, zwei Hölzer, Zugstränge, Ortscheit
    arten.push(
      teil(g, (q) => {
        const m: V3 = [0.55, 1.2, 0],
          a: V3 = [0.232, -0.375, 0],
          ringort = oval(m, a, 0.262, 60, 0.2);
        q.nimm(
          rohr(ringort, (t) => 0.052 + 0.036 * (0.5 + 0.5 * Math.cos(2 * Math.PI * t)), {
            zu: true,
            stuecke: 120,
            seg: 20,
          }),
          dunkel,
        );
        for (const s of [-1, 1]) {
          const p = (t: number, aus: number): V3 => {
            const w = t * 2 * Math.PI,
              c = Math.cos(w),
              si = Math.sin(w) * (0.262 + aus) * (1 + 0.2 * c);
            return [
              m[0] + a[0] * c * (1 + aus * 1.6) + 0.035,
              m[1] + a[1] * c * (1 + aus * 1.6) + 0.022,
              s * si,
            ];
          };
          const holzform = [
              p(0.03, 0.055),
              p(0.12, 0.06),
              p(0.2, 0.06),
              p(0.3, 0.052),
              p(0.4, 0.045),
              p(0.47, 0.05),
            ],
            ende = holzform[5]!;
          q.nimm(
            rohr(
              [...holzform, [ende[0] - 0.09, ende[1] + 0.13, ende[2] + s * 0.035]],
              (t) => 0.03 - 0.008 * Math.abs(t - 0.4),
              { seg: 12, stuecke: 60 },
            ),
            h,
          );
          q.nimm(kugel(0.035), 'messing', [ende[0] - 0.1, ende[1] + 0.155, ende[2] + s * 0.04]);
          const haken = p(0.17, 0.095);
          q.nimm(ring(0.04, 0.012, 24, 8), 'eisen', haken, [0, 90, 0]);
          q.nimm(
            strang([haken, [0.05, 1.0, s * 0.385], [-0.6, 0.9, s * 0.37], [-1.32, 0.76, s * 0.34]], 0.02, {
              gang: 0.13,
            }),
            'seil',
          );
          q.nimm(
            rohr(
              [
                [-0.02, 0.985, s * 0.385],
                [-0.02, 1.2, s * 0.335],
                [-0.02, 1.37, s * 0.2],
                [-0.02, 1.435, 0],
              ],
              0.012,
              { flach: 3 },
            ),
            hell,
          );
        }
        q.nimm(
          rohr(
            [
              [-1.34, 0.76, -0.44],
              [-1.38, 0.76, 0],
              [-1.34, 0.76, 0.44],
            ],
            (t) => 0.026 + 0.014 * Math.sin(Math.PI * t),
          ),
          h,
        );
        for (let i = 0; i < 5; i++)
          q.nimm(
            ring(0.045, 0.012, 20, 8),
            'eisen',
            [-1.45 - i * 0.068, 0.755 - i * 0.012, 0],
            [i % 2 ? 0 : 90, 0, 0],
            [1.25, 1, 1],
          );
      }),
    );
    for (const s of [-1, 1]) zeig(2, [1.08, 0.98, s * 0.3], [-1, 0.12, 0], 0.3);
    const text = bildtext(g),
      T = [
        'Nachbau von 1910: Der Riemen liegt am Hals und drückt auf die Luftröhre',
        'Rom: Das Band liegt tief auf der Brust, das Joch auf dem Rücken',
        'Kummet: Die Last verteilt sich auf beide Schultern',
      ],
      stelle = (s: number): void => {
        const k = Math.round(s * 2);
        arten.forEach((o, i) => (o.visible = i === k));
        pfeile.forEach((l, i) => l.forEach((p) => (p.visible = i === k)));
        text(T[k]!);
      };
    stelle(1);
    return {
      gruppe: g,
      blick: [0.62, 0.2, 1],
      regler: { name: 'Geschirr', wert: 1, stelle },
      hinweis:
        'Die Pfeile zeigen, wo das Geschirr drückt. Ein Joch lag über zwei Pferden, das zweite ist hier weggelassen.',
    };
  },
  platin: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(12),
      weich = (a: number, c: number, x: number): number => {
        const t = klemme((x - a) / (c - a));
        return t * t * (3 - 2 * t);
      },
      kohle = stoff('stein', { farbe: '#262321', farbe2: '#141211', farbe3: '#393532', relief: 1.2 }),
      MX = -0.62;
    // Herdstein mit Holzkohle ringsum
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [1.18, 0],
            [1.26, 0.1],
            [1.2, 0.26],
            [1.04, 0.3],
            [0, 0.3],
          ],
          64,
        ),
        0.035,
        2.6,
        3,
      ),
      stoff('stein', { farbe: '#77716a', farbe2: '#5c5751', farbe3: '#857f77', relief: 0.8 }),
      [MX, 0, 0],
    );
    const brocken: V3[] = [];
    for (let i = 0; i < 64; i++) {
      const w = (i / 64) * Math.PI * 2 + zwischen(z, -0.05, 0.05),
        r = zwischen(z, 0.92, 1.12);
      brocken.push([MX + Math.cos(w) * r, 0.33 + zwischen(z, 0, 0.1), Math.sin(w) * r]);
    }
    const stueck = unruhe(kasten(0.17, 0.1, 0.12, 0.02), 0.02, 9, 2);
    g.add(streu(stueck, kohle, brocken, { seed: 5, neigung: 1.2, mass: [0.7, 1.25], schatten: true }));
    const glueht = streu(
      stueck.clone(),
      stoff('glut', { p: [0.85, 2.4, 0, 0], skala: 3 }),
      brocken.filter((_, i) => i % 3 === 0),
      { seed: 5, neigung: 1.2, mass: [0.85, 1.3] },
    );
    g.add(glueht);
    const feuer = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const w = i * 1.257 + 0.4,
        f = flamme(0.34, 0.12, 4, i + 2);
      f.position.set(MX + Math.cos(w) * 0.98, 0.36, Math.sin(w) * 0.98);
      feuer.add(f);
    }
    g.add(feuer);
    // Fertiger Nasenschmuck, halb Gold, halb Platin
    const gold = stoff('metall', {
        farbe: '#d9a441',
        farbe2: '#b07d2a',
        p: [0.1, 0, 0, 0],
        rau: 0.26,
        metall: 0.95,
      }),
      hell = stoff('metall', {
        farbe: '#b9b7b0',
        farbe2: '#8f8d86',
        p: [0.1, 0, 0, 0],
        rau: 0.3,
        metall: 0.95,
      });
    const RX = 1.45,
      RY = 0.86;
    for (const s of [-1, 1]) {
      const p: V3[] = [];
      for (let i = 0; i <= 20; i++) {
        // Von der Mitte unten bis kurz vor die Öffnung oben
        const w = -Math.PI / 2 + s * (i / 20) * 2.86;
        p.push([RX + Math.cos(w) * 0.4, RY + Math.sin(w) * 0.4, 0]);
      }
      b.nimm(
        rohr(p, (t) => 0.105 * (1 - t) ** 0.75 + 0.022, { seg: 26, stuecke: 70 }),
        s < 0 ? gold : hell,
      );
    }
    b.nimm(
      kasten(0.62, 0.3, 0.46, 0.03),
      stoff('stein', { farbe: '#3a4045', farbe2: '#2f3438', farbe3: '#454c51' }),
      [RX, 0.15, 0],
    );
    b.nimm(
      quader(0.3, 0.06, 0.07),
      stoff('stein', { farbe: '#3a4045', farbe2: '#2f3438', farbe3: '#454c51' }),
      [RX, 0.325, 0.1],
    );
    b.nimm(
      quader(0.3, 0.06, 0.07),
      stoff('stein', { farbe: '#3a4045', farbe2: '#2f3438', farbe3: '#454c51' }),
      [RX, 0.325, -0.1],
    );
    g.add(b.fertig());
    // Werkstück: Körner in einem Klumpen, der zum Blech wird
    const GOLD = new THREE.Color('#e0a93e'),
      PLATIN = new THREE.Color('#a9a8a3'),
      ENDE = new THREE.Color('#d6d0c0'),
      matG = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.78, roughness: 0.34 }),
      matP = new THREE.MeshStandardMaterial({ color: PLATIN, metalness: 0.78, roughness: 0.4 }),
      klumpen = new THREE.Mesh(unruhe(kugel(1, [1, 1, 1], 44), 0.05, 3.2, 7), matG);
    klumpen.castShadow = klumpen.receiveShadow = true;
    const KORN = 150,
      STAUB = 130,
      koerner = new THREE.InstancedMesh(
        unruhe(kugel(0.062, [1.15, 0.8, 0.95], 10), 0.012, 20, 3),
        matP,
        KORN,
      ),
      staub = new THREE.InstancedMesh(kugel(0.024, [1.3, 0.5, 1], 7), matG, STAUB);
    for (const m of [koerner, staub]) {
      m.castShadow = true;
      m.frustumCulled = false;
    }
    g.add(klumpen, koerner, staub);
    // Orte in einer flachen Halbkugel, gleichmäßig verteilt
    const ort = Array.from({ length: KORN + STAUB }, (_, i) => {
      const n = i < KORN ? i / KORN : (i - KORN) / STAUB,
        r = Math.sqrt(n) * 0.97,
        w = i * 2.39996;
      return {
        x: Math.cos(w) * r,
        y: Math.sqrt(Math.max(0, 1 - r * r)) * (i < KORN ? zwischen(z, 0.55, 1) : zwischen(z, 0.7, 1.08)),
        z: Math.sin(w) * r,
        d: [z() * 6, z() * 6, z() * 6] as V3,
        m: zwischen(z, 0.7, 1.25),
      };
    });
    const hammer = new THREE.Mesh(
      unruhe(kugel(0.3, [1.25, 0.85, 1], 30), 0.03, 3, 9),
      stoff('stein', { farbe: '#63686a', farbe2: '#4b5052', farbe3: '#74797b' }),
    );
    hammer.castShadow = true;
    g.add(hammer);
    const o = new THREE.Object3D(),
      text = bildtext(g);
    const stelle = (s: number): void => {
      const schmilzt = weich(0.16, 0.4, s),
        flach = weich(0.5, 0.95, s),
        eins = weich(0.6, 0.96, s),
        heiss =
          weich(0.12, 0.26, s) * (1 - weich(0.5, 0.6, s)) +
          0.45 * Math.max(0, Math.sin((s - 0.55) * 42)) * weich(0.6, 0.66, s) * (1 - weich(0.88, 0.93, s)),
        roh = 1 - weich(0.42, 0.58, s),
        R = 0.56 + 0.2 * flach,
        H = 0.31 * (1 - flach) + 0.024;
      klumpen.visible = schmilzt > 0.01;
      klumpen.scale.set(
        R * (0.72 + 0.27 * schmilzt),
        H * (0.35 + 0.6 * schmilzt),
        R * (0.72 + 0.27 * schmilzt),
      );
      klumpen.position.set(MX, 0.305, 0);
      matG.color.copy(GOLD).lerp(ENDE, eins);
      matP.color.copy(PLATIN).lerp(ENDE, eins);
      matG.emissive.set('#ff5a14').multiplyScalar(heiss * 0.55);
      matP.emissive.set('#e03c08').multiplyScalar(heiss * 0.2);
      ort.forEach((p, i) => {
        const korn = i < KORN,
          m = korn ? koerner : staub;
        o.position.set(
          MX + p.x * R * (1 - 0.06 * flach),
          0.31 + p.y * H * (korn ? 1 : 1.06),
          p.z * R * (1 - 0.06 * flach),
        );
        o.rotation.set(p.d[0] * roh, p.d[1], p.d[2] * roh);
        // Körner sinken ins Gold und werden mit dem Blech breit geschlagen
        const q = korn ? p.m * (1.2 - 0.3 * schmilzt) : p.m * 1.2 * (1 - schmilzt);
        o.scale.set(
          q * (1 + 0.5 * flach),
          q * (1 - 0.9 * flach) * (1 - 0.35 * schmilzt),
          q * (1 + 0.5 * flach),
        );
        o.updateMatrix();
        m.setMatrixAt(korn ? i : i - KORN, o.matrix);
      });
      koerner.instanceMatrix.needsUpdate = staub.instanceMatrix.needsUpdate = true;
      koerner.visible = eins < 0.99;
      staub.visible = schmilzt < 0.99;
      feuer.visible = glueht.visible = heiss > 0.08;
      hammer.visible = s > 0.52 && s < 0.97;
      hammer.position.set(MX + 0.12, 0.305 + H + 0.62, 0.05);
      text(
        s < 0.14
          ? 'Platinkörner aus dem Fluss, gemischt mit Goldstaub'
          : s < 0.5
            ? 'Das Gold schmilzt und umschließt die Körner'
            : s < 0.95
              ? 'Hämmern und Glühen im Wechsel, viele Male'
              : 'Ein helles Blech, in dem kein Korn mehr zu sehen ist',
      );
    };
    stelle(0.44);
    return {
      gruppe: g,
      blick: [0.25, 0.85, 1],
      regler: { name: 'Vom Korn zum Blech', wert: 0.44, stelle },
      takt: (_dt, t, s) => {
        if (s > 0.52 && s < 0.97) {
          const h = 0.31 * (1 - weich(0.5, 0.95, s)) + 0.024,
            w = (t * 1.5) % 1;
          hammer.position.y = 0.305 + h + 0.24 + 0.5 * Math.abs(Math.sin(Math.PI * w)) ** 0.8;
          hammer.position.x = MX + 0.3 * Math.cos(Math.floor(t * 1.5) * 2.4) * weich(0.5, 0.95, s);
          hammer.position.z = 0.3 * Math.sin(Math.floor(t * 1.5) * 2.4) * weich(0.5, 0.95, s);
        }
        return true;
      },
      laeuft: true,
      hinweis: 'Stark vergrößert und auf wenige Schritte verkürzt. Rechts ein Nasenring aus Gold und Platin.',
    };
  },
};
export default exponate;
