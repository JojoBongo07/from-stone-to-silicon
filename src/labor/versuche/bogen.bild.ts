/** Werfer und Schütze von der Seite, als Mehrfachbelichtung: gleiche Zeitabstände, also zeigt der Abstand das Tempo */
import { klemme, weich } from '../../core/zahlen.ts';
import { TISCH, flaeche, scheibe, schreib, strich } from '../flaeche.tsx';
import { AUSZUG, SCHEIBE, laenge, type Flug, type Geraet } from '../modelle/wurf.ts';

type C = CanvasRenderingContext2D;
export type P = readonly [number, number];
const plus = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const richtung = (grad: number): P => [Math.cos((grad * Math.PI) / 180), Math.sin((grad * Math.PI) / 180)];

const HAUT = '#8f9b9d',
  HAUT_FERN = '#5b6770',
  KLEID = '#46525b',
  HAAR = '#39444c',
  ARM = '#ccd4d1',
  HOLZ = '#c9a468',
  STAB = '#e4d3b0';
const OBERARM = 0.31,
  UNTERARM = 0.3,
  SCHLEUDER = 0.6,
  WURFWEG = 1.2;

/** Rechnet Meter in Bildpunkte um; y zeigt nach oben */
export interface Ansicht {
  x0: number;
  y0: number;
  s: number;
}
const zu = (v: Ansicht, p: P): P => [v.x0 + p[0] * v.s, v.y0 - p[1] * v.s];

/** Gelenk zwischen zwei Punkten bei festen Knochenlängen */
function gelenk(a: P, b: P, l1: number, l2: number, seite: 1 | -1): P {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = klemme(Math.hypot(dx, dy), 0.02, l1 + l2 - 0.002),
    k = (d * d + l1 * l1 - l2 * l2) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - k * k)),
    n = Math.hypot(dx, dy) || 1;
  return [a[0] + (dx / n) * k - (dy / n) * h * seite, a[1] + (dy / n) * k + (dx / n) * h * seite];
}
/** Glied, das sich von einem Gelenk zum nächsten verjüngt */
function glied(c: C, v: Ansicht, a: P, b: P, ra: number, rb: number, farbe: string): void {
  const [ax, ay] = zu(v, a),
    [bx, by] = zu(v, b),
    w = Math.atan2(by - ay, bx - ax),
    nx = -Math.sin(w),
    ny = Math.cos(w),
    A = ra * v.s,
    B = rb * v.s;
  flaeche(
    c,
    [
      [ax + nx * A, ay + ny * A],
      [bx + nx * B, by + ny * B],
      [bx - nx * B, by - ny * B],
      [ax - nx * A, ay - ny * A],
    ],
    farbe,
  );
  scheibe(c, ax, ay, A, farbe);
  scheibe(c, bx, by, B, farbe);
}
function bein(c: C, v: Ansicht, huefte: P, fuss: P, farbe: string, hacke = 0): void {
  const ferse: P = [fuss[0] - 0.05, fuss[1] + 0.06 + hacke],
    knie = gelenk(huefte, ferse, 0.45, 0.45, 1);
  glied(c, v, huefte, knie, 0.082, 0.056, farbe);
  glied(c, v, knie, ferse, 0.056, 0.034, farbe);
  glied(c, v, [ferse[0] - 0.01, ferse[1] - 0.025], [fuss[0] + 0.12, fuss[1] + 0.022], 0.034, 0.02, farbe);
}
function arm(c: C, v: Ansicht, schulter: P, hand: P, seite: 1 | -1, farbe: string, ellbogen?: P): void {
  const e = ellbogen ?? gelenk(schulter, hand, OBERARM, UNTERARM, seite);
  glied(c, v, schulter, e, 0.055, 0.041, farbe);
  glied(c, v, e, hand, 0.041, 0.029, farbe);
  const [hx, hy] = zu(v, hand);
  scheibe(c, hx, hy, 0.042 * v.s, farbe);
}
function rumpf(c: C, v: Ansicht, huefte: P, hals: P): void {
  glied(c, v, plus(hals, [-0.01, -0.09]), plus(huefte, [0, 0.04]), 0.135, 0.115, KLEID);
  const u = (p: P): P => zu(v, plus(huefte, p));
  flaeche(
    c,
    [u([-0.115, 0.05]), u([0.115, 0.05]), u([0.17, -0.26]), u([0.02, -0.3]), u([-0.17, -0.25])],
    KLEID,
  );
}
function kopf(c: C, v: Ansicht, hals: P, neig: number): void {
  const [x, y] = zu(v, plus(hals, [0.05 + neig * 0.05, 0.24])),
    r = 0.108 * v.s;
  glied(c, v, plus(hals, [0, 0]), plus(hals, [0.03, 0.14]), 0.05, 0.045, HAUT);
  scheibe(c, x - r * 0.24, y - r * 0.1, r * 1.12, HAAR);
  scheibe(c, x - r * 1.25, y + r * 0.05, r * 0.42, HAAR);
  c.fillStyle = HAUT;
  c.beginPath();
  c.ellipse(x + r * 0.2, y + r * 0.12, r * 0.84, r * 1.0, -0.1, 0, 7);
  c.fill();
  // Nase und Haaransatz geben dem Umriss eine Blickrichtung
  flaeche(
    c,
    [
      [x + r * 0.96, y + r * 0.02],
      [x + r * 1.24, y + r * 0.34],
      [x + r * 0.94, y + r * 0.44],
    ],
    HAUT,
  );
  c.fillStyle = HAAR;
  c.beginPath();
  c.ellipse(x - r * 0.12, y - r * 0.62, r * 0.98, r * 0.5, -0.12, 0, 7);
  c.fill();
}

