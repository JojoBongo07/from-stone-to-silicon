/**
 * Segeln von oben gesehen. Der Wind kommt aus Norden (oben), Kurse zählen von dort: 0 = genau gegen den Wind.
 * Am Segel wirken Auftrieb quer und Widerstand längs zum scheinbaren Wind. Der Rumpf gleitet längs leicht und
 * wehrt sich quer. Fahrt v und Abdrift u stellen sich so ein, dass alle Kräfte einander aufheben.
 * Geschwindigkeiten in Knoten, Kräfte in willkürlichen Einheiten, Winkel in Grad.
 */
import { klemme } from '../../core/zahlen.ts';

export type BootId = 'kauf' | 'latein' | 'kanu' | 'fluss' | 'yacht';
export interface Boot {
  name: string;
  segel: 'rah' | 'latein' | 'krebs' | 'hoch';
  /** Größter Auftriebsbeiwert und Anstellwinkel, ab dem die Strömung abreißt */
  cl: number;
  abriss: number;
  /** Widerstand des angelegten Segels und Zuwachs mit dem Auftrieb */
  cd: number;
  k: number;
  /** So dicht lässt sich das Segel an die Schiffsmitte holen */
  eng: number;
  /** Rumpfwiderstand je Segelfläche, Rumpfgeschwindigkeit, Halt gegen Abdrift durch Kiel und durch bloßes Querstellen */
  r: number;
  vh: number;
  kiel: number;
  quer: number;
}
export const WIND = 14;
/** Werte so gewählt, dass Kurs, Abdrift und Fahrt zu den Messungen an Nachbauten passen */
export const BOOTE: Readonly<Record<BootId, Boot>> = {
  kauf: {
    name: 'Kauffahrer',
    segel: 'rah',
    cl: 1.35,
    abriss: 32,
    cd: 0.13,
    k: 0.13,
    eng: 37,
    r: 3.4,
    vh: 7,
    kiel: 11,
    quer: 170,
  },
  latein: {
    name: 'Lateiner',
    segel: 'latein',
    cl: 1.3,
    abriss: 28,
    cd: 0.13,
    k: 0.14,
    eng: 35,
    r: 3.5,
    vh: 7,
    kiel: 14,
    quer: 110,
  },
  kanu: {
    name: 'Doppelkanu',
    segel: 'krebs',
    cl: 1.5,
    abriss: 36,
    cd: 0.18,
    k: 0.15,
    eng: 39,
    r: 2.9,
    vh: 9.5,
    kiel: 22,
    quer: 85,
  },
  fluss: {
    name: 'Nilschiff',
    segel: 'rah',
    cl: 1.25,
    abriss: 32,
    cd: 0.15,
    k: 0.14,
    eng: 42,
    r: 3.4,
    vh: 6.5,
    kiel: 1.2,
    quer: 24,
  },
  yacht: {
    name: 'Yacht heute',
    segel: 'hoch',
    cl: 1.5,
    abriss: 22,
    cd: 0.05,
    k: 0.07,
    eng: 14,
    r: 2.0,
    vh: 7.4,
    kiel: 72,
    quer: 200,
  },
};
const G = Math.PI / 180;

