import * as THREE from 'three';
import { viele, zahl } from '../core/time.ts';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { spanne } from '../reise/szenen/teile.ts';
import {
  GRAD,
  dreh,
  extr,
  gefaess,
  kasten,
  kreis,
  kugel,
  kurve,
  ring,
  rohr,
  rundeck,
  unruhe,
  verforme,
  zahnrad,
  zyl,
  Bau,
  type P2,
  type V3,
} from '../three/kit.ts';
import { gras, rauch, stab } from '../three/landschaft.ts';
import { figur } from '../three/figuren.ts';
import { flamme } from '../three/natur.ts';
import { roentgenhand } from '../three/roentgenhand.ts';
import { stoff } from '../three/stoff.ts';
import { tier } from '../three/tiere.ts';
import type { Exponatbau } from './index.ts';
import { HALB, guss, holz, klar, kupfer, lack, matt, messing, seide, stahl } from './stoffe.ts';
import {
  Faeden,
  altern,
  aufschrift,
  bildnetz,
  bildtext,
  handform,
  haufen,
  schirm,
  schrift,
  teil,
  wickel,
} from './teile.ts';

const spiegelx = (p: P2[]): P2[] => p.map(([x, y]): P2 => [-x, y]).reverse();
/** Schneidet ein Vieleck waagerecht ab: alles unterhalb von y bleibt */
function unterhalb(p: P2[], y: number): P2[] {
  const r: P2[] = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]!;
    if (a[1] <= y) r.push(a);
    if (a[1] <= y !== b[1] <= y) r.push([a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y]);
  });
  return r;
}
const inhalt = (p: P2[]): number =>
  Math.abs(
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length]!;
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0) / 2,
  );
