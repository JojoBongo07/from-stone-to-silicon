import * as THREE from 'three';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  kasten,
  lege,
  polar,
  quader,
  ring,
  rohr,
  tuch,
  verbinde,
  type Geo,
  type P2,
  type V3,
} from '../../three/kit.ts';
import { stab } from '../../three/landschaft.ts';
import { stoff } from '../../three/stoff.ts';

/**
 * Bauteile für die Schauplätze der Reise: Häuser, Dächer, Fenster, Boote, Wagen, Möbel.
 * Alle Maße in Metern der jeweiligen Szene, Breite entlang x, Tiefe entlang z.
 */
type Stoff = Parameters<Bau['nimm']>[1];

/** Ein gedrehter Bauplatz: Angaben sind örtlich, das Ergebnis landet im Bau der Szene. */
export class Platz {
  readonly b: Bau;
  readonly pos: V3;
  readonly dreh: number;
  readonly mass: number;
  constructor(b: Bau, pos: V3, dreh_ = 0, mass = 1) {
    this.b = b;
    this.pos = pos;
    this.dreh = dreh_;
    this.mass = mass;
  }
  nimm(g: Geo, st: Stoff, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], mass: number | V3 = 1): this {
    this.b.nimm(lege(g, pos, rot, mass), st, this.pos, [0, this.dreh, 0], this.mass);
    return this;
  }
  /** Örtliche Lage in Szenenmaßen */
  welt(p: V3): V3 {
    const c = Math.cos(this.dreh * GRAD),
      s = Math.sin(this.dreh * GRAD),
      m = this.mass;
    return [
      this.pos[0] + (p[0] * c + p[2] * s) * m,
      this.pos[1] + p[1] * m,
      this.pos[2] + (-p[0] * s + p[2] * c) * m,
    ];
  }
  teil(name: string, f: (b: Bau) => void, pos: V3, rot: V3 = [0, 0, 0]): THREE.Group {
    const g = this.b.teil(name, f, this.welt(pos), [rot[0], rot[1] + this.dreh, rot[2]]);
    g.scale.setScalar(this.mass);
    return g;
  }
}

/** Getriebe eines Platzes: bewegte Teile, deren Lage in den örtlichen Maßen des Platzes bleibt */
export class Werk {
  readonly gruppe = new THREE.Group();
  constructor(p: Platz) {
    p.b.dazu(this.gruppe, p.pos, [0, p.dreh, 0], p.mass);
  }
  teil(f: (b: Bau) => void, pos: V3 = [0, 0, 0]): THREE.Group {
    const b = new Bau();
    f(b);
    const g = b.fertig();
    g.position.set(...pos);
    this.gruppe.add(g);
    return g;
  }
}
/** Legt ein Teil, das von 0 aus entlang +y gebaut ist, von a nach b (gleiches z); mit `lang` streckt es sich */
export function spanne(
  o: THREE.Object3D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  lang?: number,
): void {
  o.position.x = ax;
  o.position.y = ay;
  o.rotation.z = Math.atan2(by - ay, bx - ax) - Math.PI / 2;
  if (lang) o.scale.y = Math.hypot(bx - ax, by - ay) / lang;
}
/** Winkel eines Arms (Länge a) um den Nullpunkt, dessen Ende über eine Stange (Länge l) an (dx, dy) hängt */
export function gelenk(dx: number, dy: number, a: number, l: number, seite = 1): number {
  const D = Math.hypot(dx, dy);
  return (
    Math.atan2(dy, dx) + seite * Math.acos(Math.min(1, Math.max(-1, (a * a + D * D - l * l) / (2 * a * D))))
  );
}

