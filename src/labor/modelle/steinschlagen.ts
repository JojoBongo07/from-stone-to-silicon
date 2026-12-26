import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { Flachkoerper, MAX_FLAECHEN, narbeVon, type Flaeche } from '../../three/stein.ts';

/**
 * Steinschlagen als Rechenmodell. Kontrollierte Bruchversuche (Dibble und Rezek 2009, Lin und
 * andere 2013) zeigen: Die Größe eines Abschlags hängt vom Kantenwinkel und vom Abstand des
 * Treffpunkts zur Kante ab. Die Kraft entscheidet nur, ob der Riss überhaupt durchläuft.
 * Längen: 1 Einheit = 7 cm.
 */
export const CM = 7;
export const GRENZWINKEL = 92;
export const ZU_WEIT = 0.3;
/** Spitzer als so ist die Kante schon Schneide. Der Hammer zerdrückt sie, statt etwas abzulösen */
export const SCHON_SCHARF = 30;
/** Unter diesem Rest lässt sich der Stein nicht mehr halten: Gramm und Dicke in der Mitte */
export const REST_GRAMM = 90,
  REST_DICKE = 1.2 / CM;

/**
 * Rohling: ein flaches Geröll. Rundum steile, stumpfe Ränder; nur an einer Seite laufen die
 * Flächen von Natur aus spitz zusammen. Dort muss man anfangen.
 */
export function rohling(seed: number): Flachkoerper {
  const z = zufall(seed);
  const k = new Flachkoerper(true);
  const spitz = z() * Math.PI * 2;
  const flaeche = (c: THREE.Vector3, R: number, seite: 1 | -1): void =>
    void k.flaechen.push({ c, R, punkt: new THREE.Vector3(), narbe: false, seite });
  for (const seite of [1, -1] as const) {
    const d = zwischen(z, 0.34, 0.4),
      v = zwischen(z, 0.2, 0.3),
      w = spitz + zwischen(z, -0.3, 0.3);
    const Rf = (1.36 + d * d) / (2 * d);
    flaeche(new THREE.Vector3(-Math.cos(w) * v, -Math.sin(w) * v, -seite * (Rf - d)), Rf, seite);
  }
  const n = 5;
  for (let i = 0; i < n; i++) {
    const w = ((i + zwischen(z, -0.25, 0.25)) / n) * Math.PI * 2;
    const R = zwischen(z, 1.12, 1.5),
      rand = zwischen(z, 0.93, 1.06);
    const c = new THREE.Vector3(-Math.cos(w) * (R - rand), -Math.sin(w) * (R - rand), 0);
    flaeche(c, R, 1);
    flaeche(c.clone(), R, -1);
  }
  k.umriss.push({ c: new THREE.Vector2(0, 0), R: 1.25 });
  return k;
}

/** Innenwinkel der Kante in Richtung w, in Grad, gemessen über die äußersten sechs Millimeter */
export function kantenwinkel(k: Flachkoerper, w: number, tiefe = 0.09): number {
  const r = k.rand(w),
    c = Math.cos(w),
    s = Math.sin(w),
    q = r - tiefe;
  const a = k.hoehe(c * q, s * q, 1).z,
    b = k.hoehe(c * q, s * q, -1).z;
  return winkelAus(a, b, k.hoehe(c * r, s * r, 1).z, k.hoehe(c * r, s * r, -1).z, tiefe);
}
function winkelAus(a: number, b: number, a0: number, b0: number, tiefe: number): number {
  // Steht am Rand noch Material (Wand), zählt sie als Teil der Öffnung
  const wand = Math.max(0, a0 + b0);
  const oben = Math.atan2(a - a0 + wand / 2, tiefe),
    unten = Math.atan2(b - b0 + wand / 2, tiefe);
  return Math.min(170, Math.max(8, ((oben + unten) * 180) / Math.PI));
}

export type Ausgang = 'abschlag' | 'stumpf' | 'schwach' | 'innen' | 'bruch' | 'splitter' | 'voll';
export interface Vorhersage {
  ausgang: Ausgang;
  winkel: number;
  /** Abstand des Treffpunkts von der Kante, in Einheiten */
  tiefe: number;
  /** erwartete Länge des Abschlags */
  laenge: number;
  /** nötige Kraft 0…1+ */
  noetig: number;
  /** Richtung des Treffpunkts */
  w: number;
}

/** Was geschähe bei einem Schlag in Richtung w, `tiefe` vom Rand entfernt, mit Kraft 0…1? */
export function vorhersage(k: Flachkoerper, w: number, tiefe: number, kraft: number, riss = 0): Vorhersage {
  const r = k.rand(w);
  const winkel = kantenwinkel(k, w);
  const laenge = Math.min(r * 1.2, tiefe * (2.8 + 8.1 * Math.min(1, winkel / 90) ** 2));
  const noetig = Math.max(0.12, (tiefe / 0.2) ** 0.9 * (0.5 + 0.5 * Math.min(1.2, winkel / 90))) * (1 - riss);
  const v = { winkel, tiefe, laenge, noetig, w };
  if (k.flaechen.length >= MAX_FLAECHEN || aufgebraucht(k)) return { ...v, ausgang: 'voll' };
  if (tiefe > ZU_WEIT) return { ...v, ausgang: 'innen' };
  if (winkel > GRENZWINKEL) return { ...v, ausgang: 'stumpf' };
  if (kraft < noetig) return { ...v, ausgang: 'schwach' };
  if (tiefe < 0.022 || winkel < SCHON_SCHARF) return { ...v, ausgang: 'splitter', laenge: 0.06 };
  const mitte = k.dicke(0, 0);
  if ((mitte < 0.42 && tiefe > 0.1 && kraft > noetig * 1.9) || (mitte < 0.26 && kraft > noetig * 1.45))
    return { ...v, ausgang: 'bruch' };
  return { ...v, ausgang: 'abschlag' };
}

