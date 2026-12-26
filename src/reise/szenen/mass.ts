import * as THREE from 'three';
import { figur, type FigurWahl } from '../../three/figuren.ts';
import {
  Bau,
  GRAD,
  blatt,
  dreh,
  extr,
  kasten,
  kugel,
  lege,
  polar,
  quader,
  ring,
  rohr,
  zyl,
  type V3,
} from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  busch,
  gras,
  huegel,
  laubbaum,
  randStoff,
  stab,
  sterne,
  streu,
  stufe,
} from '../../three/landschaft.ts';
import { feldstein } from '../../three/natur.ts';
import { stoff } from '../../three/stoff.ts';
import { tier } from '../../three/tiere.ts';
import type { Szenenbau } from '../welt.ts';
import { Platz, fass, fenster, gelaender, hocker, leiter, nachtglas, rumpf, segel, tisch } from './teile.ts';

/** Abend in Greenwich: das aufgeschnittene Achteckzimmer mit zwei Langpendeluhren, draußen Fernrohr, Luftpumpe, Apfelbaum. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 17;
  const h = huegel(29, 0.35, 6);
  const themse = (x: number, z: number): number =>
    stufe(9.6, 11.0, -x * 0.86 - z * 0.34 + 0.7 * Math.sin(z * 0.24));
  const gel = new Gelaende(
    r,
    (x, z) => {
      // Der Hügel: oben flach, zum Fluss steil, nach vorn sanft
      const k =
        3.2 *
        stufe(10.2, 4.6, -x * 0.86 - z * 0.34) *
        (1 - 0.72 * stufe(5.5, 15, z)) *
        (1 - 0.35 * stufe(7, 16, Math.abs(x)));
      return (
        (k + h(x, z) * stufe(8, 13, Math.hypot(x, z)) * (1 - themse(x, z))) * (1 - themse(x, z)) -
        1.5 * themse(x, z)
      );
    },
    -0.55,
  );
  const weg = (x: number, z: number): number =>
    Math.max(
      stufe(5.6, 4.6, Math.hypot(x + 1.2, z + 0.4)),
      stufe(1.3, 0.8, Math.abs(x + 1.6 - Math.sin(z * 0.3) * 1.2)) * stufe(2, 4, z),
    );
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#9c8a68', farbe2: '#b7a47c', farbe3: '#7b9552', skala: 0.8 }),
      (x, z) => 0.95 * (1 - weg(x, z)),
      120,
    ),
  );
  g.add(gel.rand(randStoff('#6d5f48', '#b9b09a', '#35505a'), 2.3));
  g.add(gel.spiegel({ farbe: '#3b5566', farbe2: '#c9a084', skala: 0.4 }));

  const b = new Bau(),
    y = (x: number, q: number): number => gel.y(x, q);
  const back = stoff('mauer', {
    farbe: '#a55a42',
    farbe2: '#84432f',
    farbe3: '#c9b59a',
    p: [0.46, 0.15, 0.02, 0],
  });
  const eckstein = stoff('stein', { farbe: '#d8cdb4', farbe2: '#bfb294' }),
    blei = stoff('metall', { farbe: '#70767a', farbe2: '#565c60', rau: 0.7, metall: 0.35 });
  const taefel = stoff('holz', { farbe: '#6f4a2c', farbe2: '#4b2f1a' }),
    diele = stoff('dielen', { farbe: '#a87d50', farbe2: '#8a623c', p: [0.26, 0, 0.018, 0] });
  const HAUT = ['#d8ae8c', '#c99a76', '#e0bb9a'],
    ROCK = ['#4a3a34', '#5b2f2c', '#39464f', '#5a5236', '#4c3d52'];
  let zahl = 0;
  const mensch = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] => {
    zahl++;
    return figur(b, p, d, {
      farbe: HAUT[zahl % 3]!,
      gewand: 'lang',
      gewandfarbe: ROCK[zahl % 5]!,
      haltung: 'stehen',
      groesse: 1.62 + (zahl % 3) * 0.05,
      ...w,
    });
  };

  /* -------------------------------------------------------------- Flamsteed House */
  const G = y(-1.2, -2.6),
    H = new Platz(b, [-1.4, G - 0.1, -3.0], 16);
  const B = 8.6,
    T = 5.4,
    EG = 3.0;
  // Erdgeschoss
  H.nimm(quader(B, EG, T, 'y'), back, [0, EG / 2, 0])
    .nimm(kasten(B + 0.3, 0.3, T + 0.3, 0.04), eckstein, [0, 0.15, 0])
    .nimm(kasten(B + 0.3, 0.22, T + 0.3, 0.05), eckstein, [0, EG + 0.02, 0]);
  for (const x of [-3.2, -1.7, 1.7, 3.2])
    fenster(H, [x, 1.7, T / 2 + 0.02], 0.8, 1.5, {
      glas: x > 0 ? nachtglas('#ffb45c', 0.9) : undefined,
      sprossen: [3, 4],
      sims: eckstein,
    });
  H.nimm(quader(1.15, 2.2, 0.12, 'y'), taefel, [0, 1.25, T / 2 + 0.02]).nimm(
    extr(
      [
        [-0.95, 0],
        [0.95, 0],
        [0, 0.5],
      ],
      0.26,
    ),
    eckstein,
    [0, 2.42, T / 2 + 0.1],
  );
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      for (let i = 0; i < 8; i++)
        H.nimm(kasten(0.34 + (i % 2) * 0.16, 0.34, 0.34 + ((i + 1) % 2) * 0.16, 0.02), eckstein, [
          s * (B / 2 - 0.12),
          0.48 + i * 0.35,
          q * (T / 2 - 0.12),
        ]);
  for (let i = 0; i < 4; i++)
    H.nimm(kasten(1.8 + i * 0.36, 0.16, 0.36, 0.02), eckstein, [
      0,
      0.22 - i * 0.15 + 0.14,
      T / 2 + 0.36 + i * 0.3,
    ]);
  // Achteckzimmer: hinten und seitlich Wände mit hohen Fenstern, vorn offen; Decke fehlt zur Hälfte
  const R8 = 3.15,
    H8 = 6.1,
    Y0 = EG + 0.14;
  const seite = (i: number): { m: V3; d: number } => {
    const w = i * 45,
      p = polar(R8 * Math.cos(22.5 * GRAD), w);
    return { m: [p[0], Y0, p[2]], d: 90 - w };
  };
  const breit = 2 * R8 * Math.sin(22.5 * GRAD);
  H.nimm(
    lege(
      dreh(
        [
          [0, 0],
          [R8 + 0.2, 0],
          [R8 + 0.2, 0.12],
          [0, 0.12],
        ],
        8,
      ),
      [0, 0, 0],
      [0, 22.5, 0],
    ),
    diele,
    [0, Y0 - 0.1, 0],
  );
  const putz = stoff('lehm', {
    farbe: '#d9cdb2',
    farbe2: '#c4b592',
    farbe3: '#e8dfca',
    skala: 0.5,
    relief: 0.3,
  });
  for (let i = 0; i < 8; i++) {
    // 90° zeigt nach +z, dort bleibt das Zimmer offen
    if (i === 1 || i === 2 || i === 3) continue;
    const { m, d } = seite(i),
      W = new Platz(b, H.welt(m), H.dreh + d);
    // Innenwand (Putz) und Außenwand (Backstein) mit Fensteröffnung
    for (const [off, st] of [
      [0.0, putz],
      [0.17, back],
    ] as const) {
      W.nimm(quader(0.36, H8, 0.16, 'y'), st, [-breit / 2 + 0.18, H8 / 2, off]).nimm(
        quader(0.36, H8, 0.16, 'y'),
        st,
        [breit / 2 - 0.18, H8 / 2, off],
      );
      W.nimm(quader(breit, 1.0, 0.16, 'y'), st, [0, 0.5, off]).nimm(quader(breit, 0.8, 0.16, 'y'), st, [
        0,
        H8 - 0.4,
        off,
      ]);
    }
    if (i === 6) {
      // Die Wand mit der Tür: geschlossen, darin die beiden Uhren
      W.nimm(quader(breit - 0.6, H8 - 1.6, 0.16, 'y'), putz, [0, H8 / 2 + 0.1, 0])
        .nimm(quader(breit - 0.1, 2.5, 0.05, 'y'), taefel, [0, 1.25, -0.1])
        .nimm(quader(0.78, 2.1, 0.06, 'y'), 'holzDunkel', [0, 1.05, -0.14]);
      W.nimm(kasten(breit + 0.22, 0.26, 0.6, 0.05), eckstein, [0, H8 + 0.06, 0.1]);
      continue;
    }
    fenster(W, [0, 3.15, 0.08], breit - 0.76, 4.1, {
      glas: stoff('glatt', { farbe: '#59718a', glut: '#c98a5c', glutstaerke: 0.35, rau: 0.15 }),
      sprossen: [4, 8],
      rahmen: 'weiss',
    });
    W.nimm(kasten(breit + 0.22, 0.26, 0.6, 0.05), eckstein, [0, H8 + 0.06, 0.1]);
    W.nimm(quader(breit - 0.1, 0.85, 0.06, 'y'), taefel, [0, 0.45, -0.1]);
  }
  // Attika und zwei Ecktürmchen
  for (const s of [-1, 1]) {
    const P = new Platz(b, H.welt([s * (B / 2 - 0.75), Y0, -T / 2 + 0.75]), H.dreh);
    P.nimm(quader(1.5, 2.9, 1.5, 'y'), back, [0, 1.45, 0])
      .nimm(kasten(1.75, 0.2, 1.75, 0.04), eckstein, [0, 2.95, 0])
      .nimm(
        dreh(
          [
            [1.05, 0],
            [0.98, 0.34],
            [0.6, 0.86],
            [0.12, 1.1],
            [0.05, 1.5],
            [0, 1.52],
          ],
          4,
        ),
        blei,
        [0, 3.04, 0],
        [0, 45, 0],
      )
      .nimm(kugel(0.12, [1, 1, 1], 12), 'gold', [0, 4.62, 0]);
    fenster(P, [0, 1.6, 0.77], 0.6, 1.1, { sprossen: [2, 3], sims: eckstein });
  }
  gelaender(
    b,
    (
      [
        [-B / 2 + 0.2, Y0, T / 2 - 0.2],
        [B / 2 - 0.2, Y0, T / 2 - 0.2],
      ] as V3[]
    ).map((p) => H.welt(p)),
    0.75,
    'weiss',
    { r: 0.05, abstand: 0.4, stangen: [0.98] },
  );

  /* Zwei Uhren an der Rückwand; die knapp vier Meter langen Pendel hängen offen darüber */
  const { m: um } = seite(6),
    UZ = um[2] + 0.3;
  const pendel: THREE.Group[] = [],
    zeiger: THREE.Group[] = [];
  const ziffer = blatt(0.56, 0.56, 256, (c, w) => {
    c.fillStyle = '#efe8d4';
    c.beginPath();
    c.arc(w / 2, w / 2, w / 2, 0, 7);
    c.fill();
    c.strokeStyle = c.fillStyle = '#1f1a16';
    c.lineWidth = w * 0.012;
    for (const q of [0.47, 0.37]) {
      c.beginPath();
      c.arc(w / 2, w / 2, w * q, 0, 7);
      c.stroke();
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2,
        l = i % 5 ? 0.445 : 0.39;
      c.beginPath();
      c.moveTo(w / 2 + Math.sin(a) * w * 0.47, w / 2 - Math.cos(a) * w * 0.47);
      c.lineTo(w / 2 + Math.sin(a) * w * l, w / 2 - Math.cos(a) * w * l);
      c.stroke();
    }
  });
  for (const s of [-1, 1]) {
    const x = s * 0.8;
    H.nimm(kasten(0.7, 0.78, 0.26, 0.03), 'holzHell', [x, Y0 + 1.24, UZ]).nimm(
      kasten(0.8, 0.06, 0.32, 0.01),
      taefel,
      [x, Y0 + 1.66, UZ],
    );
    const z = ziffer.clone();
    b.dazu(z, H.welt([x, Y0 + 1.24, UZ + 0.14]), [0, H.dreh, 0]);
    zeiger.push(
      H.teil(
        'zeiger',
        (o) =>
          void o
            .nimm(stab([0, -0.05, 0], [0, 0.23, 0], 0.008, 5), 'schwarz')
            .nimm(kugel(0.02, [1, 1, 1], 8), 'messing'),
        [x, Y0 + 1.24, UZ + 0.16],
      ),
    );
    // Pendel über der Uhr, 3,96 m lang, Aufhängung unter der Decke
    H.nimm(kasten(0.3, 0.14, 0.24, 0.02), 'messing', [x, Y0 + H8 - 0.18, UZ]);
    pendel.push(
      H.teil(
        'pendel',
        (o) =>
          void o.nimm(stab([0, 0, 0], [0, -4.1, 0], 0.018, 6), 'messing').nimm(
            lege(
              dreh(
                [
                  [0, -0.07],
                  [0.17, -0.04],
                  [0.2, 0],
                  [0.17, 0.04],
                  [0, 0.07],
                ],
                28,
              ),
              [0, 0, 0],
              [90, 0, 0],
            ),
            'messing',
            [0, -3.96, 0],
          ),
        [x, Y0 + H8 - 0.24, UZ + 0.04],
      ),
    );
  }
  // Fernrohr auf der Leiter am offenen Fenster, Beobachter, Schreiber am Pult
  const FR = new Platz(b, H.welt([-1.3, Y0, 0.3]), H.dreh + 32);
  for (const s of [-1, 1]) FR.nimm(stab([s * 0.34, 0, 0.1], [0, 2.6, 0], 0.035), taefel);
  FR.nimm(stab([0, 0, -0.7], [0, 2.6, 0], 0.035), taefel);
  for (let i = 1; i < 6; i++)
    FR.nimm(
      stab(
        [-0.34 + i * 0.056, i * 0.42, 0.1 - i * 0.016],
        [0.34 - i * 0.056, i * 0.42, 0.1 - i * 0.016],
        0.018,
        5,
      ),
      taefel,
    );
  FR.nimm(
    rohr(
      [
        [0, 1.45, 1.35],
        [0, 2.95, -1.7],
      ],
      0.075,
      { seg: 14 },
    ),
    stoff('leder', { farbe: '#6b2f26', farbe2: '#4d1f19' }),
  );
  for (const t of [0, 0.5, 1])
    FR.nimm(lege(ring(0.08, 0.018, 20, 6), [0, 0, 0], [26, 0, 0]), 'messing', [
      0,
      1.45 + 1.5 * t,
      1.35 - 3.05 * t,
    ]);
  mensch(FR.welt([0.0, 0, 1.75]), FR.dreh + 180, {
    haltung: {
      huefte: [0, 0.82, -0.1],
      schulter: [0, 1.32, 0.02],
      haende: [
        [0.12, 1.42, 0.36],
        [-0.14, 1.36, 0.34],
      ],
      fuesse: [
        [0.13, 0, 0.1],
        [-0.13, 0, -0.28],
      ],
    },
    gewandfarbe: '#5b2f2c',
  });
  tisch(H, [1.75, Y0, 0.7], 1.3, 0.75, 0.78, taefel, -20);
  H.nimm(kasten(0.5, 0.02, 0.36, 0.004), 'papier', [1.7, Y0 + 0.8, 0.72], [0, -10, 0])
    .nimm(kasten(0.3, 0.1, 0.22, 0.01), 'leder', [2.15, Y0 + 0.83, 0.55], [0, 14, 0])
    .nimm(kugel(0.17, [1, 1, 1], 20), stoff('glatt', { farbe: '#b79d6a' }), [1.3, Y0 + 0.99, 0.6])
    .nimm(lege(ring(0.2, 0.012, 30, 6), [0, 0, 0], [0, 0, 0]), 'messing', [1.3, Y0 + 0.99, 0.6]);
  const [sh] = mensch(H.welt([1.95, Y0 + 0.02, 1.35]), H.dreh + 170, {
    haltung: 'hochsitz',
    gewandfarbe: '#39464f',
  });
  hocker(H, [1.95, Y0 + 0.02, 1.35], 0.46, taefel);
  b.nimm(stab(sh, [sh[0] + 0.05, sh[1] + 0.2, sh[2] + 0.02], 0.008, 5), 'elfenbein');
  mensch(H.welt([0.05, Y0, -1.35]), H.dreh + 176, { haltung: 'zeigen', gewandfarbe: '#4c3d52' });
  // Kerzen
  const kerze = (P: Platz, p: V3): void => {
    P.nimm(zyl(0.022, 0.022, 0.16, 10), 'elfenbein', [p[0], p[1] + 0.08, p[2]])
      .nimm(
        dreh(
          [
            [0.02, 0],
            [0.075, 0.015],
            [0.07, 0.03],
            [0, 0.03],
          ],
          14,
        ),
        'messing',
        p,
      )
      .nimm(
        kugel(0.018, [0.8, 2.2, 0.8], 8),
        stoff('glatt', { farbe: '#ffe7b0', glut: '#ffb84a', glutstaerke: 5 }),
        [p[0], p[1] + 0.2, p[2]],
      );
  };
  kerze(H, [1.42, Y0 + 0.78, 1.0]);
  kerze(H, [2.2, Y0 + 0.78, 0.95]);
  const licht = new THREE.PointLight('#ffb45c', 26, 0, 2);
  licht.position.set(...H.welt([0.7, Y0 + 2.6, 0.9]));
  g.add(licht);

  /* -------------------------------------------------------------- Mastfernrohr im Hof */
  const MA: V3 = [7.6, y(7.6, -2.4), -2.4];
  b.nimm(stab([MA[0], MA[1] - 0.3, MA[2]], [MA[0], MA[1] + 9.4, MA[2]], 0.14, 12), 'holz');
  for (const w of [30, 150, 270])
    b.nimm(
      stab(
        [MA[0], MA[1] + 9.0, MA[2]],
        [
          MA[0] + Math.cos(w * GRAD) * 3.6,
          y(MA[0] + Math.cos(w * GRAD) * 3.6, MA[2] + Math.sin(w * GRAD) * 3.6),
          MA[2] + Math.sin(w * GRAD) * 3.6,
        ],
        0.018,
        5,
      ),
      'seil',
    );
  const FA: V3 = [MA[0] - 5.0, MA[1] + 1.5, MA[2] + 4.6],
    FB: V3 = [MA[0] + 3.4, MA[1] + 7.6, MA[2] - 3.4];
  const auf = (t: number, d = 0): V3 => [
    FA[0] + (FB[0] - FA[0]) * t,
    FA[1] + (FB[1] - FA[1]) * t + d,
    FA[2] + (FB[2] - FA[2]) * t,
  ];
  b.nimm(stab(FA, FB, 0.09, 8), 'holzHell');
  for (let i = 0; i <= 9; i++)
    b.nimm(lege(ring(0.17, 0.02, 16, 5), [0, 0, 0], [0, 45, 0]), 'holzDunkel', auf(i / 9, 0.2));
  b.nimm(stab(auf(0, 0.2), auf(0.08, 0.2), 0.07, 12), 'messing').nimm(
    stab(auf(0.95, 0.2), auf(1, 0.2), 0.12, 14),
    'messing',
  );
  for (const t of [0.12, 0.5, 0.88]) b.nimm(stab(auf(t), [MA[0], MA[1] + 9.2, MA[2]], 0.012, 4), 'seil');
  const fb: V3 = [FA[0] - 0.45, 0, FA[2] + 0.42];
  mensch([fb[0], y(fb[0], fb[2]), fb[2]], 134, {
    haltung: {
      huefte: [0, 0.8, -0.06],
      schulter: [0, 1.3, 0.04],
      haende: [
        [0.1, 1.4, 0.38],
        [-0.12, 1.34, 0.36],
      ],
      fuesse: [
        [0.13, 0, 0.12],
        [-0.13, 0, -0.26],
      ],
    },
    gewandfarbe: '#39464f',
    hut: 'krempe',
    hutfarbe: '#241f1d',
  });

  /* -------------------------------------------------------------- Tisch der Royal Society: Luftpumpe, Mikroskop, Halbkugeln */
  const VX: V3 = [1.2, y(1.2, 5.2), 5.2],
    V = new Platz(b, VX, 6);
  tisch(V, [-1.5, 0, 0], 1.9, 0.9, 0.8, taefel);
  // Mikroskop nach Hooke mit Öllampe und Schusterkugel
  const MI = new Platz(b, V.welt([-1.95, 0.8, 0.05]), V.dreh + 194);
  MI.nimm(
    dreh(
      [
        [0.15, 0],
        [0.15, 0.03],
        [0.05, 0.05],
        [0, 0.05],
      ],
      20,
    ),
    taefel,
  )
    .nimm(stab([0, 0.03, -0.1], [0, 0.5, -0.1], 0.014), 'messing')
    .nimm(stab([0, 0.36, -0.1], [0, 0.34, 0.02], 0.014), 'messing');
  MI.nimm(
    rohr(
      [
        [0, 0.12, 0.05],
        [0, 0.56, -0.05],
      ],
      (t) => (t < 0.14 ? 0.022 : 0.05),
      { seg: 16 },
    ),
    stoff('leder', { farbe: '#7d3328', farbe2: '#58211a' }),
  )
    .nimm(lege(ring(0.05, 0.012, 20, 6), [0, 0, 0], [80, 0, 0]), 'gold', [0, 0.52, -0.04])
    .nimm(lege(ring(0.05, 0.012, 20, 6), [0, 0, 0], [80, 0, 0]), 'gold', [0, 0.24, 0.02]);
  V.nimm(kugel(0.1, [1, 1, 1], 20), stoff('glas', { deckkraft: 0.35 }), [-1.5, 1.08, 0.2]).nimm(
    stab([-1.5, 0.8, 0.2], [-1.5, 0.98, 0.2], 0.012),
    'messing',
  );
  kerze(V, [-1.22, 0.8, 0.3]);
  V.nimm(kasten(0.42, 0.012, 0.56, 0.003), 'papier', [-0.95, 0.81, 0.1], [0, -8, 0]);
  const floh = blatt(0.36, 0.26, 192, (c, w, hh) => {
    c.fillStyle = '#efe6cf';
    c.fillRect(0, 0, w, hh);
    c.strokeStyle = '#2a211b';
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.ellipse(
        w * (0.26 + i * 0.055),
        hh * 0.42,
        w * 0.05,
        hh * (0.12 + 0.02 * Math.sin((i / 8) * Math.PI) * 8),
        0.2,
        0,
        7,
      );
      c.stroke();
    }
    for (const [x0, x1, y1] of [
      [0.32, 0.2, 0.86],
      [0.42, 0.34, 0.92],
      [0.54, 0.66, 0.94],
    ] as const) {
      c.beginPath();
      c.moveTo(w * x0, hh * 0.6);
      c.lineTo(w * (x0 + x1) * 0.52, hh * 0.72);
      c.lineTo(w * x1, hh * y1);
      c.stroke();
    }
  });
  floh.rotation.order = 'YXZ';
  b.dazu(floh, V.welt([-0.95, 0.822, 0.1]));
  floh.rotation.set(-90 * GRAD, (V.dreh - 8) * GRAD, 0);
  mensch(V.welt([-1.95, 0, -0.72]), V.dreh + 6, {
    haltung: {
      huefte: [0, 0.8, -0.08],
      schulter: [0, 1.26, 0.14],
      kopf: [0, 0.17, 0.17],
      haende: [
        [0.16, 1.0, 0.44],
        [-0.16, 1.0, 0.44],
      ],
      fuesse: [
        [0.13, 0, 0.1],
        [-0.13, 0, -0.24],
      ],
    },
    gewandfarbe: '#5a5236',
  });
  // Luftpumpe nach Boyle und Hooke: Glaskugel mit Vogelfeder und Glocke, Zylinder, Kurbel
  const LP = new Platz(b, V.welt([1.1, 0, -0.1]), V.dreh - 8);
  for (const [x, q] of [
    [-0.34, -0.3],
    [0.34, -0.3],
    [-0.34, 0.3],
    [0.34, 0.3],
  ] as const)
    LP.nimm(stab([x, 0, q], [x * 0.62, 0.98, q * 0.62], 0.035), taefel);
  LP.nimm(kasten(0.72, 0.07, 0.62, 0.02), taefel, [0, 0.99, 0])
    .nimm(zyl(0.09, 0.09, 0.62, 20), 'messing', [0, 0.62, 0])
    .nimm(zyl(0.035, 0.05, 0.16, 14), 'messing', [0, 1.1, 0]);
  LP.nimm(kugel(0.36, [1, 1.08, 1], 30), stoff('glas', { deckkraft: 0.26 }), [0, 1.54, 0])
    .nimm(ring(0.1, 0.022, 20, 6), 'messing', [0, 1.19, 0], [90, 0, 0])
    .nimm(zyl(0.06, 0.08, 0.07, 16), 'messing', [0, 1.95, 0]);
  LP.nimm(stab([0, 1.9, 0], [0, 1.66, 0], 0.005, 4), 'seil').nimm(
    dreh(
      [
        [0.075, 0],
        [0.06, 0.05],
        [0.035, 0.09],
        [0, 0.1],
      ],
      16,
    ),
    'messing',
    [0, 1.56, 0],
  );
  LP.nimm(stab([0, 0.06, 0], [0, 0.34, 0], 0.022), 'eisen').nimm(
    lege(ring(0.13, 0.02, 20, 6), [0, 0, 0], [0, 0, 0]),
    'eisen',
    [0, 0.28, 0.12],
  );
  const kurbel = LP.teil(
    'kurbel',
    (o) =>
      void o
        .nimm(stab([0, 0, 0], [0, 0.26, 0], 0.014), 'eisen')
        .nimm(stab([0, 0.26, 0], [0, 0.26, 0.16], 0.02), 'holz')
        .nimm(stab([0, 0, -0.1], [0, 0, 0.04], 0.018), 'eisen'),
    [0, 0.28, 0.2],
  );
  mensch(LP.welt([0.85, 0, 0.35]), LP.dreh - 100, { haltung: 'arbeiten', gewandfarbe: '#4a3a34' });
  mensch(LP.welt([0.4, 0, -1.0]), LP.dreh - 8, {
    haltung: 'zeigen',
    gewandfarbe: '#4c3d52',
    hut: 'krempe',
    hutfarbe: '#241f1d',
  });
  mensch(V.welt([0.1, 0, -1.1]), V.dreh + 20, { gewandfarbe: '#5b2f2c' });

  // Magdeburger Halbkugeln: Pferde ziehen von beiden Seiten
  const KZ = 9.6,
    KX = -2.6,
    KP = new Platz(b, [KX, y(KX, KZ), KZ], -10);
  KP.nimm(kugel(0.31, [1, 1, 1], 28), 'kupfer', [0, 0.98, 0]).nimm(
    lege(ring(0.315, 0.035, 30, 8), [0, 0, 0], [0, 90, 0]),
    'messing',
    [0, 0.98, 0],
  );
  KP.nimm(stab([0, 0, 0.5], [0, 0.72, 0.1], 0.04), 'holz').nimm(
    stab([0, 0, -0.5], [0, 0.72, -0.1], 0.04),
    'holz',
  );
  for (const s of [-1, 1]) {
    KP.nimm(lege(ring(0.09, 0.02, 16, 6), [0, 0, 0], [0, 0, 0]), 'eisen', [s * 0.4, 0.98, 0]);
    for (const [i, q] of [
      [0, -0.42],
      [0, 0.42],
      [1, -0.42],
      [1, 0.42],
    ] as const) {
      const p = KP.welt([s * (2.0 + i * 2.15), 0, q]);
      tier(b, 'pferd', [p[0], y(p[0], p[2]), p[2]], KP.dreh + (s > 0 ? 0 : 180), {
        mass: 0.9,
        farbe: ['#5a3d2a', '#7a5a3e', '#3b2d24', '#8d7355'][(i * 2 + (q > 0 ? 1 : 0) + (s > 0 ? 1 : 0)) % 4]!,
        schritt: 0.8,
      });
      if (!i) KP.nimm(stab([s * 0.48, 0.98, 0], [s * 1.15, 0.95, q], 0.018, 5), 'seil');
      KP.nimm(stab([s * (1.15 + i * 2.15), 0.95, q], [s * (2.6 + i * 2.15), 0.95, q], 0.014, 5), 'seil');
    }
    const k = KP.welt([s * 5.0, 0, 1.2]);
    mensch([k[0], y(k[0], k[2]), k[2]], KP.dreh + (s > 0 ? 200 : 160), {
      haltung: 'heben',
      gewand: 'hose',
      gewandfarbe: '#6a5a3e',
      hut: 'krempe',
      hutfarbe: '#33291f',
    });
  }

  /* -------------------------------------------------------------- Apfelbaum mit Lesendem; der Mond geht auf */
  const AB: V3 = [9.6, y(9.6, 5.8), 5.8];
  laubbaum(b, AB, 4.6, 11, LAUB.frisch);
  const apfel = stoff('glatt', { farbe: '#b5352a', rau: 0.35 });
  for (let i = 0; i < 26; i++) {
    const w = i * 137.5,
      d = 0.5 + 1.15 * Math.sqrt(i / 26);
    b.nimm(kugel(0.085, [1, 0.92, 1], 10), apfel, [
      AB[0] + Math.cos(w * GRAD) * d,
      AB[1] + 2.3 + 0.5 * Math.sin(i * 1.7),
      AB[2] + Math.sin(w * GRAD) * d,
    ]);
  }
  for (const [x, q] of [
    [0.9, 1.3],
    [-0.6, 1.6],
    [1.6, 0.4],
  ] as const)
    b.nimm(kugel(0.085, [1, 0.92, 1], 10), apfel, [AB[0] + x, y(AB[0] + x, AB[2] + q) + 0.07, AB[2] + q]);
  mensch([AB[0] - 0.75, y(AB[0] - 0.75, AB[2] + 0.55), AB[2] + 0.55], -50, {
    haltung: 'schneidersitz',
    gewandfarbe: '#33424f',
  });
  const fall = b.teil(
    'apfel',
    (o) =>
      void o
        .nimm(kugel(0.1, [1, 0.92, 1], 12), apfel)
        .nimm(stab([0, 0.08, 0], [0.02, 0.16, 0], 0.008, 4), 'holzDunkel'),
    [AB[0] - 1.35, AB[1] + 2.2, AB[2] + 0.95],
  );
  const mond = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 40, 28),
    stoff('stein', { farbe: '#e9e2cf', farbe2: '#bdb6a5', farbe3: '#f6f1e4', skala: 1.1, relief: 0.5 }),
  );
  mond.position.set(13.4, 11.2, -9);
  const mg = mond.geometry,
    lage = mg.getAttribute('position');
  mg.setAttribute(
    'aTex',
    new THREE.Float32BufferAttribute(
      Array.from({ length: lage.count }, (_, i) => [lage.getX(i), lage.getY(i), lage.getZ(i), 0]).flat(),
      4,
    ),
  );
  g.add(mond);

  /* -------------------------------------------------------------- Themse mit Schiff, Park */
  const SF = new Platz(b, [-13.0, -1.05, 1.4], 68),
    sm = { lang: 6.4, breit: 1.9, hoch: 1.25, bug: 0.7, heck: 1.2, spiegel: 0.55, flach: 0.15 };
  SF.nimm(
    rumpf(sm).schale,
    stoff('dielen', { farbe: '#6f4a2c', farbe2: '#4d3018', p: [0.18, 0, 0.016, 0], doppelseitig: true }),
  );
  const leinen = stoff('gewebe', {
    farbe: '#e9d9bc',
    farbe2: '#d2bd98',
    doppelseitig: true,
    skala: 4,
    relief: 0.3,
  });
  for (const [x, hh] of [
    [1.7, 5.0],
    [0, 6.0],
    [-1.8, 4.6],
  ] as const) {
    SF.nimm(stab([x, 0.5, 0], [x, hh, 0], 0.06), 'holz');
    for (const [y0, y1, w] of [
      [1.7, 3.3, 1.35],
      [3.4, hh - 0.4, 1.0],
    ] as const)
      SF.nimm(stab([x, y1, -w], [x, y1, w], 0.03), 'holz').nimm(
        segel(
          [
            [x, y0, w],
            [x, y0, -w],
            [x, y1, -w * 0.85],
            [x, y1, w * 0.85],
          ],
          [0.35, 0, 0],
        ),
        leinen,
      );
  }
  for (const [x, q, k, i] of [
    [-7.6, -7.8, 4.8, 3],
    [-3.4, -12.6, 4.6, 5],
    [13.2, -5.4, 4.8, 8],
    [5.4, -12.6, 4.6, 2],
    [14.0, 2.6, 4.2, 6],
  ] as const)
    laubbaum(b, [x, y(x, q), q], k, i, LAUB.dunkel);
  for (const [x, q, k] of [
    [-7.4, -4.4, 0.8],
    [5.0, -6.0, 0.7],
    [-8.2, -2.0, 0.6],
    [11.4, 1.6, 0.6],
    [1.6, 13.6, 0.7],
  ] as const)
    busch(b, [x, y(x, q), q], k, Math.round(x + 30), LAUB.dunkel);
  tier(b, 'schaf', [2.4, y(2.4, 11.8), 11.8], 40, { frisst: true });
  tier(b, 'schaf', [3.6, y(3.6, 12.6), 12.6], 160, { frisst: true });
  fass(H, [4.9, 0.1, 1.8], 0.8);
  leiter(b, H.welt([4.7, 0.1, -0.6]), H.welt([4.36, 3.3, -0.6]));
  g.add(b.fertig());
  const n = u.stufe === 'niedrig' ? 500 : u.stufe === 'mittel' ? 1200 : 2300;
  g.add(
    gras(
      gel.streuung(n, 7, (x, q, yy) => weg(x, q) < 0.2 && yy > 0),
      0.3,
      '#5d7440',
      '#a9ad6c',
      { wind: 0.13 },
    ),
  );
  g.add(
    streu(
      feldstein(0.12, 5),
      stoff('stein', { farbe: '#8d8778', farbe2: '#6f6a5e' }),
      gel.streuung(30, 5, (x, q, yy) => weg(x, q) < 0.2 && yy > 0),
      { mass: [0.4, 1.4] },
    ),
  );

  const s0 = H.welt([0.8, Y0 + 2.5, UZ]);
  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#27385a',
      horizont: '#e0a27c',
      boden: '#6d5a58',
      sonne: '#ff9d5c',
      richtung: [-0.85, 0.05, -0.45],
      staerke: 0.8,
    },
    sonne: { farbe: '#ffcb9c', staerke: 2.7, richtung: [-0.62, 0.42, 0.62] },
    umgebung: 0.95,
    belichtung: 1.12,
    sterne: sterne(300, 260),
    kamera: { azimut: 0.1, hoehe: 0.32, abstand: 23.5, ziel: [0.2, 3.9, 0] },
    punkte: {
      fernrohr: FR.welt([0, 2.5, -0.6]),
      pendeluhr: s0,
      mikroskop: MI.welt([0, 0.6, 0]),
      vakuum: LP.welt([0, 1.7, 0.1]),
      gravitation: [AB[0] - 1.35, AB[1] + 1.9, AB[2] + 1.0],
    },
    takt: (_dt, t) => {
      // Schwingungsdauer vier Sekunden: jeder Ausschlag dauert zwei
      pendel.forEach((p, i) => (p.rotation.z = Math.sin((t * Math.PI) / 2 + i * 1.1) * 0.075));
      zeiger.forEach((o) => (o.rotation.z = -Math.floor(t / 2) * 2 * 6 * GRAD));
      kurbel.rotation.z = Math.sin(t * 1.1) * 1.2;
      const k = t % 7,
        f = k < 4.6 ? 0 : Math.min(2.05, 4.9 * (k - 4.6) ** 2);
      fall.position.y = AB[1] + 2.2 - f;
      licht.intensity = 26 * (1 + Math.sin(t * 11) * 0.03);
    },
  };
};
export default bau;