/* ------------------------------------------------------------------------------------- Dächer */
/** Satteldach mit First entlang x; Unterkante der Traufe auf Höhe 0 */
export function satteldach(
  p: Platz,
  st: Stoff,
  w: {
    b: number;
    t: number;
    h: number;
    ueber?: number;
    dick?: number;
    giebel?: Stoff;
    pos?: V3;
    quer?: boolean;
  },
): void {
  const { b, t, h, ueber = 0.25, dick = 0.12, giebel, pos = [0, 0, 0], quer } = w;
  const B = quer ? t : b,
    T = quer ? b : t,
    d = quer ? 90 : 0;
  const a = Math.atan2(h, T / 2),
    l = Math.hypot(h, T / 2) + ueber / Math.cos(a);
  const teile: Geo[] = [];
  for (const s of [-1, 1])
    teile.push(
      lege(
        quader(B + 2 * ueber, dick, l, 'y'),
        [0, h / 2 - (Math.sin(a) * ueber) / Math.cos(a) / 2 + dick * 0.5, s * (T / 4 + ueber / 2)],
        [(s * a) / GRAD, 0, 0],
      ),
    );
  p.nimm(verbinde(teile), st, pos, [0, d, 0]);
  p.nimm(
    stab([-B / 2 - ueber, h + dick * 0.9, 0], [B / 2 + ueber, h + dick * 0.9, 0], dick * 0.62, 6),
    st,
    pos,
    [0, d, 0],
  );
  if (giebel)
    for (const s of [-1, 1])
      p.nimm(
        lege(
          extr(
            [
              [-T / 2, 0],
              [T / 2, 0],
              [0, h],
            ],
            0.12,
          ),
          [s * (B / 2 - 0.07), 0, 0],
          [0, 90, 0],
        ),
        giebel,
        pos,
        [0, d, 0],
      );
}

/** Geschwungenes Walmdach ostasiatischer Bauten: durchhängende Flächen, hochgezogene Ecken */
export function schwungdach(
  p: Platz,
  st: Stoff,
  w: {
    b: number;
    t: number;
    h: number;
    ueber?: number;
    ecke?: number;
    first?: number;
    pos?: V3;
    grat?: Stoff;
    bauch?: number;
  },
): void {
  const { b, t, h, ueber = 0.7, ecke = 0.45, pos = [0, 0, 0], grat = st, bauch = 1.45 } = w;
  const X = b / 2 + ueber,
    Z = t / 2 + ueber,
    lr = (w.first ?? Math.max(0.05, b - t * 0.85)) / 2;
  const hoehe = (x: number, z: number): number => {
    const s = Math.max(Math.abs(z) / Z, (Math.abs(x) - lr) / (X - lr), 0);
    return h * (1 - s) ** bauch + ecke * (Math.abs(x) / X) ** 7 * (Math.abs(z) / Z) ** 7 * 1;
  };
  const g = tuch(
    b,
    t,
    (u, v) => {
      const x = (u * 2 - 1) * X,
        z = (v * 2 - 1) * Z;
      return [x, hoehe(x, z), -z];
    },
    44,
    28,
  );
  p.nimm(g, st, pos);
  p.nimm(
    tuch(
      b,
      t,
      (u, v) => {
        const x = (u * 2 - 1) * X * 0.985,
          z = (v * 2 - 1) * Z * 0.985;
        return [
          x,
          Math.min(hoehe(x, z) - 0.09, 0.32 + ecke * (Math.abs(x) / X) ** 7 * (Math.abs(z) / Z) ** 7),
          z,
        ];
      },
      24,
      16,
    ),
    'holzDunkel',
    pos,
  );
  p.nimm(
    rohr(
      [
        [-lr - 0.12, h + 0.16, 0],
        [-lr * 0.5, h + 0.05, 0],
        [lr * 0.5, h + 0.05, 0],
        [lr + 0.12, h + 0.16, 0],
      ],
      0.09,
      { seg: 7 },
    ),
    grat,
    pos,
  );
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const l: V3[] = [];
      for (let i = 0; i <= 7; i++) {
        const k = i / 7,
          x = sx * (lr + (X - lr) * k),
          z = sz * Z * k;
        l.push([x, hoehe(x, z) + 0.04, z]);
      }
      p.nimm(rohr(l, 0.06, { seg: 6, stuecke: 14 }), grat, pos);
    }
}

/** Kegeldach aus Stroh oder Gras */
export const kegeldach = (r: number, h: number, seg = 26): Geo =>
  dreh(
    [
      [r, 0],
      [r * 0.98, 0.12],
      [r * 0.62, h * 0.42],
      [r * 0.24, h * 0.8],
      [0.04, h],
      [0, h],
    ],
    seg,
  );

