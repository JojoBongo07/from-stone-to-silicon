import {
  Bau,
  GRAD,
  dreh,
  extr,
  kasten,
  kugel,
  lege,
  quader,
  ring,
  rohr,
  rundum,
  verbinde,
  zyl,
  type Geo,
  type P2,
  type V3,
} from '../../three/kit.ts';
import { stab } from '../../three/landschaft.ts';
import { stoff } from '../../three/stoff.ts';
import type { Platz } from './teile.ts';

/** Gittermast entlang +y mit quadratischem Querschnitt, von Halbbreite a unten auf c oben */
export const mast = (h: number, a: number, c: number, n: number, dick: number): Geo => {
  const w = (y: number): number => a + ((c - a) * y) / h,
    l: Geo[] = [],
    E: [number, number][] = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ];
  for (const [x, z] of E) l.push(stab([x * a, 0, z * a], [x * c, h, z * c], dick, 5));
  for (let i = 0; i < n; i++) {
    const y0 = (i / n) * h,
      y1 = ((i + 1) / n) * h,
      q0 = w(y0),
      q1 = w(y1);
    E.forEach(([x, z], k) => {
      const [x2, z2] = E[(k + 1) % 4]!;
      l.push(
        stab([x * q1, y1, z * q1], [x2 * q1, y1, z2 * q1], dick * 0.6, 4),
        stab([x * q0, y0, z * q0], [x2 * q1, y1, z2 * q1], dick * 0.55, 4),
      );
    });
  }
  return verbinde(l);
};

/** Sputnik 1 im Maßstab 4:1, Achse entlang x, Antennen nach hinten geneigt */
export function sputnikForm(b: Bau): void {
  const blank = stoff('metall', { farbe: '#f4f6f8', farbe2: '#dfe4e8', rau: 0.24, metall: 0.35 });
  b.nimm(kugel(1.16, [1, 1, 1], 40), blank).nimm(
    lege(ring(1.17, 0.045, 60, 6), [0, 0, 0], [0, 90, 0]),
    blank,
  );
  rundum(4, (w) => {
    const q = (k: number): V3 => [
      0.75 - k * 0.83,
      (0.55 + k * 0.56) * Math.cos(w * GRAD + 0.785),
      (0.55 + k * 0.56) * Math.sin(w * GRAD + 0.785),
    ];
    b.nimm(stab(q(0), q(w % 180 ? 11.6 : 9.6), 0.045, 6), blank).nimm(stab(q(-0.1), q(1.3), 0.13, 8), blank);
  });
}

/** Navigationssatellit: goldene Isolierfolie, zwei Solarflügel, zwölf Wendelantennen nach unten */
export function gpsForm(b: Bau): void {
  const folie = stoff('metall', { farbe: '#c9a24a', farbe2: '#a37f33', rau: 0.35, metall: 0.6 }),
    zellen = stoff('mauer', {
      farbe: '#4a66b4',
      farbe2: '#3d58a3',
      farbe3: '#c3cde2',
      p: [0.5, 0.5, 0.03, 0],
    });
  b.nimm(kasten(1.7, 1.9, 1.7, 0.08), folie).nimm(kasten(1.8, 0.12, 1.8, 0.03), 'weiss', [0, -1.0, 0]);
  const helix = (R: number): Geo =>
    rohr(
      Array.from({ length: 26 }, (_, i): V3 => [R * Math.cos(i * 0.9), -i * 0.045, R * Math.sin(i * 0.9)]),
      0.022,
      { seg: 5, stuecke: 80 },
    );
  rundum(
    8,
    (w) => void b.nimm(helix(0.12), 'weiss', [0.62 * Math.cos(w * GRAD), -1.06, 0.62 * Math.sin(w * GRAD)]),
  );
  rundum(
    4,
    (w) => void b.nimm(helix(0.12), 'weiss', [0.24 * Math.cos(w * GRAD), -1.06, 0.24 * Math.sin(w * GRAD)]),
  );
  for (const s of [-1, 1]) {
    b.nimm(stab([s * 0.8, 0, 0], [s * 1.6, 0, 0], 0.07, 6), 'stahl');
    for (const k of [0, 1])
      b.nimm(quader(1.7, 0.07, 1.9, 'y'), zellen, [s * (2.5 + k * 1.8), 0, 0], [50, 0, 0]);
  }
}

