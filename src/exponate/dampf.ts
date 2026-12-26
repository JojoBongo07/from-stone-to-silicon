import { geoEquirectangular, geoGraticule, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import * as THREE from 'three';
import { klang } from '../core/klang.ts';
import { klemme } from '../core/zahlen.ts';
import { zahl } from '../core/time.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { ladeLand } from '../karte/projektion.ts';
import { deck, gelenk, rumpf, spanne, speichenrad, wasserrad } from '../reise/szenen/teile.ts';
import { figur } from '../three/figuren.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  gefaess,
  huelse,
  kasten,
  kreis,
  kugel,
  kurve,
  quader,
  ring,
  rohr,
  rundeck,
  rundum,
  tuch,
  unruhe,
  verforme,
  zahnrad,
  zyl,
  type Geo,
  type P2,
  type V3,
} from '../three/kit.ts';
import { rauch, stab } from '../three/landschaft.ts';
import { flamme, glut } from '../three/natur.ts';
import { stoff } from '../three/stoff.ts';
import { erdkugel, holeLand, kugelort } from './erdkugel.ts';
import {
  guss,
  holz,
  klar,
  kupfer,
  lack,
  matt,
  messing,
  nord,
  offen,
  schwarz,
  stahl,
  sued,
} from './stoffe.ts';
import {
  Faeden,
  Schwarm,
  altern,
  anzeige,
  aufschrift,
  bildflaeche,
  bildtext,
  bogen,
  buch,
  liegend,
  schirm,
  schrift,
  teil,
  type Maler,
  weich,
  wickel,
  zeilen,
} from './teile.ts';
import type { Exponatbau } from './index.ts';

let land: GeoPermissibleObjects | null = null;

/** Fahrt der „Deptford“ mit Harrisons Uhr, 1761/62: Portsmouth, Madeira, Jamaika (vereinfachte Route) */
const FAHRT: [number, number][] = [
  [-1.1, 50.7],
  [-6.5, 48.6],
  [-13, 41],
  [-17, 32.7],
  [-28, 24],
  [-45, 16.5],
  [-60, 14.8],
  [-70, 16.4],
  [-76.8, 17.6],
];

const chronometer: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    R = 0.86,
    silber = stoff('metall', { farbe: '#d3d7da', rau: 0.24, metall: 0.75 });
  // Harrisons vierte Uhr: 13 Zentimeter breit, gebaut wie eine Taschenuhr
  const uhr = new THREE.Group();
  uhr.position.set(-0.85, 0.98, 0);
  uhr.rotation.set(-0.16, 0.16, 0);
  g.add(uhr);
  teil(uhr, (q) => {
    q.nimm(
      dreh(
        kurve(
          [
            [0, -0.3],
            [0.5, -0.27],
            [R + 0.02, -0.1],
            [R + 0.05, 0.02],
            [R, 0.08],
            [R - 0.05, 0.05],
          ],
          40,
        ),
        90,
      ),
      silber,
      [0, 0, 0],
      [90, 0, 0],
    );
    q.nimm(zyl(0.09, 0.11, 0.14, 26), silber, [0, R + 0.1, -0.08]);
    q.nimm(ring(0.17, 0.028, 44, 10), silber, [0, R + 0.32, -0.08]);
  });
  const zb = schirm(2 * R - 0.08, 2 * R - 0.08, 900, { durchsichtig: true, rau: 0.2 });
  zb.male((c, B) => {
    c.translate(B / 2, B / 2);
    c.beginPath();
    c.arc(0, 0, B * 0.495, 0, 7);
    c.fillStyle = '#f3f1e8';
    c.fill();
    c.fillStyle = c.strokeStyle = '#17191c';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
      c.save();
      c.rotate(i * 30 * GRAD);
      c.font = `600 ${B * 0.075}px 'Literata Variable', serif`;
      c.fillText(t, 0, -B * 0.32);
      c.restore();
    });
    for (let i = 0; i < 60; i++) {
      c.save();
      c.rotate(i * 6 * GRAD);
      c.lineWidth = i % 5 ? 1.5 : 4;
      c.beginPath();
      c.moveTo(0, -B * 0.385);
      c.lineTo(0, -B * 0.405);
      c.stroke();
      if (i % 5 === 0) {
        c.font = `500 ${B * 0.034}px 'Literata Variable', serif`;
        c.fillText(String(i || 60), 0, -B * 0.435);
      }
      c.restore();
    }
    c.lineWidth = 1.5;
    for (const r of [0.385, 0.405]) {
      c.beginPath();
      c.arc(0, 0, B * r, 0, 7);
      c.stroke();
    }
    // Rankenwerk zwischen Mitte und Ziffern
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate(i * 90 * GRAD);
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, -B * 0.25);
        c.bezierCurveTo(s * B * 0.13, -B * 0.27, s * B * 0.16, -B * 0.16, s * B * 0.07, -B * 0.14);
        c.bezierCurveTo(s * B * 0.02, -B * 0.14, s * B * 0.03, -B * 0.2, s * B * 0.075, -B * 0.19);
        c.stroke();
      }
      c.restore();
    }
  });
  zb.mesh.position.z = 0.065;
  uhr.add(zb.mesh);
  const blau = stoff('glatt', { farbe: '#1c2a44', rau: 0.2, metall: 0.4 });
  const zeiger = (l: number, w: number, z: number): THREE.Group =>
    teil(
      uhr,
      (q) =>
        void q.nimm(
          extr(
            [
              [-w * 0.5, -l * 0.16],
              [w * 0.5, -l * 0.16],
              [w * 0.4, l * 0.55],
              [w * 1.4, l * 0.66],
              [w * 0.4, l * 0.8],
              [0, l],
              [-w * 0.4, l * 0.8],
              [-w * 1.4, l * 0.66],
              [-w * 0.4, l * 0.55],
            ],
            0.008,
          ),
          blau,
        ),
      [0, 0, z],
    );
  const st = zeiger(0.46, 0.035, 0.09),
    mi = zeiger(0.68, 0.026, 0.105),
    se = zeiger(0.7, 0.008, 0.12);
  b.nimm(kasten(1.5, 0.1, 0.8, 0.03), holz('#6b3f26', '#3f2417'), [-0.85, 0.05, 0]);
  b.nimm(
    extr(
      [
        [-0.5, 0],
        [0.5, 0],
        [0.42, 0.2],
        [0.2, 0.09],
        [-0.2, 0.09],
        [-0.42, 0.2],
      ],
      0.3,
      { fase: 0.01 },
    ),
    holz('#6b3f26', '#3f2417'),
    [-0.85, 0.09, -0.06],
  );
  // Globus mit der Route
  const GX = 1.05,
    GY = 0.98,
    GR = 0.72;
  b.nimm(
    dreh(
      kurve(
        [
          [0.32, 0],
          [0.3, 0.05],
          [0.08, 0.1],
          [0.05, 0.2],
        ],
        24,
      ),
      44,
    ),
    holz('#6b3f26', '#3f2417'),
    [GX, 0, 0],
  );
  b.nimm(ring(GR + 0.05, 0.016, 90, 8), messing(), [GX, GY, 0], [0, 90, 0]);
  g.add(b.fertig());
  const bild = document.createElement('canvas');
  bild.width = 1600;
  bild.height = 800;
  const c = bild.getContext('2d')!,
    pfad = geoPath(
      geoEquirectangular()
        .scale(1600 / (2 * Math.PI))
        .translate([800, 400]),
      c,
    );
  c.fillStyle = '#b9c7c0';
  c.fillRect(0, 0, 1600, 800);
  c.strokeStyle = 'rgba(50,50,40,.4)';
  c.lineWidth = 1.4;
  c.beginPath();
  pfad(geoGraticule().step([15, 15])());
  c.stroke();
  if (land) {
    c.beginPath();
    pfad(land);
    c.fillStyle = '#c9a868';
    c.fill();
    c.strokeStyle = '#5a4526';
    c.lineWidth = 2;
    c.stroke();
  }
  c.strokeStyle = '#1c2a44';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(800, 0);
  c.lineTo(800, 800);
  c.stroke();
  const t = new THREE.CanvasTexture(bild);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const kugel_ = new THREE.Group(),
    netz = new THREE.Mesh(
      new THREE.SphereGeometry(GR, 80, 50),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }),
    );
  netz.castShadow = true;
  kugel_.add(netz);
  const ort = (lo: number, la: number, r: number): V3 => [
    r * Math.cos(la * GRAD) * Math.cos(lo * GRAD),
    r * Math.sin(la * GRAD),
    -r * Math.cos(la * GRAD) * Math.sin(lo * GRAD),
  ];
  const kurs = new THREE.CatmullRomCurve3(
      FAHRT.map(([lo, la]) => new THREE.Vector3(...ort(lo, la, GR + 0.004))),
    ),
    pkt = kurs.getPoints(80).map((p): V3 => {
      p.setLength(GR + 0.004);
      return [p.x, p.y, p.z];
    });
  kugel_.add(
    new THREE.Mesh(
      rohr(pkt, 0.007, { seg: 6, stuecke: 160 }),
      new THREE.MeshBasicMaterial({ color: '#a8321f' }),
    ),
  );
  const schiff = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 20, 14),
    stoff('glatt', { farbe: '#a8321f', rau: 0.3 }),
  );
  kugel_.add(schiff);
  kugel_.position.set(GX, GY, 0);
  kugel_.rotation.order = 'XYZ';
  g.add(kugel_);
  const text = bildtext(g);
  let zeit = 0;
  const stelle = (s: number): void => {
    const p = pkt[Math.round(s * (pkt.length - 1))]!,
      lo = -Math.atan2(p[2], p[0]) / GRAD,
      h = 12 - lo / 15;
    schiff.position.set(...p);
    // Der Meridian des Schiffs dreht sich nach vorn: dort steht die Sonne am höchsten
    kugel_.rotation.set(0.32, (-90 - lo) * GRAD, 0);
    zeit = h * 3600;
    text(
      `Mittag an Bord, ${Math.floor(h)}.${String(Math.floor((h % 1) * 60)).padStart(2, '0')} Uhr in Greenwich: ${Math.round(-lo)}° West`,
    );
  };
  const setze = (tt: number): void => {
    const w = Math.floor(tt * 5) / 5;
    se.rotation.z = (-w * Math.PI) / 30;
    mi.rotation.z = -((zeit / 3600) % 1) * 6.2832;
    st.rotation.z = -((zeit / 43200) % 1) * 6.2832;
  };
  stelle(0.55);
  setze(4);
  return {
    gruppe: g,
    blick: [0.02, 0.22, 1],
    laeuft: true,
    takt: (_d, tt) => (setze(tt), true),
    regler: { name: 'Nach Westen segeln', wert: 0.55, stelle },
    hinweis:
      'Die Uhr zeigt immer Greenwich-Zeit. Je weiter westlich das Schiff, desto später ist es dort, wenn die Sonne an Bord am höchsten steht.',
  };
};
chronometer.vorher = async () => {
  land ??= await ladeLand();
};