/** Füllhöhe, bei der ein Gefäßquerschnitt genau diese Fläche fasst */
function spiegelhoehe(p: P2[], flaeche: number): number {
  let a = Math.min(...p.map((q) => q[1])),
    b = Math.max(...p.map((q) => q[1]));
  for (let i = 0; i < 26; i++) {
    const m = (a + b) / 2;
    if (inhalt(unterhalb(p, m)) < flaeche) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
/** Speichenrad aus Stahldraht mit Gummireifen, Achse in z */
function drahtrad(q: Bau, r: number, breit: number, n = 28, reifen = '#2c2b2a'): void {
  q.nimm(ring(r - breit, breit, 80, 12), stoff('gummi', { farbe: reifen }));
  q.nimm(
    dreh(
      [
        [r - breit * 2.7, -breit * 0.8],
        [r - breit * 1.8, -breit],
        [r - breit * 1.8, breit],
        [r - breit * 2.7, breit * 0.8],
        [r - breit * 2.7, -breit * 0.8],
      ],
      80,
    ),
    stahl(),
    [0, 0, 0],
    [90, 0, 0],
  );
  q.nimm(zyl(0.045, 0.045, 0.2, 20), stahl(), [0, 0, 0], [90, 0, 0]);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832,
      d = a + (i % 4 < 2 ? 1.1 : -1.1);
    q.nimm(
      stab(
        [Math.cos(d) * 0.045, Math.sin(d) * 0.045, i % 2 ? 0.08 : -0.08],
        [Math.cos(a) * (r - breit * 2.6), Math.sin(a) * (r - breit * 2.6), 0],
        0.0055,
        5,
      ),
      stahl(),
    );
  }
}
const ringzahn = (n: number, r: number): P2[] => zahnrad(n, r, 0.02, 0.5);
const glueh = (f: string, s = 0.8): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({
    color: '#2a1408',
    emissive: new THREE.Color(f),
    emissiveIntensity: s,
    roughness: 0.6,
  });

const exponate: Record<string, Exponatbau> = {
  boole: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      H = 0.42,
      weiss = matt('#ece8dd', 0.7),
      dunkel = matt('#4a443e', 0.75);
    // Booles eigenes Beispiel von 1854: x sind weiße Dinge, y sind Schafe, x·y sind weiße Schafe
    b.nimm(
      extr(rundeck(4.2, 2.6, 0.2), H, { fase: 0.03 }),
      holz('#6a5038', '#40301f'),
      [0, H / 2, 0],
      [-90, 0, 0],
    );
    for (const x of [-0.62, 0.62])
      b.nimm(ring(1.04, 0.024, 90, 10), messing(), [x, H + 0.002, 0], [90, 0, 0]);
    g.add(b.fertig());
    const dinge: { o: THREE.Group; w: boolean; s: boolean }[] = [];
    const ding = (
      x: number,
      z: number,
      w: boolean,
      s: boolean,
      f: (q: Bau, m: THREE.Material) => void,
    ): void => {
      const o = teil(
        g,
        (q) => {
          q.nimm(zyl(0.23, 0.23, 0.39, 40), messing(), [0, -0.195, 0]).nimm(
            zyl(0.235, 0.235, 0.012, 40),
            holz('#a5835a', '#7d5f3e'),
            [0, 0.004, 0],
          );
          f(q, w ? weiss : dunkel);
        },
        [x, H, z],
      );
      dinge.push({ o, w, s });
    };
    const schaf =
      (w: boolean, r: number) =>
      (q: Bau): void =>
        void tier(q, 'schaf', [0, 0.01, 0], r, { mass: 0.5, farbe: w ? '#ece7da' : '#3d352d' });
    for (const [x, z, r] of [
      [-0.02, -0.55, 20],
      [0.05, 0.02, 200],
      [-0.04, 0.58, -15],
    ] as const)
      ding(x, z, true, true, schaf(true, r));
    for (const [x, z, r] of [
      [1.0, -0.52, 160],
      [1.3, 0.08, 10],
      [0.92, 0.6, 190],
    ] as const)
      ding(x, z, false, true, schaf(false, r));
    ding(-1.0, -0.5, true, false, (q, m) => void q.nimm(kugel(0.17, [1, 1, 1], 34), m, [0, 0.18, 0]));
    ding(
      -1.32,
      0.06,
      true,
      false,
      (q, m) =>
        void q.nimm(
          gefaess(
            kurve(
              [
                [0, 0.02],
                [0.1, 0],
                [0.12, 0.03],
                [0.04, 0.09],
                [0.04, 0.16],
                [0.13, 0.24],
                [0.15, 0.36],
              ],
              40,
            ),
            0.012,
            40,
          ),
          m,
        ),
    );
    ding(
      -0.94,
      0.58,
      true,
      false,
      (q, m) => void q.nimm(kasten(0.25, 0.25, 0.25, 0.012), m, [0, 0.135, 0], [0, 25, 0]),
    );
    ding(
      -1.76,
      -0.98,
      false,
      false,
      (q, m) => void q.nimm(kasten(0.25, 0.25, 0.25, 0.012), m, [0, 0.135, 0], [0, 40, 0]),
    );
    ding(
      1.76,
      -0.98,
      false,
      false,
      (q, m) =>
        void q.nimm(
          dreh(
            [
              [0, 0],
              [0.17, 0],
              [0.17, 0.02],
              [0.012, 0.36],
              [0, 0.36],
            ],
            40,
            { knick: 0.4 },
          ),
          m,
          [0, 0.01, 0],
        ),
    );
    ding(1.78, 0.96, false, false, (q, m) => void q.nimm(kugel(0.16, [1, 1, 1], 34), m, [0, 0.17, 0]));
    ding(
      -1.78,
      0.96,
      false,
      false,
      (q, m) =>
        void q.nimm(
          gefaess(
            kurve(
              [
                [0, 0.02],
                [0.09, 0],
                [0.17, 0.12],
                [0.15, 0.22],
                [0.07, 0.29],
                [0.09, 0.36],
              ],
              40,
            ),
            0.012,
            40,
          ),
          m,
        ),
    );
    aufschrift(g, 0.7, 0.16, [-0.72, H + 0.006, 0.9])('weiß');
    aufschrift(g, 0.7, 0.16, [0.74, H + 0.006, 0.9])('Schafe');
    const text = bildtext(g);
    const REGEL: [string, (w: boolean, s: boolean) => boolean][] = [
      ['x: weiße Dinge', (w) => w],
      ['y: Schafe', (_w, s) => s],
      ['x · y: weiß und Schaf', (w, s) => w && s],
      ['x + y − x · y: weiß oder Schaf', (w, s) => w || s],
      ['1 − x: nicht weiß', (w) => !w],
    ];
    const stelle = (s: number): void => {
      const k = Math.min(REGEL.length - 1, s * REGEL.length),
        i = Math.floor(k),
        f = klemme((k - i) / 0.22, 0, 1),
        q = f * f * (3 - 2 * f);
      for (const d of dinge)
        d.o.position.y =
          H +
          0.34 *
            ((REGEL[Math.max(0, i - 1)]![1](d.w, d.s) ? 1 - q : 0) +
              (REGEL[i]![1](d.w, d.s) ? (i ? q : 1) : 0));
      text(REGEL[i]![0]);
    };
    stelle(0.55);
    return {
      gruppe: g,
      blick: [0.12, 0.72, 1],
      regler: { name: 'Regel wählen', wert: 0.55, stelle },
      hinweis: 'Die weißen Schafe sind Booles eigenes Beispiel. Seine Formeln wählen aus, was sich hebt.',
    };
  },

  bessemer: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      M: V3 = [-0.35, 1.62, 0],
      blech = guss('#5a5f63');
    const schief = (p: P2[]): P2[] => p.map(([x, y]) => [x + 0.42 * Math.max(0, y - 0.35) ** 1.7, y]);
    const I = kurve(
        [
          [0.4, -0.74],
          [0.58, -0.52],
          [0.64, -0.1],
          [0.6, 0.26],
          [0.45, 0.58],
          [0.28, 0.86],
          [0.25, 1.02],
        ],
        30,
      ),
      D = kurve(
        [
          [0.48, -0.9],
          [0.7, -0.6],
          [0.76, -0.1],
          [0.72, 0.3],
          [0.56, 0.66],
          [0.38, 0.94],
          [0.34, 1.02],
        ],
        30,
      ),
      A = D.map(([x, y]): P2 => [x + 0.035, y]);
    const innen: P2[] = [[0, -0.74], ...I],
      mitte: P2[] = [[0, -0.9], ...D],
      aussen: P2[] = [[0, -0.94], [0.5, -0.94], ...A];
    const verz = (q: THREE.BufferGeometry): THREE.BufferGeometry =>
      verforme(q, (v) => {
        v.x += 0.42 * Math.max(0, v.y - 0.35) ** 1.7;
      });
    // Die Birne ist aufgeschnitten: Stahlmantel, feuerfestes Futter, Düsenboden
    const birne = teil(
      g,
      (q) => {
        const zug = (a: P2[], i: P2[]): P2[] => [...a, ...[...i].reverse()];
        q.nimm(verz(dreh(zug(aussen, mitte), 60, HALB)), blech).nimm(
          verz(dreh(zug(mitte, innen), 60, HALB)),
          stoff('lehm', { farbe: '#a98a68', farbe2: '#7d6146' }),
        );
        for (const f of [(p: P2[]) => p, spiegelx]) {
          q.nimm(extr(schief(f(zug(aussen, mitte))), 0.014), stahl(), [0, 0, 0]);
          q.nimm(extr(schief(f(zug(mitte, innen))), 0.012), matt('#b7946c', 0.9), [0, 0, 0]);
        }
        for (const x of [-0.32, -0.16, 0, 0.16, 0.32])
          q.nimm(kasten(0.035, 0.2, 0.02, 0.002), matt('#17120f'), [x, -0.84, 0.002]);
        q.nimm(
          dreh(
            [
              [0, -1.1],
              [0.42, -1.1],
              [0.46, -0.94],
              [0, -0.94],
            ],
            40,
            { ...HALB, knick: 0.4 },
          ),
          blech,
        ).nimm(
          extr(
            [
              [-0.42, -1.1],
              [0.42, -1.1],
              [0.46, -0.94],
              [-0.46, -0.94],
            ],
            0.012,
          ),
          matt('#26221f'),
        );
        q.nimm(
          dreh(
            [
              [0.82, -0.16],
              [0.88, -0.16],
              [0.88, 0.1],
              [0.82, 0.1],
              [0.82, -0.16],
            ],
            60,
            { ...HALB, knick: 0.4 },
          ),
          guss('#3a3f43'),
        ).nimm(zyl(0.13, 0.13, 0.5, 28), stahl(), [0, -0.03, -1.0], [90, 0, 0]);
        q.nimm(
          rohr(
            [
              [0, -0.03, -0.95],
              [0.02, -0.5, -0.96],
              [0, -1.0, -0.62],
              [0, -1.02, -0.35],
            ],
            0.075,
          ),
          blech,
        );
      },
      M,
    );
    b.nimm(
      extr(
        [
          [-0.42, 0],
          [0.42, 0],
          [0.2, 1.35],
          [0.2, 1.72],
          [-0.2, 1.72],
          [-0.2, 1.35],
        ],
        0.22,
        { fase: 0.02 },
      ),
      guss('#3a4246'),
      [M[0], 0, -1.2],
    );
    b.nimm(
      kasten(3.1, 0.08, 1.9, 0.02),
      stoff('raster', { farbe: '#5b5853', farbe2: '#3f3d3a' }),
      [0.05, -0.04, -0.4],
    );
    // Pfanne für den fertigen Stahl
    const PX = 0.95;
    b.nimm(
      gefaess(
        [
          [0, 0.05],
          [0.38, 0.05],
          [0.44, 0.12],
          [0.5, 0.6],
        ],
        0.05,
        50,
      ),
      blech,
      [PX, 0, 0],
    );
    for (const s of [-1, 1]) b.nimm(zyl(0.05, 0.05, 0.16, 18), stahl(), [PX, 0.45, s * 0.55], [90, 0, 0]);
    g.add(b.fertig());
    const rand: P2[] = schief([...innen, ...spiegelx(innen)]),
      voll = inhalt(unterhalb(rand, -0.16)),
      bad = new THREE.Mesh(new THREE.BufferGeometry(), glueh('#ff7a1a')),
      pfanne = new THREE.Mesh(zyl(0.445, 0.4, 1, 44), bad.material),
      strahl = new THREE.Mesh(new THREE.BufferGeometry(), bad.material);
    bad.position.set(M[0], M[1], -0.155);
    pfanne.position.set(PX, 0.1, 0);
    g.add(bad, pfanne, strahl);
    const feuer = flamme(1, 0.17, 7, 4),
      licht = new THREE.PointLight('#ffb060', 1, 6, 2);
    feuer.userData.unberuecksichtigt = true;
    feuer.position.set(M[0] + 0.15, M[1] + 0.96, 0);
    licht.position.set(M[0] + 0.2, M[1] + 1.4, 0.5);
    g.add(feuer, licht);
    const NB = 46,
      blasen = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.026, 8, 6),
        new THREE.MeshStandardMaterial({ color: '#3a2008', emissive: '#ffd890', emissiveIntensity: 0.9 }),
        NB,
      ),
      NF = 40,
      funken = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 6, 5), blasen.material, NF),
      o = new THREE.Object3D(),
      z = zufall(8),
      los = Array.from({ length: NB }, () => [z(), Math.floor(z() * 5), zwischen(z, 0.7, 1.3)] as const);
    for (const q of [blasen, funken]) {
      q.frustumCulled = false;
      q.userData.unberuecksichtigt = true;
      g.add(q);
    }
    const text = bildtext(g),
      heiss = new THREE.Color('#ffc46a'),
      kalt = new THREE.Color('#ff6a14');
    let min = 0,
      kipp = 0,
      wucht = 0;
    const stelle = (s: number): void => {
      min = klemme(s / 0.78, 0, 1) * 20;
      kipp = klemme((s - 0.8) / 0.2, 0, 1);
      const c = min < 4 ? 4 - 0.08 * min : Math.max(0.1, 3.68 - ((min - 4) / 14) * 3.6),
        t = 1250 + 18 * min,
        w = -118 * kipp * GRAD;
      wucht =
        kipp > 0
          ? 0
          : min < 4
            ? 0.25 + min * 0.1
            : min < 16
              ? 0.65 + 0.35 * Math.sin(((min - 4) / 12) * Math.PI)
              : Math.max(0.06, 0.65 * (1 - (min - 16) / 3));
      const p = rand.map(([x, y]): P2 => [
          x * Math.cos(w) - y * Math.sin(w),
          x * Math.sin(w) + y * Math.cos(w),
        ]),
        lippe = p[innen.length - 1]!,
        h = Math.min(spiegelhoehe(p, voll), lippe[1]),
        rest = unterhalb(p, h),
        aus = kipp > 0.97 ? 1 : 1 - inhalt(rest) / voll;
      birne.rotation.z = w;
      bad.geometry.dispose();
      bad.geometry = rest.length > 2 && aus < 0.985 ? extr(rest, 0.3) : new THREE.BufferGeometry();
      bad.visible = aus < 0.985;
      (bad.material as THREE.MeshStandardMaterial).emissive.copy(kalt).lerp(heiss, min / 20);
      pfanne.visible = aus > 0.02;
      pfanne.scale.y = Math.max(0.02, 0.42 * aus);
      pfanne.position.y = 0.1 + pfanne.scale.y / 2;
      strahl.visible = aus > 0.01 && aus < 0.97;
      if (strahl.visible) {
        const x = M[0] + lippe[0],
          y = M[1] + lippe[1];
        strahl.geometry.dispose();
        strahl.geometry = rohr(
          [
            [x - 0.02, y + 0.01, 0],
            [x + 0.05, y - 0.04, 0],
            [x + 0.1, y - 0.3, 0],
            [x + 0.11, 0.2, 0],
          ],
          0.035,
        );
      }
      text(
        kipp > 0
          ? 'Fertig: Die Birne kippt den Stahl in die Pfanne'
          : `${viele(Math.round(min), 'Eine Minute', 'Minuten')} Wind: ${zahl(c, 1)} % Kohlenstoff, ${zahl(Math.round(t / 10) * 10, 0)} °C`,
      );
    };
    const setze = (t: number): void => {
      feuer.visible = wucht > 0;
      feuer.scale.set(0.8 + wucht * 0.5, 0.3 + wucht * 1.05, 0.8 + wucht * 0.5);
      licht.intensity = wucht * 2.2 * (0.9 + 0.1 * Math.sin(t * 23));
      for (let i = 0; i < NB; i++) {
        const [p, r, v] = los[i]!,
          q = (t * v * 1.1 + p) % 1,
          an = kipp === 0 && min > 0.2;
        o.position.set(M[0] + (r - 2) * 0.16 + 0.05 * Math.sin(t * 5 + i), M[1] - 0.72 + q * 0.58, 0.01);
        o.scale.setScalar(an ? 0.5 + q : 0);
        o.updateMatrix();
        blasen.setMatrixAt(i, o.matrix);
      }
      for (let i = 0; i < NF; i++) {
        const q = (t * 0.9 + i * 0.377) % 1,
          a = i * 2.4,
          w = 0.25 + (i % 5) * 0.1;
        o.position.set(
          M[0] + 0.15 + Math.cos(a) * w * q * 1.6,
          M[1] + 1.05 + q * (1.7 + (i % 3) * 0.5) - q * q * 1.6,
          Math.sin(a) * w * q,
        );
        o.scale.setScalar(wucht > 0.3 ? 1.1 - q : 0);
        o.updateMatrix();
        funken.setMatrixAt(i, o.matrix);
      }
      blasen.instanceMatrix.needsUpdate = funken.instanceMatrix.needsUpdate = true;
    };
    stelle(0.4);
    setze(1);
    return {
      gruppe: g,
      blick: [0.12, 0.2, 1],
      mitte: [0, 0.18, 0],
      naehe: 1.12,
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Wind durchblasen', wert: 0.4, stelle },
      hinweis: 'Schnitt durch eine Birne. Wenn die Flamme zusammenfällt, ist der Kohlenstoff verbrannt.',
    };
  },

  erdoel: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(9),
      PX = 0.45,
      OBEN = 2.1,
      METER = 1.62 / 21,
      T = (m: number): number => OBEN - m * METER;
    // Schnitt durch den Boden am Oil Creek: Schwemmsand, Schiefer, ölführender Sandstein
    const schicht = (y0: number, y1: number, st: THREE.Material): void =>
      void b.nimm(kasten(2.3, y1 - y0, 0.95, 0.006), st, [0, (y0 + y1) / 2, -0.48]);
    schicht(0, T(23.5), matt('#55524d', 0.9));
    schicht(T(23.5), T(20.4), stoff('sand', { farbe: '#6a5233', farbe2: '#4a3820', relief: 0.5 }));
    for (let i = 0; i < 7; i++)
      schicht(T(20.4 - i * 1.486), T(20.4 - (i + 1) * 1.486), matt(i % 2 ? '#74726c' : '#64625d', 0.9));
    schicht(T(10), T(1), stoff('sand', { farbe: '#b99c6c', farbe2: '#957a4e', relief: 0.4 }));
    schicht(T(1), OBEN, stoff('erde', { farbe: '#5a4530', farbe2: '#3b2d1f' }));
    for (let i = 0; i < 46; i++) {
      const x = zwischen(z, -1.1, 1.1);
      if (x > 0 && Math.abs(x - PX) > 0.15)
        b.nimm(
          unruhe(kugel(zwischen(z, 0.015, 0.04), [1.3, 0.8, 1], 10), 0.1, 6, i),
          matt(i % 2 ? '#8f8574' : '#a79a82'),
          [x, zwischen(z, T(9.6), T(1.6)), 0],
        );
    }
    for (let i = 0; i < 60; i++) {
      const x = zwischen(z, -1.12, 1.12);
      if (x > 0.1 && Math.abs(x - PX) > 0.1)
        b.nimm(kugel(zwischen(z, 0.01, 0.024), [1.2, 0.8, 0.3], 10), lack('#14100c', 0.15), [
          x,
          zwischen(z, T(23.2), T(20.8)),
          0,
        ]);
    }
    // Bohrturm, Schwengel und Riemenscheibe
    const h = holz('#8a6a45', '#5a4229'),
      ecke = (x: number, zz: number, t: number): V3 => [
        PX + x * (0.42 - 0.28 * t),
        OBEN + 1.75 * t,
        -0.48 + zz * (0.36 - 0.24 * t),
      ];
    for (const x of [-1, 1])
      for (const zz of [-1, 1]) b.nimm(stab(ecke(x, zz, 0), ecke(x, zz, 1), 0.026, 8), h);
    for (let i = 0; i < 4; i++)
      for (const [a, c] of [
        [
          [-1, 1],
          [1, 1],
        ],
        [
          [1, 1],
          [1, -1],
        ],
        [
          [1, -1],
          [-1, -1],
        ],
        [
          [-1, -1],
          [-1, 1],
        ],
      ] as const) {
        const t = i / 4 + 0.02;
        b.nimm(stab(ecke(a[0], a[1], t), ecke(c[0], c[1], t + 0.23), 0.012, 6), h).nimm(
          stab(ecke(a[0], a[1], t + 0.24), ecke(c[0], c[1], t + 0.24), 0.015, 6),
          h,
        );
      }
    b.nimm(kasten(0.36, 0.05, 0.32, 0.01), h, [PX, OBEN + 1.77, -0.48]);
    b.nimm(stab([-0.42, OBEN, -0.42], [-0.3, OBEN + 0.78, -0.42], 0.035, 8), h).nimm(
      stab([-0.18, OBEN, -0.42], [-0.3, OBEN + 0.78, -0.42], 0.035, 8),
      h,
    );
    b.nimm(kasten(0.5, 0.26, 0.4, 0.03, 'y'), stoff('mauer', { farbe: '#8a4a36', farbe2: '#6d3827' }), [
      -0.86,
      OBEN + 0.13,
      -0.7,
    ])
      .nimm(zyl(0.13, 0.13, 0.46, 28), guss('#3f4447'), [-0.86, OBEN + 0.36, -0.7], [0, 0, 90])
      .nimm(zyl(0.035, 0.035, 0.6, 16), guss('#3f4447'), [-1.02, OBEN + 0.72, -0.7]);
    // Eisenrohr durch den Sand bis zum festen Fels, vorn aufgeschnitten
    b.nimm(
      dreh(
        [
          [0.075, T(10)],
          [0.092, T(10)],
          [0.092, OBEN + 0.16],
          [0.075, OBEN + 0.16],
          [0.075, T(10)],
        ],
        30,
        { ...HALB, knick: 0.4 },
      ),
      stoff('metall', { farbe: '#8b8f92', farbe2: '#5c6063', p: [0.1, 0, 0, 0], rau: 0.5, metall: 0.6 }),
      [PX, 0, 0.094],
    );
    b.nimm(kasten(0.02, OBEN + 0.16 - T(10), 0.09, 0.002), matt('#1a1613'), [
      PX,
      (OBEN + 0.16 + T(10)) / 2,
      0.0,
    ]);
    g.add(b.fertig());
    g.add(
      gras(
        Array.from({ length: 240 }, (): V3 => [
          zwischen(z, -1.12, 1.12),
          OBEN,
          zwischen(z, -0.93, -0.03),
        ]).filter((p) => Math.abs(p[0] - PX) > 0.12),
        0.07,
        '#5d6b35',
        '#8c9650',
        { breite: 0.01 },
      ),
    );
    const loch = new THREE.Mesh(kasten(0.14, 1, 0.012, 0.001), matt('#15110e')),
      oel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1, 24, 1, false), lack('#0f0c09', 0.12)),
      seil = new Faeden(2, 0.009, stoff('seil', { farbe: '#c9b487' }));
    loch.position.set(PX, 0, 0.002);
    oel.scale.z = 0.8;
    g.add(loch, oel, seil.netz);
    const meissel = teil(
        g,
        (q) =>
          void q.nimm(zyl(0.026, 0.026, 0.3, 14), stahl(), [0, 0.21, 0]).nimm(
            extr(
              [
                [-0.05, 0],
                [0.05, 0],
                [0.034, 0.1],
                [-0.034, 0.1],
              ],
              0.03,
              { fase: 0.004 },
            ),
            stahl(),
          ),
        [PX, 1, 0.06],
      ),
      schwengel = teil(g, (q) => void q.nimm(kasten(1.12, 0.07, 0.07, 0.01), h, [0.16, 0, 0]), [
        -0.3,
        OBEN + 0.78,
        -0.42,
      ]);
    // Vier Fraktionen, nach Siedepunkt geordnet
    const c = new Bau(),
      fl: [string, string, number][] = [
        ['Benzin', '#e9e2b8', 0.42],
        ['Petroleum', '#e3c876', 0.6],
        ['Diesel', '#b07a2a', 0.8],
        ['Bitumen', '#14100d', 1],
      ];
    c.nimm(kasten(0.72, 0.12, 0.5, 0.02), holz('#6b4c34', '#432e1e'), [0, 0.06, 0.25]).nimm(
      kasten(0.72, 0.4, 0.4, 0.02),
      holz('#6b4c34', '#432e1e'),
      [0, 0.2, -0.2],
    );
    const regal = new THREE.Group();
    regal.position.set(1.9, 0, -0.45);
    regal.scale.setScalar(1.45);
    g.add(regal);
    fl.forEach(([name, f, d], i) => {
      const x = i % 2 ? 0.18 : -0.18,
        y = i < 2 ? 0.4 : 0.12,
        zz = i < 2 ? -0.18 : 0.28;
      c.nimm(
        gefaess(
          kurve(
            [
              [0, 0.012],
              [0.11, 0],
              [0.13, 0.03],
              [0.13, 0.3],
              [0.05, 0.4],
              [0.04, 0.5],
              [0.055, 0.52],
            ],
            40,
          ),
          0.01,
          36,
        ),
        klar('#dcebe6', 0.28),
        [x, y, zz],
      )
        .nimm(
          dreh(
            kurve(
              [
                [0, 0.015],
                [0.105, 0.015],
                [0.118, 0.04],
                [0.118, 0.29],
              ],
              20,
            ).concat([[0, 0.29]]),
            36,
          ),
          stoff('glas', { farbe: f, deckkraft: d }),
          [x, y, zz],
        )
        .nimm(zyl(0.036, 0.04, 0.08, 18), stoff('rinde', { farbe: '#b98f5c', farbe2: '#8a6438' }), [
          x,
          y + 0.54,
          zz,
        ]);
      const s = schirm(0.22, 0.09, 260, { grund: '#efe6cf' });
      s.male((k, B, H) => {
        k.fillStyle = '#2a2219';
        schrift(k, H * 0.46, 600);
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        k.fillText(name, B / 2, H * 0.54);
      });
      s.mesh.position.set(x, y + 0.16, zz + 0.134);
      regal.add(s.mesh);
    });
    regal.add(c.fertig());
    const skala = schirm(1.3, OBEN, 800, { durchsichtig: true });
    skala.male((k, B, H) => {
      const y = (m: number): number => (m * METER * H) / OBEN;
      k.fillStyle = '#17120d';
      k.textBaseline = 'middle';
      schrift(k, H * 0.042, 600);
      for (const m of [5, 10, 15, 20]) {
        k.fillRect(0, y(m) - 2, B * 0.05, 4);
        k.fillText(`${m} m`, B * 0.07, y(m));
      }
      schrift(k, H * 0.05, 500);
      for (const [t, m, f] of [
        ['Schwemmsand', 5.4, '#17120d'],
        ['Schiefer', 15.4, '#17120d'],
        ['Sandstein mit Öl', 21.95, '#f0e2c0'],
      ] as const) {
        k.fillStyle = f;
        k.fillText(t, B * 0.27, y(m));
      }
    });
    skala.mesh.position.set(-0.5, OBEN / 2, 0.004);
    g.add(skala.mesh);
    const text = bildtext(g);
    let tief = 14;
    const setze = (t: number): void => {
      const hub = 0.035 * Math.sin(t * 5),
        unten = T(tief),
        y = unten + 0.02 + Math.max(0, hub);
      meissel.position.y = y;
      seil.setze(0, [PX, y + 0.35, 0.06], [PX, OBEN + 0.78 + hub, 0.02]);
      seil.setze(1, [PX, OBEN + 0.78 + hub, 0.02], [PX, OBEN + 1.76, -0.4]);
      schwengel.rotation.z = Math.atan2(hub, 0.72);
    };
    const stelle = (s: number): void => {
      tief = 1 + 20 * Math.min(1, s / 0.85);
      const u = T(tief),
        fuell = klemme((s - 0.86) / 0.14, 0, 1),
        hoch = 0.3 + 1.0 * fuell;
      loch.visible = tief > 10;
      loch.scale.y = Math.max(0.01, T(10) - u);
      loch.position.y = (T(10) + u) / 2;
      oel.visible = fuell > 0;
      oel.scale.y = hoch;
      oel.position.set(PX, u + hoch / 2, 0.02);
      text(fuell > 0 ? '21 Meter: Im Rohr steigt Öl auf' : `${zahl(tief, 0)} Meter tief`);
      setze(0);
    };
    stelle(0.62);
    return {
      gruppe: g,
      blick: [0.2, 0.22, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Tiefer bohren', wert: 0.62, stelle },
      hinweis:
        'Das Rohr hält den lockeren Sand aus dem Bohrloch. Rechts, was die Raffinerie aus dem Öl gewinnt.',
    };
  },

  keimtheorie: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      R = 0.44,
      glas = klar('#dcebe8', 0.13),
      eisen = guss('#3c4043');
    const hals: V3[] = [
        [0, 0.36, 0],
        [0, 0.7, 0],
        [0.13, 0.94, 0],
        [0.4, 0.86, 0],
        [0.62, 0.52, 0],
        [0.82, 0.44, 0],
        [1.0, 0.6, 0],
        [1.12, 0.78, 0],
      ],
      kolben = (q: Bau): void => {
        q.nimm(kugel(R, [1, 1, 1], 50), glas).nimm(
          rohr(hals, (t) => 0.115 - 0.075 * Math.min(1, t * 2.2), { seg: 20 }),
          glas,
        );
        const zz = zufall(4);
        for (let i = 0; i < 26; i++)
          q.nimm(kugel(zwischen(zz, 0.004, 0.009), [1, 1, 1], 6), matt('#6d5a42'), [
            0.74 + zz() * 0.16,
            0.425 + zz() * 0.012,
            zwischen(zz, -0.015, 0.015),
          ]);
      };
    const bruehe = (): THREE.Mesh => {
      const p: P2[] = [];
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * 1.62;
        p.push([0.425 * Math.sin(a), -0.425 * Math.cos(a)]);
      }
      p.push([0, p[20]![1]]);
      return new THREE.Mesh(
        dreh(p, 50),
        new THREE.MeshStandardMaterial({
          color: '#c9801c',
          transparent: true,
          opacity: 0.78,
          roughness: 0.15,
          depthWrite: false,
        }),
      );
    };
    // Links der Kolben, der gekippt wird, dahinter einer, der stehen bleibt
    const M: V3 = [-1.0, 1.12, 0],
      N: V3 = [0.35, 1.12, -1.05],
      dreh_ = teil(g, kolben, M);
    teil(g, kolben, N);
    const suppe = bruehe(),
      klarsuppe = bruehe();
    suppe.position.set(...M);
    klarsuppe.position.set(...N);
    g.add(suppe, klarsuppe);
    for (const p of [M, N]) {
      b.nimm(ring(0.3, 0.018, 50, 10), eisen, [p[0], p[1] - 0.33, p[2]], [90, 0, 0]);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        b.nimm(
          rohr(
            [
              [p[0] + 0.3 * Math.cos(a), p[1] - 0.33, p[2] + 0.3 * Math.sin(a)],
              [p[0] + 0.34 * Math.cos(a), 0.4, p[2] + 0.34 * Math.sin(a)],
              [p[0] + 0.42 * Math.cos(a), 0.01, p[2] + 0.42 * Math.sin(a)],
            ],
            0.016,
          ),
          eisen,
        );
      }
    }
    // Kochs Methode mit Hesses Agar in Petris Schale: aus einem Strich werden einzelne Kolonien
    const S: V3 = [0.78, 0, 0.62],
      zz = zufall(12);
    b.nimm(
      gefaess(
        [
          [0, 0.02],
          [0.46, 0.02],
          [0.48, 0.14],
        ],
        0.014,
        60,
      ),
      glas,
      S,
    ).nimm(zyl(0.455, 0.455, 0.05, 60), stoff('glas', { farbe: '#e4c98c', deckkraft: 0.85 }), [
      S[0],
      0.055,
      S[2],
    ]);
    b.nimm(
      gefaess(
        [
          [0, 0.02],
          [0.5, 0.02],
          [0.52, 0.12],
        ],
        0.014,
        60,
      ),
      glas,
      [S[0] + 0.86, 0.29, S[2] - 0.42],
      [0, 0, 64],
    );
    for (let i = 0; i < 130; i++) {
      const t = i / 130,
        x = -0.32 + 0.64 * (0.5 + 0.5 * Math.sin(t * 34)) * (1 - 0.2 * t),
        y = -0.32 + t * 0.66,
        r = zwischen(zz, 0.006, 0.012) * (1 + t * t * 2.6),
        f = i % 9 === 0 ? '#c8503a' : i % 7 === 0 ? '#e8d25e' : '#f0ead6';
      if (t > 0.5 && i % 3) continue;
      b.nimm(kugel(r, [1, 0.5, 1], 12), matt(f, 0.35), [
        S[0] + x + zwischen(zz, -0.02, 0.02),
        0.083,
        S[2] + y,
      ]);
    }
    b.nimm(
      rohr(
        [
          [-0.55, 0.03, 1.05],
          [0.05, 0.05, 0.98],
          [0.28, 0.09, 0.9],
        ],
        0.008,
      ),
      stahl(),
    )
      .nimm(
        rohr(
          [
            [-0.95, 0.035, 1.1],
            [-0.55, 0.03, 1.05],
          ],
          0.024,
        ),
        holz(),
      )
      .nimm(ring(0.03, 0.005, 20, 6), stahl(), [0.31, 0.095, 0.89], [70, 0, 0]);
    g.add(b.fertig());
    const strom = new THREE.Mesh(
        rohr([[0.02, 0.5, 0], ...hals.slice(1, 6)], (t) => 0.1 - 0.075 * Math.min(1, t * 2.2), { seg: 14 }),
        suppe.material,
      ),
      text = bildtext(g);
    dreh_.add(strom);
    const sm = suppe.material as THREE.MeshStandardMaterial,
      hell = new THREE.Color('#c9801c'),
      trueb = new THREE.Color('#b3a37c');
    const stelle = (s: number): void => {
      const k = s < 0.3 ? s / 0.3 : s < 0.55 ? 1 - (s - 0.3) / 0.25 : 0,
        q = k * k * (3 - 2 * k),
        tag = klemme((s - 0.6) / 0.4, 0, 1) * 3;
      dreh_.rotation.z = -76 * q * GRAD;
      strom.visible = q > 0.8;
      sm.color.copy(hell).lerp(trueb, klemme(tag / 2, 0, 1));
      sm.opacity = 0.78 + 0.2 * klemme(tag / 2, 0, 1);
      text(
        s < 0.04
          ? 'Gekocht und offen, trotzdem klar'
          : s < 0.6
            ? 'Gekippt: Die Brühe berührt den Staub'
            : tag < 1.5
              ? 'Einen Tag später'
              : 'Drei Tage später: Keime trüben die Brühe',
      );
    };
    stelle(0);
    return {
      gruppe: g,
      blick: [0.1, 0.4, 1],
      regler: { name: 'Kolben kippen', wert: 0, stelle },
      hinweis:
        'Hinten der Vergleichskolben, er bleibt klar. Rechts eine Petrischale: Jeder Punkt ist aus einer einzigen Bakterie gewachsen.',
    };
  },

  maxwell: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      N = 76,
      L = 3.1,
      X0 = -1.45,
      Y = 1.12,
      warm = lack('#d98a3a'),
      kalt = lack('#4f86a8'),
      m = messing();
    // Links Hertz' Sender mit Funkenstrecke, rechts sein Empfänger: ein offener Drahtring
    b.nimm(kasten(0.5, 0.06, 0.5, 0.015), holz('#5d4330', '#38281b'), [-1.85, 0.03, 0]).nimm(
      stab([-1.85, 0.05, -0.16], [-1.85, 2.0, -0.16], 0.03, 14),
      klar('#cfe0dc', 0.5),
    );
    for (const s of [-1, 1])
      b.nimm(zyl(0.018, 0.018, 0.62, 14), kupfer(), [-1.85, Y + s * 0.37, 0])
        .nimm(kugel(0.13, [1, 1, 1], 34), m, [-1.85, Y + s * 0.78, 0])
        .nimm(kugel(0.045, [1, 1, 1], 22), m, [-1.85, Y + s * 0.075, 0])
        .nimm(kasten(0.05, 0.05, 0.18, 0.008), holz('#5d4330', '#38281b'), [-1.85, Y + s * 0.5, -0.09]);
    b.nimm(kasten(0.4, 0.06, 0.4, 0.015), holz('#5d4330', '#38281b'), [2.12, 0.03, 0])
      .nimm(stab([2.12, 0.05, 0], [2.12, Y - 0.36, 0], 0.022, 12), holz('#5d4330', '#38281b'))
      .nimm(ring(0.36, 0.014, 80, 10, Math.PI * 1.93), kupfer(), [2.12, Y, 0], [0, 0, 96]);
    for (const s of [-1, 1]) b.nimm(kugel(0.026, [1, 1, 1], 16), m, [2.12 + s * 0.045, Y + 0.36, 0]);
    b.nimm(zyl(0.006, 0.006, L, 8), matt('#8d979b'), [X0 + L / 2, Y, 0], [0, 0, 90]);
    g.add(b.fertig());
    const e = new Faeden(N, 0.009, warm),
      h = new Faeden(N, 0.009, kalt),
      ek = new Faeden(N, 0.016, warm),
      hk = new Faeden(N, 0.016, kalt),
      spitz = new THREE.ConeGeometry(0.026, 0.075, 12),
      es = new THREE.InstancedMesh(spitz, warm, N),
      hs = new THREE.InstancedMesh(spitz, kalt, N),
      o = new THREE.Object3D();
    for (const q of [es, hs]) {
      q.frustumCulled = false;
      q.castShadow = true;
      g.add(q);
    }
    g.add(e.netz, h.netz, ek.netz, hk.netz);
    const funke = (x: number, y: number, l: number, quer: boolean): THREE.Mesh => {
        const f = new THREE.Mesh(
          rohr(
            Array.from({ length: 7 }, (_, i): V3 => {
              const q = (i / 6 - 0.5) * l,
                a = i % 6 ? (i % 2 ? 0.014 : -0.014) : 0;
              return quer ? [x + q, y + a, 0] : [x + a, y + q, 0];
            }),
            0.007,
            { spannung: 0 },
          ),
          new THREE.MeshStandardMaterial({ color: '#223', emissive: '#cfe4ff', emissiveIntensity: 1.6 }),
        );
        g.add(f);
        return f;
      },
      f1 = funke(-1.85, Y, 0.07, false),
      f2 = funke(2.12, Y + 0.36, 0.045, true);
    const text = bildtext(g);
    let lam = 1.2;
    const setze = (t: number): void => {
      const k = (Math.PI * 2) / (lam * 1.25),
        w = 3.2,
        A = 0.66,
        feld = (x: number): number => A * Math.sin(k * (x - X0) - w * t) * klemme((x - X0) / 0.4, 0.25, 1);
      let vy: V3 | null = null,
        vz: V3 | null = null;
      for (let i = 0; i < N; i++) {
        const x = X0 + (i / (N - 1)) * L,
          a = feld(x),
          py: V3 = [x, Y + a, 0],
          pz: V3 = [x, Y, a * 0.82];
        e.setze(i, [x, Y, 0], py);
        h.setze(i, [x, Y, 0], pz);
        if (vy && vz) {
          ek.setze(i, vy, py);
          hk.setze(i, vz, pz);
        } else {
          ek.setze(i, py, [x + 0.001, py[1], 0]);
          hk.setze(i, pz, [x + 0.001, Y, pz[2]]);
        }
        vy = py;
        vz = pz;
        const zeig = i % 4 === 2 && Math.abs(a) > 0.14 ? 1 : 0;
        o.position.set(x, Y + a * 0.62, 0);
        o.rotation.set(a < 0 ? Math.PI : 0, 0, 0);
        o.scale.setScalar(zeig);
        o.updateMatrix();
        es.setMatrixAt(i, o.matrix);
        o.position.set(x, Y, a * 0.82 * 0.62);
        o.rotation.set(((a < 0 ? -1 : 1) * Math.PI) / 2, 0, 0);
        o.updateMatrix();
        hs.setMatrixAt(i, o.matrix);
      }
      es.instanceMatrix.needsUpdate = hs.instanceMatrix.needsUpdate = true;
      f1.visible = Math.abs(Math.sin(w * t)) > 0.75;
      f2.visible = Math.abs(feld(X0 + L)) > A * 0.82;
    };
    const stelle = (s: number): void => {
      lam = 2 - 1.5 * s;
      text(
        `Wellenlänge ${zahl(lam, 1)} Meter: ${zahl(Math.round(30 / lam) * 10, 0)} Millionen Schwingungen je Sekunde`,
      );
    };
    stelle(0.5);
    setze(1);
    return {
      gruppe: g,
      blick: [0.42, 0.34, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Wellenlänge verkürzen', wert: 0.5, stelle },
      hinweis:
        'Orange schwingt das elektrische Feld, blau quer dazu das magnetische. Beide laufen gemeinsam vom Sender zum Drahtring.',
    };
  },

  seekabel: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      Y = 0.62,
      X = (t: number): number => -1.9 + t * 3.8;
    // Sieben Kupferdrähte, Guttapercha, Hanf, Eisendraht: jede Schicht ein Stück kürzer
    for (let i = 0; i < 7; i++) {
      const a = i * 1.0472;
      b.nimm(
        i === 6
          ? zyl(0.042, 0.042, 3.9, 14)
          : rohr(
              Array.from({ length: 60 }, (_, k): V3 => {
                const t = k / 59,
                  w = a + t * 16;
                return [X(0) + t * 3.9, 0.082 * Math.cos(w), 0.082 * Math.sin(w)];
              }),
              0.04,
              { seg: 10, stuecke: 160 },
            ),
        kupfer(),
        i === 6 ? [0.05, Y, 0] : [0, Y, 0],
        i === 6 ? [0, 0, 90] : [0, 0, 0],
      );
    }
    b.nimm(
      dreh(
        [
          [0.125, X(0)],
          [0.27, X(0)],
          [0.27, X(0.76)],
          [0.25, X(0.775)],
          [0.125, X(0.775)],
        ],
        50,
        { knick: 0.5 },
      ),
      stoff('gummi', { farbe: '#3a2a22' }),
      [0, Y, 0],
      [0, 0, -90],
    );
    for (let i = 0; i < 26; i++) {
      const a = i * ((Math.PI * 2) / 26);
      b.nimm(
        rohr(
          Array.from({ length: 40 }, (_, k): V3 => {
            const t = k / 39,
              w = a - t * 7;
            return [X(0) + t * (X(0.56) - X(0)), Y + 0.3 * Math.cos(w), 0.3 * Math.sin(w)];
          }),
          0.036,
          { seg: 7, stuecke: 90 },
        ),
        stoff('seil', { farbe: i % 2 ? '#a98f5f' : '#b89c69', farbe2: '#7d673f' }),
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236;
      b.nimm(
        rohr(
          Array.from({ length: 40 }, (_, k): V3 => {
            const t = k / 39,
              w = a + t * 3.6;
            return [X(0) + t * (X(0.36) - X(0)), Y + 0.42 * Math.cos(w), 0.42 * Math.sin(w)];
          }),
          0.098,
          { seg: 14, stuecke: 80 },
        ),
        stoff('metall', { farbe: '#7f8487', farbe2: '#565b5e', p: [0.1, 0, 0, 0], rau: 0.5, metall: 0.6 }),
      );
    }
    for (const [x, r] of [
      [-1.25, 0.52],
      [1.25, 0.12],
    ] as const)
      b.nimm(
        extr(
          [
            [-0.62, 0],
            [0.62, 0],
            [0.62, 0.12],
            [r + 0.12, Y - 0.02],
            ...Array.from({ length: 17 }, (_, i): P2 => [
              r * Math.cos((i / 16) * -Math.PI),
              Y + r * Math.sin((i / 16) * -Math.PI),
            ]),
            [-r - 0.12, Y - 0.02],
            [-0.62, 0.12],
          ],
          0.12,
          { fase: 0.01 },
        ),
        holz('#6b4c34', '#432e1e'),
        [x, 0, 0],
        [0, 90, 0],
      );
    b.nimm(kasten(3.9, 0.05, 1.5, 0.015), holz('#54402c', '#33261a'), [0, 0, 0]);
    b.nimm(
      extr(rundeck(3.1, 1.36, 0.03), 0.06, { fase: 0.01, loecher: [rundeck(2.86, 1.12, 0.01)] }),
      holz('#6b4c34', '#432e1e'),
      [0, 1.95, -0.72],
      [-8, 0, 0],
    );
    for (const s of [-1, 1])
      b.nimm(stab([s * 1.4, 0.02, -0.66], [s * 1.4, 2.5, -0.82], 0.035, 10), holz('#6b4c34', '#432e1e'));
    g.add(b.fertig());
    const blatt = schirm(2.9, 1.16, 1100, { grund: '#ece2ca', rau: 0.9 });
    blatt.mesh.position.set(0, 1.95, -0.725);
    blatt.mesh.rotation.x = -8 * GRAD;
    g.add(blatt.mesh);
    // Ankunftskurve nach William Thomson, 1855: Die Zeichen verlaufen mit dem Quadrat der Kabellänge
    const ZEICHEN: [number, number][] = [
        [0.5, 0.75],
        [1.05, 1.8],
        [2.1, 2.35],
        [2.65, 2.9],
      ],
      DAUER = 5.2;
    const stelle = (s: number): void => {
      const km = 200 + Math.round(s * 38) * 100,
        tau = 0.58 * (km / 3700) ** 2,
        sprung = (t: number): number => {
          if (t <= 0) return 0;
          let q = 1;
          for (let n = 1; n < 30; n++) {
            const x = Math.exp((-n * n * t) / tau);
            q += (n % 2 ? -2 : 2) * x;
            if (x < 1e-5) break;
          }
          return Math.max(0, Math.min(1, q));
        };
      blatt.male((c, B, H) => {
        altern(c, B, H, 6, 0.6);
        c.fillStyle = c.strokeStyle = '#2a2219';
        schrift(c, H * 0.085, 600);
        c.textBaseline = 'middle';
        c.fillText('gesendet', B * 0.04, H * 0.13);
        c.fillText('empfangen', B * 0.04, H * 0.52);
        c.textAlign = 'right';
        c.fillText(`${zahl(km, 0)} Kilometer Kabel`, B * 0.96, H * 0.13);
        c.textAlign = 'left';
        const zug = (f: (t: number) => number, y0: number, h: number, dick: number): void => {
          c.lineWidth = dick;
          c.lineJoin = 'round';
          c.beginPath();
          for (let x = 0; x <= 400; x++)
            c.lineTo(B * (0.04 + 0.92 * (x / 400)), y0 - h * f((x / 400) * DAUER));
          c.stroke();
        };
        zug((t) => (ZEICHEN.some(([a, e]) => t >= a && t < e) ? 1 : 0), H * 0.4, H * 0.17, H * 0.012);
        c.strokeStyle = '#a03a22';
        zug(
          (t) => ZEICHEN.reduce((q, [a, e]) => q + sprung(t - a) - sprung(t - e), 0),
          H * 0.92,
          H * 0.3,
          H * 0.016,
        );
      });
    };
    stelle(0.9);
    return {
      gruppe: g,
      blick: [0.2, 0.36, 1],
      regler: { name: 'Kabel verlängern', wert: 0.9, stelle },
      hinweis:
        'Von außen nach innen: Eisendraht, Hanf, Guttapercha, Kupfer. Die Höhe der empfangenen Kurve ist angepasst; in Wirklichkeit kommt auch viel weniger Strom an.',
    };
  },

  periodensystem: () => {
    const g = new THREE.Group(),
      tafel = new THREE.Group(),
      b = new Bau(),
      BR = 0.4,
      HO = 0.35,
      X = (s: number): number => (s - 4.5) * BR,
      Yz = (r: number): number => (3 - r) * HO;
    // Mendelejews Tabelle von 1871 mit seinen Atomgewichten, die ersten sieben Reihen
    const T: [string, string][][] = [
      [['H', '1']],
      [
        ['Li', '7'],
        ['Be', '9,4'],
        ['B', '11'],
        ['C', '12'],
        ['N', '14'],
        ['O', '16'],
        ['F', '19'],
      ],
      [
        ['Na', '23'],
        ['Mg', '24'],
        ['Al', '27,3'],
        ['Si', '28'],
        ['P', '31'],
        ['S', '32'],
        ['Cl', '35,5'],
      ],
      [
        ['K', '39'],
        ['Ca', '40'],
        ['?', '44'],
        ['Ti', '48'],
        ['V', '51'],
        ['Cr', '52'],
        ['Mn', '55'],
        ['Fe', '56'],
        ['Co', '59'],
        ['Ni', '59'],
      ],
      [
        ['Cu', '63'],
        ['Zn', '65'],
        ['?', '68'],
        ['?', '72'],
        ['As', '75'],
        ['Se', '78'],
        ['Br', '80'],
      ],
      [
        ['Rb', '85'],
        ['Sr', '87'],
        ['Y', '88'],
        ['Zr', '90'],
        ['Nb', '94'],
        ['Mo', '96'],
        ['?', '100'],
        ['Ru', '104'],
        ['Rh', '104'],
        ['Pd', '106'],
      ],
      [
        ['Ag', '108'],
        ['Cd', '112'],
        ['In', '113'],
        ['Sn', '118'],
        ['Sb', '122'],
        ['Te', '125'],
        ['I', '127'],
      ],
    ];
    const B = 10 * BR + 0.14,
      H = 7 * HO + 0.36,
      h = holz('#5d4330', '#38281b');
    b.nimm(kasten(B, H, 0.05, 0.01), holz('#7a5a3c', '#553c27'), [0, 0.06, -0.03]);
    for (const s of [-1, 1])
      b.nimm(kasten(0.07, H + 0.1, 0.16, 0.01), h, [(s * (B + 0.07)) / 2, 0.06, 0.02]).nimm(
        kasten(B + 0.14, 0.07, 0.16, 0.01),
        h,
        [0, 0.06 + (s * (H + 0.07)) / 2, 0.02],
      );
    const stein = (
      sym: string,
      gew: string,
      c: CanvasRenderingContext2D,
      w: number,
      hh: number,
      luecke: boolean,
    ): void => {
      c.fillStyle = luecke ? 'rgba(20,14,9,.62)' : '#ecdfc0';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = luecke ? '#d9b36a' : '#2a1f14';
      c.textAlign = 'center';
      schrift(c, hh * 0.52, 600);
      c.fillText(sym, w / 2, hh * 0.56);
      schrift(c, hh * 0.27, 500);
      c.fillText(gew, w / 2, hh * 0.88);
    };
    const bild = schirm(10 * BR, 7 * HO + 0.24, 1500, { durchsichtig: true });
    bild.male((c, W) => {
      const px = W / (10 * BR),
        o = 0.24 * px;
      ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', '', 'VIII', ''].forEach((t, i) => {
        c.fillStyle = '#e8d9b0';
        c.textAlign = 'center';
        schrift(c, 0.14 * px, 500);
        c.fillText(t, (i + 0.5) * BR * px, 0.17 * px);
      });
      T.forEach((z, r) =>
        z.forEach(([s, w], k) => {
          c.save();
          c.translate((k + 0.05) * BR * px, o + (r + 0.05) * HO * px);
          stein(s, w, c, 0.9 * BR * px, 0.9 * HO * px, s === '?');
          c.restore();
        }),
      );
    });
    T.forEach((z, r) =>
      z.forEach(([s], k) => {
        if (s !== '?') b.nimm(kasten(0.9 * BR, 0.9 * HO, 0.07, 0.008), matt('#dccda8'), [X(k), Yz(r), 0.03]);
      }),
    );
    tafel.add(b.fertig());
    bild.mesh.position.set(0, 0.12, 0.067);
    tafel.add(bild.mesh);
    // Drei Lücken schließen sich: vorhergesagt 1871, gefunden 1875, 1879, 1886
    const neu = (
      [
        ['Ga', '69,9', 4, 2, 1875, 'Gallium', '68'],
        ['Sc', '44', 3, 2, 1879, 'Scandium', '44'],
        ['Ge', '72,3', 4, 3, 1886, 'Germanium', '72'],
      ] as const
    ).map(([s, w, r, k, jahr, name, vor]) => {
      const o = new THREE.Group(),
        kl = schirm(0.9 * BR, 0.9 * HO, 220, { grund: '#e0b95f', metall: 0.15, rau: 0.5 });
      kl.male((c, W, HH) => {
        c.fillStyle = '#e0b95f';
        c.fillRect(0, 0, W, HH);
        c.fillStyle = '#231809';
        c.textAlign = 'center';
        schrift(c, HH * 0.52, 600);
        c.fillText(s, W / 2, HH * 0.56);
        schrift(c, HH * 0.27, 500);
        c.fillText(w, W / 2, HH * 0.88);
      });
      kl.mesh.position.z = 0.042;
      o.add(
        teil(o, (q) => void q.nimm(kasten(0.9 * BR, 0.9 * HO, 0.07, 0.008), messing())),
        kl.mesh,
      );
      o.position.set(X(k), Yz(r), 0.03);
      tafel.add(o);
      return { o, jahr, name, w, vor };
    });
    tafel.rotation.x = -22 * GRAD;
    tafel.position.set(0, 1.45, 0);
    g.add(tafel);
    const f = new Bau();
    for (const s of [-1, 1])
      f.nimm(stab([s * 1.7, 0, 0.55], [s * 1.7, 2.62, -0.52], 0.035, 10), h).nimm(
        stab([s * 1.7, 0, -1.0], [s * 1.7, 2.1, -0.36], 0.03, 10),
        h,
      );
    f.nimm(kasten(3.6, 0.06, 0.16, 0.01), h, [0, 0.17, 0.56]);
    g.add(f.fertig());
    const text = bildtext(g);
    const stelle = (s: number): void => {
      const jahr = 1871 + s * 16;
      let t = '1871: Mendelejew lässt Lücken frei';
      for (const q of neu) {
        const p = klemme((jahr - q.jahr) / 0.9, 0, 1),
          e = 1 - (1 - p) ** 3;
        q.o.visible = p > 0;
        q.o.position.z = 0.03 + (1 - e) * 0.9;
        if (jahr >= q.jahr) t = `${q.jahr}: ${q.name}. Vorhergesagt ${q.vor}, gefunden ${q.w}`;
      }
      text(t);
    };
    stelle(0.4);
    return {
      gruppe: g,
      blick: [0.06, 0.24, 1],
      regler: { name: 'Jahre vergehen', wert: 0.4, stelle },
      hinweis:
        'Die Lücke unter Mangan schloss sich erst 1937. Dieses Element, Technetium, kommt auf der Erde fast nicht vor.',
    };
  },

  verbrennungsmotor: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      KY = 0.95,
      KR = 0.34,
      PL = 1.12,
      KOPF = 2.74,
      block = guss('#6d7276'),
      schnitt = matt('#7a3427', 0.85),
      GAS = 0.385;
    // Ein Zylinder im Schnitt: hintere Hälfte, Schnittflächen rot wie bei Lehrmodellen
    const wand: P2[] = [
      [0.4, 1.5],
      [0.6, 1.5],
      [0.6, KOPF],
      [0.4, KOPF],
    ];
    b.nimm(dreh([...wand, wand[0]!], 60, { ...HALB, knick: 0.4 }), block);
    for (const s of [-1, 1])
      b.nimm(kasten(0.06, KOPF - 1.5, 0.014, 0.001), schnitt, [s * 0.43, (KOPF + 1.5) / 2, 0])
        .nimm(kasten(0.05, KOPF - 1.5, 0.014, 0.001), schnitt, [s * 0.575, (KOPF + 1.5) / 2, 0])
        .nimm(kasten(0.09, KOPF - 1.6, 0.008, 0.001), lack('#3f6f85', 0.2), [s * 0.505, (KOPF + 1.5) / 2, 0]);
    b.nimm(extr(kreis(0.66, 60), 0.06), block, [0, KY, -0.5])
      .nimm(extr(kreis(0.66, 60), 0.5, { loecher: [kreis(0.58, 60)] }), block, [0, KY, -0.25])
      .nimm(extr(kreis(0.66, 60), 0.014, { loecher: [kreis(0.58, 60)] }), schnitt, [0, KY, 0]);
    b.nimm(kasten(1.7, 0.12, 1.2, 0.02), block, [0, 0.06, -0.35]).nimm(
      extr(
        [
          [-0.75, 0.1],
          [0.75, 0.1],
          [0.5, 0.6],
          [-0.5, 0.6],
        ],
        0.3,
        { fase: 0.01 },
      ),
      block,
      [0, 0, -0.4],
    );
    // Zylinderkopf mit zwei Kanälen, Zündkerze
    b.nimm(kasten(1.26, 0.34, 0.62, 0.02), block, [0, KOPF + 0.17, -0.31]).nimm(
      kasten(1.24, 0.32, 0.014, 0.002),
      schnitt,
      [0, KOPF + 0.17, 0],
    );
    for (const [s, f] of [
      [-1, '#2b4753'],
      [1, '#2b211c'],
    ] as const)
      b.nimm(
        rohr(
          [
            [s * 0.2, KOPF - 0.005, 0],
            [s * 0.22, KOPF + 0.12, 0],
            [s * 0.42, KOPF + 0.2, 0],
            [s * 0.64, KOPF + 0.2, 0],
          ],
          0.105,
          { flach: 0.35 },
        ),
        matt(f),
      ).nimm(
        rohr(
          [
            [s * 0.6, KOPF + 0.2, -0.14],
            [s * 0.85, KOPF + 0.2, -0.14],
            [s * 1.05, KOPF + (s < 0 ? 0.42 : 0.02), -0.14],
          ],
          0.11,
        ),
        s < 0 ? lack('#5b7f8f') : stoff('rost', { farbe: '#7a4a30' }),
      );
    b.nimm(zyl(0.045, 0.045, 0.5, 18), stoff('glatt', { farbe: '#efe9dc', rau: 0.25 }), [0, KOPF + 0.3, 0])
      .nimm(zyl(0.07, 0.07, 0.1, 6), stahl(), [0, KOPF + 0.36, 0])
      .nimm(zyl(0.012, 0.012, 0.1, 10), stahl(), [0, KOPF + 0.02, 0])
      .nimm(
        rohr(
          [
            [0, KOPF + 0.55, 0],
            [0.05, KOPF + 0.75, -0.1],
            [0.4, KOPF + 0.85, -0.4],
          ],
          0.02,
        ),
        lack('#a83a2a'),
      );
    for (const s of [-1, 1]) b.nimm(kasten(0.05, 0.5, 0.3, 0.008), block, [s * 0.2, KOPF + 0.62, -0.36]);
    g.add(b.fertig());
    const kolben = teil(g, (q) => {
        q.nimm(
          dreh(
            [
              [0, -0.2],
              [0.33, -0.2],
              [0.395, -0.2],
              [0.395, 0.2],
              [0, 0.2],
            ],
            60,
            { knick: 0.4 },
          ),
          stoff('metall', {
            farbe: '#c9ccce',
            farbe2: '#9ea2a5',
            p: [0.05, 0, 0, 0],
            rau: 0.4,
            metall: 0.55,
          }),
        );
        for (const y of [0.08, 0.13])
          q.nimm(ring(0.396, 0.009, 60, 8), guss('#2f3336'), [0, y, 0], [90, 0, 0]);
        q.nimm(zyl(0.055, 0.055, 0.82, 20), stahl(), [0, 0, 0], [90, 0, 0]);
      }),
      stange = teil(g, (q) => {
        q.nimm(
          extr(
            [
              [-0.05, 0],
              [0.05, 0],
              [0.04, PL],
              [-0.04, PL],
            ],
            0.09,
            { fase: 0.012 },
          ),
          stahl(),
        );
        for (const [y, r] of [
          [0, 0.11],
          [PL, 0.085],
        ] as const)
          q.nimm(zyl(r, r, 0.12, 30), stahl(), [0, y, 0], [90, 0, 0]);
      }),
      kurbel = teil(
        g,
        (q) => {
          for (const z of [-0.12, 0.12])
            q.nimm(
              extr(
                [
                  [-0.09, KR + 0.1],
                  [-0.13, 0],
                  [-0.3, -0.12],
                  [-0.24, -0.34],
                  [0, -0.42],
                  [0.24, -0.34],
                  [0.3, -0.12],
                  [0.13, 0],
                  [0.09, KR + 0.1],
                ],
                0.07,
                { fase: 0.01 },
              ),
              guss('#4b5054'),
              [0, 0, z],
            );
          q.nimm(zyl(0.06, 0.06, 0.32, 20), stahl(), [0, KR, 0], [90, 0, 0]).nimm(
            zyl(0.075, 0.075, 0.85, 22),
            stahl(),
            [0, 0, -0.48],
            [90, 0, 0],
          );
          q.nimm(
            dreh(
              [
                [0.7, -0.07],
                [0.88, -0.07],
                [0.88, 0.07],
                [0.7, 0.07],
                [0.7, -0.07],
              ],
              80,
              { knick: 0.4 },
            ),
            guss('#54595d'),
            [0, 0, -0.82],
            [90, 0, 0],
          );
          for (let i = 0; i < 6; i++)
            q.nimm(
              kasten(0.09, 0.66, 0.06, 0.01),
              guss('#54595d'),
              [0.38 * Math.sin(i * 1.0472), 0.38 * Math.cos(i * 1.0472), -0.82],
              [0, 0, -i * 60],
            );
        },
        [0, KY, 0],
      );
    const ventil = ([-1, 1] as const).map((s) => ({
      s,
      v: teil(
        g,
        (q) =>
          void q.nimm(
            dreh(
              [
                [0, 0],
                [0.115, 0],
                [0.12, 0.02],
                [0.03, 0.06],
                [0.016, 0.12],
                [0.016, 0.72],
                [0, 0.72],
              ],
              30,
            ),
            stahl(),
          ),
        [s * 0.2, KOPF - 0.015, 0],
      ),
      f: teil(g, (q) => void q.nimm(wickel([0, 0, 0], [0, 0.26, 0], 0.055, 6, 0.011), stahl()), [
        s * 0.2,
        KOPF + 0.36,
        0,
      ]),
      n: teil(
        g,
        (q) =>
          void q
            .nimm(
              extr(
                Array.from({ length: 40 }, (_, i): P2 => {
                  const a = (i / 40) * 6.2832,
                    r = 0.085 + 0.085 * Math.max(0, Math.cos(a)) ** 5;
                  return [r * Math.sin(a), -r * Math.cos(a)];
                }),
                0.08,
                { fase: 0.004 },
              ),
              stahl(),
            )
            .nimm(zyl(0.03, 0.03, 0.6, 14), stahl(), [0, 0, -0.25], [90, 0, 0]),
        [s * 0.2, KOPF + 0.86, 0],
      ),
    }));
    const halb: P2[] = Array.from({ length: 31 }, (_, i): P2 => [
        GAS * Math.cos((i / 30) * Math.PI),
        GAS * Math.sin((i / 30) * Math.PI),
      ]),
      gas = new THREE.Mesh(
        extr(halb, 1).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({
          transparent: true,
          opacity: 0.5,
          roughness: 0.6,
          depthWrite: false,
        }),
      ),
      gm = gas.material as THREE.MeshStandardMaterial,
      blitz = new THREE.PointLight('#ffb45a', 0, 3, 2);
    blitz.position.set(0, KOPF - 0.2, 0.3);
    g.add(gas, blitz);
    const text = bildtext(g),
      NAME = ['1. Takt: Ansaugen', '2. Takt: Verdichten', '3. Takt: Arbeiten', '4. Takt: Ausstoßen'],
      FARBE = ['#8fb9c6', '#5f7fb0', '#d9822e', '#6a635e'].map((f) => new THREE.Color(f)),
      aus = new THREE.Color('#000000'),
      an = new THREE.Color('#ff8a28');
    let w = 58 * GRAD,
      tempo = 3,
      takt_ = -1;
    const setze = (): void => {
      const a = w % (Math.PI * 4),
        k = Math.floor(a / Math.PI),
        q = a / Math.PI - k,
        x = KR * Math.sin(a),
        y = KY + KR * Math.cos(a) + Math.sqrt(PL * PL - x * x);
      kolben.position.y = y;
      kurbel.rotation.z = -a;
      stange.position.set(x, KY + KR * Math.cos(a), 0);
      stange.rotation.z = Math.atan2(x, y - (KY + KR * Math.cos(a)));
      const krone = y + 0.2;
      gas.scale.y = KOPF - krone;
      gas.position.y = (KOPF + krone) / 2;
      gm.color.copy(FARBE[k]!);
      gm.opacity = k === 0 ? 0.3 : k === 1 ? 0.3 + 0.45 * q : k === 2 ? 0.92 - 0.35 * q : 0.55;
      gm.emissive.copy(aus).lerp(an, k === 2 ? (1 - q) ** 0.7 * 0.45 : 0);
      blitz.intensity = k === 2 ? 0.55 * (1 - q) : 0;
      for (const { s, v, f, n } of ventil) {
        const auf = k === (s < 0 ? 0 : 3) ? Math.sin(q * Math.PI) ** 0.8 * 0.1 : 0;
        v.position.y = KOPF - 0.015 - auf;
        f.scale.y = 1 - auf * 1.4;
        n.rotation.z = a / 2 - (s < 0 ? 45 : 315) * GRAD;
      }
      if (k !== takt_) {
        takt_ = k;
        text(NAME[k]!);
      }
    };
    setze();
    return {
      gruppe: g,
      blick: [0.22, 0.2, 1],
      laeuft: true,
      takt: (dt) => {
        w += dt * tempo;
        setze();
        return true;
      },
      regler: { name: 'Schneller laufen lassen', wert: 0.3, stelle: (s) => void (tempo = 0.6 + s * 8) },
      hinweis:
        'Schnitt durch einen Zylinder. Nur im dritten Takt treibt das Gas den Kolben, sonst dreht das Schwungrad weiter.',
    };
  },

  telefon: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      Y = 1.02,
      h = holz('#6b3f26', '#3f2417'),
      schw = stoff('glatt', { farbe: '#1f1c1b', rau: 0.3 }),
      N = 90,
      AB = 0.82;
    // Zwei gleiche Kapseln im Schnitt: Membran, Magnet, Spule; dazwischen nur Draht
    const kapsel = (s: number): THREE.Mesh => {
        const o = teil(
          g,
          (q) => {
            const p: P2[] = [
              [0.1, -0.5],
              [0.16, -0.5],
              [0.18, -0.3],
              [0.44, -0.06],
              [0.47, 0.0],
              [0.47, 0.09],
              [0.4, 0.09],
              [0.4, 0.02],
              [0.36, -0.03],
              [0.1, -0.22],
            ];
            q.nimm(dreh([...p, p[0]!], 60, { ...HALB, knick: 0.5 }), schw);
            for (const f of [p, spiegelx(p)]) q.nimm(extr(f, 0.014), matt('#5d4638', 0.6));
            q.nimm(zyl(0.075, 0.075, 0.26, 26), lack('#a83a2a'), [0, -0.17, 0])
              .nimm(zyl(0.075, 0.075, 0.2, 26), lack('#3f7a5c'), [0, -0.4, 0])
              .nimm(zyl(0.05, 0.05, 0.1, 22), stahl(), [0, -0.05, 0]);
            q.nimm(wickel([0, -0.14, 0], [0, -0.02, 0], 0.095, 9, 0.014), kupfer()).nimm(
              zyl(0.09, 0.09, 0.12, 24),
              kupfer(),
              [0, -0.08, 0],
            );
            q.nimm(ring(0.42, 0.02, 60, 8), messing(), [0, 0.075, 0], [90, 0, 0]);
          },
          [s * 1.32, Y, 0],
        );
        o.rotation.z = -s * 90 * GRAD;
        const m = new THREE.Mesh(
          dreh(
            Array.from({ length: 14 }, (_, i): P2 => {
              const q = i / 13;
              return [0.4 * (1 - q), 1 - (1 - q) ** 2];
            }),
            60,
          ),
          stoff('metall', {
            farbe: '#c9ced1',
            farbe2: '#9aa0a4',
            p: [0.05, 0, 0, 0],
            rau: 0.35,
            metall: 0.6,
            doppelseitig: true,
          }),
        );
        m.position.y = 0.06;
        m.castShadow = true;
        o.add(m);
        b.nimm(kasten(0.5, 0.07, 0.6, 0.015), h, [s * 1.2, 0.035, 0])
          .nimm(stab([s * 1.2, 0.05, -0.1], [s * 1.2, Y - 0.24, -0.1], 0.035, 14), messing())
          .nimm(
            rohr(
              [
                [s * 0.82, Y, 0],
                [s * 0.7, Y - 0.35, 0],
                [s * 0.5, Y - 0.42, 0],
              ],
              0.014,
            ),
            kupfer(),
          );
        return m;
      },
      ml = kapsel(-1),
      mr = kapsel(1);
    b.nimm(
      rohr(
        [
          [-0.5, Y - 0.42, 0],
          [0, Y - 0.45, 0],
          [0.5, Y - 0.42, 0],
        ],
        0.014,
      ),
      kupfer(),
    );
    // Dahinter ein Wandapparat aus der Zeit der Handvermittlung
    b.nimm(kasten(0.86, 2.1, 0.07, 0.02), h, [0, 1.35, -1.12])
      .nimm(kasten(0.62, 0.66, 0.3, 0.02), h, [0, 1.62, -0.95])
      .nimm(kasten(0.62, 0.6, 0.26, 0.02), h, [0, 0.82, -0.97])
      .nimm(kasten(0.7, 0.04, 0.42, 0.01), h, [0, 1.14, -0.86], [18, 0, 0]);
    for (const s of [-1, 1]) b.nimm(kugel(0.12, [1, 1, 0.6], 30), messing(), [s * 0.17, 2.12, -1.0]);
    b.nimm(kugel(0.025, [1, 1, 1], 14), messing(), [0, 2.1, -0.98]).nimm(
      dreh(
        kurve(
          [
            [0.05, 0],
            [0.05, 0.12],
            [0.08, 0.2],
            [0.14, 0.26],
          ],
          20,
        ),
        32,
      ),
      schw,
      [0, 1.58, -0.8],
      [68, 0, 0],
    );
    b.nimm(
      rohr(
        [
          [-0.31, 1.75, -0.95],
          [-0.42, 1.75, -0.95],
          [-0.44, 1.7, -0.9],
        ],
        0.015,
      ),
      messing(),
    )
      .nimm(
        dreh(
          kurve(
            [
              [0.05, 0],
              [0.055, 0.08],
              [0.045, 0.32],
              [0.06, 0.4],
              [0.11, 0.44],
              [0.11, 0.5],
            ],
            26,
          ),
          28,
        ),
        schw,
        [-0.45, 1.26, -0.92],
      )
      .nimm(
        rohr(
          [
            [-0.45, 1.26, -0.92],
            [-0.5, 0.9, -0.85],
            [-0.36, 0.72, -0.86],
            [-0.3, 0.85, -0.9],
          ],
          0.012,
        ),
        stoff('gewebe', { farbe: '#4a6a4f', farbe2: '#30463a', skala: 5 }),
      );
    b.nimm(zyl(0.02, 0.02, 0.12, 12), stahl(), [0.37, 1.55, -0.95], [0, 0, 90])
      .nimm(kasten(0.03, 0.2, 0.03, 0.005), stahl(), [0.43, 1.47, -0.95])
      .nimm(zyl(0.03, 0.026, 0.12, 16), h, [0.49, 1.38, -0.95], [0, 0, 90]);
    b.nimm(kasten(1.1, 0.08, 0.5, 0.02), h, [0, 0.04, -1.1]).nimm(
      kasten(0.1, 0.4, 0.1, 0.01),
      h,
      [0, 0.24, -1.12],
    );
    g.add(b.fertig());
    const linie = new Faeden(N, 0.016, lack('#d98a3a')),
      wellen = Array.from({ length: 10 }, () => {
        const m = new THREE.Mesh(
          ring(1, 0.018, 60, 6),
          new THREE.MeshStandardMaterial({
            color: '#9fb4ba',
            transparent: true,
            roughness: 0.6,
            depthWrite: false,
          }),
        );
        m.rotation.y = Math.PI / 2;
        g.add(m);
        return m;
      });
    g.add(linie.netz);
    let f = 1.6,
      ph = 0;
    const setze = (dt: number): void => {
      ph += dt * f * 4;
      const a = 0.055 * Math.sin(ph);
      ml.scale.y = Math.abs(a) < 0.001 ? 0.001 : a;
      mr.scale.y = -0.055 * Math.sin(ph - f * 2.4) || 0.001;
      let v: V3 | null = null;
      for (let i = 0; i <= N; i++) {
        const q = i / N,
          p: V3 = [
            -AB + q * 2 * AB,
            Y + 0.05 + 0.2 * Math.sin(ph - q * f * 7) * Math.min(1, q * 6, (1 - q) * 6),
            0,
          ];
        if (v) linie.setze(i - 1, v, p);
        v = p;
      }
      wellen.forEach((m, i) => {
        const links = i < 5,
          q = ((ph / (Math.PI * 2)) * 0.5 + (i % 5) / 5) % 1,
          d = links ? 1 - q : q;
        m.position.set((links ? -1 : 1) * (1.5 + d * 0.85), Y, 0);
        m.scale.setScalar(0.22 + d * 0.32);
        (m.material as THREE.MeshStandardMaterial).opacity =
          0.75 * Math.sin(Math.PI * (0.08 + 0.92 * (1 - d))) * (d > 0.96 ? 0 : 1);
      });
    };
    const text = bildtext(g),
      stelle = (s: number): void => {
        f = 0.8 + s * 2;
        text(`${zahl(Math.round(110 * 2 ** (s * 3)), 0)} Schwingungen in der Sekunde`);
      };
    stelle(0.4);
    setze(0.3);
    return {
      gruppe: g,
      blick: [0.16, 0.26, 1],
      laeuft: true,
      takt: (dt) => {
        setze(dt);
        return true;
      },
      regler: { name: 'Höherer Ton', wert: 0.4, stelle },
      hinweis:
        'Links wird gesprochen, rechts gehört. Beide Kapseln sind gleich gebaut, Bewegung in Zeitlupe.',
    };
  },

  kuehlung: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#8a6a45', '#5a4229'),
      innen = matt('#e2e0d8', 0.55),
      kork = stoff('rinde', { farbe: '#a07a4c', farbe2: '#6f5230', relief: 0.5 });
    // Links der gedämmte Kasten, rechts Verdichter und Verflüssiger
    const wand = (bb: number, hh: number, t: number, p: V3): void =>
      void b.nimm(kasten(bb, hh, t, 0.015), h, p);
    wand(1.86, 0.14, 1.0, [-0.75, 0.19, 0]);
    wand(1.86, 0.14, 1.0, [-0.75, 2.03, 0]);
    wand(0.14, 1.7, 1.0, [-1.61, 1.11, 0]);
    wand(0.14, 1.7, 1.0, [0.11, 1.11, 0]);
    wand(1.6, 1.7, 0.12, [-0.75, 1.11, -0.44]);
    b.nimm(kasten(1.58, 1.7, 0.02, 0.002), innen, [-0.75, 1.11, -0.37])
      .nimm(kasten(1.58, 0.02, 0.86, 0.002), innen, [-0.75, 0.27, 0.05])
      .nimm(kasten(1.58, 0.02, 0.86, 0.002), innen, [-0.75, 1.95, 0.05]);
    for (const x of [-1.53, 0.03]) b.nimm(kasten(0.02, 1.68, 0.86, 0.002), innen, [x, 1.11, 0.05]);
    for (const [x, y, bb, hh] of [
      [-0.75, 0.19, 1.8, 0.07],
      [-0.75, 2.03, 1.8, 0.07],
      [-1.61, 1.11, 0.07, 1.78],
      [0.11, 1.11, 0.07, 1.78],
    ] as const)
      b.nimm(kasten(bb, hh, 0.012, 0.001), kork, [x, y, 0.5]);
    for (let i = 0; i < 9; i++)
      b.nimm(stab([-1.5 + i * 0.185, 0.98, -0.33], [-1.5 + i * 0.185, 0.98, 0.42], 0.01, 6), stahl());
    b.nimm(stab([-1.52, 0.98, 0.42], [0.02, 0.98, 0.42], 0.013, 8), stahl());
    // Milch, Fleisch, Orangen
    b.nimm(
      dreh(
        kurve(
          [
            [0, 0],
            [0.11, 0],
            [0.12, 0.04],
            [0.12, 0.26],
            [0.055, 0.38],
            [0.05, 0.48],
            [0.065, 0.5],
            [0, 0.5],
          ],
          30,
        ),
        32,
      ),
      stoff('glatt', { farbe: '#efece2', rau: 0.15 }),
      [-1.25, 0.28, 0.15],
    )
      .nimm(
        unruhe(kugel(0.22, [1.35, 0.72, 0.9], 26), 0.05, 5, 4),
        stoff('glatt', { farbe: '#8a4f40', rau: 0.7 }),
        [-0.72, 0.43, 0.1],
        [0, 20, 8],
      )
      .nimm(
        rohr(
          [
            [-0.45, 0.46, 0.05],
            [-0.32, 0.5, 0.03],
          ],
          0.035,
        ),
        'knochen',
      );
    for (const [x, y, z] of [
      [-0.14, 0.38, 0.2],
      [-0.28, 0.38, 0.32],
      [-0.2, 0.38, 0.0],
      [-0.2, 0.55, 0.17],
    ] as const)
      b.nimm(kugel(0.1, [1, 0.95, 1], 24), stoff('glatt', { farbe: '#d9822e', rau: 0.55 }), [x, y, z]);
    // Verdichter: Zylinder, Schwungrad
    b.nimm(kasten(1.5, 0.12, 0.9, 0.02), guss(), [1.15, 0.06, 0])
      .nimm(
        dreh(
          [
            [0.14, 0],
            [0.2, 0],
            [0.2, 0.42],
            [0.14, 0.42],
            [0.14, 0],
          ],
          40,
          { knick: 0.4 },
        ),
        guss('#6d7276'),
        [0.75, 0.62, 0],
      )
      .nimm(zyl(0.21, 0.21, 0.07, 40), guss('#6d7276'), [0.75, 1.07, 0])
      .nimm(
        extr(
          [
            [-0.2, 0],
            [0.2, 0],
            [0.13, 0.5],
            [-0.13, 0.5],
          ],
          0.3,
          { fase: 0.015 },
        ),
        guss('#6d7276'),
        [0.75, 0.12, 0],
      );
    // Rohrweg: Verdichter, warme Schlange, Ventil, kalte Schlange, zurück
    const P: V3[] = [
      [0.85, 1.1, 0],
      [0.92, 1.3, 0],
      [1.2, 1.9, 0],
      [1.35, 2.1, 0],
    ];
    for (let i = 0; i < 5; i++) {
      const y = 2.1 - i * 0.27,
        a = i % 2 ? 2.05 : 1.35,
        e = i % 2 ? 1.35 : 2.05;
      P.push([a + Math.sign(e - a) * 0.12, y, 0], [(a + e) / 2, y, 0], [e - Math.sign(e - a) * 0.12, y, 0]);
      if (i < 4) P.push([e, y - 0.135, 0]);
    }
    P.push(
      [2.12, 0.85, -0.15],
      [1.8, 0.62, -0.38],
      [1.1, 0.75, -0.5],
      [0.5, 1.5, -0.35],
      [0.34, 1.76, -0.1],
      [0.12, 1.76, -0.05],
    );
    for (let i = 0; i < 4; i++) {
      const y = 1.76 - i * 0.15,
        a = i % 2 ? -1.35 : -0.05,
        e = i % 2 ? -0.05 : -1.35;
      P.push(
        [a + Math.sign(e - a) * 0.1, y, -0.12],
        [(a + e) / 2, y, -0.12],
        [e - Math.sign(e - a) * 0.1, y, -0.12],
      );
      if (i < 3) P.push([e, y - 0.075, -0.12]);
    }
    P.push([0.12, 1.31, -0.05], [0.35, 1.22, 0], [0.58, 1.15, 0], [0.66, 1.1, 0]);
    const weg = new THREE.CatmullRomCurve3(
        P.map((p) => new THREE.Vector3(...p)),
        false,
        'centripetal',
      ),
      NP = 700,
      pkt = weg.getSpacedPoints(NP),
      xs = (f: (p: THREE.Vector3) => boolean): number => pkt.findIndex(f) / NP,
      uv = xs((p) => p.y < 0.87 && p.x > 2.0),
      ue = xs((p) => p.z < -0.05 && p.x < 0.3 && p.y > 1.7);
    b.nimm(
      rohr(
        pkt.filter((_, i) => i % 5 === 0).map((p): V3 => [p.x, p.y, p.z]),
        0.045,
        { seg: 12, stuecke: 420 },
      ),
      klar('#d9e8e6', 0.3),
    );
    for (const x of [1.28, 2.12]) b.nimm(stab([x, 0.1, 0.08], [x, 2.25, 0.08], 0.02, 8), stahl());
    b.nimm(zyl(0.075, 0.075, 0.14, 24), messing(), [0.34, 1.76, -0.1], [0, 0, 90])
      .nimm(zyl(0.02, 0.02, 0.16, 12), messing(), [0.34, 1.88, -0.1])
      .nimm(ring(0.07, 0.014, 26, 8), messing(), [0.34, 1.97, -0.1], [90, 0, 0]);
    g.add(b.fertig());
    const eis = new THREE.Mesh(
      rohr(
        pkt
          .filter((_, i) => i / NP > ue + 0.012 && i / NP < 0.955 && i % 5 === 0)
          .map((p): V3 => [p.x, p.y, p.z]),
        0.075,
        { seg: 12, stuecke: 260 },
      ),
      new THREE.MeshStandardMaterial({ color: '#eef5f7', roughness: 0.95, transparent: true, opacity: 0.8 }),
    );
    eis.userData.unberuecksichtigt = true;
    verforme(eis.geometry, (v) => {
      v.x += 0.008 * Math.sin(v.x * 90 + v.y * 70);
      v.y += 0.01 * Math.sin(v.x * 74 + v.z * 95);
    });
    g.add(eis);
    const rad = teil(
        g,
        (q) => {
          q.nimm(
            dreh(
              [
                [0.3, -0.05],
                [0.4, -0.05],
                [0.4, 0.05],
                [0.3, 0.05],
                [0.3, -0.05],
              ],
              60,
              { knick: 0.4 },
            ),
            guss(),
            [0, 0, 0],
            [90, 0, 0],
          ).nimm(zyl(0.05, 0.05, 0.6, 18), stahl(), [0, 0, -0.2], [90, 0, 0]);
          for (let i = 0; i < 5; i++)
            q.nimm(
              kasten(0.05, 0.3, 0.04, 0.008),
              guss(),
              [0.16 * Math.sin(i * 1.2566), 0.16 * Math.cos(i * 1.2566), 0],
              [0, 0, -i * 72],
            );
          q.nimm(zyl(0.025, 0.025, 0.12, 12), stahl(), [0, 0.12, 0.08], [90, 0, 0]);
        },
        [1.35, 0.52, 0.3],
      ),
      st = new THREE.Mesh(zyl(0.022, 0.022, 1, 12).translate(0, 0.5, 0), stahl()),
      kol = teil(g, (q) => void q.nimm(zyl(0.03, 0.03, 0.3, 14), stahl()), [0.75, 0.5, 0.0]);
    g.add(st);
    // Kältemittel: dicht als Flüssigkeit, weit auseinander als Gas
    const NK = 150,
      perl = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.031, 10, 8),
        new THREE.MeshStandardMaterial({ roughness: 0.4 }),
        NK,
      ),
      o = new THREE.Object3D(),
      dichte = (u: number): number =>
        u < uv * 0.45
          ? 1
          : u < uv
            ? 1 + 3 * ((u - uv * 0.45) / (uv * 0.55))
            : u < ue
              ? 4
              : 1 + 2.6 * Math.max(0, 1 - (u - ue) / 0.3),
      summe: number[] = [0];
    for (let i = 1; i <= 400; i++) summe.push(summe[i - 1]! + dichte(i / 400));
    const heiss = new THREE.Color('#d9502a'),
      warm = new THREE.Color('#dba04a'),
      kalt = new THREE.Color('#5a9fc8'),
      kuehl = new THREE.Color('#a9cbd6'),
      farbe = new THREE.Color();
    perl.frustumCulled = false;
    g.add(perl);
    let s0 = 0.6,
      lauf = 0;
    const text = bildtext(g);
    const setze = (dt: number): void => {
      lauf += dt * s0;
      for (let i = 0; i < NK; i++) {
        const ziel = ((i / NK + lauf * 0.07) % 1) * summe[400]!;
        let a = 0,
          e = 400;
        while (e - a > 1) {
          const m = (a + e) >> 1;
          if (summe[m]! < ziel) a = m;
          else e = m;
        }
        const u = (a + (ziel - summe[a]!) / (summe[e]! - summe[a]! || 1)) / 400,
          p = pkt[Math.min(NP, Math.round(u * NP))]!;
        o.position.copy(p);
        o.updateMatrix();
        perl.setMatrixAt(i, o.matrix);
        if (u < uv) farbe.copy(heiss).lerp(warm, u / uv);
        else if (u < ue) farbe.copy(warm);
        else farbe.copy(kalt).lerp(kuehl, (u - ue) / (1 - ue));
        perl.setColorAt(i, farbe.lerp(kuehl, 1 - Math.min(1, s0 * 3)));
      }
      perl.instanceMatrix.needsUpdate = true;
      if (perl.instanceColor) perl.instanceColor.needsUpdate = true;
      rad.rotation.z = -lauf * 6;
      const kx = 1.35 + 0.12 * Math.sin(lauf * 6),
        ky = 0.52 + 0.12 * Math.cos(lauf * 6);
      kol.position.y = 0.52 + 0.06 * Math.cos(lauf * 6);
      spanne(st, 0.75, kol.position.y - 0.12, kx, ky, 1);
      st.position.z = 0.36;
    };
    const stelle = (s: number): void => {
      s0 = s;
      const t = Math.round(20 - 38 * s);
      eis.visible = t < 2;
      (eis.material as THREE.MeshStandardMaterial).opacity = klemme((2 - t) / 14, 0, 0.85);
      text(
        s < 0.03
          ? 'Verdichter aus: überall 20 °C'
          : `Innen ${zahl(t, 0)} °C, die warme Schlange ${Math.round(20 + 28 * s)} °C`,
      );
      setze(0);
    };
    stelle(0.6);
    return {
      gruppe: g,
      blick: [0.1, 0.2, 1],
      laeuft: true,
      takt: (dt) => {
        setze(dt);
        return true;
      },
      regler: { name: 'Verdichter schneller', wert: 0.6, stelle },
      hinweis:
        'Die Kugeln stehen für das Kältemittel. Hinter dem Ventil verdampft es und nimmt dabei Wärme auf, außen gibt es sie wieder ab.',
    };
  },

  phonograph: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      Y = 0.78,
      h = holz('#6b3f26', '#3f2417'),
      eisen = guss('#33383b'),
      zinn = stoff('metall', {
        farbe: '#c9cdd0',
        farbe2: '#a2a8ac',
        p: [0.04, 0, 0, 0],
        rau: 0.36,
        metall: 0.65,
      });
    b.nimm(kasten(3.0, 0.12, 1.3, 0.03), h, [0, 0.06, -0.1]);
    for (const x of [-0.95, 0.95])
      b.nimm(
        extr(
          [
            [-0.3, 0],
            [0.3, 0],
            [0.12, Y - 0.2],
            [0.1, Y + 0.09],
            [-0.1, Y + 0.09],
            [-0.12, Y - 0.2],
          ],
          0.09,
          { fase: 0.012 },
        ),
        eisen,
        [x, 0.12, 0],
        [0, 90, 0],
      );
    // Sprechkapsel vorn, Wiedergabekapsel hinten
    for (const s of [1, -1]) {
      b.nimm(
        dreh(
          kurve(
            [
              [0.06, 0],
              [0.15, 0.04],
              [0.17, 0.1],
              [0.12, 0.16],
              [0.16, 0.26],
            ],
            24,
          ),
          36,
        ),
        s > 0 ? stoff('glatt', { farbe: '#231d1a', rau: 0.3 }) : messing(),
        [0, Y, s * 0.52],
        [s * 90, 0, 0],
      ).nimm(ring(0.16, 0.018, 40, 8), messing(), [0, Y, s * 0.6]);
      b.nimm(
        extr(
          [
            [-0.09, 0],
            [0.09, 0],
            [0.05, Y - 0.24],
            [-0.05, Y - 0.24],
          ],
          0.05,
          { fase: 0.008 },
        ),
        messing(),
        [0, 0.12, s * 0.58],
      );
    }
    g.add(b.fertig());
    const walze = teil(
      g,
      (q) => {
        q.nimm(zyl(0.032, 0.032, 3.1, 18), stahl(), [0.1, 0, 0], [0, 0, 90]).nimm(
          wickel([-1.35, 0, 0], [-0.62, 0, 0], 0.034, 26, 0.007),
          stahl(),
        );
        q.nimm(zyl(0.4, 0.4, 0.92, 72), messing(), [0, 0, 0], [0, 0, 90])
          .nimm(zyl(0.406, 0.406, 0.8, 72, 0.001), zinn, [0, 0, 0], [0, 0, 90])
          .nimm(wickel([-0.38, 0, 0], [0.1, 0, 0], 0.407, 22, 0.0035, { seg: 5 }), matt('#7d8387', 0.4));
        q.nimm(kasten(0.8, 0.012, 0.05, 0.003), messing(), [0, 0.41, 0]);
        q.nimm(
          dreh(
            [
              [0.42, -0.05],
              [0.52, -0.05],
              [0.52, 0.05],
              [0.42, 0.05],
              [0.42, -0.05],
            ],
            64,
            { knick: 0.4 },
          ),
          eisen,
          [-1.5, 0, 0],
          [0, 0, 90],
        );
        for (let i = 0; i < 6; i++)
          q.nimm(
            kasten(0.06, 0.46, 0.05, 0.01),
            eisen,
            [-1.5, 0.22 * Math.cos(i * 1.0472), 0.22 * Math.sin(i * 1.0472)],
            [i * 60, 0, 0],
          );
        q.nimm(kasten(0.035, 0.36, 0.06, 0.008), eisen, [1.62, 0.15, 0]).nimm(
          zyl(0.04, 0.034, 0.24, 18),
          h,
          [1.75, 0.3, 0],
          [0, 0, 90],
        );
      },
      [0, Y, 0],
    );
    // Die Rille im Schnitt, vergrößert: Der Schall steckt in ihrer Tiefe
    const NX = 220,
      L = 2.7,
      geo = new THREE.BufferGeometry(),
      pos = new Float32Array(NX * 4 * 3),
      idx: number[] = [],
      ton = (u: number): number =>
        0.5 * Math.sin(u * 11) +
        0.34 * Math.sin(u * 17.3 + 1) * Math.sin(u * 1.9) +
        0.22 * Math.sin(u * 31) * Math.max(0, Math.sin(u * 2.6 + 0.6));
    for (let i = 0; i < NX - 1; i++)
      for (let k = 0; k < 3; k++) {
        const a = i * 4 + k;
        idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const rille = new THREE.Mesh(geo, stoff('glatt', { farbe: '#7b8286', rau: 0.42, metall: 0.35 })),
      Z = 1.12;
    rille.castShadow = rille.receiveShadow = true;
    rille.position.set(0, 0, Z);
    g.add(rille);
    const nadel = teil(
      g,
      (q) => {
        q.nimm(
          dreh(
            [
              [0, 0],
              [0.035, 0.13],
              [0.035, 0.36],
              [0, 0.36],
            ],
            20,
          ),
          stahl(),
        ).nimm(zyl(0.34, 0.34, 0.016, 60), messing(), [0, 0.37, 0]);
      },
      [0, 0, Z],
    );
    teil(g, (q) => void q.nimm(ring(0.36, 0.025, 60, 8), eisen, [0, 0.62, Z], [90, 0, 0]));
    let w = 0;
    const setze = (dt: number): void => {
      w += dt;
      const p = (w * 0.05) % 1,
        v = p < 0.5 ? p * 2 : 2 - p * 2;
      walze.position.x = -0.18 + v * 0.36;
      walze.rotation.x = -v * 0.36 * 30 * 2;
      for (let i = 0; i < NX; i++) {
        const x = (i / (NX - 1) - 0.5) * L,
          y = 0.2 + 0.075 * ton((x + w * 0.42) * 1.6);
        [
          [y, -0.24],
          [y, 0.12],
          [0.0, 0.12],
          [0.0, 0.12],
        ].forEach(([yy, zz], k) => {
          const a = (i * 4 + k) * 3;
          pos[a] = x;
          pos[a + 1] = yy!;
          pos[a + 2] = zz!;
        });
      }
      geo.getAttribute('position').needsUpdate = true;
      geo.computeVertexNormals();
      nadel.position.y = 0.2 + 0.075 * ton(w * 0.42 * 1.6);
    };
    setze(0.6);
    geo.computeBoundingSphere();
    return {
      gruppe: g,
      blick: [0.16, 0.4, 1],
      laeuft: true,
      takt: (dt) => {
        setze(dt);
        return true;
      },
      hinweis:
        'Vorn die Rille im Schnitt, stark vergrößert: Je lauter der Ton, desto stärker schwankt ihre Tiefe. Die Nadel überträgt das auf die Membran.',
    };
  },

  gluehlampe: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#6b3f26', '#3f2417'),
      m = messing(),
      Y = 0.62;
    // Kolben mit Glasspitze, von der die Luftpumpe abgeschmolzen wurde
    b.nimm(
      dreh(
        kurve(
          [
            [0.17, 0],
            [0.18, 0.14],
            [0.27, 0.36],
            [0.46, 0.72],
            [0.52, 1.05],
            [0.42, 1.38],
            [0.2, 1.6],
            [0.045, 1.68],
            [0.02, 1.76],
            [0, 1.78],
          ],
          70,
        ),
        64,
      ),
      klar('#dfeae6', 0.14),
      [0, Y, 0],
    );
    b.nimm(
      dreh(
        kurve(
          [
            [0.15, 0],
            [0.13, 0.14],
            [0.055, 0.24],
            [0.045, 0.46],
            [0.07, 0.52],
            [0, 0.54],
          ],
          40,
        ),
        30,
      ),
      klar('#dfeae6', 0.32),
      [0, Y, 0],
    );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [s * 0.03, Y + 0.05, 0],
            [s * 0.03, Y + 0.5, 0],
            [s * 0.09, Y + 0.66, 0],
            [s * 0.11, Y + 0.72, 0],
          ],
          0.008,
        ),
        stahl(),
      ).nimm(kugel(0.022, [1, 1.5, 1], 14), kupfer(), [s * 0.11, Y + 0.73, 0]);
    // Schraubsockel und Fassung
    b.nimm(zyl(0.175, 0.175, 0.24, 44), m, [0, Y - 0.08, 0]).nimm(
      wickel([0, Y - 0.2, 0], [0, Y + 0.02, 0], 0.18, 4, 0.022),
      m,
    );
    b.nimm(
      dreh(
        kurve(
          [
            [0.2, 0.0],
            [0.26, 0.04],
            [0.27, 0.2],
            [0.22, 0.3],
            [0.225, 0.36],
          ],
          24,
        ),
        44,
      ),
      m,
      [0, 0.14, 0],
    )
      .nimm(zyl(0.02, 0.02, 0.24, 12), stahl(), [0.34, 0.3, 0], [0, 0, 90])
      .nimm(kasten(0.02, 0.09, 0.13, 0.008), stoff('glatt', { farbe: '#1f1c1b', rau: 0.3 }), [0.46, 0.3, 0]);
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.62, 0],
          [0.64, 0.03],
          [0.6, 0.1],
          [0.5, 0.14],
          [0, 0.14],
        ],
        60,
      ),
      h,
    );
    for (const s of [-1, 1])
      b.nimm(
        dreh(
          [
            [0.045, 0],
            [0.045, 0.06],
            [0.02, 0.08],
            [0.04, 0.13],
            [0, 0.14],
          ],
          22,
        ),
        m,
        [s * 0.36, 0.12, 0.3],
      ).nimm(
        rohr(
          [
            [s * 0.36, 0.17, 0.3],
            [s * 0.55, 0.12, 0.55],
            [s * 0.75, 0.02, 0.75],
            [s * 1.2, 0.015, 0.95],
          ],
          0.018,
        ),
        stoff('gewebe', { farbe: '#6a7f4c', farbe2: '#48583a', skala: 5 }),
      );
    // Bambus, die verkohlten Fäden, ein zerbrochener Fächer als Vorrat
    const bam = stoff('glatt', { farbe: '#c9ab62', rau: 0.45 });
    b.nimm(
      rohr(
        [
          [0.95, 0.1, -0.35],
          [1.75, 0.1, -0.1],
        ],
        0.1,
      ),
      bam,
    );
    for (const t of [0.12, 0.62])
      b.nimm(ring(0.1, 0.012, 34, 8), matt('#a3874a'), [0.95 + 0.8 * t, 0.1, -0.35 + 0.25 * t], [0, 73, 0]);
    for (let i = 0; i < 5; i++)
      b.nimm(
        rohr(
          [
            [1.0 + i * 0.09, 0.012, 0.28 - i * 0.02],
            [1.3 + i * 0.09, 0.03, 0.34 - i * 0.02],
            [1.65 + i * 0.05, 0.012, 0.3 + i * 0.03],
          ],
          0.007,
        ),
        i > 2 ? matt('#1d1a18') : bam,
      );
    g.add(b.fertig());
    const faden = new THREE.Mesh(
        rohr(
          [
            [-0.11, 0.73, 0],
            [-0.13, 0.9, 0],
            [-0.17, 1.1, 0],
            [-0.13, 1.3, 0],
            [0, 1.38, 0],
            [0.13, 1.3, 0],
            [0.17, 1.1, 0],
            [0.13, 0.9, 0],
            [0.11, 0.73, 0],
          ],
          0.0125,
          { stuecke: 90 },
        ),
        new THREE.MeshStandardMaterial({ color: '#17130f', emissive: '#000000', roughness: 0.8 }),
      ),
      licht = new THREE.PointLight('#ffc27a', 0, 7, 1.7),
      hof = new THREE.Sprite(
        new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
    faden.position.y = Y;
    licht.position.set(0, Y + 1.05, 0.05);
    {
      const k = document.createElement('canvas');
      k.width = k.height = 128;
      const c = k.getContext('2d')!,
        v = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      v.addColorStop(0, 'rgba(255,214,150,.55)');
      v.addColorStop(0.35, 'rgba(255,180,90,.16)');
      v.addColorStop(1, 'rgba(255,160,60,0)');
      c.fillStyle = v;
      c.fillRect(0, 0, 128, 128);
      (hof.material as THREE.SpriteMaterial).map = new THREE.CanvasTexture(k);
    }
    hof.position.copy(licht.position);
    hof.scale.setScalar(1.5);
    g.add(faden, licht, hof);
    const text = bildtext(g),
      stufen = ['#000000', '#5a0c00', '#c8340a', '#ff8126', '#ffc676', '#ffe2b0'].map(
        (f) => new THREE.Color(f),
      ),
      em = faden.material as THREE.MeshStandardMaterial;
    const stelle = (s: number): void => {
      const k = klemme(s * 5.4 - 0.4, 0, 4.999),
        i = Math.floor(k);
      em.emissive.copy(stufen[i]!).lerp(stufen[i + 1]!, k - i);
      em.emissiveIntensity = 0.7 + s * s * 2.4;
      licht.intensity = 5 * s ** 3;
      hof.visible = s > 0.35;
      (hof.material as THREE.SpriteMaterial).opacity = klemme((s - 0.35) / 0.65, 0, 1);
      text(
        `${Math.round(s * 110)} Volt: ${s < 0.08 ? 'dunkel' : s < 0.36 ? 'dunkle Rotglut, nur warm' : s < 0.68 ? 'orange, wenig Licht' : 'helles, gelbes Licht'}`,
      );
    };
    stelle(0.92);
    return {
      gruppe: g,
      blick: [0.16, 0.26, 1],
      regler: { name: 'Spannung', wert: 0.92, stelle },
      hinweis: 'Der Kohlefaden stammt aus Bambus. Rechts liegen gespaltene und verkohlte Fasern.',
    };
  },

  stromnetz: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(17),
      ziegel = (f: string, f2: string): THREE.Material => stoff('mauer', { farbe: f, farbe2: f2, skala: 5 }),
      rohr_ = guss('#3a3f43');
    // Links das Kraftwerk, unter dem Pflaster die Leitungen, rechts die angeschlossenen Häuser
    b.nimm(
      kasten(4.4, 0.3, 2.3, 0.02),
      stoff('erde', { farbe: '#5a4836', farbe2: '#3f3226' }),
      [0, -0.17, 0],
    ).nimm(kasten(4.42, 0.05, 2.32, 0.01), matt('#6f6b64', 0.9), [0, 0, 0]);
    for (const x of [-0.55, 1.03])
      b.nimm(kasten(0.34, 0.012, 2.3, 0.002), matt('#4d4a46', 0.95), [x, 0.03, 0]);
    b.nimm(kasten(4.4, 0.012, 0.34, 0.002), matt('#4d4a46', 0.95), [0, 0.031, 0.02]);
    for (const [y, r] of [
      [-0.12, 0.032],
      [-0.22, 0.032],
    ] as const)
      b.nimm(stab([-1.6, y, 1.155], [2.1, y, 1.155], r, 14), rohr_).nimm(
        stab([-1.6, y, 1.17], [2.12, y, 1.17], 0.018, 10),
        kupfer(),
      );
    for (const x of [-0.2, 0.55, 1.45, 2.0])
      b.nimm(stab([x, -0.12, 1.15], [x, 0.04, 1.12], 0.018, 10), kupfer());
    // Haus des Generators, vorn offen
    b.nimm(kasten(1.3, 0.05, 1.1, 0.005), matt('#7a766d', 0.9), [-1.5, 0.05, 0.5])
      .nimm(kasten(1.3, 1.1, 0.06, 0.006), ziegel('#8f4a36', '#743a2a'), [-1.5, 0.6, -0.02])
      .nimm(kasten(0.06, 1.1, 1.0, 0.006), ziegel('#8f4a36', '#743a2a'), [-2.13, 0.6, 0.48])
      .nimm(kasten(1.36, 0.05, 0.62, 0.006), matt('#4b4540', 0.9), [-1.5, 1.17, 0.26]);
    b.nimm(kasten(1.3, 0.9, 0.9, 0.01), ziegel('#8f4a36', '#743a2a'), [-1.5, 0.48, -0.55]);
    for (const x of [-1.85, -1.2])
      b.nimm(zyl(0.1, 0.075, 1.6, 22), ziegel('#7a3f30', '#5f3024'), [x, 1.7, -0.6]).nimm(
        ring(0.078, 0.016, 26, 8),
        matt('#4b4540'),
        [x, 2.48, -0.6],
        [90, 0, 0],
      );
    // „Jumbo“: Feldmagnete liegend, Läufer, Dampfzylinder
    for (const y of [0.22, 0.6]) {
      b.nimm(kasten(0.46, 0.11, 0.3, 0.02), rohr_, [-1.38, y, 0.62]);
      for (const zz of [0.52, 0.72])
        b.nimm(
          zyl(0.055, 0.055, 0.42, 20),
          stoff('gewebe', { farbe: '#8d5a34', farbe2: '#6a3f22', skala: 7 }),
          [-1.02, y, zz],
          [0, 0, 90],
        );
    }
    b.nimm(kasten(0.07, 0.52, 0.34, 0.01), rohr_, [-0.8, 0.41, 0.62]).nimm(
      zyl(0.1, 0.1, 0.34, 24),
      guss('#6d7276'),
      [-1.95, 0.41, 0.72],
      [90, 0, 0],
    );
    // Häuserblöcke
    const haeuser: [number, number, number, number, string, string][] = [
        [0.24, -0.62, 0.86, 1.1, '#9a5a42', '#7d4633'],
        [1.72, -0.62, 0.8, 1.42, '#a98a68', '#8a6e50'],
        [0.24, 0.62, 0.72, 0.78, '#8b7a66', '#6d5f4f'],
        [1.72, 0.62, 0.8, 0.94, '#8f4a36', '#743a2a'],
      ],
      fenster: THREE.Matrix4[] = [],
      o = new THREE.Object3D();
    for (const [x, zz, br, h, f, f2] of haeuser) {
      const t = 0.7;
      b.nimm(kasten(br, h, t, 0.01), ziegel(f, f2), [x, h / 2 + 0.03, zz]).nimm(
        kasten(br + 0.06, 0.05, t + 0.06, 0.01),
        matt('#5b534a'),
        [x, h + 0.05, zz],
      );
      const et = Math.round(h / 0.3),
        sp = Math.round(br / 0.17);
      for (let e = 0; e < et; e++)
        for (let k = 0; k < sp; k++)
          for (const [dx, dz, w] of [
            [0, t / 2 + 0.004, 0],
            [br / 2 + 0.004, 0, 90],
          ] as const) {
            const q = ((k + 0.5) / sp - 0.5) * (w ? t : br) * 0.92;
            o.position.set(x + dx + (w ? 0 : q), 0.2 + e * 0.29, zz + dz + (w ? q : 0));
            o.rotation.set(0, w * GRAD, 0);
            o.updateMatrix();
            fenster.push(o.matrix.clone());
          }
    }
    g.add(b.fertig());
    const N = fenster.length,
      folge = Array.from({ length: N }, (_, i) => i).sort(() => z() - 0.5),
      scheibe = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.075, 0.14),
        new THREE.MeshBasicMaterial(),
        N,
      ),
      an = new THREE.Color('#ffce7a'),
      aus = new THREE.Color('#1c2328');
    fenster.forEach((m, i) => scheibe.setMatrixAt(i, m));
    g.add(scheibe);
    const laeufer = teil(
      g,
      (q) => {
        q.nimm(zyl(0.13, 0.13, 0.42, 30), kupfer(), [0, 0, 0], [90, 0, 0]);
        for (let i = 0; i < 12; i++)
          q.nimm(
            kasten(0.02, 0.015, 0.43, 0.002),
            rohr_,
            [0.13 * Math.cos(i * 0.5236), 0.13 * Math.sin(i * 0.5236), 0],
            [0, 0, i * 30],
          );
        q.nimm(zyl(0.02, 0.02, 0.8, 12), stahl(), [0, 0, 0], [90, 0, 0]);
        q.nimm(
          dreh(
            [
              [0.16, -0.025],
              [0.22, -0.025],
              [0.22, 0.025],
              [0.16, 0.025],
              [0.16, -0.025],
            ],
            44,
            { knick: 0.4 },
          ),
          rohr_,
          [0, 0, 0.36],
          [90, 0, 0],
        );
        for (let i = 0; i < 4; i++)
          q.nimm(
            kasten(0.03, 0.17, 0.02, 0.003),
            rohr_,
            [0.09 * Math.sin(i * 1.5708), 0.09 * Math.cos(i * 1.5708), 0.36],
            [0, 0, -i * 90],
          );
      },
      [-1.38, 0.41, 0.62],
    );
    const kolben = new THREE.Mesh(zyl(0.014, 0.014, 1, 10).translate(0, 0.5, 0), stahl());
    kolben.position.z = 1.0;
    g.add(kolben);
    const qualm = [-1.85, -1.2].map((x, i) => {
      const r = rauch({
        h: 1.1,
        r: 0.09,
        n: 26,
        farbe: '#8d8f92',
        deck: 0.3,
        tempo: 0.3,
        wind: 0.5,
        seed: i + 2,
      });
      r.position.set(x, 2.5, -0.6);
      r.userData.unberuecksichtigt = true;
      g.add(r);
      return r;
    });
    // Zeiger für die Last am Generator
    const uhr = schirm(0.52, 0.52, 300, { rau: 0.5 });
    uhr.mesh.position.set(-1.78, 0.86, 0.02);
    g.add(uhr.mesh);
    const text = bildtext(g);
    let n = 0,
      w = 0;
    const stelle = (s: number): void => {
      n = Math.round(s * N);
      for (let i = 0; i < N; i++) scheibe.setColorAt(folge[i]!, i < n ? an : aus);
      if (scheibe.instanceColor) scheibe.instanceColor.needsUpdate = true;
      uhr.male((c, B) => {
        c.fillStyle = '#d2a75a';
        c.fillRect(0, 0, B, B);
        c.fillStyle = '#efe8d6';
        c.beginPath();
        c.arc(B / 2, B / 2, B * 0.44, 0, 7);
        c.fill();
        c.strokeStyle = '#2a2219';
        c.lineCap = 'round';
        for (let i = 0; i <= 10; i++) {
          const a = (-120 + i * 24) * GRAD;
          c.lineWidth = B * 0.015;
          c.beginPath();
          c.moveTo(B / 2 + Math.sin(a) * B * 0.32, B / 2 - Math.cos(a) * B * 0.32);
          c.lineTo(B / 2 + Math.sin(a) * B * 0.4, B / 2 - Math.cos(a) * B * 0.4);
          c.stroke();
        }
        const a = (-120 + s * 240) * GRAD;
        c.strokeStyle = '#a8321f';
        c.lineWidth = B * 0.035;
        c.beginPath();
        c.moveTo(B / 2, B / 2);
        c.lineTo(B / 2 + Math.sin(a) * B * 0.34, B / 2 - Math.cos(a) * B * 0.34);
        c.stroke();
      });
      qualm.forEach((q) => {
        q.scale.setScalar(0.45 + s * 0.75);
      });
      text(
        n
          ? `${n} Lampen an: Der Generator liefert ${zahl(n * 0.075, 1)} Kilowatt`
          : 'Alle Lampen aus, der Generator läuft leer',
      );
    };
    const setze = (t: number): void => {
      w = t * 6;
      laeufer.rotation.z = -w;
      spanne(kolben, -1.95, 0.41, -1.38 + 0.12 * Math.sin(w), 0.41 + 0.12 * Math.cos(w), 1);
    };
    stelle(0.62);
    setze(1);
    return {
      gruppe: g,
      blick: [0.12, 0.5, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Lampen einschalten', wert: 0.62, stelle },
      hinweis:
        'Gerechnet mit 75 Watt je Lampe, etwa so viel brauchte eine von Edisons Kohlefadenlampen. Der Zeiger im Kraftwerk zeigt die Last.',
    };
  },

  dampfturbine: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      Y = 0.85,
      ST = 12,
      X = (i: number): number => -1.15 + i * 0.17 + i * i * 0.0025,
      NAB = (i: number): number => 0.2 + i * 0.009,
      SP = (i: number): number => 0.3 + 0.032 * i + 0.0021 * i * i,
      geh = guss('#5d6569'),
      schnitt = matt('#7a3427', 0.85),
      blech = stoff('glatt', { farbe: '#b9bec1', rau: 0.3, metall: 0.65 });
    // Unteres Gehäuse mit feststehenden Schaufeln, das obere hebt der Regler ab
    const kontur: P2[] = [
        [0.27, X(0) - 0.22],
        ...Array.from({ length: ST }, (_, i): P2 => [SP(i) + 0.035, X(i)]),
        [SP(ST - 1) + 0.12, X(ST - 1) + 0.2],
        [SP(ST - 1) + 0.12, X(ST - 1) + 0.5],
      ],
      aus: P2[] = kontur.map(([r, x]) => [r + 0.09, x]);
    const schale = (q: Bau, oben: boolean): void => {
      const ring_: P2[] = [...aus, ...[...kontur].reverse(), aus[0]!];
      q.nimm(
        dreh(ring_, 70, {
          von: oben ? Math.PI / 2 : -Math.PI / 2,
          bis: oben ? Math.PI * 1.5 : Math.PI / 2,
          knick: 0.4,
        }),
        geh,
        [0, 0, 0],
        [0, 0, -90],
      );
      for (const s of [-1, 1]) {
        const p: P2[] = [
          ...aus.map(([r, x]): P2 => [x, r]),
          ...[...kontur].reverse().map(([r, x]): P2 => [x, r]),
        ];
        q.nimm(
          extr(s > 0 ? p : p.map(([x, y]): P2 => [x, -y]).reverse(), 0.012),
          schnitt,
          [0, oben ? 0.002 : -0.002, 0],
          [90, 0, 0],
        );
        q.nimm(kasten(X(ST - 1) - X(0) + 0.7, 0.06, 0.1, 0.01), geh, [
          (X(ST - 1) + X(0)) / 2 + 0.15,
          oben ? 0.034 : -0.034,
          s * (SP(ST - 1) + 0.24),
        ]);
        for (let i = 0; i < 7; i++)
          q.nimm(zyl(0.022, 0.022, 0.05, 6), stahl(), [
            X(0) + i * 0.36,
            oben ? 0.08 : -0.08,
            s * (SP(ST - 1) + 0.24),
          ]);
      }
    };
    const schaufeln = (halb: 0 | 1 | -1): THREE.InstancedMesh => {
      const l: THREE.Matrix4[] = [],
        o = new THREE.Object3D();
      o.rotation.order = 'XYZ';
      for (let i = 0; i < ST - (halb ? 1 : 0); i++) {
        const n = 34 + i * 2,
          x = X(i) + (halb ? (X(i + 1) - X(i)) / 2 : 0),
          r0 = NAB(i),
          r1 = SP(i) + (halb ? 0.03 : 0);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          if (halb && Math.cos(a) * halb < 0) continue;
          o.position.set(x, (Math.cos(a) * (r0 + r1)) / 2, (Math.sin(a) * (r0 + r1)) / 2);
          o.quaternion
            .setFromAxisAngle(new THREE.Vector3(1, 0, 0), a)
            .multiply(
              new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (halb ? -38 : 42) * GRAD),
            );
          o.scale.set(0.062 + i * 0.0025, r1 - r0, 0.011);
          o.updateMatrix();
          l.push(o.matrix.clone());
        }
      }
      const n = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        halb ? stoff('glatt', { farbe: '#8d7a55', rau: 0.4, metall: 0.55 }) : blech,
        l.length,
      );
      l.forEach((q, i) => n.setMatrixAt(i, q));
      n.castShadow = n.receiveShadow = true;
      return n;
    };
    const unten = teil(g, (q) => schale(q, false), [0, Y, 0]),
      oben = teil(
        g,
        (q) => {
          schale(q, true);
          for (const x of [-0.7, 0.75])
            q.nimm(ring(0.06, 0.016, 24, 8), stahl(), [x, SP(6) + (x > 0 ? 0.36 : 0.08), 0]);
        },
        [0, Y, 0],
      );
    unten.add(schaufeln(-1));
    oben.add(schaufeln(1));
    for (const [x, h] of [
      [X(0) - 0.62, Y - 0.08],
      [X(ST - 1) + 0.72, Y - 0.08],
    ] as const)
      b.nimm(
        extr(
          [
            [-0.28, 0],
            [0.28, 0],
            [0.16, h],
            [-0.16, h],
          ],
          0.24,
          { fase: 0.015 },
        ),
        geh,
        [x, 0, 0],
        [0, 90, 0],
      ).nimm(zyl(0.17, 0.17, 0.26, 34), geh, [x, Y, 0], [0, 0, 90]);
    b.nimm(kasten(3.5, 0.1, 1.7, 0.02), matt('#5b5853', 0.9), [0.15, 0.05, 0]);
    for (const x of [-0.75, 0.75]) b.nimm(kasten(0.2, 0.34, 1.0, 0.02), geh, [x, 0.22, 0]);
    b.nimm(
      rohr(
        [
          [X(0) - 0.12, Y - 0.22, 0],
          [X(0) - 0.12, 0.35, 0],
          [X(0) - 0.12, 0.3, 0.3],
          [X(0) - 0.12, 0.28, 0.9],
        ],
        0.11,
      ),
      stoff('gewebe', { farbe: '#d8d2c2', farbe2: '#b9b09a', skala: 3 }),
    );
    g.add(b.fertig());
    const laeufer = new THREE.Group();
    laeufer.position.y = Y;
    g.add(laeufer);
    teil(laeufer, (q) => {
      q.nimm(
        dreh(
          [
            [0.09, X(0) - 0.85],
            [0.09, X(0) - 0.3],
            [0.17, X(0) - 0.24],
            ...Array.from({ length: ST }, (_, i): P2 => [NAB(i), X(i)]),
            [0.26, X(ST - 1) + 0.22],
            [0.11, X(ST - 1) + 0.34],
            [0.11, X(ST - 1) + 0.95],
          ],
          50,
          { knick: 0.5 },
        ),
        stahl(),
        [0, 0, 0],
        [0, 0, -90],
      );
      q.nimm(zyl(0.2, 0.2, 0.07, 40), geh, [X(ST - 1) + 0.98, 0, 0], [0, 0, 90]);
      for (let i = 0; i < 6; i++)
        q.nimm(
          zyl(0.022, 0.022, 0.1, 6),
          stahl(),
          [X(ST - 1) + 0.98, 0.14 * Math.cos(i * 1.0472), 0.14 * Math.sin(i * 1.0472)],
          [0, 0, 90],
        );
    });
    laeufer.add(schaufeln(0));
    const stelle = (s: number): void => {
      const q = s * s * (3 - 2 * s);
      oben.position.set(0, Y + q * 1.05, -q * 0.75);
      oben.rotation.x = -q * 28 * GRAD;
    };
    stelle(1);
    return {
      gruppe: g,
      blick: [0.5, 0.5, 1],
      laeuft: true,
      takt: (_d, t) => {
        laeufer.rotation.x = -t * 1.4;
        return true;
      },
      regler: { name: 'Gehäuse öffnen', wert: 1, stelle },
      hinweis:
        'Helle Schaufeln drehen sich, dunkle stehen fest und lenken den Dampf um. Nach rechts werden sie länger, weil der Dampf sich ausdehnt.',
    };
  },

  hochhaus: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      NX = 5,
      NZ = 3,
      B = 0.4,
      H = 0.29,
      MAX = 14,
      X = (i: number): number => (i - (NX - 1) / 2) * B,
      Z = (k: number): number => (k - (NZ - 1) / 2) * B,
      traeger = stoff('glatt', { farbe: '#8a4a36', rau: 0.6 }),
      stein = matt('#bfa27a', 0.9),
      o = new THREE.Object3D(),
      z = zufall(3);
    b.nimm(kasten(2.7, 0.08, 1.9, 0.02), matt('#6f6b64', 0.9), [0, -0.04, 0.2]).nimm(
      kasten(2.7, 0.012, 0.42, 0.002),
      matt('#4d4a46', 0.95),
      [0, 0.006, 0.88],
    );
    for (const [x, zz, r] of [
      [-0.95, 0.72, 90],
      [-0.6, 0.98, 80],
      [0.35, 0.75, -90],
      [1.25, 0.95, -80],
    ] as const)
      figur(b, [x, 0.01, zz], r, {
        groesse: 0.17,
        gewand: r > 0 ? 'lang' : 'hose',
        gewandfarbe: ['#3f4a52', '#6a4030', '#4d5a40', '#2f3439'][Math.floor(z() * 4)]!,
        hut: 'krempe',
        hutfarbe: '#2a2320',
        haltung: 'gehen',
      });
    g.add(b.fertig());
    // Stützen und Träger je Stockwerk hintereinander, damit der Regler Stockwerke zählen kann
    const jeS = NX * NZ,
      jeT = (NX - 1) * NZ + NX * (NZ - 1),
      st = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, H, 0.035), traeger, jeS * MAX),
      tr = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.045, 0.03), traeger, jeT * MAX),
      dk = new THREE.InstancedMesh(
        new THREE.BoxGeometry((NX - 1) * B, 0.02, (NZ - 1) * B - 0.02),
        matt('#8f8b82', 0.9),
        MAX,
      ),
      platten: { m: THREE.Matrix4; e: number }[] = [];
    for (let e = 0; e < MAX; e++) {
      const y = e * H;
      let q = 0;
      for (let i = 0; i < NX; i++)
        for (let k = 0; k < NZ; k++) {
          o.position.set(X(i), y + H / 2, Z(k));
          o.rotation.set(0, 0, 0);
          o.scale.set(1, 1, 1);
          o.updateMatrix();
          st.setMatrixAt(e * jeS + q++, o.matrix);
        }
      q = 0;
      for (let k = 0; k < NZ; k++)
        for (let i = 0; i < NX - 1; i++) {
          o.position.set(X(i) + B / 2, y + H - 0.02, Z(k));
          o.scale.set(B, 1, 1);
          o.updateMatrix();
          tr.setMatrixAt(e * jeT + q++, o.matrix);
        }
      for (let i = 0; i < NX; i++)
        for (let k = 0; k < NZ - 1; k++) {
          o.position.set(X(i), y + H - 0.02, Z(k) + B / 2);
          o.rotation.set(0, Math.PI / 2, 0);
          o.scale.set(B, 1, 1);
          o.updateMatrix();
          tr.setMatrixAt(e * jeT + q++, o.matrix);
        }
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      o.position.set(0, y + H + 0.01, -0.0);
      o.updateMatrix();
      dk.setMatrixAt(e, o.matrix);
      // Fassade; das Feld vorn rechts bleibt offen, dort fährt der Aufzug
      for (let i = 0; i < NX - 1; i++)
        for (const s of [1, -1]) {
          if (s > 0 && i === NX - 2) continue;
          o.rotation.set(0, s > 0 ? 0 : Math.PI, 0);
          o.position.set(X(i) + B / 2, y + H / 2, s * (Z(NZ - 1) + 0.03));
          o.updateMatrix();
          platten.push({ m: o.matrix.clone(), e });
        }
      for (let k = 0; k < NZ - 1; k++)
        for (const s of [1, -1]) {
          if (s > 0 && k === NZ - 2) continue;
          o.rotation.set(0, (s * Math.PI) / 2, 0);
          o.position.set(s * (X(NX - 1) + 0.03), y + H / 2, Z(k) + B / 2);
          o.updateMatrix();
          platten.push({ m: o.matrix.clone(), e });
        }
    }
    const loch = [rundeck(0.13, 0.19, 0.01, -0.09, 0), rundeck(0.13, 0.19, 0.01, 0.09, 0)],
      fa = new THREE.InstancedMesh(
        extr(rundeck(B + 0.02, H - 0.004, 0.004), 0.05, { loecher: loch, fase: 0.004 }),
        stein,
        platten.length,
      ),
      gl = new THREE.InstancedMesh(
        new THREE.BoxGeometry(B - 0.05, 0.2, 0.012),
        stoff('glatt', { farbe: '#2b3a42', rau: 0.12, metall: 0.4 }),
        platten.length,
      ),
      si = new THREE.InstancedMesh(
        new THREE.BoxGeometry(B + 0.03, 0.024, 0.075),
        matt('#a58a64', 0.9),
        platten.length,
      );
    platten.forEach(({ m }, i) => {
      fa.setMatrixAt(i, m);
      gl.setMatrixAt(i, m);
      si.setMatrixAt(i, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -H / 2 + 0.012, 0.004)));
    });
    for (const q of [st, tr, dk, fa, gl, si]) {
      q.castShadow = q.receiveShadow = true;
      q.frustumCulled = false;
      g.add(q);
    }
    // Aufzug mit Seil; oben Kran und zwei Monteure
    const AX = X(NX - 2) + B / 2,
      AZ = Z(NZ - 2) + B / 2,
      kabine = teil(
        g,
        (q) => {
          q.nimm(kasten(0.27, 0.02, 0.27, 0.004), messing(), [0, 0.0, 0]).nimm(
            kasten(0.27, 0.02, 0.27, 0.004),
            messing(),
            [0, 0.225, 0],
          );
          for (const x of [-0.125, 0.125])
            for (const zz of [-0.125, 0.125])
              q.nimm(kasten(0.014, 0.22, 0.014, 0.002), messing(), [x, 0.11, zz]);
          for (let i = 0; i < 7; i++)
            q.nimm(kasten(0.005, 0.2, 0.005, 0.001), messing(), [-0.1 + i * 0.033, 0.11, -0.125]);
          figur(q, [0, 0.01, 0], -90, {
            groesse: 0.17,
            gewand: 'hose',
            gewandfarbe: '#2f3439',
            hut: 'krempe',
            hutfarbe: '#2a2320',
          });
        },
        [AX, 0, AZ],
      ),
      seil = new Faeden(1, 0.006, stahl()),
      dach = teil(g, (q) => {
        q.nimm(stab([-0.35, 0, 0], [-0.35, 0.62, 0], 0.02, 10), holz())
          .nimm(stab([-0.35, 0.08, 0], [0.42, 0.66, 0.1], 0.018, 10), holz())
          .nimm(stab([-0.35, 0.62, 0], [0.42, 0.66, 0.1], 0.006, 6), stahl())
          .nimm(stab([-0.35, 0.62, 0], [-0.75, 0.0, -0.1], 0.006, 6), stahl())
          .nimm(stab([0.42, 0.66, 0.1], [0.42, 0.3, 0.1], 0.005, 6), stahl())
          .nimm(kasten(0.4, 0.045, 0.03, 0.002), traeger, [0.42, 0.28, 0.1], [0, 20, 0]);
        figur(q, [0.1, 0.0, 0.3], 60, {
          groesse: 0.17,
          gewand: 'hose',
          gewandfarbe: '#5a4a35',
          hut: 'krempe',
          hutfarbe: '#3a2c22',
          haltung: 'zeigen',
        });
        figur(q, [-0.6, 0.0, 0.28], -20, {
          groesse: 0.17,
          gewand: 'hose',
          gewandfarbe: '#4d5a40',
          hut: 'krempe',
          hutfarbe: '#3a2c22',
          haltung: 'arbeiten',
        });
      });
    g.add(seil.netz);
    const text = bildtext(g);
    let n = 10;
    const stelle = (s: number): void => {
      n = 2 + Math.round(s * (MAX - 2));
      st.count = n * jeS;
      tr.count = n * jeT;
      dk.count = n;
      const f = platten.filter((p) => p.e < n - 3).length;
      fa.count = gl.count = si.count = f;
      dach.position.y = n * H + 0.02;
      text(`${n} Stockwerke, die Wand trägt nur sich selbst`);
      setze(0.8);
    };
    const setze = (t: number): void => {
      const q = 0.5 - 0.5 * Math.cos(t * 0.7),
        y = 0.03 + q * (n - 1) * H;
      kabine.position.y = y;
      seil.setze(0, [AX, y + 0.23, AZ], [AX, n * H + 0.02, AZ]);
    };
    stelle(0.75);
    return {
      gruppe: g,
      blick: [0.55, 0.36, 1],
      laeuft: true,
      naehe: 0.86,
      mitte: [0, -0.35, 0],
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Weiterbauen', wert: 0.75, stelle },
      hinweis:
        'Das Stahlskelett trägt alles. Die steinerne Fassade wird erst danach eingehängt, Stockwerk für Stockwerk.',
    };
  },

  automobil: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      S = 1.25,
      P = (x: number, y: number, z = 0): V3 => [x * S, y * S, z * S],
      gruen = lack('#26352e'),
      m = messing(),
      leder = stoff('leder', { farbe: '#5a3524', farbe2: '#3a2016' }),
      h = holz('#6b3f26', '#3f2417'),
      RH = 0.56,
      RV = 0.365,
      HX = -0.52,
      VX = 0.93;
    const ro = (p: V3[], r: number, st: THREE.Material = gruen): void =>
      void b.nimm(
        rohr(
          p.map((q) => P(...q)),
          r * S,
          { seg: 12 },
        ),
        st,
      );
    // Benz' Patent-Motorwagen von 1886: Stahlrohr und Drahtspeichen vom Fahrrad
    for (const s of [-1, 1]) {
      ro(
        [
          [0.88, 0.7, 0],
          [0.7, 0.62, s * 0.12],
          [0.35, 0.52, s * 0.3],
          [-0.2, 0.52, s * 0.32],
          [-1.1, 0.52, s * 0.32],
        ],
        0.019,
      );
      ro(
        [
          [HX, RH, s * 0.62],
          [HX, RH + 0.13, s * 0.5],
          [HX, 0.62, s * 0.34],
        ],
        0.014,
      );
    }
    ro(
      [
        [-1.1, 0.52, -0.32],
        [-1.1, 0.52, 0.32],
      ],
      0.019,
    );
    ro(
      [
        [0.33, 0.52, -0.3],
        [0.33, 0.52, 0.3],
      ],
      0.016,
    );
    ro(
      [
        [HX, RH, -0.66],
        [HX, RH, 0.66],
      ],
      0.021,
      stahl(),
    );
    // Gabel, Lenksäule, Kurbel mit Zahnstange
    for (const s of [-1, 1])
      ro(
        [
          [VX, RV, s * 0.06],
          [VX - 0.01, 0.62, s * 0.06],
          [VX - 0.03, 0.76, 0],
        ],
        0.013,
      );
    ro(
      [
        [VX - 0.03, 0.72, 0],
        [VX - 0.05, 0.86, 0],
      ],
      0.024,
    );
    ro(
      [
        [VX - 0.05, 0.84, 0],
        [0.42, 0.66, 0.02],
      ],
      0.01,
      stahl(),
    );
    ro(
      [
        [0.42, 0.5, 0],
        [0.38, 1.02, 0],
      ],
      0.016,
    );
    ro(
      [
        [0.38, 1.02, 0],
        [0.26, 1.05, 0],
      ],
      0.011,
      m,
    );
    b.nimm(zyl(0.018 * S, 0.016 * S, 0.11 * S, 16), h, P(0.24, 1.1));
    // Bank mit gepolstertem Leder, Fußbrett
    b.nimm(kasten(0.52 * S, 0.05 * S, 0.94 * S, 0.012), h, P(-0.16, 0.78))
      .nimm(kasten(0.6 * S, 0.03 * S, 0.62 * S, 0.008), h, P(0.36, 0.55))
      .nimm(kasten(0.035 * S, 0.26 * S, 0.9 * S, 0.01), h, P(0.08, 0.66))
      .nimm(kasten(0.035 * S, 0.24 * S, 0.9 * S, 0.01), h, P(-0.4, 0.66));
    b.nimm(
      verforme(kasten(0.48 * S, 0.1 * S, 0.9 * S, 0.05), (v) => {
        v.y += 0.012 * Math.cos(v.x * 24) * Math.cos(v.z * 22) * (v.y > 0 ? 1 : 0);
      }),
      leder,
      P(-0.16, 0.855),
    ).nimm(
      verforme(new THREE.BoxGeometry(0.09 * S, 0.34 * S, 0.92 * S, 6, 24, 60), (v) => {
        v.x += 0.014 * Math.cos(v.y * 26) * Math.cos(v.z * 26) * (v.x > 0 ? 1 : 0);
      }),
      leder,
      P(-0.4, 1.08),
      [0, 0, 9],
    );
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 2; k++)
        b.nimm(kugel(0.012, [1, 1, 1], 10), m, P(-0.352 - k * 0.026, 1.0 + k * 0.17, -0.375 + i * 0.15));
    for (const s of [-1, 1])
      ro(
        [
          [-0.44, 1.2, s * 0.46],
          [-0.3, 1.13, s * 0.49],
          [0.0, 1.06, s * 0.49],
          [0.08, 0.95, s * 0.48],
          [0.06, 0.82, s * 0.47],
        ],
        0.012,
        stahl(),
      );
    // Motor: liegender Zylinder, Wasserkasten, waagerechtes Schwungrad, Riemen und Ketten
    b.nimm(zyl(0.1 * S, 0.1 * S, 0.36 * S, 34), guss('#4b5054'), P(-0.78, 0.72), [0, 0, 90])
      .nimm(zyl(0.13 * S, 0.13 * S, 0.05 * S, 34), m, P(-0.98, 0.72), [0, 0, 90])
      .nimm(kasten(0.2 * S, 0.2 * S, 0.24 * S, 0.02), guss('#4b5054'), P(-0.56, 0.7))
      .nimm(zyl(0.15 * S, 0.15 * S, 0.36 * S, 36), m, P(-0.86, 1.06), [90, 0, 0])
      .nimm(rohr([P(-0.86, 1.2, 0), P(-0.86, 1.36, 0)], 0.03), m);
    ro(
      [
        [-0.95, 0.78, 0.1],
        [-1.0, 0.92, 0.12],
        [-0.92, 1.0, 0.1],
      ],
      0.014,
      kupfer(),
    );
    ro(
      [
        [-0.7, 0.8, 0.1],
        [-0.66, 0.92, 0.12],
        [-0.76, 1.0, 0.1],
      ],
      0.014,
      kupfer(),
    );
    b.nimm(zyl(0.055 * S, 0.055 * S, 0.3 * S, 24), m, P(-0.5, 0.66, 0.26), [90, 0, 0])
      .nimm(stab(P(-0.02, 0.42, -0.5), P(-0.02, 0.42, 0.5), 0.02, 12), stahl())
      .nimm(zyl(0.13 * S, 0.13 * S, 0.09 * S, 36), h, P(-0.02, 0.42, 0.12), [90, 0, 0]);
    for (const [y0, y1] of [
      [0.715, 0.55],
      [0.605, 0.29],
    ] as const)
      b.nimm(stab(P(-0.5, y0, 0.12), P(-0.02, y1, 0.12), 0.012, 6), leder);
    for (const s of [-1, 1]) {
      b.nimm(extr(ringzahn(14, 0.055 * S), 0.02), stahl(), P(-0.02, 0.42, s * 0.48)).nimm(
        extr(ringzahn(40, 0.17 * S), 0.02),
        stahl(),
        P(HX, RH, s * 0.5),
      );
      for (const y of [-1, 1])
        b.nimm(
          stab(P(-0.02, 0.42 + y * 0.055, s * 0.48), P(HX, RH + y * 0.17, s * 0.5), 0.011, 6),
          guss('#3a3f43'),
        );
    }
    g.add(b.fertig());
    const rad = (x: number, y: number, z: number, r: number, n: number): THREE.Group =>
      teil(g, (q) => drahtrad(q, r * S, 0.02 * S, n, '#4a4541'), P(x, y, z));
    const raeder = [rad(HX, RH, -0.62, RH, 44), rad(HX, RH, 0.62, RH, 44), rad(VX, RV, 0, RV, 28)];
    const schwung = teil(
      g,
      (q) => {
        q.nimm(
          dreh(
            [
              [0.38 * S, -0.03],
              [0.47 * S, -0.03],
              [0.47 * S, 0.03],
              [0.38 * S, 0.03],
              [0.38 * S, -0.03],
            ],
            80,
            { knick: 0.4 },
          ),
          guss('#54595d'),
        );
        for (let i = 0; i < 6; i++)
          q.nimm(
            kasten(0.05, 0.03, 0.38 * S, 0.006),
            guss('#54595d'),
            [0.2 * S * Math.sin(i * 1.0472), 0, 0.2 * S * Math.cos(i * 1.0472)],
            [0, i * 60, 0],
          );
        q.nimm(zyl(0.05, 0.05, 0.2, 20), stahl(), [0, 0.08, 0]);
      },
      P(-0.8, 0.44),
    );
    const setze = (w: number): void => {
      raeder.forEach((r, i) => {
        r.rotation.z = -w / (i < 2 ? RH : RV);
      });
      schwung.rotation.y = w * 9;
    };
    setze(0.4);
    return {
      gruppe: g,
      blick: [0.8, 0.36, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t * 0.5), true),
      hinweis:
        'Der Motorwagen Nummer 1 von Carl Benz. Das große waagerechte Schwungrad warf man von Hand an.',
    };
  },

  aluminium: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      kohle = matt('#242221', 0.95),
      W = 2.5,
      T = 1.3,
      z = zufall(6);
    // Elektrolysewanne im Schnitt: Stahl, Ziegel, Kohle; unten Metall, darüber Kryolith bei 960 Grad
    const form = (w: number, h: number, d: number, u: number): P2[] => [
      [-w, 0],
      [w, 0],
      [w, h],
      [w - d, h],
      [w - d, u],
      [-w + d, u],
      [-w + d, h],
      [-w, h],
    ];
    b.nimm(extr(form(W / 2 + 0.07, 1.0, 0.07, 0.07), T, { fase: 0.004 }), guss('#4a5155'), [0, 0.2, -0.3])
      .nimm(
        extr(form(W / 2, 0.93, 0.1, 0.12), T - 0.02, { fase: 0.004 }),
        stoff('mauer', { farbe: '#a5825a', farbe2: '#83653f', skala: 3 }),
        [0, 0.27, -0.3],
      )
      .nimm(extr(form(W / 2 - 0.1, 0.8, 0.13, 0.2), T - 0.04, { fase: 0.004 }), kohle, [0, 0.39, -0.3]);
    b.nimm(kasten(W + 0.1, 0.94, 0.06, 0.004), guss('#4a5155'), [0, 0.68, -0.96]);
    for (const x of [-0.7, 0, 0.7])
      b.nimm(kasten(0.14, 0.1, T + 0.24, 0.01), guss('#6d7276'), [x, 0.47, -0.28]);
    for (const x of [-1.0, 1.0]) b.nimm(kasten(0.2, 0.2, T, 0.01), guss('#3a3f43'), [x, 0.1, -0.3]);
    // Stromschiene und drei Kohleanoden an Stangen
    b.nimm(
      kasten(2.9, 0.16, 0.12, 0.01),
      stoff('glatt', { farbe: '#c2c7ca', rau: 0.3, metall: 0.65 }),
      [0, 1.98, -0.3],
    );
    const AX = [-0.72, 0, 0.72],
      LI = W / 2 - 0.23;
    for (const x of AX)
      b.nimm(kasten(0.08, 0.72, 0.08, 0.006), stoff('glatt', { farbe: '#c2c7ca', rau: 0.3, metall: 0.65 }), [
        x,
        1.66,
        -0.3,
      ])
        .nimm(kasten(0.16, 0.12, 0.2, 0.01), stahl(), [x, 1.98, -0.24])
        .nimm(kasten(0.34, 0.06, 0.3, 0.01), guss('#6d7276'), [x, 1.32, -0.3])
        .nimm(kasten(0.58, 0.44, T - 0.3, 0.02), kohle, [x, 1.09, -0.32]);
    // Kruste aus erstarrtem Bad und Tonerde
    for (let i = 0; i < 70; i++) {
      const x = zwischen(z, -LI, LI),
        zz = zwischen(z, -0.92, 0.3);
      if (AX.some((a) => Math.abs(x - a) < 0.32) && zz < 0.2) continue;
      b.nimm(
        unruhe(kugel(zwischen(z, 0.05, 0.1), [1.4, 0.6, 1.2], 9), 0.25, 5, i),
        matt(i % 3 ? '#d9d4c8' : '#bdb6a6', 0.95),
        [x, 1.08 + zwischen(z, -0.02, 0.03), Math.min(zz, 0.28)],
      );
    }
    // Rechts die Rohstoffe: Bauxit und Tonerde; links die Barren
    g.add(
      haufen(
        unruhe(kugel(0.09, [1, 0.85, 1], 8), 0.2, 6),
        stoff('stein', { farbe: '#9a4a2e', farbe2: '#7a3823', relief: 0.5 }),
        60,
        0.42,
        0.34,
        [1.95, 0, 0.2],
        { seed: 4, mass: [0.7, 1.5] },
      ),
      haufen(kugel(0.018, [1, 1, 1], 6), matt('#ece9e2', 0.95), 420, 0.36, 0.28, [2.05, 0, 1.0], { seed: 9 }),
    );
    g.add(b.fertig());
    const barren = Array.from({ length: 10 }, (_, i) => {
      const e = i < 5 ? 0 : i < 8 ? 1 : 2,
        k = i < 5 ? i : i < 8 ? i - 5 : i - 8;
      return teil(
        g,
        (q) =>
          void q.nimm(
            extr(
              [
                [-0.1, 0],
                [0.1, 0],
                [0.075, 0.12],
                [-0.075, 0.12],
              ],
              0.75,
              { fase: 0.012 },
            ),
            stoff('glatt', { farbe: '#cfd4d6', rau: 0.32, metall: 0.6 }),
          ),
        [-2.25 + e * 0.11 + k * 0.22, e * 0.125, 0.55],
      );
    });
    const bad = new THREE.Mesh(
        kasten(2 * LI, 1, T - 0.06, 0.004),
        new THREE.MeshStandardMaterial({
          color: '#b8641a',
          emissive: '#ff7a10',
          emissiveIntensity: 0.22,
          transparent: true,
          opacity: 0.78,
          roughness: 0.4,
          depthWrite: false,
        }),
      ),
      metall = new THREE.Mesh(
        kasten(2 * LI, 1, T - 0.05, 0.004),
        new THREE.MeshStandardMaterial({
          color: '#d6d3cd',
          emissive: '#ff6a18',
          emissiveIntensity: 0.04,
          metalness: 0.7,
          roughness: 0.25,
        }),
      ),
      licht = new THREE.PointLight('#ff9a4a', 0.5, 2.6, 2);
    licht.position.set(0, 0.55, 1.15);
    g.add(bad, metall, licht);
    const NB = 90,
      bl = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.02, 8, 6),
        new THREE.MeshStandardMaterial({ color: '#ffe0b0', emissive: '#ffb060', emissiveIntensity: 0.5 }),
        NB,
      ),
      o = new THREE.Object3D(),
      los = Array.from({ length: NB }, () => [z(), z(), zwischen(z, 0.6, 1.4)] as const),
      text = bildtext(g);
    bl.frustumCulled = false;
    g.add(bl);
    let kA = 0;
    const U = 0.59,
      setze = (t: number): void => {
        for (let i = 0; i < NB; i++) {
          const [p, q, v] = los[i]!,
            a = AX[i % 3]!,
            u = (t * v * 0.5 + p) % 1,
            seit = Math.sign(q - 0.5),
            x0 = (q - 0.5) * 0.54,
            raus = klemme(u / 0.55, 0, 1),
            x = x0 + (seit * 0.32 - x0) * raus,
            y = 0.862 + Math.max(0, u - 0.55) * 0.42;
          o.position.set(a + x, y, 0.2 + (i % 5) * 0.035);
          o.scale.setScalar(i < (kA / 300) * NB ? 0.6 + u * 0.7 : 0);
          o.updateMatrix();
          bl.setMatrixAt(i, o.matrix);
        }
        bl.instanceMatrix.needsUpdate = true;
      };
    const stelle = (s: number): void => {
      kA = Math.round(s * 30) * 10;
      const h = 0.09 + s * 0.12;
      metall.scale.y = h;
      metall.position.set(0, U + h / 2, -0.28);
      bad.scale.y = 1.08 - U - h;
      bad.position.set(0, U + h + (1.08 - U - h) / 2, -0.27);
      barren.forEach((q, i) => {
        q.visible = i < Math.round((kA * 0.3189) / 9.6 + 0.3);
      });
      text(
        kA
          ? `${zahl(kA * 1000, 0)} Ampere: ${zahl(kA * 0.3189, 0)} Kilogramm Aluminium je Stunde`
          : 'Ohne Strom entsteht kein Metall',
      );
      setze(1);
    };
    stelle(0.6);
    return {
      gruppe: g,
      blick: [0.08, 0.36, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Strom verstärken', wert: 0.6, stelle },
      hinweis:
        'Schnitt durch eine Wanne. Unten sammelt sich das Metall, an den schwarzen Kohleblöcken perlt Kohlendioxid. Jeder Barren steht für zehn Kilogramm.',
    };
  },

  drehstrom: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      Y = 1.28,
      RA = 1.02,
      RI = 0.56,
      blechpaket = stoff('metall', {
        farbe: '#8c9194',
        farbe2: '#6a6f72',
        p: [0.35, 0, 0, 0],
        rau: 0.5,
        metall: 0.55,
      }),
      F = ['#d9a441', '#4f94a8', '#b5533c'];
    // Ständer aus Blechen mit sechs Zähnen; gegenüberliegende Spulen gehören zur selben Phase
    const innen: P2[] = [];
    for (let k = 0; k < 6; k++) {
      const m = k * 60,
        p = (r: number, w: number): P2 => [r * Math.cos(w * GRAD), r * Math.sin(w * GRAD)];
      for (let i = 0; i <= 8; i++) innen.push(p(RI, m - 23 + i * 5.75));
      innen.push(p(RI + 0.07, m + 23), p(RI + 0.1, m + 11), p(0.86, m + 7.4));
      for (let i = 0; i <= 6; i++) innen.push(p(0.87, m + 8 + i * 7.35));
      innen.push(p(0.86, m + 52.6), p(RI + 0.1, m + 49), p(RI + 0.07, m + 37));
    }
    b.nimm(extr(kreis(RA, 90), 0.62, { loecher: [innen] }), blechpaket, [0, Y, 0]);
    b.nimm(
      extr(
        [
          [-0.95, 0],
          [0.95, 0],
          [0.8, 0.14],
          [0.62, 0.62],
          [-0.62, 0.62],
          [-0.8, 0.14],
        ],
        0.5,
      ),
      guss('#33383b'),
      [0, 0, 0],
    );
    g.add(b.fertig());
    const phase = F.map((f) => new THREE.MeshStandardMaterial({ color: f, roughness: 0.42, metalness: 0.2 })),
      kappe = Array.from(
        { length: 6 },
        () => new THREE.MeshStandardMaterial({ color: '#8c9194', roughness: 0.5 }),
      );
    for (let k = 0; k < 6; k++) {
      const s = new THREE.Group();
      s.rotation.z = k * 60 * GRAD;
      s.position.y = Y;
      for (let l = 0; l < 4; l++)
        for (let w = 0; w < 2; w++) {
          const h = 0.15 + w * 0.045,
            t = 0.36 + w * 0.045,
            m = new THREE.Mesh(
              rohr(
                [
                  [0.7 + l * 0.045, -h, -t],
                  [0.7 + l * 0.045, h, -t],
                  [0.7 + l * 0.045, h, t],
                  [0.7 + l * 0.045, -h, t],
                ],
                0.021,
                { zu: true, spannung: 0.12, seg: 7, stuecke: 60 },
              ),
              phase[k % 3]!,
            );
          m.castShadow = true;
          s.add(m);
        }
      const q = new THREE.Mesh(
        extr(
          [
            ...Array.from({ length: 9 }, (_, i): P2 => [
              (RI + 0.002) * Math.cos((-22 + i * 5.5) * GRAD),
              (RI + 0.002) * Math.sin((-22 + i * 5.5) * GRAD),
            ]),
            ...Array.from({ length: 9 }, (_, i): P2 => [
              (RI + 0.06) * Math.cos((22 - i * 5.5) * GRAD),
              (RI + 0.06) * Math.sin((22 - i * 5.5) * GRAD),
            ]),
          ],
          0.66,
        ),
        kappe[k]!,
      );
      s.add(q);
      g.add(s);
    }
    // Käfigläufer ohne Bürsten und Schleifringe
    const laeufer = teil(
      g,
      (q) => {
        q.nimm(zyl(0.47, 0.47, 0.6, 60), blechpaket, [0, 0, 0], [90, 0, 0]).nimm(
          zyl(0.06, 0.06, 1.3, 20),
          stahl(),
          [0, 0, -0.18],
          [90, 0, 0],
        );
        for (let i = 0; i < 16; i++)
          q.nimm(
            zyl(0.032, 0.032, 0.7, 12),
            kupfer(),
            [0.455 * Math.cos(i * 0.3927), 0.455 * Math.sin(i * 0.3927), 0],
            [90, 0, 0],
          );
        for (const s of [-1, 1])
          q.nimm(
            dreh(
              [
                [0.36, -0.03],
                [0.5, -0.03],
                [0.5, 0.03],
                [0.36, 0.03],
                [0.36, -0.03],
              ],
              60,
              { knick: 0.4 },
            ),
            kupfer(),
            [0, 0, s * 0.35],
            [90, 0, 0],
          );
        q.nimm(kasten(0.05, 0.16, 0.06, 0.01), lack('#e4e8e5'), [0, 0.24, 0.31]);
      },
      [0, Y, 0],
    );
    const pfeil = teil(
      g,
      (q) =>
        void q.nimm(
          extr(
            [
              [-0.018, -0.34],
              [0.018, -0.34],
              [0.018, 0.2],
              [0.06, 0.2],
              [0, 0.36],
              [-0.06, 0.2],
              [-0.018, 0.2],
            ],
            0.02,
            { fase: 0.004 },
          ),
          lack('#e4e8e5', 0.3),
        ),
      [0, Y, 0.52],
    );
    // Drei Wechselströme, je um ein Drittel versetzt
    const tafel = schirm(1.7, 1.02, 640, { grund: '#efe8d6', rau: 0.9 });
    tafel.mesh.position.set(2.05, 1.32, -0.25);
    tafel.mesh.rotation.y = -0.42;
    g.add(tafel.mesh);
    const r = new Bau();
    r.nimm(
      extr(rundeck(1.84, 1.16, 0.03), 0.05, { loecher: [rundeck(1.66, 0.98, 0.01)], fase: 0.008 }),
      holz('#6b4c34', '#432e1e'),
    ).nimm(kasten(1.7, 1.0, 0.02, 0.004), holz('#6b4c34', '#432e1e'), [0, 0, -0.02]);
    for (const x of [-0.7, 0.7])
      r.nimm(kasten(0.07, 1.95, 0.05, 0.008), holz('#6b4c34', '#432e1e'), [x, -0.36, -0.05]);
    const ra = r.fertig();
    ra.position.copy(tafel.mesh.position);
    ra.rotation.y = -0.42;
    ra.translateZ(-0.012);
    g.add(ra);
    const text = bildtext(g),
      grau = new THREE.Color('#5a5e60'),
      rot = new THREE.Color('#b23c28'),
      gruen = new THREE.Color('#3f8a62'),
      farbe = F.map((f) => new THREE.Color(f)),
      dunkel = new THREE.Color('#2a2622');
    let w = 0.4,
      wl = 0,
      hz = 50,
      seit = 1;
    const setze = (dt: number): void => {
      w += dt * hz * 0.05;
      wl += dt * hz * 0.05 * 0.93;
      const i = [0, 1, 2].map((k) => Math.cos(w - k * 2.0944));
      phase.forEach((m, k) => m.color.copy(dunkel).lerp(farbe[k]!, 0.35 + 0.65 * Math.abs(i[k]!)));
      // Zahn k liegt bei k·60°, Phase k mod 3 speist ihn; gegenüberliegende Zähne haben entgegengesetzte Pole
      kappe.forEach((m, k) => {
        const a = Math.cos(w - k * 1.0472);
        m.color.copy(grau).lerp(a > 0 ? rot : gruen, Math.min(1, Math.abs(a) * 1.15));
      });
      pfeil.rotation.z = w - Math.PI / 2;
      laeufer.rotation.z = wl;
      seit += dt;
      if (seit < 0.05) return;
      seit = 0;
      tafel.male((c, B, H) => {
        const y = H * 0.52,
          h = H * 0.33;
        c.strokeStyle = 'rgba(42,34,25,.5)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(B * 0.05, y);
        c.lineTo(B * 0.95, y);
        c.stroke();
        F.forEach((f, k) => {
          c.strokeStyle = f;
          c.lineWidth = H * 0.018;
          c.beginPath();
          for (let x = 0; x <= 120; x++)
            c.lineTo(B * (0.05 + 0.9 * (x / 120)), y - h * Math.cos(w + (x / 120 - 0.35) * 9 - k * 2.0944));
          c.stroke();
        });
        c.strokeStyle = '#2a2219';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(B * 0.365, H * 0.1);
        c.lineTo(B * 0.365, H * 0.94);
        c.stroke();
        F.forEach((f, k) => {
          c.fillStyle = f;
          c.beginPath();
          c.arc(B * 0.365, y - h * i[k]!, H * 0.032, 0, 7);
          c.fill();
        });
      });
    };
    const stelle = (s: number): void => {
      hz = 10 + Math.round(s * 10) * 5;
      text(`${hz} Schwingungen je Sekunde: Das Feld läuft ${zahl(hz * 60, 0)}-mal in der Minute um`);
    };
    stelle(0.8);
    setze(1);
    return {
      gruppe: g,
      blick: [0.22, 0.24, 1],
      laeuft: true,
      takt: (dt) => {
        setze(dt);
        return true;
      },
      regler: { name: 'Frequenz', wert: 0.8, stelle },
      hinweis:
        'Der weiße Pfeil zeigt das umlaufende Magnetfeld, stark verlangsamt. Der Läufer folgt ihm, immer ein wenig langsamer.',
    };
  },

  lochkarte: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#7a4a2c', '#4a2b19'),
      N = 24;
    // Holleriths Zählmaschine: Tisch, Zählwerke, Presse mit federnden Stiften, Sortierkasten
    b.nimm(kasten(2.3, 0.07, 1.0, 0.015), h, [0, 1.0, 0]).nimm(
      kasten(2.2, 0.5, 0.05, 0.01),
      h,
      [0, 0.74, -0.4],
    );
    for (const x of [-1.02, 1.02])
      for (const z of [-0.4, 0.4])
        b.nimm(
          dreh(
            [
              [0.045, 0],
              [0.05, 0.3],
              [0.03, 0.36],
              [0.05, 0.42],
              [0.05, 0.98],
            ],
            20,
          ),
          h,
          [x, 0, z],
        );
    b.nimm(kasten(2.3, 1.2, 0.12, 0.02), h, [0, 1.66, -0.36]).nimm(
      kasten(2.4, 0.07, 0.2, 0.02),
      h,
      [0, 2.29, -0.36],
    );
    b.nimm(kasten(0.62, 0.1, 0.42, 0.012), guss('#33383b'), [-0.55, 1.08, 0.16]).nimm(
      kasten(0.54, 0.012, 0.3, 0.002),
      stoff('raster', { farbe: '#8d9296', farbe2: '#3a3f43', skala: 12 }),
      [-0.55, 1.137, 0.16],
    );
    b.nimm(kasten(0.78, 0.62, 0.52, 0.015), h, [1.62, 0.31, 0.0]);
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 3; k++)
        b.nimm(kasten(0.112, 0.016, 0.145, 0.003), matt('#3a281a'), [
          1.31 + i * 0.124,
          0.625,
          -0.16 + k * 0.16,
        ]);
    g.add(b.fertig());
    const deckel = teil(
      g,
      (q) => {
        q.nimm(kasten(0.6, 0.05, 0.38, 0.01), guss('#4b5054'), [0, 0, 0.19])
          .nimm(kasten(0.05, 0.03, 0.34, 0.008), guss('#4b5054'), [0.18, 0.02, 0.48])
          .nimm(zyl(0.025, 0.025, 0.2, 14), h, [0.18, 0.02, 0.66], [90, 0, 0]);
        for (let i = 0; i < 12; i++)
          for (let k = 0; k < 5; k++)
            q.nimm(zyl(0.005, 0.005, 0.07, 5), stahl(), [-0.24 + i * 0.044, -0.05, 0.08 + k * 0.055]);
      },
      [-0.55, 1.2, -0.03],
    );
    const klappe = teil(
      g,
      (q) => void q.nimm(kasten(0.114, 0.012, 0.147, 0.003), h, [0, 0, 0.073]),
      [0, 0.64, 0],
    );
    // 40 Zählwerke; vier davon sind groß und tragen, was wir wissen wollen
    const uhren = schirm(2.16, 1.06, 1400, { durchsichtig: true });
    uhren.mesh.position.set(0, 1.67, -0.297);
    g.add(uhren.mesh);
    // Karten für 24 erfundene Personen, wie bei der Volkszählung in Feldern gelocht
    const z = zufall(23),
      FELD: [string, string[]][] = [
        ['Geschlecht', ['Mann', 'Frau']],
        ['Stand', ['ledig', 'verheiratet', 'verwitwet']],
        ['geboren in', ['USA', 'Irland', 'Deutschland', 'China']],
        ['Alter', ['bis 14', 'bis 29', 'bis 49', 'ab 50']],
        ['kann lesen', ['ja', 'nein']],
      ],
      person = Array.from({ length: N }, () => {
        const alt = Math.floor(z() * 4),
          stand = alt === 0 ? 0 : z() < 0.62 ? 1 : z() < 0.6 ? 0 : 2;
        return [
          z() < 0.5 ? 0 : 1,
          stand,
          z() < 0.4 ? 1 : z() < 0.5 ? 0 : z() < 0.6 ? 2 : 3,
          alt,
          z() < 0.8 ? 0 : 1,
        ];
      });
    const karte = schirm(2.35, 0.95, 1100, { grund: '#e9dcb8', rau: 0.9 }),
      halter = new THREE.Group();
    halter.add(karte.mesh);
    halter.position.set(0, 0.47, 1.0);
    halter.rotation.x = -0.28;
    g.add(halter);
    teil(
      halter,
      (q) =>
        void q
          .nimm(
            extr(
              [
                [-1.175, -0.475],
                [1.175, -0.475],
                [1.175, 0.475],
                [-1.05, 0.475],
                [-1.175, 0.35],
              ],
              0.014,
            ),
            stoff('papier', { farbe: '#e2d3ab', farbe2: '#c9b888' }),
            [0, 0, -0.009],
          )
          .nimm(kasten(0.9, 0.05, 0.3, 0.01), h, [0, -0.47, -0.02]),
    );
    const stelle = (s: number): void => {
      const n = Math.max(1, Math.round(s * N)),
        p = person[n - 1]!,
        zaehl = (f: (q: number[]) => boolean): number => person.slice(0, n).filter(f).length;
      karte.male((c, B, H) => {
        c.clearRect(0, 0, B, H);
        c.fillStyle = '#e9dcb8';
        c.beginPath();
        c.moveTo(B * 0.053, 0);
        c.lineTo(B, 0);
        c.lineTo(B, H);
        c.lineTo(0, H);
        c.lineTo(0, H * 0.13);
        c.closePath();
        c.fill();
        let x = B * 0.035;
        c.textBaseline = 'middle';
        FELD.forEach(([t, w], i) => {
          const br = B * [0.165, 0.225, 0.25, 0.16, 0.16][i]!;
          c.fillStyle = '#5a4526';
          schrift(c, H * 0.074, 600);
          c.fillText(t, x, H * 0.16);
          c.strokeStyle = 'rgba(90,69,38,.4)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x, H * 0.23);
          c.lineTo(x + br * 0.9, H * 0.23);
          c.stroke();
          w.forEach((u, k) => {
            const y = H * (0.36 + k * 0.165),
              an = p[i] === k;
            c.beginPath();
            c.arc(x + H * 0.05, y, H * 0.045, 0, 7);
            if (an) {
              c.fillStyle = '#17130f';
              c.fill();
            } else {
              c.lineWidth = 2;
              c.stroke();
            }
            c.fillStyle = '#2a2015';
            schrift(c, H * 0.076, an ? 700 : 400);
            c.fillText(u, x + H * 0.13, y);
          });
          x += br;
        });
      });
      const werte = [
        ['Karten', n],
        ['verheiratet', zaehl((q) => q[1] === 1)],
        ['in Irland geboren', zaehl((q) => q[2] === 1)],
        ['beides zugleich', zaehl((q) => q[1] === 1 && q[2] === 1)],
      ] as const;
      uhren.male((c, B, H) => {
        const zeiger = (x: number, y: number, r: number, v: number): void => {
          c.fillStyle = '#f1ead8';
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.fill();
          c.strokeStyle = '#b48a44';
          c.lineWidth = r * 0.12;
          c.stroke();
          c.strokeStyle = '#2a2219';
          for (let i = 0; i < 20; i++) {
            const a = i * 18 * GRAD;
            c.lineWidth = r * (i % 5 ? 0.02 : 0.05);
            c.beginPath();
            c.moveTo(x + Math.sin(a) * r * 0.72, y - Math.cos(a) * r * 0.72);
            c.lineTo(x + Math.sin(a) * r * 0.88, y - Math.cos(a) * r * 0.88);
            c.stroke();
          }
          const a = v * 18 * GRAD;
          c.strokeStyle = '#a8321f';
          c.lineWidth = r * 0.07;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + Math.sin(a) * r * 0.76, y - Math.cos(a) * r * 0.76);
          c.stroke();
        };
        for (let k = 0; k < 10; k++)
          for (const y of [0.115, 0.89]) zeiger(B * (0.055 + k * 0.0989), H * y, H * 0.088, 0);
        werte.forEach(([t, v], i) => {
          const x = B * (0.125 + i * 0.25),
            r = H * 0.2;
          zeiger(x, H * 0.45, r, v);
          c.fillStyle = '#2a2219';
          schrift(c, r * 0.5, 700);
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(v), x, H * 0.45 + r * 0.42);
          c.fillStyle = '#f1e2bf';
          schrift(c, H * 0.054, 600);
          c.fillText(t, x, H * 0.715);
        });
      });
      const f = p[2]! * 4 + p[1]!;
      klappe.position.set(1.31 + (f % 6) * 0.124, 0.63, -0.235 + (Math.floor(f / 6) % 3) * 0.16);
      klappe.rotation.x = -65 * GRAD;
      const q = (s * N) % 1;
      deckel.rotation.x = -(0.05 + 0.6 * Math.abs(Math.cos(q * Math.PI)));
    };
    stelle(0.75);
    return {
      gruppe: g,
      blick: [0.16, 0.24, 1],
      regler: { name: 'Karten einlegen', wert: 0.75, stelle },
      hinweis:
        'Vorn eine Karte, vergrößert und deutsch beschriftet, die Personen sind erfunden. Bei jedem Loch taucht ein Stift ins Quecksilber und schließt einen Stromkreis.',
    };
  },

  roentgen: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#6b3f26', '#3f2417'),
      m = messing(),
      Y = 1.35;
    // Birnenförmige Röhre: links die Kathode, rechts treffen Elektronen auf Glas und Blech
    const glas = klar('#d5e8dc', 0.2);
    b.nimm(
      dreh(
        kurve(
          [
            [0.0, -0.62],
            [0.07, -0.6],
            [0.09, -0.4],
            [0.16, -0.22],
            [0.3, 0.05],
            [0.36, 0.3],
            [0.3, 0.54],
            [0.12, 0.68],
            [0, 0.7],
          ],
          60,
        ),
        50,
      ),
      glas,
      [-0.95, Y, 0],
      [0, 0, -90],
    ).nimm(
      rohr(
        [
          [-0.95, Y + 0.33, 0],
          [-0.93, Y + 0.5, 0],
          [-0.95, Y + 0.62, 0],
        ],
        0.035,
      ),
      glas,
    );
    b.nimm(
      verforme(zyl(0.13, 0.13, 0.02, 36), (v) => {
        v.y += (v.x * v.x + v.z * v.z) * 1.6;
      }),
      stoff('glatt', { farbe: '#cfd4d6', rau: 0.25, metall: 0.6 }),
      [-1.28, Y, 0],
      [0, 0, -90],
    )
      .nimm(stab([-1.58, Y, 0], [-1.28, Y, 0], 0.012, 10), stahl())
      .nimm(
        kasten(0.02, 0.24, 0.24, 0.004),
        stoff('glatt', { farbe: '#a9afb2', rau: 0.3, metall: 0.6 }),
        [-0.62, Y, 0],
        [0, 0, 40],
      )
      .nimm(stab([-0.62, Y, 0], [-0.93, Y + 0.6, 0], 0.01, 8), stahl());
    b.nimm(kasten(1.1, 0.07, 0.5, 0.015), h, [-0.95, 0.035, 0])
      .nimm(stab([-0.95, 0.05, -0.16], [-0.95, Y + 0.1, -0.16], 0.03, 12), h)
      .nimm(stab([-0.95, Y - 0.05, -0.16], [-0.98, Y - 0.05, 0.02], 0.02, 10), m)
      .nimm(ring(0.31, 0.014, 50, 8), m, [-0.86, Y, 0], [0, 90, 0]);
    // Funkeninduktor
    b.nimm(kasten(1.3, 0.2, 0.62, 0.02), h, [-0.75, 0.1, -1.0]).nimm(
      zyl(0.22, 0.22, 0.86, 44),
      seide('#3a2a22', '#241a15'),
      [-0.75, 0.48, -1.0],
      [0, 0, 90],
    );
    for (const s of [-1, 1])
      b.nimm(
        zyl(0.29, 0.29, 0.04, 44),
        stoff('gummi', { farbe: '#1d1a19' }),
        [-0.75 + s * 0.45, 0.48, -1.0],
        [0, 0, 90],
      )
        .nimm(stab([-0.75 + s * 0.3, 0.68, -1.0], [-0.75 + s * 0.3, 0.98, -1.0], 0.018, 10), m)
        .nimm(kugel(0.045, [1, 1, 1], 18), m, [-0.75 + s * 0.3, 1.0, -1.0]);
    b.nimm(
      rohr(
        [
          [-1.05, 1.0, -1.0],
          [-1.5, 1.15, -0.7],
          [-1.75, 1.3, -0.2],
          [-1.58, Y, 0],
        ],
        0.01,
      ),
      kupfer(),
    ).nimm(
      rohr(
        [
          [-0.45, 1.0, -1.0],
          [-0.6, 1.7, -0.7],
          [-0.9, 2.15, -0.2],
          [-0.95, Y + 0.62, 0],
        ],
        0.01,
      ),
      kupfer(),
    );
    // Hand vor der Fotoplatte
    b.nimm(kasten(0.14, 0.08, 1.3, 0.01), h, [1.25, 0.24, 0]).nimm(
      kasten(0.6, 0.06, 1.3, 0.01),
      h,
      [1.22, 0.03, 0],
    );
    for (const s of [-1, 1])
      b.nimm(kasten(0.07, 0.24, 0.07, 0.01), h, [1.25, 0.12, s * 0.5]).nimm(
        kasten(0.05, 1.66, 0.05, 0.008),
        h,
        [1.25, 1.1, s * 0.62],
      );
    b.nimm(kasten(0.05, 0.05, 1.29, 0.008), h, [1.25, 1.94, 0]);
    g.add(b.fertig());
    const platte = schirm(1.2, 1.62, 700, { rau: 0.35, leuchtet: 0.75 }),
      haut = stoff('glatt', { farbe: '#c99a7a', rau: 0.75 });
    platte.mesh.position.set(1.235, 1.1, 0);
    platte.mesh.rotation.y = -Math.PI / 2;
    g.add(platte.mesh);
    const handteil = new Bau();
    handform().forEach((p) => handteil.nimm(extr(p, 0.13, { fase: 0.045 }), haut));
    handteil
      .nimm(ring(0.066, 0.014, 26, 8), m, [-0.095, 0.7, 0], [84, 0, 0])
      .nimm(
        zyl(0.13, 0.17, 0.42, 26),
        stoff('gewebe', { farbe: '#2f3439', farbe2: '#23272b', skala: 3 }),
        [0, -0.42, 0],
      );
    const arm = handteil.fertig();
    arm.position.set(0.62, 0.92, 0.0);
    arm.rotation.set(0, Math.PI / 2, 0);
    arm.scale.setScalar(0.86);
    g.add(arm);
    const strahl = new THREE.Mesh(
        new THREE.ConeGeometry(0.85, 1.8, 40, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#bfe8c8',
          transparent: true,
          opacity: 0.07,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
      schein = new THREE.PointLight('#a8f0b8', 0.8, 2.2, 2);
    strahl.position.set(0.3, Y - 0.1, 0);
    strahl.rotation.z = 90 * GRAD;
    strahl.userData.unberuecksichtigt = true;
    schein.position.set(-0.75, Y, 0.1);
    g.add(strahl, schein);
    const text = bildtext(g);
    const stelle = (s: number): void => {
      const kv = 20 + Math.round(s * 10) * 10;
      platte.male((c, B, H) =>
        roentgenhand(c, B, H, klemme(0.82 - s * 1.15, 0.03, 0.82), klemme(1.02 - s * 0.62, 0.2, 0.95)),
      );
      text(
        `${kv} Kilovolt: ${s < 0.25 ? 'weiche Strahlen bleiben schon im Fleisch stecken' : s < 0.7 ? 'nur die Knochen halten die Strahlen auf' : 'harte Strahlen gehen auch durch Knochen'}`,
      );
    };
    stelle(0.4);
    return {
      gruppe: g,
      blick: [-0.62, 0.3, 1],
      laeuft: true,
      takt: (_d, t) => {
        schein.intensity = 0.7 + 0.25 * Math.sin(t * 31) * Math.sin(t * 7);
        return true;
      },
      regler: { name: 'Spannung erhöhen', wert: 0.4, stelle },
      hinweis:
        'Die Aufnahme ist nachgezeichnet: So wie im Dezember 1895 bei Anna Bertha Röntgen erscheint der Ring ganz schwarz.',
    };
  },

  funk: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#6b3f26', '#3f2417'),
      m = messing(),
      schw = stoff('glatt', { farbe: '#1f1c1b', rau: 0.3 });
    // Links Marconis Sender mit Funkenstrecke und Antenne, rechts ein Kristallempfänger
    b.nimm(kasten(1.0, 0.09, 0.9, 0.02), h, [-1.75, 0.045, 0]).nimm(
      zyl(0.13, 0.13, 0.6, 36),
      seide('#3a2a22', '#241a15'),
      [-1.75, 0.27, 0.15],
      [0, 0, 90],
    );
    for (const s of [-1, 1])
      b.nimm(zyl(0.18, 0.18, 0.03, 36), schw, [-1.75 + s * 0.31, 0.27, 0.15], [0, 0, 90])
        .nimm(stab([-1.75 + s * 0.2, 0.4, 0.15], [-1.75 + s * 0.2, 0.62, 0.15], 0.014, 10), m)
        .nimm(stab([-1.75 + s * 0.24, 0.63, 0.15], [-1.75 + s * 0.1, 0.63, 0.15], 0.01, 8), m)
        .nimm(kugel(0.07, [1, 1, 1], 26), m, [-1.75 + s * 0.1, 0.63, 0.15]);
    b.nimm(
      rohr(
        [
          [-1.65, 0.66, 0.15],
          [-1.6, 0.9, -0.05],
          [-1.75, 1.2, -0.25],
        ],
        0.008,
      ),
      kupfer(),
    )
      .nimm(stab([-1.75, 0.05, -0.25], [-1.75, 2.5, -0.25], 0.028, 12), holz())
      .nimm(
        kasten(0.5, 0.5, 0.012, 0.003),
        stoff('glatt', { farbe: '#b9a15c', rau: 0.4, metall: 0.5 }),
        [-1.75, 2.35, -0.22],
      )
      .nimm(stab([-1.75, 1.2, -0.22], [-1.75, 2.12, -0.22], 0.008, 6), kupfer());
    b.nimm(
      rohr(
        [
          [-1.85, 0.66, 0.15],
          [-2.15, 0.5, 0.1],
          [-2.2, 0.02, 0.0],
        ],
        0.008,
      ),
      kupfer(),
    );
    // Empfänger: Spule mit Schieber, Bleiglanz mit Drahtspitze, Kopfhörer
    b.nimm(kasten(1.9, 0.09, 1.0, 0.02), h, [1.25, 0.045, 0.15])
      .nimm(
        zyl(0.2, 0.2, 1.2, 44),
        stoff('papier', { farbe: '#c9a878', farbe2: '#a88a5c' }),
        [1.25, 0.34, -0.08],
        [0, 0, 90],
      )
      .nimm(wickel([0.72, 0.34, -0.08], [1.78, 0.34, -0.08], 0.206, 46, 0.0105, { seg: 6 }), kupfer());
    for (const x of [0.64, 1.86]) b.nimm(kasten(0.06, 0.5, 0.5, 0.012), h, [x, 0.33, -0.08]);
    b.nimm(stab([0.64, 0.6, -0.08], [1.86, 0.6, -0.08], 0.016, 10), m)
      .nimm(stab([1.8, 0.6, -0.3], [1.8, 2.3, -0.3], 0.02, 8), holz())
      .nimm(
        rohr(
          [
            [1.8, 2.25, -0.3],
            [1.9, 1.4, -0.28],
            [1.86, 0.62, -0.08],
          ],
          0.008,
        ),
        kupfer(),
      )
      .nimm(
        rohr(
          [
            [1.8, 2.28, -0.3],
            [2.3, 2.38, -0.4],
            [2.9, 2.3, -0.5],
          ],
          0.007,
        ),
        kupfer(),
      );
    b.nimm(
      gefaess(
        [
          [0, 0.02],
          [0.07, 0.02],
          [0.08, 0.07],
        ],
        0.012,
        26,
      ),
      m,
      [0.72, 0.09, 0.42],
    )
      .nimm(
        unruhe(kasten(0.09, 0.08, 0.08, 0.012), 0.01, 12, 3),
        stoff('metall', { farbe: '#7d858c', farbe2: '#4b5157', p: [0.3, 0, 0, 0], rau: 0.25, metall: 0.8 }),
        [0.72, 0.15, 0.42],
        [0, 30, 8],
      )
      .nimm(stab([0.98, 0.09, 0.42], [0.98, 0.27, 0.42], 0.016, 10), m)
      .nimm(
        rohr(
          [
            [0.98, 0.26, 0.42],
            [0.88, 0.29, 0.42],
            [0.79, 0.25, 0.42],
            [0.74, 0.19, 0.42],
          ],
          0.007,
        ),
        stahl(),
      );
    // Kopfhörer
    b.nimm(
      rohr(
        Array.from({ length: 18 }, (_, i): V3 => {
          const a = (i / 17) * Math.PI;
          return [
            1.55 + 0.26 * Math.cos(a),
            0.12 + 0.03 * Math.sin(a),
            0.62 - 0.0 + 0.3 * Math.sin(a) * -0.5,
          ];
        }),
        0.016,
      ),
      stahl(),
    );
    for (const s of [-1, 1])
      b.nimm(
        dreh(
          [
            [0, 0],
            [0.13, 0],
            [0.14, 0.03],
            [0.12, 0.08],
            [0.04, 0.085],
            [0.03, 0.06],
            [0, 0.06],
          ],
          34,
        ),
        schw,
        [1.55 + s * 0.26, 0.09, 0.66],
      );
    b.nimm(
      rohr(
        [
          [1.29, 0.12, 0.68],
          [1.2, 0.1, 0.55],
          [1.05, 0.1, 0.4],
        ],
        0.01,
      ),
      schw,
    ).nimm(
      rohr(
        [
          [1.81, 0.12, 0.66],
          [1.6, 0.1, 0.5],
          [1.05, 0.1, 0.38],
        ],
        0.01,
      ),
      schw,
    );
    b.nimm(kasten(1.9, 0.045, 0.4, 0.01), h, [0.1, 1.23, -0.93]).nimm(
      extr(rundeck(1.96, 1.06, 0.03), 0.05, { loecher: [rundeck(1.8, 0.9, 0.01)], fase: 0.008 }),
      h,
      [0.1, 1.78, -0.86],
    );
    for (const s of [-1, 1])
      b.nimm(stab([0.1 + s * 0.85, 0, -0.95], [0.1 + s * 0.85, 2.28, -0.92], 0.03, 10), h);
    g.add(b.fertig());
    const schieber = teil(
      g,
      (q) =>
        void q
          .nimm(kasten(0.1, 0.07, 0.08, 0.012), schw, [0, 0.0, 0])
          .nimm(
            rohr(
              [
                [0, -0.03, 0],
                [0, -0.055, 0.02],
              ],
              0.01,
            ),
            m,
          )
          .nimm(zyl(0.02, 0.02, 0.05, 12), m, [0, 0.055, 0]),
      [1.2, 0.6, -0.08],
    );
    const wellen = Array.from({ length: 7 }, () => {
        const w = new THREE.Mesh(
          ring(1, 0.012, 70, 5, Math.PI * 0.5),
          new THREE.MeshStandardMaterial({ color: '#d98a3a', transparent: true, depthWrite: false }),
        );
        w.userData.unberuecksichtigt = true;
        w.position.set(-1.75, 1.75, -0.22);
        w.rotation.z = -45 * GRAD;
        g.add(w);
        return w;
      }),
      blitz = new THREE.Mesh(
        rohr(
          [
            [-1.79, 0.63, 0.15],
            [-1.77, 0.645, 0.15],
            [-1.75, 0.62, 0.15],
            [-1.73, 0.64, 0.15],
            [-1.71, 0.63, 0.15],
          ],
          0.006,
          { spannung: 0 },
        ),
        new THREE.MeshStandardMaterial({ color: '#223', emissive: '#d8e8ff', emissiveIntensity: 1.8 }),
      ),
      licht = new THREE.PointLight('#bcd4ff', 0, 1.6, 2);
    licht.position.set(-1.75, 0.7, 0.35);
    g.add(blitz, licht);
    // Abstimmung: Resonanzkurve über drei Sendern
    const tafel = schirm(1.8, 0.9, 760, { grund: '#efe8d6', rau: 0.9 });
    tafel.mesh.position.set(0.1, 1.78, -0.855);
    g.add(tafel.mesh);
    const SENDER: [number, string][] = [
        [620, 'Sender A'],
        [900, 'Sender B'],
        [1240, 'Sender C'],
      ],
      text = bildtext(g);
    const stelle = (s: number): void => {
      const f = 500 + s * 900,
        antwort = (x: number): number => 1 / (1 + ((x - f) / 26) ** 2),
        best = SENDER.reduce((a, q) => (antwort(q[0]) > antwort(a[0]) ? q : a)),
        laut = antwort(best[0]);
      schieber.position.x = 1.76 - s * 1.02;
      tafel.male((c, B, H) => {
        const X = (x: number): number => B * (0.06 + (0.88 * (x - 450)) / 1000),
          y0 = H * 0.8;
        c.strokeStyle = '#2a2219';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(B * 0.05, y0);
        c.lineTo(B * 0.95, y0);
        c.stroke();
        c.fillStyle = 'rgba(217,138,58,.45)';
        c.beginPath();
        c.moveTo(X(450), y0);
        for (let x = 450; x <= 1450; x += 6) c.lineTo(X(x), y0 - H * 0.6 * antwort(x));
        c.lineTo(X(1450), y0);
        c.fill();
        for (const [x, t] of SENDER) {
          const a = antwort(x);
          c.fillStyle = a > 0.5 ? '#8a2f1c' : '#2a2219';
          c.fillRect(X(x) - 5, y0 - H * 0.5, 10, H * 0.5);
          schrift(c, H * 0.085, a > 0.5 ? 700 : 500);
          c.textAlign = 'center';
          c.fillText(t, X(x), y0 - H * 0.55);
        }
        c.fillStyle = '#2a2219';
        schrift(c, H * 0.075, 500);
        for (const x of [600, 900, 1200]) c.fillText(`${zahl(x, 0)} kHz`, X(x), H * 0.93);
      });
      text(
        `${zahl(Math.round(f), 0)} Kilohertz: ${laut > 0.6 ? `${best[1]} ist klar zu hören` : laut > 0.12 ? `${best[1]}, leise und verrauscht` : 'nur Rauschen'}`,
      );
    };
    const setze = (t: number): void => {
      wellen.forEach((w, i) => {
        const q = (t * 0.35 + i / 7) % 1;
        w.scale.setScalar(0.15 + q * 3.0);
        (w.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - q) ** 1.4;
      });
      const an = Math.sin(t * 40) > -0.2;
      blitz.visible = an;
      licht.intensity = an ? 0.8 : 0.1;
    };
    stelle(0.44);
    setze(1);
    return {
      gruppe: g,
      blick: [0.08, 0.3, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Sender suchen', wert: 0.44, stelle },
      hinweis:
        'Der Schieber wählt, wie viele Windungen mitschwingen. Nur eine Frequenz passt, alle anderen bleiben still. Die Sender sind erfunden.',
    };
  },

  film: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      h = holz('#7a4a2c', '#4a2b19'),
      m = messing();
    /** Ein Zug fährt ein, ein Mann hebt den Hut; p läuft von 0 bis 1 */
    const szene = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      B: number,
      H: number,
      p: number,
    ): void => {
      c.save();
      c.beginPath();
      c.rect(x, y, B, H);
      c.clip();
      c.translate(x, y);
      c.fillStyle = '#cfcabb';
      c.fillRect(0, 0, B, H);
      c.fillStyle = '#a9a493';
      c.beginPath();
      c.moveTo(0, H * 0.42);
      for (let i = 0; i <= 10; i++) c.lineTo((B * i) / 10, H * (0.4 - 0.05 * Math.sin(i * 1.3) ** 2));
      c.lineTo(B, H);
      c.lineTo(0, H);
      c.fill();
      // Bahnsteig rechts, Gleise laufen auf den Fluchtpunkt zu
      const fx = B * 0.3,
        fy = H * 0.42;
      c.fillStyle = '#e4dfd0';
      c.beginPath();
      c.moveTo(fx + B * 0.03, fy);
      c.lineTo(B, H * 0.72);
      c.lineTo(B, H);
      c.lineTo(B * 0.56, H);
      c.fill();
      c.fillStyle = '#7d7868';
      c.beginPath();
      c.moveTo(fx, fy);
      c.lineTo(B * 0.54, H);
      c.lineTo(-B * 0.1, H);
      c.fill();
      c.strokeStyle = '#3b372e';
      c.lineWidth = Math.max(1, B * 0.008);
      for (const e of [0.08, 0.44]) {
        c.beginPath();
        c.moveTo(fx, fy);
        c.lineTo(B * e, H);
        c.stroke();
      }
      // Lokomotive wächst, während sie näher kommt
      const s = 0.06 + 0.94 * p ** 2.4,
        lx = fx + (B * 0.27 - fx) * s,
        ly = fy + (H * 0.94 - fy) * s,
        r = B * 0.21 * s;
      c.fillStyle = 'rgba(245,243,236,.85)';
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.arc(
          lx + r * (0.4 + i * 0.55),
          ly - r * (2.55 + i * 0.32 + 0.2 * Math.sin(p * 20 + i)),
          r * (0.35 + i * 0.13),
          0,
          7,
        );
        c.fill();
      }
      c.fillStyle = '#4a463c';
      c.beginPath();
      c.moveTo(lx + r * 0.7, ly - r * 1.9);
      c.lineTo(fx, fy - H * 0.01);
      c.lineTo(fx, fy);
      c.lineTo(lx + r * 0.9, ly - r * 0.2);
      c.fill();
      c.fillStyle = '#1f1c18';
      c.beginPath();
      c.arc(lx, ly - r * 1.1, r, 0, 7);
      c.fill();
      c.fillRect(lx - r * 0.2, ly - r * 2.6, r * 0.4, r * 0.8);
      c.fillRect(lx - r * 1.15, ly - r * 0.42, r * 2.3, r * 0.3);
      c.fillStyle = '#8f8a7a';
      c.beginPath();
      c.arc(lx, ly - r * 1.1, r * 0.72, 0, 7);
      c.fill();
      c.fillStyle = '#efe9d6';
      for (const e of [-0.75, 0.75]) {
        c.beginPath();
        c.arc(lx + e * r, ly - r * 0.5, r * 0.16, 0, 7);
        c.fill();
      }
      // Menschen am Bahnsteig
      const mann = (mx: number, my: number, k: number, hut: number, schritt: number): void => {
        c.fillStyle = c.strokeStyle = '#26221c';
        c.lineCap = 'round';
        c.fillRect(mx - k * 0.13, my - k * 0.8, k * 0.26, k * 0.42);
        c.beginPath();
        c.arc(mx, my - k * 0.9, k * 0.09, 0, 7);
        c.fill();
        c.lineWidth = k * 0.1;
        for (const e of [-1, 1]) {
          c.beginPath();
          c.moveTo(mx, my - k * 0.42);
          c.lineTo(mx + e * k * 0.13 * Math.sin(schritt), my);
          c.stroke();
        }
        c.lineWidth = k * 0.07;
        const a = -0.3 + hut * 2.4;
        c.beginPath();
        c.moveTo(mx + k * 0.1, my - k * 0.74);
        c.lineTo(
          mx + k * (0.1 + 0.36 * Math.cos(1.57 - a)),
          my - k * (0.74 - 0.36 * Math.sin(1.57 - a) * (hut > 0.3 ? -1 : 1)),
        );
        c.stroke();
        c.fillRect(mx - k * 0.16, my - k * (1.0 + hut * 0.28), k * 0.32, k * 0.035);
        c.fillRect(mx - k * 0.09, my - k * (1.12 + hut * 0.28), k * 0.18, k * 0.13);
      };
      mann(B * (0.62 + 0.03 * p), H * 0.86, H * 0.42, 0, p * 40);
      mann(B * 0.86, H * 0.96, H * 0.6, 0.5 - 0.5 * Math.cos(p * 12), 1.2);
      c.restore();
    };
    // Kasten des Kinematographen: Kurbel, Linse, Blende; der Film läuft vorn sichtbar durch
    b.nimm(kasten(0.72, 0.92, 0.6, 0.02), h, [-1.55, 1.42, 0])
      .nimm(kasten(0.5, 0.34, 0.36, 0.015), h, [-1.55, 2.06, 0])
      .nimm(
        dreh(
          [
            [0.1, 0],
            [0.13, 0],
            [0.13, 0.14],
            [0.09, 0.22],
            [0.08, 0.22],
            [0.08, 0.02],
          ],
          34,
        ),
        m,
        [-1.19, 1.5, 0],
        [0, 0, -90],
      )
      .nimm(kugel(0.08, [0.4, 1, 1], 22), klar('#cfe0e6', 0.6), [-1.0, 1.5, 0]);
    for (const [x, z] of [
      [-1.95, 0.42],
      [-1.95, -0.42],
      [-1.05, 0.0],
    ] as const)
      b.nimm(stab([x, 0, z], [-1.55 + (x + 1.55) * 0.35, 0.98, z * 0.35], 0.032, 10), h);
    b.nimm(kasten(0.6, 0.06, 0.5, 0.012), h, [-1.55, 0.95, 0]);
    // Leinwand
    b.nimm(
      extr(rundeck(2.0, 1.52, 0.02), 0.05, { loecher: [rundeck(1.88, 1.4, 0.004)], fase: 0.006 }),
      h,
      [1.15, 1.5, -0.3],
      [0, -16, 0],
    );
    for (const s of [-1, 1])
      b.nimm(
        stab([1.15 + s * 0.92, 0, -0.32 + s * 0.27], [1.15 + s * 0.92, 2.24, -0.32 + s * 0.27], 0.03, 10),
        h,
      ).nimm(kasten(0.08, 0.05, 0.6, 0.01), h, [1.15 + s * 0.92, 0.025, -0.3 + s * 0.27]);
    g.add(b.fertig());
    const wand = schirm(1.9, 1.42, 480, { grund: '#efe9d6', leuchtet: 0.55 });
    wand.mesh.position.set(1.15, 1.5, -0.305);
    wand.mesh.rotation.y = -16 * GRAD;
    g.add(wand.mesh);
    const kurbel = teil(
      g,
      (q) =>
        void q
          .nimm(zyl(0.02, 0.02, 0.16, 12), stahl(), [0, 0, 0], [90, 0, 0])
          .nimm(kasten(0.04, 0.24, 0.025, 0.006), stahl(), [0, 0.1, 0.08])
          .nimm(zyl(0.028, 0.024, 0.13, 14), h, [0, 0.2, 0.15], [90, 0, 0]),
      [-1.55, 1.25, 0.36],
    );
    // Filmstreifen, fünf Bilder sichtbar, ein Loch je Bild wie bei Lumière
    const FB = 0.62,
      FH = 0.44,
      NF = 5,
      film = schirm(FB, FH * NF, 260, { grund: '#2a241c', rau: 0.35 });
    const streifen = film.mesh;
    streifen.geometry.dispose();
    streifen.geometry = bildnetz(
      (u, v) => {
        const y = (v - 0.5) * FH * NF;
        return [(u - 0.5) * FB, y, 0.05 * Math.sin(v * 5) - Math.max(0, -0.75 - y) * 0.9];
      },
      4,
      60,
    );
    streifen.position.set(-0.32, 1.18, 0.42);
    streifen.rotation.y = 0.18;
    streifen.castShadow = true;
    (streifen.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    g.add(streifen);
    const strahl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.05, 2.0, 4, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#fff0cc',
        transparent: true,
        opacity: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    strahl.position.set(0.1, 1.5, -0.14);
    strahl.rotation.z = -90 * GRAD;
    g.add(strahl);
    const DAUER = 4.2,
      text = bildtext(g);
    let bps = 16,
      letztes = -1;
    const setze = (t: number): void => {
      const n = Math.floor(t * bps),
        phase = (k: number): number => ((((k / bps) % DAUER) + DAUER) % DAUER) / DAUER;
      kurbel.rotation.z = -t * Math.PI * 4 * (bps / 16);
      if (n === letztes) return;
      letztes = n;
      wand.male((c, B, H) => szene(c, 0, 0, B, H, phase(n)));
      film.male((c, B, H) => {
        const h1 = H / NF;
        for (let i = 0; i < NF; i++) {
          szene(c, B * 0.13, i * h1 + h1 * 0.05, B * 0.74, h1 * 0.9, phase(n + i - 2));
          c.fillStyle = '#e8e2d2';
          for (const x of [0.065, 0.935]) {
            c.beginPath();
            c.arc(B * x, (i + 0.5) * h1, B * 0.03, 0, 7);
            c.fill();
          }
        }
      });
    };
    const stelle = (s: number): void => {
      bps = 1 + Math.round(s * 23);
      letztes = -1;
      text(
        `${bps} ${bps === 1 ? 'Bild' : 'Bilder'} in der Sekunde: ${bps < 8 ? 'Man sieht einzelne Fotos' : bps < 14 ? 'Es bewegt sich, aber es ruckelt' : 'Der Zug fährt'}`,
      );
    };
    stelle(0.65);
    setze(3.05);
    return {
      gruppe: g,
      blick: [-0.05, 0.24, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Schneller kurbeln', wert: 0.65, stelle },
      hinweis:
        'Der Streifen springt Bild für Bild weiter. Das Motiv, ein einfahrender Zug, zeigten die Lumières 1896.',
    };
  },

  elektron: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      Y = 1.12,
      glas = klar('#d8e8e2', 0.16),
      h = holz('#6b3f26', '#3f2417'),
      m = messing(),
      X1 = -0.35,
      X2 = 0.45,
      XE = 2.02;
    // Thomsons Röhre: Kathode, zwei Schlitze, Plattenpaar, runder Schirm mit Skala
    b.nimm(
      dreh(
        kurve(
          [
            [0.0, -2.12],
            [0.17, -2.1],
            [0.24, -1.95],
            [0.24, -1.55],
            [0.12, -1.38],
            [0.12, -1.0],
            [0.2, -0.75],
            [0.22, 0.3],
            [0.24, 0.8],
            [0.46, 1.15],
            [0.58, 1.55],
            [0.5, 1.88],
            [0.28, 2.06],
            [0, 2.12],
          ],
          110,
        ),
        60,
      ),
      glas,
      [0, Y, 0],
      [0, 0, -90],
    );
    b.nimm(
      zyl(0.14, 0.14, 0.02, 34),
      stoff('glatt', { farbe: '#cfd4d6', rau: 0.25, metall: 0.6 }),
      [-1.82, Y, 0],
      [0, 0, 90],
    ).nimm(stab([-2.3, Y, 0], [-1.82, Y, 0], 0.012, 8), stahl());
    for (const x of [-1.3, -1.08])
      b.nimm(
        extr(kreis(0.115, 36), 0.05, { loecher: [rundeck(0.05, 0.016, 0.004)] }),
        m,
        [x, Y, 0],
        [0, 90, 0],
      );
    for (const s of [-1, 1])
      b.nimm(
        kasten(X2 - X1, 0.012, 0.26, 0.002),
        stoff('glatt', { farbe: '#b9bec1', rau: 0.3, metall: 0.6 }),
        [(X1 + X2) / 2, Y + s * 0.13, 0],
      )
        .nimm(stab([0.05, Y + s * 0.13, 0], [0.05, Y + s * 0.36, 0], 0.01, 8), stahl())
        .nimm(kugel(0.025, [1, 1, 1], 12), m, [0.05, Y + s * 0.36, 0]);
    for (const x of [-1.45, 0.75])
      b.nimm(
        extr(
          [
            [-0.24, 0],
            [0.24, 0],
            [0.09, Y - 0.32],
            [0.17, Y - 0.12],
            [0.1, Y - 0.2],
            [-0.1, Y - 0.2],
            [-0.17, Y - 0.12],
            [-0.09, Y - 0.32],
          ],
          0.09,
          { fase: 0.01 },
        ),
        h,
        [x, 0.08, 0],
        [0, 90, 0],
      );
    b.nimm(kasten(4.3, 0.08, 0.85, 0.02), h, [-0.05, 0.04, 0]);
    // Batterie mit Umschalter
    b.nimm(kasten(0.9, 0.34, 0.42, 0.02), h, [0.05, 0.17, 1.0]);
    for (let i = 0; i < 5; i++)
      b.nimm(zyl(0.06, 0.06, 0.16, 20), i % 2 ? guss('#6d7276') : lack('#8d4436'), [
        -0.27 + i * 0.16,
        0.4,
        1.0,
      ]).nimm(zyl(0.016, 0.016, 0.05, 10), m, [-0.27 + i * 0.16, 0.5, 1.0]);
    b.nimm(
      rohr(
        [
          [0.05, Y + 0.36, 0],
          [-0.1, Y + 0.5, 0.45],
          [-0.32, 0.9, 0.95],
          [-0.27, 0.5, 1.0],
        ],
        0.01,
      ),
      lack('#a83a2a'),
    ).nimm(
      rohr(
        [
          [0.05, Y - 0.36, 0],
          [0.2, 0.55, 0.45],
          [0.42, 0.62, 0.9],
          [0.37, 0.5, 1.0],
        ],
        0.01,
      ),
      lack('#2f4a66'),
    );
    g.add(b.fertig());
    const skala = schirm(0.12, 0.9, 120, { durchsichtig: true });
    skala.male((c, B, H) => {
      c.fillStyle = c.strokeStyle = '#e4e8e5';
      c.lineWidth = 3;
      for (let i = -10; i <= 10; i++) {
        const y = H / 2 - (i / 11) * H * 0.48;
        c.beginPath();
        c.moveTo(B * (i % 5 ? 0.5 : 0.1), y);
        c.lineTo(B * 0.95, y);
        c.stroke();
      }
    });
    skala.mesh.position.set(1.72, Y, 0.38);
    g.add(skala.mesh);
    const zeichen = [1, -1].map((s) => {
        const t = aufschrift(g, 0.3, 0.2, [-0.52, Y + s * 0.13, 0.05], { steht: true });
        return t;
      }),
      strahlstoff = new THREE.MeshBasicMaterial({ color: '#8df0a8', transparent: true, opacity: 0.85 }),
      strahl = new THREE.Mesh(new THREE.BufferGeometry(), strahlstoff),
      fleck = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 20, 14),
        new THREE.MeshBasicMaterial({ color: '#d2ffdc' }),
      ),
      schein = new THREE.PointLight('#8df0a8', 0.5, 1.3, 2),
      text = bildtext(g);
    g.add(strahl, fleck, schein);
    const stelle = (s: number): void => {
      const u = Math.round((s * 2 - 1) * 20) * 10,
        a = (u / 200) * 0.1,
        k = a / (X2 - X1) ** 2,
        pkt: V3[] = [
          [-1.8, Y, 0],
          [X1, Y, 0],
        ];
      for (let i = 1; i <= 8; i++) {
        const x = (i / 8) * (X2 - X1);
        pkt.push([X1 + x, Y + k * x * x, 0]);
      }
      const st = 2 * k * (X2 - X1),
        ye = Y + a + st * (XE - X2);
      pkt.push([XE - 0.03 - Math.abs(ye - Y) * 0.16, ye, 0]);
      strahl.geometry.dispose();
      strahl.geometry = rohr(pkt, 0.011, { spannung: 0, seg: 8, stuecke: 80 });
      fleck.position.set(...pkt[pkt.length - 1]!);
      schein.position.set(XE - 0.25, ye, 0.2);
      zeichen[0]!(u > 0 ? '+' : u < 0 ? '−' : '');
      zeichen[1]!(u > 0 ? '−' : u < 0 ? '+' : '');
      text(
        u === 0
          ? 'Ohne Spannung läuft der Strahl gerade'
          : `${Math.abs(u)} Volt: Der Strahl biegt sich zur Plusplatte ${u > 0 ? 'nach oben' : 'nach unten'}`,
      );
    };
    stelle(0.86);
    return {
      gruppe: g,
      blick: [0.12, 0.3, 1],
      regler: { name: 'Spannung an den Platten', wert: 0.86, stelle },
      hinweis:
        'Teilchen mit negativer Ladung werden zur Plusplatte gezogen. Der Strahl ist sichtbar gemacht, in guten Röhren leuchtet nur der Fleck.',
    };
  },

  bakelit: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      bk = stoff('glatt', { farbe: '#231a16', rau: 0.2, klarlack: 0.6 }),
      braun = stoff('glatt', { farbe: '#4a2417', rau: 0.22, klarlack: 0.6 });
    // Fernsprecher aus Pressstoff, wie er ab den 1930er Jahren auf Millionen Tischen stand
    b.nimm(
      verforme(new THREE.BoxGeometry(1.5, 0.72, 1.2, 40, 30, 40), (v) => {
        const t = klemme(v.y / 0.72 + 0.5, 0, 1),
          e = 1 - 0.36 * t ** 1.5,
          n = 5,
          bx = 0.75,
          bz = 0.6,
          l = (Math.abs(v.x / bx) ** n + Math.abs(v.z / bz) ** n) ** (1 / n),
          m = Math.max(Math.abs(v.x / bx), Math.abs(v.z / bz)) || 1;
        v.x *= (m / (l || 1)) * e;
        v.z = v.z * (m / (l || 1)) * (1 - 0.42 * t ** 1.3) - 0.14 * t;
        v.y -= 0.045 * (v.x ** 2 + v.z ** 2) * t;
      }),
      bk,
      [-0.95, 0.38, 0],
    );
    b.nimm(extr(rundeck(1.54, 1.24, 0.24), 0.05, { fase: 0.012 }), bk, [-0.95, 0.03, 0], [90, 0, 0]);
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [-0.95 + s * 0.3, 0.66, -0.12],
            [-0.95 + s * 0.4, 0.8, -0.12],
            [-0.95 + s * 0.42, 0.92, -0.12],
          ],
          0.055,
        ),
        bk,
      ).nimm(
        rohr(
          [
            [-0.95 + s * 0.42, 0.9, -0.3],
            [-0.95 + s * 0.42, 0.86, -0.12],
            [-0.95 + s * 0.42, 0.9, 0.08],
          ],
          0.045,
        ),
        bk,
      );
    // Hörer
    b.nimm(
      rohr(
        [
          [-1.62, 1.0, -0.12],
          [-1.35, 1.09, -0.12],
          [-0.95, 1.12, -0.12],
          [-0.55, 1.09, -0.12],
          [-0.28, 1.0, -0.12],
        ],
        (t) => 0.075 + 0.02 * Math.abs(t - 0.5) * 2,
      ),
      bk,
    );
    for (const s of [-1, 1])
      b.nimm(
        dreh(
          kurve(
            [
              [0, 0],
              [0.16, 0],
              [0.2, 0.03],
              [0.19, 0.1],
              [0.1, 0.17],
              [0, 0.18],
            ],
            24,
          ),
          40,
        ),
        bk,
        [-0.95 + s * 0.68, 0.84, -0.12],
        [0, 0, s * 8],
      );
    const kabel = new THREE.CatmullRomCurve3(
      [
        [-1.63, 0.86, -0.12],
        [-1.86, 0.5, 0.05],
        [-1.95, 0.06, 0.3],
        [-1.75, 0.03, 0.55],
        [-1.6, 0.05, 0.2],
      ].map((p) => new THREE.Vector3(...(p as V3))),
    );
    b.nimm(
      rohr(
        kabel.getPoints(20).map((p): V3 => [p.x, p.y, p.z]),
        0.022,
      ),
      stoff('gewebe', { farbe: '#4a3a30', farbe2: '#2f2520', skala: 6 }),
    );
    // Schalter und Steckdose davor
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.24, 0],
          [0.24, 0.05],
          [0.18, 0.13],
          [0, 0.14],
        ],
        44,
      ),
      braun,
      [1.72, 0, 0.92],
    ).nimm(kasten(0.06, 0.09, 0.2, 0.02), braun, [1.72, 0.18, 0.92], [0, 35, 0]);
    b.nimm(
      dreh(
        [
          [0.24, 0],
          [0.22, 0.09],
          [0.16, 0.12],
          [0.1, 0.09],
          [0.09, 0.05],
          [0, 0.05],
        ],
        44,
      ),
      braun,
      [1.08, 0, 1.08],
    );
    for (const s of [-1, 1])
      b.nimm(zyl(0.022, 0.022, 0.02, 14), matt('#0d0b0a'), [1.08 + s * 0.042, 0.054, 1.08]);
    g.add(b.fertig());
    const zahlen = schirm(0.62, 0.62, 420, { durchsichtig: true, rau: 0.4 }),
      scheibe = new THREE.Group(),
      WL = (i: number): number => (-62 + i * 30) * GRAD;
    zahlen.male((c, B) => {
      c.fillStyle = '#ece4d0';
      c.beginPath();
      c.arc(B / 2, B / 2, B * 0.49, 0, 7);
      c.fill();
      c.fillStyle = '#17130f';
      schrift(c, B * 0.1, 600);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i < 10; i++)
        c.fillText(
          String((i + 1) % 10),
          B / 2 + Math.cos(-WL(i)) * B * 0.36,
          B / 2 + Math.sin(-WL(i)) * B * 0.36,
        );
    });
    scheibe.position.set(-0.95, 0.44, 0.545);
    scheibe.rotation.x = -0.52;
    zahlen.mesh.position.z = 0.012;
    scheibe.add(zahlen.mesh);
    const wahl = teil(
      scheibe,
      (q) =>
        void q
          .nimm(
            extr(kreis(0.31, 70), 0.02, {
              fase: 0.004,
              loecher: Array.from({ length: 10 }, (_, i) =>
                kreis(0.047, 22, 0.223 * Math.cos(WL(i)), 0.223 * Math.sin(WL(i))),
              ),
            }),
            bk,
            [0, 0, 0.05],
          )
          .nimm(
            zyl(0.11, 0.12, 0.02, 36),
            stoff('glatt', { farbe: '#c9ccce', rau: 0.3, metall: 0.5 }),
            [0, 0, 0.066],
            [90, 0, 0],
          ),
      [0, 0, 0],
    );
    g.add(scheibe);
    // Das Netz: Ringe aus Phenol, verbunden über Brücken aus Formaldehyd
    const Rg = 0.13,
      plaetze: V3[] = [],
      bind: [number, number][] = [],
      z = zufall(14),
      GX = 4,
      GY = 3,
      GZ = 2;
    for (let k = 0; k < GZ; k++)
      for (let j = 0; j < GY; j++)
        for (let i = 0; i < GX; i++)
          plaetze.push([0.52 + i * 0.44 + (j % 2) * 0.12, 0.42 + j * 0.44, -0.62 + k * 0.5 + (i % 2) * 0.1]);
    const nr = (i: number, j: number, k: number): number => k * GX * GY + j * GX + i;
    for (let k = 0; k < GZ; k++)
      for (let j = 0; j < GY; j++)
        for (let i = 0; i < GX; i++) {
          if (i < GX - 1) bind.push([nr(i, j, k), nr(i + 1, j, k)]);
          if (j < GY - 1 && (i + j + k) % 2 === 0) bind.push([nr(i, j, k), nr(i, j + 1, k)]);
          if (k < GZ - 1 && (i + j) % 2) bind.push([nr(i, j, k), nr(i, j, k + 1)]);
        }
    const NP = plaetze.length,
      ringe = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 16, 12), matt('#3a3f42', 0.45), NP * 6),
      ro = new THREE.InstancedMesh(ring(Rg, 0.016, 6, 8), matt('#3a3f42', 0.45), NP),
      br = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.05, 16, 12),
        matt('#c88a3a', 0.45),
        bind.length,
      ),
      st = new Faeden(bind.length * 2, 0.018, matt('#b9b2a2', 0.6)),
      los = plaetze.map(() => [z() * 6, z() * 6, z() * 6, zwischen(z, 0.7, 1.4)] as const),
      o = new THREE.Object3D(),
      sicht = plaetze.map((p) => new THREE.Vector3(...p)),
      v = new THREE.Vector3();
    for (const q of [ringe, ro, br]) {
      q.castShadow = true;
      q.frustumCulled = false;
      g.add(q);
    }
    g.add(st.netz);
    let hitze = 1;
    const text = bildtext(g),
      setze = (t: number): void => {
        const los_ = (1 - klemme((hitze - 0.15) / 0.75, 0, 1)) ** 1.4;
        plaetze.forEach((p, i) => {
          const [a, c, d, f] = los[i]!;
          sicht[i]!.set(
            p[0] + los_ * 0.16 * Math.sin(t * f + a),
            p[1] + los_ * 0.16 * Math.sin(t * f * 0.8 + c) - los_ * 0.1 * p[1],
            p[2] + los_ * 0.16 * Math.sin(t * f * 1.1 + d),
          );
          o.position.copy(sicht[i]!);
          o.rotation.set(
            0.25 + los_ * Math.sin(t * f * 0.6 + a) * 1.4,
            0.5 + los_ * Math.sin(t * f * 0.5 + d) * 1.6,
            0.2 * (i % 3),
          );
          o.scale.setScalar(1);
          o.updateMatrix();
          ro.setMatrixAt(i, o.matrix);
          const m4 = o.matrix.clone();
          for (let k = 0; k < 6; k++) {
            v.set(Rg * Math.cos(k * 1.0472), Rg * Math.sin(k * 1.0472), 0);
            ringe.setMatrixAt(
              i * 6 + k,
              m4.clone().multiply(new THREE.Matrix4().makeTranslation(v.x, v.y, 0)),
            );
          }
        });
        bind.forEach(([a, c], i) => {
          const A = sicht[a]!,
            C = sicht[c]!,
            fest = klemme((hitze * 1.15 - (i / bind.length) * 0.85 - 0.08) / 0.1, 0, 1),
            dx = C.clone().sub(A),
            l = dx.length();
          dx.divideScalar(l);
          const m1 = A.clone()
            .addScaledVector(dx, l / 2)
            .add(
              v
                .set(Math.sin(t * 1.3 + i), Math.sin(t * 1.1 + i * 2), Math.sin(t * 0.9 + i * 3))
                .multiplyScalar(0.1 * (1 - fest)),
            );
          o.position.copy(m1);
          o.rotation.set(0, 0, 0);
          o.scale.setScalar(1);
          o.updateMatrix();
          br.setMatrixAt(i, o.matrix);
          const r1 = Rg + 0.02,
            p1 = A.clone().addScaledVector(dx, fest ? r1 : l / 2),
            p2 = C.clone().addScaledVector(dx, fest ? -r1 : -l / 2);
          st.setze(i * 2, [p1.x, p1.y, p1.z], fest ? [m1.x, m1.y, m1.z] : [p1.x, p1.y + 0.001, p1.z]);
          st.setze(i * 2 + 1, fest ? [m1.x, m1.y, m1.z] : [p2.x, p2.y + 0.001, p2.z], [p2.x, p2.y, p2.z]);
        });
        ro.instanceMatrix.needsUpdate =
          ringe.instanceMatrix.needsUpdate =
          br.instanceMatrix.needsUpdate =
            true;
        wahl.rotation.z = -0.9 * Math.max(0, Math.sin(t * 1.1)) ** 2;
      };
    const stelle = (s: number): void => {
      hitze = s;
      text(
        s < 0.2
          ? 'Kalt: einzelne Moleküle, eine zähe Flüssigkeit'
          : s < 0.85
            ? 'Heiß und unter Druck: Die Ringe verknüpfen sich'
            : 'Ein einziges Netz: Es schmilzt nie wieder',
      );
      setze(1);
    };
    stelle(0.9);
    return {
      gruppe: g,
      blick: [0.12, 0.42, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Erhitzen', wert: 0.9, stelle },
      hinweis:
        'Rechts das Netz im Kleinen, stark vereinfacht: dunkle Ringe aus Phenol, dazwischen Brücken aus Formaldehyd.',
    };
  },
};
export default exponate;