/** Narbe, die der Schlag hinterlässt: vom Treffpunkt auf der Rückseite bis zur Vorderseite `seite` */
export function narbe(k: Flachkoerper, v: Vorhersage, seite: 1 | -1): Flaeche {
  const c = Math.cos(v.w),
    s = Math.sin(v.w),
    r = k.rand(v.w);
  const q = Math.max(0.004, v.tiefe * 0.9);
  const hinten = -seite as 1 | -1;
  const z = k.hoehe(c * (r - q), s * (r - q), hinten).z;
  const start = new THREE.Vector3(c * (r - q), s * (r - q), hinten * z);
  const ende = r - Math.max(q + 0.05, v.laenge);
  return narbeVon(k, start, c * ende, s * ende, seite, 0.05 + v.tiefe * 0.16);
}
/** Führt den Bruch aus und liefert die Nummer der neuen Fläche */
export function schlage(k: Flachkoerper, v: Vorhersage, seite: 1 | -1): number {
  k.flaechen.push(narbe(k, v, seite));
  return k.flaechen.length - 1;
}

/** Umriss der Narbe auf der Vorderseite, für die Vorschau */
export function narbenrand(k: Flachkoerper, f: Flaeche, n = 40): THREE.Vector3[] {
  const seite = f.seite!;
  const alt = (x: number, y: number): number => k.hoehe(x, y, seite).z;
  const neu = (x: number, y: number): number => {
    const g = f.R * f.R - (x - f.c.x) ** 2 - (y - f.c.y) ** 2;
    return g < 0 ? Infinity : seite * f.c.z - Math.sqrt(g);
  };
  const drin = (x: number, y: number): boolean => k.dicke(x, y) > 0 && alt(x, y) > neu(x, y);
  // Startpunkt der Suche: tiefste Stelle auf der Geraden vom Schlagpunkt nach innen
  const w = Math.atan2(f.punkt.y, f.punkt.x),
    r0 = Math.hypot(f.punkt.x, f.punkt.y);
  let m = r0,
    tief = -1;
  for (let i = 1; i < 60; i++) {
    const q = r0 - i * 0.025,
      d = alt(Math.cos(w) * q, Math.sin(w) * q) - neu(Math.cos(w) * q, Math.sin(w) * q);
    if (d > tief) [tief, m] = [d, q];
  }
  if (tief <= 0) return [];
  const mx = Math.cos(w) * m,
    my = Math.sin(w) * m;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2,
      cx = Math.cos(a),
      sy = Math.sin(a);
    let lo = 0,
      hi = 0.02;
    while (hi < 2.4 && drin(mx + cx * hi, my + sy * hi)) hi += 0.03;
    lo = Math.max(0, hi - 0.03);
    for (let j = 0; j < 7; j++) {
      const mi = (lo + hi) / 2;
      if (drin(mx + cx * mi, my + sy * mi)) lo = mi;
      else hi = mi;
    }
    const x = mx + cx * lo,
      y = my + sy * lo;
    return new THREE.Vector3(x, y, seite * (alt(x, y) + 0.006));
  });
}

export interface Schneide {
  /** scharfe Kante in cm */
  scharf: number;
  umfang: number;
  /** Anteil des Randes, der von beiden Seiten bearbeitet ist */
  beidseitig: number;
  /** je Richtung: scharf? */
  teile: boolean[];
}
export const RICHTUNGEN = 96;
export function schneide(k: Flachkoerper): Schneide {
  let scharf = 0,
    umfang = 0,
    beid = 0;
  const teile: boolean[] = [];
  let alt: [number, number] | null = null;
  for (let i = 0; i <= RICHTUNGEN; i++) {
    const w = (i / RICHTUNGEN) * Math.PI * 2,
      c = Math.cos(w),
      s = Math.sin(w);
    const r = k.rand(w),
      p: [number, number] = [c * r, s * r];
    if (alt) {
      const l = Math.hypot(p[0] - alt[0], p[1] - alt[1]) * CM;
      umfang += l;
      const q = r - 0.035;
      const o = !!k.flaechen[k.hoehe(c * q, s * q, 1).i]?.narbe,
        u = !!k.flaechen[k.hoehe(c * q, s * q, -1).i]?.narbe;
      const an = (o || u) && kantenwinkel(k, w, 0.06) < 72;
      teile.push(an);
      if (an) scharf += l;
      if (o && u) beid += l;
    }
    alt = p;
  }
  return { scharf, umfang, beidseitig: beid / umfang, teile };
}
/** Masse in Gramm bei der Dichte von Feuerstein */
export const masse = (k: Flachkoerper): number => k.volumen() * CM ** 3 * 2.6;
export const aufgebraucht = (k: Flachkoerper): boolean => k.dicke(0, 0) < REST_DICKE || masse(k) < REST_GRAMM;
/** Ungefähre Schneidenlänge eines Abschlags in cm: Umfang ohne die Schlagfläche */
export const abschlagSchneide = (laenge: number): number => laenge * CM * 2.3;
