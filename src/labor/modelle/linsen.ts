/**
 * Dünne Linsen auf einer Achse. Gerechnet wird achsnah mit Brechkraft und Wellenkrümmung
 * (Längen in Metern, Brechkräfte in Dioptrien), für jede Farbe getrennt: Glas bricht Blau stärker
 * als Rot. Das Auge steht dicht hinter der letzten Linse.
 */
import { klemme } from '../../core/zahlen.ts';

export type Farbe = 'rot' | 'gruen' | 'blau';
export const FARBEN: Farbe[] = ['rot', 'gruen', 'blau'];
/**
 * Relative Änderung der Brechkraft für Kronglas (BK7: n = 1,5148 / 1,5168 / 1,5214 bei 640, 588 und
 * 495 nm). Das Auge ist an den Rändern des Spektrums schwach; darum reichen die Farben nicht weiter.
 */
export const STREUUNG: Record<Farbe, number> = { rot: -0.0039, gruen: 0, blau: 0.0089 };
/** Pupille in Metern */
export const PUPILLE = 0.005;
/** Übliche Leseentfernung, auf die sich Vergrößerungen beziehen */
export const BEZUG = 0.25;

export interface Linse {
  /** Ort auf der Achse */
  x: number;
  /** Brennweite; negativ = Zerstreuungslinse */
  f: number;
}
export interface Geraet {
  linsen: Linse[];
  /** Ort des Gegenstands; null = unendlich fern */
  ding: number | null;
  /** Durchmesser der ersten Linse */
  oeffnung: number;
  /** So viele Dioptrien kann das Auge selbst ausgleichen */
  akkommodation: number;
}
export interface Sicht {
  /** Winkelvergrößerung; negativ = kopfstehend */
  v: number;
  /** Restfehler am Auge in Dioptrien, nachdem es sich so gut wie möglich eingestellt hat */
  rest: number;
  /** Durchmesser des Zerstreuungskreises als Winkel im Bogenmaß */
  unschaerfe: number;
}
const brechkraft = (l: Linse, farbe: Farbe): number => (1 + STREUUNG[farbe]) / l.f;

/** Wellenkrümmung des Lichts am Auge und Strahlradius je Radius an der ersten Linse */
function laufe(g: Geraet, farbe: Farbe): { V: number; y: number; winkel: number } {
  const [erste] = g.linsen as [Linse];
  const a = g.ding === null ? Infinity : erste.x - g.ding;
  let V = -1 / a,
    y = 1;
  // Hauptstrahl durch die Mitte der ersten Linse, Einheit: Winkel (fern) oder Höhe durch Bezugsweite (nah)
  let h = 0,
    w = g.ding === null ? 1 : BEZUG / a;
  g.linsen.forEach((l, i) => {
    if (i) {
      const d = l.x - g.linsen[i - 1]!.x;
      y *= 1 - d * V;
      V = V / (1 - d * V);
      h += w * d;
    }
    V += brechkraft(l, farbe);
    w -= h * brechkraft(l, farbe);
  });
  return { V, y: Math.abs(y), winkel: w };
}

/** Was das Auge durch das Gerät sieht, je Farbe. Es stellt sich auf Grün ein. */
export function blick(g: Geraet): Record<Farbe, Sicht> {
  const mitte = laufe(g, 'gruen');
  // Auseinanderlaufendes Licht (V < 0) kann das Auge ausgleichen, zusammenlaufendes nicht
  const einstellung = klemme(-mitte.V, 0, g.akkommodation);
  return Object.fromEntries(
    FARBEN.map((f) => {
      const { V, y, winkel } = laufe(g, f),
        rest = V + einstellung;
      return [f, { v: winkel, rest, unschaerfe: Math.abs(rest) * Math.min(PUPILLE, g.oeffnung * y) }];
    }),
  ) as Record<Farbe, Sicht>;
}
/** Breite des Farbsaums im Bild als Winkel im Bogenmaß */
export const farbsaum = (s: Record<Farbe, Sicht>): number =>
  Math.max(s.rot.unschaerfe, s.blau.unschaerfe) - s.gruen.unschaerfe;

// ---------------------------------------------------------------- Das Auge und die Brille

/** Mittlere Naheinstellung des Auges in Dioptrien nach Hofstetter; ein Rest bleibt durch die enge Pupille */
export const naheinstellung = (alter: number): number => Math.max(0.5, 18.5 - 0.3 * alter);
/** Restfehler eines Auges, das durch eine Brille auf einen Gegenstand in `d` Metern schaut */
export function lesefehler(
  d: number,
  brille: number,
  alter: number,
  kurzsichtig: number,
): { rest: number; einstellung: number } {
  const V = -1 / d + brille + kurzsichtig,
    einstellung = klemme(-V, 0, naheinstellung(alter));
  return { rest: V + einstellung, einstellung };
}
/** Unschärfe beim Lesen, Pupille 3 mm */
export const leseunschaerfe = (rest: number): number => Math.abs(rest) * 0.003;

// ---------------------------------------------------------------- Fertige Aufbauten

export interface Rohr {
  /** Brennweite des Objektivs in Metern */
  objektiv: number;
  /** Brennweite des Okulars in Metern; negativ = hohl geschliffen */
  okular: number;
  laenge: number;
  oeffnung: number;
}
export const fernrohr = (r: Rohr): Geraet => ({
  linsen: [
    { x: 0, f: r.objektiv },
    { x: r.laenge, f: r.okular },
  ],
  ding: null,
  oeffnung: r.oeffnung,
  akkommodation: 3,
});
/** Länge, bei der ein Fernrohr für das entspannte Auge scharf ist */
export const rohrlaenge = (r: Pick<Rohr, 'objektiv' | 'okular'>): number => r.objektiv + r.okular;

export interface Mikro {
  /** Eine einzelne Kugellinse oder zwei Linsen in einem Rohr */
  zwei: boolean;
  objektiv: number;
  okular: number;
  /** Abstand der beiden Linsen */
  rohr: number;
  /** Abstand der Probe von der ersten Linse */
  abstand: number;
}
export const mikroskop = (m: Mikro): Geraet => ({
  linsen: m.zwei
    ? [
        { x: 0, f: m.objektiv },
        { x: m.rohr, f: m.okular },
      ]
    : [{ x: 0, f: m.objektiv }],
  ding: -m.abstand,
  // Die Blende davor ist ein Loch von einem Fünftel der Brennweite
  oeffnung: m.objektiv * 0.2,
  akkommodation: 3,
});
/** Probenabstand, bei dem das entspannte Auge scharf sieht */
export function schaerfe(m: Omit<Mikro, 'abstand'>): number {
  if (!m.zwei) return m.objektiv;
  // Das Zwischenbild muss in der Brennebene des Okulars liegen
  const b = m.rohr - m.okular;
  return 1 / (1 / m.objektiv - 1 / b);
}
