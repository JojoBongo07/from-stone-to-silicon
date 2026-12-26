/**
 * Zwei Räderuhren: eine mit Waag, eine mit Pendel. Gerechnet wird der Gang, also wie viele Sekunden
 * eine Uhr an einem Tag vor- oder nachgeht, und die Bewegung der beiden Hemmungen.
 */
import { zufall } from '../../core/zufall.ts';

export const TAG = 86400;
const G = Math.PI / 180;

export type OrtId = 'paris' | 'cayenne' | 'pello';
/** Fallbeschleunigung auf Meereshöhe nach dem Bezugssystem GRS 80 */
export const schwere = (breite: number): number =>
  9.780327 * (1 + 0.0053024 * Math.sin(breite * G) ** 2 - 0.0000058 * Math.sin(2 * breite * G) ** 2);
export const ORTE: readonly { id: OrtId; breite: number }[] = [
  { id: 'paris', breite: 48.86 },
  { id: 'cayenne', breite: 4.93 },
  { id: 'pello', breite: 66.78 },
];
export const gOrt = (o: OrtId): number => schwere(ORTE.find((x) => x.id === o)!.breite);

export interface Pendel {
  /** Länge in Metern, Aufhängung bis Mitte der Linse */
  l: number;
  /** Linse in Kilogramm; geht in die Schwingungsdauer nicht ein */
  linse: number;
  /** Antriebsgewicht in Kilogramm */
  antrieb: number;
}
export interface Waag {
  /** Abstand der beiden Gewichte von der Mitte in Metern */
  arm: number;
  antrieb: number;
}
export const PENDEL0: Pendel = { l: 1, linse: 2, antrieb: 3 };
export const WAAG0: Waag = { arm: 0.2, antrieb: 4 };

/** Ausschlag zu jeder Seite in Grad. Mehr Antrieb macht ihn größer, seine Dauer ändert das kaum */
export const ausschlag = (p: Pendel): number => 2 * Math.sqrt(p.antrieb / PENDEL0.antrieb);
/** Dauer eines Schlags, also einer halben Schwingung, in Sekunden */
export const pendelschlag = (p: Pendel, g: number): number =>
  Math.PI * Math.sqrt(p.l / g) * (1 + (ausschlag(p) * G) ** 2 / 16);
/** Länge, bei der ein Schlag genau eine Sekunde dauert */
export const sekundenpendel = (g: number, antrieb = PENDEL0.antrieb): number =>
  g / (Math.PI * (1 + (ausschlag({ ...PENDEL0, antrieb }) * G) ** 2 / 16)) ** 2;

const traegheit = (arm: number): number => (0.4 * 0.5 ** 2) / 12 + 2 * 0.25 * arm ** 2;
/** Die Waag hat keinen eigenen Takt: Er folgt aus Trägheit und Antrieb */
export const waagschlag = (w: Waag): number =>
  1.5 * Math.sqrt((traegheit(w.arm) / traegheit(WAAG0.arm)) * (WAAG0.antrieb / w.antrieb));

/** Sekunden, die eine Uhr am Tag vorgeht; negativ heißt nach */
export const gang = (schlag: number, soll: number): number => TAG * (soll / schlag - 1);
/** Ein Tag im Leben beider Uhren. Die Waag schwankt mit Reibung und Öl um Minuten, das Pendel um Sekunden */
export function tag(p: Pendel, w: Waag, g: number, seed: number): { pendel: number; waag: number } {
  const z = zufall(seed),
    glocke = (): number => (z() + z() + z() + z() - 2) * 1.7;
  return {
    pendel: gang(pendelschlag(p, g), 1) + glocke() * 1.4,
    waag: gang(waagschlag(w) * (1 + glocke() * 0.0075), 1.5),
  };
}

// ---------------------------------------------------------------- Ankerhemmung

export const ZAEHNE = 30;
/** Grad, die ein Zahn an der Hebefläche schiebt, und Grad freier Fall; zusammen ein halber Zahn */
export const HEBUNG = 4.4,
  FALL = 1.6;
