import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { figur, type FigurWahl } from '../../three/figuren.ts';
import {
  Bau,
  GRAD,
  blatt,
  dreh,
  kasten,
  kugel,
  lege,
  quader,
  ring,
  rohr,
  tuch,
  unruhe,
  verbinde,
  zyl,
  type V3,
} from '../../three/kit.ts';
import {
  Gelaende,
  LAUB,
  akazie,
  gras,
  huegel,
  laubbaum,
  randStoff,
  stab,
  stufe,
} from '../../three/landschaft.ts';
import { stoff } from '../../three/stoff.ts';
import { tier } from '../../three/tiere.ts';
import type { Szenenbau } from '../welt.ts';
import {
  Platz,
  deck,
  fass,
  fenster,
  gelaender,
  hocker,
  karren,
  kiste,
  krug,
  leiter,
  raum,
  rumpf,
  sack,
  satteldach,
  segel,
  segelpunkt,
  streifen,
  tisch,
} from './teile.ts';

/** Nachmittag in Lissabon um 1500: Karavelle am Kai, offene Druckerei, Kartenmacher, Kisten von jenseits des Meeres. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 21;
  const h = huegel(19, 0.6, 8);
  // Tejo vorn links, die Stadt steigt nach hinten rechts an. Kaikante schräg durchs Bild.
  const KW = -24,
    ka = KW * GRAD;
  const kai = (x: number, z: number): [number, number] => [
    x * Math.cos(ka) - (z - 3.2) * Math.sin(ka),
    x * Math.sin(ka) + (z - 3.2) * Math.cos(ka),
  ];
  const ort = (l: number, q: number, y = 0): V3 => [
    l * Math.cos(ka) + q * Math.sin(ka),
    y,
    3.2 - l * Math.sin(ka) + q * Math.cos(ka),
  ];
  const W = -1.4;
  const berg = (x: number, z: number): number => {
    const [l, q] = kai(x, z);
    return 7.5 * stufe(-9.5, -21, q) * (0.55 + 0.45 * stufe(-14, 10, l));
  };
  const gel = new Gelaende(
    r,
    (x, z) => {
      const [, q] = kai(x, z),
        see = stufe(-0.02, 0.05, q);
      return (berg(x, z) + h(x, z) * stufe(-9, -15, q)) * (1 - see) - see * 2.45;
    },
    W,
  );
  g.add(
    gel.flaeche(
      stoff('erde', { farbe: '#b9a27c', farbe2: '#cdb994', farbe3: '#8a8b4c', skala: 0.7 }),
      (x, z) => 0.75 * stufe(-11, -15, kai(x, z)[1]),
      130,
    ),
  );
  g.add(gel.rand(randStoff('#a8906a', '#7d6b55', '#4b727a'), 2.84));
  g.add(gel.spiegel({ farbe: '#467078', farbe2: '#a9c4be', skala: 0.42 }));

  const b = new Bau(),
    z = zufall(15),
    y = (x: number, q: number): number => gel.y(x, q);
  const putz = ['#ece3d0', '#e6d6b4', '#e9dcc9', '#dfc8a4'].map((f) =>
    stoff('lehm', { farbe: f, farbe2: '#d8c7a5', farbe3: '#f3ecdf', skala: 0.4, relief: 0.4 }),
  );
  const ziegel = stoff('schindel', {
    farbe: '#ad7250',
    farbe2: '#935c40',
    farbe3: '#d0885c',
    p: [0.34, 0.42, 0, 0],
  });
  const quaderstein = stoff('mauer', {
    farbe: '#c5b796',
    farbe2: '#a59775',
    farbe3: '#ddd0b2',
    p: [0.8, 0.4, 0.03, 0],
  });
  const pflaster = stoff('mauer', {
    farbe: '#b9ab8d',
    farbe2: '#9c8e72',
    farbe3: '#8a7c62',
    p: [0.42, 0.42, 0.04, 0],
  });
  const gruen = stoff('holz', { farbe: '#4f6b52', farbe2: '#3b513e' });
  const HAUT = ['#c99a76', '#a87650', '#d8ae8c', '#6b4632', '#b98760'],
    KLEID = ['#6d4a3a', '#51617a', '#7a6a4a', '#8c3f35', '#4b5a48', '#c7b491'];
  let zahl = 0;
  const mensch = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] => {
    zahl++;
    return figur(b, p, d, {
      farbe: HAUT[zahl % 5]!,
      gewand: 'hose',
      gewandfarbe: KLEID[zahl % 6]!,
      haltung: 'stehen',
      groesse: 1.6 + (zahl % 3) * 0.05,
      ...w,
    });
  };

  /* ---------------------------------------------------------------- Kai */
  const Q = new Platz(b, ort(0, 0), KW);
  const D0 = 3.2 * Math.cos(ka);
  b.nimm(
    streifen(r + 0.02, { winkel: KW, von: D0 - 1.0, bis: D0 + 0.1, unten: -2.6, oben: 0.0 }),
    quaderstein,
  );
  b.nimm(streifen(r + 0.05, { winkel: KW, von: D0 - 1.1, bis: D0 + 0.2, unten: 0, oben: 0.17 }), 'kalkstein');
  b.nimm(
    streifen(r + 0.01, { winkel: KW, von: D0 - 8.4, bis: D0 - 1.0, unten: -0.2, oben: 0.035 }),
    pflaster,
  );
  for (const x of [-14.6, -7.4, -0.6, 6.2, 12.4])
    Q.nimm(
      dreh(
        [
          [0.16, 0],
          [0.13, 0.42],
          [0.2, 0.52],
          [0.18, 0.62],
          [0, 0.66],
        ],
        14,
      ),
      'eisen',
      [x, 0.14, -0.5],
    );

  /* ---------------------------------------------------------------- Karavelle mit Lateinersegeln */
  const K = new Platz(b, ort(-9.2, 3.5, W - 1.45), KW + 180),
    km = { lang: 15.5, breit: 4.6, hoch: 2.5, bug: 1.7, heck: 1.9, spiegel: 0.5, flach: 0.12 },
    R = rumpf(km);
  const schiff = stoff('dielen', {
      farbe: '#7d5533',
      farbe2: '#61401f',
      p: [0.26, 0, 0.022, 0],
      doppelseitig: true,
    }),
    planke = stoff('dielen', { farbe: '#b08a5c', farbe2: '#8f6b43', p: [0.24, 0, 0.018, 0] });
  K.nimm(R.schale, schiff).nimm(deck(km, 2.35, 0.03, 0.93), planke);
  const saum = (s: number, dy: number, aus: number): V3[] =>
    Array.from({ length: 29 }, (_, i): V3 => [
      (i / 28 - 0.5) * km.lang * 0.99,
      R.bord(i / 28) + dy,
      s * R.breite(Math.min(0.985, i / 28)) * aus,
    ]);
  for (const s of [-1, 1])
    for (const [dy, a, q] of [
      [0.02, 1, 0.09],
      [-0.55, 1.015, 0.07],
      [-1.1, 0.985, 0.065],
    ] as const)
      K.nimm(rohr(saum(s, dy, a), q, { seg: 6 }), 'holzDunkel');
  // Achterkastell mit Reling
  K.nimm(quader(4.1, 0.12, 3.5), planke, [-5.6, 4.0, 0])
    .nimm(quader(0.12, 1.7, 3.2, 'y'), schiff, [-3.65, 3.2, 0])
    .nimm(quader(0.75, 1.2, 0.06, 'y'), 'holzDunkel', [-3.58, 2.95, 0.6], [0, 90, 0]);
  gelaender(
    b,
    (
      [
        [-3.7, 4.05, 1.7],
        [-7.5, 4.05, 1.35],
        [-7.5, 4.05, -1.35],
        [-3.7, 4.05, -1.7],
      ] as V3[]
    ).map((p) => K.welt(p)),
    0.8,
    'holzDunkel',
    { r: 0.045, abstand: 0.7, stangen: [0.98] },
  );
  K.nimm(kasten(1.0, 2.9, 0.12, 0.03), 'holzDunkel', [-8.05, 1.0, 0]).nimm(
    rohr(
      [
        [7.2, 3.9, 0],
        [8.8, 4.9, 0],
        [10.2, 5.5, 0],
      ],
      (t) => 0.13 - 0.05 * t,
      { seg: 8 },
    ),
    'holz',
  );
  // Mast, schräge Rah, Dreiecksegel; das vordere trägt das Kreuz des Christusordens
  const leinen = stoff('gewebe', {
    farbe: '#efe5cd',
    farbe2: '#dccfae',
    doppelseitig: true,
    skala: 4,
    relief: 0.3,
  });
  const kreuz = blatt(2.6, 2.6, 256, (c, w) => {
    c.clearRect(0, 0, w, w);
    c.fillStyle = '#a62a1f';
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(w / 2, w / 2);
      c.rotate((i * Math.PI) / 2);
      c.beginPath();
      c.moveTo(-w * 0.06, 0);
      c.lineTo(-w * 0.06, -w * 0.27);
      c.lineTo(-w * 0.17, -w * 0.46);
      c.lineTo(w * 0.17, -w * 0.46);
      c.lineTo(w * 0.06, -w * 0.27);
      c.lineTo(w * 0.06, 0);
      c.fill();
      c.restore();
    }
  });
  const mk = kreuz.material as THREE.MeshStandardMaterial;
  mk.transparent = true;
  mk.side = THREE.DoubleSide;
  mk.alphaTest = 0.4;
  for (const [mx, mh, tief, hoch, L, wahl] of [
    [1.6, 11.6, [5.9, 3.2, 0.7], [-3.9, 12.6, -0.5], 1, true],
    [-4.6, 8.6, [-1.7, 4.9, 0.5], [-8.6, 9.8, -0.35], 0.6, false],
  ] as const) {
    K.nimm(stab([mx, 1.2, 0], [mx, mh, 0], 0.17, 12), 'holz').nimm(
      dreh(
        [
          [0.2, 0],
          [0.42, 0.24],
          [0.4, 0.5],
          [0, 0.5],
        ],
        14,
      ),
      'holzDunkel',
      [mx, mh - 0.9, 0],
    );
    K.nimm(
      rohr(
        [[...tief], [mx + 0.35 * L, (tief[1] + hoch[1]) / 2 - 0.15, 0.32], [...hoch]] as V3[],
        (t) => 0.06 + 0.07 * Math.sin(t * Math.PI),
        { seg: 8 },
      ),
      'holzDunkel',
    );
    const schot: V3 = [mx - 4.6 * L, 3.4 + (wahl ? 0 : 1.4), 1.3];
    const ecken: [V3, V3, V3, V3] = [
        [tief[0], tief[1], tief[2]],
        schot,
        [hoch[0], hoch[1], hoch[2]],
        [(tief[0] + hoch[0]) / 2, (tief[1] + hoch[1]) / 2, 0.32],
      ],
      wind: V3 = [0.2, 0.1, 1.25 * L];
    K.nimm(segel(ecken, wind, 20, 20), leinen);
    if (wahl) {
      // Das Zeichen liegt auf der gewölbten Fläche
      const f = segelpunkt(ecken, wind),
        geo = new THREE.PlaneGeometry(1, 1, 14, 14),
        pos = geo.getAttribute('position'),
        uv = geo.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) {
        const p = f(0.31 + uv.getX(i) * 0.38, 0.22 + uv.getY(i) * 0.42);
        pos.setXYZ(i, p[0], p[1], p[2] - 0.04);
      }
      geo.computeVertexNormals();
      kreuz.geometry = geo;
      b.dazu(kreuz, K.pos, [0, K.dreh, 0]);
    }
    for (const s of [-1, 1])
      for (const dx of [-0.8, 0.2, 1.1])
        K.nimm(stab([mx + dx * L, 2.7, s * 2.1], [mx, mh - 0.9, 0], 0.018, 4), 'seil');
    K.nimm(
      tuch(
        1.8,
        0.4,
        (v, w) => [
          mx - v * 1.7,
          mh + 0.05 + w * 0.42 * (1 - v * 0.7) + 0.09 * Math.sin(v * 7),
          0.1 * Math.sin(v * 6),
        ],
        14,
        3,
      ),
      stoff('gewebe', { farbe: '#c2402c', farbe2: '#c2402c', doppelseitig: true }),
    );
  }
  mensch(K.welt([-6.2, 4.1, 0.4]), K.dreh + 90, {
    haltung: 'zeigen',
    gewand: 'kurz',
    gewandfarbe: '#7d3b34',
    hut: 'krempe',
    hutfarbe: '#3a322c',
  });
  mensch(K.welt([3.6, 2.4, -0.6]), K.dreh - 60, { haltung: 'arbeiten', gewandfarbe: '#8a7350' });
  mensch(K.welt([0.3, 2.4, 0.9]), K.dreh + 180, { haltung: 'tragen', gewandfarbe: '#59655e' });
  b.nimm(kiste(0.8, 0.45, 0.5), 'holzHell', K.welt([0.3, 2.4 + 0.95, 0.35]), [0, KW, 0]);
  // Festmacher und Laufplanke
  Q.nimm(
    rohr(
      [
        [-14.6, 0.6, -0.5],
        [-14.2, 0.3, 0.7],
        [-13.4, 1.4, 2.0],
      ],
      0.035,
      { seg: 6 },
    ),
    'seil',
  ).nimm(
    rohr(
      [
        [-0.6, 0.6, -0.5],
        [-0.9, 0.6, 1.0],
        [-1.6, 1.7, 2.5],
      ],
      0.035,
      { seg: 6 },
    ),
    'seil',
  );
  const P1 = K.welt([-0.6, 2.75, 2.1]),
    P2: V3 = ort(-8.6, -1.1, 0.2);
  b.nimm(
    lege(
      quader(Math.hypot(P1[0] - P2[0], P1[1] - P2[1], P1[2] - P2[2]) + 0.5, 0.07, 0.8, 'x'),
      [0, 0, 0],
      [0, 0, 0],
    ),
    'holz',
    [(P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2, (P1[2] + P2[2]) / 2],
    [
      0,
      KW + 90 - Math.atan2(0.6, 3) / GRAD,
      (Math.atan2(P1[1] - P2[1], Math.hypot(P1[0] - P2[0], P1[2] - P2[2])) / GRAD) * -1,
    ],
  );
  // Beiboot
  const BB = new Platz(b, ort(9.4, 3.6, W - 0.25), KW + 12),
    bm = { lang: 4.4, breit: 1.5, hoch: 0.72, spiegel: 0.45, bug: 0.35, heck: 0.15 };
  BB.nimm(rumpf(bm).schale, schiff);
  for (const x of [-1.0, 0.1, 1.1]) BB.nimm(quader(0.26, 0.05, 1.3, 'z'), 'holzHell', [x, 0.52, 0]);
  mensch(BB.welt([-0.4, 0.12, 0]), BB.dreh - 90, { haltung: 'hochsitz', gewandfarbe: '#a0855a' });
  for (const s of [-1, 1]) BB.nimm(stab([0.05, 0.95, s * 0.5], [0.7, 0.2, s * 2.2], 0.03, 5), 'holzHell');

  /* ---------------------------------------------------------------- Druckerei, zum Kai hin offen */
  const D = new Platz(b, ort(-2.2, -10.4), KW),
    BD = 9.2,
    TD = 6.2,
    HD = 3.5;
  raum(D, {
    b: BD,
    t: TD,
    h: HD,
    dick: 0.35,
    wand: putz[0]!,
    boden: stoff('dielen', { farbe: '#9c7448', farbe2: '#7f5b35', p: [0.34, 0, 0.02, 0] }),
    seiten: 'nwo',
    sockel: 0.24,
  });
  D.nimm(quader(BD + 0.7, 0.3, 0.4, 'x'), 'holzDunkel', [0, HD + 0.05, TD / 2 + 0.1]);
  for (const x of [-BD / 2 - 0.17, 1.35, BD / 2 + 0.17])
    D.nimm(quader(0.34, HD, 0.34, 'y'), x === 1.35 ? 'holzDunkel' : putz[0]!, [x, HD / 2, TD / 2 + 0.1]);
  for (let i = 0; i < 8; i++)
    D.nimm(quader(0.16, 0.22, TD + 0.2, 'z'), 'holzDunkel', [-BD / 2 + 0.55 + i * 1.16, HD + 0.02, 0]);
  // Obergeschoss und Dach nur über der hinteren Hälfte: Man sieht von oben in die Werkstatt
  D.nimm(quader(BD + 0.7, 2.6, 2.9, 'y'), putz[0]!, [0, HD + 1.5, -TD / 2 + 1.1]).nimm(
    quader(BD + 0.7, 0.16, 3.0),
    'holz',
    [0, HD + 0.2, -TD / 2 + 1.15],
  );
  for (const x of [-3.4, -1.1, 1.2, 3.5])
    fenster(D, [x, HD + 1.55, -TD / 2 + 2.57], 0.8, 1.25, {
      rahmen: gruen,
      sprossen: [2, 3],
      sims: 'kalkstein',
    });
  satteldach(D, ziegel, {
    b: BD + 0.7,
    t: 2.9,
    h: 1.3,
    ueber: 0.4,
    giebel: putz[0]!,
    pos: [0, HD + 2.8, -TD / 2 + 1.1],
  });
  // Presse: zwei Wangen, Krone, Spindel mit Bengel, Tiegel, Karren mit Deckel
  const PR = new Platz(b, D.welt([-1.9, 0.14, 0.9]), KW + 18),
    eiche = stoff('holz', { farbe: '#8a6238', farbe2: '#5d3d1f' });
  for (const s of [-1, 1])
    PR.nimm(kasten(0.2, 2.5, 0.3, 0.02, 'y'), eiche, [s * 0.62, 1.25, 0])
      .nimm(kasten(0.26, 0.14, 1.2, 0.02), eiche, [s * 0.62, 0.07, 0])
      .nimm(stab([s * 0.62, 2.4, 0], [s * 0.62, 3.3, -0.2], 0.05), eiche);
  PR.nimm(kasten(1.5, 0.3, 0.32, 0.03), eiche, [0, 2.45, 0])
    .nimm(kasten(1.24, 0.26, 0.28, 0.02), eiche, [0, 1.92, 0])
    .nimm(kasten(1.24, 0.16, 0.28, 0.02), eiche, [0, 0.72, 0]);
  const spindel = PR.teil(
    'spindel',
    (o) => {
      o.nimm(zyl(0.075, 0.075, 0.95, 18), 'schmiedeeisen', [0, 0.1, 0]);
      for (let i = 0; i < 6; i++)
        o.nimm(ring(0.08, 0.018, 18, 6), 'schmiedeeisen', [0, 0.18 + i * 0.07, 0], [78, 0, 0]);
      o.nimm(
        rohr(
          [
            [0, -0.12, 0],
            [0.5, -0.12, 0.35],
            [1.05, -0.1, 0.62],
          ],
          0.03,
          { seg: 7 },
        ),
        'schmiedeeisen',
      ).nimm(zyl(0.045, 0.045, 0.26, 10), 'holzHell', [0.96, -0.1, 0.57], [90, 60, 0]);
    },
    [0, 1.75, 0],
  );
  const tiegel = PR.teil(
    'tiegel',
    (o) => {
      o.nimm(kasten(0.72, 0.1, 0.5, 0.01), eiche).nimm(kasten(0.3, 0.42, 0.26, 0.02), eiche, [0, 0.24, 0]);
    },
    [0, 1.12, 0],
  );
  PR.nimm(kasten(0.66, 0.08, 2.1, 0.01, 'z'), eiche, [0, 0.86, 0.5])
    .nimm(stab([-0.24, 0.0, 1.45], [-0.24, 0.84, 1.45], 0.04), eiche)
    .nimm(stab([0.24, 0.0, 1.45], [0.24, 0.84, 1.45], 0.04), eiche);
  PR.nimm(kasten(0.6, 0.07, 0.76, 0.01), 'stein', [0, 0.94, 0.95]).nimm(
    quader(0.48, 0.05, 0.6),
    'guss',
    [0, 0.99, 0.95],
  );
  PR.nimm(
    lege(
      verbinde([
        lege(quader(0.56, 0.02, 0.05), [0, 0, 0.36]),
        lege(quader(0.56, 0.02, 0.05), [0, 0, -0.36]),
        lege(quader(0.04, 0.02, 0.76), [0.27, 0, 0]),
        lege(quader(0.04, 0.02, 0.76), [-0.27, 0, 0]),
      ]),
      [0, 0.34, 0],
      [64, 0, 0],
    ),
    'eisen',
    [0, 1.02, 1.45],
  ).nimm(quader(0.48, 0.006, 0.66), 'papier', [0, 1.35, 1.47], [64, 0, 0]);
  const [dh] = mensch(PR.welt([1.45, 0, 0.85]), PR.dreh - 118, {
    haltung: {
      huefte: [0, 0.86, -0.12],
      schulter: [0, 1.4, -0.2],
      haende: [
        [0.06, 1.3, 0.42],
        [-0.12, 1.28, 0.42],
      ],
      fuesse: [
        [0.14, 0, 0.18],
        [-0.14, 0, -0.34],
      ],
    },
    gewand: 'kurz',
    gewandfarbe: '#5c4a3b',
  });
  void dh;
  // Zweiter Drucker mit Farbballen
  const [f1, f2] = mensch(PR.welt([-0.95, 0, 1.5]), PR.dreh + 118, {
    haltung: 'arbeiten',
    gewand: 'kurz',
    gewandfarbe: '#74614a',
  });
  for (const f of [f1, f2])
    b.nimm(
      dreh(
        [
          [0, -0.1],
          [0.09, -0.08],
          [0.105, 0],
          [0.03, 0.05],
          [0.022, 0.2],
          [0, 0.2],
        ],
        14,
      ),
      'leder',
      f,
      [150, 0, 0],
    );
  tisch(D, [-4.0, 0.14, 1.9], 0.9, 0.7, 0.8);
  D.nimm(quader(0.6, 0.03, 0.45), stoff('glatt', { farbe: '#15130f', rau: 0.25 }), [-4.0, 0.96, 1.9]);
  // Setzkasten mit Setzer
  const SE = new Platz(b, D.welt([2.3, 0.14, -0.6]), KW + 180 - 24);
  SE.nimm(verbinde([-0.7, 0.7].map((x) => lege(quader(0.08, 1.0, 0.6, 'y'), [x, 0.5, 0]))), eiche).nimm(
    kasten(1.6, 0.05, 0.95, 0.01),
    eiche,
    [0, 1.08, 0],
    [28, 0, 0],
  );
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 4; k++)
      SE.nimm(
        quader(0.145, 0.03, 0.19),
        stoff('metall', { farbe: '#6b6a68', rau: 0.75, metall: 0.4 }),
        [-0.66 + i * 0.165, 1.13 - (k - 1.5) * 0.105, (k - 1.5) * 0.205],
        [28, 0, 0],
      );
  mensch(SE.welt([0.1, 0, 0.85]), SE.dreh + 180, {
    haltung: 'arbeiten',
    gewand: 'lang',
    gewandfarbe: '#3f4d63',
    hut: 'tuch',
    hutfarbe: '#2b2a2c',
  });
  // Bogen trocknen an Leinen, fertige Stapel
  const bogen = blatt(0.42, 0.6, 128, (c, w, hh) => {
    c.fillStyle = '#efe6cf';
    c.fillRect(0, 0, w, hh);
    c.fillStyle = '#2b2520';
    for (const x of [0.12, 0.54])
      for (let i = 0; i < 15; i++)
        c.fillRect(w * x, hh * (0.12 + i * 0.05), w * (0.34 - (i % 5 === 4 ? 0.12 : 0)), hh * 0.018);
    c.fillStyle = '#9a2f22';
    c.fillRect(w * 0.12, hh * 0.12, w * 0.09, hh * 0.09);
  });
  (bogen.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  for (const q of [-1.6, -0.5]) {
    D.nimm(
      rohr(
        [
          [-4.4, 2.85, q],
          [0, 2.68, q],
          [4.4, 2.85, q],
        ],
        0.012,
        { seg: 5 },
      ),
      'seil',
    );
    for (let i = 0; i < 12; i++) {
      if (q > -1 && i > 3 && i < 6) continue;
      const m = bogen.clone();
      b.dazu(m, D.welt([-3.9 + i * 0.7, 2.42 - 0.16 * Math.sin(((i + 0.5) / 12) * Math.PI), q]), [
        4 * (i % 3) - 4,
        KW + (i % 2) * 6 - 3,
        0,
      ]);
    }
  }
  tisch(D, [3.6, 0.14, 1.7], 1.6, 0.8, 0.8);
  for (let i = 0; i < 4; i++)
    D.nimm(
      kasten(0.34, 0.12 + i * 0.07, 0.46, 0.01),
      'papier',
      [3.05 + i * 0.38, 0.98 + i * 0.035, 1.7],
      [0, i * 5 - 8, 0],
    );
  mensch(D.welt([4.2, 0.14, 3.4]), KW + 190, {
    haltung: 'tragen',
    gewand: 'lang',
    gewandfarbe: '#8c3f35',
    hut: 'krempe',
    hutfarbe: '#3a322c',
  });

  /* ---------------------------------------------------------------- Kartenmacher unter dem Vordach */
  const C = new Platz(b, ort(5.4, -6.4), KW + 14);
  for (const [x, q] of [
    [-1.9, -1.3],
    [1.9, -1.3],
    [-1.9, 1.3],
    [1.9, 1.3],
  ] as const)
    C.nimm(stab([x, 0, q], [x, q < 0 ? 3.0 : 2.6, q], 0.06), 'holz');
  C.nimm(
    tuch(
      4.4,
      3.2,
      (v, w) => [
        -2.1 + v * 4.2,
        3.02 - 0.42 * w - 0.12 * Math.sin(w * Math.PI) - 0.05 * Math.sin(v * Math.PI),
        -1.5 + w * 3.0,
      ],
      14,
      10,
    ),
    stoff('gewebe', { farbe: '#e8dbbc', farbe2: '#d8c79e', doppelseitig: true, skala: 0.5 }),
  );
  tisch(C, [0, 0, 0.1], 2.5, 1.5, 0.86, eiche);
  const karte = blatt(2.2, 1.24, 1024, weltkarte);
  b.dazu(karte, C.welt([0, 0.885, 0.1]), [-90, 0, KW + 14], 1);
  karte.rotation.order = 'YXZ';
  karte.rotation.set(-90 * GRAD, (KW + 14) * GRAD, 0);
  const [kz] = mensch(C.welt([0.35, 0, -1.0]), C.dreh, {
    haltung: 'arbeiten',
    gewand: 'lang',
    gewandfarbe: '#33424f',
    hut: 'tuch',
    hutfarbe: '#7d2f2a',
  });
  b.nimm(stab([kz[0], kz[1] + 0.1, kz[2]], [kz[0] + 0.02, C.pos[1] + 0.9, kz[2] + 0.14], 0.01, 5), 'messing');
  mensch(C.welt([-1.9, 0, 0.6]), C.dreh + 100, {
    haltung: 'zeigen',
    gewand: 'kurz',
    gewandfarbe: '#7a6a4a',
    hut: 'krempe',
    hutfarbe: '#54402e',
  });
  C.nimm(
    rohr(
      [
        [-0.95, 0.96, 0.5],
        [-0.35, 0.96, 0.66],
      ],
      0.05,
      { seg: 9 },
    ),
    'papier',
  ).nimm(ring(0.11, 0.012, 26, 6), 'messing', [0.85, 0.99, 0.55], [70, 0, 0]);
  // Globus der Seefahrt: Kompassbüchse und Astrolabium auf dem Tisch
  C.nimm(zyl(0.09, 0.09, 0.05, 20), 'messing', [0.5, 0.91, 0.62]).nimm(
    kugel(0.07, [1, 0.2, 1], 12),
    stoff('glatt', { farbe: '#efe7d3' }),
    [0.5, 0.935, 0.62],
  );
  hocker(C, [1.4, 0, 1.6]);

  /* ---------------------------------------------------------------- Was die Schiffe bringen */
  const N = new Platz(b, ort(2.2, -2.3), KW);
  N.nimm(kiste(1.3, 0.55, 0.9), 'holzHell', [-0.9, 0.28, 0]).nimm(
    kiste(1.2, 0.5, 0.85),
    'holz',
    [0.7, 0.25, 0.1],
    [0, 10, 0],
  );
  const mais = (p: V3, d: number): void => {
    N.nimm(
      kugel(0.075, [1, 2.6, 1], 12),
      stoff('gehaemmert', { farbe: '#e0ae3a', farbe2: '#c98e22', rau: 0.6, metall: 0, skala: 5 }),
      p,
      [78, d, 0],
    );
    for (const w of [0, 120, 240])
      N.nimm(
        dreh(
          [
            [0.07, 0],
            [0.085, 0.1],
            [0.02, 0.24],
            [0, 0.24],
          ],
          6,
        ),
        stoff('laub', { farbe: '#93a04e', farbe2: '#6f7f38' }),
        [p[0] - Math.sin(d * GRAD) * 0.1, p[1], p[2] - Math.cos(d * GRAD) * 0.1],
        [-82, d + w * 0.12, 0],
      );
  };
  for (let i = 0; i < 13; i++)
    mais([-1.35 + (i % 5) * 0.22, 0.6 + Math.floor(i / 5) * 0.09, -0.2 + (i % 3) * 0.2], i * 47);
  for (let i = 0; i < 24; i++)
    N.nimm(
      unruhe(kugel(zwischen(z, 0.06, 0.1), [1.25, 0.9, 1], 9), 0.012, 9, i),
      stoff('stein', { farbe: '#a98555', farbe2: '#8d6b42', farbe3: '#c9a877', skala: 3 }),
      [
        0.25 + (i % 6) * 0.17,
        0.53 + Math.floor(i / 12) * 0.1,
        -0.15 + (Math.floor(i / 6) % 2) * 0.28 + zwischen(z, -0.03, 0.03),
      ],
    );
  N.nimm(
    dreh(
      [
        [0, 0],
        [0.3, 0],
        [0.42, 0.26],
        [0.38, 0.28],
      ],
      18,
    ),
    'stroh',
    [2.0, 0, 0.1],
  );
  for (let i = 0; i < 12; i++)
    N.nimm(
      kugel(0.075, [1.1, 0.85, 1.1], 12),
      stoff('glatt', { farbe: i % 4 ? '#c23a24' : '#d98a2e', rau: 0.3 }),
      [
        2.0 + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i) * 1.3,
        0.24 + (i < 5 ? 0.1 : 0),
        0.1 + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i) * 1.3,
      ],
    );
  for (let i = 0; i < 9; i++)
    N.nimm(
      stab(
        [-2.6 + i * 0.07, 0.05 + (i % 3) * 0.07, -0.5],
        [-2.45 + i * 0.07, 0.07 + (i % 3) * 0.07, 1.4],
        0.032,
        6,
      ),
      stoff('holz', { farbe: '#a7a04e', farbe2: '#7f7a34' }),
    );
  mensch(N.welt([0.2, 0, -1.3]), KW + 6, {
    haltung: 'arbeiten',
    gewand: 'lang',
    gewandfarbe: '#4d5b45',
    hut: 'krempe',
    hutfarbe: '#2f2a26',
  });
  mensch(N.welt([1.8, 0, 1.2]), KW + 200, { haltung: 'hocken', gewandfarbe: '#9a7f56' });
  // Fässer, Säcke, Krüge
  for (const [l, q, hh] of [
    [-11.4, -2.2, 0.95],
    [-12.2, -2.6, 0.95],
    [-11.8, -3.1, 0.95],
    [12.0, -2.4, 0.9],
    [12.8, -2.9, 0.9],
  ] as const)
    fass(Q, [l, 0.04, q], hh);
  for (let i = 0; i < 6; i++)
    Q.nimm(
      sack(0.32),
      stoff('gewebe', { farbe: '#cbb486', farbe2: '#a48f63' }),
      [8.4 + (i % 3) * 0.7, 0.02 + (i > 2 ? 0.1 : 0), -2.0 - (i > 2 ? 0.62 : 0)],
      [0, i * 55, 0],
    );
  for (let i = 0; i < 4; i++)
    Q.nimm(krug(0.8), i % 2 ? 'ton' : 'tonHell', [-9.4 + i * 0.62, 0.03, -2.0 - (i % 2) * 0.4]);
  // Unter den Menschen am Kai sind Verschleppte: Sie stehen zusammen, bewacht
  for (const [i, x] of [-5.4, -6.1, -6.8].entries())
    figur(b, Q.welt([x, 0.05, -2.9 + (i % 2) * 0.5]), KW + 20 - i * 14, {
      farbe: '#4a3024',
      gewand: 'schurz',
      gewandfarbe: '#b8a98a',
      haltung: 'stehen',
      groesse: [1.66, 1.58, 1.3][i]!,
    });
  mensch(Q.welt([-4.4, 0.05, -2.6]), KW - 100, {
    gewand: 'kurz',
    gewandfarbe: '#5a3a34',
    hut: 'krempe',
    hutfarbe: '#2f2a26',
  });
  const wk = new Platz(b, ort(10.6, -4.4, 0.02), KW + 8);
  karren(wk, { r: 0.55, b: 1.8, t: 1.0, rad: 'speiche' });
  tier(b, 'rind', wk.welt([2.7, 0, 0]), wk.dreh, { mass: 0.9, farbe: '#9a7046' });
  mensch(wk.welt([3.2, 0, 1.0]), wk.dreh + 60, { gewandfarbe: '#6d5d48' });

  /* ---------------------------------------------------------------- Stadt am Hang */
  const haus = (l: number, q: number, w: number, t: number, hh: number, i: number, d = 0): void => {
    const p = ort(l, q),
      grund = Math.min(y(p[0], p[2]), gel.y(p[0] + 1, p[2] + 1)) - 0.5,
      H = new Platz(b, [p[0], grund, p[2]], KW + d);
    H.nimm(quader(w, hh + 0.5, t, 'y'), putz[i % 4]!, [0, (hh + 0.5) / 2, 0]).nimm(
      quader(w + 0.06, 0.8, t + 0.06, 'y'),
      stoff('lehm', { farbe: i % 3 ? '#c9b58e' : '#b77a54', farbe2: '#a98f68' }),
      [0, 0.4, 0],
    );
    satteldach(H, ziegel, {
      b: w,
      t,
      h: 1.1 + (i % 3) * 0.2,
      ueber: 0.3,
      giebel: putz[i % 4]!,
      pos: [0, hh + 0.5, 0],
      quer: i % 3 === 1,
    });
    const n = Math.max(1, Math.round(w / 1.5)),
      stock = Math.round(hh / 2.5);
    for (let s = 0; s < stock; s++)
      for (let k = 0; k < n; k++) {
        const x = -w / 2 + ((k + 0.5) * w) / n,
          yy = 0.5 + 1.35 + s * 2.4;
        if (s === 0 && k === i % n) H.nimm(quader(0.85, 1.9, 0.08, 'y'), gruen, [x, 1.4, t / 2 + 0.01]);
        else
          fenster(H, [x, yy, t / 2 + 0.01], 0.62, 0.95, {
            rahmen: i % 2 ? gruen : 'holz',
            sprossen: [2, 2],
            sims: 'kalkstein',
          });
      }
  };
  haus(5.6, -11.6, 5.0, 4.0, 5.4, 1);
  haus(11.0, -10.8, 4.6, 4.2, 4.6, 2, -4);
  haus(-9.6, -10.6, 4.6, 4.2, 5.2, 3, 3);
  haus(-14.6, -10.0, 4.0, 3.8, 4.4, 5, 6);
  haus(1.8, -16.8, 4.6, 3.6, 4.6, 4, 4);
  haus(7.4, -16.0, 4.4, 3.8, 5.2, 5, -6);
  haus(-4.2, -17.6, 5.0, 3.6, 4.8, 6, 2);
  haus(-9.8, -16.4, 4.2, 3.6, 4.4, 7, 6);
  haus(13.6, -14.2, 3.8, 3.6, 4.0, 8, -8);
  // Kirchturm und Burg über der Stadt
  const kp = ort(1.6, -21.4),
    T = new Platz(b, [kp[0], y(kp[0], kp[2]) - 0.3, kp[2]], KW);
  if (Math.hypot(kp[0], kp[2]) < r - 1) {
    T.nimm(quader(3.0, 7.6, 3.0, 'y'), quaderstein, [0, 3.8, 0]);
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        T.nimm(quader(0.6, 0.6, 0.5, 'y'), quaderstein, [
          i < 2 ? s * 1.25 : (i - 2.5) * 2 * 1.25,
          7.9,
          i < 2 ? (i - 0.5) * 2 * 1.25 : s * 1.25,
        ]);
    T.nimm(quader(0.6, 1.3, 0.1, 'y'), stoff('glatt', { farbe: '#221c18' }), [0, 5.6, 1.5]);
  }
  leiter(b, ort(7.4, -9.2, 0), ort(7.4, -8.9, 0), 0.4);
  for (const [l, q, d] of [
    [-10.4, -5.6, 60],
    [-0.6, -5.4, 200],
    [7.0, -3.6, -70],
    [11.2, -6.8, 160],
    [-15.0, -7.6, 30],
  ] as const)
    mensch(ort(l, q, 0.03), KW + d, {
      haltung: q > -5 ? 'gehen' : 'stehen',
      gewand: l > 0 ? 'lang' : 'kurz',
    });

  /* ---------------------------------------------------------------- Grün */
  akazie(b, [-10.4, y(-10.4, -15.6), -15.6], 5.0, 3, LAUB.nadel);
  for (const [l, q, k] of [
    [14.2, -7.0, 3.2],
    [-7.4, -14.2, 3.2],
  ] as const) {
    const p = ort(l, q);
    if (Math.hypot(p[0], p[2]) < r - 1)
      laubbaum(b, [p[0], y(p[0], p[2]), p[2]], k, Math.round(l + 30), LAUB.olive);
  }
  g.add(b.fertig());
  const m = u.stufe === 'niedrig' ? 200 : u.stufe === 'mittel' ? 500 : 900;
  g.add(
    gras(
      gel.streuung(m, 7, (x, q) => kai(x, q)[1] < -13.5),
      0.4,
      '#7b8145',
      '#c5b873',
      { wind: 0.14 },
    ),
  );

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: {
      zenit: '#5a93bd',
      horizont: '#f1dfba',
      boden: '#b3a182',
      sonne: '#ffe0a0',
      richtung: [-0.8, 0.34, 0.1],
      staerke: 0.55,
    },
    sonne: { farbe: '#ffe6bb', staerke: 3.6, richtung: [-0.5, 0.66, 0.72] },
    umgebung: 0.8,
    belichtung: 0.94,
    kamera: { azimut: 0.02, hoehe: 0.36, abstand: 24, ziel: [0, 2.6, -0.6] },
    punkte: {
      buchdruck: PR.welt([0.3, 1.7, 0.6]),
      karavelle: K.welt([1.0, 7.2, 1.2]),
      weltkarte: C.welt([0, 1.0, 0.4]),
      'kolumbus-austausch': N.welt([-0.2, 0.9, 0.4]),
    },
    takt: (_dt, t) => {
      // Ein Zug am Bengel alle paar Sekunden
      const k = (t % 5) / 5,
        zug = k < 0.16 ? Math.sin((k / 0.16) * Math.PI) : 0;
      spindel.rotation.y = PR.dreh * GRAD - zug * 0.75;
      tiegel.position.y = PR.pos[1] + 1.12 - zug * 0.08;
    },
  };
};