/* ------------------------------------------------------------------------------ Wände, Fenster */
export const nachtglas = (f = '#ffc06a', s = 1.5): THREE.Material =>
  stoff('glatt', { farbe: '#2a2017', glut: f, glutstaerke: s, rau: 0.3 });
export const tagglas = (): THREE.Material => stoff('glatt', { farbe: '#27343a', rau: 0.12, metall: 0.4 });

/** Fenster in der xy-Ebene, Blick nach +z; `sprossen` = Teilung [senkrecht, waagerecht] */
export function fenster(
  p: Platz,
  pos: V3,
  b: number,
  h: number,
  w: {
    glas?: Stoff;
    rahmen?: Stoff;
    sprossen?: [number, number];
    dreh?: number;
    bogen?: boolean;
    sims?: Stoff;
  } = {},
): void {
  const { glas = tagglas(), rahmen = 'weiss', sprossen = [2, 3], sims } = w,
    d = Math.min(0.07, b * 0.07),
    rot: V3 = [0, w.dreh ?? 0, 0];
  p.nimm(quader(b, h, 0.03, 'y'), glas, pos, rot);
  const l: Geo[] = [];
  const kante = (x: number, y: number, bb: number, hh: number): void =>
    void l.push(lege(quader(bb, hh, 0.06, 'y'), [x, y, 0.03]));
  for (const s of [-1, 1]) {
    kante((s * b) / 2, 0, d * 1.3, h + d);
    kante(0, (s * h) / 2, b + d * 1.3, d * 1.3);
  }
  for (let i = 1; i < sprossen[0]; i++) kante(-b / 2 + (b * i) / sprossen[0], 0, d * 0.7, h);
  for (let i = 1; i < sprossen[1]; i++) kante(0, -h / 2 + (h * i) / sprossen[1], b, d * 0.7);
  p.nimm(verbinde(l), rahmen, pos, rot);
  if (w.bogen)
    p.nimm(
      extr(
        [
          ...Array.from({ length: 13 }, (_, i): P2 => [
            Math.cos((i / 12) * Math.PI) * (b / 2 + d),
            Math.sin((i / 12) * Math.PI) * b * 0.32,
          ]),
        ],
        0.08,
      ),
      sims ?? rahmen,
      [pos[0], pos[1] + h / 2, pos[2]],
      rot,
    );
  if (sims) p.nimm(quader(b + d * 5, d * 1.6, 0.16), sims, [pos[0], pos[1] - h / 2 - d, pos[2]], rot);
}

/** Offene Schachtel: Boden und die genannten Wände (n = −z, s = +z, w = −x, o = +x) */
export function raum(
  p: Platz,
  w: {
    b: number;
    t: number;
    h: number;
    dick?: number;
    wand: Stoff;
    boden?: Stoff;
    seiten?: string;
    sockel?: number;
  },
): void {
  const { b, t, h, dick = 0.2, seiten = 'nw', sockel = 0.12 } = w;
  p.nimm(quader(b + dick * 2, sockel, t + dick * 2, 'y'), w.boden ?? w.wand, [0, sockel / 2 - 0.02, 0]);
  if (seiten.includes('n')) p.nimm(quader(b + dick * 2, h, dick, 'y'), w.wand, [0, h / 2, -t / 2 - dick / 2]);
  if (seiten.includes('s')) p.nimm(quader(b + dick * 2, h, dick, 'y'), w.wand, [0, h / 2, t / 2 + dick / 2]);
  if (seiten.includes('w')) p.nimm(quader(dick, h, t, 'y'), w.wand, [-b / 2 - dick / 2, h / 2, 0]);
  if (seiten.includes('o')) p.nimm(quader(dick, h, t, 'y'), w.wand, [b / 2 + dick / 2, h / 2, 0]);
}