/** Voyager: Antennenschüssel öffnet nach +y, langer Magnetometermast, Instrumente, Radionuklidbatterien */
export function voyagerForm(b: Bau): void {
  b.nimm(
    dreh(
      [
        [0.1, 0],
        [0.7, 0.1],
        [1.35, 0.36],
        [1.85, 0.72],
        [1.85, 0.76],
        [0.7, 0.16],
        [0.1, 0.06],
      ],
      44,
    ),
    stoff('glatt', { farbe: '#f2f2ee', rau: 0.7, doppelseitig: true }),
  )
    .nimm(
      dreh(
        [
          [0.89, -0.5],
          [0.89, -0.04],
          [0, -0.04],
        ],
        10,
      ),
      stoff('metall', { farbe: '#4b4f52', farbe2: '#3b3f42', rau: 0.6, metall: 0.4 }),
    )
    .nimm(
      dreh(
        [
          [0, -0.5],
          [0.89, -0.5],
        ],
        10,
      ),
      'schwarz',
    )
    .nimm(zyl(0.25, 0.2, 0.24, 18), 'weiss', [0, 1.35, 0]);
  rundum(
    3,
    (w) =>
      void b.nimm(
        stab(
          [1.1 * Math.cos(w * GRAD), 0.3, 1.1 * Math.sin(w * GRAD)],
          [0.16 * Math.cos(w * GRAD), 1.3, 0.16 * Math.sin(w * GRAD)],
          0.022,
          5,
        ),
        'stahl',
      ),
  );
  b.nimm(lege(zyl(0.3, 0.3, 0.03, 30), [0, 0, 0], [90, 0, 0]), 'gold', [0.1, -0.28, 0.9]);
  b.nimm(lege(mast(13, 0.14, 0.09, 26, 0.012), [0, 0, 0], [0, 0, 98]), 'stahl', [-0.8, -0.3, 0])
    .nimm(stab([0.8, -0.3, 0], [3.0, -0.9, 0.2], 0.04, 6), 'stahl')
    .nimm(kasten(0.7, 0.5, 0.5, 0.04), 'schwarz', [3.1, -0.95, 0.2])
    .nimm(stab([0, -0.4, -0.8], [0.7, -1.4, -2.4], 0.03, 5), 'stahl');
  for (let i = 0; i < 3; i++)
    b.nimm(lege(zyl(0.2, 0.2, 0.5, 12), [0, 0, 0], [0, 0, 60]), 'schwarz', [
      0.36 + i * 0.17,
      -0.9 - i * 0.24,
      -1.6 - i * 0.4,
    ]);
  for (const s of [-1, 1]) b.nimm(stab([0, -0.3, 0.6], [s * 4.2, -3.6, 3.6], 0.018, 5), 'stahl');
}

const folieGold = () => stoff('metall', { farbe: '#d3a03c', farbe2: '#a5752a', rau: 0.32, metall: 0.65 });
const blechHell = () => stoff('metall', { farbe: '#b9bdbf', farbe2: '#8f9496', rau: 0.45, metall: 0.45 });

