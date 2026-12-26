/** Zwei offene Uhrwerke an einer Wand: links Spindel und Waag, rechts Anker und Sekundenpendel. Maße in Metern. */
import * as THREE from 'three';
import { klemme, weich } from '../../core/zahlen.ts';
import { holz, matt, messing, stahl } from '../../exponate/stoffe.ts';
import { Faeden, schirm, schrift, wickel } from '../../exponate/teile.ts';
import type { Umfeld } from '../../three/buehne.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  kasten,
  kreis,
  kugel,
  quader,
  ring,
  rohr,
  unruhe,
  zahnrad,
  zyl,
  type P2,
} from '../../three/kit.ts';
import { stoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import {
  ANKER,
  KRONE,
  PENDEL0,
  TAG,
  WAAG0,
  ZAEHNE,
  anker,
  ausschlag,
  klaue,
  waagbewegung,
  type Pendel,
  type Waag,
} from '../modelle/uhr.ts';

export type Welche = 'waag' | 'pendel';
export interface Uhrenbank extends Werkbank {
  stelle(w: Waag, p: Pendel): void;
  /** Schlagdauer beider Uhren in Sekunden */
  schlaege(waag: number, pendel: number): void;
  zeige(welche: Welche, nah: boolean): void;
  /** Lässt einen Tag vergehen; `fehler` in Sekunden je Uhr */
  tag(fehler: Record<Welche, number>, fertig: () => void): void;
  /** Uhren auf die wahre Zeit stellen */
  richte(): void;
  onSchlag: ((w: Welche) => void) | null;
}
const XW = -0.41,
  XP = 0.41,
  R = 0.12,
  KR = 0.115;
/** Achsen der Pendeluhr: Anker, Steigrad, Zwischenrad, Minutenrad, Walze */
const P = { x: 0, y: 1.46 },
  E = { x: 0, y: P.y - R * ANKER },
  T = { x: 0.0702, y: E.y - 0.113 },
  C = { x: 0, y: E.y - 0.235 },
  B = { x: -0.06, y: C.y - 0.158 },
  M = 0.00313;
const KRONENMITTE = 1.1425,
  WALZE = 0.985,
  SPITZEN = 0.052,
  SPINDEL = SPITZEN + KRONE.d * KR;
const BEGINN = 10 * 3600 + 8 * 60;

const eisen = (): THREE.Material =>
  stoff('metall', { farbe: '#868889', farbe2: '#5d4a3c', p: [0.22, 0, 0, 0], rau: 0.48, metall: 0.68 });
/** Fenster zwischen den Speichen */
const fenster = (r0: number, r1: number, n: number, steg = 0.1): P2[][] =>
  Array.from({ length: n }, (_, i) => {
    const w = (Math.PI * 2) / n,
      p: P2[] = [];
    for (let k = 0; k <= 7; k++)
      p.push([
        Math.cos(i * w + steg + (k / 7) * (w - 2 * steg)) * r1,
        Math.sin(i * w + steg + (k / 7) * (w - 2 * steg)) * r1,
      ]);
    const s = Math.min(w / 2.2, (steg * r1) / r0);
    for (let k = 7; k >= 0; k--)
      p.push([
        Math.cos(i * w + s + (k / 7) * (w - 2 * s)) * r0,
        Math.sin(i * w + s + (k / 7) * (w - 2 * s)) * r0,
      ]);
    return p;
  });
const zahnkranz = (z: number, m: number): P2[] => zahnrad(z, (z / 2 + 0.92) * m, 2 * m, 0.4);
/** Winkel, unter dem Rad 2 in Rad 1 greift. `richtung` zeigt von Rad 1 zu Rad 2 */
function kaemme(a1: number, z1: number, richtung: number, z2: number): number {
  const f = (((richtung - a1) * z1) / (2 * Math.PI)) % 1;
  return richtung + Math.PI + ((f < 0 ? f + 1 : f) - 0.5) * ((2 * Math.PI) / z2);
}

export function baue(u: Umfeld, farbe: string): Uhrenbank {
  const b = werkbank(u, {
    blick: [0.04, 0.07, 1],
    ziel: [0, 0.87, 0],
    rahmen: [0.8, 0.82],
    neigung: [1.0, 1.55],
    licht: [-1.6, 3.3, 2.6],
    belichtung: 1.12,
  }) as Uhrenbank;
  b.onSchlag = null;
  const g = b.gruppe,
    fest = new Bau(),
    dunkel = holz('#6b4c32', '#3e2a1a');
  // Wand mit weichem Auslauf, damit Licht und Schatten des Tages zu sehen sind
  const wand = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 64),
    new THREE.MeshStandardMaterial({ color: '#343c43', roughness: 0.95, transparent: true }),
  );
  (wand.material as THREE.MeshStandardMaterial).onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = position.xy;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vU;')
      .replace(
        '#include <opaque_fragment>',
        'diffuseColor.a = 1.-smoothstep(.5,1.7,length(vU));\n#include <opaque_fragment>',
      );
  };
  wand.position.set(0, 0.95, -0.171);
  wand.receiveShadow = true;
  wand.renderOrder = -1;
  g.add(wand);
  const teil = (
    x: number,
    y: number,
    z: number,
    f: (q: Bau) => void,
    zu: THREE.Object3D = g,
  ): THREE.Group => {
    const q = new Bau();
    f(q);
    const o = q.fertig();
    o.position.set(x, y, z);
    zu.add(o);
    return o;
  };
  const seile = new Faeden(3, 0.0032, stoff('seil'));
  g.add(seile.netz);

  // ---- Waag ----
  const ei = eisen();
  fest.nimm(kasten(0.5, 0.032, 0.27, 0.004), dunkel, [XW, 0.62, -0.035]);
  for (const s of [-1, 1]) {
    fest.nimm(
      extr(
        [
          [0, 0],
          [0, -0.2],
          [0.03, -0.2],
          [0.2, -0.03],
          [0.2, 0],
        ],
        0.025,
      ),
      dunkel,
      [XW + s * 0.19 + 0.0125, 0.604, -0.17],
      [0, -90, 0],
    );
    for (const z of [-0.1, 0.055]) {
      fest.nimm(quader(0.016, 0.7, 0.016), ei, [XW + s * 0.165, 0.986, z]);
      fest.nimm(kugel(0.014), ei, [XW + s * 0.165, 1.347, z]);
    }
    for (const y of [0.655, 1.325]) fest.nimm(quader(0.012, 0.016, 0.16), ei, [XW + s * 0.165, y, -0.022]);
  }
  for (const z of [-0.1, 0.055])
    for (const y of [0.655, 1.325]) fest.nimm(quader(0.34, 0.016, 0.012), ei, [XW, y, z]);
  // Lagerbalken für die beiden Wellen, hinten; vorn nur ein schmaler Bügel
  for (const y of [WALZE, KRONENMITTE]) fest.nimm(quader(0.33, 0.014, 0.008), ei, [XW, y, -0.1]);
  fest.nimm(quader(0.33, 0.012, 0.008), ei, [XW, WALZE - 0.055, 0.052]);
  // Lager der Spindel oben und unten, Galgen mit Schnur
  for (const y of [1.0, 1.318])
    fest.nimm(quader(0.02, 0.01, 0.03), ei, [XW, y - (y < 1.1 ? 0.012 : 0), SPINDEL]);
  fest.nimm(quader(0.33, 0.01, 0.008), ei, [XW, 0.988, 0.055]);
  fest.nimm(
    rohr(
      [
        [XW, 1.325, -0.1],
        [XW, 1.5, -0.1],
        [XW, 1.535, -0.02],
        [XW, 1.53, SPINDEL],
      ],
      0.006,
      { seg: 8 },
    ),
    ei,
  );
  const kronenrad = teil(XW, KRONENMITTE, 0, (q) => {
    q.nimm(
      dreh(
        [
          [KR - 0.013, 0],
          [KR + 0.002, 0],
          [KR + 0.002, SPITZEN - 0.03],
          [KR - 0.013, SPITZEN - 0.03],
          [KR - 0.013, 0],
        ],
        60,
        { knick: 0.4 },
      ),
      ei,
      [0, 0, 0],
      [90, 0, 0],
    );
    for (let i = 0; i < 2; i++)
      q.nimm(quader(2 * KR - 0.02, 0.012, 0.008), ei, [0, 0, 0.012], [0, 0, i * 90 + 20]);
    // Zähne parallel zur Achse, Spitzen vorn an der Laufrichtung
    const a0 =
      270 -
      Math.asin(KRONE.d * Math.tan((KRONE.oeffnung * 2 - KRONE.los) * GRAD)) / GRAD +
      (180 / KRONE.zaehne -
        (KRONE.d * (Math.tan(KRONE.los * GRAD) - Math.tan((KRONE.oeffnung * 2 - KRONE.los) * GRAD))) / GRAD);
    for (let i = 0; i < KRONE.zaehne; i++) {
      const a = a0 + (i * 360) / KRONE.zaehne;
      q.nimm(
        extr(
          [
            [0, 0.03],
            [0.0035, 0.03],
            [0.028, 0],
            [0.0065, 0],
          ],
          0.009,
        ),
        ei,
        [Math.cos(a * GRAD) * KR, Math.sin(a * GRAD) * KR, SPITZEN - 0.03],
        [90, 0, a + 90],
      );
    }
    q.nimm(zyl(0.007, 0.007, 0.19, 12), ei, [0, 0, -0.045], [90, 0, 0]);
    q.nimm(extr(zahnkranz(8, 0.00438), 0.022), ei, [0, 0, -0.05]);
  });
  const walzeW = teil(XW, WALZE, -0.045, (q) => {
    q.nimm(extr(zahnkranz(64, 0.00438), 0.01, { loecher: fenster(0.03, 0.118, 4, 0.12) }), ei);
    q.nimm(zyl(0.04, 0.04, 0.032, 30), holz('#8c6a45', '#553c25'), [0, 0, 0.022], [90, 0, 0]);
    q.nimm(wickel([0, 0, 0.008], [0, 0, 0.036], 0.0425, 5, 0.003), 'seil');
    q.nimm(zyl(0.006, 0.006, 0.17, 12), ei, [0, 0, 0.03], [90, 0, 0]);
  });
  const spindel = teil(XW, 0, SPINDEL, (q) => {
    q.nimm(zyl(0.0036, 0.0036, 0.4, 12), ei, [0, 1.195, 0]);
    const l = (KRONE.d * KR) / Math.cos(KRONE.los * GRAD);
    // Jeder Lappen liegt mit der Fläche, die der Zahn schiebt, genau in der Achse
    for (const s of [1, -1]) {
      const w = s * KRONE.oeffnung * GRAD,
        n = [Math.cos(w) * s, Math.sin(w) * s] as const;
      q.nimm(
        quader(0.0024, 0.026, l),
        ei,
        [
          Math.sin(w) * l * 0.5 + n[0] * 0.0012,
          KRONENMITTE + s * (KR - 0.001),
          -Math.cos(w) * l * 0.5 + n[1] * 0.0012,
        ],
        [0, -s * KRONE.oeffnung, 0],
      );
    }
    q.nimm(kasten(0.54, 0.013, 0.011, 0.002), ei, [0, 1.392, 0]);
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) q.nimm(quader(0.004, 0.006, 0.013), ei, [s * (0.1 + i * 0.019), 1.4, 0]);
  });
  const reiter = [-1, 1].map(() =>
    teil(
      0,
      1.392,
      0,
      (q) =>
        void q
          .nimm(ring(0.011, 0.0025, 14, 6), ei, [0, 0, 0], [0, 90, 0])
          .nimm(zyl(0.002, 0.002, 0.02, 8), ei, [0, -0.02, 0])
          .nimm(
            zyl(0.02, 0.023, 0.045, 22, 0.003),
            stoff('metall', { farbe: '#8f8b85', rau: 0.55, metall: 0.5 }),
            [0, -0.05, 0],
          ),
      spindel,
    ),
  );
  const stein = teil(0, 0, 0.0, (q) => {
    q.nimm(
      unruhe(
        dreh(
          [
            [0, -0.16],
            [0.045, -0.15],
            [0.058, -0.09],
            [0.042, -0.03],
            [0, -0.022],
          ],
          26,
        ),
        0.006,
        14,
        5,
      ),
      stoff('stein', { farbe: '#a89f8f', farbe2: '#7f7665' }),
    );
    q.nimm(ring(0.013, 0.0035, 16, 8), ei, [0, -0.012, 0]);
  });
  // ---- Pendel ----
  const me = messing(),
    st = stahl(),
    px = XP;
  fest.nimm(kasten(0.4, 1.44, 0.03, 0.006), dunkel, [px, 0.93, -0.152]);
  fest
    .nimm(kasten(0.46, 0.04, 0.08, 0.008), dunkel, [px, 1.66, -0.13])
    .nimm(kasten(0.44, 0.03, 0.07, 0.008), dunkel, [px, 0.2, -0.135]);
  for (const s of [-1, 1]) {
    fest.nimm(quader(0.012, 0.6, 0.008), me, [px + s * 0.135, 1.09, -0.036]);
    for (const y of [0.83, 1.35])
      fest.nimm(zyl(0.006, 0.006, 0.1, 12), me, [px + s * 0.135, y, -0.088], [90, 0, 0]);
  }
  for (const y of [B.y, C.y, T.y, E.y, 0.795, 1.385])
    fest.nimm(quader(0.27, 0.01, 0.007), me, [px, y, -0.036]);
  fest.nimm(kasten(0.05, 0.05, 0.11, 0.006), me, [px, P.y + 0.01, -0.085]);
  // Vorderer Steg: hält die Wellen und lässt die Räder sehen
  const steg = (a: { x: number; y: number }, z: { x: number; y: number }): void => {
    const l = Math.hypot(z.x - a.x, z.y - a.y);
    fest.nimm(
      quader(0.011, l, 0.004),
      me,
      [px + (a.x + z.x) / 2, (a.y + z.y) / 2, 0.0655],
      [0, 0, (Math.atan2(z.y - a.y, z.x - a.x) * 180) / Math.PI - 90],
    );
  };
  steg(E, T);
  steg(T, C);
  steg(C, B);
  for (const q of [E, T, C, B])
    fest.nimm(zyl(0.012, 0.012, 0.005, 24), me, [px + q.x, q.y, 0.0655], [90, 0, 0]);
  for (const [q, s] of [
    [E, 1],
    [B, -1],
  ] as const)
    fest.nimm(
      rohr(
        [
          [px + q.x, q.y, 0.0655],
          [px + q.x + s * 0.13, q.y + 0.01, 0.06],
          [px + s * 0.137, q.y + 0.01, -0.03],
        ],
        0.0042,
        { seg: 8, spannung: 0.05 },
      ),
      me,
    );

  const welle = (q: Bau, z0: number, z1: number, r = 0.0038): Bau =>
    q.nimm(zyl(r, r, z1 - z0, 12), st, [0, 0, (z0 + z1) / 2], [90, 0, 0]);
  const steigrad = teil(px + E.x, E.y, 0.045, (q) => {
    const p: P2[] = [];
    for (let i = 0; i < ZAEHNE; i++)
      for (const [w, r] of [
        [3.2, 0.79],
        [0, 1],
        [0.7, 1],
        [8.2, 0.79],
      ] as const)
        p.push([Math.cos((135 + i * 12 + w) * GRAD) * r * R, Math.sin((135 + i * 12 + w) * GRAD) * r * R]);
    welle(
      q.nimm(extr(p, 0.005, { loecher: fenster(0.02, 0.08, 5, 0.11) }), me, [0, 0, -0.0025]),
      -0.085,
      0.04,
    );
    q.nimm(extr(zahnkranz(10, M), 0.016), st, [0, 0, -0.029]);
  });
  const zwischenrad = teil(px + T.x, T.y, 0.024, (q) => {
    welle(
      q.nimm(extr(zahnkranz(75, M), 0.006, { loecher: fenster(0.022, 0.1, 5) }), me, [0, 0, -0.003]),
      -0.062,
      0.043,
    );
    q.nimm(extr(zahnkranz(10, M), 0.014), st, [0, 0, -0.025]);
  });
  const minutenrad = teil(px + C.x, C.y, 0.006, (q) => {
    welle(
      q.nimm(extr(zahnkranz(80, M), 0.006, { loecher: fenster(0.024, 0.107, 5) }), me, [0, 0, -0.003]),
      -0.045,
      0.08,
    );
    q.nimm(extr(zahnkranz(12, M), 0.014), st, [0, 0, -0.024]);
  });
  const walzeP = teil(px + B.x, B.y, -0.012, (q) => {
    welle(
      q.nimm(extr(zahnkranz(96, M), 0.007, { loecher: fenster(0.055, 0.132, 6, 0.08) }), me, [0, 0, -0.004]),
      -0.03,
      0.08,
    );
    q.nimm(zyl(0.046, 0.046, 0.046, 40), me, [0, 0, 0.028], [90, 0, 0]);
    q.nimm(wickel([0, 0, 0.012], [0, 0, 0.044], 0.0485, 7, 0.0026), 'seil');
  });
  const ankerteil = teil(px, P.y, 0.045, (q) => {
    const s2 = stoff('metall', {
      farbe: '#8d949a',
      farbe2: '#5f666b',
      p: [0.08, 0, 0, 0],
      rau: 0.28,
      metall: 0.75,
    });
    for (const ein of [true, false]) {
      const k = klaue(ein, 3).map(([x, y]): P2 => [x * R, y * R]),
        a = k[0]!,
        z = k[k.length - 1]!,
        h = 0.1 * R;
      q.nimm(extr(k, 0.012), s2, [0, 0, -0.006]);
      q.nimm(extr(ein ? [a, z, [0, -h], [0, h]] : [a, [0, h], [0, -h], z], 0.0105), s2, [0, 0, -0.00525]);
    }
    q.nimm(zyl(0.017, 0.017, 0.016, 28), s2, [0, 0, 0], [90, 0, 0]);
    welle(q, -0.1, 0.012);
    q.nimm(
      rohr(
        [
          [0, 0, -0.085],
          [0, -0.14, -0.085],
          [0, -0.165, -0.1],
          [0, -0.165, -0.13],
        ],
        0.0032,
        { seg: 8, spannung: 0.1 },
      ),
      st,
    );
  });
  const pendel = teil(
    px,
    P.y,
    -0.075,
    (q) =>
      void q
        .nimm(zyl(0.0036, 0.0036, 1.06, 12), st, [0, -0.53, 0])
        .nimm(quader(0.01, 0.03, 0.002), st, [0, 0.008, 0]),
  );
  const linse = teil(
    0,
    -1,
    0,
    (q) =>
      void q.nimm(kugel(0.075, [1, 1, 0.32], 44), me).nimm(zyl(0.007, 0.007, 0.012, 6), st, [0, -0.086, 0]),
    pendel,
  );
  const gewicht = teil(
    0,
    0,
    0,
    (q) =>
      void q
        .nimm(zyl(0.036, 0.036, 0.13, 36, 0.004), me, [0, -0.095, 0])
        .nimm(ring(0.01, 0.0026, 16, 8), st, [0, -0.018, 0]),
  );
  g.add(fest.fertig());

  // ---- Zifferringe und Zeiger ----
  const blau = stoff('glatt', { farbe: '#22304a', rau: 0.25, metall: 0.4 });
  const blattring = (
    x: number,
    y: number,
    z: number,
    r0: number,
    r1: number,
    male: (c: CanvasRenderingContext2D, k: number) => void,
  ): void => {
    const s = schirm(r1 * 2.04, r1 * 2.04, 620, { durchsichtig: true });
    s.male((c, w) => {
      const k = w / (r1 * 2.04);
      c.save();
      c.translate(w / 2, w / 2);
      c.fillStyle = '#ece6d6';
      c.beginPath();
      c.arc(0, 0, r1 * k, 0, 7);
      c.arc(0, 0, r0 * k, 7, 0, true);
      c.fill('evenodd');
      c.fillStyle = c.strokeStyle = '#1c1a16';
      male(c, k);
      c.restore();
    });
    s.mesh.position.set(x, y, z);
    g.add(s.mesh);
    teil(
      x,
      y,
      z - 0.004,
      (q) => void q.nimm(extr(kreis(r1 * 1.015, 64), 0.003, { loecher: [kreis(r0 * 0.985, 64)] }), me),
    );
  };
  const marken = (
    c: CanvasRenderingContext2D,
    k: number,
    r: number,
    n: number,
    jede: number,
    l: number,
  ): void => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        gross = i % jede === 0;
      c.lineWidth = (gross ? 0.0022 : 0.0011) * k;
      c.beginPath();
      c.moveTo(Math.sin(a) * r * k, -Math.cos(a) * r * k);
      c.lineTo(Math.sin(a) * (r - (gross ? l * 1.5 : l)) * k, -Math.cos(a) * (r - (gross ? l * 1.5 : l)) * k);
      c.stroke();
    }
  };
  const ziffern = (c: CanvasRenderingContext2D, k: number, r: number, t: string[], h: number): void =>
    t.forEach((z, i) => {
      c.save();
      c.rotate((i / t.length) * Math.PI * 2);
      schrift(c, h * k, 640);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(z, 0, -r * k);
      c.restore();
    });
  const ROEMISCH = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  blattring(
    px + E.x,
    E.y,
    0.075,
    0.046,
    0.071,
    (c, k) => (marken(c, k, 0.0695, 60, 5, 0.004), ziffern(c, k, 0.0555, ['60', '15', '30', '45'], 0.0125)),
  );
  blattring(
    px + C.x,
    C.y,
    0.075,
    0.092,
    0.14,
    (c, k) => (marken(c, k, 0.138, 60, 5, 0.006), ziffern(c, k, 0.112, ROEMISCH, 0.021)),
  );
  blattring(
    XW,
    0.8,
    0.078,
    0.072,
    0.118,
    (c, k) => (marken(c, k, 0.116, 48, 4, 0.006), ziffern(c, k, 0.0915, ROEMISCH, 0.0195)),
  );
  const zeiger = (x: number, y: number, z: number, l: number, r: number): THREE.Group =>
    teil(
      x,
      y,
      z,
      (q) =>
        void q
          .nimm(
            extr(
              [
                [-r, -l * 0.16],
                [r, -l * 0.16],
                [r * 0.7, l * 0.68],
                [r * 1.9, l * 0.76],
                [0, l],
                [-r * 1.9, l * 0.76],
                [-r * 0.7, l * 0.68],
              ],
              0.0016,
            ),
            blau,
          )
          .nimm(zyl(r * 2.6, r * 2.6, 0.003, 18), blau, [0, 0, 0.001], [90, 0, 0]),
    );
  const zSek = zeiger(px + E.x, E.y, 0.08, 0.064, 0.0012),
    zMin = zeiger(px + C.x, C.y, 0.084, 0.13, 0.0028),
    zStd = zeiger(px + C.x, C.y, 0.08, 0.092, 0.0036),
    zWaag = zeiger(XW, 0.8, 0.083, 0.105, 0.0036);
  // Wo der Zeiger stehen müsste
  const soll = (x: number, y: number, z: number, r: number): THREE.Group =>
    teil(
      x,
      y,
      z,
      (q) =>
        void q.nimm(
          extr(
            [
              [-0.0085, r + 0.02],
              [0.0085, r + 0.02],
              [0, r + 0.002],
            ],
            0.003,
          ),
          matt(farbe, 0.5),
        ),
    );
  const sollW = soll(XW, 0.8, 0.078, 0.118),
    sollP = soll(px + C.x, C.y, 0.075, 0.14);

  // ---- Bewegung ----
  const z = {
    schlagW: 1.5,
    schlagP: 1,
    nW: 0.3,
    nP: 0.3,
    waag: { ...WAAG0 },
    pendel: { ...PENDEL0 },
    wahr: BEGINN,
    w: BEGINN,
    p: BEGINN,
    sek: 0,
    faden: 0.12,
    tag: null as null | {
      q: number;
      f: Record<Welche, number>;
      vor: [number, number, number];
      fertig: () => void;
    },
  };
  const a2 = kaemme(0, 10, Math.atan2(T.y - E.y, T.x - E.x), 75),
    a3 = kaemme(a2, 10, Math.atan2(C.y - T.y, C.x - T.x), 80),
    a4 = kaemme(a3, 12, Math.atan2(B.y - C.y, B.x - C.x), 96),
    aW = kaemme(0, 8, -Math.PI / 2, 64);
  const zeitpunkt = (s: number, umlauf: number): number => (-(s % umlauf) / umlauf) * Math.PI * 2;
  const male = (): void => {
    const h = waagbewegung(z.nW),
      k = anker(z.nP, ausschlag(z.pendel));
    spindel.rotation.y = -h.chi * GRAD;
    kronenrad.rotation.z = -h.psi * GRAD;
    walzeW.rotation.z = aW + (h.psi * GRAD) / 8;
    steigrad.rotation.z = -k.psi * GRAD;
    zwischenrad.rotation.z = a2 + (k.psi * GRAD) / 7.5;
    const mr = z.tag ? zeitpunkt(z.p, 3600) : (-k.psi * GRAD) / 60;
    minutenrad.rotation.z = a3 + mr;
    walzeP.rotation.z = a4 - mr / 8;
    ankerteil.rotation.z = pendel.rotation.z = k.phi * GRAD;
    zSek.rotation.z = -k.psi * GRAD + z.sek;
    zMin.rotation.z = zeitpunkt(z.p, 3600);
    zStd.rotation.z = zeitpunkt(z.p, 43200);
    zWaag.rotation.z = zeitpunkt(z.w, 43200);
    sollP.rotation.z = zeitpunkt(z.wahr, 3600);
    sollW.rotation.z = zeitpunkt(z.wahr, 43200);
    // Die Gewichte sinken im Lauf des Tages
    const fx = XW - 0.0425,
      fw = 0.56 - z.faden,
      gx = px + B.x - 0.0485,
      gy = 0.72 - z.faden;
    stein.position.set(fx, fw, -0.021);
    gewicht.position.set(gx, gy, 0.016);
    seile.setze(0, [fx, WALZE, -0.021], [fx, fw, -0.021]);
    seile.setze(1, [gx, B.y, 0.016], [gx, gy - 0.01, 0.016]);
    seile.setze(2, [XW, 1.528, SPINDEL], [XW, 1.39, SPINDEL], 0.7);
  };
  const warm = new THREE.Color('#ffab6b'),
    hell = new THREE.Color('#fff0dc'),
    nacht = new THREE.Color('#9fb6e0'),
    lz = b.licht.target.position,
    ld = b.licht.position.distanceTo(lz);
  const tageslicht = (stunde: number): void => {
    const w = ((stunde - 6) / 12) * Math.PI,
      s = Math.sin(w),
      t = weich((s + 0.06) / 0.4);
    b.licht.position
      .set(-3.2 * Math.cos(w), Math.max(0.5, 3.7 * Math.abs(s)), 2.6)
      .normalize()
      .multiplyScalar(ld)
      .add(lz);
    b.licht.color.copy(t > 0 ? warm : nacht).lerp(hell, weich(s / 0.6));
    b.licht.intensity = 0.22 + 3.1 * t;
    b.szene.environmentIntensity = 0.24 + 0.62 * t;
  };
  tageslicht(BEGINN / 3600);
  b.stelle = (w, p) => {
    z.waag = w;
    z.pendel = p;
    reiter.forEach((o, i) => o.position.setX((i ? 1 : -1) * w.arm));
    stein.scale.setScalar(Math.cbrt(w.antrieb / WAAG0.antrieb));
    linse.position.y = -p.l;
    linse.scale.setScalar(Math.cbrt(p.linse / PENDEL0.linse));
    gewicht.scale.setScalar(Math.cbrt(p.antrieb / PENDEL0.antrieb));
    male();
    u.anstoss();
  };
  b.schlaege = (w, p) => {
    z.schlagW = w;
    z.schlagP = p;
  };
  b.zeige = (welche, nah) => {
    if (!nah) return b.fasse([0, 0.87, 0], [0.8, 0.82], [0.04, 0.07, 1]);
    if (welche === 'waag') b.fasse([XW, 1.2, 0.04], [0.31, 0.225], [-0.42, 0.42, 1]);
    else b.fasse([XP, 1.335, 0.04], [0.23, 0.18], [0.22, 0.1, 1]);
  };
  b.richte = () => {
    z.w = z.p = z.wahr;
    z.sek = 0;
    male();
    u.anstoss();
  };
  b.tag = (f, fertig) => {
    b.richte();
    z.faden = 0.02;
    z.tag = { q: 0, f, vor: [z.wahr, z.w, z.p], fertig };
    if (u.ruhig) {
      schritt(99);
      male();
    }
    u.anstoss();
  };
  const schritt = (dt: number): void => {
    const d = z.tag;
    if (!d) return;
    d.q = klemme(d.q + dt / 4.2);
    const e = d.q < 1 ? weich(d.q) : 1;
    z.wahr = d.vor[0] + e * TAG;
    z.w = d.vor[1] + e * (TAG + d.f.waag);
    z.p = d.vor[2] + e * (TAG + d.f.pendel);
    z.faden = 0.02 + e * 0.2;
    tageslicht((z.wahr / 3600) % 24);
    if (d.q >= 1) {
      z.tag = null;
      z.sek = (-(d.f.pendel % 60) / 60) * Math.PI * 2;
      tageslicht(BEGINN / 3600);
      z.wahr %= TAG;
      queueMicrotask(d.fertig);
    }
  };
  b.bewege = (dt) => {
    if (u.ruhig) return false;
    const eile = z.tag ? 5 : 1,
      vW = Math.floor(z.nW),
      vP = Math.floor(z.nP);
    z.nW += (dt * eile) / z.schlagW;
    z.nP += (dt * eile) / z.schlagP;
    if (z.tag) schritt(dt);
    else {
      z.wahr += dt;
      z.w += (dt * 1.5) / z.schlagW;
      z.p += dt / z.schlagP;
      if (Math.floor(z.nW) > vW) b.onSchlag?.('waag');
      if (Math.floor(z.nP) > vP) b.onSchlag?.('pendel');
    }
    male();
    return true;
  };
  b.stelle(WAAG0, PENDEL0);
  return b;
}