/** Geschoss: Schaft mit Steinspitze, beim Pfeil mit Federn */
export function geschoss(
  c: C,
  v: Ansicht,
  ende: P,
  dir: P,
  m: number,
  federn: boolean,
  farbe = STAB,
  alpha = 1,
): void {
  const l = laenge(m),
    a = zu(v, ende),
    b = zu(v, plus(ende, dir, l - 0.05)),
    t = zu(v, plus(ende, dir, l + 0.04)),
    dick = Math.max(1.6, (0.012 + 0.018 * Math.sqrt(m)) * v.s),
    nx = -(b[1] - a[1]),
    ny = b[0] - a[0],
    n = Math.hypot(nx, ny) || 1,
    q = dick * 1.5;
  c.save();
  c.globalAlpha *= alpha;
  strich(c, [a, b], farbe, dick);
  flaeche(
    c,
    [[b[0] + (nx / n) * q, b[1] + (ny / n) * q], t, [b[0] - (nx / n) * q, b[1] - (ny / n) * q]],
    '#7f8c92',
  );
  if (federn) {
    const f0 = zu(v, plus(ende, dir, 0.03)),
      f1 = zu(v, plus(ende, dir, 0.15)),
      h = Math.max(3, 0.022 * v.s);
    for (const k of [1, -1])
      flaeche(
        c,
        [
          f0,
          [f0[0] + (nx / n) * h * k, f0[1] + (ny / n) * h * k],
          [f1[0] + (nx / n) * h * 0.4 * k, f1[1] + (ny / n) * h * 0.4 * k],
          f1,
        ],
        '#97a29f',
      );
  }
  c.restore();
}

