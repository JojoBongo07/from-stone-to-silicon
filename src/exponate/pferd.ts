import { zufall, zwischen } from '../core/zufall.ts';
import { dreh, kugel, rohr, unruhe, type Bau } from '../three/kit.ts';
import { stoff } from '../three/stoff.ts';
import { linie } from './teile.ts';

/** Stehendes Pferd, Kopf nach +x, Widerrist bei etwa y = 1,5 */
export function pferdekoerper(b: Bau): void {
  const f = stoff('fell', { farbe: '#8d5d38', farbe2: '#744a2b', skala: 3.2, relief: 0.07 }),
    d = stoff('fell', { farbe: '#3a2a20', farbe2: '#1f1611', skala: 1.6, relief: 0.6 }),
    hell = stoff('fell', { farbe: '#b08a63', farbe2: '#8a5a35', skala: 1.5, relief: 0.2 }),
    huf = stoff('glatt', { farbe: '#2b231d', rau: 0.5 });
  // Rumpf, Kruppe, Schulter
  b.nimm(
    unruhe(
      rohr(
        [
          [-0.78, 1.16, 0],
          [-0.45, 1.17, 0],
          [0, 1.09, 0],
          [0.35, 1.1, 0],
          [0.62, 1.1, 0],
        ],
        (t) => 0.2 + 0.12 * Math.sin(Math.PI * (0.18 + t * 0.7)) ** 0.7 + 0.015 * Math.cos(t * 9),
        { seg: 30, stuecke: 60 },
      ),
      0.008,
      5,
    ),
    f,
  );
  for (const s of [-1, 1]) {
    b.nimm(kugel(0.29, [1.0, 1.12, 0.68], 26), f, [-0.56, 1.12, s * 0.09], [0, 0, 18]);
    b.nimm(kugel(0.27, [0.78, 1.18, 0.6], 26), f, [0.45, 1.08, s * 0.11], [0, 0, -16]);
    // Vorderbein und Hinterbein mit Gelenken
    const vor = s > 0 ? 0.1 : -0.04,
      rueck = s > 0 ? -0.06 : 0.07;
    b.nimm(
      rohr(
        [
          [0.45, 0.98, s * 0.15],
          [0.47 + vor * 0.5, 0.56, s * 0.145],
          [0.47 + vor, 0.17, s * 0.14],
          [0.5 + vor * 1.1, 0.09, s * 0.14],
        ],
        (t) =>
          0.115 -
          0.075 * Math.min(1, t * 1.35) +
          0.014 * Math.exp(-(((t - 0.47) / 0.06) ** 2)) +
          0.012 * Math.exp(-(((t - 0.9) / 0.05) ** 2)),
        { seg: 16, stuecke: 40 },
      ),
      f,
    );
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.074, 0],
          [0.056, 0.1],
          [0, 0.11],
        ],
        20,
      ),
      huf,
      [0.52 + vor * 1.1, 0, s * 0.14],
    );
    b.nimm(
      rohr(
        [
          [-0.58, 1.0, s * 0.14],
          [-0.47 + rueck * 0.4, 0.78, s * 0.15],
          [-0.72 + rueck, 0.52, s * 0.145],
          [-0.66 + rueck, 0.18, s * 0.14],
          [-0.61 + rueck, 0.09, s * 0.14],
        ],
        (t) =>
          0.16 -
          0.118 * Math.min(1, t * 1.6) +
          0.018 * Math.exp(-(((t - 0.56) / 0.05) ** 2)) +
          0.012 * Math.exp(-(((t - 0.92) / 0.04) ** 2)),
        { seg: 16, stuecke: 50 },
      ),
      f,
    );
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.074, 0],
          [0.056, 0.1],
          [0, 0.11],
        ],
        20,
      ),
      huf,
      [-0.59 + rueck, 0, s * 0.14],
    );
    b.nimm(
      dreh(
        [
          [0.036, 0],
          [0.03, 0.07],
          [0, 0.15],
        ],
        12,
      ),
      f,
      [0.98, 1.98, s * 0.062],
      [s * 14, 0, -6],
      [1, 1, 0.55],
    );
    b.nimm(kugel(0.022), huf, [1.12, 1.87, s * 0.092]);
    b.nimm(kugel(0.014), huf, [1.39, 1.545, s * 0.045]);
  }
  // Hals und Kopf
  b.nimm(
    rohr(
      [
        [0.4, 1.17, 0],
        [0.7, 1.45, 0],
        [0.88, 1.72, 0],
        [1.0, 1.93, 0],
      ],
      (t) => 0.265 - 0.15 * t,
      { seg: 24, stuecke: 40, flach: 0.62 },
    ),
    f,
  );
  b.nimm(
    rohr(
      [
        [0.96, 1.93, 0],
        [1.1, 1.82, 0],
        [1.26, 1.66, 0],
        [1.4, 1.5, 0],
      ],
      (t) => 0.128 - 0.062 * t + 0.02 * Math.sin(t * 3),
      { seg: 22, stuecke: 40, flach: 0.8 },
    ),
    f,
  );
  b.nimm(kugel(0.115, [1.15, 0.85, 0.72]), f, [1.07, 1.77, 0], [0, 0, -44]);
  b.nimm(kugel(0.078, [1.05, 0.95, 0.9]), hell, [1.39, 1.51, 0], [0, 0, -40]);
  // Stehmähne und Schweif
  const kamm = linie(
    [
      [0.5, 1.45, 0],
      [0.68, 1.66, 0],
      [0.84, 1.88, 0],
      [0.96, 2.04, 0],
      [1.05, 2.0, 0],
    ],
    60,
  );
  const z = zufall(3);
  for (let i = 0; i < 59; i++)
    for (const s of [-1, 1]) {
      const p = kamm[i]!;
      b.nimm(
        rohr(
          [
            [p[0] + 0.05, p[1] - 0.08, s * 0.012],
            [p[0] - 0.02, p[1] + 0.05, s * 0.018],
            [p[0] - 0.07 + zwischen(z, -0.02, 0.02), p[1] + 0.12, s * zwischen(z, 0.005, 0.04)],
          ],
          (t) => 0.02 * (1 - 0.7 * t),
          { seg: 5, stuecke: 5 },
        ),
        d,
      );
    }
  for (let i = 0; i < 26; i++) {
    const a = zwischen(z, -0.05, 0.05),
      c = zwischen(z, -0.05, 0.05);
    b.nimm(
      rohr(
        [
          [-0.93, 1.26, a * 0.3],
          [-1.05 + c * 0.5, 1.08, a],
          [-1.06 + c, 0.75, a * 1.4],
          [-1.02 + c * 1.3, 0.42 + z() * 0.12, a],
        ],
        (t) => 0.022 * (1 - 0.6 * t),
        { seg: 5, stuecke: 12 },
      ),
      d,
    );
  }
}