/* ------------------------------------------------------------------------------------- Möbel */
export function tisch(p: Platz, pos: V3, b: number, t: number, h = 0.78, st: Stoff = 'holz', rot = 0): void {
  const l = [lege(kasten(b, 0.06, t, 0.012, 'x'), [0, h - 0.03, 0])];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      l.push(
        lege(quader(0.07, h - 0.06, 0.07, 'y'), [x * (b / 2 - 0.08), (h - 0.06) / 2, z * (t / 2 - 0.08)]),
      );
  p.nimm(verbinde(l), st, pos, [0, rot, 0]);
}
export function hocker(p: Platz, pos: V3, h = 0.46, st: Stoff = 'holz'): void {
  p.nimm(
    verbinde([
      lege(kasten(0.36, 0.05, 0.32, 0.01), [0, h, 0]),
      ...[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([x, z]) => lege(quader(0.045, h, 0.045, 'y'), [x! * 0.14, h / 2, z! * 0.12])),
    ]),
    st,
    pos,
  );
}
export function leiter(b: Bau, a: V3, c: V3, breite = 0.42, st: Stoff = 'holz'): void {
  const A = new THREE.Vector3(...a),
    C = new THREE.Vector3(...c),
    r = C.clone().sub(A),
    q = new THREE.Vector3(-r.z, 0, r.x);
  if (q.lengthSq() < 1e-6) q.set(1, 0, 0);
  q.normalize().multiplyScalar(breite / 2);
  const v = (o: THREE.Vector3, s: number): V3 => [o.x + q.x * s, o.y, o.z + q.z * s];
  for (const s of [-1, 1]) b.nimm(stab(v(A, s), v(C, s), 0.03), st);
  const n = Math.max(2, Math.round(r.length() / 0.32));
  for (let i = 1; i < n; i++) {
    const o = A.clone().addScaledVector(r, i / n);
    b.nimm(stab(v(o, -1), v(o, 1), 0.018, 5), st);
  }
}
export const kiste = (b = 0.7, h = 0.5, t = 0.5): Geo =>
  verbinde([
    kasten(b, h, t, 0.015),
    ...[-1, 1].map((s) => lege(quader(0.05, h * 1.04, t * 1.05, 'y'), [s * b * 0.36, 0, 0])),
  ]);
export function fass(p: Platz, pos: V3, h = 0.8, st: Stoff = 'holz'): void {
  p.nimm(
    dreh(
      [
        [0, 0],
        [h * 0.3, 0],
        [h * 0.36, h * 0.3],
        [h * 0.37, h * 0.5],
        [h * 0.36, h * 0.7],
        [h * 0.3, h],
        [h * 0.27, h],
        [h * 0.26, h * 0.95],
        [0, h * 0.95],
      ],
      20,
    ),
    st,
    pos,
  );
  for (const y of [0.16, 0.84])
    p.nimm(ring(h * 0.33, 0.014, 20, 6), 'schmiedeeisen', [pos[0], pos[1] + h * y, pos[2]], [90, 0, 0]);
}
export const sack = (r = 0.3): Geo =>
  dreh(
    [
      [0, 0],
      [r * 0.9, 0],
      [r * 1.08, r * 0.6],
      [r * 0.95, r * 1.6],
      [r * 0.4, r * 2.1],
      [r * 0.48, r * 2.35],
      [0, r * 2.3],
    ],
    14,
  );
export const krug = (h = 0.6): Geo =>
  dreh(
    [
      [0, 0],
      [h * 0.18, 0],
      [h * 0.36, h * 0.35],
      [h * 0.34, h * 0.62],
      [h * 0.16, h * 0.82],
      [h * 0.2, h],
      [h * 0.15, h],
      [h * 0.12, h * 0.84],
      [0, h * 0.8],
    ],
    20,
  );