export interface Beiwerte {
  cl: number;
  cd: number;
}
/** Beiwerte des Segels über dem Anstellwinkel. Unter null flattert es, quer gestellt fängt es den Wind wie ein Sack */
export function beiwerte(b: Boot, a: number): Beiwerte {
  if (a <= 0) return { cl: 0, cd: b.cd + 0.09 };
  // Über 90 Grad fällt der Wind von der anderen Seite ins Tuch: dieselben Werte, der Auftrieb zeigt umgekehrt
  const w = a > 90 ? Math.max(0, 180 - a) : a,
    cl =
      b.cl *
      (w < b.abriss
        ? Math.sin((Math.PI / 2) * (w / b.abriss))
        : Math.cos((Math.PI / 2) * ((w - b.abriss) / (90 - b.abriss))) ** 1.15);
  return { cl: a > 90 ? -cl : cl, cd: b.cd + b.k * cl * cl + (1.22 - b.cd) * Math.sin(w * G) ** 3 };
}
export interface Lage {
  /** Fahrt voraus und Abdrift nach Lee */
  v: number;
  u: number;
}
export interface Kraefte {
  /** scheinbarer Wind: Stärke und Winkel zum Bug */
  va: number;
  wa: number;
  /** Stellung des Segels zur Schiffsmitte und Anstellwinkel */
  stellung: number;
  anstellung: number;
  vor: number;
  seite: number;
  widerstand: number;
}
const amSegel = (b: Boot, wa: number, stellung: number): { vor: number; seite: number } => {
  const { cl, cd } = beiwerte(b, wa - stellung),
    s = Math.sin(wa * G),
    c = Math.cos(wa * G);
  return { vor: cl * s - cd * c, seite: cl * c + cd * s };
};
/** Beste Stellung: möglichst viel Zug nach vorn, ohne zu viel zur Seite zu verschenken */
export function besteStellung(b: Boot, wa: number): number {
  let beste = b.eng,
    wert = -Infinity;
  for (let d = b.eng; d <= 90; d += 1.5) {
    const f = amSegel(b, wa, d),
      g = f.vor - 0.045 * Math.abs(f.seite);
    if (g > wert) [beste, wert] = [d, g];
  }
  return beste;
}
export const wind = (kurs: number, { v, u }: Lage): { va: number; wa: number } => {
  const k = Math.abs(kurs) * G,
    x = WIND * Math.cos(k) + v,
    y = WIND * Math.sin(k) - u;
  // Fast genau vor dem Wind dreht schon eine winzige Abdrift den scheinbaren Wind auf die andere Seite.
  // Für das Segel ist das dieselbe Lage, nur gespiegelt.
  return { va: Math.hypot(x, y), wa: Math.atan2(k > Math.PI / 2 ? Math.abs(y) : y, x) / G };
};
/** `stellung` null = die Mannschaft stellt das Segel selbst */
export function kraefte(b: Boot, kurs: number, l: Lage, stellung: number | null): Kraefte {
  const { va, wa } = wind(kurs, l),
    d = stellung === null ? besteStellung(b, wa) : Math.max(b.eng, stellung),
    f = amSegel(b, wa, d),
    q = va * va;
  const vor = f.vor * q,
    seite = f.seite * q;
  return {
    va,
    wa,
    stellung: d,
    anstellung: wa - d,
    vor,
    seite,
    widerstand:
      b.r * l.v * Math.abs(l.v) * (1 + (Math.abs(l.v) / b.vh) ** 6) +
      Math.abs(seite) * (l.u / Math.max(1, Math.abs(l.v))) * 0.35,
  };
}
/** Abdrift, bei der der Rumpf die Seitenkraft gerade aufnimmt */
const abdrift = (b: Boot, v: number, seite: number): number => {
  const p = b.kiel * Math.max(0, v),
    s = Math.max(0, seite);
  return (-p + Math.sqrt(p * p + 4 * b.quer * s)) / (2 * b.quer);
};
/** Ein Zeitschritt; `t` ist auf die Trägheit des Schiffs bezogen */
export function schritt(b: Boot, kurs: number, l: Lage, stellung: number | null, t: number): Lage {
  let { v, u } = l;
  const n = Math.max(1, Math.ceil(t / 0.04)),
    h = t / n;
  for (let i = 0; i < n; i++) {
    const f = kraefte(b, kurs, { v, u }, stellung);
    v = klemme(v + ((f.vor - f.widerstand) / 18) * h, -1.5, 25);
    u += (abdrift(b, v, f.seite) - u) * Math.min(1, h * 3);
  }
  return { v, u };
}
export function gleichgewicht(b: Boot, kurs: number, stellung: number | null = null): Lage {
  let l: Lage = { v: 2, u: 0 };
  for (let i = 0; i < 160; i++) l = schritt(b, kurs, l, stellung, 0.12);
  return l;
}
/** Bewegung über Grund: Winkel zum Wind, Fahrt und Gewinn nach Luv */
export function weg(kurs: number, { v, u }: Lage): { winkel: number; fahrt: number; luv: number } {
  const w = Math.abs(kurs) + Math.atan2(u, v) / G;
  const fahrt = Math.hypot(v, u);
  return { winkel: w, fahrt, luv: fahrt * Math.cos(w * G) };
}
export interface Polare {
  kurs: number;
  winkel: number;
  fahrt: number;
  luv: number;
}
const fertig = new Map<BootId, Polare[]>();
/** Wohin man in einer Stunde kommt, für alle Kurse von 0 bis 180 Grad */
export function polare(id: BootId): Polare[] {
  let p = fertig.get(id);
  if (!p) {
    p = Array.from({ length: 61 }, (_, i) => ({
      kurs: i * 3,
      ...weg(i * 3, gleichgewicht(BOOTE[id], i * 3)),
    }));
    fertig.set(id, p);
  }
  return p;
}
export const besterLuv = (id: BootId): Polare => polare(id).reduce((a, q) => (q.luv > a.luv ? q : a));
export const schnellster = (id: BootId): Polare => polare(id).reduce((a, q) => (q.fahrt > a.fahrt ? q : a));