/** Mondfähre in Metern, Unterteil steht auf y = 0 */
export function mondfaehreUnten(LM: Platz): void {
  const gold = folieGold(),
    blech = blechHell();
  LM.nimm(
    dreh(
      [
        [2.28, 1.5],
        [2.28, 3.15],
      ],
      8,
      { knick: 0 },
    ),
    gold,
    [0, 0, 0],
    [0, 22.5, 0],
  )
    .nimm(
      dreh(
        [
          [0, 3.15],
          [2.28, 3.15],
        ],
        8,
        { knick: 0 },
      ),
      gold,
      [0, 0, 0],
      [0, 22.5, 0],
    )
    .nimm(
      dreh(
        [
          [0.75, 0.55],
          [0.55, 1.1],
          [0.3, 1.6],
        ],
        26,
      ),
      stoff('metall', { farbe: '#6d6a66', farbe2: '#4d4a47', rau: 0.5, metall: 0.4, doppelseitig: true }),
    );
  rundum(4, (w) => {
    const q = (x: number, y: number, z = 0): V3 => [
      x * Math.cos(w * GRAD) - z * Math.sin(w * GRAD),
      y,
      x * Math.sin(w * GRAD) + z * Math.cos(w * GRAD),
    ];
    LM.nimm(stab(q(2.2, 2.9), q(4.4, 0.14), 0.11, 8), gold)
      .nimm(stab(q(2.1, 1.6, 0.9), q(3.6, 1.15), 0.06, 6), gold)
      .nimm(stab(q(2.1, 1.6, -0.9), q(3.6, 1.15), 0.06, 6), gold)
      .nimm(
        dreh(
          [
            [0, 0],
            [0.32, 0.02],
            [0.47, 0.12],
            [0.44, 0.14],
            [0, 0.08],
          ],
          22,
        ),
        gold,
        q(4.4, 0.02),
      );
  });
  for (const s of [-1, 1]) LM.nimm(stab([s * 0.24, 2.9, 2.45], [s * 0.24, 0.7, 4.1], 0.03, 5), blech);
  for (let i = 0; i < 9; i++)
    LM.nimm(
      stab([-0.24, 2.7 - i * 0.24, 2.6 + i * 0.18], [0.24, 2.7 - i * 0.24, 2.6 + i * 0.18], 0.022, 5),
      blech,
    );
}

/** Aufstiegsstufe der Mondfähre, sitzt auf dem Unterteil */
export function mondfaehreOben(LM: Platz): void {
  const gold = folieGold(),
    blech = blechHell(),
    mattsch = stoff('glatt', { farbe: '#26282a', rau: 0.8 });
  LM.nimm(lege(zyl(1.17, 1.17, 1.3, 30), [0, 0, 0], [90, 0, 0]), blech, [0, 4.65, 0.75])
    .nimm(kasten(2.3, 1.9, 1.5, 0.25), mattsch, [0, 4.5, -0.55])
    .nimm(kasten(1.2, 1.5, 1.2, 0.3), blech, [-1.5, 4.2, -0.4])
    .nimm(kasten(1.0, 1.2, 1.1, 0.3), gold, [1.5, 4.1, -0.4])
    .nimm(zyl(0.42, 0.42, 0.45, 22), blech, [0, 5.75, -0.2])
    .nimm(kasten(0.86, 0.86, 0.1, 0.04), mattsch, [0, 3.85, 1.42]);
  for (const s of [-1, 1])
    LM.nimm(
      extr(
        [
          [0, 0],
          [0.62, 0.16],
          [0.22, 0.62],
        ].map(([x, y]): P2 => [s * x!, y!]),
        0.05,
      ),
      mattsch,
      [s * 0.22, 4.7, 1.42],
    );
  rundum(4, (w) => {
    const c = Math.cos((w + 45) * GRAD) * 2.05,
      s = Math.sin((w + 45) * GRAD) * 1.75;
    LM.nimm(kasten(0.24, 0.3, 0.24, 0.03), blech, [c, 4.7, s]);
    for (const [dx, dy, dz] of [
      [0, 0.3, 0],
      [0, -0.3, 0],
      [0.26 * Math.sign(c), 0, 0],
      [0, 0, 0.26 * Math.sign(s)],
    ] as V3[])
      LM.nimm(kugel(0.09, [1, 1, 1], 8), blech, [c + dx, 4.7 + dy, s + dz]);
  });
  LM.nimm(
    lege(
      dreh(
        [
          [0.02, 0],
          [0.24, 0.06],
          [0.36, 0.16],
        ],
        22,
      ),
      [0, 0, 0],
      [40, 30, 0],
    ),
    stoff('glatt', { farbe: '#eceae2', doppelseitig: true }),
    [0.85, 6.2, 0.3],
  ).nimm(stab([0.8, 5.4, 0], [0.85, 6.2, 0.3], 0.03, 5), blech);
}