interface Wurfstand {
  hals: P;
  huefte: P;
  hand: P;
  /** hinteres Ende des Geschosses */
  ende: P;
  haken: P;
}
/** Haltung im Wurf; p läuft von 0 (Ausholen) bis 1 (Loslassen) und darüber hinaus */
export function wurfstand(g: Geraet, p: number, grad: number, m: number): Wurfstand {
  const e = weich(klemme(p, 0, 1)),
    nach = klemme((p - 1) / 0.6, 0, 1),
    dir = richtung(grad),
    hals: P = [-0.22 + 0.4 * e + 0.08 * nach, 1.43 - 0.05 * e - 0.05 * nach],
    huefte: P = [-0.12 + 0.2 * e, 0.93 - 0.02 * e];
  const los = plus([0.18, 1.38], [0.26, 0.48]),
    q = klemme(p, 0, 1);
  let hand = plus(los, dir, -WURFWEG * (1 - q * q));
  // Der Arm reicht nicht weiter als seine Knochen
  const r: P = [hand[0] - hals[0], hand[1] - hals[1]],
    d = Math.hypot(r[0], r[1]),
    weit = OBERARM + UNTERARM - 0.02;
  if (d > weit) hand = plus(hals, r, weit / d);
  const griff = hand;
  if (nach) hand = mix(hand, plus(hals, [0.36, -0.34]), 1 - (1 - nach) ** 2);
  const w = grad + 180 - 104 * q ** 4 - 50 * nach,
    haken = plus(hand, richtung(w), SCHLEUDER);
  const l = laenge(m),
    start =
      g === 'schleuder'
        ? plus(griff, richtung(grad + 180 - 104 * q ** 4), SCHLEUDER)
        : plus(griff, dir, -l * 0.52);
  // Nach dem Loslassen fliegt das Geschoss mit dem erreichten Tempo weiter
  const ende = p > 1 ? plus(start, dir, (p - 1) * 2 * WURFWEG * (g === 'schleuder' ? 1.6 : 1)) : start;
  return { hals, huefte, hand, ende, haken };
}
export interface Szene {
  g: Geraet;
  grad: number;
  m: number;
  /** Wurf: 0 bis 1 ausholen bis loslassen, darüber Nachschwung */
  p: number;
  /** Bogen: Auszug vor dem Schuss, 0 bis 1 */
  u: number;
  /** Bogen: Zeit seit dem Loslassen in Viertelschwingungen, null = gespannt gehalten */
  los: number | null;
  farbe: string;
  /** Mehrfachbelichtung des letzten Wurfs zeigen */
  spur: number;
}
const BILDER = 9;
export function zeichneWerfer(c: C, v: Ansicht, z: Szene): void {
  if (z.g === 'bogen') return zeichneSchuetze(c, v, z);
  const { hals, huefte, hand, ende, haken } = wurfstand(z.g, z.p, z.grad, z.m),
    dir = richtung(z.grad),
    e = weich(klemme(z.p, 0, 1));
  bein(c, v, plus(huefte, [-0.03, 0]), [-0.5, 0], HAUT_FERN, 0.1 * e);
  arm(c, v, plus(hals, [0.05, -0.03]), mix([hals[0] + 0.52, 1.5], [hals[0] + 0.14, 1.02], e), -1, HAUT_FERN);
  bein(c, v, plus(huefte, [0.03, 0]), [0.42, 0], HAUT);
  rumpf(c, v, huefte, hals);
  kopf(c, v, hals, e);
  // Belichtungen in gleichen Zeitabständen
  for (let i = 0; i < BILDER; i++) {
    const p = i / (BILDER - 1);
    if (p > z.spur || p >= z.p) continue;
    const s = wurfstand(z.g, p, z.grad, z.m),
      punkt = z.g === 'schleuder' ? s.haken : s.hand,
      [x, y] = zu(v, punkt);
    c.save();
    c.globalAlpha = 0.16 + 0.3 * p;
    const e2 = gelenk(plus(s.hals, [0, -0.03]), s.hand, OBERARM, UNTERARM, 1);
    strich(c, [zu(v, plus(s.hals, [0, -0.03])), zu(v, e2), zu(v, s.hand)], ARM, 0.022 * v.s);
    if (z.g === 'schleuder') strich(c, [zu(v, s.hand), [x, y]], HOLZ, 0.016 * v.s);
    c.restore();
    scheibe(c, x, y, Math.max(2.4, 0.02 * v.s), z.farbe);
  }
  geschoss(c, v, ende, dir, z.m, false, STAB, 1 - klemme((z.p - 1.25) / 0.35, 0, 1));
  if (z.g === 'schleuder') {
    strich(c, [zu(v, plus(hand, plus(hand, haken, -1), 0.12)), zu(v, haken)], HOLZ, 0.032 * v.s);
    const [x, y] = zu(v, haken);
    scheibe(c, x, y, 0.022 * v.s, HOLZ);
  }
  arm(c, v, plus(hals, [0, -0.03]), hand, 1, ARM);
}
/** Bogen mit Sehne; gibt den Nockpunkt zurück */
function bogen(c: C, v: Ansicht, griff: P, dir: P, u: number): P {
  const quer: P = [-dir[1], dir[0]],
    tip = (k: number): P =>
      plus(plus(griff, dir, -0.15 - 0.3 * Math.sign(u) * Math.abs(u) ** 1.4), quer, k * (0.8 - 0.14 * u * u)),
    nock = plus(griff, dir, -0.17 - AUSZUG * u);
  for (const k of [1, -1]) {
    const a = zu(v, griff),
      b = zu(v, tip(k)),
      m = zu(v, plus(plus(griff, dir, 0.03 - 0.02 * u), quer, k * 0.5));
    c.strokeStyle = HOLZ;
    c.lineCap = 'round';
    c.lineWidth = 0.034 * v.s;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.quadraticCurveTo(m[0], m[1], b[0], b[1]);
    c.stroke();
  }
  const g0 = zu(v, plus(griff, quer, 0.06)),
    g1 = zu(v, plus(griff, quer, -0.06));
  strich(c, [g0, g1], '#7a5c3a', 0.046 * v.s);
  strich(c, [zu(v, tip(1)), zu(v, nock), zu(v, tip(-1))], TISCH.kreide, Math.max(1.2, 0.007 * v.s));
  return nock;
}
function zeichneSchuetze(c: C, v: Ansicht, z: Szene): void {
  const dir = richtung(z.grad),
    hals: P = [0, 1.43],
    huefte: P = [0, 0.94],
    schulter: P = [0.09, 1.4],
    griff = plus(schulter, dir, 0.62);
  // Nach dem Loslassen schnellt die Sehne in einer Viertelschwingung vor und zittert aus
  const los = z.los,
    u =
      los === null
        ? z.u
        : los < 1
          ? z.u * Math.cos((los * Math.PI) / 2)
          : 0.045 * Math.sin((los - 1) * 9) * Math.exp(-(los - 1) * 1.6);
  const hand = plus(griff, dir, -0.17 - AUSZUG * z.u - (los === null ? 0 : 0.05 * klemme(los, 0, 1)));
  bein(c, v, plus(huefte, [-0.04, 0]), [-0.32, 0], HAUT_FERN);
  bein(c, v, plus(huefte, [0.04, 0]), [0.24, 0], HAUT);
  arm(c, v, schulter, griff, -1, HAUT_FERN);
  rumpf(c, v, huefte, hals);
  kopf(c, v, hals, 0);
  const nock = bogen(c, v, griff, dir, u);
  const weg = los !== null && los > 1 ? (los - 1) * (Math.PI / 2) * AUSZUG * z.u : 0;
  if (z.spur && los !== null) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      if (t > los) break;
      const [x, y] = zu(v, plus(griff, dir, -0.17 - AUSZUG * z.u * Math.cos((t * Math.PI) / 2)));
      scheibe(c, x, y, Math.max(2.4, 0.02 * v.s), z.farbe);
    }
  }
  // Das Geschoss fliegt aus dem Bild und verblasst dabei
  geschoss(c, v, plus(nock, dir, weg), dir, z.m, z.m < 0.12, STAB, 1 - klemme((weg - 0.7) / 0.7, 0, 1));
  // Der Ellbogen des Zugarms bleibt hinter der Hand
  arm(c, v, [-0.07 + 0.1 * (1 - z.u), 1.4], hand, 1, ARM, plus(hand, [-0.29, 0.05 * z.u - 0.03]));
}

