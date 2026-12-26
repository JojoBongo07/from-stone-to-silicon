/**
 * Strömung um einen Flügel. Das Profil entsteht aus einem Kreis (Abbildung nach Joukowski), deshalb
 * lässt sich die reibungsfreie Strömung genau ausrechnen. Reibung kommt nur an zwei Stellen vor: Sie
 * sorgt dafür, dass die Luft an der Hinterkante glatt abfließt, und sie lässt die Strömung bei zu
 * steilem Flügel abreißen. Beides ist hier als Regel eingebaut, nicht gerechnet.
 */
export type Punkt = [number, number];
const RAD = Math.PI / 180;

export interface Profil {
  /** Wölbung, Anteil der Flügeltiefe */
  woelbung: number;
  /** Dicke, Anteil der Flügeltiefe */
  dicke: number;
}
export interface Fluggeraet {
  id: 'gleiter' | 'flyer' | 'jet';
  /** Kilogramm mit Mensch */
  masse: number;
  /** Quadratmeter */
  flaeche: number;
  /** wirksame Streckung: Spannweite² durch Fläche */
  streckung: number;
  /** Luftdichte in der üblichen Höhe */
  dichte: number;
  dicke: number;
  woelbung: number;
  /** Tempo in km/h: kleinstes, größtes, am Anfang */
  tempo: [number, number, number];
}
export const GERAETE: readonly Fluggeraet[] = [
  {
    id: 'gleiter',
    masse: 100,
    flaeche: 13,
    streckung: 3.45,
    dichte: 1.225,
    dicke: 0.04,
    woelbung: 0.055,
    tempo: [15, 70, 28],
  },
  {
    id: 'flyer',
    masse: 340,
    flaeche: 47.4,
    streckung: 3.8,
    dichte: 1.225,
    dicke: 0.045,
    woelbung: 0.05,
    tempo: [15, 80, 30],
  },
  {
    id: 'jet',
    masse: 70_000,
    flaeche: 122,
    streckung: 10.3,
    dichte: 0.364,
    dicke: 0.11,
    woelbung: 0.02,
    tempo: [300, 900, 600],
  },
];
export const ABRISS = 14;
const glatt = (x: number): number => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
/** Wie weit die Strömung oben abgelöst ist, 0 bis 1 */
export const abgeloest = (grad: number): number => glatt((grad - ABRISS) / 3.5);

/** Auftriebsbeiwert: wächst fast gerade mit dem Winkel, bis die Strömung abreißt */
export function auftriebsbeiwert(grad: number, woelbung: number, streckung: number): number {
  const steil = (g: number): number => {
    const a0 = 2 * Math.PI,
      a = a0 / (1 + a0 / (Math.PI * streckung));
    return a * Math.sin(g * RAD + Math.atan(2 * woelbung));
  };
  if (grad <= ABRISS) return steil(grad);
  return steil(ABRISS) * (1 - 0.42 * abgeloest(grad));
}
export function kraefte(
  g: Fluggeraet,
  kmh: number,
  grad: number,
  woelbung: number,
): { auftrieb: number; gewicht: number; verhaeltnis: number; beiwert: number; widerstand: number } {
  const v = kmh / 3.6,
    q = 0.5 * g.dichte * v * v,
    cl = auftriebsbeiwert(grad, woelbung, g.streckung);
  const cd =
    (g.id === 'jet' ? 0.018 : 0.06) + (cl * cl) / (Math.PI * g.streckung * 0.85) + 0.35 * abgeloest(grad);
  const auftrieb = q * g.flaeche * cl,
    gewicht = g.masse * 9.81;
  return { auftrieb, gewicht, verhaeltnis: auftrieb / gewicht, beiwert: cl, widerstand: q * g.flaeche * cd };
}
/** Langsamstes Tempo, bei dem der Auftrieb gerade noch reicht, km/h */
export const mindesttempo = (g: Fluggeraet, woelbung: number): number =>
  3.6 *
  Math.sqrt((2 * g.masse * 9.81) / (g.dichte * g.flaeche * auftriebsbeiwert(ABRISS, woelbung, g.streckung)));

// ---------------------------------------------------------------- Strömung

