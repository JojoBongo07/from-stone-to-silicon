import * as THREE from 'three';
import { klemme } from '../core/zahlen.ts';
import { zahl } from '../core/time.ts';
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
  rundeck,
  strang,
  tuch,
  unruhe,
  zahnrad,
  zyl,
  type P2,
  type V3,
} from '../three/kit.ts';
import { flamme } from '../three/natur.ts';
import { stoff } from '../three/stoff.ts';
import { holz, klar, messing } from './stoffe.ts';
import { altern, bogen, buch, liegend, schirm, schrift, zeilen, type Maler } from './teile.ts';
import type { Exponatbau } from './index.ts';

const quecksilber = () => stoff('metall', { farbe: '#c4c9cc', rau: 0.12, metall: 0.85 });
const G = Math.PI / 180;

const exponate: Record<string, Exponatbau> = {
  fernrohr: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      W = 14,
      leder = stoff('leder', { farbe: '#7a4a30', farbe2: '#4c2c1c' });
    // Galileis Bauform: Sammellinse vorn, Zerstreuungslinse am Auge; vorn aufgeschnitten
    b.teil(
      'rohr',
      (q) => {
        for (const [x0, x1, r, st] of [
          [-1.35, 0.95, 0.15, leder],
          [0.95, 1.4, 0.175, holz()],
          [-1.7, -1.3, 0.115, stoff('papier', { farbe: '#d8c49a', farbe2: '#b39c6d' })],
        ] as const)
          q.nimm(
            dreh(
              [
                [r - 0.02, x0],
                [r, x0],
                [r, x1],
                [r - 0.02, x1],
                [r - 0.02, x0],
              ],
              50,
              { von: 2.5, bis: 6.75, knick: 0.4 },
            ),
            st,
            [0, 0, 0],
            [0, 0, -90],
          );
        for (const x of [-1.3, 0.93, 1.38])
          q.nimm(ring(x > 0 ? 0.178 : 0.153, 0.012, 50, 8), messing(), [x, 0, 0], [0, 90, 0]);
        q.nimm(kugel(0.15, [0.16, 1, 1], 34), klar('#cfe6ea', 0.5), [1.3, 0, 0]);
        q.nimm(
          dreh(
            [
              [0, -0.012],
              [0.095, -0.04],
              [0.095, 0.04],
              [0, 0.012],
            ],
            34,
          ),
          klar('#cfe6ea', 0.55),
          [-1.58, 0, 0],
          [0, 0, 90],
        );
        const strahl = new THREE.MeshBasicMaterial({ color: '#f0cf87', transparent: true, opacity: 0.75 });
        for (const y of [-0.11, -0.055, 0, 0.055, 0.11]) {
          q.nimm(
            rohr(
              [
                [2.3, y, 0],
                [1.3, y, 0],
              ],
              0.006,
              { seg: 6, stuecke: 1 },
            ),
            strahl,
          );
          q.nimm(
            rohr(
              [
                [1.3, y, 0],
                [-1.58, y * 0.12, 0],
              ],
              0.006,
              { seg: 6, stuecke: 1 },
            ),
            strahl,
          );
          q.nimm(
            rohr(
              [
                [-1.58, y * 0.12, 0],
                [-2.1, y * 0.12, 0],
              ],
              0.006,
              { seg: 6, stuecke: 1 },
            ),
            strahl,
          );
        }
      },
      [0, 1.35, 0],
      [0, 0, W],
    );
    b.nimm(
      rohr(
        [
          [0, 0.72, 0],
          [0, 1.18, 0],
        ],
        0.05,
      ),
      holz(),
    );
    b.nimm(kasten(0.34, 0.09, 0.34, 0.02), holz(), [0, 1.18, 0], [0, 0, W]);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.4;
      b.nimm(
        rohr(
          [
            [0, 0.78, 0],
            [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62],
          ],
          0.035,
        ),
        holz(),
      );
    }
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.09, 0.02],
          [0.09, 0.14],
          [0, 0.16],
        ],
        24,
      ),
      messing(),
      [0, 0.7, 0],
    );
    g.add(b.fertig());
    // Notizblatt: Jupiter und vier Punkte, Nacht für Nacht verschoben
    const n = bogen(
      1.35,
      0.95,
      800,
      (c, B, H) => {
        altern(c, B, H, 6, 1.6);
        c.fillStyle = c.strokeStyle = '#3a2a1a';
        const lage = [
          [-3, -1.6, 1.4],
          [1.1, 2.0, 3.4],
          [-2.6, -1.2],
          [-1.5, 1.8, 2.6, 4.1],
          [-3.6, -2.4, 1.5, 3.1],
        ];
        lage.forEach((l, i) => {
          const y = H * (0.17 + i * 0.165);
          c.lineWidth = B * 0.007;
          c.beginPath();
          c.arc(B * 0.52, y, B * 0.024, 0, 7);
          c.stroke();
          for (const x of l) {
            c.save();
            c.translate(B * (0.52 + x * 0.078), y);
            for (let k = 0; k < 3; k++) {
              c.rotate(Math.PI / 3);
              c.beginPath();
              c.moveTo(-B * 0.016, 0);
              c.lineTo(B * 0.016, 0);
              c.stroke();
            }
            c.restore();
          }
          c.font = `italic 600 ${H * 0.085}px 'Literata Variable', serif`;
          c.fillText(String(7 + i), B * 0.06, y + H * 0.02);
        });
      },
      { grund: '#e4d5b0', seed: 5 },
    );
    n.position.set(-0.95, 0.01, 0.85);
    n.rotation.y = 0.24;
    g.add(n);
    return { gruppe: g, blick: [0.05, 0.3, 1] };
  },

  logarithmen: () => {
    const g = new THREE.Group(),
      L = 3.0,
      elf = '#efe7d3',
      b = new Bau(),
      h = holz('#a8763f', '#6e4a24');
    for (const s of [-1, 1]) b.nimm(kasten(L + 0.4, 0.14, 0.34, 0.015), h, [0, 0.07, s * 0.34]);
    b.nimm(quader(L + 0.4, 0.05, 1.0), h, [0, 0.025, 0]);
    for (const x of [-1, 1])
      b.nimm(kasten(0.07, 0.16, 1.04, 0.015), messing(), [x * (L / 2 + 0.17), 0.08, 0]);
    g.add(b.fertig());
    const skala =
      (oben: boolean, name: string): Maler =>
      (c, B, H) => {
        c.fillStyle = elf;
        c.fillRect(0, 0, B, H);
        c.fillStyle = c.strokeStyle = '#1c1815';
        const X = (v: number): number => B * (0.05 + 0.9 * Math.log10(v)),
          y0 = oben ? 0 : H,
          r = oben ? 1 : -1;
        const strich = (v: number, l: number, w: number): void => {
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(X(v), y0);
          c.lineTo(X(v), y0 + r * H * l);
          c.stroke();
        };
        for (let i = 100; i <= 200; i++) strich(i / 100, i % 10 ? (i % 5 ? 0.2 : 0.3) : 0.42, i % 10 ? 2 : 3);
        for (let i = 100; i <= 200; i += 1) {
          const v = 2 + (i - 100) * 0.03;
          if (v <= 5) strich(Math.round(v * 20) / 20, Math.round(v * 20) % 10 ? 0.24 : 0.42, 2);
        }
        for (let i = 50; i <= 100; i++) strich(i / 10, i % 10 ? 0.26 : 0.42, i % 10 ? 2 : 3);
        schrift(c, H * 0.4, 600);
        c.textAlign = 'center';
        c.textBaseline = oben ? 'bottom' : 'top';
        for (let i = 1; i <= 10; i++) c.fillText(String(i === 10 ? 1 : i), X(i), oben ? H * 0.99 : H * 0.03);
        c.textAlign = 'left';
        schrift(c, H * 0.3, 500);
        c.fillText(name, B * 0.008, oben ? H * 0.95 : H * 0.06);
      };
    const W = (L / 0.9) * 1.0,
      oben = schirm(W, 0.26, 2600, { rau: 0.5 }),
      unten = schirm(W, 0.26, 2600, { rau: 0.5 });
    unten.male(skala(true, 'D'));
    oben.male(skala(false, 'C'));
    g.add(liegend(unten.mesh, [0, 0.143, 0.31]));
    const z = new Bau();
    z.nimm(kasten(L + 0.36, 0.1, 0.33, 0.01), holz('#c39a5f', '#8f6a38'), [0, 0, 0]);
    const zunge = z.fertig();
    zunge.position.y = 0.092;
    zunge.add(liegend(oben.mesh, [0, 0.052, 0.036]));
    g.add(zunge);
    const l = new Bau();
    for (const s of [-1, 1]) l.nimm(kasten(0.42, 0.05, 0.06, 0.012), messing(), [0, 0.18, s * 0.53]);
    l.nimm(quader(0.4, 0.015, 1.04), klar('#e6f0ee', 0.22), [0, 0.185, 0]);
    l.nimm(quader(0.008, 0.004, 1.0), stoff('glatt', { farbe: '#a8321f' }), [0, 0.176, 0]);
    const laeufer = l.fertig();
    g.add(laeufer);
    const text = schirm(2.6, 0.4, 1100, { durchsichtig: true });
    g.add(liegend(text.mesh, [0, 0.006, 1.0]));
    const stelle = (s: number): void => {
      const a = 1 + Math.round(s * 23) / 10,
        d = Math.log10(a) * L;
      zunge.position.x = d;
      laeufer.position.x = -L / 2 + (Math.log10(a) + Math.log10(3)) * L;
      text.male((c, B, H) => {
        c.fillStyle = '#e4e8e5';
        schrift(c, H * 0.62);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(`${zahl(a, 1)} × 3 = ${zahl(a * 3, 1)}`, B / 2, H / 2);
      });
    };
    stelle(0.435);
    return {
      gruppe: g,
      blick: [0, 1, 0.62],
      naehe: 0.92,
      regler: { name: 'Zunge schieben', wert: 0.435, stelle },
      hinweis:
        'Die 1 der Zunge steht über der ersten Zahl. Unter der 3 der Zunge, am roten Strich, liest man unten das Ergebnis ab.',
    };
  },

  rechenmaschine: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      n = 6,
      x0 = -1.5,
      dx = 0.6;
    b.nimm(
      kasten(3.95, 0.42, 1.7, 0.03),
      stoff('metall', { farbe: '#c99f56', farbe2: '#8f6c38', p: [0.2, 0, 0, 0], rau: 0.4, metall: 0.7 }),
      [0, 0.21, 0],
    );
    for (const s of [-1, 1])
      for (const q of [-1, 1]) b.nimm(kugel(0.035, [1, 0.5, 1]), m, [s * 1.88, 0.425, q * 0.76]);
    const raeder: THREE.Group[] = [],
      fenster = schirm(3.6, 0.34, 1400, { grund: '#cfa75e', metall: 0.4, rau: 0.5 });
    for (let i = 0; i < n; i++) {
      const x = x0 + i * dx;
      b.nimm(
        dreh(
          [
            [0.19, 0],
            [0.27, 0],
            [0.27, 0.05],
            [0.19, 0.05],
            [0.19, 0],
          ],
          50,
          { knick: 0.4 },
        ),
        stoff('metall', { farbe: '#b8bcbe', rau: 0.35, metall: 0.72 }),
        [x, 0.42, 0.28],
      );
      const q = new Bau();
      for (let k = 0; k < 10; k++)
        q.nimm(
          rohr(
            [
              [0.03, 0, 0],
              [0.19, 0, 0],
            ],
            0.012,
          ),
          m,
          [0, 0, 0],
          [0, k * 36, 0],
        );
      q.nimm(zyl(0.05, 0.05, 0.05, 20), m);
      const o = q.fertig();
      o.position.set(x, 0.445, 0.28);
      raeder.push(o);
      g.add(o);
      b.nimm(
        rohr(
          [
            [x + 0.1, 0.47, 0.62],
            [x + 0.15, 0.48, 0.52],
            [x + 0.17, 0.46, 0.43],
          ],
          (t) => 0.018 * (1 - t * 0.7),
        ),
        m,
      );
    }
    const ringe = schirm(3.6, 0.8, 1600, { durchsichtig: true });
    ringe.male((c, B, H) => {
      c.fillStyle = '#2a1e10';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.075, 600);
      const k = B / 3.6;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 10; j++) {
          const a = (54 + j * 36) * G;
          c.fillText(
            String(j),
            (1.8 + x0 + i * dx) * k + Math.cos(a) * 0.232 * k,
            H * 0.5 + Math.sin(a) * 0.232 * k,
          );
        }
    });
    g.add(b.fertig(), liegend(ringe.mesh, [0, 0.474, 0.28]), liegend(fenster.mesh, [0, 0.424, -0.42]));
    const stelle = (s: number): void => {
      const w = 999985 + s * 30,
        z = Math.floor(w + 1e-6),
        rest = klemme((w - z - 0.55) / 0.45, 0, 1);
      const d = Array.from({ length: n }, (_, i) => Math.floor(z / 10 ** (n - 1 - i)) % 10);
      const lauf = d.map((_, i) => (d.slice(i + 1).every((q) => q === 9) ? rest : 0));
      raeder.forEach((o, i) => {
        o.rotation.y = -((d[i]! + lauf[i]!) * 36) * G;
      });
      fenster.male((c, B, H) => {
        const k = B / 3.6;
        for (let i = 0; i < n; i++) {
          const x = (1.8 + x0 + i * dx) * k;
          c.save();
          c.beginPath();
          c.rect(x - 0.13 * k, H * 0.12, 0.26 * k, H * 0.76);
          c.clip();
          c.fillStyle = '#f1e8d2';
          c.fillRect(x - 0.13 * k, 0, 0.26 * k, H);
          c.fillStyle = '#1a1512';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          schrift(c, H * 0.62, 600);
          c.fillText(String(d[i]!), x, H * (0.54 + lauf[i]! * 0.8));
          c.fillText(String((d[i]! + 1) % 10), x, H * (0.54 - 0.8 + lauf[i]! * 0.8));
          c.restore();
          c.strokeStyle = '#6a4d22';
          c.lineWidth = 3;
          c.strokeRect(x - 0.13 * k, H * 0.12, 0.26 * k, H * 0.76);
        }
      });
    };
    stelle(0.478);
    return {
      gruppe: g,
      blick: [0, 0.95, 0.8],
      regler: { name: 'Weiterzählen', wert: 0.478, stelle },
      hinweis: 'Von 999 999 auf 000 000: Jedes Rad muss das nächste mitnehmen.',
    };
  },

  vakuum: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hg = quecksilber(),
      S = 1.52;
    // 76 Zentimeter Quecksilber, wie schräg das Rohr auch steht
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.3, 0],
            [0.42, 0.1],
            [0.44, 0.24],
          ],
          20,
        ),
        0.03,
        50,
      ),
      stoff('ton', { farbe: '#9a6a48', farbe2: '#6e4730', p: [0, 0, 0, 0] }),
      [-0.75, 0, 0],
    );
    b.nimm(zyl(0.395, 0.38, 0.12, 50), hg, [-0.75, 0.115, 0]);
    b.nimm(kasten(0.9, 0.07, 0.4, 0.02), holz(), [-0.75, 0.035, -0.42]);
    b.nimm(kasten(0.13, 2.3, 0.04, 0.01), holz(), [-0.75, 1.2, -0.36]);
    g.add(b.fertig());
    const mass = schirm(0.4, 2.0, 200, { durchsichtig: true });
    mass.male((c, B, H) => {
      c.strokeStyle = c.fillStyle = '#e4e8e5';
      schrift(c, B * 0.24);
      c.textBaseline = 'middle';
      for (let i = 0; i <= 10; i++) {
        const y = H - ((i * 0.2 * H) / 2.0) * 1;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, klemme(y, 1, H - 1));
        c.lineTo(B * 0.22, klemme(y, 1, H - 1));
        c.stroke();
        if (i % 2 === 0 && i) c.fillText(`${i * 10}`, B * 0.32, Math.max(y, B * 0.14));
      }
    });
    mass.mesh.position.set(-0.42, 1.175, -0.33);
    g.add(mass.mesh);
    const linie_ = new Bau();
    linie_.nimm(quader(1.5, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: '#e8b45c' }), [
      -0.45,
      0.175 + S,
      0.0,
    ]);
    g.add(linie_.fertig());
    const rohr_ = new THREE.Group(),
      q = new Bau();
    q.nimm(
      dreh(
        [
          [0.05, 0],
          [0.062, 0],
          [0.062, 1.96],
          [0.04, 2.0],
          [0, 2.01],
          [0, 1.995],
          [0.03, 1.985],
          [0.05, 1.95],
        ],
        30,
      ),
      klar('#dcebe8', 0.3),
    );
    rohr_.add(q.fertig());
    const saeule = new THREE.Mesh(zyl(0.05, 0.05, 1, 28), hg);
    rohr_.add(saeule);
    rohr_.position.set(-0.75, 0.1, 0);
    g.add(rohr_);
    // Magdeburger Halbkugeln
    const hk = new Bau(),
      cu = stoff('metall', {
        farbe: '#c07c4e',
        farbe2: '#7a4630',
        p: [0.15, 0, 0, 0],
        rau: 0.36,
        metall: 0.72,
      });
    for (const s of [-1, 1]) {
      hk.nimm(
        dreh(
          [
            [0.0, 0.42],
            [0.2, 0.37],
            [0.36, 0.22],
            [0.42, 0.02],
            [0.47, 0.02],
            [0.47, 0],
            [0.4, 0],
          ],
          50,
          { knick: 0.4 },
        ),
        cu,
        [0, 0, 0],
        [0, 0, s > 0 ? -90 : 90],
      );
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.78;
        hk.nimm(
          ring(0.07, 0.016, 24, 8),
          stoff('guss', { farbe: '#4b4f53' }),
          [s * 0.24, Math.sin(a) * 0.38, Math.cos(a) * 0.38],
          [a / G, 90, 0],
        );
      }
      hk.nimm(
        strang(
          [
            [s * 0.42, 0, 0],
            [s * 0.75, 0.02, 0],
            [s * 1.0, -0.08, 0],
          ],
          0.03,
          { litzen: 3, gang: 0.09 },
        ),
        'seil',
      );
      hk.nimm(ring(0.07, 0.02, 24, 8), stoff('guss', { farbe: '#4b4f53' }), [s * 0.45, 0, 0]);
    }
    hk.nimm(
      dreh(
        [
          [0, 0],
          [0.035, 0],
          [0.035, 0.12],
          [0.06, 0.14],
          [0.06, 0.18],
          [0, 0.18],
        ],
        18,
      ),
      messing(),
      [0.1, 0.4, 0.05],
    );
    const hb = hk.fertig();
    hb.position.set(1.15, 0.52, 0.25);
    g.add(hb);
    const st = new Bau();
    st.nimm(kasten(0.62, 0.09, 0.5, 0.02), holz(), [1.15, 0.045, 0.25]);
    st.nimm(
      extr(
        [
          [-0.3, 0],
          [0.3, 0],
          [0.24, 0.2],
          [0.12, 0.09],
          [-0.12, 0.09],
          [-0.24, 0.2],
        ],
        0.34,
        { fase: 0.01 },
      ),
      holz(),
      [1.15, 0.08, 0.25],
    );
    g.add(st.fertig());
    const stelle = (s: number): void => {
      const w = s * 48 * G,
        l = Math.min(1.94, (S + 0.075) / Math.cos(w));
      rohr_.rotation.z = -w;
      saeule.scale.set(1, l, 1);
      saeule.position.y = l / 2;
    };
    stelle(0.35);
    return { gruppe: g, blick: [0.1, 0.18, 1], regler: { name: 'Rohr neigen', wert: 0.35, stelle } };
  },

  thermometer: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      brett = (x: number, br: number, h: number, st: THREE.Material): void =>
        void b.nimm(extr(rundeck(br, h, br * 0.3), 0.06, { fase: 0.012 }), st, [x, h / 2 + 0.12, -0.09]);
    // Zwei ungleiche Geräte, geeicht an denselben Fixpunkten
    brett(-0.55, 0.62, 2.7, holz('#a87a48', '#6f4c2a'));
    brett(0.55, 0.5, 2.7, stoff('glatt', { farbe: '#e6e0cf', rau: 0.6 }));
    b.nimm(kasten(2.1, 0.12, 0.55, 0.03), holz('#5d4330', '#38281b'), [0, 0.06, -0.05]);
    const y0 = 0.98,
      y1 = 2.28;
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.13, 0.02],
            [0.18, 0.16],
            [0.13, 0.29],
            [0.035, 0.36],
            [0.03, 2.3],
          ],
          60,
        ),
        0.012,
        34,
      ),
      klar(),
      [-0.55, 0.32, 0.06],
    );
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.07, 0.02],
            [0.085, 0.14],
            [0.065, 0.27],
            [0.02, 0.33],
            [0.018, 2.26],
          ],
          60,
        ),
        0.01,
        34,
      ),
      klar(),
      [0.55, 0.38, 0.04],
    );
    const rot = stoff('glatt', { farbe: '#b3321f', rau: 0.15 }),
      hg = quecksilber();
    b.nimm(kugel(0.155, [1, 1, 1], 30), rot, [-0.55, 0.48, 0.06]);
    b.nimm(kugel(0.072, [1, 1.75, 1], 26), hg, [0.55, 0.53, 0.04]);
    g.add(b.fertig());
    const s1 = new THREE.Mesh(zyl(0.017, 0.017, 1, 16), rot),
      s2 = new THREE.Mesh(zyl(0.0095, 0.0095, 1, 14), hg);
    g.add(s1, s2);
    const skala = (x: number, br: number, links: [string, (c: number) => string], farbe: string): void => {
      const t = schirm(br, 1.9, 420, { durchsichtig: true });
      t.male((c, B, H) => {
        const Y = (gr: number): number => H * (1 - (y0 - 0.72 + ((y1 - y0) * gr) / 100) / 1.9);
        c.strokeStyle = c.fillStyle = farbe;
        c.textBaseline = 'middle';
        for (let gr = -10; gr <= 105; gr += 1) {
          const l = gr % 10 ? (gr % 5 ? 0.05 : 0.08) : 0.13;
          c.lineWidth = gr % 10 ? 1.5 : 3;
          for (const q of [-1, 1]) {
            c.beginPath();
            c.moveTo(B * (0.5 + q * 0.09), Y(gr));
            c.lineTo(B * (0.5 + q * (0.09 + l)), Y(gr));
            c.stroke();
          }
          if (gr % 20 === 0) {
            schrift(c, B * 0.115);
            c.textAlign = 'left';
            c.fillText(String(gr), B * 0.74, Y(gr));
            c.textAlign = 'right';
            c.fillText(links[1](gr), B * 0.26, Y(gr));
          }
        }
        schrift(c, B * 0.12, 600);
        c.textAlign = 'center';
        c.fillText(links[0], B * 0.18, H * 0.05);
        c.fillText('°C', B * 0.82, H * 0.05);
      });
      t.mesh.position.set(x, 0.72 + 0.95, -0.054);
      g.add(t.mesh);
    };
    skala(-0.55, 0.6, ['°F', (c) => String(c * 1.8 + 32)], '#2a1c10');
    skala(0.55, 0.49, ['°F', (c) => String(c * 1.8 + 32)], '#1c1f22');
    // Eis und siedendes Wasser geben die festen Punkte
    const k = new Bau(),
      z = zufall(4);
    k.nimm(
      gefaess(
        [
          [0, 0],
          [0.27, 0],
          [0.3, 0.42],
        ],
        0.02,
        40,
      ),
      klar('#d6e6e2', 0.28),
      [-1.35, 0, 0.45],
    );
    k.nimm(
      zyl(0.275, 0.255, 0.28, 40),
      stoff('glas', { farbe: '#9fc4cc', deckkraft: 0.4 }),
      [-1.35, 0.16, 0.45],
    );
    for (let i = 0; i < 9; i++)
      k.nimm(
        unruhe(kasten(0.13, 0.12, 0.12, 0.02), 0.01, 9, i),
        stoff('glatt', { farbe: '#e4f1f4', rau: 0.08 }),
        [-1.35 + zwischen(z, -0.13, 0.13), 0.2 + i * 0.022, 0.45 + zwischen(z, -0.13, 0.13)],
        [z() * 60, z() * 90, 0],
      );
    k.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.22, 0.01],
            [0.29, 0.14],
            [0.27, 0.32],
          ],
          20,
        ),
        0.018,
        40,
      ),
      stoff('metall', { farbe: '#c07c4e', farbe2: '#7a4630', p: [0.15, 0, 0, 0], rau: 0.36, metall: 0.72 }),
      [1.35, 0.3, 0.45],
    );
    k.nimm(
      zyl(0.25, 0.25, 0.02, 40),
      stoff('wasser', { farbe: '#8fb5bb', farbe2: '#5f8c94', relief: 2.5 }),
      [1.35, 0.54, 0.45],
    );
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      k.nimm(
        rohr(
          [
            [1.35 + Math.cos(a) * 0.2, 0.32, 0.45 + Math.sin(a) * 0.2],
            [1.35 + Math.cos(a) * 0.27, 0, 0.45 + Math.sin(a) * 0.27],
          ],
          0.018,
        ),
        stoff('guss', { farbe: '#4b4f53' }),
      );
    }
    k.dazu(flamme(0.24, 0.09, 3, 5), [1.35, 0.03, 0.45]);
    g.add(k.fertig());
    const stelle = (s: number): void => {
      const y = y0 + (y1 - y0) * (s * 1.1 - 0.05);
      s1.scale.set(1, y - 0.6, 1);
      s1.position.set(-0.55, (y + 0.6) / 2, 0.06);
      s2.scale.set(1, y - 0.62, 1);
      s2.position.set(0.55, (y + 0.62) / 2, 0.04);
    };
    stelle(0.38);
    return {
      gruppe: g,
      blick: [0.05, 0.15, 1],
      laeuft: true,
      takt: () => true,
      regler: { name: 'Temperatur', wert: 0.38, stelle },
    };
  },

  pendeluhr: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      st = stoff('metall', { farbe: '#a7abad', rau: 0.3, metall: 0.75 }),
      Y = 2.35,
      L = 1.75;
    // Werk mit Ankerhemmung, Zifferblatt durchbrochen
    b.nimm(kasten(1.3, 0.1, 0.5, 0.02), holz('#5d4330', '#38281b'), [0, 0.05, 0]);
    b.nimm(kasten(0.9, 2.9, 0.06, 0.02), holz('#7a5638', '#4a3220'), [0, 1.52, -0.22]);
    b.nimm(kasten(0.95, 0.06, 0.42, 0.015), holz('#5d4330', '#38281b'), [0, 1.98, -0.02]);
    b.nimm(
      dreh(
        [
          [0.5, -0.02],
          [0.72, -0.02],
          [0.72, 0.02],
          [0.5, 0.02],
          [0.5, -0.02],
        ],
        90,
        { knick: 0.4 },
      ),
      m,
      [0, Y, 0.3],
      [90, 0, 0],
    );
    for (const [x, y] of [
      [0.42, 0.42],
      [-0.42, 0.42],
      [0.42, -0.36],
      [-0.42, -0.36],
    ] as const)
      b.nimm(
        rohr(
          [
            [x, Y + y, -0.2],
            [x, Y + y, 0.29],
          ],
          0.02,
        ),
        m,
      );
    const zb = schirm(1.44, 1.44, 900, { durchsichtig: true });
    zb.male((c, B) => {
      c.translate(B / 2, B / 2);
      c.fillStyle = c.strokeStyle = '#1f160c';
      ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
        c.save();
        c.rotate(i * 30 * G);
        schrift(c, B * 0.062, 600);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(t, 0, -B * 0.405);
        c.restore();
      });
      for (let i = 0; i < 60; i++) {
        const a = i * 6 * G;
        c.lineWidth = i % 5 ? 2 : 4;
        c.beginPath();
        c.moveTo(Math.sin(a) * B * 0.465, -Math.cos(a) * B * 0.465);
        c.lineTo(Math.sin(a) * B * 0.49, -Math.cos(a) * B * 0.49);
        c.stroke();
      }
    });
    zb.mesh.position.set(0, Y, 0.323);
    g.add(b.fertig(), zb.mesh);
    const dreher = (x: number, y: number, z: number, f: (q: Bau) => void): THREE.Group => {
      const q = new Bau();
      f(q);
      const o = q.fertig();
      o.position.set(x, y, z);
      g.add(o);
      return o;
    };
    // Steigrad mit 30 spitzen Zähnen
    const zahn: P2[] = [];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * 6.2832;
      zahn.push(
        [Math.cos(a) * 0.27, Math.sin(a) * 0.27],
        [Math.cos(a + 0.03) * 0.33, Math.sin(a + 0.03) * 0.33],
        [Math.cos(a + 0.045) * 0.33, Math.sin(a + 0.045) * 0.33],
        [Math.cos(a + 0.13) * 0.27, Math.sin(a + 0.13) * 0.27],
      );
    }
    const loch = (r0: number, r1: number, n: number): P2[][] =>
      Array.from({ length: n }, (_, i) => {
        const p: P2[] = [],
          w = 6.2832 / n;
        for (let k = 0; k <= 6; k++) {
          const a = i * w + 0.12 + (k / 6) * (w - 0.24);
          p.push([Math.cos(a) * r1, Math.sin(a) * r1]);
        }
        for (let k = 6; k >= 0; k--) {
          const a = i * w + 0.24 + (k / 6) * (w - 0.48);
          p.push([Math.cos(a) * r0, Math.sin(a) * r0]);
        }
        return p;
      });
    const steig = dreher(0, Y, 0.02, (q) => {
      q.nimm(extr(zahn, 0.035, { loecher: loch(0.07, 0.22, 4) }), m);
      q.nimm(
        rohr(
          [
            [0, 0, -0.2],
            [0, 0, 0.36],
          ],
          0.018,
        ),
        st,
      );
    });
    const klein = dreher(-0.02, Y - 0.02, -0.1, (q) => {
      q.nimm(extr(zahnrad(48, 0.45, 0.03, 0.6), 0.03, { loecher: loch(0.09, 0.37, 5) }), m);
    });
    const anker = dreher(0, Y + 0.43, 0.02, (q) => {
      q.nimm(
        extr(
          [
            [-0.3, -0.24],
            [-0.265, -0.13],
            [-0.14, 0.02],
            [0, 0.06],
            [0.14, 0.02],
            [0.265, -0.13],
            [0.3, -0.24],
            [0.235, -0.17],
            [0.12, -0.05],
            [0, -0.03],
            [-0.12, -0.05],
            [-0.235, -0.17],
          ],
          0.05,
          { fase: 0.006 },
        ),
        st,
      );
      q.nimm(
        rohr(
          [
            [0, 0, -0.2],
            [0, 0, 0.12],
          ],
          0.018,
        ),
        st,
      );
    });
    const pendel = dreher(0, Y + 0.43, -0.13, (q) => {
      q.nimm(
        rohr(
          [
            [0, 0, 0],
            [0, -L, 0],
          ],
          0.012,
        ),
        st,
      );
      q.nimm(kugel(0.2, [1, 1, 0.32], 40), m, [0, -L, 0]);
      q.nimm(zyl(0.03, 0.03, 0.05, 16), st, [0, -L - 0.23, 0]);
    });
    const zeiger = (l: number, r: number, z: number): THREE.Group =>
      dreher(0, Y, z, (q) => {
        q.nimm(
          extr(
            [
              [-r, -0.08],
              [r, -0.08],
              [r * 0.7, l * 0.7],
              [r * 1.7, l * 0.78],
              [0, l],
              [-r * 1.7, l * 0.78],
              [-r * 0.7, l * 0.7],
            ],
            0.01,
          ),
          stoff('glatt', { farbe: '#1f2a3a', rau: 0.25 }),
        );
      });
    const st_ = zeiger(0.42, 0.02, 0.35),
      mi = zeiger(0.62, 0.016, 0.37),
      se = zeiger(0.66, 0.005, 0.385);
    const setze = (t: number): void => {
      const w = Math.sin(t * Math.PI) * 0.09,
        tick = Math.floor(t + 0.5),
        q = klemme((t + 0.5 - tick) / 0.14, 0, 1),
        k = tick - 1 + q;
      pendel.rotation.z = w;
      anker.rotation.z = w * 1.4;
      steig.rotation.z = -(k * Math.PI) / 30;
      klein.rotation.z = (k * Math.PI) / 240;
      se.rotation.z = -(k * Math.PI) / 30;
      const zeit = 36520 + k;
      mi.rotation.z = -(zeit / 3600) * 6.2832;
      st_.rotation.z = -(zeit / 43200) * 6.2832;
    };
    setze(0.3);
    return { gruppe: g, blick: [0.3, 0.1, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.3), true) };
  },

  mikroskop: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      st = stoff('metall', { farbe: '#a7abad', rau: 0.35, metall: 0.72 });
    // Leeuwenhoeks Gerät: zwei Plättchen, dazwischen eine Glasperle, davor die Nadel
    b.teil(
      'geraet',
      (q) => {
        q.nimm(
          extr(
            [
              [-0.34, 0],
              [0.34, 0],
              [0.36, 0.9],
              [0.3, 1.3],
              [0.14, 1.48],
              [-0.14, 1.48],
              [-0.3, 1.3],
              [-0.36, 0.9],
            ],
            0.035,
            { fase: 0.008, loecher: [kreis(0.05, 24, 0, 1.02)] },
          ),
          m,
          [0, 0, 0.03],
        );
        q.nimm(
          extr(
            [
              [-0.34, 0],
              [0.34, 0],
              [0.36, 0.9],
              [0.3, 1.3],
              [0.14, 1.48],
              [-0.14, 1.48],
              [-0.3, 1.3],
              [-0.36, 0.9],
            ],
            0.035,
            { fase: 0.008, loecher: [kreis(0.05, 24, 0, 1.02)] },
          ),
          m,
          [0, 0, -0.01],
        );
        for (const [x, y] of [
          [-0.26, 0.12],
          [0.26, 0.12],
          [-0.27, 0.85],
          [0.27, 0.85],
          [-0.17, 1.33],
          [0.17, 1.33],
        ] as const)
          q.nimm(kugel(0.028, [1, 1, 0.5]), m, [x, y, 0.055]);
        q.nimm(
          kugel(0.052, [1, 1, 1], 26),
          stoff('glas', { farbe: '#d5eef2', deckkraft: 0.75 }),
          [0, 1.02, 0.01],
        );
        q.nimm(kasten(0.24, 0.05, 0.3, 0.01), m, [0, 0.16, 0.18]);
        q.nimm(
          rohr(
            [
              [0, -0.42, 0.26],
              [0, 0.72, 0.2],
            ],
            0.032,
          ),
          st,
        );
        for (let i = 0; i < 24; i++)
          q.nimm(ring(0.034, 0.007, 18, 6), st, [0, -0.36 + i * 0.043, 0.257 - i * 0.0023], [90, 0, 0]);
        q.nimm(
          dreh(
            [
              [0, -0.03],
              [0.1, -0.03],
              [0.1, 0.03],
              [0, 0.03],
            ],
            24,
          ),
          m,
          [0, -0.44, 0.26],
        );
        q.nimm(kasten(0.2, 0.18, 0.17, 0.01), m, [0, 0.8, 0.16]);
        q.nimm(
          rohr(
            [
              [0, 0.86, 0.17],
              [0, 1.02, 0.15],
            ],
            (t) => 0.022 * (1 - t) + 0.003,
          ),
          st,
        );
        q.nimm(
          rohr(
            [
              [0.1, 0.8, 0.16],
              [0.34, 0.8, 0.18],
            ],
            0.02,
          ),
          st,
        );
        q.nimm(
          dreh(
            [
              [0, -0.02],
              [0.06, -0.02],
              [0.06, 0.02],
              [0, 0.02],
            ],
            20,
          ),
          m,
          [0.36, 0.8, 0.18],
          [0, 0, 90],
        );
      },
      [-0.95, 0.52, 0],
      [0, -28, 0],
    );
    b.nimm(kasten(0.95, 0.09, 0.6, 0.03), holz('#5d4330', '#38281b'), [-0.95, 0.045, 0.1]);
    b.nimm(
      rohr(
        [
          [-0.95, 0.05, -0.12],
          [-0.95, 0.56, -0.05],
        ],
        0.03,
      ),
      m,
    );
    b.nimm(ring(0.86, 0.045, 80, 12), m, [0.95, 1.05, -0.1]);
    b.nimm(
      rohr(
        [
          [0.95, 0.08, -0.1],
          [0.95, 0.2, -0.1],
        ],
        0.05,
      ),
      m,
    );
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.36, 0],
          [0.3, 0.05],
          [0.08, 0.09],
          [0, 0.09],
        ],
        40,
      ),
      m,
      [0.95, 0, -0.1],
    );
    g.add(b.fertig());
    // Der Blick hindurch: ein Tropfen Teichwasser
    const s = schirm(1.7, 1.7, 560, { durchsichtig: true, leuchtet: 0.35 }),
      z = zufall(11);
    const wesen = Array.from({ length: 26 }, (_, i) => ({
      a: z() * 6.28,
      r: Math.sqrt(z()) * 0.4,
      v: zwischen(z, 0.15, 0.6) * (z() < 0.5 ? -1 : 1),
      g: zwischen(z, 0.7, 1.3),
      art: i % 5,
      p: z() * 6,
    }));
    const male = (t: number): void =>
      s.male((c, B) => {
        c.save();
        c.beginPath();
        c.arc(B / 2, B / 2, B * 0.49, 0, 7);
        c.clip();
        const gr = c.createRadialGradient(B * 0.5, B * 0.5, B * 0.1, B * 0.5, B * 0.5, B * 0.5);
        gr.addColorStop(0, '#dfe6cf');
        gr.addColorStop(0.85, '#b9c4a2');
        gr.addColorStop(1, '#5d6650');
        c.fillStyle = gr;
        c.fillRect(0, 0, B, B);
        c.lineCap = 'round';
        for (const w of wesen) {
          const a = w.a + t * w.v * 0.25,
            x = B * (0.5 + Math.cos(a) * w.r + 0.02 * Math.sin(t * 2 + w.p)),
            y = B * (0.5 + Math.sin(a) * w.r + 0.02 * Math.cos(t * 1.7 + w.p)),
            k = B * 0.03 * w.g;
          c.save();
          c.translate(x, y);
          c.rotate(a + (w.v > 0 ? 1.57 : -1.57));
          c.strokeStyle = '#3d4a2e';
          c.fillStyle = 'rgba(86,112,58,.55)';
          c.lineWidth = B * 0.004;
          if (w.art === 0) {
            c.beginPath();
            c.ellipse(0, 0, k * 1.7, k * 0.8, 0, 0, 7);
            c.fill();
            c.stroke();
            for (let i = 0; i < 16; i++) {
              const q = (i / 16) * 6.283,
                o = 0.25 * Math.sin(t * 14 + i);
              c.beginPath();
              c.moveTo(Math.cos(q) * k * 1.7, Math.sin(q) * k * 0.8);
              c.lineTo(Math.cos(q + o) * k * 2.05, Math.sin(q + o) * k * 1.15);
              c.stroke();
            }
            c.fillStyle = 'rgba(40,54,26,.7)';
            c.beginPath();
            c.arc(-k * 0.3, 0, k * 0.28, 0, 7);
            c.fill();
          } else if (w.art === 1) {
            c.lineWidth = k * 0.42;
            c.strokeStyle = 'rgba(70,92,50,.85)';
            c.beginPath();
            for (let i = 0; i <= 14; i++) c.lineTo((i - 7) * k * 0.28, Math.sin(i * 0.9 + t * 9) * k * 0.34);
            c.stroke();
          } else if (w.art === 2) {
            c.lineWidth = k * 0.5;
            c.strokeStyle = 'rgba(82,98,60,.9)';
            c.beginPath();
            c.moveTo(-k * 0.6, 0);
            c.lineTo(k * 0.6, 0);
            c.stroke();
          } else if (w.art === 3) {
            for (let i = 0; i < 5; i++) {
              c.beginPath();
              c.arc((i - 2) * k * 0.62, Math.sin(i) * k * 0.2, k * 0.33, 0, 7);
              c.fill();
              c.stroke();
            }
          } else {
            c.beginPath();
            c.arc(0, 0, k * 0.7, 0, 7);
            c.fill();
            c.stroke();
            c.lineWidth = B * 0.003;
            c.beginPath();
            for (let i = 0; i <= 12; i++)
              c.lineTo(-k * 0.7 - i * k * 0.16, Math.sin(i * 0.8 - t * 12) * k * 0.2);
            c.stroke();
          }
          c.restore();
        }
        c.restore();
      });
    male(0);
    s.mesh.position.set(0.95, 1.05, -0.1);
    g.add(s.mesh);
    let seit = 0;
    return {
      gruppe: g,
      blick: [0.12, 0.15, 1],
      laeuft: true,
      takt: (dt, t) => {
        seit += dt;
        if (seit > 0.06) {
          seit = 0;
          male(t);
        }
        return true;
      },
      hinweis:
        'Links das Gerät, in Wirklichkeit kaum fünf Zentimeter hoch. Rechts, was man darin sah, nach heutiger Kenntnis gezeichnet.',
    };
  },

  zeitschrift: () => {
    const g = new THREE.Group(),
      b = new Bau();
    const titel: Maler = (c, B, H) => {
      altern(c, B, H, 4, 1.4);
      c.fillStyle = '#231a12';
      c.textAlign = 'center';
      const z = (t: string, y: number, px: number, w = 500, k = ''): void => {
        c.font = `${k} ${w} ${H * px}px 'Literata Variable', serif`;
        c.fillText(t, B / 2, H * y);
      };
      z('PHILOSOPHICAL', 0.13, 0.058, 700);
      z('TRANSACTIONS:', 0.195, 0.05, 600);
      z('GIVING SOME', 0.255, 0.026);
      z('ACCOMPT', 0.31, 0.044, 600);
      z('OF THE PRESENT', 0.35, 0.022);
      z('Undertakings, Studies, and Labours', 0.4, 0.029, 400, 'italic');
      z('OF THE', 0.438, 0.02);
      z('INGENIOUS', 0.488, 0.044, 600);
      z('IN MANY', 0.524, 0.02);
      z('CONSIDERABLE PARTS', 0.562, 0.03);
      z('OF THE', 0.597, 0.02);
      z('WORLD', 0.655, 0.058, 700);
      c.strokeStyle = '#231a12';
      for (const y of [0.685, 0.79]) {
        c.lineWidth = H * 0.003;
        c.beginPath();
        c.moveTo(B * 0.12, H * y);
        c.lineTo(B * 0.88, H * y);
        c.stroke();
      }
      z('Vol. I.', 0.725, 0.034, 400, 'italic');
      z('For Anno 1665, and 1666.', 0.768, 0.03, 400, 'italic');
    };
    const innen: Maler = (c, B, H) => {
      altern(c, B, H, 9, 1.2);
      zeilen(c, B * 0.13, H * 0.09, B * 0.72, 27, H * 0.031, '#2a2018', 12, 0.36);
    };
    const h = buch(innen, titel, { einband: '#6b4a33', papier: '#e6dabb', dick: 0.1, mass: 1.05 });
    h.position.set(0.1, 0, 0);
    h.rotation.y = -0.1;
    g.add(h);
    // Briefe aus vielen Städten, Tinte und Feder
    for (const [i, [x, zz, w]] of (
      [
        [-1.75, -0.35, 22],
        [-1.6, 0.25, -14],
        [-1.95, 0.75, 34],
        [1.95, -0.55, -20],
      ] as const
    ).entries()) {
      b.nimm(
        kasten(0.72, 0.025, 0.46, 0.008),
        stoff('papier', { farbe: ['#dccba2', '#e6dabb', '#d3bf93', '#e0d2ae'][i]!, farbe2: '#c2ad7f' }),
        [x, 0.02 + i * 0.006, zz],
        [0, w, 0],
      );
      b.nimm(
        unruhe(zyl(0.07, 0.075, 0.025, 22), 0.008, 20, i),
        stoff('glatt', { farbe: '#8e2a1e', rau: 0.3 }),
        [x, 0.045 + i * 0.006, zz],
      );
    }
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.17, 0],
            [0.2, 0.1],
            [0.13, 0.2],
            [0.07, 0.22],
            [0.085, 0.27],
          ],
          26,
        ),
        0.018,
        40,
      ),
      stoff('glatt', { farbe: '#4b5a55', rau: 0.2 }),
      [1.75, 0, 0.35],
    );
    b.nimm(
      rohr(
        [
          [1.75, 0.06, 0.35],
          [1.92, 0.62, 0.22],
          [2.2, 1.15, 0.0],
        ],
        0.012,
      ),
      stoff('glatt', { farbe: '#e9e2cf' }),
    );
    b.nimm(
      tuch(
        1,
        1,
        (u, v) => {
          const t = 0.35 + 0.65 * u,
            x = 1.75 + 0.17 * t * 2 * (1 - t) + t * t * 0.45,
            y = 0.06 + 1.12 * t - 0.02 * t * t,
            z = 0.35 - 0.1 * t - 0.25 * t * t,
            br = 0.13 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05)) ** 0.7;
          return [
            x + (v - 0.5) * br * 1.7,
            y - (v - 0.5) * br * 0.8,
            z + 0.02 * Math.sin(u * 60) * (v - 0.5),
          ];
        },
        50,
        8,
      ),
      stoff('glatt', { farbe: '#efeadb', rau: 0.9, doppelseitig: true }),
    );
    g.add(b.fertig());
    return { gruppe: g, blick: [0.05, 1, 0.75] };
  },

  infinitesimal: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      W = 2.6,
      H = 1.9,
      f = (x: number): number => x * x;
    b.nimm(kasten(W + 0.5, 0.08, 0.75, 0.02), holz('#5d4330', '#38281b'), [0, 0.04, 0]);
    b.nimm(quader(W + 0.3, H + 0.35, 0.03), stoff('glatt', { farbe: '#39434a', rau: 0.9 }), [
      0,
      H / 2 + 0.2,
      -0.24,
    ]);
    b.nimm(
      rohr(
        Array.from({ length: 40 }, (_, i) => {
          const x = i / 39;
          return [(x - 0.5) * W, 0.08 + f(x) * H, 0.16] as V3;
        }),
        0.017,
      ),
      messing(),
    );
    g.add(b.fertig());
    const N = 80,
      m = new THREE.InstancedMesh(
        kasten(1, 1, 0.3, 0.006),
        stoff('holz', { farbe: '#c99a5c', farbe2: '#93673a' }),
        N,
      ),
      o = new THREE.Object3D(),
      text = schirm(1.75, 0.5, 900, { durchsichtig: true });
    m.castShadow = true;
    m.frustumCulled = false;
    text.mesh.position.set(-0.42, 1.72, -0.22);
    g.add(m, text.mesh);
    const stelle = (s: number): void => {
      const n = Math.round(3 * (N / 3) ** s),
        d = 1 / n;
      let summe = 0;
      for (let i = 0; i < N; i++) {
        const h = f((i + 1) * d);
        if (i < n) summe += h * d;
        o.position.set(((i + 0.5) * d - 0.5) * W, 0.08 + (h * H) / 2, 0);
        o.scale.set(d * W * 0.97, Math.max(0.002, h * H), i < n ? 1 : 0);
        if (i >= n) {
          o.position.set(0, 0.1, 0);
          o.scale.set(0, 0, 0);
        }
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
      text.male((c, _b, Hh) => {
        c.fillStyle = '#e4e8e5';
        schrift(c, Hh * 0.34);
        c.textBaseline = 'middle';
        c.fillText(`${n} Streifen`, 0, Hh * 0.26);
        schrift(c, Hh * 0.34);
        c.fillText(`Fläche ${zahl(summe, 4)}`, 0, Hh * 0.7);
      });
    };
    stelle(0.4);
    return {
      gruppe: g,
      blick: [0.25, 0.18, 1],
      regler: { name: 'Streifen teilen', wert: 0.4, stelle },
      hinweis:
        'Unter der Kurve x² liegt genau ein Drittel. Je schmaler die Streifen, desto näher kommt ihre Summe an 0,3333.',
    };
  },

  gravitation: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      R = 1;
    // Newtons Berg: dieselbe Kanone, immer schneller
    b.nimm(
      unruhe(kugel(R, [1, 1, 1], 90), 0.018, 5),
      stoff('stein', { farbe: '#6f8a86', farbe2: '#a59a74', farbe3: '#4d6a6e', relief: 0.35, skala: 0.7 }),
    );
    b.nimm(
      unruhe(
        dreh(
          [
            [0.24, -0.06],
            [0.11, 0.12],
            [0.045, 0.24],
            [0, 0.25],
          ],
          40,
        ),
        0.02,
        9,
      ),
      stoff('stein', { farbe: '#8d8069', farbe2: '#6a5f4c', relief: 0.8 }),
      [0, R - 0.01, 0],
    );
    b.nimm(
      dreh(
        [
          [0.02, 0],
          [0.024, 0.02],
          [0.018, 0.1],
          [0.022, 0.115],
          [0.012, 0.115],
          [0.012, 0.02],
        ],
        18,
      ),
      stoff('guss', { farbe: '#33373a' }),
      [-0.02, R + 0.265, 0],
      [0, 0, -90],
    );
    g.add(b.fertig());
    const h0 = R + 0.265,
      bahn = (v: number): V3[] => {
        const p: V3[] = [],
          mu = h0;
        let x = 0.09,
          y = h0,
          vx = v,
          vy = 0;
        const dt = 0.012;
        for (let i = 0; i < 2600; i++) {
          const r = Math.hypot(x, y);
          if (r < R + 0.004) {
            p.push([x, y, 0]);
            break;
          }
          if (i % 5 === 0) p.push([x, y, 0]);
          const a = -mu / r ** 3;
          vx += a * x * dt;
          vy += a * y * dt;
          x += vx * dt;
          y += vy * dt;
          if (r > 3.3 || (i > 60 && x > -0.05 && x < 0.1 && y > 0 && Math.abs(r - h0) < 0.06)) {
            p.push([x, y, 0]);
            break;
          }
        }
        return p;
      };
    // Alte Bahnen bleiben als dünne Spuren stehen
    const farbe = (c: string, d: number): THREE.MeshBasicMaterial =>
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: d });
    for (const v of [0.35, 0.55, 0.72, 0.86])
      g.add(new THREE.Mesh(rohr(bahn(v), 0.0055, { seg: 6, stuecke: 160 }), farbe('#c9bfa2', 0.55)));
    const neu = new THREE.Mesh(new THREE.BufferGeometry(), farbe('#f0b45c', 1)),
      kg = new THREE.Mesh(kugel(0.035, [1, 1, 1], 18), stoff('glatt', { farbe: '#2b2e31', rau: 0.4 }));
    g.add(neu, kg);
    let weg: V3[] = [];
    const stelle = (s: number): void => {
      weg = bahn(0.25 + s * 1.05);
      neu.geometry.dispose();
      neu.geometry = rohr(weg, 0.012, { seg: 8, stuecke: Math.min(400, weg.length * 2) });
    };
    stelle(0.72);
    const setze = (t: number): void => {
      const n = weg.length;
      kg.position.set(...weg[Math.min(n - 1, Math.floor((t * 26) % (n + 18)))]!);
    };
    setze(1);
    return {
      gruppe: g,
      blick: [0.15, 0.2, 1],
      schwebt: true,
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Schneller abfeuern', wert: 0.72, stelle },
    };
  },

  binaer: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#8f6238', '#5a3c20'),
      n = 8,
      dx = 0.42,
      X = (i: number): number => (i - 3.5) * dx;
    // Leibniz dachte an Kugeln: Kugel heißt eins, leeres Loch heißt null
    b.nimm(
      extr(
        [
          [-1.85, -0.42],
          [1.85, -0.42],
          [1.85, 0.42],
          [-1.85, 0.42],
        ],
        0.16,
        { fase: 0.02, loecher: Array.from({ length: n }, (_, i) => kreis(0.13, 30, X(i), 0.08)) },
      ),
      h,
      [0, 0.16, 0],
      [-90, 0, 0],
    );
    b.nimm(quader(3.6, 0.03, 0.78), stoff('gewebe', { farbe: '#33454a', farbe2: '#22302f' }), [0, 0.09, 0]);
    for (let i = 0; i < n; i++) b.nimm(ring(0.135, 0.014, 36, 8), messing(), [X(i), 0.24, -0.08], [90, 0, 0]);
    b.nimm(kasten(3.9, 0.08, 1.05, 0.02), h, [0, 0.04, 0]);
    g.add(b.fertig());
    const gewichte = schirm(3.6, 0.24, 1400, { durchsichtig: true });
    gewichte.male((c, B, H) => {
      c.fillStyle = '#ecd9ae';
      schrift(c, H * 0.56, 500);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i < n; i++) c.fillText(String(2 ** (n - 1 - i)), B * (0.5 + X(i) / 3.6), H / 2);
    });
    g.add(liegend(gewichte.mesh, [0, 0.243, 0.28]));
    const kugeln = Array.from({ length: n }, (_, i) => {
      const o = new THREE.Mesh(
        kugel(0.125, [1, 1, 1], 30),
        stoff('metall', { farbe: '#dcdfe1', rau: 0.16, metall: 0.75 }),
      );
      o.castShadow = true;
      o.position.set(X(i), 0.22, -0.08);
      g.add(o);
      return o;
    });
    const text = schirm(3.4, 0.62, 1300, { durchsichtig: true });
    g.add(liegend(text.mesh, [0, 0.006, 0.95]));
    // Tafel mit den ersten Zahlen, wie im Aufsatz von 1703
    const t = bogen(
      1.15,
      1.45,
      700,
      (c, B, H) => {
        altern(c, B, H, 3, 1.4);
        c.fillStyle = '#2a1f14';
        c.textBaseline = 'middle';
        for (let i = 0; i < 16; i++) {
          const y = H * (0.07 + i * 0.0575);
          c.font = `600 ${H * 0.046}px 'Literata Variable', serif`;
          c.textAlign = 'right';
          c.fillText([...i.toString(2)].join(' '), B * 0.62, y);
          c.fillText(String(i), B * 0.88, y);
        }
        c.strokeStyle = '#2a1f14';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(B * 0.7, H * 0.04);
        c.lineTo(B * 0.7, H * 0.96);
        c.stroke();
      },
      { grund: '#e6d8b4', seed: 4 },
    );
    t.position.set(2.75, 0.01, 0.35);
    t.rotation.y = -0.1;
    g.add(t);
    const stelle = (s: number): void => {
      const v = Math.round(s * 255),
        z = v.toString(2).padStart(n, '0');
      kugeln.forEach((o, i) => {
        o.visible = z[i] === '1';
      });
      const teile = [...z].map((q, i) => (q === '1' ? 2 ** (n - 1 - i) : 0)).filter(Boolean);
      text.male((c, B, H) => {
        c.fillStyle = '#e4e8e5';
        schrift(c, H * (teile.length > 5 ? 0.3 : 0.36));
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(teile.length > 1 ? `${teile.join(' + ')} = ${v}` : String(v), B / 2, H * 0.5);
      });
    };
    stelle(13 / 255);
    return { gruppe: g, blick: [0.02, 1, 0.75], regler: { name: 'Zählen', wert: 13 / 255, stelle } };
  },
};
export default exponate;