/** Ausschlag des Ankers, bei dem die Hebung beginnt und endet */
export const HUB = 1;
/** Mitte des Ankers über der Radmitte, in Radhalbmessern. So stehen die Klauen im rechten Winkel zueinander */
export const ANKER = Math.SQRT2;

/** Ausschlag φ (Grad) und Drehung des Steigrads ψ (Grad, im Uhrzeigersinn) nach `t` Schlägen */
export function anker(t: number, weit: number): { phi: number; psi: number } {
  const k = Math.floor(t),
    u = t - k,
    a = weit * Math.cos(Math.PI * u),
    los = Math.acos(-HUB / weit) / Math.PI;
  const s = Math.min(1, Math.max(0, (HUB - a) / (2 * HUB))),
    f = Math.min(1, Math.max(0, (u - los) / 0.045));
  return { phi: k % 2 ? -a : a, psi: k * 6 + HEBUNG * s + FALL * f * f };
}
const dreh = ([x, y]: [number, number], w: number): [number, number] => [
  x * Math.cos(w * G) - y * Math.sin(w * G),
  x * Math.sin(w * G) + y * Math.cos(w * G),
];
/** Zahnspitze bei Winkel w auf dem Rad, gesehen vom Anker aus, wenn dieser um φ ausgelenkt ist */
const vonAnker = (w: number, phi: number): [number, number] => {
  const [x, y] = [Math.cos(w * G), Math.sin(w * G) - ANKER];
  return dreh([x, y], -phi);
};
/**
 * Umriss einer Klaue im Maß des Rades, Drehpunkt des Ankers im Ursprung. Die Flächen entstehen aus der
 * Bahn der Zahnspitze: Ruhe auf einem Bogen um den Drehpunkt, Hebung auf der schrägen Stirn.
 */
export function klaue(eingang: boolean, weit = 6): [number, number][] {
  const p: [number, number][] = [],
    w0 = eingang ? 135 : 45,
    seite = eingang ? 1 : -1;
  for (let i = 0; i <= 10; i++) p.push(vonAnker(w0, seite * (weit + 20 - (weit + 20 - HUB) * (i / 10))));
  for (let i = 1; i <= 8; i++) p.push(vonAnker(w0 - HEBUNG * (i / 8), seite * (HUB - 2 * HUB * (i / 8))));
  const [ex, ey] = p[p.length - 1]!,
    r = Math.hypot(ex, ey),
    a = Math.atan2(ey, ex) / G,
    b = Math.atan2(p[0]![1], p[0]![0]) / G;
  let weg = b - a;
  if (weg > 180) weg -= 360;
  if (weg < -180) weg += 360;
  for (let i = 1; i <= 10; i++)
    p.push([r * Math.cos((a + weg * (i / 10)) * G), r * Math.sin((a + weg * (i / 10)) * G)]);
  return p;
}

// ---------------------------------------------------------------- Spindelhemmung mit Waag

export const KRONE = {
  zaehne: 15,
  /** Abstand der Spindel von den Zahnspitzen, in Radhalbmessern */ d: 0.133,
  /** halber Öffnungswinkel der beiden Lappen */ oeffnung: 45,
  /** Lappen verlässt den Zahn */ los: 62,
};
/**
 * Stellung der Waag χ (Grad) und des Kronrads ψ (Grad) nach `t` Schlägen. Der Zahn wird erst zurück-
 * gestoßen, dann schiebt er: Das ist der Rückstoß, den man an alten Uhren sieht.
 */
export function waagbewegung(t: number): { chi: number; psi: number } {
  const { d, oeffnung, los, zaehne } = KRONE,
    k = Math.floor(t),
    s = t - k,
    chi0 = los - oeffnung;
  // Wurfbahn zwischen zwei Umkehrpunkten bei gleichbleibendem Drehmoment
  const chi = chi0 + 160 * s - (160 + 2 * chi0) * s * s,
    x = (c: number): number => -d * Math.tan((oeffnung - c) * G);
  const halb = 180 / zaehne,
    schub = (x(chi0) - x(-chi0)) / G,
    fall = halb - schub;
  return { chi: k % 2 ? -chi : chi, psi: k * halb + fall * Math.min(1, s / 0.06) - (x(chi) - x(chi0)) / G };
}
