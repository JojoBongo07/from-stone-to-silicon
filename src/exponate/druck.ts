import { geoCircle, geoEquirectangular, geoGraticule, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import * as THREE from 'three';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { ladeLand } from '../karte/projektion.ts';
import { figur } from '../three/figuren.ts';
import {
  Bau,
  dreh,
  extr,
  gefaess,
  kasten,
  kugel,
  kurve,
  quader,
  rohr,
  rundeck,
  strang,
  tuch,
  unruhe,
  verforme,
  zyl,
  type Geo,
  type V3,
} from '../three/kit.ts';
import { gras } from '../three/landschaft.ts';
import { stoff } from '../three/stoff.ts';
import { tier } from '../three/tiere.ts';
import { deck, rumpf, segel } from '../reise/szenen/teile.ts';
import { aehre } from './saat.ts';
import { holz } from './stoffe.ts';
import { Faeden, altern, buch, relief, schirm, wickel, zeilen, type Maler } from './teile.ts';
import type { Exponatbau } from './index.ts';

const blei = () =>
  stoff('metall', { farbe: '#a5a9ac', farbe2: '#6f7376', rau: 0.42, metall: 0.7, p: [0.1, 0, 0, 0] });
const knochen = () => stoff('knochen', { farbe: '#e4d8bb', farbe2: '#b7a37c', relief: 0.3 });
const G = Math.PI / 180;
let land: GeoPermissibleObjects | null = null;

/** Handskelett: je Finger Mittelhand und Glieder als Punktkette, dazu Handwurzel und Unterarm */
const FINGER: { p: V3[]; r: number }[] = [
  {
    r: 0.052,
    p: [
      [-0.2, 1.02, 0.02],
      [-0.4, 1.24, 0.08],
      [-0.53, 1.44, 0.12],
      [-0.6, 1.6, 0.14],
    ],
  },
  {
    r: 0.047,
    p: [
      [-0.13, 1.08, 0],
      [-0.2, 1.5, 0],
      [-0.25, 1.78, 0.02],
      [-0.27, 1.95, 0.05],
      [-0.28, 2.06, 0.08],
    ],
  },
  {
    r: 0.048,
    p: [
      [-0.02, 1.1, 0],
      [-0.03, 1.53, -0.01],
      [-0.03, 1.85, 0.01],
      [-0.03, 2.05, 0.04],
      [-0.03, 2.17, 0.07],
    ],
  },
  {
    r: 0.044,
    p: [
      [0.08, 1.08, 0],
      [0.13, 1.47, 0],
      [0.18, 1.76, 0.02],
      [0.21, 1.95, 0.05],
      [0.22, 2.06, 0.08],
    ],
  },
  {
    r: 0.038,
    p: [
      [0.17, 1.04, 0.01],
      [0.28, 1.38, 0.02],
      [0.36, 1.6, 0.04],
      [0.41, 1.73, 0.07],
      [0.43, 1.82, 0.1],
    ],
  },
];
const WURZEL: [number, number, number, number, number, number][] = [
  [-0.15, 0.93, 0.03, 0.062, 1, 0.8],
  [-0.05, 0.97, 0, 0.058, 0.9, 1.1],
  [0.05, 0.96, 0, 0.066, 1, 1.15],
  [0.14, 0.93, 0.01, 0.06, 1, 0.95],
  [-0.11, 0.82, 0.02, 0.07, 1.25, 0.8],
  [0.01, 0.84, 0, 0.066, 1, 0.85],
  [0.11, 0.82, 0.01, 0.055, 1, 0.9],
  [0.13, 0.85, 0.07, 0.036, 1, 1],
];

const weltkarte: Exponatbau = () => {
  const g = new THREE.Group(),
    L: V3 = [0, 1.35, 0],
    grenze = 78 * G,
    merk = (p: number): number => Math.log(Math.tan(Math.PI / 4 + p / 2));
  const bild = document.createElement('canvas');
  bild.width = 2048;
  bild.height = 1024;
  const c = bild.getContext('2d')!,
    pfad = geoPath(
      geoEquirectangular()
        .scale(2048 / (2 * Math.PI))
        .translate([1024, 512]),
      c,
    );
  c.fillStyle = '#c9d2c4';
  c.fillRect(0, 0, 2048, 1024);
  c.strokeStyle = 'rgba(70,62,44,.35)';
  c.lineWidth = 1.6;
  c.beginPath();
  pfad(geoGraticule().step([15, 15])());
  c.stroke();
  if (land) {
    c.beginPath();
    pfad(land);
    c.fillStyle = '#c4a266';
    c.fill();
    c.strokeStyle = '#5a4526';
    c.lineWidth = 2.4;
    c.stroke();
  }
  // Gleich große Kreise auf der Kugel zeigen, wie die Karte Flächen verzerrt
  for (const la of [-60, -30, 0, 30, 60])
    for (const lo of [-150, -90, -30, 30, 90, 150]) {
      c.beginPath();
      pfad(geoCircle().center([lo, la]).radius(7)());
      c.fillStyle = 'rgba(46,92,110,.42)';
      c.fill();
    }
  // Fester Kurs von Lissabon nach Südwesten
  c.beginPath();
  for (let i = 0; i <= 60; i++) {
    const m = merk(38.7 * G) - (i / 60) * 1.05,
      la = 2 * Math.atan(Math.exp(m)) - Math.PI / 2,
      lo = -9.1 - ((i / 60) * 1.05) / Math.tan(52 * G) / G;
    c[i ? 'lineTo' : 'moveTo']((lo / 360 + 0.5) * 2048, (0.5 - la / Math.PI) * 1024);
  }
  c.strokeStyle = '#a8321f';
  c.lineWidth = 7;
  c.stroke();
  const t = new THREE.CanvasTexture(bild);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const NU = 96,
    NV = 48,
    geo = new THREE.PlaneGeometry(1, 1, NU, NV),
    pos = geo.getAttribute('position'),
    uv = geo.getAttribute('uv');
  const netz = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, side: THREE.DoubleSide }),
  );
  netz.castShadow = true;
  const b = new Bau();
  b.nimm(
    dreh(
      [
        [0, 0],
        [0.42, 0],
        [0.4, 0.06],
        [0.12, 0.12],
        [0.05, 0.3],
        [0.035, 0.42],
        [0, 0.42],
      ],
      50,
    ),
    holz('#5d4330', '#38281b'),
  );
  g.add(b.fertig(), netz);
  const stelle = (s: number): void => {
    const q = s * s * (3 - 2 * s),
      k = Math.max(1e-3, 1 - q),
      R = 0.95;
    let i = 0;
    for (let y = 0; y <= NV; y++)
      for (let x = 0; x <= NU; x++, i++) {
        // Rollen: Der Krümmungsradius wächst, bis die Fläche eben ist
        const lo = (x / NU - 0.5) * 2 * Math.PI,
          la = Math.max(-1, Math.min(1, 1 - (2 * y) / NV)) * (Math.PI / 2 - (Math.PI / 2 - grenze) * q),
          w = lo * k;
        const nah = Math.cos(la) * (1 - q) + q,
          h = Math.sin(la) * (1 - q) + merk(klemme(la, -grenze, grenze)) * q;
        pos.setXYZ(
          i,
          L[0] + (Math.sin(w) / k) * R * nah * (1 - 0.42 * q),
          L[1] + h * R * (1 - 0.42 * q),
          L[2] + ((Math.cos(w) - q) / k) * R * nah * (1 - 0.42 * q) - q * 0.2,
        );
        uv.setXY(i, x / NU, 0.5 + la / Math.PI);
      }
    pos.needsUpdate = uv.needsUpdate = true;
    geo.computeVertexNormals();
    netz.rotation.y = 0.5 * (1 - q);
  };
  stelle(0.62);
  return {
    gruppe: g,
    blick: [0.05, 0.18, 1],
    regler: { name: 'Kugel aufrollen', wert: 0.62, stelle },
    hinweis: 'Alle blauen Kreise sind auf der Kugel gleich groß. Die rote Linie hält überall denselben Kurs.',
  };
};
weltkarte.vorher = async () => {
  land ??= await ladeLand();
};