/* ------------------------------------------------------------------------------------- Räder */
/** Speichenrad in der xy-Ebene, Achse z */
export function speichenrad(
  r: number,
  w: { speichen?: number; felge?: number; breit?: number; nabe?: number } = {},
): Geo {
  const { speichen = 10, felge = r * 0.09, breit = r * 0.1, nabe = r * 0.16 } = w;
  const l: Geo[] = [
    lege(
      dreh(
        [
          [r - felge, -breit / 2],
          [r, -breit / 2],
          [r, breit / 2],
          [r - felge, breit / 2],
          [r - felge, -breit / 2],
        ],
        40,
      ),
      [0, 0, 0],
      [90, 0, 0],
    ),
    lege(
      dreh(
        [
          [0, -breit],
          [nabe, -breit],
          [nabe, breit],
          [0, breit],
        ],
        14,
      ),
      [0, 0, 0],
      [90, 0, 0],
    ),
  ];
  for (let i = 0; i < speichen; i++) {
    const [x, , y] = polar(r - felge * 0.6, (i / speichen) * 360),
      [a, , c] = polar(nabe * 0.8, (i / speichen) * 360);
    l.push(stab([a, c, 0], [x, y, 0], breit * 0.24, 5));
  }
  return verbinde(l);
}
/** Scheibenrad aus drei Bohlen */
export const scheibenrad = (r: number, d = 0.08): Geo =>
  verbinde([
    lege(
      dreh(
        [
          [0, -d / 2],
          [r, -d / 2],
          [r, d / 2],
          [0, d / 2],
        ],
        30,
      ),
      [0, 0, 0],
      [90, 0, 0],
    ),
    ...[-0.4, 0.4].map((y) => lege(quader(r * 1.5, r * 0.12, d * 1.5), [0, y * r, 0])),
    lege(
      dreh(
        [
          [0, -d * 1.6],
          [r * 0.16, -d * 1.6],
          [r * 0.16, d * 1.6],
          [0, d * 1.6],
        ],
        14,
      ),
      [0, 0, 0],
      [90, 0, 0],
    ),
  ]);

/** Wasserrad, Achse z, mit Schaufeln */
export function wasserrad(
  r: number,
  breit: number,
  w: { schaufeln?: number; kranz?: number; st?: Stoff } = {},
): (b: Bau) => void {
  const { schaufeln = 20, kranz = r * 0.2, st = 'holzDunkel' } = w;
  return (b) => {
    for (const s of [-1, 1]) {
      b.nimm(
        lege(
          dreh(
            [
              [r - kranz, -0.03],
              [r, -0.03],
              [r, 0.03],
              [r - kranz, 0.03],
              [r - kranz, -0.03],
            ],
            44,
          ),
          [0, 0, 0],
          [90, 0, 0],
        ),
        st,
        [0, 0, (s * breit) / 2],
      );
      for (let i = 0; i < 6; i++) {
        const [x, , y] = polar(r - kranz * 0.5, i * 60 + 12);
        b.nimm(stab([0, 0, (s * breit) / 2], [x, y, (s * breit) / 2], r * 0.028, 5), st);
      }
    }
    for (let i = 0; i < schaufeln; i++) {
      const w2 = (i / schaufeln) * 360,
        [x, , y] = polar(r - kranz * 0.5, w2);
      b.nimm(quader(kranz * 1.05, 0.035, breit, 'z'), st, [x, y, 0], [0, 0, w2 + 14]);
    }
    b.nimm(stab([0, 0, -breit * 0.85], [0, 0, breit * 0.85], r * 0.07, 10), st);
  };
}