/** Umrisse in Mercator-Projektion, stark vereinfacht; Rumbenlinien und Rosen wie auf Seekarten */
function weltkarte(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.fillStyle = '#eadcb8';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(120,80,40,.28)';
  c.lineWidth = 1.2;
  for (const [x, y] of [
    [0.3, 0.55],
    [0.7, 0.6],
  ] as const)
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      c.beginPath();
      c.moveTo(x * w, y * h);
      c.lineTo(x * w + Math.cos(a) * w, y * h + Math.sin(a) * w);
      c.stroke();
    }
  const px = (lon: number, lat: number): [number, number] => {
    const m = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
    return [((lon + 110) / 260) * w, h * (0.6 - m / 2.7)];
  };
  const land: [number, number][][] = [
    [
      [-10, 36],
      [-9, 43],
      [-2, 43],
      [-2, 48],
      [4, 52],
      [9, 54],
      [9, 57],
      [18, 55],
      [28, 60],
      [40, 66],
      [70, 70],
      [140, 72],
      [150, 60],
      [135, 45],
      [122, 38],
      [121, 30],
      [110, 20],
      [107, 10],
      [103, 2],
      [98, 10],
      [92, 21],
      [80, 15],
      [77, 8],
      [73, 19],
      [60, 25],
      [52, 16],
      [44, 12],
      [38, 22],
      [33, 30],
      [36, 36],
      [27, 37],
      [22, 37],
      [18, 41],
      [12, 45],
      [16, 39],
      [9, 44],
      [3, 42],
      [-2, 37],
    ],
    [
      [-17, 15],
      [-10, 30],
      [-6, 35],
      [10, 37],
      [20, 32],
      [33, 31],
      [38, 18],
      [43, 11],
      [51, 12],
      [41, -2],
      [40, -15],
      [35, -24],
      [28, -33],
      [18, -34],
      [12, -18],
      [9, -1],
      [8, 4],
      [-8, 4],
    ],
    [
      [-80, 9],
      [-72, 12],
      [-60, 9],
      [-50, 1],
      [-35, -6],
      [-39, -18],
      [-48, -27],
      [-58, -38],
      [-68, -52],
      [-74, -45],
      [-71, -20],
      [-80, -4],
    ],
    [
      [-98, 18],
      [-97, 27],
      [-83, 29],
      [-81, 25],
      [-76, 36],
      [-66, 45],
      [-56, 52],
      [-70, 60],
      [-95, 60],
      [-108, 40],
      [-106, 22],
    ],
  ];
  c.lineJoin = 'round';
  for (const [i, l] of land.entries()) {
    c.beginPath();
    l.forEach((p, k) => (k ? c.lineTo(...px(...p)) : c.moveTo(...px(...p))));
    c.closePath();
    c.fillStyle = ['#c9b98a', '#cfa977', '#a9b487', '#b9b68d'][i]!;
    c.fill();
    c.strokeStyle = '#5b3a22';
    c.lineWidth = 4;
    c.stroke();
  }
  // Ein Kurs ist eine gerade Linie
  c.strokeStyle = '#a62a1f';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(...px(-9, 38));
  c.lineTo(...px(-60, 14));
  c.stroke();
  for (const [x, y] of [
    [0.3, 0.55],
    [0.7, 0.6],
  ] as const) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        k = i % 2 ? 0.022 : 0.036;
      c.fillStyle = i % 4 === 0 ? '#a62a1f' : i % 2 ? '#3d5a72' : '#c79a3c';
      c.beginPath();
      c.moveTo(x * w, y * h);
      c.lineTo(x * w + Math.cos(a - 0.12) * k * w * 0.4, y * h + Math.sin(a - 0.12) * k * w * 0.4);
      c.lineTo(x * w + Math.cos(a) * k * w, y * h + Math.sin(a) * k * w);
      c.lineTo(x * w + Math.cos(a + 0.12) * k * w * 0.4, y * h + Math.sin(a + 0.12) * k * w * 0.4);
      c.fill();
    }
  }
  c.strokeStyle = '#7b5730';
  c.lineWidth = 10;
  c.strokeRect(5, 5, w - 10, h - 10);
}
export default bau;