const exponate: Record<string, Exponatbau> = {
  chronometer,
  kokshochofen: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(8),
      innen = (y: number): number =>
        y < 0.5 ? 0.25 : y < 1.05 ? 0.25 + ((y - 0.5) / 0.55) * 0.27 : 0.52 - ((y - 1.05) / 1.5) * 0.14;
    const mantel = stoff('stein', { farbe: '#a3917a', farbe2: '#7a6a57', relief: 0.6 }),
      futter = stoff('mauer', { farbe: '#a5644a', farbe2: '#6f3d2d' }),
      koks = stoff('stein', { farbe: '#383a3d', farbe2: '#232527', relief: 1.4 }),
      erz = stoff('stein', { farbe: '#8d4a30', farbe2: '#613020', relief: 0.8 }),
      kalk = stoff('stein', { farbe: '#d8d0bd', farbe2: '#aba28d', relief: 0.6 });
    const { von, bis } = offen(176);
    b.nimm(
      dreh(
        [
          [0.72, 0],
          [1.02, 0],
          [1.02, 0.3],
          [0.8, 1.3],
          [0.68, 2.62],
          [0.55, 2.62],
          [0.67, 1.1],
          [0.42, 0.5],
          [0.42, 0],
        ],
        60,
        { von, bis, knick: 0.4 },
      ),
      mantel,
    );
    b.nimm(
      dreh(
        [
          [0.25, 0],
          [0.43, 0],
          [0.43, 0.5],
          [0.68, 1.1],
          [0.56, 2.62],
          [0.39, 2.62],
          [0.52, 1.05],
          [0.25, 0.5],
        ],
        60,
        { von, bis, knick: 0.4 },
      ),
      futter,
    );
    for (const s of [-1, 1]) {
      const m: P2[] = [
          [0.43, 0],
          [1.02, 0],
          [1.02, 0.3],
          [0.8, 1.3],
          [0.68, 2.62],
          [0.56, 2.62],
          [0.68, 1.1],
          [0.43, 0.5],
        ],
        f: P2[] = [
          [0.25, 0],
          [0.43, 0],
          [0.43, 0.5],
          [0.68, 1.1],
          [0.56, 2.62],
          [0.39, 2.62],
          [0.52, 1.05],
          [0.25, 0.5],
        ];
      b.nimm(extr(s > 0 ? m : m.map(([x, y]): P2 => [-x, y]).reverse(), 0.03), mantel);
      b.nimm(extr(s > 0 ? f : f.map(([x, y]): P2 => [-x, y]).reverse(), 0.034), futter, [0, 0, 0.002]);
    }
    // Lagen aus Koks, Erz und Kalkstein; der feste Koks trägt die ganze Säule
    let y = 0.62;
    for (let i = 0; y < 2.5; i++) {
      const art = [koks, erz, kalk][i % 3]!,
        h = [0.19, 0.13, 0.05][i % 3]!,
        y1 = Math.min(2.52, y + h),
        a = innen(y),
        c = innen(y1);
      b.nimm(
        extr(
          [
            [-a, y],
            [a, y],
            [c, y1],
            [-c, y1],
          ],
          0.03,
        ),
        art,
        [0, 0, -0.03],
      );
      for (let k = 0; k < (i % 3 === 2 ? 14 : 24); k++) {
        const v = zwischen(z, 0.15, 0.85),
          q = innen(y + v * h) - 0.03;
        b.nimm(
          unruhe(
            kugel(zwischen(z, 0.026, 0.05) * (i % 3 === 2 ? 0.7 : 1), [1, 0.85, 0.8], 7),
            0.012,
            20,
            i * 40 + k,
          ),
          art,
          [zwischen(z, -q, q), y + v * h, zwischen(z, -0.02, 0.03)],
          [z() * 90, z() * 90, 0],
        );
      }
      y = y1;
    }
    // Vor den Düsen glüht der Koks, unten sammeln sich Eisen und darüber Schlacke
    b.nimm(
      extr(
        [
          [-0.25, 0.3],
          [0.25, 0.3],
          [0.31, 0.62],
          [-0.31, 0.62],
        ],
        0.03,
      ),
      glut(0.55),
      [0, 0, -0.03],
    );
    for (let k = 0; k < 40; k++)
      b.nimm(unruhe(kugel(0.04, [1, 0.85, 0.8], 7), 0.012, 20, k), k % 3 ? glut(0.45) : koks, [
        zwischen(z, -0.25, 0.25),
        zwischen(z, 0.36, 0.64),
        zwischen(z, -0.02, 0.03),
      ]);
    b.nimm(quader(0.5, 0.2, 0.05), glut(0.7), [0, 0.1, -0.02]);
    b.nimm(
      quader(0.5, 0.09, 0.05),
      stoff('glatt', { farbe: '#d79a52', rau: 0.3, glut: '#b8622a', glutstaerke: 0.35 }),
      [0, 0.245, -0.02],
    );
    b.nimm(quader(2.7, 0.05, 1.05), stoff('sand', { farbe: '#8f7d62', farbe2: '#6b5b45' }), [0, 0.0, 0.7]);
    // Sandbett: Rinne und Masseln wie Ferkel an der Sau
    b.nimm(kasten(0.09, 0.05, 0.55, 0.02), glut(0.65), [0, 0.03, 0.26]);
    b.nimm(kasten(1.9, 0.055, 0.09, 0.02), glut(0.5), [0, 0.03, 0.56]);
    for (let i = 0; i < 9; i++) {
      const x = -0.88 + i * 0.22;
      b.nimm(
        kasten(0.1, 0.06, 0.5, 0.025),
        Math.abs(i - 4) < 3 ? glut(0.55 - Math.abs(i - 4) * 0.13) : guss('#5a5553'),
        [x, 0.03, 0.88],
      );
    }
    // Wind aus Zylindergebläse
    b.nimm(
      rohr(
        [
          [1.62, 1.2, -0.25],
          [1.62, 1.35, -0.25],
          [1.4, 1.38, -0.2],
          [1.2, 1.1, -0.06],
          [1.16, 0.52, -0.02],
          [0.95, 0.44, 0],
          [0.27, 0.44, 0],
        ],
        (t2) => 0.075 - 0.04 * t2 ** 3,
        { seg: 18 },
      ),
      guss(),
    );
    b.nimm(huelse(0.34, 0.3, 1.0), guss('#54585c'), [1.62, 0.62, -0.25]);
    for (const q of [0.12, 1.12]) b.nimm(zyl(0.4, 0.4, 0.07, 44), guss('#54585c'), [1.62, q, -0.25]);
    g.add(b.fertig());
    const stange = teil(
      g,
      (q) =>
        void q
          .nimm(zyl(0.035, 0.035, 0.9, 16), stahl())
          .nimm(kasten(0.5, 0.07, 0.09, 0.02), holz(), [0, 0.45, 0]),
      [1.62, 1.4, -0.25],
    );
    const f = flamme(0.5, 0.3, 5, 3);
    f.position.set(0, 2.5, -0.2);
    const l = new THREE.PointLight('#ffa050', 0.9, 2.4, 2);
    l.position.set(0, 0.35, 0.6);
    g.add(f, l);
    return {
      gruppe: g,
      blick: [0.3, 0.32, 1],
      laeuft: true,
      takt: (_d, t) => ((stange.position.y = 1.42 + 0.16 * Math.sin(t * 2.4)), true),
    };
  },

  dampfmaschine: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      ARM = 1.15,
      BY = 2.72,
      ZX = -ARM,
      ri = 0.29,
      y0 = 1.12,
      H = 0.78,
      ziegel = stoff('mauer', { farbe: '#a5644a', farbe2: '#6f3d2d' });
    // Kessel im Mauerwerk, darüber der offene Zylinder
    b.nimm(
      dreh(
        [
          [0.5, 0],
          [0.66, 0],
          [0.66, 0.62],
          [0.5, 0.62],
          [0.5, 0],
        ],
        50,
        { ...offen(120), knick: 0.4 },
      ),
      ziegel,
      [ZX, 0, 0],
    );
    b.nimm(
      dreh(
        kurve(
          [
            [0, 0.3],
            [0.42, 0.33],
            [0.5, 0.5],
            [0.44, 0.78],
            [0.16, 0.95],
            [0.07, 1.0],
            [0.07, 1.1],
          ],
          40,
        ),
        50,
      ),
      kupfer(),
      [ZX, 0, 0],
    );
    b.nimm(
      dreh(
        [
          [ri, y0],
          [ri + 0.05, y0],
          [ri + 0.05, y0 + H + 0.25],
          [ri, y0 + H + 0.25],
          [ri, y0],
        ],
        50,
        { ...offen(150), knick: 0.4 },
      ),
      messing(),
      [ZX, 0, 0],
    );
    b.nimm(zyl(ri + 0.05, ri + 0.05, 0.05, 50), messing(), [ZX, y0 - 0.02, 0]);
    // Stützmauer trägt den Balken
    b.nimm(
      extr(
        [
          [-0.28, 0],
          [0.28, 0],
          [0.2, BY - 0.1],
          [-0.2, BY - 0.1],
        ],
        0.5,
        { fase: 0.01 },
      ),
      ziegel,
    );
    for (const s of [-1, 1]) b.nimm(kasten(0.26, 0.18, 0.1, 0.01), guss(), [0, BY, s * 0.22]);
    // Kaltwasserkasten und Rohr
    b.nimm(kasten(0.5, 0.3, 0.34, 0.01), holz(), [ZX + 0.68, 2.2, -0.35]);
    for (const x of [0.5, 0.86]) b.nimm(stab([ZX + x, 0, -0.35], [ZX + x, 2.08, -0.35], 0.035, 7), holz());
    b.nimm(
      rohr(
        [
          [ZX + 0.55, 2.08, -0.33],
          [ZX + 0.52, 1.3, -0.3],
          [ZX + 0.3, y0 - 0.06, -0.12],
          [ZX + 0.04, y0 - 0.05, 0],
          [ZX, y0 + 0.03, 0],
        ],
        0.026,
      ),
      kupfer(),
    );
    // Schacht mit Pumpe
    b.nimm(
      dreh(
        [
          [0.2, 0],
          [0.25, 0],
          [0.25, 1.25],
          [0.2, 1.25],
          [0.2, 0],
        ],
        40,
        { ...offen(140), knick: 0.4 },
      ),
      holz(),
      [ARM, 0, 0],
    );
    b.nimm(kasten(0.62, 0.04, 0.26, 0.008), holz(), [ARM + 0.45, 1.08, 0]);
    for (const s of [-1, 1]) b.nimm(kasten(0.62, 0.14, 0.03, 0.006), holz(), [ARM + 0.45, 1.13, s * 0.13]);
    b.nimm(
      kasten(3.7, 0.06, 1.35, 0.02),
      stoff('dielen', { farbe: '#80684a', farbe2: '#574430' }),
      [0, -0.03, 0],
    );
    g.add(b.fertig());
    const balken = teil(
      g,
      (q) => {
        q.nimm(kasten(2 * ARM - 0.1, 0.24, 0.2, 0.02, 'x'), holz());
        for (const s of [-1, 1]) {
          const p: P2[] = [];
          for (let i = 0; i <= 12; i++) {
            const w = (-24 + i * 4) * GRAD;
            p.push([Math.cos(w) * ARM, Math.sin(w) * ARM]);
          }
          for (let i = 12; i >= 0; i--) {
            const w = (-20 + i * 3.33) * GRAD;
            p.push([Math.cos(w) * (ARM - 0.17), Math.sin(w) * (ARM - 0.17)]);
          }
          q.nimm(
            extr(s > 0 ? p : p.map(([x, y]): P2 => [-x, y]).reverse(), 0.18, { fase: 0.01 }),
            holz('#6f4f33', '#46301e'),
          );
        }
        q.nimm(zyl(0.05, 0.05, 0.62, 20), stahl(), [0, 0, 0], [90, 0, 0]);
      },
      [0, BY, 0],
    );
    const kolben = teil(
      g,
      (q) =>
        void q
          .nimm(zyl(ri - 0.01, ri - 0.01, 0.09, 50), guss())
          .nimm(zyl(0.026, 0.026, 0.62, 14), stahl(), [0, 0.34, 0])
          .nimm(ring(ri - 0.02, 0.016, 50, 8), 'seil', [0, 0.05, 0], [90, 0, 0]),
      [ZX, 0, 0],
    );
    const pumpe = teil(
      g,
      (q) =>
        void q
          .nimm(zyl(0.19, 0.19, 0.07, 30), 'leder')
          .nimm(zyl(0.022, 0.022, 1.5, 12), stahl(), [0, 0.76, 0])
          .nimm(kasten(0.3, 0.24, 0.26, 0.02), guss(), [0, 1.35, 0]),
      [ARM, 0, 0],
    );
    const ketten = new Faeden(2, 0.016, guss()),
      dampf = new THREE.Mesh(
        zyl(ri - 0.012, ri - 0.012, 1, 40),
        new THREE.MeshStandardMaterial({
          color: '#eef2f4',
          transparent: true,
          opacity: 0.4,
          roughness: 1,
          depthWrite: false,
          emissive: '#8d979c',
          emissiveIntensity: 0.3,
        }),
      );
    const tropfen = new THREE.InstancedMesh(
        kugel(0.013, [1, 1, 1], 6),
        stoff('glas', { farbe: '#a8d4e4', deckkraft: 0.9 }),
        60,
      ),
      o = new THREE.Object3D(),
      z = zufall(3),
      tp = Array.from({ length: 60 }, () => [z(), z() * 6.28, z()] as const);
    const wasser = new THREE.Mesh(
        zyl(0.195, 0.195, 1, 32),
        stoff('wasser', { farbe: '#4f8a94', farbe2: '#2b5963' }),
      ),
      lauf = new THREE.Mesh(
        quader(0.6, 0.07, 0.22, 'y'),
        stoff('wasser', { farbe: '#4f8a94', farbe2: '#2b5963' }),
      );
    lauf.position.set(ARM + 0.45, 1.1, 0);
    tropfen.frustumCulled = false;
    const feuer = flamme(0.26, 0.2, 4, 7);
    feuer.position.set(ZX, 0.04, 0.1);
    g.add(ketten.netz, dampf, tropfen, wasser, lauf, feuer);
    const setze = (t: number): void => {
      const p = (t / 5) % 1,
        x = p < 0.5 ? weich(p / 0.46) : 1 - weich((p - 0.56) / 0.2),
        nass = p > 0.47 && p < 0.75 ? 1 : 0;
      const ky = y0 + 0.08 + x * (H - 0.06),
        mitte = y0 + 0.05 + H / 2 + 0.03,
        w = Math.asin(klemme((ky - mitte) / ARM, -0.5, 0.5));
      balken.rotation.z = -w;
      kolben.position.y = ky;
      const py = 0.62 - (ky - mitte);
      pumpe.position.y = py;
      ketten.setze(0, [ZX, ky + 0.64, 0], [ZX, BY + 0.06, 0]);
      ketten.setze(1, [ARM, py + 1.5, 0], [ARM, BY + 0.06, 0]);
      const hh = Math.max(0.01, ky - y0 - 0.045);
      dampf.scale.y = hh;
      dampf.position.set(ZX, y0 + hh / 2, 0);
      (dampf.material as THREE.MeshStandardMaterial).opacity =
        p < 0.47 ? 0.42 : Math.max(0.03, 0.42 - (p - 0.47) * 6);
      tp.forEach(([a, r, q], i) => {
        const s = (a + t * 1.6) % 1;
        o.position.set(
          ZX + Math.cos(r) * s * 0.2,
          y0 + 0.04 + (1.5 * s - 1.4 * s * s) * hh * (0.6 + 0.5 * q),
          Math.sin(r) * s * 0.2,
        );
        o.scale.setScalar(nass ? 1 : 0);
        o.updateMatrix();
        tropfen.setMatrixAt(i, o.matrix);
      });
      tropfen.instanceMatrix.needsUpdate = true;
      wasser.scale.y = 0.95;
      wasser.position.set(ARM, 0.56, 0);
    };
    setze(3.1);
    return { gruppe: g, blick: [0.18, 0.2, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.12), true) };
  },

  spinnmaschine: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#9a7448', '#614427'),
      N = 12,
      X = (i: number): number => -0.72 + i * 0.13,
      ZS = -0.86,
      YS = 0.86;
    // Gestell der Jenny, hinten die Spindeln, unten die Spulen mit Vorgarn
    for (const x of [-1.0, 0.98]) {
      for (const z of [-0.95, 0.95])
        b.nimm(kasten(0.09, z < 0 ? 0.86 : 0.8, 0.09, 0.01, 'y'), h, [x, z < 0 ? 0.43 : 0.4, z]);
      b.nimm(kasten(0.09, 0.09, 2.0, 0.01, 'z'), h, [x, 0.78, 0]);
      b.nimm(kasten(0.07, 0.07, 1.9, 0.01, 'z'), h, [x, 0.2, 0]);
    }
    for (const [y, z] of [
      [0.7, -0.95],
      [0.45, -0.95],
      [0.2, 0.0],
      [0.7, 0.95],
    ] as const)
      b.nimm(kasten(1.98, 0.08, 0.08, 0.01, 'x'), h, [-0.01, y, z]);
    b.nimm(kasten(1.8, 0.05, 0.3, 0.01, 'x'), h, [-0.01, 0.3, -0.35]);
    for (let i = 0; i < N; i++)
      b.nimm(
        dreh(
          kurve(
            [
              [0.012, 0],
              [0.05, 0.03],
              [0.055, 0.14],
              [0.03, 0.25],
              [0.012, 0.3],
            ],
            14,
          ),
          16,
        ),
        stoff('gewebe', { farbe: '#e8dfca', farbe2: '#cbbf9f' }),
        [X(i), 0.33, -0.35],
      );
    // Antriebsrad mit Riemen zur Trommel
    b.nimm(stab([1.12, 0.05, -0.2], [1.12, 1.0, -0.2], 0.05, 8), h);
    b.nimm(zyl(0.07, 0.07, 1.9, 24), holz(), [-0.05, 0.56, -0.7], [0, 0, 90]);
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [1.28, 0.95 + s * 0.44, -0.2],
            [1.28, 0.56 + s * 0.09, -0.7],
          ],
          0.01,
          { seg: 6, stuecke: 1 },
        ),
        'seil',
      );
    g.add(b.fertig());
    const rad = teil(
      g,
      (q) =>
        void q
          .nimm(speichenrad(0.46, { speichen: 8, felge: 0.05, breit: 0.05 }), h, [0, 0, 0], [0, 90, 0])
          .nimm(
            rohr(
              [
                [0, 0, 0],
                [0.12, 0, 0],
                [0.13, 0.2, 0.05],
                [0.28, 0.2, 0.05],
              ],
              0.022,
            ),
            'eisen',
          ),
      [1.28, 0.95, -0.2],
    );
    const spindeln = Array.from({ length: N }, (_, i) => {
      const o = teil(
        g,
        (q) =>
          void q
            .nimm(zyl(0.012, 0.007, 0.55, 8), stahl(), [0, 0.1, 0])
            .nimm(
              dreh(
                kurve(
                  [
                    [0.014, 0],
                    [0.032, 0.03],
                    [0.036, 0.1],
                    [0.014, 0.2],
                  ],
                  10,
                ),
                14,
              ),
              stoff('gewebe', { farbe: '#efe7d4', farbe2: '#d2c6a6' }),
            )
            .nimm(zyl(0.026, 0.026, 0.03, 12), holz(), [0, -0.1, 0]),
        [X(i), YS - 0.12, ZS],
      );
      o.rotation.x = 0.26;
      return o;
    });
    const wagen = teil(
      g,
      (q) => {
        q.nimm(kasten(1.86, 0.06, 0.1, 0.012, 'x'), h, [0, 0.07, 0]).nimm(
          kasten(1.86, 0.045, 0.1, 0.012, 'x'),
          h,
          [0, 0.0, 0],
        );
        for (const x of [-0.96, 0.95])
          q.nimm(kasten(0.13, 0.08, 0.26, 0.015), h, [x, 0, 0]).nimm(
            zyl(0.05, 0.05, 0.03, 18),
            'eisen',
            [x + (x > 0 ? 0.05 : -0.05), -0.02, 0],
            [0, 0, 90],
          );
      },
      [0, 0.9, 0],
    );
    const garn = new Faeden(2 * N, 0.0042, stoff('glatt', { farbe: '#f1ead8', rau: 0.8 }));
    g.add(garn.netz);
    const setze = (t: number): void => {
      const p = (t / 6) % 1,
        s = p < 0.6 ? p / 0.6 : 1 - (p - 0.66) / 0.34,
        q = klemme(p > 0.6 && p < 0.66 ? 1 : s, 0, 1),
        zz = -0.42 + 1.22 * q * q * (3 - 2 * q);
      wagen.position.z = zz;
      rad.rotation.x = t * 3;
      spindeln.forEach((o, i) => {
        o.rotation.y = t * 30;
        garn.setze(i, [X(i), YS + 0.2, ZS + 0.09], [X(i), 0.935, zz - 0.04]);
        garn.setze(N + i, [X(i), 0.62, -0.35], [X(i), 0.93, zz - 0.05]);
      });
    };
    setze(3.2);
    return { gruppe: g, blick: [-0.62, 0.62, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.2), true) };
  },

  watt: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      HL = 1.3,
      BY = 2.6,
      QX = HL,
      QY = 1.02,
      ORB = 0.42,
      LST = BY - QY,
      gr = lack('#3d5a48'),
      st = stoff('stein', { farbe: '#a99d86', farbe2: '#857a66', relief: 0.25 });
    b.nimm(kasten(4.3, 0.1, 1.6, 0.02), st, [0.1, -0.05, 0]);
    for (const s of [-1, 1])
      for (const x of [-0.42, 0.42]) b.nimm(stab([x, 0, s * 0.36], [x * 0.12, BY, s * 0.22], 0.055, 12), gr);
    b.nimm(kasten(0.24, 0.16, 0.6, 0.02), gr, [0, BY, 0]);
    // Der Zylinder bleibt heiß, der Kondensator im kalten Wasser
    b.nimm(
      zyl(0.3, 0.3, 1.0, 40),
      stoff('dielen', { farbe: '#8d5a33', farbe2: '#5f3b20', p: [0.1, 0, 0, 0] }),
      [-HL, 0.72, 0],
    );
    for (const y of [0.26, 0.55, 0.9, 1.16]) b.nimm(huelse(0.325, 0.295, 0.05), messing(), [-HL, y, 0]);
    for (const y of [0.2, 1.25]) b.nimm(zyl(0.36, 0.36, 0.06, 44), guss(), [-HL, y, 0]);
    b.nimm(kasten(0.16, 1.05, 0.2, 0.02), gr, [-HL, 0.72, 0.38]);
    const K: V3 = [-0.62, 0.0, 0.42];
    b.nimm(
      dreh(
        [
          [0.3, 0],
          [0.33, 0],
          [0.33, 0.5],
          [0.3, 0.5],
          [0.3, 0],
        ],
        44,
        { ...offen(130), knick: 0.4 },
      ),
      holz(),
      K,
    );
    b.nimm(zyl(0.29, 0.29, 0.38, 40), stoff('glas', { farbe: '#5f98a4', deckkraft: 0.45 }), [
      K[0],
      0.2,
      K[2],
    ]);
    b.nimm(
      dreh(
        kurve(
          [
            [0, 0.06],
            [0.13, 0.07],
            [0.14, 0.3],
            [0.13, 0.52],
            [0, 0.6],
          ],
          24,
        ),
        34,
      ),
      kupfer(),
      K,
    );
    b.nimm(
      rohr(
        [
          [-HL, 0.3, 0.47],
          [-0.98, 0.3, 0.62],
          [-0.8, 0.66, 0.5],
          [-0.62, 0.7, 0.42],
          [-0.62, 0.55, 0.42],
        ],
        0.045,
      ),
      kupfer(),
    );
    b.nimm(
      rohr(
        [
          [-HL, 1.2, 0.38],
          [-HL, 1.55, 0.3],
          [-1.6, 1.6, -0.3],
          [-1.75, 1.6, -0.8],
        ],
        0.05,
      ),
      kupfer(),
    );
    for (const z of [-0.34, 0.36])
      b.nimm(
        extr(
          [
            [-0.2, 0],
            [0.2, 0],
            [0.12, QY - 0.06],
            [-0.12, QY - 0.06],
          ],
          0.14,
          { fase: 0.01 },
        ),
        st,
        [QX, 0, z],
      );
    b.nimm(stab([0.68, 0, 0.5], [0.68, 0.85, 0.5], 0.03, 10), guss());
    g.add(b.fertig());
    const balken = teil(
      g,
      (q) => {
        q.nimm(
          extr(
            [
              [-HL - 0.08, -0.06],
              [0, -0.2],
              [HL + 0.08, -0.06],
              [HL + 0.08, 0.06],
              [0, 0.2],
              [-HL - 0.08, 0.06],
            ],
            0.13,
            { fase: 0.015 },
          ),
          gr,
        );
        for (const x of [-HL, 0, HL]) q.nimm(zyl(0.06, 0.06, 0.3, 20), messing(), [x, 0, 0], [90, 0, 0]);
      },
      [0, BY, 0],
    );
    const kolben = teil(g, (q) => void q.nimm(zyl(0.03, 0.03, 1.4, 14), stahl(), [0, -0.7, 0])),
      pumpe = teil(g, (q) => void q.nimm(zyl(0.018, 0.018, 2.0, 12), stahl(), [0, -1.0, 0]));
    const treib = teil(
      g,
      (q) =>
        void q
          .nimm(stab([0, 0, 0], [0, LST, 0], 0.045, 12), gr)
          .nimm(extr(zahnrad(20, ORB / 2, 0.045), 0.1, { loecher: [kreis(0.05)] }), messing()),
    );
    const sonne = teil(
      g,
      (q) => {
        q.nimm(extr(zahnrad(20, ORB / 2, 0.045), 0.1), messing());
        q.nimm(zyl(0.05, 0.05, 1.15, 16), stahl(), [0, 0, -0.08], [90, 0, 0]);
        q.nimm(ring(0.92, 0.075, 70, 12), guss(), [0, 0, -0.55]);
        rundum(
          6,
          (w) =>
            void q.nimm(
              stab([0, 0, -0.55], [0.9 * Math.cos(w * GRAD), 0.9 * Math.sin(w * GRAD), -0.55], 0.036, 8),
              guss(),
            ),
        );
        q.nimm(zyl(0.13, 0.13, 0.2, 24), guss(), [0, 0, -0.55], [90, 0, 0]);
      },
      [QX, QY, 0],
    );
    const regler = new THREE.Group();
    regler.position.set(0.68, 0.85, 0.5);
    g.add(regler);
    teil(
      regler,
      (q) =>
        void q
          .nimm(zyl(0.018, 0.018, 1.0, 12), stahl(), [0, 0.5, 0])
          .nimm(kugel(0.03, [1, 1, 1], 14), messing(), [0, 1.02, 0]),
    );
    const arme = [-1, 1].map((s) =>
      teil(
        regler,
        (q) =>
          void q
            .nimm(stab([0, 0, 0], [0, -0.52, 0], 0.012, 8), messing())
            .nimm(kugel(0.075, [1, 1, 1], 26), messing(), [0, -0.55, 0]),
        [s * 0.02, 0.98, 0],
      ),
    );
    const muffe = teil(regler, (q) => void q.nimm(huelse(0.045, 0.02, 0.09, 24), messing()));
    let w = 0.6,
      tempo = 1.6,
      dreh_ = 0;
    const setze = (): void => {
      const px = QX + ORB * Math.cos(w),
        py = QY + ORB * Math.sin(w),
        a = gelenk(px, py - BY, HL, LST, 1),
        ex = HL * Math.cos(a),
        ey = BY + HL * Math.sin(a),
        d = Math.atan2(ey - py, ex - px) - Math.PI / 2;
      balken.rotation.z = a;
      kolben.position.set(-HL, BY - HL * Math.sin(a), 0);
      pumpe.position.set(-0.62, BY - 0.62 * Math.sin(a) - 0.02, 0);
      treib.position.set(px, py, 0);
      treib.rotation.z = d;
      sonne.rotation.z = 2 * w - d;
      regler.rotation.y = dreh_;
      const auf = klemme(0.2 + (tempo - 0.6) * 0.28, 0.2, 1.05);
      arme.forEach((o, i) => (o.rotation.z = (i ? 1 : -1) * auf));
      muffe.position.y = 0.98 - 0.62 * Math.cos(auf) + 0.05;
    };
    setze();
    return {
      gruppe: g,
      blick: [0.3, 0.2, 1],
      laeuft: true,
      takt: (dt) => {
        w -= dt * tempo;
        dreh_ += dt * tempo * 4;
        setze();
        return true;
      },
      regler: { name: 'Mehr Dampf', wert: 0.4, stelle: (s) => void (tempo = 0.6 + s * 3) },
      hinweis:
        'Dreht sich die Maschine schneller, heben sich die Kugeln und drosseln den Dampf. So hält sie ihr Tempo selbst.',
    };
  },

  ballon: () => {
    const g = new THREE.Group(),
      auf = new THREE.Group(),
      profil: P2[] = [
        [0.3, 0],
        [0.4, 0.1],
        [0.9, 0.72],
        [1.2, 1.45],
        [1.12, 2.15],
        [0.72, 2.66],
        [0.28, 2.86],
        [0, 2.9],
      ],
      linie_ = kurve(profil, 60);
    const huelle = bildflaeche(
      8,
      3.2,
      2400,
      (c, B, H) => {
        c.fillStyle = '#2d4f7c';
        c.fillRect(0, 0, B, H);
        const gold = '#d9ae4e',
          n = 8,
          F = B / n;
        c.fillStyle = c.strokeStyle = gold;
        const stern = (x: number, y: number, r: number, k = 5): void => {
          c.beginPath();
          for (let i = 0; i < k * 2; i++) {
            const a = (i / (k * 2)) * 6.2832 - 1.5708,
              q = i % 2 ? r * 0.42 : r;
            c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
          }
          c.fill();
        };
        const lilie = (x: number, y: number, s: number): void => {
          c.save();
          c.translate(x, y);
          c.scale(s, s);
          c.beginPath();
          c.ellipse(0, -8, 5, 15, 0, 0, 7);
          c.fill();
          for (const q of [-1, 1]) {
            c.beginPath();
            c.moveTo(q * 3, 6);
            c.bezierCurveTo(q * 8, -14, q * 22, -16, q * 20, -2);
            c.bezierCurveTo(q * 17, -8, q * 12, -4, q * 8, 8);
            c.fill();
          }
          c.fillRect(-11, 4, 22, 5);
          c.beginPath();
          c.moveTo(0, 22);
          c.lineTo(-5, 8);
          c.lineTo(5, 8);
          c.fill();
          c.restore();
        };
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * F,
            my = H * 0.44;
          // Sonnen mit Gesicht im Wechsel mit Medaillons, Girlanden, Lilien
          if (i % 2) {
            for (let k = 0; k < 24; k++) {
              c.save();
              c.translate(x, my);
              c.rotate((k / 24) * 6.2832);
              c.beginPath();
              c.moveTo(-F * 0.035, -F * 0.2);
              c.lineTo(0, -F * (k % 2 ? 0.3 : 0.36));
              c.lineTo(F * 0.035, -F * 0.2);
              c.fill();
              c.restore();
            }
            c.beginPath();
            c.arc(x, my, F * 0.2, 0, 7);
            c.fill();
            c.strokeStyle = '#8a5f22';
            c.lineWidth = 4;
            for (const s of [-1, 1]) {
              c.beginPath();
              c.arc(x + s * F * 0.075, my - F * 0.035, F * 0.03, 3.4, 6.1);
              c.stroke();
            }
            c.beginPath();
            c.arc(x, my + F * 0.03, F * 0.08, 0.5, 2.64);
            c.stroke();
            c.beginPath();
            c.moveTo(x, my - F * 0.03);
            c.lineTo(x - F * 0.02, my + F * 0.04);
            c.lineTo(x + F * 0.015, my + F * 0.045);
            c.stroke();
            c.strokeStyle = gold;
          } else {
            c.lineWidth = 9;
            c.beginPath();
            c.ellipse(x, my, F * 0.24, F * 0.3, 0, 0, 7);
            c.stroke();
            lilie(x, my, 4.2);
          }
          c.lineWidth = 16;
          c.strokeStyle = '#a83e33';
          c.beginPath();
          c.moveTo(i * F, H * 0.62);
          c.quadraticCurveTo(x, H * 0.74, (i + 1) * F, H * 0.62);
          c.stroke();
          c.strokeStyle = gold;
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(i * F, H * 0.645);
          c.quadraticCurveTo(x, H * 0.765, (i + 1) * F, H * 0.645);
          c.stroke();
          lilie(i * F + 2, H * 0.24, 3.0);
          lilie(x, H * 0.14, 2.4);
          for (let k = 0; k < 3; k++) stern(i * F + (k + 0.5) * (F / 3), H * 0.245 - (k === 1 ? 0 : 14), 13);
        }
        for (const [y, d] of [
          [0.29, 12],
          [0.6, 12],
          [0.8, 10],
          [0.9, 16],
        ] as const)
          c.fillRect(0, H * y, B, d);
        for (let i = 0; i < 40; i++) {
          c.beginPath();
          c.arc((i + 0.5) * (B / 40), H * 0.85, 9, 0, 7);
          c.fill();
        }
      },
      (u, v) => {
        const q = v * (linie_.length - 1),
          i = Math.min(linie_.length - 2, Math.floor(q)),
          f = q - i,
          r = linie_[i]![0] + (linie_[i + 1]![0] - linie_[i]![0]) * f,
          y = linie_[i]![1] + (linie_[i + 1]![1] - linie_[i]![1]) * f,
          a = -u * 6.2832,
          falte = 1 + 0.012 * Math.abs(Math.sin(u * Math.PI * 24));
        return [r * falte * Math.cos(a), y, r * falte * Math.sin(a)];
      },
      { nu: 192, nv: 70, rau: 0.8 },
    );
    auf.add(huelle);
    const b = new Bau();
    // Korbgalerie mit Tuch, Glutpfanne, zwei Fahrgäste
    b.nimm(
      dreh(
        [
          [0.34, -0.19],
          [0.505, -0.19],
          [0.505, -0.17],
          [0.34, -0.17],
          [0.34, -0.19],
        ],
        60,
        { knick: 0.4 },
      ),
      'stroh',
    );
    b.nimm(
      tuch(
        1,
        1,
        (u, v) => {
          const a = u * 6.2832,
            r = 0.52 + 0.012 * Math.sin(u * 90);
          return [r * Math.cos(a), -0.2 + v * 0.1, r * Math.sin(a)];
        },
        180,
        4,
      ),
      stoff('gewebe', { farbe: '#3a5f8d', farbe2: '#27466c', doppelseitig: true }),
    );
    for (const y of [-0.1, -0.2]) b.nimm(ring(0.525, 0.012, 60, 6), 'messing', [0, y, 0], [90, 0, 0]);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.2832;
      b.nimm(
        rohr(
          [
            [0.52 * Math.cos(a), -0.1, 0.52 * Math.sin(a)],
            [0.42 * Math.cos(a), 0.12, 0.42 * Math.sin(a)],
          ],
          0.004,
          { seg: 4, stuecke: 1 },
        ),
        'seil',
      );
    }
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.12, 0],
          [0.16, 0.07],
        ],
        0.012,
        24,
      ),
      guss(),
      [0, -0.12, 0],
    );
    figur(b, [0.38, -0.17, 0.24], 60, {
      gewand: 'hose',
      groesse: 0.25,
      gewandfarbe: '#3f6a55',
      hut: 'krempe',
      hutfarbe: '#2a2320',
      haltung: 'heben',
    });
    figur(b, [-0.38, -0.17, 0.24], -30, {
      gewand: 'hose',
      groesse: 0.25,
      gewandfarbe: '#8a3a30',
      hut: 'krempe',
      hutfarbe: '#2a2320',
      haltung: 'zeigen',
    });
    auf.add(b.fertig());
    const f = flamme(0.2, 0.1, 3, 5);
    f.position.y = -0.08;
    auf.add(f);
    g.add(auf);
    const boden = new Bau();
    boden.nimm(
      kasten(1.7, 0.07, 1.7, 0.02),
      stoff('dielen', { farbe: '#a07a4d', farbe2: '#6b4c2b' }),
      [0, 0.035, 0],
    );
    for (const s of [-1, 1])
      for (const q of [-1, 1])
        boden.nimm(stab([s * 0.78, 0.05, q * 0.78], [s * 0.78, 0.55, q * 0.78], 0.025, 8), holz());
    g.add(boden.fertig());
    const text = bildtext(g);
    let y = 0;
    const stelle = (s: number): void => {
      const grad = 20 + s * 80,
        traegt = 1204 * (1 - 293.15 / (273.15 + grad));
      y = 0.28 + 0.75 * klemme((s - 0.45) / 0.55, 0, 1);
      text(`${Math.round(grad)} °C: ${Math.round(traegt)} Gramm Auftrieb je Kubikmeter`);
      auf.position.y = y;
    };
    stelle(0.8);
    return {
      gruppe: g,
      blick: [0.1, 0.12, 1],
      laeuft: true,
      takt: (_d, t) => (
        (auf.position.y = y + (y > 0.3 ? 0.03 * Math.sin(t * 0.8) : 0)),
        (auf.rotation.y = 0.12 * Math.sin(t * 0.25)),
        true
      ),
      regler: { name: 'Luft erhitzen', wert: 0.8, stelle },
    };
  },

  pockenimpfung: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      silber = stahl();
    const hand: Maler = (c, B, H) => {
      altern(c, B, H, 7, 1.3);
      c.lineJoin = c.lineCap = 'round';
      c.save();
      c.translate(B * 0.5, H * 0.52);
      c.scale(B * 0.0016, B * 0.0016);
      c.rotate(-0.12);
      c.beginPath();
      // Unterarm, Handrücken und Finger der Melkerin
      c.moveTo(-78, 330);
      c.bezierCurveTo(-74, 200, -62, 120, -70, 60);
      c.bezierCurveTo(-90, 30, -128, 0, -140, -50);
      c.bezierCurveTo(-146, -76, -122, -84, -112, -62);
      c.bezierCurveTo(-100, -34, -84, -20, -70, -20);
      c.bezierCurveTo(-76, -80, -86, -150, -84, -196);
      c.bezierCurveTo(-82, -218, -58, -218, -56, -196);
      c.bezierCurveTo(-52, -150, -44, -110, -38, -84);
      c.bezierCurveTo(-38, -140, -40, -200, -34, -240);
      c.bezierCurveTo(-30, -260, -8, -260, -6, -238);
      c.bezierCurveTo(-4, -190, -2, -130, 2, -88);
      c.bezierCurveTo(6, -140, 10, -190, 20, -222);
      c.bezierCurveTo(26, -240, 46, -236, 46, -216);
      c.bezierCurveTo(44, -170, 38, -120, 38, -76);
      c.bezierCurveTo(46, -110, 58, -148, 72, -168);
      c.bezierCurveTo(84, -182, 100, -172, 96, -154);
      c.bezierCurveTo(86, -110, 72, -50, 70, 10);
      c.bezierCurveTo(68, 60, 62, 110, 72, 330);
      c.fillStyle = '#e8cfa8';
      c.fill();
      c.strokeStyle = '#3a2618';
      c.lineWidth = 4;
      c.stroke();
      c.lineWidth = 1.5;
      for (let i = 0; i < 26; i++) {
        c.beginPath();
        c.moveTo(52 + (i % 3) * 3, 60 + i * 10);
        c.lineTo(68, 52 + i * 10);
        c.stroke();
      }
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(-52 + i * 30, -60);
        c.lineTo(-40 + i * 24, 20);
        c.stroke();
      }
      for (const [x, y, r] of [
        [-52, -52, 17],
        [-92, -34, 11],
        [46, 96, 20],
        [-14, -120, 9],
      ] as const) {
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fillStyle = '#c98f86';
        c.fill();
        c.lineWidth = 2.5;
        c.stroke();
        c.beginPath();
        c.arc(x, y, r * 0.55, 0, 7);
        c.fillStyle = '#f0e6d6';
        c.fill();
        c.stroke();
        c.beginPath();
        c.arc(x, y, r * 0.2, 0, 7);
        c.fillStyle = '#7a4a3a';
        c.fill();
      }
      c.restore();
    };
    const text: Maler = (c, B, H) => {
      altern(c, B, H, 3, 1.3);
      c.fillStyle = '#2a1f14';
      c.textAlign = 'center';
      const z = (t: string, y: number, px: number, w = 500): void => {
        c.font = `${w} ${H * px}px 'Literata Variable', serif`;
        c.fillText(t, B / 2, H * y);
      };
      z('AN', 0.12, 0.03);
      z('INQUIRY', 0.2, 0.07, 700);
      z('INTO', 0.25, 0.025);
      z('THE CAUSES AND EFFECTS', 0.32, 0.042);
      z('OF', 0.365, 0.025);
      z('THE VARIOLÆ VACCINÆ,', 0.43, 0.046, 600);
      zeilen(c, B * 0.16, H * 0.5, B * 0.68, 5, H * 0.036, '#3a2c1e', 5, 0.3);
      z('BY EDWARD JENNER, M.D.', 0.76, 0.034);
      z('1798', 0.88, 0.04, 600);
    };
    const f = buch(text, hand, { einband: '#5a3a26', papier: '#e6dabb', dick: 0.12, mass: 1.0 });
    f.position.set(-0.25, 0, -0.25);
    f.rotation.y = 0.1;
    g.add(f);
    // Lanzette, getrocknete Lymphe zwischen Glasplättchen, später die Gabelnadel
    for (const s of [-1, 1])
      b.nimm(
        extr(rundeck(0.6, 0.12, 0.055), 0.016, { fase: 0.005 }),
        stoff('glatt', { farbe: '#6b3f1f', rau: 0.2 }),
        [-0.75, 0.05 + s * 0.014, 1.12],
        [-90, 0, s * 8 - 6],
      );
    b.nimm(
      extr(
        [
          [-0.28, -0.045],
          [0.05, -0.05],
          [0.34, 0],
          [0.05, 0.05],
          [-0.28, 0.045],
        ],
        0.008,
        { fase: 0.003 },
      ),
      silber,
      [-0.4, 0.05, 1.16],
      [-90, 0, -6],
    );
    for (const [x, zz, w] of [
      [0.32, 1.12, 14],
      [0.42, 1.3, 32],
    ] as const) {
      for (const y of [0.014, 0.034])
        b.nimm(quader(0.26, 0.014, 0.26), klar('#d6ece6', 0.4), [x, y, zz], [0, w, 0]);
      b.nimm(kugel(0.05, [1, 0.08, 0.8], 18), stoff('glatt', { farbe: '#c9a45e', rau: 0.3 }), [x, 0.025, zz]);
    }
    b.nimm(
      dreh(
        kurve(
          [
            [0, 0],
            [0.09, 0],
            [0.095, 0.2],
            [0.06, 0.28],
            [0.05, 0.33],
            [0, 0.33],
          ],
          20,
        ),
        28,
      ),
      klar('#c89a5a', 0.55),
      [1.2, 0, 0.95],
    );
    b.nimm(zyl(0.082, 0.085, 0.07, 26), stoff('glatt', { farbe: '#efe9da', rau: 0.9 }), [1.2, 0.045, 0.95]);
    b.nimm(zyl(0.065, 0.065, 0.08, 26), silber, [1.2, 0.36, 0.95]);
    b.nimm(
      rohr(
        [
          [0.95, 0.02, 1.4],
          [1.42, 0.02, 1.28],
        ],
        0.012,
      ),
      silber,
    );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [0.955, 0.02, 1.4],
            [0.92, 0.02, 1.409 + s * 0.014],
            [0.86, 0.02, 1.424 + s * 0.014],
          ],
          (t) => 0.008 * (1 - t * 0.7),
        ),
        silber,
      );
    b.nimm(kugel(0.012, [1, 1, 1], 12), klar('#e8f4f4', 0.7), [0.87, 0.02, 1.424]);
    g.add(b.fertig());
    return {
      gruppe: g,
      blick: [0.05, 0.95, 0.75],
      hinweis:
        'Die Hand der Melkerin Sarah Nelmes, frei nach der Tafel in Jenners Buch. Vorn rechts Fläschchen und Gabelnadel, mit denen die Pocken in den 1970er Jahren endgültig verschwanden.',
    };
  },

  drehbank: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      ei = guss('#565b5f'),
      Y = 0.86,
      r = 0.13,
      P = 0.06,
      X0 = 0.92,
      WEG = 1.5,
      m = messing(),
      st = stahl();
    // Zwei dreikantige Stangen sind die gerade Führung, eine Leitspindel gibt die Steigung vor
    for (const z of [-0.15, 0.15])
      b.nimm(
        extr(
          [
            [-0.09, 0],
            [0.09, 0],
            [0, 0.14],
          ],
          3.0,
        ),
        stoff('glatt', { farbe: '#8f9498', rau: 0.34, metall: 0.65 }),
        [0.1, 0.42, z],
        [0, 90, 0],
      );
    for (const x of [-1.2, 1.4]) {
      b.nimm(
        extr(
          [
            [-0.34, 0],
            [0.34, 0],
            [0.24, 0.12],
            [0.2, 0.42],
            [-0.2, 0.42],
            [-0.24, 0.12],
          ],
          0.16,
          { fase: 0.012 },
        ),
        ei,
        [x, 0, 0],
        [0, 90, 0],
      );
    }
    for (const x of [-1.22, -0.78])
      b.nimm(
        extr(
          [
            [-0.17, 0],
            [0.17, 0],
            [0.12, 0.42],
            [0.1, 0.52],
            [-0.1, 0.52],
            [-0.12, 0.42],
          ],
          0.12,
          { fase: 0.012 },
        ),
        ei,
        [x, 0.5, 0],
        [0, 90, 0],
      );
    b.nimm(
      extr(
        [
          [-0.15, 0],
          [0.15, 0],
          [0.1, 0.44],
          [-0.1, 0.44],
        ],
        0.22,
        { fase: 0.012 },
      ),
      ei,
      [1.24, 0.5, 0],
      [0, 90, 0],
    );
    b.nimm(
      dreh(
        [
          [0.05, 0],
          [0.05, 0.22],
          [0, 0.3],
        ],
        24,
      ),
      st,
      [1.12, Y, 0],
      [0, 0, 90],
    );
    b.nimm(zyl(0.022, 0.022, 0.24, 14), st, [1.46, Y, 0], [0, 0, 90])
      .nimm(ring(0.12, 0.018, 34, 8), ei, [1.56, Y, 0], [0, 90, 0])
      .nimm(quader(0.02, 0.22, 0.03), ei, [1.56, Y, 0]);
    for (const x of [-1.22, 1.4]) b.nimm(kasten(0.1, 0.16, 0.12, 0.012), ei, [x, 0.42, 0.38]);
    b.nimm(kasten(3.5, 0.06, 1.0, 0.02), holz('#6d4a30', '#42291a'), [0.1, -0.03, 0.05]);
    g.add(b.fertig());
    // Werkstück mit Planscheibe; das Gewinde wächst hinter dem Stahl
    const spindel = teil(
      g,
      (q) => {
        q.nimm(zyl(r, r, 1.86, 44), m, [0.12, 0, 0], [0, 0, 90]);
        q.nimm(zyl(0.06, 0.06, 0.75, 24), st, [-1.05, 0, 0], [0, 0, 90]);
        q.nimm(zyl(0.26, 0.26, 0.05, 44), ei, [-0.66, 0, 0], [0, 0, 90]);
        q.nimm(kasten(0.05, 0.34, 0.07, 0.01), ei, [-0.6, 0.1, 0]);
        q.nimm(
          dreh(
            [
              [0.13, -0.12],
              [0.2, -0.12],
              [0.2, -0.03],
              [0.15, -0.03],
              [0.15, 0.06],
              [0.1, 0.06],
            ],
            40,
            { knick: 0.4 },
          ),
          holz(),
          [-1.0, 0, 0],
          [0, 0, 90],
        );
        q.nimm(extr(zahnrad(24, 0.16, 0.028), 0.06), m, [-1.38, 0, 0], [0, 90, 0]);
      },
      [0, Y, 0],
    );
    const rinne = new THREE.Mesh(
      rohr(
        Array.from({ length: 601 }, (_, i): V3 => {
          const x = X0 - (i / 600) * WEG,
            w = Math.PI / 2 - ((X0 - x) / P) * 6.2832;
          return [x, Math.cos(w) * -r * -1, Math.sin(w) * r];
        }),
        0.017,
        { seg: 6, stuecke: 1500 },
      ),
      stoff('glatt', { farbe: '#6a4a1e', rau: 0.5 }),
    );
    spindel.add(rinne);
    const leit = teil(
      g,
      (q) => {
        q.nimm(zyl(0.045, 0.045, 2.8, 24), st, [0.08, 0, 0], [0, 0, 90]);
        q.nimm(
          rohr(
            Array.from({ length: 900 }, (_, i): V3 => {
              const x = -1.12 + (i / 899) * 2.45,
                w = ((x + 1.12) / 0.075) * 6.2832;
              return [x, Math.cos(w) * 0.045, Math.sin(w) * 0.045];
            }),
            0.012,
            { seg: 6, stuecke: 1200 },
          ),
          st,
        );
        q.nimm(extr(zahnrad(30, 0.2, 0.028), 0.06), m, [-1.38, 0, 0], [0, 90, 0]);
      },
      [0, 0.42, 0.38],
    );
    const zw = teil(
      g,
      (q) =>
        void q
          .nimm(extr(zahnrad(24, 0.16, 0.028), 0.05), m, [0, 0, 0], [0, 90, 0])
          .nimm(zyl(0.03, 0.03, 0.2, 14), st, [0.06, 0, 0], [0, 0, 90]),
      [-1.38, 0.63, 0.2],
    );
    const schlitten = teil(g, (q) => {
      q.nimm(kasten(0.36, 0.09, 0.62, 0.014), ei, [0, 0.58, 0.06])
        .nimm(kasten(0.34, 0.24, 0.05, 0.012), ei, [0, 0.46, 0.4])
        .nimm(kasten(0.2, 0.08, 0.36, 0.01), st, [0, 0.66, 0.22])
        .nimm(kasten(0.13, 0.13, 0.15, 0.012), ei, [0, 0.77, 0.3]);
      q.nimm(
        extr(
          [
            [-0.03, -0.028],
            [0.03, -0.028],
            [0.03, 0.028],
            [-0.03, 0.028],
          ],
          0.24,
        ),
        st,
        [0, 0.845, 0.3],
      );
      q.nimm(
        dreh(
          [
            [0, 0],
            [0.04, 0.09],
          ],
          4,
        ),
        st,
        [0, 0.845, 0.115],
        [90, 0, 0],
      );
      q.nimm(zyl(0.018, 0.018, 0.2, 12), st, [0, 0.66, 0.5], [90, 0, 0])
        .nimm(ring(0.07, 0.012, 26, 8), ei, [0, 0.66, 0.59])
        .nimm(zyl(0.014, 0.014, 0.08, 10), holz(), [0.07, 0.66, 0.63], [90, 0, 0]);
    });
    const span = teil(
      g,
      (q) =>
        void q.nimm(
          rohr(
            Array.from({ length: 70 }, (_, i): V3 => {
              const w = i * 0.45;
              return [0.05 * Math.cos(w), 0.02 + i * 0.0025, 0.05 * Math.sin(w) + i * 0.002];
            }),
            0.007,
          ),
          m,
        ),
    );
    const gesamt = rinne.geometry.index!.count,
      D = 11;
    const setze = (t: number): void => {
      const p = (t / D) % 1,
        s = klemme(p / 0.86, 0, 1),
        x = p < 0.86 ? X0 - s * WEG : X0 - WEG * (1 - (p - 0.86) / 0.14),
        w = ((s * WEG) / P) * 6.2832;
      spindel.rotation.x = p < 0.86 ? w : (WEG / P) * 6.2832;
      leit.rotation.x = -((X0 - x) / 0.075) * 6.2832;
      zw.rotation.x = -w;
      schlitten.position.set(x, 0, p < 0.86 ? 0 : 0.06);
      span.position.set(x, 0.92, 0.1);
      span.visible = p < 0.86;
      rinne.geometry.setDrawRange(0, Math.floor((gesamt * s) / 36) * 36);
    };
    setze(6.4);
    return { gruppe: g, blick: [0.16, 0.42, 1], laeuft: true, takt: (_d, t) => (setze(t + 6.4), true) };
  },

  batterie: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      N = 24,
      R = 0.32,
      D = [0.024, 0.026, 0.024],
      h = holz('#6b3f26', '#3f2417');
    b.nimm(
      dreh(
        kurve(
          [
            [0, 0],
            [0.62, 0],
            [0.64, 0.05],
            [0.58, 0.11],
            [0, 0.11],
          ],
          20,
        ),
        60,
      ),
      h,
      [-0.55, 0, 0],
    );
    for (let i = 0; i < 3; i++) {
      const a = i * 2.0944 + 0.5;
      b.nimm(zyl(0.028, 0.028, 2.25, 18), klar('#d5e8e6', 0.5), [
        -0.55 + Math.cos(a) * 0.37,
        1.2,
        Math.sin(a) * 0.37,
      ]);
    }
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.32, 0],
          [0.34, 0.62],
        ],
        0.02,
        44,
      ),
      klar('#d6e6e2', 0.3),
      [1.0, 0, 0.1],
    );
    b.nimm(
      zyl(0.32, 0.305, 0.44, 40),
      stoff('glas', { farbe: '#8fbcc6', deckkraft: 0.35 }),
      [1.0, 0.24, 0.1],
    );
    g.add(b.fertig());
    const scheiben = [
      kupfer(),
      stoff('metall', { farbe: '#b4babd', farbe2: '#8a9094', p: [0.05, 0, 0, 0], rau: 0.55, metall: 0.6 }),
      stoff('gewebe', { farbe: '#8d7a58', farbe2: '#6a5a3e' }),
    ].map((s, i) => {
      const o = new THREE.InstancedMesh(
        zyl(i === 2 ? R - 0.015 : R, i === 2 ? R - 0.015 : R, D[i]!, 44, 0.003),
        s,
        N,
      );
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      g.add(o);
      return o;
    });
    const deckel = teil(
      g,
      (q) =>
        void q.nimm(
          dreh(
            kurve(
              [
                [0, 0],
                [0.5, 0],
                [0.52, 0.04],
                [0.46, 0.08],
                [0.1, 0.09],
                [0.06, 0.15],
                [0, 0.16],
              ],
              24,
            ),
            50,
          ),
          h,
        ),
    );
    const draht = new THREE.Mesh(new THREE.BufferGeometry(), kupfer()),
      unten = new THREE.Mesh(
        rohr(
          [
            [-0.3, 0.125, 0.1],
            [0.05, 0.13, 0.35],
            [0.5, 0.06, 0.55],
            [0.78, 0.3, 0.45],
            [0.86, 0.78, 0.2],
            [0.9, 0.5, 0.13],
            [0.9, 0.2, 0.12],
          ],
          0.014,
        ),
        kupfer(),
      );
    const NB = 70,
      blasen = new THREE.InstancedMesh(
        kugel(0.014, [1, 1, 1], 8),
        stoff('glatt', { farbe: '#eef6f8', rau: 0.1 }),
        NB,
      ),
      o = new THREE.Object3D(),
      z = zufall(6),
      bp = Array.from({ length: NB }, (_, i) => ({
        s: i % 3 ? 0 : 1,
        a: z(),
        q: z() - 0.5,
        v: zwischen(z, 0.35, 0.6),
      }));
    blasen.frustumCulled = false;
    g.add(draht, unten, blasen);
    const text = bildtext(g);
    let n = 0,
      spannung = 0;
    const stelle = (s: number): void => {
      n = 1 + Math.round(s * (N - 1));
      spannung = n * 0.76;
      let y = 0.11;
      for (let i = 0; i < N; i++)
        for (let k = 0; k < 3; k++) {
          const an = i < n && !(k === 2 && i === n - 1);
          o.position.set(
            -0.55 + Math.sin(i * 7 + k) * 0.006,
            an ? y + D[k]! / 2 : 0.2,
            Math.cos(i * 5 + k) * 0.006,
          );
          o.rotation.set(0, i + k, 0);
          o.scale.setScalar(an ? 1 : 0);
          o.updateMatrix();
          scheiben[k]!.setMatrixAt(i, o.matrix);
          if (an) y += D[k]!;
        }
      scheiben.forEach((q) => (q.instanceMatrix.needsUpdate = true));
      deckel.position.set(-0.55, y + 0.012, 0);
      draht.geometry.dispose();
      draht.geometry = rohr(
        [
          [-0.25, y + 0.006, 0],
          [0.15, y + 0.1, 0.1],
          [0.7, Math.max(0.95, y * 0.75), 0.1],
          [1.06, Math.max(0.82, y * 0.45), 0.08],
          [1.1, 0.5, 0.08],
          [1.1, 0.2, 0.08],
        ],
        0.014,
      );
      text(`${n} ${n === 1 ? 'Paar' : 'Paare'}, etwa ${zahl(spannung, spannung < 10 ? 1 : 0)} Volt`);
    };
    const setze = (t: number): void => {
      const an = klemme((spannung - 1.4) / 12, 0, 1);
      bp.forEach((p, i) => {
        const s = (p.a + t * p.v) % 1;
        o.rotation.set(0, 0, 0);
        o.position.set((p.s ? 1.1 : 0.9) + p.q * (0.05 + s * 0.09), 0.2 + s * 0.26, 0.1 + p.q * 0.05);
        o.scale.setScalar(spannung > 1.4 && (i * 7) % NB < NB * (0.12 + an) ? 0.5 + s * 0.6 : 0);
        o.updateMatrix();
        blasen.setMatrixAt(i, o.matrix);
      });
      blasen.instanceMatrix.needsUpdate = true;
    };
    stelle(0.8);
    setze(1);
    return {
      gruppe: g,
      blick: [0.12, 0.2, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Säule aufschichten', wert: 0.8, stelle },
      hinweis:
        'Schon 1800 zerlegten William Nicholson und Anthony Carlisle mit einer solchen Säule Wasser. Am Draht der Zinkseite steigt doppelt so viel Gas auf.',
    };
  },

  austauschteile: () => {
    const g = new THREE.Group(),
      toene = ['#7d8b99', '#a3794f', '#c3c7c9', '#8f8a5a'].map((f) =>
        stoff('metall', { farbe: f, farbe2: f, p: [0.08, 0, 0, 0], rau: 0.36, metall: 0.7 }),
      ),
      b = new Bau();
    // Teile eines Steinschlosses, je Reihe ein vollständiger Satz
    const T: { geo: () => Geo; an: V3; drehung: number }[] = [
      {
        geo: () =>
          extr(
            [
              [-0.62, 0.0],
              [-0.5, -0.1],
              [-0.1, -0.13],
              [0.3, -0.11],
              [0.52, -0.04],
              [0.52, 0.06],
              [0.3, 0.1],
              [0.12, 0.12],
              [-0.1, 0.1],
              [-0.4, 0.09],
            ],
            0.05,
            {
              fase: 0.01,
              loecher: [
                kreis(0.035, 20, -0.16, 0),
                kreis(0.022, 16, 0.24, 0.02),
                kreis(0.022, 16, -0.42, 0.0),
              ],
            },
          ),
        an: [0, 0.03, 0],
        drehung: 0,
      },
      {
        geo: () =>
          extr(
            [
              [-0.06, -0.06],
              [0.05, -0.06],
              [0.07, 0.05],
              [0.0, 0.16],
              [0.0, 0.26],
              [0.1, 0.34],
              [0.22, 0.32],
              [0.22, 0.38],
              [0.08, 0.41],
              [0.02, 0.4],
              [-0.02, 0.5],
              [-0.08, 0.5],
              [-0.07, 0.36],
              [-0.11, 0.24],
              [-0.09, 0.08],
            ],
            0.06,
            { fase: 0.012, loecher: [kreis(0.03, 18)] },
          ),
        an: [-0.16, 0.085, 0],
        drehung: 0,
      },
      {
        geo: () =>
          extr(
            [
              [-0.02, -0.03],
              [0.2, -0.03],
              [0.22, 0.03],
              [0.07, 0.04],
              [0.05, 0.12],
              [0.08, 0.36],
              [0.03, 0.37],
              [-0.01, 0.14],
            ],
            0.09,
            { fase: 0.012 },
          ),
        an: [0.14, 0.09, -0.12],
        drehung: 0,
      },
      {
        geo: () =>
          rohr(
            [
              [0.24, 0.02, 0],
              [0.0, 0.05, 0],
              [-0.14, 0.03, 0],
              [-0.15, -0.02, 0],
              [0.02, -0.05, 0],
              [0.2, -0.05, 0],
            ],
            0.022,
            { flach: 0.6 },
          ),
        an: [0.24, 0.075, 0.12],
        drehung: 0,
      },
      {
        geo: () =>
          extr(
            [
              [-0.07, -0.04],
              [0.02, -0.07],
              [0.09, -0.02],
              [0.08, 0.05],
              [0, 0.08],
              [-0.05, 0.04],
            ],
            0.05,
            { fase: 0.008, loecher: [kreis(0.024, 16)] },
          ),
        an: [-0.3, 0.075, 0.05],
        drehung: 0,
      },
      {
        geo: () =>
          dreh(
            [
              [0, 0],
              [0.028, 0],
              [0.028, 0.15],
              [0.055, 0.15],
              [0.055, 0.19],
              [0, 0.2],
            ],
            20,
          ),
        an: [-0.16, 0.05, 0],
        drehung: 0,
      },
    ];
    b.nimm(
      kasten(3.3, 0.06, 2.0, 0.02),
      stoff('gewebe', { farbe: '#4b5a4c', farbe2: '#36443a', skala: 3 }),
      [0, -0.03, -0.55],
    );
    const FX = [-1.12, -0.36, 0.1, 0.62, 1.06, 1.42],
      GR = [0.72, 0.86, 0.86, 0.86, 1.15, 1.2],
      RZ = (r: number): number => -1.32 + r * 0.42,
      satz = [2, 0, 3, 1, 3, 1];
    for (let r = 0; r < 4; r++)
      T.forEach((q, i) => {
        if (satz[i] !== r)
          b.nimm(
            q.geo(),
            toene[r]!,
            [FX[i]!, i === 5 ? 0.055 : 0.03, RZ(r)],
            i === 5 ? [90, 0, 20] : [-90, 0, 0],
            GR[i]!,
          );
      });
    // Lehre aus gehärtetem Stahl: Passt das Teil hinein, ist es gut
    b.nimm(
      extr(rundeck(0.95, 0.36, 0.04), 0.035, {
        fase: 0.006,
        loecher: [
          kreis(0.09, 30, -0.3, 0),
          kreis(0.055, 24, -0.08, 0.04),
          [
            [0.1, -0.1],
            [0.36, -0.1],
            [0.36, 0.0],
            [0.22, 0.0],
            [0.22, 0.1],
            [0.1, 0.1],
          ],
        ],
      }),
      stahl(),
      [1.35, 0.02, 0.95],
      [-90, 0, -8],
    );
    g.add(b.fertig());
    const los = T.map((q, i) =>
      teil(g, (o) => void o.nimm(q.geo(), toene[satz[i]!]!, [0, 0, 0], i === 5 ? [0, 0, 0] : [-90, 0, 0])),
    );
    const stelle = (s: number): void =>
      los.forEach((o, i) => {
        const w = klemme(s * 1.7 - i * 0.14, 0, 1),
          q = w * w * (3 - 2 * w),
          a: V3 = [FX[i]!, i === 5 ? 0.055 : 0.03, RZ(satz[i]!)],
          c = T[i]!.an,
          e: V3 = [-0.25 + c[0] * 1.05, c[1] + (i ? 0.0 : 0), 0.98 + c[2]];
        o.position.set(
          a[0] + (e[0] - a[0]) * q,
          a[1] + (e[1] - a[1]) * q + 0.5 * Math.sin(Math.PI * q),
          a[2] + (e[2] - a[2]) * q,
        );
        o.scale.setScalar(GR[i]! + (1.05 - GR[i]!) * q);
        o.rotation.x = i === 5 ? (1 - q) * 1.5708 : 0;
      });
    stelle(1);
    return {
      gruppe: g,
      blick: [0.05, 1, 0.62],
      regler: { name: 'Zusammensetzen', wert: 1, stelle },
      hinweis:
        'Jede Reihe stammt aus einem anderen Gewehr. Das Schloss vorn nimmt aus allen vier Reihen und passt trotzdem.',
    };
  },

  jacquard: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#8c6540', '#573b22'),
      N = 21,
      X = (i: number): number => (i - (N - 1) / 2) * 0.075,
      PY = 2.78,
      PZ = 0.02,
      KR = 0.13,
      KH = 0.82,
      UM = 2 * KH + 2 * Math.PI * KR;
    // Muster: jede Zeile eine Karte, jedes Loch ein gehobener Faden
    const M = Array.from({ length: 20 }, (_, y) =>
      Array.from({ length: N }, (_, x) => {
        const a = Math.abs(x - 10),
          q = Math.abs(((y + 10) % 20) - 10),
          d = a + q;
        return (
          d === 10 ||
          d === 9 ||
          d < 3 ||
          (a < 2 && q < 7) ||
          (q < 2 && a < 7) ||
          (Math.abs(a - q) < 1 && d > 3 && d < 9)
        );
      }),
    );
    for (const x of [-1.05, 1.05]) {
      for (const z of [-0.9, 0.75])
        b.nimm(kasten(0.1, z < 0 ? 2.95 : 0.95, 0.1, 0.012, 'y'), h, [x, z < 0 ? 1.47 : 0.47, z]);
      b.nimm(kasten(0.1, 0.1, 1.8, 0.012, 'z'), h, [x, 0.72, -0.07]);
      b.nimm(kasten(0.1, 0.1, 1.05, 0.012, 'z'), h, [x, 2.78, -0.42]);
      b.nimm(stab([x, 1.9, -0.88], [x, 2.74, -0.1], 0.035, 7), h);
    }
    for (const [y, z, r] of [
      [0.84, 0.78, 0.09],
      [0.84, -0.9, 0.1],
    ] as const)
      b.nimm(zyl(r, r, 2.0, 30), h, [0, y, z], [0, 0, 90]);
    b.nimm(kasten(2.2, 0.09, 0.1, 0.012, 'x'), h, [0, 2.95, -0.9]);
    b.nimm(kasten(1.8, 0.05, 0.4, 0.01, 'x'), h, [0, 2.5, -0.44]).nimm(
      kasten(1.8, 0.05, 0.4, 0.01, 'x'),
      h,
      [0, 3.0, -0.44],
    );
    for (const x of [-0.88, 0.88]) b.nimm(kasten(0.05, 0.5, 0.38, 0.01, 'y'), h, [x, 2.75, -0.44]);
    b.nimm(kasten(2.1, 0.08, 0.3, 0.012, 'x'), h, [0, 0.42, 1.12]);
    for (const x of [-0.85, 0.85]) b.nimm(kasten(0.08, 0.42, 0.26, 0.012, 'y'), h, [x, 0.2, 1.12]);
    // Nadeln tasten die Karte ab
    for (let i = 0; i < N; i++) b.nimm(stab([X(i), PY, PZ - KR - 0.03], [X(i), PY, -0.5], 0.005, 5), stahl());
    g.add(b.fertig());
    const litzen = new Faeden(N, 0.0055, stoff('glatt', { farbe: '#d8cdb2' })),
      kette = new Faeden(N * 2, 0.0085, stoff('glatt', { farbe: '#e9dcc0', rau: 0.7 })),
      haken = new THREE.InstancedMesh(zyl(0.012, 0.012, 0.62, 8), messing(), N),
      o = new THREE.Object3D();
    haken.frustumCulled = false;
    haken.castShadow = true;
    const tuch_ = schirm(N * 0.075, 1.0, 660, { rau: 0.85 });
    liegend(tuch_.mesh, [0, 0.935, 0.24]);
    tuch_.mesh.receiveShadow = true;
    const prisma = teil(
      g,
      (q) =>
        void q
          .nimm(kasten(1.7, 0.17, 0.17, 0.008, 'x'), holz('#c39a5f', '#8f6a38'))
          .nimm(zyl(0.03, 0.03, 2.1, 14), 'eisen', [0, 0, 0], [0, 0, 90]),
      [0, PY, PZ],
    );
    // Kartenkette: jede Karte ein eigenes Blatt mit den Löchern ihrer Zeile
    const karten = M.map((z) => {
      const s = schirm(1.66, (UM / 20) * 0.93, 620, { grund: '#d9c493', rau: 0.8 });
      s.male((c, B, H) => {
        c.fillStyle = '#d9c493';
        c.fillRect(0, 0, B, H);
        c.fillStyle = '#20262b';
        z.forEach((an, i) => {
          if (an) {
            c.beginPath();
            c.arc(B * (0.5 + X(i) / 1.66), H * 0.5, H * 0.24, 0, 7);
            c.fill();
          }
        });
        c.strokeStyle = '#8f7a4e';
        c.lineWidth = 3;
        c.strokeRect(1, 1, B - 2, H - 2);
      });
      (s.mesh.material as THREE.Material).side = THREE.DoubleSide;
      s.mesh.castShadow = true;
      g.add(s.mesh);
      return s.mesh;
    });
    g.add(litzen.netz, kette.netz, haken, tuch_.mesh);
    // Die Kette läuft hinten am Prisma hoch, vorn hinab und in einer Bucht zurück
    const lege_ = (m: THREE.Mesh, weg: number): void => {
      const s = ((weg % UM) + UM) % UM,
        B = Math.PI * KR;
      if (s < B) {
        const a = s / KR;
        m.position.set(0, PY + KR * Math.sin(a), PZ - KR * Math.cos(a));
        m.rotation.x = Math.PI - a;
      } else if (s < B + KH) {
        m.position.set(0, PY - (s - B), PZ + KR);
        m.rotation.x = 0;
      } else if (s < 2 * B + KH) {
        const a = (s - B - KH) / KR;
        m.position.set(0, PY - KH - KR * Math.sin(a), PZ + KR * Math.cos(a));
        m.rotation.x = a;
      } else {
        m.position.set(0, PY - KH + (s - 2 * B - KH), PZ - KR);
        m.rotation.x = Math.PI;
      }
    };
    let letzte = -1;
    const setze = (t: number): void => {
      const k = Math.floor(t / 1.1),
        p = t / 1.1 - k,
        zeile = M[k % 20]!,
        hub = klemme(p / 0.25, 0, 1) * klemme((1 - p) / 0.2, 0, 1),
        dr = klemme((p - 0.8) / 0.2, 0, 1);
      prisma.rotation.x = ((k + dr) % 4) * (Math.PI / 2);
      for (let i = 0; i < N; i++) {
        const y = zeile[i] ? hub * 0.13 : 0,
          z = -0.44 + (i % 3) * 0.045;
        o.position.set(X(i), 2.72 + y, z);
        o.scale.setScalar(1);
        o.updateMatrix();
        haken.setMatrixAt(i, o.matrix);
        litzen.setze(i, [X(i), 2.42 + y, z], [X(i), 0.95 + y, -0.42]);
        kette.setze(i, [X(i), 0.93, -0.88], [X(i), 0.945 + y, -0.42]);
        kette.setze(N + i, [X(i), 0.945 + y, -0.42], [X(i), 0.94, -0.24]);
      }
      haken.instanceMatrix.needsUpdate = true;
      karten.forEach((m, i) => lege_(m, (k + dr - i) * (UM / 20)));
      if (k !== letzte) {
        letzte = k;
        tuch_.male((c, B, H) => {
          const nz = 28,
            zh = H / nz;
          for (let y = 0; y < nz; y++) {
            const zz = M[(((k - y) % 20) + 20) % 20]!;
            zz.forEach((an, i) => {
              c.fillStyle = an ? '#e9dcc0' : '#7d2630';
              c.fillRect((i / N) * B, y * zh, B / N + 1, zh + 1);
            });
          }
          c.fillStyle = 'rgba(20,10,10,.16)';
          for (let y = 0; y < nz; y++) c.fillRect(0, y * zh, B, 1.6);
          for (let i = 0; i < N; i++) c.fillRect((i / N) * B, 0, 1.4, H);
        });
      }
    };
    setze(23.5);
    return {
      gruppe: g,
      blick: [-0.45, 0.5, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t + 23.5), true),
      hinweis:
        'Jede Karte ist eine Zeile des Musters. Wo ein Loch ist, hebt sich der Faden und bleibt hell sichtbar.',
    };
  },

  lokomotive: () => {
    const g = new THREE.Group(),
      lok = new THREE.Group(),
      b = new Bau(),
      gelb = lack('#d8a62c'),
      schwarz = lack('#23272a'),
      R1 = 0.74,
      R2 = 0.42,
      KY = 1.28,
      KR = 0.5;
    // Stephensons „Rocket“: 25 Rohre im Kessel statt eines einzigen, vorn aufgeschnitten
    b.nimm(
      dreh(
        [
          [KR - 0.03, -0.98],
          [KR, -0.98],
          [KR, 0.98],
          [KR - 0.03, 0.98],
          [KR - 0.03, -0.98],
        ],
        60,
        { von: 2.55, bis: 6.95, knick: 0.4 },
      ),
      gelb,
      [0.1, KY, 0],
      [0, 0, -90],
    );
    for (const x of [-0.86, 1.06])
      b.nimm(zyl(KR + 0.01, KR + 0.01, 0.05, 60), schwarz, [x, KY, 0], [0, 0, 90]);
    for (const x of [-0.4, 0.1, 0.6])
      b.nimm(
        dreh(
          [
            [KR, -0.025],
            [KR + 0.015, -0.025],
            [KR + 0.015, 0.025],
            [KR, 0.025],
          ],
          60,
          { von: 2.55, bis: 6.95 },
        ),
        messing(),
        [x, KY, 0],
        [0, 0, -90],
      );
    for (let i = 0; i < 25; i++) {
      const k = i < 5 ? 0 : i < 13 ? 1 : 2,
        n = [5, 8, 12][k]!,
        a = (i / n) * 6.2832 + k,
        q = [0.1, 0.23, 0.37][k]!;
      b.nimm(
        zyl(0.036, 0.036, 1.9, 14),
        kupfer(),
        [0.1, KY - 0.09 + q * 0.85 * Math.sin(a), q * Math.cos(a)],
        [0, 0, 90],
      );
    }
    b.nimm(kasten(0.5, 0.86, 0.94, 0.03), kupfer(), [-1.14, 0.98, 0]);
    b.nimm(kasten(0.03, 0.24, 0.3, 0.02), glut(0.6), [-1.4, 0.78, 0]).nimm(
      ring(0.18, 0.02, 30, 8),
      schwarz,
      [-1.4, 0.78, 0],
      [0, 90, 0],
    );
    b.nimm(zyl(0.17, 0.17, 0.26, 34), kupfer(), [0.35, KY + KR + 0.08, 0]).nimm(
      kugel(0.17, [1, 0.7, 1], 30),
      kupfer(),
      [0.35, KY + KR + 0.2, 0],
    );
    b.nimm(kasten(0.24, 0.72, 0.64, 0.03), schwarz, [1.2, KY - 0.14, 0]);
    b.nimm(
      dreh(
        [
          [0.12, 0],
          [0.12, 1.75],
          [0.2, 1.86],
          [0.19, 1.9],
          [0.1, 1.78],
        ],
        34,
      ),
      lack('#e6e3d8'),
      [1.2, KY + 0.2, 0],
    );
    rundum(
      12,
      (w) =>
        void b.nimm(
          extr(
            [
              [-0.03, 0],
              [0.03, 0],
              [0, 0.1],
            ],
            0.012,
          ),
          lack('#e6e3d8'),
          [1.2 + 0.19 * Math.cos(w * GRAD), KY + 2.08, 0.19 * Math.sin(w * GRAD)],
          [0, 90 - w, 0],
        ),
    );
    for (const s of [-1, 1]) {
      b.nimm(kasten(2.9, 0.1, 0.05, 0.008, 'x'), schwarz, [0.05, 0.72, s * 0.42]);
      // Schräge Zylinder hinten, Kolbenstange zum Triebrad vorn
      b.nimm(zyl(0.13, 0.13, 0.5, 30), schwarz, [-0.95, 1.5, s * 0.62], [0, 0, 55]);
      for (const q of [-1, 1])
        b.nimm(
          zyl(0.16, 0.16, 0.035, 30),
          messing(),
          [-0.95 + q * 0.21, 1.5 - q * 0.147, s * 0.62],
          [0, 0, 55],
        );
      b.nimm(kasten(0.8, 0.03, 0.03, 0.005, 'x'), stahl(), [-0.42, 1.2, s * 0.62], [0, 0, -35]);
      b.nimm(kasten(0.1, 0.09, 0.3, 0.01), schwarz, [-0.95, 1.36, s * 0.5]);
      b.nimm(
        rohr(
          [
            [0.35, KY + KR + 0.05, 0],
            [0.1, KY + KR + 0.1, s * 0.35],
            [-0.7, 1.72, s * 0.55],
            [-1.05, 1.6, s * 0.6],
          ],
          0.028,
        ),
        kupfer(),
      );
    }
    b.nimm(kasten(0.07, 0.16, 1.1, 0.02), schwarz, [1.5, 0.72, 0]);
    lok.add(b.fertig());
    const rad = (r: number, x: number, s: number, n: number): THREE.Group =>
      teil(
        lok,
        (q) => {
          q.nimm(speichenrad(r - 0.03, { speichen: n, felge: 0.09, breit: 0.09, nabe: 0.1 }), gelb);
          q.nimm(
            dreh(
              [
                [r - 0.04, -0.055],
                [r, -0.05],
                [r, 0.03],
                [r + 0.03, 0.045],
                [r - 0.04, 0.05],
              ],
              60,
            ),
            schwarz,
            [0, 0, 0],
            [s > 0 ? -90 : 90, 0, 0],
          );
          if (r === R1) q.nimm(zyl(0.035, 0.035, 0.12, 16), stahl(), [0, 0.24, s * 0.08], [90, 0, 0]);
        },
        [x, r + 0.13, s * 0.52],
      );
    const trieb = [-1, 1].map((s) => rad(R1, 0.62, s, 12)),
      lauf = [-1, 1].map((s) => rad(R2, -1.05, s, 10));
    teil(lok, (q) => {
      for (const [x, y] of [
        [0.62, R1 + 0.13],
        [-1.05, R2 + 0.13],
      ] as const)
        q.nimm(zyl(0.04, 0.04, 1.02, 14), stahl(), [x, y, 0], [90, 0, 0]);
    });
    const LP = 1.0,
      pleuel = [-1, 1].map((s) =>
        teil(lok, (q) => void q.nimm(stab([0, 0, 0], [0, LP, 0], 0.026, 10), stahl()), [0, 0, s * 0.66]),
      ),
      kreuz = [-1, 1].map((s) =>
        teil(
          lok,
          (q) =>
            void q
              .nimm(kasten(0.12, 0.1, 0.09, 0.012), messing())
              .nimm(zyl(0.02, 0.02, 0.5, 12), stahl(), [-0.2, 0.14, 0], [0, 0, 55]),
          [0, 0, s * 0.62],
        ),
      );
    g.add(lok);
    const gl = new Bau();
    for (const s of [-1, 1])
      gl.nimm(
        extr(
          [
            [-0.035, 0],
            [0.035, 0],
            [0.012, 0.03],
            [0.012, 0.08],
            [0.035, 0.09],
            [0.035, 0.13],
            [-0.035, 0.13],
            [-0.035, 0.09],
            [-0.012, 0.08],
            [-0.012, 0.03],
          ],
          3.7,
        ),
        stahl(),
        [0, 0, s * 0.52],
        [0, 90, 0],
      );
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1])
        gl.nimm(
          unruhe(kasten(0.34, 0.12, 0.34, 0.03), 0.012, 6, i * 2 + s),
          stoff('stein', { farbe: '#a99d86', farbe2: '#7b705d', relief: 0.5 }),
          [-1.55 + i * 0.62, -0.03, s * 0.52],
        );
    g.add(gl.fertig());
    const dampf = rauch({
      h: 1.3,
      r: 0.16,
      n: 24,
      farbe: '#dcd6cd',
      deck: 0.3,
      tempo: 0.45,
      wind: -0.5,
      seed: 4,
    });
    dampf.position.set(1.2, KY + 2.1, 0);
    lok.add(dampf);
    const setze = (t: number): void => {
      const w = -t * 2.2,
        ax = Math.cos(-35 * GRAD),
        ay = Math.sin(-35 * GRAD);
      trieb.forEach((o, i) => {
        const v = w + i * 1.5708;
        o.rotation.z = v;
        const px = 0.62 - 0.24 * Math.sin(v),
          py = R1 + 0.13 + 0.24 * Math.cos(v),
          dx = px + 0.95,
          dy = py - 1.5,
          l = dx * ax + dy * ay,
          q = -dx * ay + dy * ax,
          s = l - Math.sqrt(LP * LP - q * q),
          kx = -0.95 + ax * s,
          ky = 1.5 + ay * s;
        kreuz[i]!.position.set(kx, ky, (i ? 1 : -1) * 0.62);
        spanne(pleuel[i]!, kx, ky, px, py, LP);
      });
      lauf.forEach((o) => (o.rotation.z = (w * R1) / R2));
      lok.position.y = 0.004 * Math.sin(t * 9);
    };
    setze(0.6);
    return { gruppe: g, blick: [0.35, 0.18, 1], laeuft: true, takt: (_d, t) => (setze(t + 0.6), true) };
  },

  dampfschiff: () => {
    const g = new THREE.Group(),
      s = new THREE.Group(),
      b = new Bau(),
      m = { lang: 4.4, breit: 0.86, hoch: 0.52, bug: 0.12, heck: 0.1, spiegel: 0.35, flach: 0.25 },
      r = rumpf(m),
      weiss = lack('#e8e3d4');
    b.nimm(
      r.schale,
      stoff('dielen', { farbe: '#2d3336', farbe2: '#1d2123', doppelseitig: true, skala: 0.8 }),
    );
    b.nimm(deck(m, 0.5, 0.02, 0.97), stoff('dielen', { farbe: '#b98d58', farbe2: '#7f5a33' }));
    for (const q of [-1, 1]) {
      b.nimm(
        rohr(
          Array.from({ length: 30 }, (_, i): V3 => {
            const u = 0.02 + (i / 29) * 0.95;
            return [(u - 0.5) * m.lang, r.bord(u) + 0.01, q * r.breite(u)];
          }),
          0.018,
        ),
        weiss,
      );
      b.nimm(
        rohr(
          Array.from({ length: 30 }, (_, i): V3 => {
            const u = 0.03 + (i / 29) * 0.92;
            return [(u - 0.5) * m.lang, 0.36, q * (r.breite(u) * 0.985 + 0.004)];
          }),
          0.01,
        ),
        lack('#b3402e'),
      );
    }
    // Kajüten, Maschine offen an Deck, Schornstein
    for (const [x, l] of [
      [-1.35, 0.95],
      [1.0, 0.8],
    ] as const) {
      b.nimm(kasten(l, 0.3, 0.52, 0.015), weiss, [x, 0.66, 0]);
      b.nimm(kasten(l + 0.1, 0.035, 0.62, 0.01), stoff('dielen', { farbe: '#8a6a4a', farbe2: '#5f452d' }), [
        x,
        0.83,
        0,
      ]);
      for (let i = 0; i < 5; i++)
        b.nimm(quader(0.09, 0.12, 0.53), stoff('glatt', { farbe: '#27343a', rau: 0.1 }), [
          x + (i - 2) * l * 0.18,
          0.69,
          0,
        ]);
    }
    b.nimm(
      dreh(
        [
          [0.12, 0],
          [0.12, 1.2],
          [0.15, 1.22],
          [0.15, 1.28],
          [0.1, 1.28],
        ],
        34,
      ),
      lack('#23272a'),
      [0.32, 0.5, 0],
    ).nimm(huelse(0.125, 0.115, 0.14), lack('#b3402e'), [0.32, 1.45, 0]);
    b.nimm(zyl(0.2, 0.2, 0.55, 34), kupfer(), [0.32, 0.6, 0], [0, 0, 90]);
    for (const q of [-1, 1])
      for (const x of [-0.35, 0.02])
        b.nimm(stab([x, 0.5, q * 0.14], [-0.17, 1.05, q * 0.1], 0.02, 7), guss());
    for (const [x, h] of [
      [1.55, 1.55],
      [-1.9, 1.35],
    ] as const) {
      b.nimm(
        rohr(
          [
            [x, 0.4, 0],
            [x - 0.03, 0.5 + h, 0],
          ],
          (t) => 0.028 - 0.014 * t,
        ),
        holz(),
      );
      for (const q of [-1, 1])
        b.nimm(
          rohr(
            [
              [x - 0.02, 0.42 + h, 0],
              [x - 0.12, 0.52, q * 0.27],
            ],
            0.005,
            { seg: 4, stuecke: 1 },
          ),
          'seil',
        );
      b.nimm(
        rohr(
          [
            [x - 0.02, 0.42 + h, 0],
            [x > 0 ? 0.36 : -0.4, x > 0 ? 1.6 : 0.85, 0],
          ],
          0.005,
          { seg: 4, stuecke: 1 },
        ),
        'seil',
      );
    }
    for (const q of [-1, 1]) {
      b.nimm(
        dreh(
          [
            [0.5, -0.17],
            [0.53, -0.17],
            [0.53, 0.17],
            [0.5, 0.17],
          ],
          60,
          { von: 0.05, bis: Math.PI - 0.05 },
        ),
        weiss,
        [-0.17, 0.46, q * 0.62],
        [-90, 0, 0],
      );
      b.nimm(kasten(1.25, 0.03, 0.36, 0.008), holz(), [-0.17, 0.46, q * 0.62]);
    }
    b.nimm(
      tuch(
        1,
        1,
        (u, v) => [-2.24 - u * 0.36, 1.0 + v * 0.22 + 0.02 * Math.sin(u * 7), 0.03 * Math.sin(u * 6)],
        14,
        4,
      ),
      stoff('gewebe', { farbe: '#a83a2a', farbe2: '#7d2a1f', doppelseitig: true }),
    ).nimm(
      rohr(
        [
          [-2.2, 0.5, 0],
          [-2.24, 1.25, 0],
        ],
        0.01,
      ),
      holz(),
    );
    figur(b, [0.65, 0.5, 0.2], 60, { gewand: 'hose', groesse: 0.17, hut: 'krempe', gewandfarbe: '#2f3d4a' });
    figur(b, [-0.65, 0.5, 0.16], 20, { groesse: 0.17, gewand: 'lang', gewandfarbe: '#7d4a52' });
    figur(b, [1.75, 0.5, -0.05], 90, {
      gewand: 'hose',
      groesse: 0.17,
      haltung: 'zeigen',
      gewandfarbe: '#5a4a35',
    });
    s.add(b.fertig());
    const rad = teil(
      s,
      (q) => {
        for (const k of [-1, 1])
          q.teil('r', wasserrad(0.46, 0.24, { schaufeln: 14, kranz: 0.13, st: lack('#b3402e') }), [
            0,
            0,
            k * 0.62,
          ]);
        q.nimm(zyl(0.03, 0.03, 1.4, 12), stahl(), [0, 0, 0], [90, 0, 0]);
        q.nimm(kasten(0.05, 0.2, 0.05, 0.01), stahl(), [0, 0.07, 0]);
      },
      [-0.17, 0.46, 0],
    );
    const balken = teil(
      s,
      (q) =>
        void q.nimm(
          extr(
            [
              [-0.34, -0.02],
              [0, -0.06],
              [0.34, -0.02],
              [0.34, 0.02],
              [0, 0.06],
              [-0.34, 0.02],
            ],
            0.05,
          ),
          lack('#3d5a48'),
        ),
      [-0.17, 1.07, 0],
    );
    const qualm = rauch({
      h: 1.0,
      r: 0.2,
      n: 30,
      farbe: '#8b8781',
      deck: 0.36,
      tempo: 0.4,
      wind: -0.9,
      seed: 5,
    });
    qualm.position.set(0.32, 1.82, 0);
    s.add(qualm);
    const wasserOrt =
      (t: number) =>
      (u: number, v: number): V3 => {
        const x = (u - 0.5) * 5.4,
          z = (0.5 - v) * 2.7,
          w = Math.max(0, -x - 0.1) * Math.exp(-((Math.abs(z) - 0.62) ** 2) * 14) * 0.05;
        return [
          x,
          0.2 +
            0.022 * Math.sin(x * 4 + z * 2 - t) +
            0.016 * Math.sin(z * 7 - x * 1.5 + t) +
            w * Math.sin(x * 14 + t * 6),
          z,
        ];
      };
    const meer = new THREE.Mesh(
      tuch(5.4, 2.7, wasserOrt(0), 120, 60),
      stoff('wasser', { farbe: '#3b6b72', farbe2: '#1c3f47' }),
    );
    meer.receiveShadow = true;
    g.add(s, meer);
    return {
      gruppe: g,
      blick: [0.42, 0.36, 1],
      laeuft: true,
      takt: (_d, t) => (
        (rad.rotation.z = -t * 1.8),
        (balken.rotation.z = 0.28 * Math.sin(t * 1.8)),
        (s.rotation.z = 0.008 * Math.sin(t * 0.9)),
        true
      ),
    };
  },

  konserve: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(12),
      gruen = klar('#a9c4a0', 0.34),
      blech = stoff('metall', {
        farbe: '#b9bec2',
        farbe2: '#83898d',
        p: [0.05, 0, 0, 0],
        rau: 0.34,
        metall: 0.72,
      }),
      blei = stoff('glatt', { farbe: '#8c9094', rau: 0.5, metall: 0.5 });
    const profil = kurve(
      [
        [0, 0.05],
        [0.25, 0.0],
        [0.32, 0.06],
        [0.33, 0.5],
        [0.28, 0.72],
        [0.15, 0.88],
        [0.14, 1.02],
        [0.17, 1.03],
        [0.17, 1.09],
        [0.145, 1.1],
      ],
      50,
    );
    // Apperts Flasche: dickes Glas, Korken mit Draht gesichert, Erbsen
    const flasche = (x: number, zz: number, erbsen: boolean): void => {
      b.nimm(gefaess(profil, 0.022, 50), gruen, [x, 0, zz]);
      if (erbsen)
        for (let i = 0; i < 230; i++) {
          const a = z() * 6.2832,
            y = 0.07 + 0.58 * z(),
            R = (y > 0.5 ? 0.27 - (y - 0.5) * 0.5 : 0.27) * Math.sqrt(0.35 + 0.65 * z());
          b.nimm(
            kugel(0.045, [1, 1, 1], 9),
            stoff('glatt', { farbe: ['#7f9a3c', '#91a94a', '#6d8a34'][i % 3]!, rau: 0.5 }),
            [x + Math.cos(a) * R, y, zz + Math.sin(a) * R],
          );
        }
      b.nimm(
        dreh(
          [
            [0.125, 0.96],
            [0.135, 1.1],
            [0.15, 1.16],
            [0.14, 1.2],
            [0, 1.2],
          ],
          26,
        ),
        stoff('rinde', { farbe: '#b98f5c', farbe2: '#8a6438', relief: 0.4 }),
        [x, 0, zz],
      );
      for (let i = 0; i < 2; i++)
        b.nimm(
          rohr(
            Array.from({ length: 17 }, (_, k): V3 => {
              const w = -0.25 + (k / 16) * (Math.PI + 0.5),
                q = 0.185 * Math.cos(w),
                y = 1.05 + 0.16 * Math.max(-0.2, Math.sin(w)) ** 1;
              return i ? [x + q, y, zz] : [x, y, zz + q];
            }),
            0.008,
            { seg: 7 },
          ),
          'eisen',
        );
      b.nimm(ring(0.182, 0.01, 40, 8), 'eisen', [x, 1.0, zz], [90, 0, 0]);
    };
    flasche(-1.15, 0.35, true);
    // Im Wasserbad: stundenlang kochen
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.62, 0.02],
            [0.72, 0.15],
            [0.7, 0.62],
            [0.74, 0.66],
          ],
          30,
        ),
        0.025,
        60,
      ),
      kupfer(),
      [0.05, 0.28, -0.55],
    );
    b.nimm(
      zyl(0.68, 0.68, 0.02, 50),
      stoff('wasser', { farbe: '#7fa5a6', farbe2: '#4f7678', relief: 2 }),
      [0.05, 0.82, -0.55],
    );
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.5,
        x = 0.05 + Math.cos(a) * 0.36,
        zz = -0.55 + Math.sin(a) * 0.36;
      b.nimm(dreh(profil.map(([r, y]): P2 => [r * 0.85, y * 0.85]).slice(16), 34), gruen, [x, 0.42, zz])
        .nimm(
          dreh(
            [
              [0.11, 0.9],
              [0.12, 1.0],
              [0, 1.02],
            ],
            22,
          ),
          stoff('rinde', { farbe: '#b98f5c', farbe2: '#8a6438', relief: 0.4 }),
          [x, 0.36, zz],
        )
        .nimm(ring(0.13, 0.008, 30, 6), 'eisen', [x, 1.27, zz], [90, 0, 0]);
    }
    rundum(
      3,
      (w) =>
        void b.nimm(
          stab(
            [0.05 + 0.5 * Math.cos(w * GRAD), 0.32, -0.55 + 0.5 * Math.sin(w * GRAD)],
            [0.05 + 0.64 * Math.cos(w * GRAD), 0, -0.55 + 0.64 * Math.sin(w * GRAD)],
            0.035,
            8,
          ),
          guss(),
        ),
    );
    // Blechdose, von Hand gelötet, daneben geöffnet mit Hammer und Meißel
    const dose = (x: number, zz: number, w: number): void => {
      b.nimm(zyl(0.29, 0.29, 0.6, 50), blech, [x, 0.3, zz]);
      for (const y of [0.03, 0.57]) b.nimm(ring(0.292, 0.013, 50, 8), blei, [x, y, zz], [90, 0, 0]);
      b.nimm(
        quader(0.05, 0.56, 0.02),
        blei,
        [x + Math.sin(w) * 0.29, 0.3, zz + Math.cos(w) * 0.29],
        [0, w / GRAD, 0],
      );
    };
    dose(1.12, -0.25, 0.4);
    b.nimm(
      dreh(
        [
          [0, 0.602],
          [0.09, 0.602],
          [0.1, 0.61],
          [0, 0.614],
        ],
        34,
      ),
      blei,
      [1.12, 0, -0.25],
    );
    b.nimm(huelse(0.29, 0.278, 0.56), blech, [0.62, 0.28, 0.62]).nimm(
      ring(0.292, 0.013, 50, 8),
      blei,
      [0.62, 0.03, 0.62],
      [90, 0, 0],
    );
    b.nimm(
      unruhe(zyl(0.27, 0.27, 0.42, 40, 0.05), 0.03, 8),
      stoff('stein', { farbe: '#8a4c38', farbe2: '#5f3022', relief: 0.7 }),
      [0.62, 0.24, 0.62],
    );
    b.nimm(unruhe(zyl(0.28, 0.28, 0.012, 40), 0.03, 14, 4), blech, [0.6, 0.72, 0.4], [-68, 0, 8]);
    b.nimm(
      extr(
        [
          [-0.03, 0],
          [0.03, 0],
          [0.022, 0.5],
          [-0.022, 0.5],
        ],
        0.05,
        { fase: 0.006 },
      ),
      stahl(),
      [1.25, 0.03, 0.75],
      [90, 0, 62],
    );
    b.nimm(zyl(0.025, 0.03, 0.75, 16), holz(), [1.42, 0.06, 0.4], [90, 0, -24]).nimm(
      kasten(0.36, 0.13, 0.13, 0.02),
      guss(),
      [1.56, 0.07, 0.08],
      [0, -24, 0],
    );
    g.add(b.fertig());
    const f = flamme(0.28, 0.24, 4, 7);
    f.position.set(0.05, 0.02, -0.55);
    g.add(f);
    return { gruppe: g, blick: [0.05, 0.42, 1], laeuft: true, takt: () => true };
  },

  fahrrad: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      S = 2.3,
      P = (x: number, y: number, z = 0): V3 => [x * S, y * S, z * S],
      R = 0.36,
      H: [number, number] = [-0.52, R],
      V: [number, number] = [0.58, R],
      T: [number, number] = [-0.08, 0.29],
      schwarz = lack('#1f2326'),
      gummi = stoff('gummi', { farbe: '#2c2b2a' }),
      leder = stoff('leder', { farbe: '#6b3f26', farbe2: '#42261a' });
    // Sicherheitsrad: zwei gleiche Räder, Diamantrahmen, Kette zum Hinterrad
    const rohr_ = (p: V3[], r: number, st = schwarz): void => void b.nimm(rohr(p, r * S, { seg: 14 }), st);
    const ST: [number, number] = [-0.23, 0.74],
      K1: [number, number] = [0.36, 0.8],
      K0: [number, number] = [0.41, 0.62];
    rohr_([P(...T), P(...ST)], 0.0145);
    rohr_([P(ST[0] + 0.01, ST[1] - 0.03), P(K1[0] - 0.005, K1[1] - 0.03)], 0.0145);
    rohr_([P(...T), P(K0[0], K0[1] + 0.02)], 0.0155);
    rohr_([P(K1[0] - 0.01, K1[1] + 0.03), P(K0[0], K0[1])], 0.018);
    for (const s of [-1, 1]) {
      rohr_([P(H[0], H[1], s * 0.05), P(T[0] - 0.06, T[1] + 0.01, s * 0.035), P(...T)], 0.009);
      rohr_([P(H[0], H[1], s * 0.05), P(ST[0] - 0.02, ST[1] - 0.05, s * 0.02)], 0.008);
      rohr_(
        [
          P(V[0], V[1], s * 0.05),
          P(V[0] - 0.05, V[1] + 0.1, s * 0.05),
          P(K0[0] + 0.005, K0[1] - 0.02, s * 0.03),
        ],
        0.011,
      );
    }
    rohr_([P(K1[0] - 0.005, K1[1]), P(K1[0] - 0.02, K1[1] + 0.12)], 0.011, stahl());
    for (const s of [-1, 1]) {
      rohr_(
        [
          P(K1[0] - 0.02, K1[1] + 0.12),
          P(K1[0] - 0.01, K1[1] + 0.13, s * 0.1),
          P(K1[0] - 0.1, K1[1] + 0.12, s * 0.24),
          P(K1[0] - 0.24, K1[1] + 0.07, s * 0.26),
        ],
        0.01,
        stahl(),
      );
      rohr_(
        [P(K1[0] - 0.15, K1[1] + 0.105, s * 0.25), P(K1[0] - 0.255, K1[1] + 0.065, s * 0.26)],
        0.016,
        leder,
      );
    }
    rohr_([P(ST[0], ST[1]), P(ST[0] - 0.02, ST[1] + 0.12)], 0.011, stahl());
    b.nimm(
      verforme(kugel(0.14 * S, [1.05, 0.22, 0.72], 34), (v) => {
        const q = klemme((v.x / (0.14 * S)) * 0.5 + 0.5, 0, 1);
        v.z *= 1 - 0.72 * q;
        v.y += 0.02 * S * (v.x / (0.14 * S)) ** 2 * (v.x < 0 ? 1 : 0.2);
      }),
      leder,
      P(ST[0] - 0.01, ST[1] + 0.15),
    );
    for (const s of [-1, 1])
      for (const x of [-0.05, 0.03])
        b.nimm(
          rohr(
            Array.from({ length: 40 }, (_, i): V3 => [
              (ST[0] - 0.02 + x) * S + 0.026 * Math.cos(i * 0.9),
              (ST[1] + 0.095 + i * 0.00075) * S,
              s * 0.03 * S + 0.026 * Math.sin(i * 0.9),
            ]),
            0.006,
          ),
          stahl(),
        );
    // Hinterrad mit Schutzblech, Ständer
    b.nimm(
      rohr(
        Array.from({ length: 24 }, (_, i): V3 => {
          const a = (20 + i * 6.4) * GRAD;
          return P(H[0] + Math.cos(a) * (R + 0.035), H[1] + Math.sin(a) * (R + 0.035));
        }),
        0.022 * S,
        { flach: 0.25 },
      ),
      schwarz,
    );
    for (const [x, y] of [H, V]) b.nimm(stab(P(x, y, -0.07), P(x, y, 0.07), 0.012 * S, 12), stahl());
    b.nimm(stab(P(T[0], T[1], -0.05), P(T[0], T[1], 0.05), 0.022 * S, 18), schwarz);
    b.nimm(rohr([P(H[0], H[1], -0.06), P(H[0] - 0.12, 0, -0.18)], 0.009 * S), stahl()).nimm(
      rohr([P(H[0], H[1], 0.06), P(H[0] - 0.12, 0, 0.18)], 0.009 * S),
      stahl(),
    );
    // Drais' Laufmaschine dahinter: Holz, kein Antrieb außer den Füßen
    const L = new Bau(),
      LR = 0.34,
      ho = holz('#a07a48', '#6b4c2a');
    for (const x of [-0.45, 0.42]) {
      L.nimm(speichenrad(LR * S, { speichen: 10, felge: 0.09, breit: 0.09, nabe: 0.12 }), ho, P(x, LR));
      L.nimm(huelse(LR * S + 0.012, LR * S - 0.01, 0.1, 60), 'eisen', P(x, LR), [90, 0, 0]);
    }
    L.nimm(
      rohr([P(-0.52, 0.56), P(-0.1, 0.6), P(0.5, 0.64)], (t) => 0.05 + 0.02 * Math.sin(t * 3.1)),
      ho,
    ).nimm(kasten(0.55, 0.11, 0.24, 0.05), leder, P(-0.12, 0.67));
    for (const x of [-0.45, 0.42])
      for (const s of [-1, 1]) L.nimm(rohr([P(x, LR, s * 0.05), P(x + 0.03, 0.62, s * 0.03)], 0.03), ho);
    L.nimm(rohr([P(0.42, 0.64), P(0.38, 0.88), P(0.2, 0.92)], 0.03), ho)
      .nimm(rohr([P(0.2, 0.92, -0.16), P(0.2, 0.92, 0.16)], 0.028), ho)
      .nimm(kasten(0.5, 0.05, 0.14, 0.02), leder, P(0.17, 0.79));
    const lm = L.fertig();
    lm.position.set(0, 0, -2.0);
    g.add(b.fertig(), lm);
    const rad = (p: [number, number]): THREE.Group =>
      teil(
        g,
        (q) => {
          q.nimm(ring(R * S, 0.021 * S, 80, 14), gummi);
          q.nimm(
            dreh(
              [
                [(R - 0.03) * S, -0.03],
                [(R - 0.012) * S, -0.04],
                [(R - 0.012) * S, 0.04],
                [(R - 0.03) * S, 0.03],
                [(R - 0.03) * S, -0.03],
              ],
              80,
            ),
            stahl(),
            [0, 0, 0],
            [90, 0, 0],
          );
          q.nimm(zyl(0.022 * S, 0.022 * S, 0.16, 20), stahl(), [0, 0, 0], [90, 0, 0]);
          for (let i = 0; i < 32; i++) {
            const a = (i / 32) * 6.2832,
              d = a + (i % 4 < 2 ? 1.2 : -1.2);
            q.nimm(
              stab(
                [Math.cos(d) * 0.045, Math.sin(d) * 0.045, i % 2 ? 0.07 : -0.07],
                [Math.cos(a) * (R - 0.028) * S, Math.sin(a) * (R - 0.028) * S, 0],
                0.0045,
                5,
              ),
              stahl(),
            );
          }
        },
        P(...p),
      );
    const hr = rad(H),
      vr = rad(V),
      z1 = 34,
      z2 = 14,
      r1 = 0.088,
      r2 = r1 * (z2 / z1),
      KZ = 0.06;
    const kurbel = teil(
      g,
      (q) => {
        q.nimm(
          extr(zahnrad(z1, r1 * S, 0.014, 0.5), 0.025, {
            loecher: Array.from({ length: 5 }, (_, i) =>
              kreis(0.05, 18, 0.12 * Math.cos(i * 1.2566), 0.12 * Math.sin(i * 1.2566)),
            ),
          }),
          stahl(),
          [0, 0, KZ * S],
        );
        for (const s of [-1, 1]) {
          q.nimm(kasten(0.05, 0.165 * S, 0.035, 0.01), stahl(), [0, (s * 0.165 * S) / 2, s * 0.085 * S]);
          q.nimm(zyl(0.016, 0.016, 0.24, 12), stahl(), [0, s * 0.165 * S, s * 0.13 * S], [90, 0, 0]);
        }
      },
      P(...T),
    );
    const pedale = [-1, 1].map((s) =>
      teil(g, (q) => void q.nimm(kasten(0.2, 0.05, 0.2, 0.012), gummi, [0, 0, s * 0.135 * S])),
    );
    teil(hr, (q) => void q.nimm(extr(zahnrad(z2, r2 * S, 0.014, 0.5), 0.025), stahl(), [0, 0, KZ * S]));
    // Kette als Zug von Gliedern, die um beide Räder laufen
    const dx = T[0] - H[0],
      dy = T[1] - H[1],
      D = Math.hypot(dx, dy),
      ga = Math.atan2(dy, dx),
      be = Math.acos((r1 - r2) / D),
      LT = Math.sqrt(D * D - (r1 - r2) ** 2),
      B1 = 2 * (Math.PI - be) * r1,
      B2 = 2 * be * r2,
      U = 2 * LT + B1 + B2,
      NG = 64;
    const glied = new THREE.InstancedMesh(
        kasten((U / NG) * S * 0.82, 0.032, 0.03, 0.008),
        stoff('metall', { farbe: '#8a7a5c', rau: 0.45, metall: 0.7 }),
        NG,
      ),
      o = new THREE.Object3D();
    glied.frustumCulled = false;
    g.add(glied);
    const punkt = (s: number): [number, number, number] => {
      const v = ((s % U) + U) % U,
        o1 = ga + be,
        o2 = ga - be;
      if (v < LT) {
        const q = v / LT;
        return [
          H[0] + r2 * Math.cos(o1) + (dx + (r1 - r2) * Math.cos(o1)) * q,
          H[1] + r2 * Math.sin(o1) + (dy + (r1 - r2) * Math.sin(o1)) * q,
          o1 - Math.PI / 2,
        ];
      }
      if (v < LT + B1) {
        const a = o1 - (v - LT) / r1;
        return [T[0] + r1 * Math.cos(a), T[1] + r1 * Math.sin(a), a - Math.PI / 2];
      }
      if (v < 2 * LT + B1) {
        const q = (v - LT - B1) / LT;
        return [
          T[0] + r1 * Math.cos(o2) - (dx + (r1 - r2) * Math.cos(o2)) * q,
          T[1] + r1 * Math.sin(o2) - (dy + (r1 - r2) * Math.sin(o2)) * q,
          o2 - Math.PI / 2,
        ];
      }
      const a = o2 - (v - 2 * LT - B1) / r2;
      return [H[0] + r2 * Math.cos(a), H[1] + r2 * Math.sin(a), a - Math.PI / 2];
    };
    const setze = (t: number): void => {
      const w = -t * 1.7;
      kurbel.rotation.z = w;
      hr.rotation.z = (w * z1) / z2;
      vr.rotation.z = (w * z1) / z2 + 0.2;
      pedale.forEach((q, i) => {
        const s = i ? 1 : -1;
        q.position.set((T[0] - s * 0.165 * Math.sin(w)) * S, (T[1] + s * 0.165 * Math.cos(w)) * S, 0);
      });
      for (let i = 0; i < NG; i++) {
        const [x, y, a] = punkt((i / NG) * U - w * r1);
        o.position.set(x * S, y * S, KZ * S);
        o.rotation.set(0, 0, a);
        o.updateMatrix();
        glied.setMatrixAt(i, o.matrix);
      }
      glied.instanceMatrix.needsUpdate = true;
    };
    setze(0.5);
    return {
      gruppe: g,
      blick: [0.85, 0.62, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      hinweis:
        'Hinten die Laufmaschine des Karl von Drais von 1817, vorn ein Sicherheitsrad der 1890er Jahre.',
    };
  },

  elektromagnet: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#7a5233', '#4a2f1c'),
      seide = stoff('gewebe', { farbe: '#3f6b52', farbe2: '#2a4a38', skala: 6 });
    // Links Ørsteds Versuch: Kompassnadel unter dem Draht
    b.nimm(kasten(1.35, 0.08, 1.2, 0.02), h, [-1.05, 0.04, 0.15]);
    for (const x of [-1.58, -0.52])
      b.nimm(zyl(0.028, 0.028, 0.62, 18), messing(), [x, 0.36, 0.15]).nimm(
        kugel(0.05, [1, 1, 1], 20),
        messing(),
        [x, 0.66, 0.15],
      );
    b.nimm(
      rohr(
        [
          [-1.58, 0.66, 0.15],
          [-0.52, 0.66, 0.15],
        ],
        0.017,
      ),
      kupfer(),
    );
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.4, 0],
          [0.4, 0.16],
        ],
        0.025,
        50,
      ),
      messing(),
      [-1.05, 0.09, 0.15],
    );
    const rose = schirm(0.72, 0.72, 420, { durchsichtig: true, rau: 0.7 });
    rose.male((c, B) => {
      c.translate(B / 2, B / 2);
      c.fillStyle = '#ece3cc';
      c.beginPath();
      c.arc(0, 0, B * 0.5, 0, 7);
      c.fill();
      c.strokeStyle = c.fillStyle = '#2a2219';
      for (let i = 0; i < 72; i++) {
        c.save();
        c.rotate(i * 5 * GRAD);
        c.lineWidth = i % 6 ? 1.2 : 3;
        c.beginPath();
        c.moveTo(0, -B * 0.47);
        c.lineTo(0, -B * (i % 6 ? 0.44 : 0.41));
        c.stroke();
        c.restore();
      }
      schrift(c, B * 0.09, 600);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      ['N', 'O', 'S', 'W'].forEach((t, i) =>
        c.fillText(t, Math.sin((i + 3) * 1.5708) * B * 0.34, -Math.cos((i + 3) * 1.5708) * B * 0.34),
      );
    });
    g.add(liegend(rose.mesh, [-1.05, 0.125, 0.15]));
    // Rechts Sturgeons Hufeisen am Galgen, darunter der Anker mit Gewichten
    b.nimm(kasten(1.5, 0.08, 1.0, 0.02), h, [0.95, 0.04, 0]);
    b.nimm(kasten(0.1, 2.2, 0.12, 0.015), h, [0.95, 1.15, -0.36])
      .nimm(kasten(0.1, 0.1, 0.52, 0.015, 'z'), h, [0.95, 2.2, -0.14])
      .nimm(stab([0.95, 1.8, -0.34], [0.95, 2.16, -0.05], 0.03, 8), h)
      .nimm(
        rohr(
          [
            [0.95, 2.15, 0.02],
            [0.95, 1.98, 0.02],
          ],
          0.02,
        ),
        'eisen',
      );
    const U = Array.from({ length: 40 }, (_, i): V3 => {
      const s = i / 39;
      return s < 0.3
        ? [0.63, 1.12 + (s / 0.3) * 0.46, 0.02]
        : s > 0.7
          ? [1.27, 1.12 + ((1 - s) / 0.3) * 0.46, 0.02]
          : [
              0.95 - 0.32 * Math.cos(((s - 0.3) / 0.4) * Math.PI),
              1.58 + 0.32 * Math.sin(((s - 0.3) / 0.4) * Math.PI),
              0.02,
            ];
    });
    b.nimm(rohr(U, 0.075, { seg: 24 }), guss('#6b6f73'));
    b.nimm(wickel([0.63, 1.2, 0.02], [0.63, 1.62, 0.02], 0.095, 15, 0.016), seide).nimm(
      wickel([1.27, 1.2, 0.02], [1.27, 1.62, 0.02], 0.095, 15, 0.016),
      seide,
    );
    // Ein Stromkreis: Säule, Draht über der Nadel, Spule, zurück
    b.nimm(
      rohr(
        [
          [-0.52, 0.66, 0.15],
          [-0.2, 0.75, 0.2],
          [0.2, 1.25, 0.2],
          [0.53, 1.2, 0.06],
        ],
        0.014,
      ),
      kupfer(),
    )
      .nimm(
        rohr(
          [
            [0.72, 1.64, 0.02],
            [0.95, 1.5, 0.12],
            [1.18, 1.64, 0.02],
          ],
          0.014,
        ),
        kupfer(),
      )
      .nimm(
        rohr(
          [
            [1.37, 1.2, 0.06],
            [1.62, 0.9, 0.3],
            [1.6, 0.05, 0.72],
            [0.5, 0.03, 0.95],
            [-0.35, 0.05, 0.9],
            [-0.42, 0.5, 0.82],
          ],
          0.014,
        ),
        kupfer(),
      )
      .nimm(
        rohr(
          [
            [-1.58, 0.66, 0.15],
            [-1.95, 0.6, 0.35],
            [-1.9, 0.04, 0.95],
            [-1.0, 0.03, 1.12],
            [-0.42, 0.13, 0.88],
          ],
          0.014,
        ),
        kupfer(),
      );
    for (let i = 0; i < 10; i++)
      b.nimm(zyl(0.13, 0.13, 0.02, 30), kupfer(), [-0.35, 0.14 + i * 0.038, 0.85]).nimm(
        zyl(0.13, 0.13, 0.016, 30),
        stoff('metall', { farbe: '#b4babd', rau: 0.55, metall: 0.6 }),
        [-0.35, 0.158 + i * 0.038, 0.85],
      );
    b.nimm(zyl(0.17, 0.18, 0.11, 34), h, [-0.35, 0.055, 0.85]);
    g.add(b.fertig());
    const nadel = teil(
      g,
      (q) => {
        q.nimm(
          extr(
            [
              [0, -0.045],
              [0.3, 0],
              [0, 0.045],
            ],
            0.012,
          ),
          stoff('glatt', { farbe: '#27415e', rau: 0.25, metall: 0.5 }),
          [0, 0, 0],
          [-90, 0, 180],
        )
          .nimm(
            extr(
              [
                [0, -0.045],
                [0.3, 0],
                [0, 0.045],
              ],
              0.012,
            ),
            stahl(),
            [0, 0, 0],
            [-90, 0, 0],
          )
          .nimm(kugel(0.025, [1, 1, 1], 14), messing());
      },
      [-1.05, 0.19, 0.15],
    );
    const anker = teil(
      g,
      (q) => {
        q.nimm(kasten(0.92, 0.12, 0.17, 0.02), guss('#6b6f73'), [0, 0, 0]).nimm(
          rohr(
            [
              [0, -0.06, 0],
              [0, -0.22, 0],
            ],
            0.018,
          ),
          'eisen',
        );
      },
      [0.95, 1, 0.02],
    );
    const gewichte = Array.from({ length: 4 }, (_, i) =>
      teil(
        g,
        (q) =>
          void q
            .nimm(zyl(0.19, 0.2, 0.1, 40), guss('#3f4346'))
            .nimm(ring(0.03, 0.012, 16, 8), 'eisen', [0, 0.06, 0]),
        [0.95, 0.13 + i * 0.105, 0.02],
      ),
    );
    let an = 0,
      ziel = 0,
      nadelw = 0,
      nz = 0;
    const setze = (): void => {
      anker.position.y = 0.72 + 0.335 * an;
      gewichte.forEach((q, i) => (q.position.y = 0.13 + i * 0.105 + 0.335 * an - (1 - an) * 0));
      nadel.rotation.y = nadelw;
    };
    const stelle = (s: number): void => {
      ziel = s > 0.35 ? 1 : 0;
      nz = Math.atan(s * 7);
    };
    stelle(0.7);
    an = 1;
    nadelw = nz;
    setze();
    return {
      gruppe: g,
      blick: [0.08, 0.32, 1],
      laeuft: true,
      takt: (dt, t) => {
        an += klemme(ziel - an, -dt * 6, dt * 7);
        nadelw += (nz - nadelw) * Math.min(1, dt * 5);
        setze();
        nadel.rotation.y += 0.01 * Math.sin(t * 3);
        return true;
      },
      regler: { name: 'Strom', wert: 0.7, stelle },
    };
  },

  portlandzement: () => {
    const g = new THREE.Group(),
      beton = stoff('beton', { farbe: '#a9a8a2', farbe2: '#989790', p: [0, 0, 0, 0] }),
      L = 2.9,
      H = 0.32,
      T = 0.42,
      b = new Bau(),
      fels = stoff('beton', { farbe: '#7d7a72', farbe2: '#6f6c65', p: [0, 0, 0, 0] }),
      ZM = -0.75,
      ZO = 0.62;
    for (const z of [ZM, ZO])
      for (const x of [-1.25, 1.25])
        b.nimm(
          extr(
            [
              [-0.16, 0],
              [0.16, 0],
              [0.05, 0.62],
              [-0.05, 0.62],
            ],
            0.56,
            { fase: 0.015 },
          ),
          fels,
          [x, 0, z],
        );
    g.add(b.fertig());
    // Vorn ohne Stahl: zwei Hälften mit rauem Bruch. Hinten mit Stahl: biegt sich, hält
    const bruch = (s: number): P2[] => {
      const p: P2[] = [
        [(-s * L) / 2, 0],
        [(-s * L) / 2, H],
      ];
      for (let i = 0; i <= 8; i++)
        p.push([0.05 * Math.sin(i * 2.3) + 0.02 * Math.sin(i * 5.1), H - (i / 8) * H]);
      return s > 0 ? p.reverse() : p;
    };
    const haelfte = [1, -1].map((s) =>
      teil(g, (q) => void q.nimm(extr(bruch(s), T, { fase: 0.002 }), beton), [0, 0, 0]),
    );
    const NX = 60,
      geo = new THREE.BoxGeometry(L - 0.5, H, T, NX, 1, 1),
      balken = new THREE.Mesh(geo, beton);
    geo.translate(0.25, 0, 0);
    geo.setAttribute('aTex', geo.getAttribute('position').clone());
    const grund = geo.getAttribute('position').clone();
    balken.castShadow = balken.receiveShadow = true;
    g.add(balken);
    const staebe = [-0.13, 0, 0.13].map(
        () =>
          new THREE.Mesh(
            new THREE.BufferGeometry(),
            stoff('metall', {
              farbe: '#9a6a4a',
              farbe2: '#6d4630',
              p: [0.1, 0, 0, 0],
              rau: 0.5,
              metall: 0.6,
            }),
          ),
      ),
      buegel = teil(g, (q) => {
        for (const x of [-1.36, -1.22, -1.08])
          q.nimm(
            rohr(
              [
                [x, -0.1, -0.16],
                [x, 0.1, -0.16],
                [x, 0.1, 0.16],
                [x, -0.1, 0.16],
                [x, -0.1, -0.16],
              ],
              0.011,
              { spannung: 0.05 },
            ),
            stahl(),
          );
      });
    staebe.forEach((o) => {
      o.castShadow = true;
      g.add(o);
    });
    const risse = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.5, 1, 3),
        new THREE.MeshBasicMaterial({ color: '#2b2a28' }),
        9,
      ),
      o = new THREE.Object3D();
    risse.frustumCulled = false;
    g.add(risse);
    const last = [0, 1].map(() =>
      Array.from({ length: 5 }, (_, i) =>
        teil(
          g,
          (q) =>
            void q
              .nimm(zyl(0.2 - i * 0.004, 0.2, 0.11, 36), guss('#3f4346'))
              .nimm(ring(0.045, 0.014, 18, 8), 'eisen', [0, 0.07, 0], [0, 40 * i, 0]),
        ),
      ),
    );
    aufschrift(haelfte[0]!, 0.72, 0.13, [-0.95, H / 2, T / 2 + 0.004], { steht: true, farbe: '#2b2a28' })(
      'ohne Stahl',
    );
    aufschrift(balken, 0.72, 0.13, [1.05, 0.62 + H / 2 - 0.02, T / 2 + 0.004], {
      steht: true,
      farbe: '#2b2a28',
    })('mit Stahl');
    const YB = 0.62 + H / 2,
      stelle = (s: number): void => {
        const f = 0.12 * s ** 1.4,
          biege = (x: number): number => -f * Math.cos((klemme(x, -1.25, 1.25) / 1.25) * (Math.PI / 2)),
          kaputt = klemme((s - 0.4) / 0.12, 0, 1);
        const p = geo.getAttribute('position');
        for (let i = 0; i < p.count; i++) p.setY(i, grund.getY(i) + YB + biege(grund.getX(i)));
        p.needsUpdate = true;
        geo.computeVertexNormals();
        balken.position.z = ZM;
        staebe.forEach((q, i) => {
          q.geometry.dispose();
          q.geometry = rohr(
            Array.from({ length: 24 }, (_, k): V3 => {
              const x = -1.42 + (k / 23) * 2.86;
              return [x, YB - 0.1 + biege(x), ZM + (i - 1) * 0.13];
            }),
            0.022,
          );
        });
        buegel.position.set(0, YB + biege(-1.2), ZM);
        // Haarrisse nur an der gezogenen Unterseite
        for (let i = 0; i < 9; i++) {
          const x = (i - 4) * 0.21,
            h = Math.max(0, s - 0.25) * 0.2 * (1 - Math.abs(i - 4) * 0.13);
          o.position.set(x, YB - H / 2 + h / 2 + biege(x), ZM + T / 2 + 0.001);
          o.scale.set(0.012 * h * 8, h, 0.002);
          o.updateMatrix();
          risse.setMatrixAt(i, o.matrix);
        }
        risse.instanceMatrix.needsUpdate = true;
        haelfte.forEach((q, i) => {
          const r = i ? -1 : 1,
            w = kaputt * 0.36;
          q.rotation.z = -r * w;
          q.position.set(0, 0.62 - Math.sin(w) * 1.25, ZO);
        });
        const n = Math.round(s * 5);
        last.forEach((l, k) =>
          l.forEach((q, i) => {
            q.visible = i < n;
            q.rotation.set(0, 0, 0);
            if (k) q.position.set(0, YB + H / 2 - f + 0.055 + i * 0.112, ZM);
            else if (!kaputt) q.position.set(0, 0.62 + H + 0.055 + i * 0.112, ZO);
            else {
              const [x, y, z, w] = [
                [0.1, 0.055, 0.42, 0],
                [-0.36, 0.055, 0.5, 0],
                [0.02, 0.165, 0.46, 0],
                [0.5, 0.055, 0.62, 0],
                [-0.1, 0.2, 0.62, 1.35],
              ][i]!;
              q.position.set(x!, y! + (1 - kaputt) * 0.9, ZO + z!);
              q.rotation.x = w!;
            }
          }),
        );
      };
    stelle(0.75);
    return {
      gruppe: g,
      blick: [0.2, 0.55, 1],
      regler: { name: 'Belasten', wert: 0.75, stelle },
      hinweis:
        'Unten wird der Balken auseinandergezogen, und Zug verträgt Beton schlecht. Der Stahl hält die Risse zusammen.',
    };
  },

  thermodynamik: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(5);
    // Wärme fällt vom Heißen zum Kalten; nur ein Teil lässt sich unterwegs als Arbeit abzweigen
    b.nimm(kasten(1.9, 0.5, 0.7, 0.03), guss('#5a4a44'), [-0.6, 2.72, 0]);
    for (let i = 0; i < 24; i++)
      b.nimm(
        unruhe(kugel(0.11, [1.2, 0.8, 1], 8), 0.03, 9, i),
        i % 3 ? glut(0.55) : stoff('stein', { farbe: '#3a3533', farbe2: '#262221' }),
        [-1.42 + (i % 12) * 0.15, 3.0 + (i > 11 ? 0.08 : 0), zwischen(z, -0.24, 0.24)],
      );
    b.nimm(
      gefaess(
        [
          [0, 0],
          [0.98, 0],
          [1.02, 0.5],
        ],
        0.03,
        60,
      ),
      klar('#cfe3e6', 0.3),
      [-0.6, 0, 0],
    ).nimm(zyl(0.985, 0.96, 0.36, 60), stoff('glas', { farbe: '#7fb0bd', deckkraft: 0.45 }), [-0.6, 0.2, 0]);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        r = 0.25 + (i % 4) * 0.17;
      b.nimm(
        unruhe(kasten(0.2, 0.17, 0.19, 0.03), 0.015, 8, i),
        stoff('glatt', { farbe: '#e4f1f4', rau: 0.08 }),
        [-0.6 + Math.cos(a) * r, 0.38, Math.sin(a) * r],
        [z() * 30, z() * 90, 0],
      );
    }
    for (const [x, h] of [
      [1.18, 1.95],
      [1.98, 1.95],
    ] as const)
      b.nimm(kasten(0.09, h, 0.12, 0.012, 'y'), holz(), [x, h / 2, -0.3]);
    b.nimm(kasten(1.3, 0.08, 0.9, 0.02), holz(), [1.58, 0.04, -0.1])
      .nimm(kasten(0.95, 0.09, 0.12, 0.012, 'x'), holz(), [1.58, 1.98, -0.3])
      .nimm(zyl(0.03, 0.03, 0.5, 14), stahl(), [1.58, 1.98, -0.1], [90, 0, 0]);
    g.add(b.fertig());
    const rad = teil(
      g,
      (q) => void q.nimm(speichenrad(0.32, { speichen: 6, felge: 0.05, breit: 0.09 }), messing()),
      [1.58, 1.98, 0.12],
    );
    const gewicht = teil(
        g,
        (q) =>
          void q
            .nimm(zyl(0.17, 0.19, 0.24, 36), guss('#3f4346'))
            .nimm(ring(0.045, 0.014, 18, 8), 'eisen', [0, 0.15, 0]),
        [1.9, 0.4, 0.12],
      ),
      seil = new Faeden(1, 0.012, stoff('seil', { farbe: '#c9b487' }));
    g.add(seil.netz);
    // Drei Bänder: zugeführte Wärme, Arbeit, Abwärme – ihre Breite ist die Energiemenge
    const band = (farbe: string): THREE.Mesh => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), stoff('glatt', { farbe, rau: 0.55 }));
      m.castShadow = true;
      g.add(m);
      return m;
    };
    const zu = band('#d9772f'),
      arbeit = band('#ecdcb4'),
      ab = band('#7d97a1'),
      BR = 1.1,
      X0 = -0.6 - BR / 2;
    const text = bildtext(g);
    const stelle = (s: number): void => {
      const heiss = 60 + Math.round(s * 54) * 10,
        eta = 1 - 298.15 / (heiss + 273.15),
        w = BR * eta,
        xa = X0 + BR - w,
        form = (f: (p: THREE.Shape) => void, m: THREE.Mesh, t: number): void => {
          const p = new THREE.Shape();
          f(p);
          m.geometry.dispose();
          m.geometry = extr(p, t, { fase: 0.008, rund: 30 });
        };
      form(
        (p) => {
          p.moveTo(X0, 2.5);
          p.lineTo(X0 + BR, 2.5);
          p.lineTo(X0 + BR, 1.98);
          p.lineTo(X0, 1.98);
          p.closePath();
        },
        zu,
        0.22,
      );
      form(
        (p) => {
          p.moveTo(X0, 1.97);
          p.lineTo(xa - 0.006, 1.97);
          p.lineTo(xa - 0.006, 0.42);
          p.lineTo(X0, 0.42);
          p.closePath();
        },
        ab,
        0.2,
      );
      // Die Arbeit biegt nach rechts ab, zum Rad
      form(
        (p) => {
          const R = 0.3,
            y = 1.55;
          p.moveTo(xa, 1.97);
          p.lineTo(xa + w, 1.97);
          p.absarc(xa + w + R, 1.97, R, Math.PI, Math.PI * 1.5, false);
          p.lineTo(1.12, 1.97 - R);
          p.lineTo(1.12, 1.97 - R - w);
          p.lineTo(xa + w + R, 1.97 - R - w);
          p.absarc(xa + w + R, 1.97, R + w, Math.PI * 1.5, Math.PI, true);
          p.closePath();
          void y;
        },
        arbeit,
        0.2,
      );
      gewicht.position.y = 0.3 + eta * 1.55;
      seil.setze(0, [1.9, gewicht.position.y + 0.17, 0.12], [1.9, 1.98, 0.12]);
      rad.rotation.z = -eta * 5;
      text(`${heiss} °C oben, 25 °C unten: höchstens ${Math.round(eta * 100)} % Arbeit`);
    };
    stelle(0.907);
    return {
      gruppe: g,
      blick: [0.12, 0.2, 1],
      regler: { name: 'Oben heißer machen', wert: 0.907, stelle },
      hinweis:
        'Orange ist die zugeführte Wärme, hell die Arbeit, blaugrau die Abwärme. Diese Grenze gilt für jede Wärmekraftmaschine.',
    };
  },

  fotografie: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#7a4a2c', '#4a2b19');
    /** Blick aus dem Fenster auf einen Boulevard; nur ein Mann steht still genug, um im Bild zu bleiben */
    const strasse = (
      c: CanvasRenderingContext2D,
      B: number,
      H: number,
      w: { negativ?: boolean; ton?: [string, string]; a?: number } = {},
    ): void => {
      const { negativ = false, ton = ['#2b2018', '#e6d8b8'], a = 1 } = w,
        dunkel = new THREE.Color(ton[0]),
        hell = new THREE.Color(ton[1]);
      const f = (v: number): string => {
        const q = negativ ? 1 - v : v;
        return '#' + dunkel.clone().lerp(hell, q).getHexString();
      };
      c.save();
      c.globalAlpha = a;
      c.fillStyle = f(0.93);
      c.fillRect(0, 0, B, H);
      const poly = (v: number, p: number[]): void => {
        c.fillStyle = f(v);
        c.beginPath();
        for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]! * B, p[i + 1]! * H);
        c.closePath();
        c.fill();
      };
      poly(0.62, [0, 0.3, 0.12, 0.26, 0.26, 0.36, 0.42, 0.44, 0.55, 0.5, 0.55, 0.72, 0, 1]);
      poly(0.42, [0, 0.36, 0.1, 0.31, 0.24, 0.41, 0.24, 0.8, 0, 1]);
      for (let i = 0; i < 9; i++)
        for (let k = 0; k < 3; k++)
          poly(0.2, [
            0.02 + i * 0.024,
            0.45 + k * 0.12 + i * 0.012,
            0.034 + i * 0.024,
            0.455 + k * 0.12 + i * 0.012,
            0.034 + i * 0.024,
            0.52 + k * 0.11 + i * 0.011,
            0.02 + i * 0.024,
            0.52 + k * 0.11 + i * 0.011,
          ]);
      for (let i = 0; i < 5; i++) {
        const x = 0.05 + i * 0.09,
          y = 0.27 + i * 0.045;
        poly(0.3, [x, y, x + 0.02, y, x + 0.02, y + 0.09, x, y + 0.09]);
      }
      poly(0.72, [0.24, 0.8, 0.55, 0.6, 1, 0.68, 1, 1, 0, 1]);
      poly(0.86, [0.3, 0.86, 0.58, 0.62, 0.72, 0.64, 0.8, 1, 0.12, 1]);
      poly(0.5, [0.68, 0.42, 0.86, 0.3, 1, 0.26, 1, 0.78, 0.68, 0.64]);
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 3; k++)
          poly(0.24, [
            0.74 + i * 0.065,
            0.45 + k * 0.1 - i * 0.012,
            0.765 + i * 0.065,
            0.445 + k * 0.1 - i * 0.012,
            0.765 + i * 0.065,
            0.51 + k * 0.1 - i * 0.01,
            0.74 + i * 0.065,
            0.51 + k * 0.1 - i * 0.01,
          ]);
      for (let i = 0; i < 7; i++) {
        const t = i / 6,
          x = 0.3 + 0.28 * t,
          y = 0.84 - 0.24 * t,
          s = 0.12 - 0.075 * t;
        c.fillStyle = f(0.14);
        c.beginPath();
        c.ellipse(x * B, (y - s * 1.6) * H, s * 0.42 * B, s * 0.8 * H, 0, 0, 7);
        c.fill();
        c.fillRect((x - s * 0.04) * B, (y - s) * H, s * 0.08 * B, s * H);
      }
      // Mann mit Schuhputzer
      c.fillStyle = f(0.06);
      c.fillRect(B * 0.405, H * 0.815, B * 0.011, H * 0.05);
      c.beginPath();
      c.arc(B * 0.4105, H * 0.806, B * 0.0065, 0, 7);
      c.fill();
      c.fillRect(B * 0.42, H * 0.845, B * 0.014, H * 0.02);
      c.restore();
    };
    // Schiebekastenkamera, auf der Mattscheibe steht das Bild kopf
    const kam = new THREE.Group();
    teil(kam, (q) => {
      q.nimm(kasten(0.62, 0.82, 0.92, 0.015), h, [0.36, 0.55, 0]);
      q.nimm(kasten(0.6, 0.74, 0.84, 0.015), holz('#8f5a36', '#5a3620'), [-0.22, 0.55, 0]);
      q.nimm(kasten(1.75, 0.09, 0.95, 0.02), h, [0, 0.07, 0]);
      q.nimm(
        dreh(
          [
            [0.17, 0],
            [0.19, 0.02],
            [0.18, 0.1],
            [0.14, 0.12],
            [0.14, 0.26],
            [0.16, 0.28],
            [0.16, 0.34],
            [0.12, 0.34],
            [0.1, 0.2],
            [0, 0.18],
          ],
          44,
        ),
        messing(),
        [0.66, 0.56, 0],
        [0, 0, -90],
      );
      q.nimm(kugel(0.11, [0.35, 1, 1], 26), klar('#cfe0e6', 0.6), [0.93, 0.56, 0]);
      for (const [x, y, bb, hh] of [
        [0, 0.36, 0.84, 0.05],
        [0, -0.36, 0.84, 0.05],
      ] as const)
        q.nimm(kasten(0.04, hh, bb, 0.008), h, [-0.53, 0.55 + y, x]);
      for (const s of [-1, 1]) q.nimm(kasten(0.04, 0.7, 0.05, 0.008), h, [-0.53, 0.55, s * 0.4]);
      q.nimm(kugel(0.03, [1, 1, 1], 14), messing(), [-0.2, 0.55, 0.44]);
    });
    const matt = schirm(0.74, 0.66, 600, { rau: 0.9, leuchtet: 0.5 });
    matt.male((c, B, H) => {
      c.save();
      c.translate(B / 2, H / 2);
      c.rotate(Math.PI);
      c.translate(-B / 2, -H / 2);
      strasse(c, B, H, { ton: ['#3f4a4c', '#e9efe9'] });
      c.restore();
    });
    matt.mesh.rotation.y = -Math.PI / 2;
    matt.mesh.position.set(-0.545, 0.55, 0);
    kam.add(matt.mesh);
    kam.position.set(-0.55, 0, -0.55);
    kam.rotation.y = 0.98;
    kam.scale.setScalar(1.25);
    g.add(kam);
    // Daguerreotypie im Etui, davor Talbots Papiernegativ und der Abzug
    b.nimm(
      kasten(0.84, 0.07, 0.98, 0.02),
      stoff('leder', { farbe: '#4a2c22', farbe2: '#2f1b15' }),
      [1.05, 0.035, -0.25],
      [0, -12, 0],
    );
    b.nimm(
      extr(rundeck(0.72, 0.86, 0.04), 0.02, { fase: 0.004, loecher: [rundeck(0.54, 0.66, 0.1)] }),
      messing(),
      [1.05, 0.085, -0.25],
      [-90, 0, -12],
    );
    g.add(b.fertig());
    const platte = schirm(0.56, 0.68, 520, { grund: '#c4c9cc', rau: 0.2, metall: 0.5 }),
      neg = bogen(
        0.92,
        0.72,
        620,
        (c, B, H) => {
          c.fillStyle = '#d9c9a4';
          c.fillRect(0, 0, B, H);
          c.save();
          c.translate(B, 0);
          c.scale(-1, 1);
          c.beginPath();
          c.rect(B * 0.05, H * 0.06, B * 0.9, H * 0.88);
          c.clip();
          strasse(c, B, H, { negativ: true, ton: ['#4a3020', '#dcc9a0'] });
          c.restore();
        },
        { grund: '#d9c9a4', seed: 3 },
      );
    g.add(liegend(platte.mesh, [1.05, 0.078, -0.25], -12));
    neg.position.set(-0.28, 0.012, 1.0);
    neg.rotation.y = 0.12;
    g.add(neg);
    const abzug = schirm(0.92, 0.72, 620, { grund: '#efe4c8', rau: 0.9 });
    g.add(liegend(abzug.mesh, [0.95, 0.008, 1.02], -5));
    const stelle = (s: number): void => {
      platte.male((c, B, H) => {
        c.fillStyle = '#b9bfc2';
        c.fillRect(0, 0, B, H);
        strasse(c, B, H, { ton: ['#22252a', '#cfd5d8'], a: klemme(s * 1.3, 0, 1) });
      });
      abzug.male((c, B, H) => {
        c.fillStyle = '#efe4c8';
        c.fillRect(0, 0, B, H);
        c.save();
        c.beginPath();
        c.rect(B * 0.05, H * 0.06, B * 0.9, H * 0.88);
        c.clip();
        strasse(c, B, H, { ton: ['#4a2e1c', '#efe4c8'], a: klemme(s * 1.3 - 0.2, 0, 1) });
        c.restore();
      });
    };
    stelle(1);
    return {
      gruppe: g,
      blick: [-0.32, 0.72, 1],
      regler: { name: 'Entwickeln', wert: 1, stelle },
      hinweis:
        'Hinten die Kamera mit dem kopfstehenden Bild auf der Mattscheibe. Rechts Daguerres Silberplatte, ein Unikat. Vorn Talbots Negativ und ein Abzug davon.',
    };
  },

  generator: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#7a5233', '#4a2f1c'),
      seide = stoff('gewebe', { farbe: '#8d5a34', farbe2: '#6a3f22', skala: 6 }),
      SY = 2.02;
    // Pixiis Maschine von 1832: Hufeisenmagnet dreht sich unter zwei Spulen
    b.nimm(kasten(1.9, 0.12, 1.1, 0.03), h, [-0.5, 0.06, 0]);
    for (const x of [-1.12, 0.12]) b.nimm(kasten(0.1, 2.35, 0.14, 0.015), h, [x, 1.28, -0.12]);
    b.nimm(kasten(1.5, 0.14, 0.26, 0.02), h, [-0.5, 2.48, -0.08]).nimm(
      kasten(1.24, 0.08, 0.2, 0.012),
      h,
      [-0.5, 0.62, -0.12],
    );
    b.nimm(
      rohr(
        Array.from({ length: 30 }, (_, i): V3 => {
          const q = i / 29;
          return q < 0.35
            ? [-0.8, 1.82 + (q / 0.35) * 0.34, 0]
            : q > 0.65
              ? [-0.2, 1.82 + ((1 - q) / 0.35) * 0.34, 0]
              : [
                  -0.5 - 0.3 * Math.cos(((q - 0.35) / 0.3) * Math.PI),
                  2.16 + 0.2 * Math.sin(((q - 0.35) / 0.3) * Math.PI),
                  0,
                ];
        }),
        0.075,
        { seg: 20 },
      ),
      guss('#6b6f73'),
    );
    for (const x of [-0.8, -0.2]) {
      b.nimm(wickel([x, 1.88, 0], [x, 2.18, 0], 0.14, 13, 0.018), seide).nimm(
        zyl(0.13, 0.13, 0.3, 30),
        seide,
        [x, SY + 0.01, 0],
      );
      for (const y of [1.86, 2.2]) b.nimm(zyl(0.175, 0.175, 0.025, 30), h, [x, y, 0]);
    }
    b.nimm(
      rohr(
        [
          [-0.66, 1.9, 0.08],
          [-0.5, 1.98, 0.14],
          [-0.34, 1.9, 0.08],
        ],
        0.012,
      ),
      kupfer(),
    );
    // Drähte zum Galvanometer
    b.nimm(
      rohr(
        [
          [-0.95, 1.95, 0.05],
          [-1.35, 1.7, 0.3],
          [-1.3, 0.2, 0.75],
          [0.2, 0.04, 0.95],
          [1.0, 0.1, 0.62],
          [1.12, 0.35, 0.35],
        ],
        0.012,
      ),
      kupfer(),
    ).nimm(
      rohr(
        [
          [-0.06, 1.95, 0.05],
          [0.4, 1.8, 0.2],
          [0.7, 0.5, 0.3],
          [1.5, 0.05, 0.75],
          [1.62, 0.3, 0.35],
        ],
        0.012,
      ),
      kupfer(),
    );
    b.nimm(kasten(1.15, 0.1, 0.7, 0.03), h, [1.38, 0.05, 0.1]);
    b.nimm(kasten(0.98, 0.72, 0.1, 0.03), h, [1.38, 0.46, 0]);
    g.add(b.fertig());
    const skala = schirm(0.86, 0.6, 620, { rau: 0.6 });
    skala.male((c, B, H) => {
      c.fillStyle = '#efe7d2';
      c.fillRect(0, 0, B, H);
      c.strokeStyle = c.fillStyle = '#2a2219';
      c.translate(B / 2, H * 0.94);
      for (let i = -20; i <= 20; i++) {
        const a = i * 2.6 * GRAD;
        c.lineWidth = i % 10 ? 2 : 5;
        c.beginPath();
        c.moveTo(Math.sin(a) * H * 0.78, -Math.cos(a) * H * 0.78);
        c.lineTo(Math.sin(a) * H * (i % 10 ? 0.7 : 0.66), -Math.cos(a) * H * (i % 10 ? 0.7 : 0.66));
        c.stroke();
      }
      schrift(c, H * 0.13, 600);
      c.textAlign = 'center';
      c.fillText('−', -H * 0.62, -H * 0.12);
      c.fillText('+', H * 0.62, -H * 0.12);
      c.fillText('0', 0, -H * 0.5);
    });
    skala.mesh.position.set(1.38, 0.47, 0.054);
    g.add(skala.mesh);
    const nadel = teil(
      g,
      (q) =>
        void q
          .nimm(
            extr(
              [
                [-0.012, -0.05],
                [0.012, -0.05],
                [0.004, 0.45],
                [-0.004, 0.45],
              ],
              0.008,
            ),
            stoff('glatt', { farbe: '#a8321f', rau: 0.3 }),
          )
          .nimm(zyl(0.03, 0.03, 0.02, 18), messing(), [0, 0, 0.006], [90, 0, 0]),
      [1.38, 0.2, 0.075],
    );
    // Magnet, Welle, Kegelräder, Kurbel
    const magnet = teil(
      g,
      (q) => {
        const p = (s: number): V3[] =>
          Array.from({ length: 20 }, (_, i): V3 => {
            const t = i / 19;
            return t < 0.55
              ? [s * 0.3, 1.8 - (t / 0.55) * 0.62, 0]
              : [
                  s * 0.3 * Math.cos(((t - 0.55) / 0.45) * 1.5708),
                  1.18 - 0.3 * Math.sin(((t - 0.55) / 0.45) * 1.5708),
                  0,
                ];
          });
        q.nimm(rohr(p(-1), 0.085, { seg: 18 }), nord()).nimm(rohr(p(1), 0.085, { seg: 18 }), sued());
        q.nimm(zyl(0.035, 0.035, 0.62, 18), stahl(), [0, 0.6, 0]).nimm(
          dreh(
            [
              [0.05, 0],
              [0.22, 0],
              [0.12, 0.09],
              [0.05, 0.09],
            ],
            26,
            { knick: 0.4 },
          ),
          messing(),
          [0, 0.32, 0],
        );
      },
      [-0.5, 0, 0],
    );
    const kurbel = teil(
      g,
      (q) =>
        void q
          .nimm(
            dreh(
              [
                [0.05, 0],
                [0.22, 0],
                [0.12, 0.09],
                [0.05, 0.09],
              ],
              26,
              { knick: 0.4 },
            ),
            messing(),
            [0, 0, 0.12],
            [90, 0, 0],
          )
          .nimm(zyl(0.032, 0.032, 0.62, 16), stahl(), [0, 0, 0.42], [90, 0, 0])
          .nimm(kasten(0.06, 0.34, 0.035, 0.01), 'eisen', [0, 0.14, 0.72])
          .nimm(zyl(0.036, 0.032, 0.2, 18), h, [0, 0.29, 0.83], [90, 0, 0]),
      [-0.5, 0.31, 0.12],
    );
    let tempo = 4,
      w = 0.4,
      aus = 0;
    const setze = (): void => {
      magnet.rotation.y = w;
      kurbel.rotation.z = w;
      nadel.rotation.z = -aus;
    };
    setze();
    return {
      gruppe: g,
      blick: [0.18, 0.22, 1],
      laeuft: true,
      takt: (dt) => {
        w += dt * tempo;
        const u = Math.sin(2 * 0 + w) * tempo * 0.085;
        aus += (klemme(u, -0.86, 0.86) - aus) * Math.min(1, dt * 14);
        setze();
        return true;
      },
      regler: { name: 'Schneller kurbeln', wert: 0.45, stelle: (s) => void (tempo = s * 9) },
      hinweis:
        'Steht der Magnet still, bleibt die Nadel auf null. Dreht er sich, schlägt sie hin und her: Es fließt Wechselstrom.',
    };
  },

  elektromotor: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#6b3f26', '#3f2417'),
      Y = 0.98,
      eisen_ = guss('#7a7f83');
    b.nimm(kasten(2.9, 0.12, 1.9, 0.03), h, [0, 0.06, 0.1]);
    // Feldmagnete mit hohlen Polschuhen, rot ist Nord, grün ist Süd
    const pol = (s: number): P2[] => {
      const p: P2[] = [
        [s * 1.1, -0.42],
        [s * 1.1, 0.42],
      ];
      for (let i = 0; i <= 14; i++) {
        const a = (55 - i * (110 / 14)) * GRAD;
        p.push([s * 0.62 * Math.cos(a), 0.62 * Math.sin(a)]);
      }
      return s > 0 ? p.reverse() : p;
    };
    for (const s of [-1, 1]) {
      b.nimm(extr(pol(s), 0.72, { fase: 0.015 }), s < 0 ? nord() : sued(), [0, Y, -0.1]);
      b.nimm(kasten(0.2, 0.6, 0.6, 0.02), eisen_, [s * 1.0, 0.36, -0.1]);
    }
    for (const z of [-0.72, 0.42])
      b.nimm(
        extr(
          [
            [-0.2, 0],
            [0.2, 0],
            [0.1, Y - 0.1],
            [0.1, Y + 0.08],
            [-0.1, Y + 0.08],
            [-0.1, Y - 0.1],
          ],
          0.08,
          { fase: 0.01 },
        ),
        messing(),
        [0, 0.12, z],
      );
    // Bürsten am Kommutator, Zuleitungen zur Batterie
    for (const s of [-1, 1]) {
      b.nimm(kasten(0.2, 0.035, 0.1, 0.006), kupfer(), [s * 0.24, Y, 0.62])
        .nimm(
          rohr(
            [
              [s * 0.34, Y, 0.62],
              [s * 0.42, Y - 0.05, 0.62],
              [s * 0.42, 0.12, 0.62],
            ],
            0.018,
          ),
          messing(),
        )
        .nimm(zyl(0.05, 0.05, 0.06, 20), messing(), [s * 0.42, 0.15, 0.62]);
      b.nimm(
        rohr(
          [
            [s * 0.42, 0.15, 0.66],
            [s * 0.5, 0.05, 1.15],
            [s * 0.35, 0.05, 1.45],
            [s * 0.18, 0.3, 1.5],
          ],
          0.014,
        ),
        s < 0 ? lack('#a83a2a') : lack('#2a3f5c'),
      );
    }
    b.nimm(kasten(0.72, 0.34, 0.34, 0.03), lack('#3b4247'), [0, 0.17, 1.6])
      .nimm(zyl(0.04, 0.04, 0.05, 18), messing(), [-0.18, 0.36, 1.6])
      .nimm(zyl(0.04, 0.04, 0.05, 18), stahl(), [0.18, 0.36, 1.6]);
    g.add(b.fertig());
    const plus = schirm(0.5, 0.2, 260, { durchsichtig: true });
    plus.male((c, B, H) => {
      c.fillStyle = '#e4e8e5';
      schrift(c, H * 0.8, 600);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('+', B * 0.14, H / 2);
      c.fillText('−', B * 0.86, H / 2);
    });
    plus.mesh.position.set(0, 0.17, 1.772);
    g.add(plus.mesh);
    // Läufer: Eisenkern mit Wicklung, geteilter Ring, Schwungscheibe
    const laeufer = teil(
      g,
      (q) => {
        q.nimm(zyl(0.04, 0.04, 1.84, 18), stahl(), [0, 0, -0.1], [90, 0, 0]);
        const f: P2[] = [];
        for (const s of [1, -1]) {
          for (let i = 0; i <= 10; i++) {
            const a = (s > 0 ? 0 : Math.PI) + (-42 + i * 8.4) * GRAD;
            f.push([0.56 * Math.cos(a), 0.56 * Math.sin(a)]);
          }
          f.push([s * 0.36, s * 0.13], [-s * 0.36, s * 0.13]);
        }
        q.nimm(extr(f, 0.62, { fase: 0.008 }), eisen_, [0, 0, -0.1]);
        for (const s of [-1, 1])
          for (let l = 0; l < 2; l++)
            for (let i = 0; i < 6; i++) {
              const x = s * (0.1 + i * 0.047),
                y = 0.155 + l * 0.04;
              q.nimm(
                rohr(
                  [
                    [x, -y, -0.44 - l * 0.03],
                    [x, y, -0.44 - l * 0.03],
                    [x, y, 0.24 + l * 0.03],
                    [x, -y, 0.24 + l * 0.03],
                  ],
                  0.021,
                  { zu: true, spannung: 0.12, seg: 8 },
                ),
                kupfer(),
              );
            }
        for (const s of [0, 1])
          q.nimm(
            dreh(
              [
                [0.07, -0.1],
                [0.14, -0.1],
                [0.14, 0.1],
                [0.07, 0.1],
                [0.07, -0.1],
              ],
              30,
              { von: s * Math.PI + 0.16, bis: (s + 1) * Math.PI - 0.16, knick: 0.4 },
            ),
            kupfer(),
            [0, 0, 0.62],
            [90, 0, 0],
          );
        for (const s of [-1, 1])
          q.nimm(
            rohr(
              [
                [s * 0.1, 0.1, 0.27],
                [s * 0.05, s * 0.12, 0.4],
                [0, s * 0.13, 0.54],
              ],
              0.014,
            ),
            kupfer(),
          );
        q.nimm(
          dreh(
            [
              [0.05, -0.04],
              [0.42, -0.04],
              [0.42, 0.04],
              [0.05, 0.04],
            ],
            60,
            { knick: 0.4 },
          ),
          messing(),
          [0, 0, -0.92],
          [90, 0, 0],
        );
        q.nimm(kugel(0.045, [1, 1, 1], 18), lack('#a83a2a'), [0.34, 0, -0.87]);
      },
      [0, Y, 0],
    );
    let w = 0.5,
      v = 0,
      ziel = 3;
    const setze = (): void => void (laeufer.rotation.z = w);
    setze();
    return {
      gruppe: g,
      blick: [0.42, 0.42, 1],
      laeuft: true,
      takt: (dt) => {
        v += (ziel - v) * Math.min(1, dt * 1.6);
        w += dt * v;
        setze();
        return true;
      },
      regler: { name: 'Spannung', wert: 0.35, stelle: (s) => void (ziel = s * 9) },
      hinweis:
        'Der geteilte Kupferring vorn polt den Strom nach jeder halben Drehung um. Ohne ihn bliebe der Läufer stehen.',
    };
  },

  'analytical-engine': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      NX = 7,
      NZ = 2,
      NR = 14,
      X = (i: number): number => -1.5 + i * 0.36,
      Z = (k: number): number => -0.62 + k * 0.42,
      Y = (r: number): number => 0.42 + r * 0.128,
      z = zufall(21);
    // Der Speicher: Säulen aus Zahnrädern, jedes Rad eine Ziffer
    for (const y of [0.26, 2.3]) b.nimm(kasten(2.7, 0.07, 1.15, 0.012), m, [-0.42, y, -0.4]);
    for (const x of [-1.72, 0.88])
      for (const zz of [-0.92, 0.1])
        b.nimm(
          dreh(
            [
              [0.05, 0],
              [0.065, 0.05],
              [0.04, 0.12],
              [0.04, 2.1],
              [0.065, 2.2],
              [0.05, 2.3],
            ],
            20,
          ),
          guss('#33383c'),
          [x, 0.05, zz],
        );
    b.nimm(kasten(4.0, 0.1, 1.75, 0.03), holz('#5d4330', '#38281b'), [0.12, 0, -0.1]);
    for (let i = 0; i < NX; i++)
      for (let k = 0; k < NZ; k++) b.nimm(zyl(0.022, 0.022, 2.05, 12), stahl(), [X(i), 1.28, Z(k)]);
    // Das Rechenwerk daneben: Hebel, große Räder
    for (const [y, r, n] of [
      [0.55, 0.38, 38],
      [0.95, 0.24, 24],
      [1.35, 0.34, 34],
      [1.75, 0.2, 20],
    ] as const)
      b.nimm(
        extr(zahnrad(n, r, 0.03), 0.06, {
          loecher: Array.from({ length: 5 }, (_, i) =>
            kreis(r * 0.2, 20, r * 0.55 * Math.cos(i * 1.2566), r * 0.55 * Math.sin(i * 1.2566)),
          ),
        }),
        m,
        [1.45, y, -0.4],
        [90, 0, 0],
      );
    b.nimm(zyl(0.04, 0.04, 2.1, 16), stahl(), [1.45, 1.2, -0.4])
      .nimm(kasten(1.0, 0.07, 1.0, 0.012), m, [1.5, 2.3, -0.4])
      .nimm(kasten(1.0, 0.07, 1.0, 0.012), m, [1.5, 0.26, -0.4]);
    for (const x of [1.05, 1.95])
      for (const zz of [-0.85, 0.05]) b.nimm(zyl(0.035, 0.035, 2.05, 14), guss('#33383c'), [x, 1.28, zz]);
    g.add(b.fertig());
    const band = document.createElement('canvas');
    band.width = 640;
    band.height = 64;
    const c = band.getContext('2d')!;
    c.fillStyle = '#e8d9a8';
    c.fillRect(0, 0, 640, 64);
    c.fillStyle = '#20170c';
    schrift(c, 46, 600);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) c.fillText(String(i), i * 64 + 32, 34);
    const t = new THREE.CanvasTexture(band);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const N = NX * NZ * NR,
      ziff = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.133, 0.133, 0.062, 40, 1, true),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.35 }),
        N,
      ),
      rad = new THREE.InstancedMesh(extr(zahnrad(20, 0.15, 0.02), 0.03).rotateX(Math.PI / 2), m, N),
      o = new THREE.Object3D();
    for (const q of [ziff, rad]) {
      q.castShadow = q.receiveShadow = true;
      q.frustumCulled = false;
      g.add(q);
    }
    const wert = Array.from({ length: N }, () => Math.floor(z() * 10)),
      von = [...wert];
    // Lochkarten für Befehle und Zahlen, zu einer Kette genäht
    const NK = 9,
      karten = Array.from({ length: NK }, (_, i) => {
        const s = schirm(0.72, 0.3, 300, { grund: '#e0cfa2', rau: 0.85 }),
          zz = zufall(i + 40);
        s.male((q, B, H) => {
          q.fillStyle = '#e0cfa2';
          q.fillRect(0, 0, B, H);
          q.fillStyle = '#20262b';
          for (let x = 0; x < 9; x++)
            for (let y = 0; y < 3; y++)
              if (zz() < 0.45) {
                q.beginPath();
                q.arc(B * (0.1 + x * 0.1), H * (0.25 + y * 0.25), H * 0.075, 0, 7);
                q.fill();
              }
        });
        (s.mesh.material as THREE.Material).side = THREE.DoubleSide;
        s.mesh.castShadow = true;
        g.add(s.mesh);
        return s.mesh;
      });
    const prisma = teil(
      g,
      (q) =>
        void q
          .nimm(kasten(0.78, 0.26, 0.26, 0.01), holz('#c39a5f', '#8f6a38'))
          .nimm(zyl(0.025, 0.025, 1.05, 12), stahl(), [0, 0, 0], [0, 0, 90]),
      [1.45, 1.55, 0.5],
    );
    teil(g, (q) => {
      for (const x of [0.95, 1.95]) q.nimm(kasten(0.05, 1.6, 0.08, 0.01), m, [x, 0.85, 0.5]);
    });
    const D = 2.2;
    let schritt = -1;
    const setze = (tt: number): void => {
      const k = Math.floor(tt / D),
        p = tt / D - k,
        spalte = (k * 5) % (NX * NZ);
      if (k !== schritt) {
        schritt = k;
        const zz = zufall(k + 7);
        for (let r = 0; r < NR; r++) {
          const i = spalte * NR + r;
          von[i] = wert[i]!;
          wert[i] = Math.floor(zz() * 10);
        }
      }
      const q = klemme(p / 0.55, 0, 1),
        w = q * q * (3 - 2 * q);
      for (let i = 0; i < N; i++) {
        const s = Math.floor(i / NR),
          r = i % NR,
          aktiv = s === spalte,
          z0 = aktiv ? von[i]! + ((wert[i]! - von[i]! + 10) % 10) * w : wert[i]!;
        o.position.set(X(s % NX), Y(r), Z(Math.floor(s / NX)));
        o.rotation.set(0, -(z0 * 36 + 18) * GRAD, 0);
        o.updateMatrix();
        ziff.setMatrixAt(i, o.matrix);
        o.position.y -= 0.047;
        o.updateMatrix();
        rad.setMatrixAt(i, o.matrix);
      }
      ziff.instanceMatrix.needsUpdate = rad.instanceMatrix.needsUpdate = true;
      const dr = klemme((p - 0.7) / 0.3, 0, 1);
      prisma.rotation.x = ((k + dr) % 4) * (Math.PI / 2);
      karten.forEach((m2, i) => {
        const s = ((((i - k - dr) % NK) + NK) % NK) - 1,
          y = 1.55 - s * 0.32;
        if (s < 0) {
          m2.position.set(1.45, 1.55 + 0.14, 0.5 + 0.14 * (s + 0.5) * 2);
          m2.rotation.x = -1.4;
        } else {
          m2.position.set(1.45, Math.max(0.09, y), 0.645 + Math.max(0, 0.1 - y) * 0.75);
          m2.rotation.x = y < 0.1 ? -1.5 : 0;
        }
      });
    };
    setze(0.4);
    return {
      gruppe: g,
      blick: [0.22, 0.24, 1],
      laeuft: true,
      takt: (_d, tt) => (setze(tt), true),
      hinweis:
        'Links der Speicher, rechts Rechenwerk und Lochkarten. Freier Entwurf nach Babbages Beschreibungen: Die ganze Maschine wurde nie gebaut.',
    };
  },

  telegraf: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#6b3f26', '#3f2417'),
      m = messing();
    // Links die Taste, rechts der Schreiber; dazwischen nur ein Draht
    b.nimm(kasten(1.15, 0.09, 0.72, 0.03), h, [-1.25, 0.045, 0.3]);
    for (const s of [-1, 1]) b.nimm(kasten(0.07, 0.24, 0.05, 0.01), m, [-1.2, 0.2, 0.3 + s * 0.11]);
    b.nimm(zyl(0.045, 0.05, 0.05, 20), m, [-0.92, 0.115, 0.3]).nimm(
      zyl(0.02, 0.02, 0.06, 14),
      kupfer(),
      [-0.92, 0.16, 0.3],
    );
    for (const [x, z] of [
      [-1.7, 0.08],
      [-1.7, 0.52],
    ] as const)
      b.nimm(
        dreh(
          [
            [0.045, 0],
            [0.045, 0.05],
            [0.02, 0.07],
            [0.035, 0.11],
            [0, 0.12],
          ],
          18,
        ),
        m,
        [x, 0.09, z],
      );
    b.nimm(kasten(2.0, 0.09, 1.0, 0.03), h, [0.95, 0.045, 0.2]);
    for (const x of [0.38, 0.66]) {
      b.nimm(
        wickel([x, 0.14, 0], [x, 0.5, 0], 0.1, 16, 0.013),
        stoff('gewebe', { farbe: '#3f6b52', farbe2: '#2a4a38', skala: 6 }),
      )
        .nimm(zyl(0.09, 0.09, 0.36, 22), stoff('gewebe', { farbe: '#3f6b52', farbe2: '#2a4a38', skala: 6 }), [
          x,
          0.32,
          0,
        ])
        .nimm(zyl(0.05, 0.05, 0.06, 18), guss('#6b6f73'), [x, 0.53, 0]);
      for (const y of [0.13, 0.51]) b.nimm(zyl(0.13, 0.13, 0.02, 24), h, [x, y, 0]);
    }
    b.nimm(kasten(0.06, 0.62, 0.05, 0.01), m, [0.95, 0.4, -0.08]).nimm(
      kasten(0.06, 0.62, 0.05, 0.01),
      m,
      [0.95, 0.4, 0.08],
    );
    // Papierrolle und Führung
    for (const s of [-1, 1]) b.nimm(kasten(0.05, 1.15, 0.04, 0.01), m, [1.85, 0.62, s * 0.15]);
    b.nimm(zyl(0.12, 0.12, 0.2, 30), m, [1.36, 0.42, 0], [90, 0, 0]);
    b.nimm(kasten(0.5, 0.5, 0.05, 0.01), m, [1.36, 0.36, -0.15]);
    // Leitung über Isolatoren aus Glas
    for (const x of [-1.95, 1.95]) {
      b.nimm(
        rohr(
          [
            [x, 0, -0.95],
            [x, 2.15, -0.95],
          ],
          (t) => 0.06 - 0.015 * t,
        ),
        holz(),
      );
      b.nimm(kasten(0.5, 0.07, 0.08, 0.01), holz(), [x, 1.95, -0.95]);
      for (const s of [-1, 1])
        b.nimm(
          dreh(
            kurve(
              [
                [0.02, 0],
                [0.065, 0.01],
                [0.06, 0.06],
                [0.04, 0.08],
                [0.05, 0.12],
                [0.035, 0.16],
                [0, 0.17],
              ],
              24,
            ),
            26,
          ),
          klar('#7fc0a8', 0.72),
          [x + s * 0.18, 1.98, -0.95],
        );
    }
    b.nimm(
      rohr(
        Array.from({ length: 20 }, (_, i): V3 => {
          const t = i / 19;
          return [-1.77 + t * 3.54, 2.07 - 0.32 * 4 * t * (1 - t) * 0.8, -0.95];
        }),
        0.011,
      ),
      kupfer(),
    );
    b.nimm(
      rohr(
        [
          [-1.77, 2.07, -0.95],
          [-1.85, 1.3, -0.6],
          [-1.78, 0.2, 0.0],
          [-1.7, 0.17, 0.08],
        ],
        0.011,
      ),
      kupfer(),
    ).nimm(
      rohr(
        [
          [1.77, 2.07, -0.95],
          [1.4, 1.2, -0.75],
          [0.3, 0.6, -0.4],
          [0.3, 0.2, -0.08],
          [0.34, 0.16, -0.05],
        ],
        0.011,
      ),
      kupfer(),
    );
    b.nimm(
      kasten(4.3, 0.05, 2.0, 0.02),
      stoff('dielen', { farbe: '#80684a', farbe2: '#574430' }),
      [0, -0.025, -0.25],
    );
    g.add(b.fertig());
    const taste = teil(
      g,
      (q) =>
        void q
          .nimm(kasten(0.72, 0.045, 0.06, 0.012), m, [0.06, 0, 0])
          .nimm(zyl(0.022, 0.022, 0.3, 14), stahl(), [0, 0, 0], [90, 0, 0])
          .nimm(
            dreh(
              [
                [0.03, 0],
                [0.05, 0.02],
                [0.03, 0.05],
                [0.1, 0.09],
                [0.1, 0.12],
                [0, 0.13],
              ],
              28,
            ),
            stoff('glatt', { farbe: '#1c1a19', rau: 0.25 }),
            [0.39, 0.015, 0],
          ),
      [-1.2, 0.26, 0.3],
    );
    const anker = teil(
      g,
      (q) =>
        void q
          .nimm(kasten(1.1, 0.04, 0.09, 0.01), m, [-0.02, 0, 0])
          .nimm(kasten(0.42, 0.05, 0.16, 0.01), guss('#6b6f73'), [-0.43, -0.03, 0])
          .nimm(zyl(0.02, 0.02, 0.26, 12), stahl(), [0, 0, 0], [90, 0, 0])
          .nimm(
            rohr(
              [
                [0.5, 0, 0],
                [0.52, -0.06, 0],
              ],
              0.012,
            ),
            stahl(),
          ),
      [0.95, 0.64, 0],
    );
    const rolle = teil(
      g,
      (q) => {
        q.nimm(
          dreh(
            [
              [0.08, -0.1],
              [0.36, -0.1],
              [0.36, 0.1],
              [0.08, 0.1],
              [0.08, -0.1],
            ],
            60,
            { knick: 0.4 },
          ),
          stoff('papier', { farbe: '#e9dfc4', farbe2: '#cdbf98' }),
          [0, 0, 0],
          [90, 0, 0],
        ).nimm(zyl(0.09, 0.09, 0.24, 24), h, [0, 0, 0], [90, 0, 0]);
        for (let i = 0; i < 3; i++) q.nimm(kasten(0.3, 0.03, 0.02, 0.005), h, [0, 0, 0.112], [0, 0, i * 60]);
      },
      [1.85, 1.12, 0],
    );
    // Der Streifen: von der Rolle über den Tisch nach vorn
    const BR = 0.1,
      streifen = document.createElement('canvas');
    streifen.width = 2000;
    streifen.height = 78;
    const c = streifen.getContext('2d')!,
      tex_ = new THREE.CanvasTexture(streifen);
    tex_.colorSpace = THREE.SRGBColorSpace;
    tex_.anisotropy = 8;
    const weg = new THREE.CatmullRomCurve3(
        [
          [1.49, 1.1, 0],
          [1.5, 0.75, 0],
          [1.42, 0.555, 0],
          [1.3, 0.55, 0],
          [1.08, 0.45, 0.05],
          [0.7, 0.12, 0.42],
          [0.2, 0.11, 0.62],
          [-0.45, 0.025, 0.85],
          [-1.0, 0.02, 0.86],
        ].map((p) => new THREE.Vector3(...(p as V3))),
      ),
      NW = 80,
      geo = new THREE.BufferGeometry(),
      po: number[] = [],
      uv: number[] = [],
      ix: number[] = [];
    for (let i = 0; i <= NW; i++) {
      const p = weg.getPointAt(i / NW),
        ta = weg.getTangentAt(i / NW),
        q = klemme((i / NW - 0.3) / 0.25, 0, 1),
        s = new THREE.Vector3(-ta.z * 1, 0, ta.x)
          .normalize()
          .multiplyScalar(-1)
          .lerp(new THREE.Vector3(0, 0, 1), 1 - q)
          .normalize()
          .multiplyScalar(BR);
      po.push(p.x + s.x, p.y, p.z + s.z, p.x - s.x, p.y, p.z - s.z);
      uv.push(1 - i / NW, 0, 1 - i / NW, 1);
      if (i < NW) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(po, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    const papier = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex_, roughness: 0.9, side: THREE.DoubleSide }),
    );
    papier.castShadow = true;
    g.add(papier);
    // Internationaler Morsecode, eine Einheit je Punkt
    const CODE: Record<string, string> = {
        S: '...',
        I: '..',
        L: '.-..',
        Z: '--..',
        U: '..-',
        M: '--',
        T: '-',
        E: '.',
        N: '-.',
      },
      WORT = 'STEIN SILIZIUM ',
      takte: { an: number; ab: number; z: string; neu: boolean }[] = [];
    let e = 0;
    for (const z of WORT) {
      if (z === ' ') {
        e += 4;
        continue;
      }
      [...CODE[z]!].forEach((x, i) => {
        const l = x === '-' ? 3 : 1;
        takte.push({ an: e, ab: e + l, z, neu: i === 0 });
        e += l + 1;
      });
      e += 2;
    }
    const GESAMT = e + 3,
      V = 7,
      SICHT = 74;
    let seit = 1;
    const setze = (t: number, dt: number): void => {
      const jetzt = (t * V) % GESAMT,
        an = takte.some((q) => jetzt >= q.an && jetzt < q.ab) ? 1 : 0;
      taste.rotation.z += ((an ? -0.085 : 0.03) - taste.rotation.z) * Math.min(1, dt * 40);
      anker.rotation.z += ((an ? 0.05 : -0.045) - anker.rotation.z) * Math.min(1, dt * 40);
      rolle.rotation.z = -t * 0.35;
      seit += dt;
      if (seit < 0.045) return;
      seit = 0;
      c.fillStyle = '#ece2c7';
      c.fillRect(0, 0, 2000, 78);
      c.fillStyle = '#1d1712';
      schrift(c, 32, 600);
      // Schreibstelle bei etwa einem Viertel des Weges; von dort wandert die Schrift nach vorn
      const x0 = 2000 * 0.74,
        px = x0 / SICHT;
      for (const r of [0, -1])
        for (const q of takte) {
          const a = q.an + r * GESAMT,
            z = Math.min(q.ab + r * GESAMT, jetzt),
            xa = x0 - (jetzt - a) * px,
            xb = x0 - (jetzt - z) * px;
          if (a > jetzt || xb < 0) continue;
          c.fillRect(xa, 16, Math.max(4, xb - xa), 13);
          if (q.neu) c.fillText(q.z, xa, 66);
        }
      tex_.needsUpdate = true;
    };
    setze(6.5, 1);
    return {
      gruppe: g,
      blick: [0.04, 0.5, 1],
      laeuft: true,
      takt: (dt, t) => (setze(t + 5.5, dt), true),
      hinweis:
        'Der Streifen zeigt den internationalen Morsecode. Morse und Vail benutzten zuerst etwas andere Zeichen.',
    };
  },

  narkose: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      blatt = stoff('laub', { farbe: '#5f7f45', farbe2: '#3d5a2c', doppelseitig: true });
    // Mortons Inhalator von 1846: Glaskugel, Schwamm mit Äther, Mundstück mit Ventil
    b.nimm(
      dreh(
        kurve(
          [
            [0.09, -0.47],
            [0.1, -0.38],
            [0.2, -0.33],
            [0.36, -0.14],
            [0.38, 0.02],
            [0.33, 0.2],
            [0.18, 0.34],
            [0.11, 0.4],
            [0.11, 0.5],
            [0.13, 0.51],
          ],
          50,
        ),
        54,
      ),
      klar('#d5e6e4', 0.32),
      [-0.75, 0.62, 0.05],
      [0, 0, -78],
    );
    b.nimm(
      verforme(unruhe(kugel(0.25, [1.1, 0.75, 0.95], 34), 0.06, 7), (v) => {
        const l = 1 + 0.05 * Math.sin(v.x * 60) * Math.sin(v.y * 55) * Math.sin(v.z * 58);
        v.multiplyScalar(l);
      }),
      stoff('stein', { farbe: '#d5b268', farbe2: '#a5803f', relief: 1.6, skala: 2.2 }),
      [-0.78, 0.55, 0.05],
    );
    b.nimm(
      dreh(
        [
          [0.1, 0],
          [0.14, 0],
          [0.14, 0.06],
          [0.1, 0.08],
          [0.07, 0.12],
          [0.07, 0.4],
          [0.1, 0.42],
          [0.1, 0.5],
          [0.06, 0.52],
        ],
        34,
      ),
      m,
      [-0.28, 0.72, 0.05],
      [0, 0, -78],
    )
      .nimm(zyl(0.055, 0.055, 0.12, 20), m, [-0.0, 0.88, 0.05])
      .nimm(ring(0.045, 0.012, 24, 8), m, [0, 0.97, 0.05]);
    b.nimm(
      dreh(
        kurve(
          [
            [0.05, 0],
            [0.09, 0.05],
            [0.16, 0.11],
            [0.17, 0.14],
            [0.06, 0.12],
          ],
          24,
        ),
        34,
      ),
      stoff('glatt', { farbe: '#3a2a20', rau: 0.3 }),
      [0.2, 0.83, 0.05],
      [0, 0, -78],
    );
    b.nimm(
      dreh(
        [
          [0.09, 0],
          [0.1, 0.05],
          [0.06, 0.1],
          [0, 0.1],
        ],
        24,
      ),
      stoff('rinde', { farbe: '#b98f5c', farbe2: '#8a6438', relief: 0.4 }),
      [-1.2, 0.525, 0.05],
      [0, 0, 102],
    );
    b.nimm(kasten(0.95, 0.07, 0.6, 0.02), holz('#5d4330', '#38281b'), [-0.75, 0.035, 0.05]);
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [-0.75 + s * 0.24, 0.05, 0.05],
            [-0.75 + s * 0.24, 0.2, 0.05],
            [-0.75 + s * 0.17, 0.31, 0.05],
          ],
          0.022,
        ),
        m,
      );
    // Vorratsflasche
    b.nimm(
      gefaess(
        kurve(
          [
            [0, 0.02],
            [0.2, 0],
            [0.24, 0.05],
            [0.24, 0.55],
            [0.17, 0.68],
            [0.085, 0.72],
            [0.085, 0.84],
            [0.11, 0.86],
          ],
          40,
        ),
        0.018,
        44,
      ),
      klar('#cfe0dc', 0.32),
      [0.72, 0, -0.5],
    ).nimm(
      zyl(0.215, 0.215, 0.34, 40),
      stoff('glas', { farbe: '#e6efe9', deckkraft: 0.3 }),
      [0.72, 0.2, -0.5],
    );
    b.nimm(
      dreh(
        [
          [0.07, 0.78],
          [0.08, 0.87],
          [0.05, 0.9],
          [0.11, 0.96],
          [0.11, 1.02],
          [0, 1.05],
        ],
        28,
      ),
      klar('#dfeeea', 0.6),
      [0.72, 0, -0.5],
    );
    g.add(b.fertig());
    const etikett = bildflaeche(
      0.37,
      0.27,
      420,
      (c, B, H) => {
        altern(c, B, H, 4, 0.8);
        c.strokeStyle = c.fillStyle = '#2a1f14';
        c.lineWidth = 6;
        c.strokeRect(14, 14, B - 28, H - 28);
        c.font = `600 ${H * 0.27}px 'Literata Variable', serif`;
        c.textAlign = 'center';
        c.fillText('ÆTHER', B / 2, H * 0.48);
        c.font = `italic 400 ${H * 0.16}px 'Literata Variable', serif`;
        c.fillText('sulfuricus', B / 2, H * 0.74);
      },
      (u, v) => {
        const a = 1.5708 + (0.5 - u) * 1.5;
        return [0.244 * Math.cos(a), 0.17 + v * 0.27, 0.244 * Math.sin(a)];
      },
      { nu: 30, nv: 2 },
    );
    etikett.position.set(0.72, 0, -0.5);
    g.add(etikett);
    // Japan 1804: Hanaokas Trank mit Stechapfel
    const d = new Bau();
    d.nimm(
      gefaess(
        kurve(
          [
            [0, 0],
            [0.14, 0],
            [0.15, 0.04],
            [0.3, 0.14],
            [0.36, 0.26],
          ],
          30,
        ),
        0.02,
        50,
      ),
      stoff('ton', { farbe: '#4b5a50', farbe2: '#2e3a34', p: [0.2, 0, 0, 0] }),
      [0.62, 0, 0.72],
    ).nimm(zyl(0.28, 0.24, 0.02, 40), stoff('glatt', { farbe: '#4a2f1c', rau: 0.12 }), [0.62, 0.17, 0.72]);
    const bluete = (p: V3, rot: V3, s: number): void =>
      void d
        .teil(
          'b',
          (q) => {
            q.nimm(
              tuch(
                1,
                1,
                (u, v) => {
                  const a = u * 6.2832,
                    zi = 1 + 0.16 * Math.max(0, Math.cos(a * 5)) ** 6 * v ** 6,
                    r = (0.05 + 0.06 * v + 0.26 * v ** 4) * zi;
                  return [r * Math.cos(a), 0.16 + v * 0.74 - 0.1 * v ** 8, r * Math.sin(a)];
                },
                100,
                26,
              ),
              stoff('glatt', { farbe: '#f0ede2', rau: 0.7, doppelseitig: true }),
            );
            q.nimm(
              dreh(
                kurve(
                  [
                    [0.02, -0.05],
                    [0.06, 0.02],
                    [0.065, 0.3],
                    [0.05, 0.36],
                  ],
                  20,
                ),
                20,
              ),
              blatt,
            );
            q.nimm(
              rohr(
                [
                  [0, -0.03, 0],
                  [-0.05, -0.2, 0.02],
                  [-0.02, -0.42, 0.05],
                ],
                0.022,
              ),
              stoff('glatt', { farbe: '#5a6f3c' }),
            );
            for (let i = 0; i < 5; i++)
              q.nimm(
                rohr(
                  [
                    [0, 0.4, 0],
                    [0.04 * Math.cos(i * 1.257), 0.72, 0.04 * Math.sin(i * 1.257)],
                  ],
                  0.006,
                ),
                stoff('glatt', { farbe: '#e5d9a4' }),
              );
          },
          p,
          rot,
        )
        .scale.setScalar(s);
    bluete([1.5, 0.3, 0.55], [62, 20, -40], 0.9);
    bluete([1.62, 0.22, -0.05], [78, 60, -20], 0.7);
    for (const [p, r, s] of [
      [[1.35, 0.03, 0.95], 30, 1],
      [[1.75, 0.04, 0.4], -60, 0.85],
      [[1.1, 0.03, 0.25], 100, 0.7],
    ] as const)
      d.nimm(
        tuch(
          1,
          1,
          (u, v) => {
            const br =
              0.24 * Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.05)) * (1 + 0.22 * Math.cos(u * 22));
            return [(u - 0.5) * 0.85, 0.05 * Math.sin(u * 3) + 0.04 * Math.abs(v - 0.5), (v - 0.5) * 2 * br];
          },
          40,
          10,
        ),
        blatt,
        p as V3,
        [0, r, 0],
        s,
      );
    d.nimm(kugel(0.13, [1, 1.2, 1], 24), stoff('glatt', { farbe: '#6d8a4a', rau: 0.7 }), [1.12, 0.15, 0.98]);
    for (let i = 0; i < 46; i++) {
      const y = 1 - (2 * (i + 0.5)) / 46,
        r = Math.sqrt(1 - y * y),
        a = i * 2.4;
      d.nimm(
        rohr(
          [
            [1.12 + 0.12 * r * Math.cos(a), 0.15 + 0.145 * y, 0.98 + 0.12 * r * Math.sin(a)],
            [1.12 + 0.19 * r * Math.cos(a), 0.15 + 0.22 * y, 0.98 + 0.19 * r * Math.sin(a)],
          ],
          (t) => 0.012 * (1 - t) + 0.001,
          { seg: 5, stuecke: 1 },
        ),
        stoff('glatt', { farbe: '#8aa35e', rau: 0.7 }),
      );
    }
    g.add(d.fertig());
    return {
      gruppe: g,
      blick: [0.05, 0.42, 1],
      hinweis:
        'Links der Äther-Inhalator nach Morton, 1846. Rechts Schale und Stechapfel für den Schlaftrank, mit dem Hanaoka Seishū schon 1804 in Japan operierte.',
    };
  },

  naehmaschine: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      sw = stoff('glatt', { farbe: '#1b1d1f', rau: 0.22 }),
      st = stahl(),
      m = messing();
    b.nimm(kasten(2.7, 0.16, 1.15, 0.03), holz('#7a4a2c', '#4a2b19'), [0, 0.08, 0]);
    b.nimm(extr(rundeck(2.35, 0.86, 0.1), 0.08, { fase: 0.015 }), sw, [0, 0.2, 0], [-90, 0, 0]);
    // Körper aus einem Guss: Säule rechts, Arm nach links, Kopf mit Nadelstange
    b.nimm(
      extr(
        [
          [0.98, 0.0],
          [0.98, 0.3],
          [0.88, 0.62],
          [0.9, 1.05],
          [0.78, 1.22],
          [0.45, 1.27],
          [-0.62, 1.2],
          [-0.84, 1.2],
          [-0.9, 1.12],
          [-0.9, 0.62],
          [-0.84, 0.56],
          [-0.66, 0.56],
          [-0.6, 0.62],
          [-0.58, 0.92],
          [-0.3, 0.98],
          [0.35, 1.0],
          [0.52, 0.9],
          [0.56, 0.62],
          [0.46, 0.3],
          [0.42, 0.0],
        ],
        0.3,
        { fase: 0.05 },
      ),
      sw,
      [0, 0.23, 0],
    );
    const zier: Maler = (c, B, H) => {
      c.strokeStyle = c.fillStyle = '#cfa24a';
      c.lineCap = 'round';
      for (const s of [1, -1])
        for (let i = 0; i < 4; i++) {
          c.save();
          c.translate(B * (0.14 + i * 0.24), H / 2);
          c.scale(1, s);
          c.lineWidth = H * 0.045;
          c.beginPath();
          c.moveTo(-B * 0.1, 0);
          c.bezierCurveTo(-B * 0.05, -H * 0.5, B * 0.06, -H * 0.45, B * 0.05, -H * 0.12);
          c.bezierCurveTo(B * 0.04, H * 0.02, -B * 0.005, -H * 0.03, B * 0.005, -H * 0.16);
          c.stroke();
          c.beginPath();
          c.arc(B * 0.1, -H * 0.2, H * 0.05, 0, 7);
          c.fill();
          c.restore();
        }
      c.lineWidth = H * 0.02;
      for (const y of [0.04, 0.96]) {
        c.beginPath();
        c.moveTo(0, H * y);
        c.lineTo(B, H * y);
        c.stroke();
      }
    };
    g.add(b.fertig());
    for (const [br, ho, x, y, z, lieg] of [
      [1.05, 0.17, -0.08, 1.335, 0.154, 0],
      [1.3, 0.2, -0.1, 0.243, 0.29, 1],
    ] as const) {
      const s = schirm(br, ho, 900, { durchsichtig: true, metall: 0.5, rau: 0.35 });
      s.male(zier);
      if (lieg) liegend(s.mesh, [x, y, z]);
      else s.mesh.position.set(x, y, z);
      g.add(s.mesh);
    }
    const p = new Bau();
    p.nimm(zyl(0.012, 0.012, 0.32, 10), st, [0.35, 1.62, -0.05])
      .nimm(
        dreh(
          [
            [0.02, 0],
            [0.09, 0],
            [0.09, 0.025],
            [0.045, 0.04],
            [0.06, 0.13],
            [0.045, 0.23],
            [0.09, 0.245],
            [0.09, 0.27],
            [0.02, 0.27],
          ],
          26,
        ),
        holz(),
        [0.35, 1.5, -0.05],
      )
      .nimm(
        dreh(
          kurve(
            [
              [0.05, 0.05],
              [0.085, 0.09],
              [0.088, 0.18],
              [0.05, 0.23],
            ],
            14,
          ),
          26,
        ),
        stoff('gewebe', { farbe: '#b3402e', farbe2: '#8a2f22', skala: 8 }),
        [0.35, 1.5, -0.05],
      );
    p.nimm(zyl(0.1, 0.1, 0.03, 26), m, [-0.76, 0.98, 0.17], [90, 0, 0])
      .nimm(kasten(0.34, 0.012, 0.34, 0.004), st, [-0.74, 0.245, 0])
      .nimm(zyl(0.03, 0.03, 0.36, 14), st, [-0.66, 0.72, -0.05]);
    p.nimm(
      extr(
        [
          [-0.1, 0],
          [0.05, 0],
          [0.09, 0.04],
          [0.02, 0.05],
          [0.0, 0.2],
          [-0.03, 0.2],
          [-0.03, 0.04],
          [-0.1, 0.03],
        ],
        0.07,
        { fase: 0.006 },
      ),
      st,
      [-0.68, 0.268, 0.0],
    );
    p.nimm(
      rohr(
        [
          [0.35, 1.68, 0.03],
          [-0.3, 1.55, 0.05],
          [-0.7, 1.5, 0.12],
          [-0.76, 1.0, 0.2],
          [-0.8, 1.2, 0.18],
        ],
        0.005,
      ),
      lack('#b3402e'),
    );
    g.add(p.fertig());
    const rad = teil(
      g,
      (q) => {
        q.nimm(ring(0.36, 0.045, 60, 14), sw, [0, 0, 0], [0, 90, 0]).nimm(
          zyl(0.09, 0.09, 0.14, 26),
          m,
          [0, 0, 0],
          [0, 0, 90],
        );
        for (let i = 0; i < 5; i++)
          q.nimm(
            rohr(
              [
                [0, 0, 0],
                [0.02, 0.2 * Math.cos(i * 1.2566 + 0.2), 0.2 * Math.sin(i * 1.2566 + 0.2)],
                [0, 0.35 * Math.cos(i * 1.2566), 0.35 * Math.sin(i * 1.2566)],
              ],
              0.024,
            ),
            sw,
          );
        q.nimm(zyl(0.035, 0.03, 0.18, 16), holz(), [0.12, 0.3, 0], [0, 0, 90]);
      },
      [1.16, 1.22, 0],
    );
    const stange = teil(
        g,
        (q) =>
          void q
            .nimm(zyl(0.028, 0.028, 0.85, 16), st, [0, 0.42, 0])
            .nimm(zyl(0.04, 0.04, 0.08, 16), m, [0, 0.02, 0])
            .nimm(
              dreh(
                [
                  [0, -0.32],
                  [0.008, -0.24],
                  [0.011, 0],
                ],
                12,
              ),
              st,
            ),
        [-0.78, 0.62, 0],
      ),
      hebel = teil(
        g,
        (q) =>
          void q.nimm(
            rohr(
              [
                [0, 0, 0],
                [-0.1, 0.02, 0.02],
                [-0.14, 0.06, 0.03],
              ],
              0.014,
            ),
            st,
          ),
        [-0.72, 1.12, 0.17],
      );
    const stoff_ = schirm(1.5, 0.72, 900, { grund: '#c9b98f', rau: 0.95 });
    liegend(stoff_.mesh, [-0.55, 0.262, 0.06]);
    stoff_.mesh.castShadow = stoff_.mesh.receiveShadow = true;
    g.add(stoff_.mesh);
    // Vergrößerter Schnitt durch die Naht: Ober- und Unterfaden verschlingen sich im Stoff
    const n = new Bau(),
      SX = (i: number): number => -1.05 + i * 0.35;
    for (const [y, f] of [
      [0.255, '#c9b98f'],
      [0.145, '#b5a47a'],
    ] as const)
      n.nimm(
        kasten(2.55, 0.105, 0.5, 0.02),
        stoff('gewebe', { farbe: f, farbe2: '#94845c', skala: 2.4, relief: 0.6 }),
        [0, y, -0.27],
      );
    const oben: V3[] = [],
      unten: V3[] = [];
    for (let i = 0; i < 7; i++) {
      const x = SX(i);
      oben.push(
        [x - 0.12, 0.345, 0.03],
        [x - 0.035, 0.32, 0.03],
        [x - 0.028, 0.19, 0.02],
        [x, 0.162, 0.045],
        [x + 0.028, 0.19, 0.06],
        [x + 0.035, 0.32, 0.03],
      );
      unten.push(
        [x - 0.12, 0.055, 0.03],
        [x - 0.035, 0.08, 0.03],
        [x - 0.028, 0.205, 0.06],
        [x, 0.235, 0.035],
        [x + 0.028, 0.205, 0.02],
        [x + 0.035, 0.08, 0.03],
      );
    }
    n.nimm(
      rohr([[-1.35, 0.35, 0.03], ...oben, [1.35, 0.35, 0.03]], 0.021, { seg: 10, stuecke: 400 }),
      lack('#b3402e'),
    ).nimm(
      rohr([[-1.35, 0.05, 0.03], ...unten, [1.35, 0.05, 0.03]], 0.021, { seg: 10, stuecke: 400 }),
      lack('#3f6f93'),
    );
    const naht = n.fertig();
    naht.position.set(0, 0, 1.25);
    naht.rotation.x = -0.25;
    g.add(naht);
    let letzte = -1;
    const setze = (t: number): void => {
      const w = t * 5,
        k = Math.floor(w / 6.2832);
      rad.rotation.x = w;
      stange.position.y = 0.66 + 0.13 * Math.cos(w);
      hebel.rotation.z = 0.3 * Math.sin(w + 0.8);
      const q = klemme((((w / 6.2832) % 1) - 0.75) / 0.2, 0, 1) + k;
      if (Math.abs(q - letzte) < 0.02) return;
      letzte = q;
      stoff_.male((c, B, H) => {
        c.fillStyle = '#c9b98f';
        c.fillRect(0, 0, B, H);
        c.strokeStyle = 'rgba(120,100,60,.35)';
        c.lineWidth = 1;
        for (let i = 0; i < 60; i++) {
          c.beginPath();
          c.moveTo(((((i - q * 1.2) % 60) + 60) % 60) * (B / 60), 0);
          c.lineTo(((((i - q * 1.2) % 60) + 60) % 60) * (B / 60), H);
          c.stroke();
        }
        const x0 = B * 0.345,
          d = B * 0.03;
        c.strokeStyle = '#b3402e';
        c.lineWidth = 7;
        c.lineCap = 'round';
        for (let i = 0; i < 14; i++) {
          const x = x0 - (i + (q % 1)) * d;
          if (x < 0) break;
          c.beginPath();
          c.moveTo(x - d * 0.36, H * 0.585);
          c.lineTo(x + d * 0.25, H * 0.585);
          c.stroke();
        }
      });
    };
    setze(1);
    return {
      gruppe: g,
      blick: [-0.12, 0.36, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      hinweis:
        'Vorn die Naht im Schnitt, stark vergrößert: Der rote Oberfaden und der blaue Unterfaden verschlingen sich mitten im Stoff.',
    };
  },
  meter: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      L = 3,
      H = 0.115,
      YB = 0.36,
      Z = 0.62,
      platin = stoff('glatt', { farbe: '#d3d5d3', rau: 0.27, metall: 0.62 }),
      dunkel = holz('#3b3a3c', '#29282a');
    b.nimm(kasten(4.1, 0.1, 2.5, 0.02), dunkel, [0, 0.05, 0]);
    // Stab mit x-förmigem Querschnitt auf zwei Rollen; die Striche sitzen auf dem Steg in der Mitte
    const k = 0.034,
      f = 0.026,
      viertel: P2[] = [
        [f, 0],
        [H - k, H],
        [H, H],
        [H, H - k],
        [k * 1.5, 0],
      ],
      form: P2[] = [
        ...viertel,
        ...viertel.map(([x, y]): P2 => [x, -y]).reverse(),
        ...viertel.map(([x, y]): P2 => [-x, -y]),
        ...viertel.map(([x, y]): P2 => [-x, y]).reverse(),
      ].filter(([x, y], i, l) => {
        const v = l[(i + l.length - 1) % l.length]!;
        return Math.hypot(x - v[0], y - v[1]) > 1e-4;
      });
    for (const x of [-0.571, 0.571])
      b.nimm(zyl(0.04, 0.04, 0.36, 24), messing(), [(x * L) / 2, YB - H - 0.04, Z], [90, 0, 0]).nimm(
        kasten(0.14, 0.105, 0.42, 0.012),
        guss('#4a4f52'),
        [(x * L) / 2, 0.152, Z],
      );
    // 1799 war der Meter ein flacher Stab von genau dieser Länge, 1889 der Abstand zweier Striche auf einem längeren
    const flach = teil(g, (q) => void q.nimm(kasten(L, 0.016, 0.1, 0.003), platin, [0, YB - H + 0.008, Z])),
      xstab = teil(g, (q) => {
        q.nimm(extr(form, L * 1.03, { fase: 0.004 }), platin, [0, YB, Z], [0, 90, 0]);
        for (const s of [-1, 1])
          q.nimm(kasten(0.012, 0.012, 0.075, 0), matt('#1d1f21'), [(s * L) / 2, YB + 0.002, Z]);
      });
    // Lampe mit Krypton und die Halterung der Erdkugel
    b.nimm(zyl(0.24, 0.26, 0.07, 40), guss('#4a4f52'), [1.05, 0.135, -0.5]).nimm(
      stab([1.05, 0.15, -0.5], [1.05, 0.62, -0.5], 0.02, 12),
      messing(),
    );
    for (const y of [0.62, 1.32]) b.nimm(zyl(0.085, 0.085, 0.1, 30), messing(), [1.05, y, -0.5]);
    b.nimm(zyl(0.3, 0.33, 0.07, 50), dunkel, [-1.0, 0.135, -0.5]).nimm(
      stab([-1.0, 0.15, -0.5], [-1.0, 0.5, -0.5], 0.03, 14),
      messing(),
    );
    g.add(b.fertig());
    const R = 0.72,
      LON = 24,
      kugelE = erdkugel(R, LON),
      ort = new THREE.Group();
    ort.position.set(-1.0, 0.45 + R, -0.5);
    ort.add(kugelE);
    g.add(ort);
    // Der Weg vom Pol zum Äquator durch Paris; dicker das Stück, das wirklich vermessen wurde
    const bogenstueck = (von: number, bis: number, r: number, m: THREE.Material): THREE.Mesh => {
      const o = new THREE.Mesh(
        rohr(
          Array.from({ length: 25 }, (_, i) => kugelort(R * 1.008, von + ((bis - von) * i) / 24, 2.34, LON)),
          r,
          { seg: 10, stuecke: 60 },
        ),
        m,
      );
      ort.add(o);
      return o;
    };
    const viertelbogen = bogenstueck(90, 0, 0.011, lack('#efe8d6', 0.4)),
      gemessen = bogenstueck(51.03, 41.38, 0.021, lack('#c0452f', 0.4));
    const roehre = new THREE.Mesh(
      zyl(0.055, 0.055, 0.6, 30),
      new THREE.MeshStandardMaterial({
        color: '#8f8a84',
        emissive: '#ff6a24',
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.72,
        roughness: 0.15,
      }),
    );
    roehre.position.set(1.05, 0.97, -0.5);
    g.add(roehre);
    // Zwei Messmikroskope über den Strichen
    const mikroskope = teil(g, (q) => {
      for (const s of [-1, 1])
        q.nimm(zyl(0.045, 0.045, 0.34, 26), messing(), [(s * L) / 2, YB + 0.42, Z])
          .nimm(zyl(0.022, 0.035, 0.12, 22), messing(), [(s * L) / 2, YB + 0.2, Z])
          .nimm(zyl(0.055, 0.045, 0.05, 26), schwarz(), [(s * L) / 2, YB + 0.61, Z])
          .nimm(
            rohr(
              [
                [(s * L) / 2, YB + 0.42, Z - 0.04],
                [(s * L) / 2, YB + 0.42, Z - 0.34],
                [(s * L) / 2, YB + 0.2, Z - 0.4],
                [(s * L) / 2, 0.1, Z - 0.4],
              ],
              0.02,
              { seg: 10 },
            ),
            guss('#4a4f52'),
          );
    });
    // Welle und Lichtblitz laufen von Strich zu Strich
    const N = 760,
      licht = new THREE.MeshBasicMaterial({ color: '#ff8a3a' }),
      perlen = new Schwarm(g, N, 0.0135, licht, [0, YB, Z]),
      text = bildtext(g),
      tafel_ = anzeige(g, 1.28, 0.62, 900, [1.18, 1.95, -0.95], -8);
    const TAFEL: [string, string][] = [
      ['1 : 10 000 000', 'des Weges vom Pol zum Äquator'],
      ['zwei Striche', 'auf Platin und Iridium'],
      ['1 650 763,73', 'Wellen aus Krypton 86'],
      ['1 / 299 792 458', 'Sekunde Lichtweg'],
    ];
    const T = [
      '1799: ein Zehnmillionstel des Weges vom Pol zum Äquator, übertragen auf Platin',
      '1889: Der Meter liegt in Paris, als Abstand zweier Striche',
      '1960: Der Meter ist eine Zahl von Lichtwellen',
      '1983: Der Meter ist die Strecke, die Licht in 3,3 Milliardstelsekunden schafft',
    ];
    let nr = 0;
    const laufe = (t: number): void => {
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        if (nr === 2)
          perlen.setze(i, [(u - 0.5) * L, YB + 0.33 + 0.1 * Math.sin(u * 2 * Math.PI * 26 - t * 5), Z]);
        else if (nr === 3) {
          const kopf = ((t * 0.55) % 1.25) * 1.02,
            w = kopf - i * 0.0009;
          perlen.setze(
            i,
            i < 160 && w > 0 && w < 1 ? [(w - 0.5) * L, YB + 0.3, Z] : null,
            1.9 * (1 - i / 160) ** 1.4,
          );
        } else perlen.setze(i, null);
      }
    };
    const stelle = (s: number): void => {
      nr = Math.round(s * 3);
      viertelbogen.visible = gemessen.visible = nr === 0;
      mikroskope.visible = nr === 1;
      flach.visible = nr === 0;
      xstab.visible = nr > 0;
      const rm = roehre.material as THREE.MeshStandardMaterial;
      rm.emissiveIntensity = nr === 2 ? 0.5 : 0;
      rm.color.set(nr === 2 ? '#ff9a5c' : '#8f8a84');
      licht.color.set(nr === 2 ? '#ff8a3a' : '#f3f5f3');
      tafel_((c, B, h) => {
        c.fillStyle = '#efe8d6';
        c.fillRect(0, 0, B, h);
        c.fillStyle = '#2a2219';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, h * 0.25, 700);
        c.fillText(TAFEL[nr]![0], B / 2, h * 0.4);
        schrift(c, h * 0.108, 600);
        c.fillText(TAFEL[nr]![1], B / 2, h * 0.7);
      });
      text(T[nr]!);
      laufe(1.5);
    };
    stelle(0);
    return {
      gruppe: g,
      blick: [0.06, 0.36, 1],
      naehe: 0.92,
      laeuft: true,
      takt: (_d, t) => (laufe(t), nr > 1),
      regler: { name: 'Woher der Meter kommt', wert: 0, stelle },
      hinweis:
        'Gezeichnet sind 26 Wellen. In Wirklichkeit passen über anderthalb Millionen auf den Stab. Der Lichtblitz ist rund eine Milliarde Mal verlangsamt.',
    };
  },
  trommelsprache: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      stamm = stoff('holz', { farbe: '#74452c', farbe2: '#5a3320', relief: 0.45 }),
      Y = 0.86,
      RA = 0.56,
      SP = 0.07,
      // Der Hohlraum sitzt nicht in der Mitte: Die hintere Lippe bleibt dicker, ist steifer und klingt höher
      IX = -0.075,
      IY = -0.03,
      RI = 0.4;
    const ringform: P2[] = [];
    const aussen = Math.asin(SP / RA);
    for (let i = 0; i <= 64; i++) {
      const w = Math.PI / 2 - aussen - ((Math.PI * 2 - 2 * aussen) * i) / 64;
      ringform.push([Math.cos(w) * RA, Math.sin(w) * RA]);
    }
    const w0 = Math.PI / 2 + Math.asin((SP + IX) / RI),
      w1 = Math.PI / 2 - Math.asin((SP - IX) / RI);
    for (let i = 0; i <= 56; i++) {
      const w = w0 + ((Math.PI * 2 - (w0 - w1)) * i) / 56;
      ringform.push([IX + Math.cos(w) * RI, IY + Math.sin(w) * RI]);
    }
    const bauch = (v: THREE.Vector3): void => {
      const k = 1 - 0.1 * (v.x / 1.45) ** 2;
      v.y *= k;
      v.z *= k;
    };
    // Rechts abgesägt, damit man die Wandstärken sieht; links bleibt der Stamm massiv
    const trommel = new THREE.Group(),
      d = new Bau();
    d.nimm(verforme(extr(ringform, 2.8, { achse: 'z' }).rotateY(Math.PI / 2), bauch), stamm);
    d.nimm(
      verforme(
        zyl(RI + 0.06, RI + 0.06, 0.42, 48)
          .rotateZ(Math.PI / 2)
          .translate(-1.186, 0, 0),
        bauch,
      ),
      stamm,
    );
    d.nimm(
      verforme(new THREE.BoxGeometry(0.42, 0.24, SP * 2.1, 4, 1, 1).translate(-1.186, RA - 0.126, 0), bauch),
      stamm,
    );
    trommel.add(d.fertig());
    trommel.position.y = Y;
    // Zum Betrachter geneigt, damit man auf den Schlitz sieht
    trommel.rotation.x = 0.42;
    g.add(trommel);
    for (const x of [-0.95, 0.95]) {
      b.nimm(
        rohr(
          [
            [x, 0.13, -0.72],
            [x, 0.13, 0.72],
          ],
          0.13,
          { seg: 18 },
        ),
        holz('#8c6a45', '#553c25'),
      );
      for (const s of [-1, 1])
        b.nimm(
          kasten(0.2, 0.26, 0.17, 0.03),
          holz('#8c6a45', '#553c25'),
          [x, 0.36, s * 0.44],
          [s * 28, 0, 0],
        );
    }
    // Notentafel: hintere Reihe hoch, vordere Reihe tief
    const TON = 'HHLHLLLL',
      TX = (i: number): number => -0.98 + i * 0.28;
    b.nimm(
      kasten(2.3, 0.07, 0.62, 0.02),
      stoff('holz', { farbe: '#3f3227', farbe2: '#271e17' }),
      [0, 0.035, 1.3],
    );
    for (const zz of [1.16, 1.44]) b.nimm(quader(2.1, 0.006, 0.012), matt('#8d7a5f'), [0, 0.073, zz]);
    g.add(b.fertig());
    const ruhig = matt('#cdbd9a', 0.6),
      wach = new THREE.MeshStandardMaterial({
        color: '#e07a1c',
        emissive: '#c85a08',
        emissiveIntensity: 0.7,
      }),
      noten = [...TON].map((n, i) => {
        const m = new THREE.Mesh(zyl(0.082, 0.082, 0.05, 30), ruhig);
        m.position.set(TX(i), 0.098, n === 'H' ? 1.16 : 1.44);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
        return m;
      });
    // Schlägel mit Köpfen aus Kautschuk; gedreht wird um die Hand
    const schlaegel = [1, -1].map((s) => {
      const q = new THREE.Group(),
        k = new Bau(),
        // Kopf liegt über der Lippe, die Hand weiter vorn und höher
        dx = s > 0 ? 0.16 : -0.12,
        dz = s > 0 ? 0.15 : -0.16,
        hand = new THREE.Vector3(dx + 0.16 * s, RA + 0.6, dz + 0.86),
        kopf = new THREE.Vector3(dx, RA * 0.955 + 0.09, dz).sub(hand);
      k.nimm(
        rohr(
          [
            [-kopf.x * 0.16, -kopf.y * 0.16, -kopf.z * 0.16],
            [kopf.x * 0.5, kopf.y * 0.5, kopf.z * 0.5],
            [kopf.x, kopf.y, kopf.z],
          ],
          0.02,
        ),
        holz('#b08a58', '#79592f'),
      );
      k.nimm(unruhe(kugel(0.095, [1, 0.92, 1], 24), 0.006, 14, 2), stoff('gummi', { farbe: '#4a3a2c' }), [
        kopf.x,
        kopf.y,
        kopf.z,
      ]);
      q.add(k.fertig());
      q.position.copy(hand);
      trommel.add(q);
      return q;
    });
    const text = bildtext(g),
      TAKT = 0.3;
    let zahl_ = 8,
      zuletzt = -1;
    const zeige = (t: number, laut: boolean): void => {
      const runde = zahl_ * TAKT + 1.3,
        u = ((t % runde) + runde) % runde,
        jetzt = u < zahl_ * TAKT ? Math.floor(u / TAKT) : -1;
      if (jetzt !== zuletzt) {
        zuletzt = jetzt;
        noten.forEach((m, i) => {
          m.material = i === jetzt ? wach : ruhig;
          m.position.y = i === jetzt ? 0.125 : 0.098;
        });
        if (jetzt >= 0 && laut) klang(TON[jetzt] === 'H' ? 'trommelHoch' : 'trommelTief');
      }
      schlaegel.forEach((q, i) => {
        const art = i ? 'H' : 'L';
        // Abstand zum letzten und zum nächsten eigenen Schlag
        let hub = 1;
        for (let k = 0; k < zahl_; k++)
          if (TON[k] === art)
            for (const v of [0, runde]) {
              const d = u - k * TAKT - v;
              hub = Math.min(hub, d >= 0 ? d / 0.13 : -d / 0.1);
            }
        q.rotation.x = 0.5 * Math.sin((Math.PI / 2) * klemme(hub));
      });
    };
    const stelle = (s: number): void => {
      zahl_ = s < 0.3 ? 2 : s < 0.7 ? 5 : 8;
      noten.forEach((m, i) => (m.visible = i < zahl_));
      zuletzt = -2;
      zeige(0.62, false);
      text(
        zahl_ === 2
          ? '„songe“, Mond: zweimal hoch. Genauso klingt „koko“, Huhn'
          : zahl_ === 5
            ? '„songe li tange“: Der Mond blickt'
            : '„songe li tange la manga“: Der Mond blickt auf die Erde herab',
      );
    };
    stelle(1);
    return {
      gruppe: g,
      blick: [0.6, 0.85, 1],
      naehe: 0.94,
      regler: { name: 'Länge der Nachricht', wert: 1, stelle },
      takt: (_dt, t) => (zeige(t, true), true),
      laeuft: true,
      hinweis:
        'Eine Wendung aus der Kele-Sprache am Kongo. Auf der Tafel liegen hohe Töne hinten und tiefe vorn. Mit eingeschaltetem Ton hörst du sie.',
    };
  },
};
exponate['meter']!.vorher = holeLand;
export default exponate;
