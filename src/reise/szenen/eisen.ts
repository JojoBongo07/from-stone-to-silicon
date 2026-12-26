import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur } from '../../three/figuren.ts';
import {
  Bau,
  dreh,
  kasten,
  kugel,
  polar,
  quader,
  rohr,
  rundum,
  unruhe,
  zyl,
  type V3,
} from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  akazie,
  busch,
  gras,
  huegel,
  laubbaum,
  randStoff,
  rauch,
  stab,
  streu,
  stufe,
} from '../../three/landschaft.ts';
import { feldstein, flamme } from '../../three/natur.ts';
import { stoff } from '../../three/stoff.ts';
import type { Szenenbau } from '../welt.ts';
import { Platz, kegeldach, krug } from './teile.ts';

/** Später Vormittag bei Taruga: ein Lehmschacht, zwei Blasebälge, daneben Schmied und Terrakotten der Nok. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 13;
  const h = huegel(41, 0.35, 6);
  const fels = (x: number, z: number): number => stufe(5, 0.6, Math.hypot(x + 6.5, z + 9));
  const gel = new Gelaende(r, (x, z) => h(x, z) * stufe(3, 7, Math.hypot(x, z - 0.5)) + fels(x, z) * 1.5);
  const feld = (x: number, z: number): boolean =>
    x > 5.4 && z > 1.2 && x < 11.6 && z < 8.6 && Math.hypot(x, z) < r - 0.8;
  const gruen = (x: number, z: number): number =>
    feld(x, z) ? 0.1 : stufe(4.2, 7.4, Math.hypot(x - 0.3, z - 0.8)) * 0.9;
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#a1593a', farbe2: '#bb7348', farbe3: '#8a8443', skala: 0.8 }),
      gruen,
      96,
    ),
  );
  g.add(gel.rand(randStoff('#9c5336', '#5d3527', '#2f5560'), 1.35 * 1.3));

  const b = new Bau(),
    z = zufall(9),
    y = (x: number, q: number): number => gel.y(x, q);
  const lehm = stoff('lehm', { farbe: '#a8653f', farbe2: '#7e4a30', farbe3: '#c98c5a', skala: 0.9 });
  const lehmDunkel = stoff('lehm', { farbe: '#7d4a32', farbe2: '#4b2f24', farbe3: '#9c6643', skala: 0.9 });
  const schlacke = stoff('rost', { farbe: '#3f3a38', farbe2: '#54382c', farbe3: '#7b4a30', skala: 2 });
  const kuppe = stoff('stein', {
    farbe: '#93836f',
    farbe2: '#77685a',
    farbe3: '#b5a78f',
    skala: 0.7,
    relief: 0.8,
  });
  const HAUT = ['#4d3225', '#583a2a', '#442b20', '#60402e'];

  /* Der Ofen in Betrieb */
  const O: V3 = [0.2, y(0.2, 0.2), 0.2];
  b.nimm(
    unruhe(
      dreh(
        [
          [0.72, -0.1],
          [0.7, 0.35],
          [0.6, 0.95],
          [0.48, 1.5],
          [0.43, 1.78],
          [0.33, 1.8],
          [0.33, 1.5],
          [0.36, 1.2],
        ],
        36,
      ),
      0.045,
      3,
      4,
    ),
    lehm,
    O,
  );
  for (let i = 0; i < 4; i++)
    b.nimm(
      rohr(
        Array.from({ length: 9 }, (_, k) => polar(0.68 - i * 0.068, k * 45, 0.32 + i * 0.36)),
        0.022,
        { seg: 6, zu: true },
      ),
      'seil',
      O,
    );
  b.nimm(kugel(0.34, [1, 0.3, 1], 20), stoff('glut', { p: [1.2, 3.4, 0, 0], skala: 2.4 }), [
    O[0],
    O[1] + 1.66,
    O[2],
  ]);
  const feuer = flamme(1.25, 0.34, 6, 5);
  b.dazu(feuer, [O[0], O[1] + 1.66, O[2]]);
  // Düsen und Schalengebläse; die beiden Bälger arbeiten im Wechsel
  const haeute: THREE.Group[] = [];
  const stangen: THREE.Group[] = [];
  rundum(
    2,
    (w, i) => {
      const p = new Platz(b, O, w);
      p.nimm(
        rohr(
          [
            [0.45, 0.12, 0],
            [0.9, 0.2, 0],
            [1.25, 0.26, 0],
          ],
          (t) => 0.1 - 0.025 * t,
          { seg: 10 },
        ),
        'ton',
      );
      for (const s of [-1, 1]) {
        p.nimm(
          dreh(
            [
              [0, 0],
              [0.22, 0],
              [0.3, 0.14],
              [0.3, 0.22],
              [0.25, 0.22],
              [0.24, 0.1],
            ],
            24,
          ),
          'tonDunkel',
          [1.62, 0.05, s * 0.34],
        );
        p.nimm(
          rohr(
            [
              [1.42, 0.2, s * 0.26],
              [1.2, 0.26, s * 0.06],
              [1.12, 0.25, 0],
            ],
            0.05,
            { seg: 8 },
          ),
          'ton',
        );
        const haut = p.teil(
          'haut',
          (q) =>
            void q.nimm(
              dreh(
                [
                  [0.28, 0],
                  [0.2, 0.1],
                  [0.05, 0.16],
                  [0, 0.16],
                ],
                22,
              ),
              stoff('leder', { farbe: '#7a5334', farbe2: '#4b3120', skala: 1.4 }),
            ),
          [1.62, 0.25, s * 0.34],
        );
        const stange = p.teil('stange', (q) => void q.nimm(stab([0, 0, 0], [0, 0.78, 0], 0.02), 'holz'), [
          1.62,
          0.4,
          s * 0.34,
        ]);
        haeute.push(haut);
        stangen.push(stange);
        haut.userData.phase = stange.userData.phase = i * 1.3 + (s > 0 ? Math.PI : 0);
      }
      const f = p.welt([2.2, 0, 0]);
      figur(b, [f[0], y(f[0], f[2]), f[2]], w - 90, {
        farbe: HAUT[i]!,
        haltung: {
          huefte: [0, 0.48, 0],
          schulter: [0, 0.98, 0.06],
          haende: [
            [0.34, 1.02, 0.57],
            [-0.34, 1.02, 0.57],
          ],
          fuesse: [
            [0.3, 0, 0.36],
            [-0.3, 0, 0.36],
          ],
          knie: 0.7,
        },
        gewand: 'schurz',
        gewandfarbe: '#b08a54',
      });
      p.nimm(kasten(0.34, 0.42, 0.5, 0.04, 'y'), 'holzDunkel', [2.2, 0.2, 0]);
    },
    28,
  );
  // Schlacke läuft in die Grube
  b.nimm(unruhe(kugel(0.6, [1.2, 0.16, 0.9], 20), 0.08, 4, 3), schlacke, [O[0] + 0.15, O[1], O[2] + 1.0]);
  b.nimm(
    rohr(
      [
        [O[0] + 0.05, O[1] + 0.12, O[2] + 0.6],
        [O[0] + 0.1, O[1] + 0.09, O[2] + 0.9],
        [O[0] + 0.2, O[1] + 0.09, O[2] + 1.25],
      ],
      (t) => 0.07 + 0.05 * t,
      { seg: 8, flach: 0.5 },
    ),
    stoff('glut', { p: [1.15, 3.2, 0, 0], skala: 3 }),
  );

  /* Zweiter Ofen, aufgebrochen: Die Luppe wird herausgezogen */
  const Q: V3 = [-4.4, y(-4.4, 1.0), 1.0];
  b.nimm(
    unruhe(
      dreh(
        [
          [0.7, -0.1],
          [0.68, 0.35],
          [0.58, 0.95],
          [0.48, 1.3],
          [0.36, 1.34],
          [0.38, 0.9],
          [0.44, 0.3],
          [0.4, 0.02],
        ],
        30,
        { von: 1.1, bis: 5.6 },
      ),
      0.05,
      3,
      6,
    ),
    lehmDunkel,
    Q,
    [0, 30, 0],
  );
  for (let i = 0; i < 9; i++)
    b.nimm(
      unruhe(kasten(zwischen(z, 0.18, 0.4), 0.16, zwischen(z, 0.14, 0.3), 0.05), 0.03, 5, i),
      lehmDunkel,
      [Q[0] + 0.7 + zwischen(z, -0.5, 0.6), Q[1] + 0.05, Q[2] + 1.0 + zwischen(z, -0.5, 0.5)],
      [z() * 40, z() * 180, 0],
    );
  const luppe: V3 = [Q[0] + 0.62, Q[1] + 0.28, Q[2] + 0.62];
  b.nimm(
    unruhe(kugel(0.27, [1.15, 0.8, 1], 22), 0.08, 6, 7),
    stoff('glut', { p: [0.75, 2.6, 0, 0], farbe: '#463a33', skala: 2.6 }),
    luppe,
  );
  for (const [x, q, w] of [
    [1.95, 1.15, -112],
    [1.3, 2.0, -152],
  ] as const) {
    const hd = figur(b, [Q[0] + x, y(Q[0] + x, Q[2] + q), Q[2] + q], w, {
      farbe: HAUT[x > 1.5 ? 2 : 3]!,
      haltung: 'arbeiten',
      gewand: 'schurz',
      gewandfarbe: x > 1.5 ? '#9c6f3f' : '#c29b62',
    });
    b.nimm(
      stab(
        [hd[0][0] + (hd[0][0] - luppe[0]) * 0.35, hd[0][1] + 0.3, hd[0][2] + (hd[0][2] - luppe[2]) * 0.35],
        [luppe[0] + 0.1, luppe[1], luppe[2] + 0.1],
        0.028,
      ),
      'holzHell',
    );
  }

  /* Schmied: Steinamboss, glühendes Stück, Wassertrog */
  const S = new Platz(b, [3.9, y(3.9, 2.9), 2.9], -36);
  S.nimm(unruhe(kugel(0.46, [1.15, 0.72, 0.9], 20), 0.06, 3, 2), kuppe, [0, 0.18, 0]);
  S.nimm(
    quader(0.34, 0.05, 0.09),
    stoff('glatt', { farbe: '#c65a28', glut: '#ff5a10', glutstaerke: 2.6 }),
    [0.06, 0.53, 0.02],
    [0, 24, 2],
  );
  const [ha, hb] = figur(b, S.welt([-0.72, 0, -0.1]), S.dreh + 84, {
    farbe: HAUT[2]!,
    haltung: 'hockenschlag',
    gewand: 'schurz',
    gewandfarbe: '#8f6738',
  });
  b.nimm(feldstein(0.1, 5, 0.9), 'basalt', ha);
  b.nimm(stab(hb, S.welt([0.0, 0.54, 0.02]), 0.018), 'holzHell');
  S.nimm(
    unruhe(
      dreh(
        [
          [0, 0],
          [0.3, 0],
          [0.42, 0.26],
          [0.4, 0.34],
          [0.33, 0.3],
          [0.3, 0.2],
          [0, 0.18],
        ],
        24,
      ),
      0.02,
      4,
    ),
    'tonDunkel',
    [0.35, 0, 1.05],
  );
  S.nimm(
    kugel(0.33, [1, 0.03, 1], 20),
    stoff('wasser', { farbe: '#3a4e50', farbe2: '#7f9693' }),
    [0.35, 0.27, 1.05],
  );
  const [kl] = figur(b, S.welt([1.15, 0, 1.35]), S.dreh - 112, {
    farbe: HAUT[0]!,
    haltung: 'hocken',
    gewand: 'schurz',
    gewandfarbe: '#b48e58',
  });
  b.nimm(stab(kl, S.welt([0.42, 0.3, 1.08]), 0.016), 'eisen');
  // Fertige Klingen auf einer Matte
  S.nimm(
    quader(1.0, 0.02, 0.7),
    stoff('stroh', { farbe: '#c5a565', skala: 2 }),
    [-0.6, 0.02, 1.35],
    [0, 12, 0],
  );
  for (let i = 0; i < 4; i++)
    S.nimm(
      dreh(
        [
          [0, 0],
          [0.05, 0.02],
          [0.035, 0.2],
          [0.012, 0.26],
          [0.012, 0.42],
        ],
        8,
      ),
      'schmiedeeisen',
      [-0.95 + i * 0.22, 0.05, 1.58],
      [-90, 12, 0],
      [1, 1, 0.3],
    );

  /* Holzkohle und Erz */
  for (let i = 0; i < 46; i++) {
    const a = z() * 6.28,
      q = Math.sqrt(z()) * 0.75;
    b.nimm(
      unruhe(kugel(zwischen(z, 0.08, 0.16), [1.4, 0.8, 0.9], 8), 0.03, 8, i),
      stoff('stein', { farbe: '#1f1d1c', farbe2: '#2d2a28', farbe3: '#3b3835', skala: 3 }),
      [-1.55 + Math.cos(a) * q, y(-1.5, -2.6) + 0.1 + (0.75 - q) * 0.55, -2.6 + Math.sin(a) * q * 0.8],
      [0, z() * 180, 0],
    );
  }
  for (const [x, q, k] of [
    [2.0, -2.2, 1],
    [2.8, -1.7, 0.85],
  ] as const) {
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.3 * k, 0],
          [0.44 * k, 0.38 * k],
          [0.41 * k, 0.4 * k],
          [0.36 * k, 0.3 * k],
        ],
        20,
      ),
      'stroh',
      [x, y(x, q), q],
    );
    for (let i = 0; i < 9; i++)
      b.nimm(
        feldstein(0.11 * k, i + 2),
        stoff('stein', { farbe: '#7b3a26', farbe2: '#5a2a1e', farbe3: '#a05d3c' }),
        [x + zwischen(z, -0.22, 0.22) * k, y(x, q) + 0.36 * k, q + zwischen(z, -0.22, 0.22) * k],
      );
  }
  figur(b, [0.9, y(0.9, -2.9), -2.9], -30, {
    farbe: HAUT[1]!,
    haltung: 'tragen',
    gewand: 'lang',
    gewandfarbe: '#b9793f',
    groesse: 1.6,
  });
  b.nimm(
    dreh(
      [
        [0, 0],
        [0.16, 0],
        [0.24, 0.2],
        [0.22, 0.2],
      ],
      16,
    ),
    'stroh',
    [0.72, y(0.9, -2.9) + 1.02, -2.62],
  );

  /* Hütten aus Lehm und Gras */
  const huette = (x: number, q: number, R: number, H: number, tuer: number): void => {
    const p = new Platz(b, [x, y(x, q) - 0.08, q], tuer);
    p.nimm(
      unruhe(
        dreh(
          [
            [R, 0],
            [R * 0.98, H * 0.5],
            [R * 0.94, H],
            [R * 0.84, H],
            [0, H],
          ],
          40,
        ),
        0.04,
        2,
        3,
      ),
      lehm,
    );
    p.nimm(
      unruhe(kegeldach(R * 1.36, R * 1.42, 34), 0.05, 5, 2),
      stoff('stroh', { farbe: '#b99a5e', farbe2: '#6f5630', skala: 0.8 }),
      [0, H - 0.28, 0],
    );
    p.nimm(kugel(0.5, [0.8, 1.35, 0.3], 16), stoff('glatt', { farbe: '#1d130e' }), [0, 0.62, R * 0.94]);
  };
  huette(-3.2, -6.4, 1.75, 1.5, 20);
  huette(2.0, -7.6, 1.95, 1.6, -8);
  huette(7.0, -5.2, 1.6, 1.45, -42);
  // Speicher auf Steinen
  for (const [x, q] of [
    [-0.6, -9.4],
    [5.0, -8.2],
  ] as const) {
    for (const [i, k] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const)
      b.nimm(feldstein(0.16, 4), 'granit', [x + i * 0.4, y(x, q) + 0.1, q + k * 0.4]);
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0.2],
            [0.55, 0.2],
            [0.74, 0.7],
            [0.7, 1.35],
            [0.5, 1.6],
            [0, 1.6],
          ],
          28,
        ),
        0.03,
        3,
      ),
      lehmDunkel,
      [x, y(x, q), q],
    );
    b.nimm(kegeldach(0.95, 0.8, 24), 'stroh', [x, y(x, q) + 1.45, q]);
  }
  for (const [x, q, k] of [
    [-1.3, -5.0, 0.7],
    [-1.85, -4.8, 0.5],
    [4.6, -6.0, 0.8],
    [5.1, -5.4, 0.5],
  ] as const)
    b.nimm(krug(k), k > 0.6 ? 'ton' : 'tonHell', [x, y(x, q), q]);

  /* Terrakotten im Stil der Nok: röhrenförmiger Kopf, dreieckige Augen, hoher Haarkranz */
  const nok = (p: V3, d: number, m: number): void => {
    const P = new Platz(b, p, d, m),
      t = stoff('ton', { farbe: '#b0603a', farbe2: '#8a4529', skala: 1.4 }),
      dk = stoff('glatt', { farbe: '#3a1c12', rau: 0.9 });
    P.nimm(
      dreh(
        [
          [0, 0],
          [0.3, 0],
          [0.26, 0.12],
          [0.16, 0.34],
          [0.15, 0.46],
        ],
        26,
      ),
      t,
    );
    for (let i = 0; i < 3; i++)
      P.nimm(
        rohr(
          Array.from({ length: 12 }, (_, k) => polar(0.17 + 0.012 * i, k * 30, 0.42 - i * 0.05)),
          0.026,
          { seg: 7, zu: true },
        ),
        t,
      );
    P.nimm(zyl(0.17, 0.215, 0.5, 26, 0.05), t, [0, 0.68, 0.02], [8, 0, 0]).nimm(
      kugel(0.2, [1.02, 0.7, 1], 20),
      t,
      [0, 0.93, 0.05],
    );
    for (const s of [-1, 1]) {
      P.nimm(
        dreh(
          [
            [0, 0],
            [0.062, 0],
            [0.05, 0.02],
            [0, 0.026],
          ],
          3,
        ),
        t,
        [s * 0.095, 0.8, 0.205],
        [84, s * 22, 0],
        [1.3, 1, 0.9],
      );
      P.nimm(kugel(0.017, [1, 1, 0.8], 8), dk, [s * 0.095, 0.8, 0.232]);
      P.nimm(kugel(0.055, [0.4, 1.1, 0.8], 10), t, [s * 0.215, 0.72, 0.02]);
      P.nimm(
        rohr(
          [
            [s * 0.04, 0.875, 0.215],
            [s * 0.1, 0.895, 0.2],
            [s * 0.16, 0.87, 0.16],
          ],
          0.014,
          { seg: 6 },
        ),
        t,
      );
      P.nimm(kugel(0.115, [1, 1.15, 1], 14), t, [s * 0.14, 1.09, 0]);
    }
    P.nimm(kugel(0.05, [1.15, 0.8, 1], 10), t, [0, 0.7, 0.235])
      .nimm(
        rohr(
          [
            [-0.075, 0.575, 0.2],
            [0, 0.585, 0.235],
            [0.075, 0.575, 0.2],
          ],
          0.026,
          { seg: 7 },
        ),
        t,
      )
      .nimm(kugel(0.018, [2, 0.6, 0.6], 8), dk, [0, 0.58, 0.262]);
    P.nimm(kugel(0.12, [1, 1.3, 1], 14), t, [0, 1.13, -0.02]);
  };
  const N: V3 = [-6.3, y(-6.3, -2.6), -2.6];
  b.nimm(unruhe(kasten(1.7, 0.4, 0.95, 0.08), 0.03, 3), lehmDunkel, [N[0], N[1] + 0.12, N[2]], [0, 38, 0]);
  nok([N[0] - 0.42, N[1] + 0.32, N[2] + 0.32], 40, 1.0);
  nok([N[0] + 0.38, N[1] + 0.32, N[2] - 0.28], 30, 0.78);
  figur(b, [N[0] + 1.35, y(N[0] + 1.35, N[2] + 1.35), N[2] + 1.35], -136, {
    farbe: HAUT[3]!,
    haltung: 'knien',
    gewand: 'lang',
    gewandfarbe: '#c78d4a',
    groesse: 1.58,
  });

  /* Granitkuppe, Bäume, Hirse */
  for (const [x, q, k, m] of [
    [-6.6, -9.4, 1.9, 1],
    [-8.6, -7.6, 1.3, 2],
    [-4.6, -10.6, 1.2, 3],
  ] as const)
    b.nimm(
      unruhe(unruhe(kugel(k, [1.25, 0.72, 1.05], 30), 0.42, 0.6, m), 0.12, 1.9, m + 4),
      kuppe,
      [x, y(x, q) - 0.1, q],
      [0, m * 40, 0],
    );
  laubbaum(b, [9.6, y(9.6, -3.4), -3.4], 5.4, 4, LAUB.tropen);
  laubbaum(b, [-10.4, y(-10.4, 1.6), 1.6], 5.6, 7, LAUB.tropen);
  akazie(b, [8.2, y(8.2, -8.4), -8.4], 5.2, 3, LAUB.savanne);
  akazie(b, [-8.4, y(-8.4, 6.6), 6.6], 4.6, 5, LAUB.savanne);
  busch(b, [-10, y(-10, -4.4), -4.4], 0.9, 2, LAUB.savanne);
  busch(b, [3.4, y(3.4, 10.4), 10.4], 0.8, 6, LAUB.savanne);
  busch(b, [10.9, y(10.9, 0.2), 0.2], 0.8, 8, LAUB.tropen);
  figur(b, [6.6, y(6.6, 5.2), 5.2], 70, {
    farbe: HAUT[1]!,
    haltung: 'heben',
    gewand: 'lang',
    gewandfarbe: '#a4562f',
    groesse: 1.6,
  });
  g.add(b.fertig());

  const n = u.stufe === 'niedrig' ? 600 : u.stufe === 'mittel' ? 1300 : 2400;
  g.add(
    gras(
      gel.streuung(Math.round(n * 0.34), 4, (x, q) => feld(x, q) && Math.abs(((x * 1.3) % 1) - 0.5) < 0.34),
      1.75,
      '#6f7d36',
      '#c9a55a',
      { wind: 0.09, halme: 6, breite: 0.015, neigung: 0.16 },
    ),
  );
  g.add(
    gras(
      gel.streuung(n, 7, (x, q) => gruen(x, q) > 0.35 && !feld(x, q)),
      0.62,
      '#7c7436',
      '#cdb264',
      { wind: 0.17, halme: 7 },
    ),
  );
  g.add(
    streu(
      feldstein(0.1, 6),
      stoff('stein', { farbe: '#8c5a42', farbe2: '#6d4334' }),
      gel.streuung(70, 9, (x, q) => Math.hypot(x, q) > 2.6),
      { mass: [0.4, 1.6], schatten: true },
    ),
  );
  const q1 = rauch({ h: 6, r: 0.22, n: 40, farbe: '#7d7068', deck: 0.24, tempo: 0.1, wind: 0.5 });
  q1.position.set(O[0], O[1] + 2.4, O[2]);
  const q2 = rauch({ h: 1.7, r: 0.12, n: 24, farbe: '#eee6dc', deck: 0.28, tempo: 0.22, wind: 0.2 });
  q2.position.set(...S.welt([0.35, 0.35, 1.05]));
  g.add(q1, q2);
  const schein = new THREE.PointLight('#ff8a3a', 14, 0, 2);
  schein.position.set(O[0], O[1] + 2.2, O[2]);
  g.add(schein);

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#6b9fbf',
      horizont: '#ecd6ad',
      boden: '#b08d68',
      sonne: '#ffe1a0',
      richtung: [-0.55, 0.5, -0.5],
      staerke: 0.55,
    },
    sonne: { farbe: '#ffe6bd', staerke: 3.3, richtung: [-0.55, 0.74, 0.36] },
    umgebung: 0.76,
    belichtung: 0.96,
    kamera: { azimut: 0.14, hoehe: 0.36, abstand: 23.5, ziel: [0, 0.7, -0.2] },
    punkte: {
      'eisen-afrika': [O[0], O[1] + 1.2, O[2] + 0.6],
      eisen: [luppe[0], luppe[1] + 0.3, luppe[2]],
      stahl: S.welt([0.35, 0.5, 1.05]),
    },
    takt: (_dt, t) => {
      for (const l of [haeute, stangen])
        for (const o of l) {
          const a = 0.5 + 0.5 * Math.sin(t * 5.2 + (o.userData.phase as number));
          if (o.name === 'haut') o.scale.y = o.scale.x * (0.25 + 0.95 * a);
          else o.position.y = O[1] + 0.27 + 0.14 * a;
        }
      const p = 0.85 + 0.15 * Math.abs(Math.sin(t * 5.2));
      feuer.scale.setScalar(p);
      schein.intensity = 14 * p * (1 + Math.sin(t * 17) * 0.06);
    },
  };
};
export default bau;