interface Kreis {
  mx: number;
  my: number;
  r: number;
  /** Zirkulation durch 2π */
  k: number;
  ca: number;
  sa: number;
}
function kreis(p: Profil, grad: number): Kreis {
  const e = p.dicke / 1.3,
    my = 2 * p.woelbung,
    r = Math.hypot(1 + e, my),
    a = grad * RAD;
  return { mx: -e, my, r, k: 2 * r * Math.sin(a + Math.asin(my / r)), ca: Math.cos(a), sa: Math.sin(a) };
}
/** Geschwindigkeit in der Kreisebene, geteilt durch |z′|² (das ist die Bahn eines Luftteilchens) */
function bahn(K: Kreis, x: number, y: number): Punkt {
  const dx = x - K.mx,
    dy = y - K.my,
    d2 = dx * dx + dy * dy,
    r2 = K.r * K.r;
  // W = e^{-iα} − R² e^{iα}/ζ² + iκ/ζ
  const q = d2 * d2,
    cx = (dx * dx - dy * dy) / q,
    cy = (-2 * dx * dy) / q;
  const wx = K.ca - r2 * (K.ca * cx - K.sa * cy) + (K.k * dy) / d2,
    wy = -K.sa - r2 * (K.ca * cy + K.sa * cx) + (K.k * dx) / d2;
  // z′ = 1 − 1/ζ²
  const s2 = (x * x + y * y) ** 2,
    zx = 1 - (x * x - y * y) / s2,
    zy = (2 * x * y) / s2,
    m = Math.max(1e-3, zx * zx + zy * zy);
  return [wx / m, -wy / m];
}
/** Betrag der Geschwindigkeit an einem Punkt der Kreisebene; 1 ist die freie Strömung */
function tempoBei(K: Kreis, x: number, y: number): number {
  const [vx, vy] = bahn(K, x, y),
    s2 = (x * x + y * y) ** 2,
    zx = 1 - (x * x - y * y) / s2,
    zy = (2 * x * y) / s2;
  return Math.hypot(vx, vy) * Math.sqrt(zx * zx + zy * zy);
}
/** Kreisebene → Bild mit waagerechtem Wind; die Flügeltiefe ist 4 */
const insBild = (K: Kreis, x: number, y: number): Punkt => {
  const d = x * x + y * y,
    zx = x + x / d,
    zy = y - y / d;
  return [zx * K.ca + zy * K.sa, zy * K.ca - zx * K.sa];
};
function insKreis(K: Kreis, u: number, v: number): Punkt {
  const zx = u * K.ca - v * K.sa,
    zy = v * K.ca + u * K.sa,
    a = zx * zx - zy * zy - 4,
    b = 2 * zx * zy,
    r = Math.hypot(a, b);
  let sx = Math.sqrt(Math.max(0, (r + a) / 2)),
    sy = Math.sign(b || 1) * Math.sqrt(Math.max(0, (r - a) / 2));
  if (sx * zx + sy * zy < 0) [sx, sy] = [-sx, -sy];
  return [(zx + sx) / 2, (zy + sy) / 2];
}
export interface Stromlinie {
  /** Orte im Bild und Zeit, zu der ein Teilchen dort ist (Tempo 1, Flügeltiefe 4) */
  p: Punkt[];
  t: number[];
  /** über dem Flügel */
  oben: boolean;
}
function verfolge(K: Kreis, u: number, v: number, bis: number, dt = 0.04): { p: Punkt[]; t: number[] } {
  let [x, y] = insKreis(K, u, v),
    t = 0;
  const p: Punkt[] = [insBild(K, x, y)],
    ts = [0];
  while (t < 40) {
    const [a, b] = bahn(K, x, y),
      [c, d] = bahn(K, x + (a * dt) / 2, y + (b * dt) / 2),
      [e, f] = bahn(K, x + (c * dt) / 2, y + (d * dt) / 2),
      [g, h] = bahn(K, x + e * dt, y + f * dt);
    x += ((a + 2 * c + 2 * e + g) * dt) / 6;
    y += ((b + 2 * d + 2 * f + h) * dt) / 6;
    // Rundungsfehler dürfen kein Teilchen in den Flügel tragen
    const ex = x - K.mx,
      ey = y - K.my,
      l = Math.hypot(ex, ey);
    if (l < K.r * 1.0005) [x, y] = [K.mx + (ex / l) * K.r * 1.0005, K.my + (ey / l) * K.r * 1.0005];
    t += dt;
    const q = insBild(K, x, y);
    p.push(q);
    ts.push(t);
    if (q[0] > bis) break;
  }
  return { p, t: ts };
}
/** Umriss des Flügels im Bild, beginnend an der Hinterkante, erst oben */
export function umriss(p: Profil, grad: number, n = 120): Punkt[] {
  const K = kreis(p, grad),
    a0 = Math.asin(-K.my / K.r);
  return Array.from({ length: n + 1 }, (_, i) => {
    const w = a0 + (i / n) * 2 * Math.PI;
    return insBild(K, K.mx + K.r * Math.cos(w), K.my + K.r * Math.sin(w));
  });
}
/** Druck auf der Oberfläche: Ort, Richtung nach außen, Beiwert (negativ = Sog) */
export function druck(p: Profil, grad: number, n = 40): { ort: Punkt; aussen: Punkt; cp: number }[] {
  const K = kreis(p, grad),
    a0 = Math.asin(-K.my / K.r),
    l: { ort: Punkt; aussen: Punkt; cp: number }[] = [];
  for (let i = 2; i < n - 1; i++) {
    const w = a0 + (i / n) * 2 * Math.PI,
      bei = (d: number, r = K.r): Punkt => insBild(K, K.mx + r * Math.cos(w + d), K.my + r * Math.sin(w + d));
    const [ax, ay] = bei(-0.01),
      [bx, by] = bei(0.01),
      m = Math.hypot(bx - ax, by - ay) || 1;
    const v = tempoBei(K, K.mx + K.r * 1.001 * Math.cos(w), K.my + K.r * 1.001 * Math.sin(w));
    l.push({ ort: bei(0), aussen: [(by - ay) / m, -(bx - ax) / m], cp: Math.max(-4, 1 - v * v) });
  }
  return l;
}
/** Höhe weit vor dem Flügel, auf der sich die Luft nach oben und unten teilt */
export function teilung(p: Profil, grad: number, u = -7): number {
  const K = kreis(p, grad),
    nah = umriss(p, grad, 160).filter((q) => Math.abs(q[0]) < 0.25),
    mitte = nah.reduce((m, q) => m + q[1], 0) / nah.length;
  let a = -6,
    b = 6;
  for (let i = 0; i < 26; i++) {
    const m = (a + b) / 2,
      l = verfolge(K, u, m, 0, 0.06).p,
      [, y] = l[l.length - 1]!;
    // Über oder unter der Flügelmitte?
    if (y > mitte) b = m;
    else a = m;
  }
  return (a + b) / 2;
}
export function stromlinien(
  p: Profil,
  grad: number,
  hoehen: readonly number[],
  u = -7,
  bis = 7,
): Stromlinie[] {
  const K = kreis(p, grad),
    t = teilung(p, grad, u),
    s = abgeloest(grad),
    haut = s > 0 ? oberseite(p, grad) : null;
  return hoehen.map((v) => {
    const l = verfolge(K, u, v, bis),
      oben = v > t;
    if (haut && oben) l.p = l.p.map(([x, y]) => [x, y + s * totwasser(haut, x, y)]);
    return { ...l, oben };
  });
}
/** Zwei Luftpakete, die sich an der Vorderkante trennen: Zeiten, zu denen sie die Hinterkante erreichen */
export function wettlauf(
  p: Profil,
  grad: number,
  abstand = 0.045,
): { oben: Stromlinie; unten: Stromlinie; zeitOben: number; zeitUnten: number } {
  const K = kreis(p, grad),
    t = teilung(p, grad),
    hinten = umriss(p, grad, 4)[0]![0],
    vorn = Math.min(...umriss(p, grad, 80).map((q) => q[0]));
  const [oben, unten] = [1, -1].map((r) => ({ ...verfolge(K, -7, t + r * abstand, 7), oben: r > 0 })) as [
    Stromlinie,
    Stromlinie,
  ];
  const dauer = (l: Stromlinie): number =>
    l.t[l.p.findIndex((q) => q[0] >= hinten)]! - l.t[l.p.findIndex((q) => q[0] >= vorn)]!;
  return { oben, unten, zeitOben: dauer(oben), zeitUnten: dauer(unten) };
}
// Abgelöste Strömung: Die Luft oben folgt dem Flügel nicht mehr, sondern läuft von der Nase geradeaus weiter
interface Oberseite {
  p: Punkt[];
  nase: Punkt;
  heck: Punkt;
}
function oberseite(p: Profil, grad: number): Oberseite {
  const u = umriss(p, grad, 160),
    i = u.reduce((m, q, k) => (q[0] < u[m]![0] ? k : m), 0);
  return { p: u.slice(0, i + 1).reverse(), nase: u[i]!, heck: u[0]! };
}
/** Um wie viel höher eine Linie über dem Totwasser liegt */
function totwasser(o: Oberseite, x: number, y: number): number {
  if (x <= o.nase[0]) return 0;
  let haut = o.heck[1];
  if (x < o.heck[0]) {
    const i = o.p.findIndex((q) => q[0] > x),
      a = o.p[Math.max(0, i - 1)]!,
      b = o.p[Math.max(0, i)]!;
    haut = a[1] + ((b[1] - a[1]) * (x - a[0])) / Math.max(1e-6, b[0] - a[0]);
  }
  const weg = Math.max(0, x - o.heck[0]),
    luecke = Math.max(0, o.nase[1] + 0.32 - haut) * glatt((x - o.nase[0]) / 0.9) * Math.exp(-weg * 0.1);
  return luecke * Math.exp(-Math.max(0, y - haut) / 1.5);
}