const exponate: Record<string, Exponatbau> = {
  weltkarte,
  perspektive: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz();
    // Boden aus Fliesen und ein Haus hinter der Scheibe
    b.nimm(
      quader(2.4, 0.05, 2.4),
      stoff('raster', { farbe: '#d9cba9', farbe2: '#7c6a4e' }),
      [0, -0.025, -1.45],
    );
    const W = 0.42,
      H = 0.6,
      D = 0.5,
      zc = -1.35,
      xc = 0.15,
      haus: V3[] = [
        [-W, 0, D],
        [W, 0, D],
        [W, 0, -D],
        [-W, 0, -D],
        [-W, H, D],
        [W, H, D],
        [W, H, -D],
        [-W, H, -D],
        [0, H + 0.42, D],
        [0, H + 0.42, -D],
      ].map(([x, y, z]) => [x! + xc, y!, z! + zc] as V3);
    const kanten: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [4, 8],
      [5, 8],
      [6, 9],
      [7, 9],
      [8, 9],
    ];
    b.nimm(
      extr(
        [
          [-W, 0],
          [W, 0],
          [W, H],
          [0, H + 0.42],
          [-W, H],
        ],
        2 * D,
        { fase: 0.004 },
      ),
      stoff('lehm', { farbe: '#d0b184', farbe2: '#b08f61', relief: 0.25 }),
      [xc, 0, zc],
    );
    b.nimm(quader(0.18, 0.34, 0.01), stoff('glatt', { farbe: '#4a3527' }), [xc, 0.17, zc + D + 0.004]);
    // Rahmen mit Scheibe
    const RB = 1.7,
      RH = 1.45,
      RY = 0.86;
    for (const s of [-1, 1]) {
      b.nimm(kasten(0.06, RH + 0.12, 0.06, 0.01), h, [(s * (RB + 0.06)) / 2, RY, 0]);
      b.nimm(kasten(RB + 0.18, 0.06, 0.06, 0.01), h, [0, RY + (s * (RH + 0.06)) / 2, 0]);
      b.nimm(kasten(0.08, 0.06, 0.6, 0.01), h, [s * 0.8, 0.03, 0]);
    }
    b.nimm(quader(RB, RH, 0.008), stoff('glas', { farbe: '#dfe9e6', deckkraft: 0.22 }), [0, RY, 0]);
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [s * 0.8, 0.03, 0.26],
            [s * 0.85, 0.55, 0.02],
          ],
          0.02,
        ),
        h,
      );
    g.add(b.fertig());
    const raster: [V3, V3][] = [];
    for (let i = 0; i <= 6; i++) {
      raster.push(
        [
          [-1.2 + i * 0.4, 0, -0.26],
          [-1.2 + i * 0.4, 0, -2.65],
        ],
        [
          [-1.2, 0, -0.26 - i * 0.398],
          [1.2, 0, -0.26 - i * 0.398],
        ],
      );
    }
    const fein = new Faeden(raster.length, 0.004, new THREE.MeshBasicMaterial({ color: '#6d5a3c' })),
      dick = new Faeden(kanten.length, 0.0085, new THREE.MeshBasicMaterial({ color: '#8e2f1c' })),
      strahl = new Faeden(
        5,
        0.005,
        new THREE.MeshBasicMaterial({ color: '#e8c468', transparent: true, opacity: 0.75 }),
      );
    const ab = new Bau();
    ab.nimm(kugel(0.055), 'schwarz');
    ab.nimm(kugel(0.075, [1, 1, 0.55], 20), 'weiss', [0, 0, 0.012]);
    const auge = ab.fertig(),
      stab = new Faeden(1, 0.018, h);
    g.add(fein.netz, dick.netz, strahl.netz, auge, stab.netz);
    const grenze = (p: V3): V3 => [
      klemme(p[0], -RB / 2, RB / 2),
      klemme(p[1], RY - RH / 2, RY + RH / 2),
      0.008,
    ];
    const stelle = (s: number): void => {
      const E: V3 = [0.75 - 1.1 * s, 0.55 + 0.75 * s, 1.55],
        bild = (p: V3): V3 => {
          const q = E[2] / (E[2] - p[2]);
          return grenze([E[0] + (p[0] - E[0]) * q, E[1] + (p[1] - E[1]) * q, 0]);
        };
      raster.forEach(([a, c], i) => fein.setze(i, bild(a), bild(c)));
      kanten.forEach(([a, c], i) => dick.setze(i, bild(haus[a]!), bild(haus[c]!)));
      [0, 1, 4, 5, 8].forEach((k, i) => strahl.setze(i, haus[k]!, E));
      auge.position.set(E[0], E[1], E[2] + 0.02);
      stab.setze(0, [E[0], 0, E[2] + 0.03], [E[0], E[1] - 0.06, E[2] + 0.03]);
    };
    stelle(0.7);
    return { gruppe: g, blick: [0.85, 0.45, 1], regler: { name: 'Auge bewegen', wert: 0.7, stelle } };
  },

  karavelle: () => {
    const g = new THREE.Group(),
      schiff = new THREE.Group(),
      b = new Bau(),
      m = { lang: 4.0, breit: 1.15, hoch: 0.74, bug: 0.42, heck: 0.5, spiegel: 0.55, flach: 0.05 },
      r = rumpf(m),
      rand = (u: number, v: number): V3 => {
        const w = r.breite(u);
        return [(u - 0.5) * m.lang, r.bord(u) - v, w];
      };
    b.nimm(
      r.schale,
      stoff('dielen', { farbe: '#8a6038', farbe2: '#4f351f', doppelseitig: true, skala: 0.8 }),
    );
    b.nimm(deck(m, 0.6, 0.1, 0.92), stoff('dielen', { farbe: '#b98d58', farbe2: '#7f5a33' }));
    b.nimm(deck(m, 0.92, 0.01, 0.26), stoff('dielen', { farbe: '#b98d58', farbe2: '#7f5a33' }));
    b.nimm(kasten(0.05, 0.34, 0.86, 0.01), holz('#7a5636', '#4a321e'), [-0.96, 0.75, 0]);
    // Barghölzer und Spanten
    for (const s of [-1, 1])
      for (const v of [0.0, 0.2, 0.36])
        b.nimm(
          rohr(
            Array.from({ length: 24 }, (_, i) => {
              const u = 0.02 + (i / 23) * 0.93,
                p = rand(u, v);
              return [p[0], p[1], s * p[2] * (1 - v * 0.25)] as V3;
            }),
            0.022,
          ),
          holz('#5d4028', '#38261a'),
        );
    b.nimm(
      extr(
        [
          [-0.05, 0.95],
          [0.06, 0.95],
          [0.04, 0.02],
          [-0.2, 0.02],
          [-0.22, 0.3],
          [-0.06, 0.6],
        ],
        0.05,
      ),
      holz('#5d4028', '#38261a'),
      [-2.0, 0, 0],
    );
    // Lateinersegel an schrägen Rahen
    const tuch_ = stoff('gewebe', {
      farbe: '#e6dcc3',
      farbe2: '#c6b894',
      skala: 5,
      relief: 0.25,
      doppelseitig: true,
    });
    for (const [x, h, l, k] of [
      [0.62, 2.15, 2.75, 0],
      [-0.72, 1.75, 2.1, 1],
      [-1.6, 1.25, 1.45, 2],
    ] as const) {
      const fuss = k ? 0.9 : 0.6,
        a = 52 * G,
        mx = x,
        my = fuss + h * 0.86,
        v: V3 = [mx + Math.cos(a) * l * 0.36, my - Math.sin(a) * l * 0.36, 0.1],
        o: V3 = [mx - Math.cos(a) * l * 0.64, my + Math.sin(a) * l * 0.62, 0.06],
        s: V3 = [mx - l * 0.72, fuss + 0.22, 0.52];
      b.nimm(
        rohr(
          [
            [x, 0.2, 0],
            [x + 0.02, fuss + h, 0],
          ],
          (t) => 0.045 - 0.02 * t,
        ),
        holz(),
      );
      b.nimm(
        rohr(
          [v, [(v[0] + o[0]) / 2 + 0.05, (v[1] + o[1]) / 2 + 0.03, 0.08], o],
          (t) => 0.03 - 0.017 * Math.abs(2 * t - 1),
        ),
        holz(),
      );
      b.nimm(segel([v, s, o, o], [0.06, 0.02, 0.3], 18, 18), tuch_);
      for (const [p, q] of [
        [s, [x - l * 0.55, fuss + 0.05, 0.4]],
        [v, [x + 0.7, fuss + 0.12, 0]],
        [
          [x + 0.02, fuss + h, 0],
          [x - 0.1, fuss, 0.5],
        ],
        [
          [x + 0.02, fuss + h, 0],
          [x - 0.1, fuss, -0.5],
        ],
      ] as [V3, V3][])
        b.nimm(rohr([p, q], 0.008, { seg: 5, stuecke: 1 }), 'seil');
    }
    b.nimm(
      segel(
        [
          [-0.12, 3.02, 0],
          [-0.6, 2.98, 0.12],
          [-0.6, 3.1, 0.1],
          [-0.12, 3.14, 0],
        ],
        [0, 0.03, 0.06],
        8,
        4,
      ),
      stoff('gewebe', { farbe: '#a23a26', farbe2: '#7c2a1b', doppelseitig: true }),
    );
    figur(b, [-1.35, 0.92, 0.12], 80, {
      gewand: 'hose',
      groesse: 0.42,
      gewandfarbe: '#7c3a2a',
      hut: 'krempe',
      hutfarbe: '#3a2c22',
    });
    figur(b, [0.2, 0.6, 0.15], 20, {
      groesse: 0.4,
      gewand: 'hose',
      gewandfarbe: '#8a9a8f',
      hosenfarbe: '#6a5a45',
      haltung: 'heben',
    });
    schiff.add(b.fertig());
    const meer = new THREE.Mesh(
      tuch(
        5.2,
        2.6,
        (u, v) => {
          const x = (u - 0.5) * 5.4,
            z = (0.5 - v) * 2.8;
          return [x, 0.3 + 0.035 * Math.sin(x * 4.2 + z * 2) + 0.025 * Math.sin(z * 7 - x * 1.5), z];
        },
        90,
        50,
      ),
      stoff('wasser', { farbe: '#33616b', farbe2: '#183840' }),
    );
    meer.receiveShadow = true;
    g.add(schiff, meer);
    schiff.rotation.x = 0.1;
    return {
      gruppe: g,
      blick: [0.35, 0.3, 1],
      laeuft: true,
      takt: (_d, t) => (
        (schiff.rotation.z = 0.025 * Math.sin(t * 0.9)),
        (schiff.rotation.x = 0.1 + 0.025 * Math.sin(t * 0.7)),
        (schiff.position.y = 0.025 * Math.sin(t * 1.1)),
        true
      ),
    };
  },

  'inka-strasse': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(9),
      fels = stoff('stein', { farbe: '#9a8d76', farbe2: '#6b6050', relief: 1.4 }),
      mauer = stoff('stein', { farbe: '#bfb49b', farbe2: '#8f846c', relief: 0.6 });
    // Zwei Felswände, dazwischen die Brücke aus Gras
    b.nimm(
      unruhe(
        extr(
          [
            [-3.0, 0],
            [-0.95, 0],
            [-1.1, 0.7],
            [-1.02, 1.3],
            [-1.15, 1.6],
            [-3.0, 1.6],
          ],
          1.9,
          { fase: 0.04 },
        ),
        0.07,
        2.4,
      ),
      fels,
    );
    b.nimm(
      unruhe(
        extr(
          [
            [0.95, 0],
            [2.7, 0],
            [2.7, 2.35],
            [2.2, 2.35],
            [1.85, 1.95],
            [1.5, 1.6],
            [1.15, 1.6],
            [1.0, 1.1],
            [1.12, 0.6],
          ],
          1.9,
          { fase: 0.04 },
        ),
        0.07,
        2.4,
        3,
      ),
      fels,
    );
    b.nimm(
      quader(2.1, 0.06, 1.9, 'y'),
      stoff('wasser', { farbe: '#5d9290', farbe2: '#2f5d5f' }),
      [0, 0.03, 0],
    );
    // Pflaster, Brüstung, Treppe
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 4; k++)
        b.nimm(
          unruhe(kasten(0.225, 0.07, 0.17, 0.02), 0.012, 7, i * 5 + k),
          mauer,
          [-2.85 + i * 0.235, 1.63, -0.27 + k * 0.18],
          [0, zwischen(z, -5, 5), 0],
        );
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1])
        for (let y = 0; y < 2; y++)
          b.nimm(unruhe(kasten(0.25, 0.13, 0.16, 0.025), 0.014, 7, i * 3 + y), mauer, [
            -2.85 + i * 0.26 + y * 0.08,
            1.67 + y * 0.13,
            s * 0.48,
          ]);
    for (let i = 0; i < 7; i++)
      for (let k = 0; k < 3; k++)
        b.nimm(unruhe(kasten(0.2, 0.12, 0.24, 0.02), 0.01, 7, i + k * 9), mauer, [
          1.3 + i * 0.15,
          1.65 + i * 0.118,
          -0.24 + k * 0.24,
        ]);
    for (const s of [-1, 1])
      for (const x of [-1.32, 1.28])
        b.nimm(unruhe(kasten(0.3, 0.62, 0.3, 0.03), 0.02, 5, x + s), mauer, [x, 1.88, s * 0.42]);
    const seil = stoff('stroh', { farbe: '#c4a457', farbe2: '#87692f' }),
      haenge = (x: number, t: number): number => 1.62 - t * (1 - (x / 1.2) ** 2);
    const tau = (y: number, tief: number, zz: number, r: number): void =>
      void b.nimm(
        strang(
          Array.from({ length: 9 }, (_, i) => {
            const x = -1.25 + i * 0.3125;
            return [x, y + haenge(x, tief) - 1.62, zz] as V3;
          }),
          r,
          { litzen: 3, gang: 0.1 },
        ),
        seil,
      );
    for (const q of [-0.14, -0.05, 0.05, 0.14]) tau(1.64, 0.42, q, 0.032);
    for (const s of [-1, 1]) {
      tau(2.08, 0.4, s * 0.36, 0.036);
      for (let i = 0; i < 17; i++) {
        const x = -1.12 + i * 0.14;
        b.nimm(
          rohr(
            [
              [x, haenge(x, 0.42) + 0.02, s * 0.14],
              [x + 0.05, haenge(x, 0.4) + 0.46, s * 0.36],
            ],
            0.009,
            { seg: 5, stuecke: 1 },
          ),
          seil,
        );
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = -1.17 + i * 0.06;
      b.nimm(
        rohr(
          [
            [x, haenge(x, 0.42) + 0.045, -0.2],
            [x + 0.01, haenge(x, 0.42) + 0.045, 0.2],
          ],
          0.014,
          { seg: 5, stuecke: 1 },
        ),
        stoff('rinde', { farbe: '#8f7347', farbe2: '#5f4a2c' }),
      );
    }
    figur(b, [-0.42, haenge(-0.42, 0.42) + 0.06, 0], 90, {
      farbe: '#9a6242',
      groesse: 0.62,
      gewand: 'kittel',
      gewandfarbe: '#b0432b',
      haltung: 'gehen',
      hut: 'tuch',
      hutfarbe: '#d9b24a',
    });
    tier(b, 'lama', [-2.35, 1.66, 0.02], 90, { mass: 0.42, farbe: '#d8c6a2' });
    tier(b, 'lama', [-1.75, 1.66, -0.04], 90, { mass: 0.42, farbe: '#8a6a48' });
    for (const x of [-2.35, -1.75])
      for (const s of [-1, 1])
        b.nimm(
          unruhe(kasten(0.17, 0.12, 0.07, 0.03), 0.01, 6),
          stoff('gewebe', { farbe: '#c9b487', farbe2: '#a38d5e' }),
          [x, 2.02, s * 0.1 + (x < -2 ? 0.02 : -0.04)],
        );
    g.add(b.fertig());
    const o: V3[] = Array.from({ length: 170 }, () => {
      const s = z() < 0.6;
      return s
        ? ([zwischen(z, -2.95, -1.25), 1.6, (z() < 0.5 ? 1 : -1) * zwischen(z, 0.6, 0.9)] as V3)
        : ([zwischen(z, 2.25, 2.65), 2.34, zwischen(z, -0.85, 0.85)] as V3);
    });
    g.add(gras(o, 0.16, '#8f8a42', '#cdbd6a', { halme: 6, breite: 0.012 }));
    return { gruppe: g, blick: [0.2, 0.32, 1] };
  },

  buchdruck: () => {
    const g = new THREE.Group(),
      b = new Bau();
    const zeichne =
      (s: string, spiegel: boolean): Maler =>
      (c, B, H) => {
        c.fillStyle = '#000';
        c.fillRect(0, 0, B, H);
        c.fillStyle = '#fff';
        c.font = `600 ${H * 0.86}px 'Literata Variable', serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.translate(B / 2, H * 0.54);
        if (spiegel) c.scale(-1, 1);
        c.fillText(s, 0, 0);
      };
    // Ein Typenkörper: überall gleich hoch, nur in der Breite verschieden
    const typ = (s: string, br: number, h: number, nu = 60): Geo =>
      relief(
        br,
        h,
        150,
        0.075,
        zeichne(s, true),
        (u, v, d) => {
          const r = u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98;
          return [(u - 0.5) * br, r ? -0.95 : d, (0.5 - v) * h];
        },
        { nu, weich: 1, dunkel: 0 },
      );
    // Winkelhaken mit einer gesetzten Zeile, Kopf stehend und seitenverkehrt
    const zeile = [...'Biblia'],
      breit: Record<string, number> = { B: 0.4, i: 0.2, b: 0.34, l: 0.2, a: 0.32 };
    let x = 1.02;
    const haken = new Bau();
    for (const s of zeile) {
      const br = breit[s]!;
      haken.nimm(typ(s, br, 0.56, 70), blei(), [x - br / 2, 0.55, 0], [0, 180, 0]);
      x -= br + 0.008;
    }
    haken.nimm(
      quader(2.9, 0.05, 0.92),
      stoff('metall', { farbe: '#c39a50', farbe2: '#8a6a34', rau: 0.36, metall: 0.72, p: [0.12, 0, 0, 0] }),
      [-0.1, -0.44, 0.08],
    );
    for (const [zz, hoch] of [
      [-0.33, 0.82],
      [0.52, 0.16],
    ] as const)
      haken.nimm(
        quader(2.9, hoch, 0.05),
        stoff('metall', { farbe: '#c39a50', farbe2: '#8a6a34', rau: 0.36, metall: 0.72, p: [0.12, 0, 0, 0] }),
        [-0.1, -0.44 + hoch / 2, zz],
      );
    for (const q of [1.06, x - 0.02])
      haken.nimm(
        quader(0.06, 0.8, 0.8),
        stoff('metall', { farbe: '#c39a50', farbe2: '#8a6a34', rau: 0.36, metall: 0.72, p: [0.12, 0, 0, 0] }),
        [q, -0.05, 0.02],
      );
    const hk = haken.fertig();
    hk.position.set(-0.35, 0.62, -0.55);
    hk.rotation.set(0.42, 0.16, 0);
    g.add(hk);
    // Stempel, Matrize, frische Type mit Angusszapfen
    b.nimm(
      dreh(
        [
          [0.09, 0],
          [0.17, 0.12],
          [0.17, 0.95],
          [0.13, 1.0],
          [0, 1.0],
        ],
        4,
        { knick: 0.1 },
      ),
      stoff('metall', { farbe: '#6f7274', rau: 0.45, metall: 0.72 }),
      [-1.35, 0.14, 0.85],
      [90, 45, 100],
    );
    b.nimm(
      relief(
        0.42,
        0.95,
        300,
        0.05,
        (c, B, H) => {
          c.fillStyle = '#fff';
          c.fillRect(0, 0, B, H);
          c.fillStyle = '#000';
          c.font = `600 ${B * 0.8}px 'Literata Variable', serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('a', B / 2, H * 0.32);
        },
        (u, v, d) => [
          (u - 0.5) * 0.42,
          u < 0.01 || u > 0.99 || v < 0.01 || v > 0.99 ? 0 : 0.1 + d,
          (0.5 - v) * 0.95,
        ],
        { nu: 90, weich: 1, dunkel: 0.6 },
      ),
      stoff('metall', { farbe: '#c97b4a', farbe2: '#8a4a2a', rau: 0.36, metall: 0.72 }),
      [-0.45, 0, 0.95],
      [0, 14, 0],
    );
    b.nimm(typ('a', 0.34, 0.56, 80), blei(), [0.3, 0.28, 0.85], [90, 0, 24]);
    b.nimm(
      dreh(
        [
          [0.02, 0],
          [0.1, 0.3],
          [0, 0.3],
        ],
        4,
        { knick: 0.1 },
      ),
      blei(),
      [0.58, 0.24, 0.24],
      [100, -24, 0],
    );
    // Druckerballen
    b.nimm(
      verforme(
        dreh(
          kurve(
            [
              [0, 0],
              [0.3, 0.03],
              [0.4, 0.18],
              [0.3, 0.34],
              [0.1, 0.42],
            ],
            30,
          ),
          40,
        ),
        (v) => {
          v.x *= 1 + 0.03 * Math.sin(v.y * 40);
        },
      ),
      stoff('leder', { farbe: '#2a211c', farbe2: '#15100d' }),
      [1.45, 0, 0.75],
    );
    b.nimm(
      dreh(
        [
          [0.1, 0.38],
          [0.12, 0.42],
          [0.07, 0.5],
          [0.06, 0.85],
          [0.09, 0.95],
          [0, 0.98],
        ],
        26,
      ),
      holz(),
      [1.45, 0, 0.75],
    );
    const druck = schirm(1.5, 0.6, 700, { grund: '#eee4cb' });
    druck.male((c, B, H) => {
      altern(c, B, H, 3, 0.7);
      c.fillStyle = '#1b1613';
      c.font = `600 ${H * 0.52}px 'Literata Variable', serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Biblia', B / 2, H * 0.52);
    });
    druck.mesh.rotation.set(-Math.PI / 2, 0, -0.14);
    druck.mesh.position.set(0.25, 0.012, 1.65);
    druck.mesh.receiveShadow = true;
    g.add(b.fertig(), druck.mesh);
    return { gruppe: g, blick: [0.08, 0.8, 1] };
  },

  'kolumbus-austausch': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(14),
      glatt = (f: string, f2 = f, rau = 0.6): THREE.Material => stoff('glatt', { farbe: f, farbe2: f2, rau }),
      blatt = stoff('laub', { farbe: '#5f8038', farbe2: '#3a5423', doppelseitig: true });
    for (const s of [-1, 1]) {
      b.nimm(quader(2.1, 0.06, 1.75), stoff('dielen', { farbe: '#a07a4d', farbe2: '#6b4c2b' }), [
        s * 1.2,
        0.03,
        0,
      ]);
      for (const q of [-1, 1]) {
        b.nimm(kasten(2.1, 0.22, 0.05, 0.01), holz(), [s * 1.2, 0.14, q * 0.86]);
        b.nimm(kasten(0.05, 0.22, 1.72, 0.01), holz(), [s * 1.2 + q * 1.03, 0.14, 0]);
      }
    }
    // Links aus Amerika: Mais, Kartoffel, Tomate, Chili, Kakao, Ananas
    const L = -1.2;
    for (const [i, f] of ['#e2b64a', '#8a3a2c'].entries())
      b.teil(
        'mais',
        (q) => {
          q.nimm(
            dreh(
              kurve(
                [
                  [0, 0],
                  [0.09, 0.03],
                  [0.1, 0.3],
                  [0.06, 0.62],
                  [0, 0.72],
                ],
                20,
              ),
              24,
            ),
            glatt('#d9c48c'),
          );
          for (let r = 0; r < 12; r++)
            for (let j = 0; j < 15; j++) {
              const v = (j + 0.5) / 15,
                w = (r / 12) * 6.283,
                R = 0.1 * (1 - 0.55 * v ** 3);
              q.nimm(
                kugel(1, [0.029, 0.026, 0.02], 7),
                glatt(f, f, 0.4),
                [Math.cos(w) * R, v * 0.7, Math.sin(w) * R],
                [0, 90 - w / G, 0],
              );
            }
          for (let k = 0; k < 5; k++) {
            const w = k * 1.257;
            q.nimm(
              rohr(
                [
                  [0, -0.03, 0],
                  [Math.cos(w) * 0.14, 0.15, Math.sin(w) * 0.14],
                  [Math.cos(w) * 0.2, 0.42, Math.sin(w) * 0.2],
                ],
                (t) => 0.075 * Math.sin(Math.PI * Math.min(0.96, t * 0.9 + 0.1)),
                { flach: 0.12 },
              ),
              blatt,
            );
          }
        },
        [L - 0.75 + i * 0.32, 0.2, -0.25],
        [-78, 12 * i, 0],
      );
    for (let i = 0; i < 9; i++)
      b.nimm(
        unruhe(kugel(0.13, [1.3, 0.85, 1], 18), 0.025, 7, i),
        stoff('erde', { farbe: '#b08a58', farbe2: '#8a6538', relief: 0.35 }),
        [
          L - 0.05 + (i % 3) * 0.24 + zwischen(z, -0.03, 0.03),
          0.17 + (i > 5 ? 0.15 : 0),
          -0.55 + (Math.floor(i / 3) % 2) * 0.24,
        ],
        [0, z() * 180, 0],
      );
    for (let i = 0; i < 5; i++) {
      const p: V3 = [L - 0.75 + (i % 3) * 0.25, 0.18, 0.5 + Math.floor(i / 3) * -0.24];
      b.nimm(
        verforme(kugel(0.125, [1, 0.8, 1], 26), (v) => {
          const a = Math.atan2(v.z, v.x);
          v.multiplyScalar(1 + 0.04 * Math.cos(a * 5));
        }),
        glatt('#c43c22', '#c43c22', 0.25),
        p,
      );
      for (let k = 0; k < 5; k++)
        b.nimm(
          rohr(
            [
              [p[0], p[1] + 0.1, p[2]],
              [p[0] + Math.cos(k * 1.257) * 0.07, p[1] + 0.105, p[2] + Math.sin(k * 1.257) * 0.07],
            ],
            (t) => 0.012 * (1 - t) + 0.002,
          ),
          glatt('#5f8038'),
        );
    }
    for (let i = 0; i < 6; i++)
      b.nimm(
        rohr(
          [
            [L + 0.05 + i * 0.09, 0.13, 0.35],
            [L + 0.08 + i * 0.09, 0.15, 0.55],
            [L + 0.02 + i * 0.1, 0.11, 0.74],
          ],
          (t) => 0.036 * Math.sin(Math.PI * Math.min(0.99, 0.32 + t * 0.68)),
        ),
        glatt(i % 3 ? '#b8301c' : '#d99a2a', undefined, 0.22),
      );
    b.nimm(
      verforme(kugel(0.2, [0.75, 0.72, 1.5], 36), (v) => {
        const a = Math.atan2(v.y, v.x);
        v.x *= 1 + 0.06 * Math.cos(a * 10);
        v.y *= 1 + 0.06 * Math.cos(a * 10);
      }),
      glatt('#a8602a', '#7c3f1a', 0.5),
      [L + 0.78, 0.2, 0.35],
      [0, 28, 0],
    );
    b.teil(
      'ananas',
      (q) => {
        for (let r = 0; r < 9; r++)
          for (let k = 0; k < 11; k++) {
            const v = (r + 0.5) / 9,
              a = ((k + (r % 2) * 0.5) / 11) * 6.283,
              R = 0.19 * Math.sin(Math.PI * (0.14 + 0.74 * v)) ** 0.6;
            q.nimm(
              dreh(
                [
                  [0.052, 0],
                  [0.036, 0.024],
                  [0.008, 0.04],
                  [0, 0.05],
                ],
                6,
              ),
              glatt('#b98432', '#7f6a2c', 0.6),
              [Math.cos(a) * R, v * 0.48, Math.sin(a) * R],
              [0, -a / G, -90],
            );
          }
        q.nimm(kugel(0.17, [1, 1.5, 1], 20), glatt('#8f6a2a'), [0, 0.24, 0]);
        for (let k = 0; k < 16; k++) {
          const a = k * 2.4,
            n = 0.05 + k * 0.011;
          q.nimm(
            rohr(
              [
                [0, 0.44, 0],
                [Math.cos(a) * n, 0.62, Math.sin(a) * n],
                [Math.cos(a) * n * 2.1, 0.78 - k * 0.012, Math.sin(a) * n * 2.1],
              ],
              (t) => 0.03 * (1 - t) + 0.003,
              { flach: 0.25 },
            ),
            blatt,
          );
        }
      },
      [L + 0.72, 0.07, -0.45],
    );
    // Rechts nach Amerika: Weizen, Zuckerrohr, Bananen, Kaffee, Zwiebeln
    for (let i = 0; i < 15; i++) {
      const x = 0.32 + (i % 5) * 0.06,
        y = 0.12 + Math.floor(i / 5) * 0.05;
      b.nimm(
        rohr(
          [
            [x, y, 0.75],
            [x + 0.02, y + 0.02, -0.1],
          ],
          0.012,
        ),
        'stroh',
      );
      aehre(b, [x + 0.02, y + 0.02, -0.12], [-88 + (i % 3) * 6, (i % 5) * 4 - 8, 0], {
        lang: 0.42,
        reihen: 8,
        grannen: 0.4,
      });
    }
    b.nimm(wickel([0.45, 0.17, 0.42], [0.45, 0.17, 0.5], 0.2, 4, 0.014), 'seil');
    for (let i = 0; i < 6; i++) {
      const x = 0.95 + i * 0.1,
        st = glatt(i % 2 ? '#a8a04a' : '#8f7a3e', undefined, 0.35);
      b.nimm(
        rohr(
          [
            [x, 0.13 + (i % 2) * 0.08, -0.78],
            [x, 0.13 + (i % 2) * 0.08, 0.25],
          ],
          0.05,
        ),
        st,
      );
      for (let k = 0; k < 5; k++)
        b.nimm(
          rohr(
            [
              [x, 0.13 + (i % 2) * 0.08, -0.7 + k * 0.2],
              [x, 0.13 + (i % 2) * 0.08, -0.685 + k * 0.2],
            ],
            0.056,
          ),
          glatt('#6d5f2e'),
        );
    }
    for (let i = 0; i < 7; i++) {
      const a = -0.8 + i * 0.27;
      b.nimm(
        rohr(
          [
            [1.85, 0.32, -0.45],
            [1.85 + Math.sin(a) * 0.17, 0.24, -0.3 + Math.cos(a) * 0.05],
            [1.85 + Math.sin(a) * 0.27, 0.14, -0.08 + Math.cos(a) * 0.08],
          ],
          (t) => 0.02 + 0.035 * Math.sin(Math.PI * klemme(t * 1.1 - 0.05, 0, 1)) ** 0.5,
        ),
        glatt('#dcb63a', '#b98f28', 0.45),
      );
    }
    for (let i = 0; i < 70; i++) {
      const a = z() * 6.283,
        r = Math.sqrt(z()) * 0.24;
      b.nimm(
        kugel(0.032, [1.25, 0.7, 0.9], 9),
        glatt(i % 5 ? '#5a3420' : '#a8321f', undefined, 0.35),
        [1.0 + Math.cos(a) * r, 0.09 + (0.24 - r) * 0.4 * z(), 0.58 + Math.sin(a) * r],
        [z() * 40, z() * 180, 0],
      );
    }
    for (let i = 0; i < 6; i++)
      b.nimm(
        dreh(
          kurve(
            [
              [0, 0],
              [0.09, 0.02],
              [0.13, 0.1],
              [0.05, 0.2],
              [0.015, 0.27],
              [0, 0.28],
            ],
            26,
          ),
          26,
        ),
        glatt(i % 2 ? '#b8743a' : '#8a3a4c', undefined, 0.4),
        [1.55 + (i % 3) * 0.25, 0.06, 0.35 + Math.floor(i / 3) * 0.27],
        [i * 9 - 20, 0, 12],
      );
    g.add(b.fertig());
    for (const [s, t] of [
      [-1, 'Aus Amerika'],
      [1, 'Nach Amerika'],
    ] as const) {
      const p = schirm(1.5, 0.24, 700, { durchsichtig: true });
      p.male((c, B, H) => {
        c.fillStyle = '#e4e8e5';
        c.font = `500 ${H * 0.72}px 'Geologica Variable', sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(t, B / 2, H / 2);
      });
      p.mesh.rotation.x = -Math.PI / 2;
      p.mesh.position.set(s * 1.2, 0.006, 1.08);
      g.add(p.mesh);
    }
    return { gruppe: g, blick: [0, 0.75, 1] };
  },

  heliozentrisch: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      R = 2.75,
      bahn = [0.213, 0.397, 0.55, 0.838],
      jahr = [0.241, 0.615, 1, 1.881],
      start = [1.2, 3.4, 0, 0];
    // Bahnen im Verhältnis der Umlaufzeiten; außen der Ring der Fixsterne
    b.nimm(zyl(R + 0.12, R + 0.12, 0.08, 120), stoff('glatt', { farbe: '#29323a', rau: 0.7 }), [0, -0.04, 0]);
    g.add(b.fertig());
    const plan = schirm(2 * R + 0.1, 2 * R + 0.1, 1600, { durchsichtig: true, rau: 0.8 });
    const z = zufall(7),
      sterne = Array.from(
        { length: 150 },
        () => [z() * 6.283, zwischen(z, 2.24, 2.71), zwischen(z, 1, 3.4)] as const,
      );
    plan.male((c, B) => {
      const k = B / (2 * R + 0.1);
      c.translate(B / 2, B / 2);
      c.strokeStyle = 'rgba(222,190,128,.8)';
      c.lineWidth = 3;
      for (const r of bahn) {
        c.beginPath();
        c.arc(0, 0, r * k, 0, 7);
        c.stroke();
      }
      c.lineWidth = 5;
      for (const r of [2.2, R]) {
        c.beginPath();
        c.arc(0, 0, r * k, 0, 7);
        c.stroke();
      }
      c.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = i * 30 * G;
        c.beginPath();
        c.moveTo(Math.cos(a) * 2.2 * k, Math.sin(a) * 2.2 * k);
        c.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k);
        c.stroke();
      }
      c.fillStyle = '#f0e2bd';
      for (const [a, r, s] of sterne) {
        c.beginPath();
        c.arc(Math.cos(a) * r * k, Math.sin(a) * r * k, s, 0, 7);
        c.fill();
      }
    });
    plan.mesh.rotation.x = -Math.PI / 2;
    plan.mesh.position.y = 0.004;
    g.add(plan.mesh);
    const sonne = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 40, 24),
        new THREE.MeshBasicMaterial({ color: '#ffd37a' }),
      ),
      licht = new THREE.PointLight('#ffdca0', 3.2, 0, 1.2);
    sonne.position.y = licht.position.y = 0.24;
    g.add(sonne, licht);
    const farben = ['#a39a8e', '#e0c48a', '#4f86a8', '#b8553a'],
      planet = bahn.map((_, i) => {
        const q = new Bau(),
          r = [0.034, 0.056, 0.062, 0.05][i]!;
        q.nimm(kugel(r, [1, 1, 1], 28), stoff('glatt', { farbe: farben[i]!, rau: 0.6 }), [0, 0.24, 0]);
        q.nimm(
          rohr(
            [
              [0, 0, 0],
              [0, 0.24 - r, 0],
            ],
            0.009,
          ),
          'messing',
        );
        const o = q.fertig();
        g.add(o);
        return o;
      });
    const mond = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 16, 12),
        stoff('glatt', { farbe: '#d8d6cf' }),
      ),
      blick = new Faeden(1, 0.008, new THREE.MeshBasicMaterial({ color: '#f0c25c' })),
      N = 130,
      spur = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.022, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#f08a5a' }),
        N,
      ),
      o = new THREE.Object3D();
    spur.frustumCulled = false;
    g.add(mond, blick.netz, spur);
    const ort = (i: number, t: number): [number, number] => {
      const a = start[i]! + (t / jahr[i]!) * 6.2832;
      return [Math.cos(a) * bahn[i]!, -Math.sin(a) * bahn[i]!];
    };
    // Sichtlinie Erde–Mars bis zum Sternenring; die Spur wandert nach außen, so bleibt die Schleife sichtbar
    const ziel = (t: number, r: number): [number, number] => {
      const [ex, ez] = ort(2, t),
        [mx, mz] = ort(3, t),
        dx = mx - ex,
        dz = mz - ez,
        l = Math.hypot(dx, dz),
        ux = dx / l,
        uz = dz / l,
        p = ex * ux + ez * uz,
        q = -p + Math.sqrt(p * p - ex * ex - ez * ez + r * r);
      return [ex + ux * q, ez + uz * q];
    };
    const T0 = -0.55,
      D = 1.1;
    const stelle = (s: number): void => {
      const t = T0 + s * D;
      planet.forEach((q, i) => {
        const [x, zz] = ort(i, t);
        q.position.set(x, 0, zz);
      });
      const [ex, ez] = ort(2, t),
        w = t * 6.283 * 13.4,
        [sx, sz] = ziel(t, 2.27 + 0.42 * s);
      mond.position.set(ex + Math.cos(w) * 0.1, 0.24, ez + Math.sin(w) * 0.1);
      blick.setze(0, [ex, 0.24, ez], [sx, 0.05, sz]);
      for (let i = 0; i < N; i++) {
        const q = i / (N - 1),
          [x, zz] = ziel(T0 + q * D, 2.27 + 0.42 * q);
        o.position.set(x, 0.02, zz);
        o.scale.setScalar(q <= s ? 1 : 0);
        o.updateMatrix();
        spur.setMatrixAt(i, o.matrix);
      }
      spur.instanceMatrix.needsUpdate = true;
    };
    stelle(0.78);
    return {
      gruppe: g,
      blick: [0.15, 1, 0.85],
      regler: { name: 'Zeit', wert: 0.78, stelle },
      hinweis:
        'Abstände und Größen sind vereinfacht. Die roten Punkte zeigen, vor welchen Sternen man den Mars von der Erde aus sieht: Wenn sie ihn überholt, läuft er scheinbar rückwärts.',
    };
  },

  anatomie: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      k = knochen();
    const glied = (a: V3, c: V3, r: number, kopf = 1.35): Geo =>
      rohr(
        [a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2 - 0.01], c],
        (t) => r * (0.62 + (kopf - 0.62) * Math.abs(2 * t - 1) ** 3.2),
        { seg: 18, stuecke: 24 },
      );
    const fuge = (a: V3, c: V3, f: number): [V3, V3] => [
      [0, 1, 2].map((i) => a[i]! + (c[i]! - a[i]!) * f) as V3,
      [0, 1, 2].map((i) => c[i]! - (c[i]! - a[i]!) * f) as V3,
    ];
    for (const { p, r } of FINGER)
      for (let i = 0; i < p.length - 1; i++) {
        const [a, c] = fuge(p[i]!, p[i + 1]!, 0.05);
        b.nimm(glied(a, c, r * (1 - i * 0.14)), k);
        b.nimm(kugel(r * (1 - i * 0.14) * 1.12, [1, 0.8, 0.9], 16), k, c);
      }
    for (const [x, y, z, r, sx, sy] of WURZEL)
      b.nimm(unruhe(kugel(r, [sx, sy, 0.85], 18), 0.012, 14, x * 9), k, [x, y, z]);
    b.nimm(
      rohr(
        [
          [-0.12, 0.08, 0],
          [-0.15, 0.4, 0.01],
          [-0.1, 0.73, 0.01],
        ],
        (t) => 0.058 + 0.052 * t ** 5 + 0.02 * (1 - t) ** 4,
      ),
      k,
    );
    b.nimm(
      rohr(
        [
          [0.1, 0.06, 0],
          [0.13, 0.4, 0],
          [0.12, 0.74, 0],
        ],
        (t) => 0.05 + 0.045 * (1 - t) ** 3 + 0.012 * t ** 6,
      ),
      k,
    );
    b.nimm(
      rohr(
        [
          [0, 0.1, -0.05],
          [0, 0.95, -0.075],
        ],
        0.012,
      ),
      'eisen',
    );
    b.nimm(kasten(0.75, 0.12, 0.5, 0.03), holz('#4a3a2c', '#2d231a'), [0, 0.04, 0]);
    const hand = b.fertig();
    hand.position.set(-0.85, 0, -0.35);
    hand.rotation.y = 0.2;
    g.add(hand);
    // Dasselbe Skelett als Holzschnitt mit Buchstaben
    const tafel: Maler = (c, B, H) => {
      altern(c, B, H, 5, 1.6);
      const X = (x: number): number => B * (0.5 + x * 0.42),
        Y = (y: number): number => H * (0.92 - y * 0.375);
      c.lineCap = 'round';
      const strich = (p: V3[], r: number): void => {
        for (const [f, w] of [
          ['#2a1f14', 2.2 * r * B * 0.42 + 13],
          ['#dcc99c', 2.2 * r * B * 0.42],
        ] as const) {
          c.strokeStyle = f;
          c.lineWidth = w;
          c.beginPath();
          p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])));
          c.stroke();
        }
      };
      strich(
        [
          [-0.12, 0.05, 0],
          [-0.11, 0.7, 0],
        ],
        0.07,
      );
      strich(
        [
          [0.11, 0.05, 0],
          [0.12, 0.72, 0],
        ],
        0.055,
      );
      for (const [x, y, , r] of WURZEL) {
        c.fillStyle = '#dcc99c';
        c.strokeStyle = '#2a1f14';
        c.lineWidth = 6;
        c.beginPath();
        c.ellipse(X(x), Y(y), r * B * 0.44, r * B * 0.4, 0.4, 0, 7);
        c.fill();
        c.stroke();
      }
      for (const { p, r } of FINGER)
        for (let i = 0; i < p.length - 1; i++) {
          const [a, d] = fuge(p[i]!, p[i + 1]!, 0.1);
          strich([a, d], r * (0.9 - i * 0.12));
        }
      c.strokeStyle = 'rgba(42,31,20,.6)';
      c.lineWidth = 2.2;
      for (let i = 0; i < 60; i++) {
        const y = 0.08 + i * 0.0105;
        for (const x of [-0.08, 0.14]) {
          c.beginPath();
          c.moveTo(X(x), Y(y));
          c.lineTo(X(x + 0.035), Y(y + 0.01));
          c.stroke();
        }
      }
      c.fillStyle = '#2a1f14';
      c.font = `italic 600 ${H * 0.042}px 'Literata Variable', serif`;
      for (const [s, x, y] of [
        ['A', -0.72, 1.55],
        ['B', -0.42, 2.0],
        ['C', 0.06, 2.22],
        ['D', 0.32, 2.05],
        ['E', 0.52, 1.7],
        ['F', -0.36, 0.84],
        ['G', 0.3, 0.9],
        ['H', -0.34, 0.35],
        ['K', 0.28, 0.35],
      ] as const)
        c.fillText(s, X(x), Y(y));
    };
    const text: Maler = (c, B, H) => {
      altern(c, B, H, 8, 1.6);
      c.fillStyle = '#2a1f14';
      c.font = `500 ${H * 0.036}px 'Literata Variable', serif`;
      c.textAlign = 'center';
      c.fillText('DE HVMANI CORPORIS', B / 2, H * 0.11);
      c.fillText('FABRICA', B / 2, H * 0.16);
      c.textAlign = 'left';
      ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K'].forEach((s, i) => {
        c.font = `italic 500 ${H * 0.03}px 'Literata Variable', serif`;
        c.fillText(s, B * 0.12, H * (0.255 + i * 0.075));
        zeilen(c, B * 0.2, H * (0.235 + i * 0.075), B * 0.68, 2, H * 0.03, '#3a2c1e', 30 + i, 0.32);
      });
    };
    const f = buch(text, tafel, { einband: '#5a3a26', papier: '#e2d3ae', dick: 0.24, mass: 0.98 });
    f.position.set(0.85, 0, 0.4);
    f.rotation.y = -0.18;
    g.add(f);
    return { gruppe: g, blick: [0.1, 0.55, 1] };
  },

  variolation: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      silber = stoff('metall', { farbe: '#c9cdd0', rau: 0.28, metall: 0.72 }),
      schorf = stoff('stein', { farbe: '#8a5a44', farbe2: '#5d382a', relief: 1 });
    g.add(
      (() => {
        const t = new THREE.Mesh(
          tuch(
            3.2,
            2.1,
            (u, v) => [
              (u - 0.5) * 3.3,
              0.02 + 0.025 * Math.sin(u * 9 + v * 4) * Math.sin(v * 7) + 0.02 * Math.sin(v * 13 - u * 5),
              (v - 0.5) * 2.15,
            ],
            70,
            50,
          ),
          stoff('gewebe', { farbe: '#7f3f38', farbe2: '#5c2a26', skala: 5, relief: 0.3, doppelseitig: true }),
        );
        t.receiveShadow = true;
        return t;
      })(),
    );
    // China: gebogenes Silberröhrchen und Döschen mit zerriebenem Schorf
    b.nimm(
      rohr(
        [
          [-1.45, 0.12, 0.5],
          [-0.9, 0.12, 0.42],
          [-0.35, 0.13, 0.35],
          [-0.08, 0.17, 0.22],
          [0.02, 0.26, 0.08],
        ],
        (t) => 0.05 - 0.02 * t,
        { seg: 22 },
      ),
      silber,
    );
    b.nimm(
      dreh(
        [
          [0.05, 0],
          [0.085, 0.02],
          [0.07, 0.05],
          [0.05, 0.05],
        ],
        26,
      ),
      silber,
      [-1.46, 0.12, 0.5],
      [0, 0, 82],
    );
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.2, 0.01],
            [0.26, 0.12],
            [0.22, 0.24],
          ],
          26,
        ),
        0.018,
        44,
      ),
      stoff('glatt', { farbe: '#dfe8ea', rau: 0.1 }),
      [-0.95, 0.04, -0.42],
    );
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.2, 0],
            [0.12, 0.06],
            [0, 0.09],
          ],
          30,
        ),
        0.018,
        16,
      ),
      schorf,
      [-0.95, 0.16, -0.42],
    );
    b.nimm(
      dreh(
        kurve(
          [
            [0, 0.12],
            [0.03, 0.12],
            [0.05, 0.08],
            [0.2, 0.05],
            [0.25, 0],
          ],
          26,
        ),
        44,
      ),
      stoff('glatt', { farbe: '#dfe8ea', rau: 0.1 }),
      [-0.42, 0.05, -0.62],
    );
    // Osmanisches Reich: Nussschale und Nadeln
    for (const [x, zz, voll] of [
      [0.45, -0.45, true],
      [0.85, -0.55, false],
    ] as const) {
      b.nimm(
        verforme(
          dreh(
            [
              [0, 0],
              [0.12, 0.03],
              [0.17, 0.12],
              [0.165, 0.17],
              [0.145, 0.165],
              [0.145, 0.12],
              [0.1, 0.055],
              [0, 0.03],
            ],
            44,
          ),
          (v) => {
            const a = Math.atan2(v.z, v.x),
              r = Math.hypot(v.x, v.z);
            v.x *= 1 + 0.05 * Math.sin(a * 7 + v.y * 30) * (r > 0.13 ? 1 : 0.4);
            v.z *= 1.25;
          },
        ),
        stoff('holz', { farbe: '#b08552', farbe2: '#75522d', relief: 1.4 }),
        [x, 0.05, zz],
      );
      if (voll)
        b.nimm(kugel(0.12, [1, 0.25, 1.2], 24), stoff('glatt', { farbe: '#d9c08a', rau: 0.2 }), [
          x,
          0.17,
          zz,
        ]);
    }
    b.nimm(
      strang(
        [
          [1.2, 0.07, -0.5],
          [1.55, 0.07, -0.42],
        ],
        0.02,
        { litzen: 3, gang: 0.05 },
      ),
      'seil',
    );
    for (let i = 0; i < 3; i++)
      b.nimm(
        rohr(
          [
            [1.05, 0.06 + i * 0.012, -0.5 + i * 0.05],
            [1.7, 0.065 + i * 0.012, -0.34 + i * 0.012],
          ],
          (t) => 0.011 * (1 - 0.8 * Math.abs(2 * t - 1) ** 6),
        ),
        silber,
      );
    // England: Lanzette mit Schildpattgriff
    for (const s of [-1, 1])
      b.nimm(
        extr(rundeck(0.72, 0.15, 0.07), 0.018, { fase: 0.006 }),
        stoff('glatt', { farbe: '#6b3f1f', farbe2: '#c08a3f', rau: 0.2 }),
        [0.55, 0.08 + s * 0.016, 0.55],
        [-90, 0, s * 9 + 8],
      );
    b.nimm(
      extr(
        [
          [-0.34, -0.055],
          [0.05, -0.06],
          [0.42, 0],
          [0.05, 0.06],
          [-0.34, 0.055],
        ],
        0.01,
        { fase: 0.004 },
      ),
      silber,
      [0.98, 0.08, 0.47],
      [-90, 0, 8],
    );
    b.nimm(zyl(0.022, 0.022, 0.07, 16), 'messing', [0.27, 0.085, 0.59]);
    g.add(b.fertig());
    return { gruppe: g, blick: [0.05, 0.85, 0.85] };
  },
};

export default exponate;