/* ------------------------------------------------------------------------------------- Boote */
export interface Rumpfmass {
  lang: number;
  breit: number;
  hoch: number;
  /** Anhebung von Bug und Heck über die Mitte */
  bug?: number;
  heck?: number;
  /** 0 spitz … 1 breit abgeschnitten */
  spiegel?: number;
  /** 0 = Rundboden, 1 = flacher Kasten */
  flach?: number;
}
/** Bootsrumpf entlang x, Bug bei +x; Kiel auf Höhe 0. Liefert Schale und Deckform (Halbbreite, Reling je Stelle). */
export function rumpf(m: Rumpfmass): {
  schale: Geo;
  breite: (u: number) => number;
  bord: (u: number) => number;
  /** Ausschnitt der Schale; v läuft von einer Reling (0) über den Kiel (0,5) zur anderen (1) */
  stueck: (u0: number, u1: number, v0: number, v1: number) => Geo;
  /** Querschott an der Stelle u, `bis` = Anteil der Höhe */
  schott: (u: number, bis?: number, dick?: number) => Geo;
} {
  const { lang, breit, hoch, bug = hoch * 0.6, heck = hoch * 0.4, spiegel = 0.3, flach = 0.2 } = m;
  // u: 0 Heck … 1 Bug
  const breite = (u: number): number =>
    (breit / 2) *
    Math.min(
      1,
      (spiegel + (1 - spiegel) * Math.sin(Math.min(1, u * 1.9) * Math.PI * 0.5)) *
        Math.sin(Math.min(1, (1 - u) * 2.1) * Math.PI * 0.5) ** 0.72,
    );
  const bord = (u: number): number =>
    hoch + heck * Math.max(0, 1 - u * 2.4) ** 2 + bug * Math.max(0, (u - 0.55) / 0.45) ** 2;
  const kiel = (u: number): number =>
    hoch * 0.5 * Math.max(0, (u - 0.72) / 0.28) ** 2 + hoch * 0.24 * Math.max(0, 1 - u * 4) ** 2;
  const lage = (u: number, v: number): V3 => {
    const k = v * 2 - 1,
      s = Math.abs(k),
      w = breite(u),
      a = kiel(u),
      o = bord(u);
    const e = 0.42 - 0.27 * flach,
      y = a + (o - a) * s ** (1 / e / 1.6) * 0.999,
      x = w * Math.min(1, s ** e * 1.0);
    return [(u - 0.5) * lang + (u > 0.9 ? (s * (u - 0.9)) / 0.1 : 0) * hoch * 0.35, y, Math.sign(k) * x];
  };
  const stueck = (u0: number, u1: number, v0: number, v1: number): Geo =>
    tuch(
      lang * (u1 - u0),
      (hoch * 2 + breit) * (v1 - v0),
      (u, v) => lage(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v),
      Math.max(4, Math.round(48 * (u1 - u0))),
      Math.max(6, Math.round(26 * (v1 - v0))),
    );
  const schott = (u: number, bis = 1, dick = 0.07): Geo => {
    const l: P2[] = [];
    for (let i = 0; i <= 24; i++) {
      const p = lage(u, 0.5 - bis / 2 + (bis * i) / 24);
      l.push([p[2], p[1]]);
    }
    return lege(extr(l, dick), [(u - 0.5) * lang, 0, 0], [0, -90, 0]);
  };
  return { schale: stueck(0, 1, 0, 1), breite, bord, stueck, schott };
}
/** Deck auf Höhe `y` zwischen u0 und u1 */
export function deck(m: Rumpfmass, y: number, u0 = 0.05, u1 = 0.92): Geo {
  const r = rumpf(m);
  return tuch(
    m.lang,
    m.breit,
    (u, v) => {
      const q = u0 + (u1 - u0) * u;
      return [(q - 0.5) * m.lang, y, -(v * 2 - 1) * r.breite(q) * 0.96];
    },
    24,
    2,
  );
}
/** Streifen der runden Scheibe zwischen zwei parallelen Linien: Kaimauern, Straßen, Gleisbetten; `ende` kürzt ihn längs */
export function streifen(
  r: number,
  w: {
    winkel: number;
    von: number;
    bis: number;
    unten: number;
    oben: number;
    achse?: 'x' | 'y' | 'z';
    ende?: [number, number];
  },
): Geo {
  const a = w.winkel * GRAD,
    n = [Math.sin(a), Math.cos(a)] as const,
    l: P2[] = [],
    [e0, e1] = w.ende ?? [-r, r];
  const punkt = (d: number, s: number): P2 => [n[0] * d + n[1] * s, n[1] * d - n[0] * s];
  for (const s of [1, -1])
    for (let i = 0; i <= 12; i++) {
      const d = s > 0 ? w.von + ((w.bis - w.von) * i) / 12 : w.bis + ((w.von - w.bis) * i) / 12;
      l.push(punkt(d, Math.min(e1, Math.max(e0, s * Math.sqrt(Math.max(0, r * r - d * d))))));
    }
  return lege(extr(l, w.oben - w.unten, { achse: w.achse }), [0, (w.oben + w.unten) / 2, 0], [90, 0, 0]);
}
/** Segeltuch zwischen vier Ecken (unten links, unten rechts, oben rechts, oben links), vom Wind gewölbt */
export function segel(e: [V3, V3, V3, V3], bauch: V3, nu = 14, nv = 14): Geo {
  return tuch(3, 3, segelpunkt(e, bauch), nu, nv);
}
export function segelpunkt([a, b, c, d]: [V3, V3, V3, V3], bauch: V3): (u: number, v: number) => V3 {
  return (u, v) => {
    const w = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.06));
    return [0, 1, 2].map(
      (i) => (a[i]! * (1 - u) + b[i]! * u) * (1 - v) + (d[i]! * (1 - u) + c[i]! * u) * v + bauch[i]! * w,
    ) as V3;
  };
}

