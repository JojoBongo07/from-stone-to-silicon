import {
  GRAD,
  dreh,
  extr,
  kasten,
  kugel,
  lege,
  quader,
  ring,
  rohr,
  tuch,
  zyl,
  type Bau,
  type P2,
} from '../../three/kit.ts';
import { stab } from '../../three/landschaft.ts';
import { stoff } from '../../three/stoff.ts';
import { speichenrad } from './teile.ts';

/** Fords Modell T in Schichten, für die Szene in Highland Park und für die Vitrine */
export const RAD = 0.38;
const AH = 1.27;
const lack = stoff('glatt', { farbe: '#16181b', rau: 0.18, metall: 0.1 }),
  eisen = stoff('metall', { farbe: '#5d6468', farbe2: '#464c50', rau: 0.5, metall: 0.45 });
const achse = (o: Bau, x: number, hinten: boolean): void => {
  o.nimm(stab([x, RAD, -0.62], [x, RAD, 0.62], 0.035, 8), eisen).nimm(
    rohr(
      [
        [x, 0.42, -0.5],
        [x, 0.56, -0.3],
        [x, 0.6, 0],
        [x, 0.56, 0.3],
        [x, 0.42, 0.5],
      ],
      0.028,
      { seg: 5, flach: 1.8 },
    ),
    eisen,
  );
  if (hinten)
    o.nimm(kugel(0.14, [0.8, 1, 1], 18), eisen, [x, RAD, 0]).nimm(
      stab([x, RAD, 0], [0.42, 0.62, 0], 0.035, 8),
      eisen,
    );
};
/** Sechs Montagestufen, jede für sich gebaut; zusammen ein fahrbereiter Wagen. Bug bei +x, Maße in Metern */
export const MODELL_T: ((o: Bau) => void)[] = [
  // Rahmen mit Achsen und Federn
  (o) => {
    for (const s of [-1, 1]) o.nimm(kasten(2.75, 0.08, 0.05, 0.006, 'x'), eisen, [0.02, 0.64, s * 0.29]);
    for (const x of [-1.32, -0.4, 0.45, 1.36])
      o.nimm(kasten(0.05, 0.07, x > 1 || x < -1 ? 0.95 : 0.6, 0.006), eisen, [x, 0.63, 0]);
    achse(o, -AH, true);
    achse(o, AH, false);
  },
  // Motor mit Getriebe
  (o) => {
    o.nimm(kasten(0.58, 0.34, 0.26, 0.02), 'guss', [0.92, 0.82, 0])
      .nimm(kasten(0.6, 0.07, 0.24, 0.01), 'guss', [0.92, 1.02, 0])
      .nimm(kasten(0.86, 0.18, 0.34, 0.04), eisen, [0.82, 0.62, 0])
      .nimm(
        lege(
          dreh(
            [
              [0.05, 0],
              [0.12, 0.05],
              [0.2, 0.36],
              [0.2, 0.44],
              [0, 0.44],
            ],
            20,
          ),
          [0, 0, 0],
          [0, 0, -90],
        ),
        eisen,
        [0.2, 0.72, 0],
      );
    for (let i = 0; i < 4; i++)
      o.nimm(zyl(0.02, 0.02, 0.1, 8), 'weiss', [0.7 + i * 0.15, 1.1, 0]).nimm(
        rohr(
          [
            [0.7 + i * 0.15, 0.92, 0.12],
            [0.7 + i * 0.15, 0.9, 0.22],
            [0.76, 0.84, 0.24],
          ],
          0.024,
          { seg: 7 },
        ),
        'rost',
      );
    for (const w of [0, 90, 180, 270])
      o.nimm(
        kasten(0.015, 0.17, 0.06, 0.004),
        'aluminium',
        [1.24, 0.86 + 0.09 * Math.cos(w * GRAD), 0.09 * Math.sin(w * GRAD)],
        [w, 0, 0],
      );
  },
  // Tank, Spritzwand, Lenkung
  (o) => {
    o.nimm(
      lege(zyl(0.17, 0.17, 0.86, 24, 0.02), [0, 0, 0], [90, 0, 0]),
      stoff('metall', { farbe: '#8d5a4a', farbe2: '#73473a', rau: 0.5, metall: 0.3 }),
      [-0.3, 0.86, 0],
    );
    o.nimm(kasten(0.04, 0.5, 0.74, 0.02), 'holz', [0.52, 0.94, 0])
      .nimm(stab([0.72, 0.62, -0.26], [0.02, 1.34, -0.26], 0.018, 8), eisen)
      .nimm(
        lege(ring(0.19, 0.016, 30, 7), [0, 0, 0], [0, 90, 0]),
        'holzDunkel',
        [0.02, 1.34, -0.26],
        [0, 0, -44],
      );
    for (const w of [0, 90, 180, 270])
      o.nimm(
        lege(stab([0, 0, 0], [0, 0.18 * Math.cos(w * GRAD), 0.18 * Math.sin(w * GRAD)], 0.01, 5), [0, 0, 0]),
        eisen,
        [0.02, 1.34, -0.26],
        [0, 0, -44],
      );
  },
  // Räder
  (o) => {
    for (const x of [-AH, AH])
      for (const s of [-1, 1])
        o.nimm(speichenrad(RAD - 0.035, { speichen: 12, felge: 0.05, breit: 0.05, nabe: 0.06 }), 'holz', [
          x,
          RAD,
          s * 0.69,
        ])
          .nimm(ring(RAD - 0.035, 0.036, 40, 8), stoff('gummi', { farbe: '#d5cfc0', farbe2: '#bdb7a8' }), [
            x,
            RAD,
            s * 0.69,
          ])
          .nimm(kugel(0.045, [1, 1, 0.8], 10), 'messing', [x, RAD, s * 0.75]);
  },
  // Kühler, Haube, Kotflügel, Lampen
  (o) => {
    o.nimm(kasten(0.1, 0.66, 0.62, 0.05), 'messing', [1.38, 0.98, 0])
      .nimm(
        quader(0.11, 0.5, 0.48, 'y'),
        stoff('gewebe', { farbe: '#2b2b28', farbe2: '#4a4a44', skala: 9 }),
        [1.385, 0.95, 0],
      )
      .nimm(zyl(0.05, 0.05, 0.06, 12), 'messing', [1.38, 1.33, 0]);
    o.nimm(
      lege(
        extr(
          [
            [-0.27, 0],
            [0.27, 0],
            [0.27, 0.36],
            [0.16, 0.5],
            [-0.16, 0.5],
            [-0.27, 0.36],
          ],
          0.8,
          { fase: 0.01 },
        ),
        [0, 0, 0],
        [0, 90, 0],
      ),
      lack,
      [0.94, 0.76, 0],
    );
    for (const s of [-1, 1]) {
      o.nimm(
        lege(
          dreh(
            [
              [0, 0],
              [0.09, 0.02],
              [0.105, 0.12],
              [0.1, 0.16],
              [0, 0.15],
            ],
            20,
          ),
          [0, 0, 0],
          [0, 0, -90],
        ),
        'messing',
        [1.36, 1.0, s * 0.44],
      );
      for (const [x, v, n] of [
        [AH, -30, 178],
        [-AH, 12, 196],
      ] as const)
        o.nimm(
          tuch(
            1,
            1,
            (a, c) => {
              const w = (v + (n - v) * a) * GRAD,
                R = RAD + 0.09 + (a > 0.9 ? 0.05 : 0);
              return [x + R * 1.08 * Math.cos(w), RAD + R * Math.sin(w), s * (0.56 + c * 0.26)];
            },
            18,
            1,
          ),
          stoff('glatt', { farbe: '#16181b', rau: 0.18, metall: 0.1, doppelseitig: true }),
        );
      o.nimm(kasten(1.5, 0.04, 0.26, 0.01), lack, [0, 0.36, s * 0.7]);
    }
  },
  // Karosserie
  (o) => {
    const prof: P2[] = [
      [-1.4, 0.7],
      [-1.46, 1.3],
      [-1.3, 1.42],
      [-0.72, 1.4],
      [-0.66, 1.1],
      [-0.36, 1.1],
      [-0.3, 1.36],
      [-0.12, 1.36],
      [-0.06, 1.1],
      [0.42, 1.1],
      [0.52, 1.2],
      [0.52, 0.7],
    ];
    for (const s of [-1, 1]) o.nimm(extr(prof, 0.04, { fase: 0.008 }), lack, [0, 0, s * 0.56]);
    o.nimm(quader(1.95, 0.05, 1.12, 'x'), lack, [-0.45, 0.72, 0])
      .nimm(quader(0.05, 0.66, 1.12, 'y'), lack, [-1.4, 1.02, 0])
      .nimm(kasten(0.04, 0.5, 1.12, 0.01), lack, [0.5, 0.95, 0]);
    const leder = stoff('leder', { farbe: '#2a2523', farbe2: '#1b1817', skala: 3 });
    for (const x of [-1.0, -0.12])
      o.nimm(kasten(0.46, 0.16, 1.04, 0.05), leder, [x, 0.98, 0]).nimm(
        kasten(0.14, 0.44, 1.04, 0.05),
        leder,
        [x - 0.28, 1.2, 0],
        [0, 0, 8],
      );
    o.nimm(kasten(0.3, 0.26, 1.2, 0.08), leder, [-1.52, 1.44, 0]);
    for (const s of [-1, 1])
      o.nimm(stab([0.5, 1.18, s * 0.5], [0.42, 1.82, s * 0.5], 0.014, 6), 'messing').nimm(
        rohr(
          [
            [-1.5, 1.5, s * 0.6],
            [-1.1, 1.66, s * 0.6],
            [-0.5, 1.5, s * 0.6],
          ],
          0.014,
          { seg: 5 },
        ),
        eisen,
      );
    for (const yy of [1.2, 1.5, 1.82])
      o.nimm(
        stab([0.5 - (yy - 1.18) * 0.125, yy, -0.5], [0.5 - (yy - 1.18) * 0.125, yy, 0.5], 0.012, 6),
        'messing',
      );
    o.nimm(
      lege(quader(0.012, 0.6, 0.98, 'y'), [0, 0, 0], [0, 0, 7]),
      stoff('glas', { deckkraft: 0.22 }),
      [0.46, 1.5, 0],
    );
  },
];