export interface Bahn {
  g: Geraet;
  f: Flug;
  name: string;
}
/** Wiese von der Seite, Breite und Höhe im selben Maßstab */
export function zeichneWiese(
  c: C,
  k: { x: number; y: number; b: number; h: number },
  w: {
    weit: number;
    ziel: number;
    alt: readonly Bahn[];
    jetzt: Bahn | null;
    t: number;
    farbe: string;
    treffer: boolean;
    eng: boolean;
  },
): void {
  const s = k.b / w.weit,
    y0 = k.y + k.h - (w.eng ? 17 : 26),
    v: Ansicht = { x0: k.x, y0, s },
    schrift = w.eng ? 10.5 : 12.5;
  strich(
    c,
    [
      [k.x - 6, y0],
      [k.x + k.b + 6, y0],
    ],
    TISCH.hell,
    1.5,
  );
  const schritt = [5, 10, 20, 50, 100].find((q) => q * s > (w.eng ? 38 : 64)) ?? 100;
  for (let m = 0; m <= w.weit; m += schritt) {
    const x = k.x + m * s;
    strich(
      c,
      [
        [x, y0],
        [x, y0 + 5],
      ],
      TISCH.hell,
      1.5,
    );
    if (Math.abs(m - w.ziel) * s > 26)
      schreib(c, m ? String(m) : '0 m', x, y0 + (w.eng ? 12 : 16), {
        g: schrift,
        mitte: true,
        farbe: TISCH.leise,
      });
  }
  // Strohscheibe auf ihrem Ständer
  const [zx, zy] = zu(v, [w.ziel, SCHEIBE.hoehe]),
    r = Math.max(4.5, SCHEIBE.r * s),
    d = Math.max(3, r * 0.34);
  strich(
    c,
    [
      [zx + d, zy],
      [zx + d + r * 0.5, y0],
    ],
    TISCH.hell,
    1.5,
  );
  strich(
    c,
    [
      [zx + d, zy],
      [zx + d, y0],
    ],
    TISCH.hell,
    1.5,
  );
  c.fillStyle = '#d9c08a';
  c.beginPath();
  c.ellipse(zx + d * 0.6, zy, d, r, 0, 0, 7);
  c.fill();
  schreib(c, `${w.ziel} m`, zx, y0 + (w.eng ? 12 : 16), { g: schrift + 0.5, mitte: true, fett: 660 });
  const bahn = (b: Bahn, farbe: string, dick: number, bis: number, name: boolean): P => {
    const p: P[] = [];
    let e: P = [0, 0];
    for (const [x, y, t] of b.f.p) {
      if (t > bis) break;
      e = [x, y];
      p.push(zu(v, e));
    }
    if (p.length > 1) strich(c, p, farbe, dick);
    if (name) {
      // Neben dem absteigenden Ast ist immer Platz, darüber laufen nur weitere Bahnen
      const g = b.f.p.findLast((q) => q[1] >= b.f.gipfel * 0.42) ?? b.f.p[0]!,
        [x, y] = zu(v, [g[0], g[1]]),
        rechts = x > k.x + k.b - 64;
      if (w.treffer && w.t > 0 && b !== w.jetzt && Math.abs(x + 20 - zx) < 60 && Math.abs(y - zy + r) < 30)
        return e;
      schreib(c, b.name, rechts ? x - 10 : x + 8, y - (rechts ? -4 : 6), {
        g: schrift,
        rechts,
        farbe: farbe === TISCH.hell ? TISCH.leise : farbe,
        fett: 560,
      });
    }
    return e;
  };
  for (const b of w.alt) bahn(b, TISCH.hell, 1.6, Infinity, true);
  if (w.jetzt) {
    const im = w.jetzt.f.p.find((q) => q[0] >= w.ziel)?.[2] ?? Infinity,
      bis = w.treffer ? Math.min(w.t, im) : w.t,
      e = bahn(w.jetzt, w.farbe, 2.6, bis, w.t >= w.jetzt.f.dauer && !w.treffer),
      [x, y] = zu(v, e);
    if (w.treffer && w.t >= im) {
      // Steckt in der Scheibe
      const q = w.jetzt.f.p.find((r) => r[0] >= w.ziel - 1.2) ?? w.jetzt.f.p[0]!,
        [qx, qy] = zu(v, [q[0], q[1]]),
        l = Math.hypot(x - qx, y - qy) || 1,
        n = Math.max(14, 1.2 * s);
      strich(
        c,
        [
          [x - ((x - qx) / l) * n, y - ((y - qy) / l) * n],
          [x + 3, y],
        ],
        TISCH.kreide,
        2.4,
      );
      schreib(c, 'Treffer', zx, zy - r - (w.eng ? 9 : 13), { g: schrift + 1, mitte: true, fett: 660 });
    } else scheibe(c, x, y, w.eng ? 3 : 4, TISCH.kreide);
  }
}