/** Zweirädriger Karren, Deichsel nach +x */
export function karren(
  p: Platz,
  w: { r?: number; b?: number; t?: number; rad?: 'speiche' | 'scheibe'; st?: Stoff; bord?: number } = {},
): void {
  const { r = 0.6, b = 1.9, t = 1.05, rad = 'speiche', st = 'holz', bord = 0.34 } = w;
  p.nimm(kasten(b, 0.08, t, 0.01), st, [0, r + 0.12, 0]);
  for (const s of [-1, 1]) {
    if (bord) p.nimm(kasten(b, bord, 0.05, 0.01), st, [0, r + 0.12 + bord / 2, (s * t) / 2]);
    p.nimm(rad === 'speiche' ? speichenrad(r) : scheibenrad(r), st, [0, r, s * (t / 2 + 0.14)]);
    p.nimm(stab([b * 0.3, r + 0.08, s * t * 0.4], [b / 2 + 1.5, r + 0.25, s * t * 0.24], 0.04), st);
  }
  p.nimm(stab([0, r, -t / 2 - 0.22], [0, r, t / 2 + 0.22], 0.05), st);
}

/** Zaun oder Geländer entlang von Punkten */
export function gelaender(
  b: Bau,
  l: V3[],
  h = 1,
  st: Stoff = 'holz',
  w: { r?: number; stangen?: number[]; abstand?: number } = {},
): void {
  const { r = 0.035, stangen = [0.5, 0.95], abstand = 1.1 } = w;
  for (let i = 0; i < l.length - 1; i++) {
    const a = l[i]!,
      c = l[i + 1]!,
      d = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]),
      n = Math.max(1, Math.round(d / abstand));
    for (let k = 0; k < n + (i === l.length - 2 ? 1 : 0); k++) {
      const t = k / n,
        p: V3 = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
      b.nimm(stab(p, [p[0], p[1] + h, p[2]], r, 6), st);
    }
    for (const s of stangen)
      b.nimm(stab([a[0], a[1] + h * s, a[2]], [c[0], c[1] + h * s, c[2]], r * 0.8, 6), st);
  }
}
/** Bögen nebeneinander: Mauerwerk mit Öffnungen, Breite entlang x, Unterkante 0 */
export function arkade(w: {
  n: number;
  weite: number;
  pfeiler: number;
  h: number;
  kaempfer: number;
  tief: number;
  rand?: number;
}): Geo {
  const { n, weite, pfeiler, h, kaempfer, tief, rand = pfeiler } = w,
    B = n * weite + (n - 1) * pfeiler + rand * 2;
  const l: P2[] = [[-B / 2, 0]];
  for (let i = 0; i < n; i++) {
    const x = -B / 2 + rand + i * (weite + pfeiler);
    l.push([x, 0], [x, kaempfer]);
    for (let k = 1; k < 14; k++)
      l.push([
        x + weite / 2 - Math.cos((k / 14) * Math.PI) * (weite / 2),
        kaempfer + Math.sin((k / 14) * Math.PI) * (weite / 2),
      ]);
    l.push([x + weite, kaempfer], [x + weite, 0]);
  }
  l.push([B / 2, 0], [B / 2, h], [-B / 2, h]);
  return extr(l, tief);
}
