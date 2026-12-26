/** Vier Schauplätze einer Feuerstelle: Schlagen, Bohren, Nest, Holz. Eine Einheit sind zehn Zentimeter. */
import * as THREE from 'three';
import { klemme, weich } from '../../core/zahlen.ts';
import { zufall, zwischen } from '../../core/zufall.ts';
import { holz } from '../../exponate/stoffe.ts';
import { Faeden } from '../../exponate/teile.ts';
import type { Umfeld } from '../../three/buehne.ts';
import { glutkern, pyritknolle, zundernest } from '../../three/feuerzeug.ts';
import {
  Bau,
  GRAD,
  kasten,
  kugel,
  polar,
  quader,
  ring,
  rohr,
  tex,
  unruhe,
  zusatz,
  zyl,
  type V3,
} from '../../three/kit.ts';
import { rauch, stab } from '../../three/landschaft.ts';
import { feldstein, flamme } from '../../three/natur.ts';
import { STEINE, steinNetz, zweiseitig } from '../../three/stein.ts';
import { neuerStoff, stoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import {
  Bohrer,
  Feuer,
  MEHL,
  NASS,
  Nest,
  SCHLAG,
  TROCKEN,
  VORRAT,
  schlag,
  schlupf,
  type Brennholz,
  type Stein,
  type Zunder,
} from '../modelle/feuer.ts';

export type Platz = 'schlagen' | 'reiben' | 'nest' | 'feuer';
export type Brett = 'weich' | 'hart' | 'nass';
export type Ereignis =
  'schlag' | 'glut' | 'erschoepft' | 'flamme' | 'nestAus' | 'feuerAus' | 'zweiScheite' | 'scheitAus';
export interface Stand {
  bohrer: Bohrer;
  verlauf: [number, number][];
  nest: Nest;
  feuer: Feuer;
  schlaege: number;
  funken: number;
}
export interface Feuerbank extends Werkbank {
  zeige(p: Platz): void;
  brett(b: Brett): void;
  bohre(an: boolean, druck: number, tempo: number): void;
  zubehoer(stein: Stein, zunder: Zunder): void;
  schlage(): void;
  atme(v: number): void;
  neuesNest(): void;
  lege(art: Brennholz): boolean;
  zuende(): void;
  raeume(): void;
  stand: Stand;
  onStand: (() => void) | null;
  onEreignis: ((e: Ereignis) => void) | null;
}
/** So viele Bündel passen auf die Feuerstelle */
export const PLATZ: Record<Brennholz, number> = { reisig: 4, aeste: 3, scheit: 3 };
/** Zeitraffer beim Bohren und an der Feuerstelle */
export const RAFFER = { bohren: 1.6, feuer: 12 };

const BLICK: Record<Platz, { ziel: V3; rahmen: [number, number]; blick: V3 }> = {
  schlagen: { ziel: [0, 0.85, 0], rahmen: [1.6, 1.15], blick: [0.12, 0.5, 1] },
  reiben: { ziel: [0.5, 1.2, 0], rahmen: [3.35, 1.6], blick: [0.3, 0.5, 1] },
  nest: { ziel: [0, 0.75, 0], rahmen: [1.35, 1.15], blick: [0.1, 0.75, 1] },
  feuer: { ziel: [0, 1.5, 0], rahmen: [3.7, 2.35], blick: [0.12, 0.42, 1] },
};
const LOCH = { x: 0.55, z: 0.24 },
  HOCH = 0.2,
  SPINDEL = 0.075;

export function baue(u: Umfeld): Feuerbank {
  const b = werkbank(u, {
    blick: BLICK.schlagen.blick,
    ziel: BLICK.schlagen.ziel,
    rahmen: BLICK.schlagen.rahmen,
    boden: 0,
    neigung: [0.5, 1.5],
    belichtung: 1.15,
  }) as Feuerbank;
  b.onStand = b.onEreignis = null;
  const orte = {
    schlagen: new THREE.Group(),
    reiben: new THREE.Group(),
    nest: new THREE.Group(),
    feuer: new THREE.Group(),
  } satisfies Record<Platz, THREE.Group>;
  for (const o of Object.values(orte)) b.gruppe.add(o);
  const teil = (zu: THREE.Object3D, f: (q: Bau) => void, pos: V3 = [0, 0, 0]): THREE.Group => {
    const q = new Bau();
    f(q);
    const o = q.fertig();
    o.position.set(...pos);
    zu.add(o);
    return o;
  };
  const dunst = rauch({ h: 2.6, r: 0.16, n: 40, farbe: '#aeaca6', deck: 0, tempo: 0.24, wind: 0.16 });
  b.gruppe.add(dunst);
  const qualm = (deck: number, p: V3, h = 2.6, r = 0.16): void => {
    const w = (dunst.material as THREE.ShaderMaterial).uniforms.uW!.value as THREE.Vector4;
    w.set(h, r, w.z + (deck - w.z) * 0.12, w.w);
    dunst.position.set(...p);
    (dunst.material as THREE.ShaderMaterial).uniforms.uB!.value = u.renderer.domElement.height * 1.16;
    dunst.visible = w.z > 0.004;
  };
  const schein = new THREE.PointLight('#ff8a3a', 0, 0, 1.7);
  b.gruppe.add(schein);
  const heiss = (
    p: number,
  ): THREE.MeshStandardMaterial & { userData: { u: { uP: { value: THREE.Vector4 } } } } =>
    neuerStoff('glut', { p: [p, 2.4, 0, 0], skala: 3 });

  // ---- Schlagen ----
  const s = orte.schlagen,
    rinde = holz('#6d543c', '#3c2c1f');
  teil(
    s,
    (q) => void q.nimm(unruhe(kasten(2.3, 0.09, 1.5, 0.04), 0.03, 3, 4), rinde, [0, 0.045, 0.1], [0, 8, 0]),
  );
  const MATT = { ...STEINE.feuerstein, kern: '#2c2e30', kern2: '#4f4c47', rau: 0.7 };
  const partner: Record<Stein, THREE.Object3D> = {
    feuerstein: new THREE.Group(),
    pyrit: pyritknolle(0.52),
    stahl: new THREE.Group(),
  };
  partner.feuerstein.add(
    steinNetz(
      zweiseitig(8, {
        laenge: 1.05,
        breite: 0.72,
        dicke: 0.4,
        basis: 0.75,
        schlaege: 6,
        retusche: 6,
        rinde: true,
      }),
      MATT,
      50,
    ),
  );
  partner.feuerstein.scale.setScalar(0.56);
  partner.feuerstein.rotation.set(-0.7, 0.5, 0.5);
  partner.pyrit.rotation.set(0.62, 0, -0.22);
  teil(partner.stahl, (q) => {
    const st = stoff('metall', {
      farbe: '#767b80',
      farbe2: '#4a4038',
      p: [0.2, 0, 0, 0],
      rau: 0.4,
      metall: 0.75,
    });
    q.nimm(
      rohr(
        [
          [-0.52, 0.18, 0],
          [-0.6, 0.02, 0],
          [-0.42, -0.08, 0],
          [0, -0.1, 0],
          [0.42, -0.08, 0],
          [0.6, 0.02, 0],
          [0.52, 0.18, 0],
        ],
        (t) => 0.055 + 0.025 * Math.sin(t * Math.PI),
        { seg: 12, flach: 0.6 },
      ),
      st,
    );
  });
  for (const [id, o] of Object.entries(partner)) {
    o.position.set(-0.42, id === 'stahl' ? 0.95 : 0.98, -0.1);
    s.add(o);
  }
  // Unterlage, auf der der Gegenstein ruht
  teil(
    s,
    (q) =>
      void q.nimm(
        feldstein(0.5, 9, 0.75),
        stoff('stein', { farbe: '#77736b', farbe2: '#57534c' }),
        [-0.5, 0.36, -0.25],
      ),
  );
  const hammer = new THREE.Group(),
    klinge = steinNetz(
      zweiseitig(31, {
        laenge: 1.0,
        breite: 0.5,
        dicke: 0.22,
        basis: 0.5,
        schlaege: 7,
        retusche: 14,
        rinde: true,
      }),
      MATT,
      50,
    );
  klinge.rotation.set(0.2, 0.5, 2.35);
  klinge.scale.setScalar(0.62);
  hammer.add(klinge);
  s.add(hammer);
  const zunderOrt: V3 = [0.42, 0.16, 0.42];
  const zunder: Record<Zunder, THREE.Group> = {
    schwamm: teil(
      s,
      (q) =>
        void q
          .nimm(
            unruhe(kasten(0.72, 0.1, 0.52, 0.045), 0.03, 5, 8),
            stoff('leder', { farbe: '#a9703c', farbe2: '#6e4422', rau: 0.95, skala: 2 }),
            [0, 0, 0],
            [0, -14, 2],
          )
          .nimm(
            unruhe(kasten(0.4, 0.09, 0.34, 0.04), 0.03, 6, 5),
            stoff('leder', { farbe: '#b57b45', farbe2: '#6e4422', rau: 0.95, skala: 2 }),
            [0.24, 0.08, -0.12],
            [4, 24, -4],
          ),
      zunderOrt,
    ),
    gras: teil(s, (q) => zundernest(q, [0, -0.06, 0], 90, 4, 0.85), zunderOrt),
  };
  const fleckStoff = heiss(0),
    fleck = new THREE.Mesh(tex(unruhe(kugel(0.1, [1, 0.35, 1], 16), 0.02, 14)), fleckStoff);
  fleck.position.set(zunderOrt[0] - 0.06, zunderOrt[1] + 0.055, zunderOrt[2] + 0.05);
  fleck.visible = false;
  s.add(fleck);
  const NF = 20,
    brennend = new THREE.MeshBasicMaterial({ color: '#ffb45e' }),
    kalt = new THREE.MeshBasicMaterial({ color: '#c3d3e6' });
  // Kurze Leuchtspuren statt Punkte, so sieht das Auge fliegende Funken
  const funken = new Faeden(NF, 0.011, brennend),
    WEG = new THREE.Matrix4().makeScale(0, 0, 0);
  funken.netz.castShadow = funken.netz.receiveShadow = false;
  s.add(funken.netz);
  const loesche = (i: number): void => {
    funken.netz.setMatrixAt(i, WEG);
    funken.netz.instanceMatrix.needsUpdate = true;
  };
  const bahn = (q: (typeof flug)[number], t: number): V3 => [
    TREFF[0] + q.v[0] * t,
    Math.max(0.15, TREFF[1] + q.v[1] * t - 4.6 * t * t),
    TREFF[2] + q.v[2] * t,
  ];
  const flug = Array.from({ length: NF }, () => ({ an: false, t: 0, dauer: 1, v: [0, 0, 0] as V3 }));
  const TREFF: V3 = [-0.34, 1.08, 0.12];

  // ---- Reiben ----
  const r = orte.reiben;
  const bretter = {} as Record<Brett, THREE.Group>;
  for (const [id, h1, h2] of [
    ['weich', '#c9ab7c', '#94744a'],
    ['hart', '#8a6540', '#523a24'],
    ['nass', '#7d6547', '#46372a'],
  ] as const) {
    bretter[id] = teil(r, (q) => {
      const m = stoff('holz', { farbe: h1, farbe2: h2, rau: id === 'nass' ? 0.35 : 0.75 });
      q.nimm(kasten(3.7, HOCH, 1.0, 0.03), m, [0.1, HOCH / 2, 0]);
    });
  }
  // Löcher früherer Versuche und die Kerbe, in der sich das Mehl sammelt
  const kohle = new THREE.MeshStandardMaterial({ color: '#17120f', roughness: 1 });
  teil(r, (q) => {
    for (const x of [-1.25, -0.8, -0.35, 0.1])
      q.nimm(zyl(0.1, 0.1, 0.012, 24), kohle, [x, HOCH + 0.002, LOCH.z]).nimm(
        quader(0.06, 0.2, 0.17),
        kohle,
        [x, HOCH / 2 + 0.004, 0.418],
      );
    q.nimm(zyl(0.105, 0.105, 0.014, 24), kohle, [LOCH.x, HOCH + 0.002, LOCH.z]).nimm(
      quader(0.075, 0.202, 0.2),
      kohle,
      [LOCH.x, HOCH / 2 + 0.004, 0.404],
    );
    q.nimm(unruhe(kasten(0.9, 0.04, 0.55, 0.015), 0.015, 5, 3), rinde, [LOCH.x, 0.02, 0.7], [0, 6, 0]);
  });
  const spindel = teil(
    r,
    (q) => {
      const m = stoff('holz', { farbe: '#b8966a', farbe2: '#7f6342', rau: 0.7, skala: 1.4 });
      q.nimm(zyl(SPINDEL, SPINDEL, 2.2, 20, 0.02), m, [0, 1.1, 0]).nimm(
        zyl(0.03, SPINDEL, 0.1, 16),
        m,
        [0, 2.24, 0],
      );
      // Astansätze machen die Drehung sichtbar
      for (const [y, w] of [
        [0.55, 20],
        [0.98, 160],
        [1.75, 280],
        [1.92, 70],
      ] as const)
        q.nimm(kugel(0.028, [1, 1.7, 1], 10), stoff('holz', { farbe: '#7d5f3e', farbe2: '#4b3825' }), [
          Math.cos(w * GRAD) * SPINDEL,
          y,
          Math.sin(w * GRAD) * SPINDEL,
        ]);
      q.nimm(zyl(SPINDEL * 1.01, SPINDEL * 0.94, 0.13, 20), kohle, [0, 0.06, 0]);
    },
    [LOCH.x, HOCH - 0.02, LOCH.z],
  );
  const griff = teil(
    r,
    (q) => void q.nimm(feldstein(0.34, 6, 0.62), stoff('stein', { farbe: '#8b867c', farbe2: '#615c54' })),
    [LOCH.x, HOCH + 2.33, LOCH.z],
  );
  const YB = HOCH + 1.32,
    bogen = teil(
      r,
      (q) => {
        const m = holz('#8d6a45', '#4d3825');
        q.nimm(
          rohr(
            [
              [-2.35, 0, 0.02],
              [-1.7, 0, -0.34],
              [-0.6, 0.02, -0.62],
              [0.6, 0.02, -0.62],
              [1.7, 0, -0.34],
              [2.35, 0, 0.02],
            ],
            (t) => 0.06 + 0.02 * Math.sin(t * Math.PI),
            { seg: 12, stuecke: 48 },
          ),
          m,
        );
        for (const x of [-2.3, 2.3]) q.nimm(ring(0.068, 0.018, 16, 8), 'seil', [x, 0, 0], [0, 90, 0]);
      },
      [LOCH.x, YB, LOCH.z],
    );
  const schnur = new Faeden(2, 0.02, stoff('seil'));
  r.add(schnur.netz);
  teil(
    r,
    (q) =>
      void [-0.022, 0.022].forEach((y) =>
        q.nimm(
          ring(SPINDEL + 0.012, 0.02, 24, 8),
          'seil',
          [LOCH.x, YB + y, LOCH.z],
          [90 + (y > 0 ? 6 : -6), 0, 0],
        ),
      ),
  );
  const mehlStoff = new THREE.MeshStandardMaterial({ color: '#b98d5c', roughness: 1 }),
    haufen = new THREE.Mesh(tex(unruhe(kugel(0.2, [1.25, 0.62, 1], 30), 0.03, 14, 2)), mehlStoff);
  haufen.position.set(LOCH.x, 0.035, 0.6);
  haufen.castShadow = haufen.receiveShadow = true;
  const kernStoff = heiss(0),
    kern = new THREE.Mesh(tex(unruhe(kugel(0.085, [1.1, 0.6, 1], 16), 0.02, 14)), kernStoff);
  kern.position.set(LOCH.x, 0.1, 0.63);
  r.add(haufen, kern);
  const HELL = new THREE.Color('#bf9562'),
    BRAUN = new THREE.Color('#5b3a22'),
    SCHWARZ = new THREE.Color('#1b1512');

  // ---- Nest ----
  const n = orte.nest;
  teil(n, (q) => {
    q.nimm(unruhe(kasten(2.4, 0.08, 1.7, 0.03), 0.03, 3, 7), rinde, [0, 0.04, 0], [0, -7, 0]);
    zundernest(q, [0, 0.08, 0], u.stufe === 'hoch' ? 420 : 260, 12, 1.45);
  });
  const glutStoff = heiss(0.5),
    glut = new THREE.Mesh(tex(glutkern()), glutStoff);
  glut.position.set(0, 0.2, 0.02);
  const nestFlamme = flamme(1.25, 0.34, 5, 5);
  nestFlamme.position.set(0, 0.16, 0);
  n.add(glut, nestFlamme);

  // ---- Feuerstelle ----
  const f = orte.feuer;
  teil(f, (q) => {
    const st = stoff('stein', { farbe: '#77736b', farbe2: '#57534c' });
    for (let i = 0; i < 13; i++) {
      const [x, , z] = polar(3.0, (i / 13) * 360 + Math.sin(i * 9) * 6);
      q.nimm(feldstein(0.42 + 0.08 * Math.sin(i * 5), i + 3, 0.72), st, [x, 0.22, z], [0, i * 47, 0]);
    }
    q.nimm(
      unruhe(kugel(2.2, [1, 0.045, 1], 34), 0.05, 2.4, 4),
      new THREE.MeshStandardMaterial({ color: '#3a3531', roughness: 1 }),
      [0, 0.0, 0],
    );
  });
  const kohlenStoff = heiss(0),
    kohlen = new THREE.Mesh(tex(unruhe(kugel(1.25, [1, 0.13, 1], 30), 0.09, 4.4, 4)), kohlenStoff);
  kohlen.position.y = 0.06;
  const feuerNest = teil(f, (q) => zundernest(q, [0, 0.1, 0.2], 150, 7, 1.25)),
    feuerFlamme = flamme(2.7, 0.95, 5, 9);
  feuerFlamme.position.set(0, 0.2, 0);
  f.add(kohlen, feuerFlamme);
  /** Je Bündel: frisches Holz, verkohltes Holz und dessen Glut */
  interface Satz {
    frisch: THREE.Group;
    schwarz: THREE.Group;
    glut: ReturnType<typeof heiss>;
  }
  const saetze = {} as Record<Brennholz, Satz[]>;
  /** Glut sitzt innen, wo sich die Hölzer gegenseitig anstrahlen */
  const glutzone = (g: THREE.BufferGeometry, innen: number, ab: number): THREE.BufferGeometry =>
    zusatz(g, (x, _, z) => innen - ab * Math.hypot(x, z));
  const form = (art: Brennholz, i: number, q: Bau, m: THREE.Material): void => {
    const z = zufall(i * 7 + (art === 'aeste' ? 40 : 3));
    if (art === 'scheit') {
      const lage: [V3, V3, number][] = [
        [[-2.15, 0.45, 0.55], [2.05, 0.5, 0.8], 0.42],
        [[-2.05, 0.47, -0.75], [2.2, 0.45, -0.6], 0.44],
        [[-0.7, 1.25, 1.75], [0.6, 1.2, -1.75], 0.4],
      ];
      const [a, c, d] = lage[i]!;
      q.nimm(glutzone(unruhe(stab(a, c, d, 22), 0.045, 3, i + 2), 0.45, 0.34), m);
      return;
    }
    const viel = art === 'reisig' ? 18 : 5,
      R = art === 'reisig' ? 0.95 : 1.65,
      H = art === 'reisig' ? 1.15 : 2.15,
      d = art === 'reisig' ? 0.024 : 0.095;
    for (let k = 0; k < viel; k++) {
      const w = ((k + i * 0.37) / viel) * Math.PI * 2 + zwischen(z, -0.15, 0.15),
        x = Math.cos(w),
        y = Math.sin(w),
        h = H * zwischen(z, 0.88, 1.12);
      const spitze: V3 = [-x * 0.18 * R, h, -y * 0.18 * R],
        fuss: V3 = [x * R * zwischen(z, 0.85, 1.05), 0.08, y * R * zwischen(z, 0.85, 1.05)];
      if (art === 'reisig') {
        const m1: V3 = [
          (fuss[0] + spitze[0]) / 2 + zwischen(z, -0.09, 0.09),
          h * 0.52,
          (fuss[2] + spitze[2]) / 2 + zwischen(z, -0.09, 0.09),
        ];
        q.nimm(
          rohr([fuss, m1, spitze], (t) => d * (1.15 - 0.6 * t), { seg: 5, stuecke: 8 }),
          m,
        );
      } else
        q.nimm(
          glutzone(unruhe(stab(fuss, spitze, d * zwischen(z, 0.85, 1.1), 12), 0.014, 9, k + 1), 0.35, 0.45),
          m,
        );
    }
  };
  for (const art of ['reisig', 'aeste', 'scheit'] as const) {
    saetze[art] = Array.from({ length: PLATZ[art] }, (_, i) => {
      const g = heiss(0),
        m =
          art === 'reisig'
            ? stoff('holz', { farbe: '#8a6d4c', farbe2: '#54402b' })
            : stoff('rinde', { farbe: art === 'scheit' ? '#7c6450' : '#86694c', farbe2: '#463526' });
      const satz = {
        frisch: teil(f, (q) => form(art, i, q, m)),
        schwarz: teil(f, (q) => form(art, i, q, g)),
        glut: g,
      };
      satz.frisch.visible = satz.schwarz.visible = false;
      return satz;
    });
  }

  // ---- Ablauf ----
  const w = {
    platz: 'schlagen' as Platz,
    an: false,
    druck: 30,
    tempo: 0.8,
    weg: 0,
    vor: 0,
    stein: 'feuerstein' as Stein,
    zunder: 'schwamm' as Zunder,
    hieb: -1,
    glimmt: 0,
    atem: 0,
    uhr: 0,
    melde: 0,
    zwei: 0,
    einzeln: false,
    brett: 'weich' as Brett,
    fertig: false,
    wuerfel: zufall(Date.now() % 100000),
  };
  const neuerBohrer = (): Bohrer =>
    new Bohrer(w.brett === 'hart' ? 'hart' : 'weich', w.brett === 'nass' ? NASS : TROCKEN);
  b.stand = {
    bohrer: neuerBohrer(),
    verlauf: [],
    nest: new Nest(),
    feuer: new Feuer(),
    schlaege: 0,
    funken: 0,
  };
  const melde = (e?: Ereignis): void => {
    b.onStand?.();
    if (e) b.onEreignis?.(e);
  };
  const male = (dt: number): void => {
    const st = b.stand;
    let licht = 0,
      helle = 1;
    if (w.platz === 'schlagen') {
      const t = w.hieb < 0 ? 0 : klemme(w.hieb / 0.34),
        z = w.hieb < 0 ? 0 : Math.sin(Math.min(1, t) * Math.PI * 0.5) ** 3 - weich((w.hieb - 0.4) / 0.4);
      hammer.position.set(0.02 - 0.22 * z, 1.78 - 0.58 * z, 0.12);
      hammer.rotation.z = 0.35 - 0.5 * z;
      fleck.visible = w.glimmt > 0;
      fleck.scale.setScalar(0.5 + 0.9 * w.glimmt);
      fleckStoff.userData.u.uP.value.x = 0.85 * w.glimmt;
      for (let i = 0; i < NF; i++) {
        const q = flug[i]!;
        q.t += dt;
        const e = q.t / q.dauer;
        if (e >= 1) q.an = false;
        if (q.an)
          funken.setze(i, bahn(q, q.t), bahn(q, Math.max(0, q.t - 0.045 * (1 - 0.6 * e))), 1.3 - 0.9 * e);
        else loesche(i);
      }
      qualm(w.glimmt * 0.16, [fleck.position.x, fleck.position.y + 0.05, fleck.position.z], 1.6, 0.07);
      licht = flug.some((q) => q.an) && SCHLAG[w.stein].brennt ? 1.1 : w.glimmt * 0.25;
      helle = 0.62;
      schein.position.set(0, 0.6, 0.6);
    } else if (w.platz === 'reiben') {
      const o = st.bohrer,
        x = 1.35 * Math.sin(w.weg / 1.35);
      bogen.position.x = LOCH.x + x;
      spindel.rotation.y = -x / SPINDEL;
      const [l, rr] = [LOCH.x + x - 2.33, LOCH.x + x + 2.33];
      schnur.setze(0, [l, YB, LOCH.z + 0.02], [LOCH.x, YB - 0.02, LOCH.z + SPINDEL + 0.01]);
      schnur.setze(1, [rr, YB, LOCH.z + 0.02], [LOCH.x, YB + 0.02, LOCH.z - SPINDEL - 0.01]);
      griff.position.y = HOCH + 2.33 + (w.an ? 0.006 * Math.sin(w.weg * 9) : 0);
      const m = Math.cbrt(klemme(o.mehl / MEHL, 0, 1.6));
      haufen.visible = o.mehl > 0.002;
      haufen.scale.setScalar(Math.max(0.05, m));
      const anteil = o.mehl ? o.schwarz / o.mehl : 0;
      mehlStoff.color
        .copy(HELL)
        .lerp(BRAUN, klemme(anteil * 2.2))
        .lerp(SCHWARZ, klemme(anteil * 2.2 - 1));
      kern.visible = o.glut;
      kernStoff.userData.u.uP.value.x = o.glut ? klemme((o.haufen - 260) / 300) * 0.9 : 0;
      const hitze = weich((o.spitze - 190) / 190);
      qualm(
        o.glut ? 0.34 : Math.max(w.an ? 0.3 * hitze : 0.12 * hitze, o.dampf * 0.17 * (o.spitze > 95 ? 1 : 0)),
        [LOCH.x, HOCH + 0.02, LOCH.z + 0.16],
        2.6,
        0.13,
      );
      licht = o.glut ? 0.35 : 0;
      schein.position.set(LOCH.x, 0.35, 0.95);
    } else if (w.platz === 'nest') {
      const q = st.nest,
        h = klemme((q.T - 300) / 430);
      glutStoff.userData.u.uP.value.set(q.flamme ? 0.9 : q.aus ? 0 : 0.2 + 0.95 * h, 1.2 + 1.7 * h, 0, 0);
      glut.scale.setScalar(0.75 + 1.0 * q.reif + (q.aus ? -0.2 : 0));
      const an = q.flamme ? klemme(w.uhr / 0.7) : 0;
      nestFlamme.visible = an > 0;
      nestFlamme.scale.set(0.5 + 0.5 * an, 0.2 + 0.8 * an, 0.5 + 0.5 * an);
      qualm(q.flamme ? 0.05 : q.aus ? 0.05 : 0.1 + 0.42 * q.reif + 0.1 * h, [0, 0.35, 0], 2.8, 0.2);
      licht = q.flamme ? 5 * an : q.aus ? 0 : 0.35 + 1.3 * h * h;
      helle = 1 - 0.35 * an;
      schein.position.set(0, q.flamme ? 1.0 : 0.55, 0.25);
    } else {
      const q = st.feuer,
        P = q.leistung / 30000,
        g = Math.sqrt(klemme(P));
      feuerNest.visible = !q.angezuendet || q.nest > 0.05;
      feuerNest.scale.setScalar(q.angezuendet ? 0.4 + 0.6 * q.nest : 1);
      feuerFlamme.visible = q.leistung > 60;
      feuerFlamme.scale.set(0.42 + 0.95 * g, 0.25 + 1.45 * g, 0.42 + 0.95 * g);
      feuerFlamme.position.y = 0.2 + 0.28 * Math.min(3, q.zaehle('scheit', true));
      let k = 0;
      const nr = { reisig: 0, aeste: 0, scheit: 0 };
      for (const t of q.holz) {
        const satz = saetze[t.art][nr[t.art]++]!,
          an = t.brennt || t.rest < 1;
        satz.frisch.visible = !an && t.rest > 0;
        satz.schwarz.visible = an && t.rest > 0.02;
        satz.glut.userData.u.uP.value.x = t.brennt ? 0.34 + 0.3 * (1 - t.rest) : 0.2 * t.warm;
        if (t.art !== 'scheit')
          satz.schwarz.scale.set(0.55 + 0.45 * t.rest, 0.18 + 0.82 * t.rest, 0.55 + 0.45 * t.rest);
        k += t.kohle * (t.art === 'reisig' ? 0.3 : 1);
      }
      for (const art of ['reisig', 'aeste', 'scheit'] as const)
        for (let i = nr[art]; i < PLATZ[art]; i++)
          saetze[art][i]!.frisch.visible = saetze[art][i]!.schwarz.visible = false;
      kohlenStoff.userData.u.uP.value.x = klemme(k * 0.7) * 0.85;
      kohlen.visible = q.angezuendet;
      const schwelt = q.angezuendet && q.leistung < 9000 && q.holz.some((t) => t.rest > 0 && t.warm > 0.1);
      qualm(!q.angezuendet ? 0 : q.aus ? 0.14 : schwelt ? 0.3 : 0.1, [0, 0.5 + 1.6 * g, 0], 5, 0.42);
      licht = 9 * g + klemme(k) * 1.2;
      helle = 1 - 0.55 * weich(g * 1.6);
      schein.position.set(0.1, 0.9 + 1.3 * g, 0.5);
    }
    schein.intensity +=
      (licht * (0.93 + 0.07 * Math.sin(performance.now() / 61) * Math.sin(performance.now() / 97)) -
        schein.intensity) *
      Math.min(1, dt * 9 + (dt ? 0 : 1));
    b.licht.intensity += (3.1 * helle - b.licht.intensity) * Math.min(1, dt * 3 + (dt ? 0 : 1));
    b.szene.environmentIntensity = 0.25 + 0.6 * helle;
  };
  b.zeige = (p) => {
    w.platz = p;
    w.an = false;
    w.uhr = 0;
    for (const [id, o] of Object.entries(orte)) o.visible = id === p;
    ((dunst.material as THREE.ShaderMaterial).uniforms.uW!.value as THREE.Vector4).z = 0;
    b.fasse(BLICK[p].ziel, BLICK[p].rahmen, BLICK[p].blick);
    male(0);
    u.anstoss();
  };
  b.brett = (x) => {
    w.brett = x;
    w.an = false;
    for (const [id, o] of Object.entries(bretter)) o.visible = id === x;
    b.stand.bohrer = neuerBohrer();
    b.stand.verlauf = [[0, b.stand.bohrer.spitze]];
    male(0);
    melde();
    u.anstoss();
  };
  b.bohre = (an, druck, tempo) => {
    Object.assign(w, { an, druck, tempo });
    u.anstoss();
  };
  b.zubehoer = (stein, z) => {
    w.stein = stein;
    w.zunder = z;
    w.glimmt = 0;
    w.fertig = false;
    w.hieb = -1;
    for (const [id, o] of Object.entries(partner)) o.visible = id === stein;
    for (const [id, o] of Object.entries(zunder)) o.visible = id === z;
    funken.netz.material = SCHLAG[stein].brennt ? brennend : kalt;
    b.stand.schlaege = b.stand.funken = 0;
    male(0);
    melde();
    u.anstoss();
  };
  const treffer = (): void => {
    const e = schlag(w.stein, w.zunder, w.wuerfel),
      z = w.wuerfel,
      S = SCHLAG[w.stein];
    // Beim ersten Hieb trifft niemand
    if (++b.stand.schlaege < 3) e.glut = false;
    b.stand.funken += S.brennt ? e.funken : 0;
    flug.forEach((q, i) => {
      if (i >= e.funken) return;
      q.an = true;
      q.t = 0;
      q.dauer = S.brennt ? zwischen(z, 0.3, 0.55) : zwischen(z, 0.05, 0.1);
      q.v = [zwischen(z, 0.4, 2.6), zwischen(z, -0.4, 1.4), zwischen(z, 0.1, 1.6)];
    });
    if (e.glut) w.fertig = true;
    melde('schlag');
    if (e.glut) melde('glut');
  };
  b.schlage = () => {
    if (w.fertig || (w.hieb >= 0 && w.hieb < 0.45)) return;
    w.hieb = 0;
    if (u.ruhig) {
      w.hieb = -1;
      treffer();
      w.glimmt = w.fertig ? 1 : 0;
      male(0);
    }
    u.anstoss();
  };
  b.atme = (v) => {
    w.atem = v;
    u.anstoss();
  };
  b.neuesNest = () => {
    b.stand.nest = new Nest();
    w.uhr = 0;
    male(0);
    melde();
    u.anstoss();
  };
  b.lege = (art) => {
    const q = b.stand.feuer;
    if (q.holz.filter((t) => t.art === art).length >= PLATZ[art]) return false;
    q.lege(art);
    male(0);
    melde();
    u.anstoss();
    return true;
  };
  b.zuende = () => {
    b.stand.feuer.zuende();
    w.zwei = 0;
    w.einzeln = false;
    melde();
    u.anstoss();
  };
  b.raeume = () => {
    b.stand.feuer = new Feuer();
    male(0);
    melde();
    u.anstoss();
  };
  b.bewege = (dt) => {
    const st = b.stand;
    let laeuft = false;
    w.uhr += dt;
    if (w.platz === 'schlagen') {
      if (w.hieb >= 0) {
        const vor = w.hieb;
        w.hieb += dt;
        if (vor < 0.34 && w.hieb >= 0.34) treffer();
        if (w.hieb > 0.85) w.hieb = -1;
      }
      if (w.fertig) w.glimmt = klemme(w.glimmt + dt / 1.6);
      laeuft = w.hieb >= 0 || flug.some((q) => q.an) || (w.fertig && !u.ruhig);
    } else if (w.platz === 'reiben') {
      const o = st.bohrer,
        v = w.an ? w.tempo : 0,
        vorher = o.glut;
      if (!o.glut || w.an) o.schritt(dt * RAFFER.bohren, w.druck, v);
      // Der Bogen zieht so schnell wie eingestellt, die Spindel bleibt bei zu viel Druck zurück
      w.weg += dt * v * 10 * (1 - 0.4 * schlupf(w.druck));
      if (o.glut) {
        w.an = false;
        if (vorher) o.schritt(dt, 0, 0);
      }
      const letzter = st.verlauf[st.verlauf.length - 1];
      if (!letzter || o.zeit - letzter[0] > 0.6) {
        st.verlauf.push([o.zeit, o.spitze]);
        if (st.verlauf.length > 220) st.verlauf.splice(1, 1);
      }
      if (!vorher && o.glut) melde('glut');
      else if (w.an && o.kraft <= 0) {
        w.an = false;
        melde('erschoepft');
      }
      laeuft = w.an || o.spitze > 30 || o.kraft < VORRAT;
    } else if (w.platz === 'nest') {
      const q = st.nest,
        war = q.flamme,
        tot = q.aus;
      q.schritt(dt, w.atem);
      if (!war && q.flamme) {
        w.uhr = 0;
        melde('flamme');
      } else if (!tot && !war && q.aus) melde('nestAus');
      laeuft = !q.aus && (!q.flamme || !u.ruhig || w.uhr < 1);
    } else {
      const q = st.feuer,
        war = q.aus,
        vor = q.zaehle('scheit', true);
      if (q.angezuendet && !q.aus) {
        q.schritt(dt * RAFFER.feuer);
        const jetzt = q.zaehle('scheit', true);
        w.zwei = jetzt >= 2 ? w.zwei + dt * RAFFER.feuer : 0;
        if (w.zwei > 60 && !w.einzeln) {
          w.einzeln = true;
          melde('zweiScheite');
        }
        if (jetzt < vor && !q.aus) melde('scheitAus');
      }
      if (!war && q.aus) melde('feuerAus');
      laeuft = q.angezuendet && (!q.aus || w.uhr < 4 || !u.ruhig);
    }
    male(dt);
    w.melde += dt;
    if (laeuft && w.melde > 0.14) {
      w.melde = 0;
      melde();
    }
    return laeuft;
  };
  b.zubehoer('feuerstein', 'schwamm');
  b.brett('weich');
  b.zeige('schlagen');
  return b;
}
