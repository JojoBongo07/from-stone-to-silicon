/**
 * Ein Zylinder eines Ottomotors als Einzonenmodell. Verbrennung nach Wiebe, Wandverluste mit festem
 * Übergang, Klopfen über den Zündverzug des Restgases (Douaud und Eyzat 1978). SI-Einheiten,
 * Kurbelwinkel in Grad: 0 = oben, Beginn des Ansaugens; 360 = oben, Verbrennung.
 */
export const BOHRUNG = 0.08,
  HUB = 0.08,
  PLEUEL = 0.13;
const FLAECHE = (Math.PI / 4) * BOHRUNG ** 2;
export const HUBRAUM = FLAECHE * HUB;
const R = 287,
  CV = 760,
  HEIZWERT = 44e6,
  LUFT_JE_KRAFTSTOFF = 14.7;
const P_AN = 0.92e5,
  P_AUS = 1.08e5,
  T_AN = 322,
  T_WAND = 440,
  ALPHA = 900;
const OKTAN = 95;

/** Abstand des Kolbens vom oberen Totpunkt in m */
export function kolbenweg(grad: number): number {
  const r = HUB / 2,
    w = (grad * Math.PI) / 180,
    s = r * Math.sin(w);
  return r * (1 - Math.cos(w)) + PLEUEL - Math.sqrt(PLEUEL ** 2 - s * s);
}
export const totraum = (eps: number): number => HUBRAUM / (eps - 1);
export const volumen = (grad: number, eps: number): number => totraum(eps) + FLAECHE * kolbenweg(grad);

export interface Einstellung {
  /** Verdichtungsverhältnis */
  eps: number;
  /** Zündzeitpunkt in Grad gegen oben; negativ = vorher */
  zuendung: number;
  /** Umdrehungen in der Minute */
  n: number;
}
export interface Umlauf {
  /** Druck je Grad Kurbelwinkel in Pa, 0 … 720 */
  p: Float64Array;
  T: Float64Array;
  /** verbrannter Anteil 0 … 1 */
  x: Float64Array;
  /** Arbeit an die Kurbel je Umlauf in J */
  arbeit: number;
  wirkungsgrad: number;
  spitze: number;
  /** Kurbelwinkel, bei dem das Restgas von selbst zündet, oder null */
  klopft: number | null;
  /** Anteil des Gemischs, der dann noch unverbrannt war */
  rest: number;
  /** Watt */
  leistung: number;
}

export function umlauf(e: Einstellung): Umlauf {
  const p = new Float64Array(721),
    T = new Float64Array(721),
    x = new Float64Array(721);
  const zeit = 60 / (e.n * 360);
  for (let g = 0; g <= 180; g++) {
    // Übergang vom Restgas zum Ansaugen
    const u = Math.min(1, g / 14);
    p[g] = P_AUS + (P_AN - P_AUS) * u;
    T[g] = 700 + (T_AN - 700) * Math.min(1, g / 60);
  }
  const v1 = volumen(180, e.eps),
    m = (P_AN * v1) / (R * T_AN);
  const waerme = (m / (LUFT_JE_KRAFTSTOFF + 1)) * HEIZWERT * 0.92;
  const start = 360 + e.zuendung + 7 * (e.n / 2000) ** 0.4,
    dauer = 46 * (e.n / 2000) ** 0.3;
  let druck = P_AN,
    temp = T_AN,
    zuendreife = 0,
    klopft: number | null = null,
    rest = 0;
  p[180] = druck;
  T[180] = temp;
  const N = 4;
  for (let g = 180; g < 540; g++) {
    for (let k = 0; k < N; k++) {
      const a = g + k / N,
        b = a + 1 / N;
      const va = volumen(a, e.eps),
        vb = volumen(b, e.eps);
      const brand = (w: number): number => (w <= start ? 0 : 1 - Math.exp(-5 * ((w - start) / dauer) ** 3));
      const dq = waerme * (brand(b) - brand(a));
      const wand = ALPHA * (2 * FLAECHE + Math.PI * BOHRUNG * (va / FLAECHE)) * (temp - T_WAND) * (zeit / N);
      // Halbimplizit: Druckarbeit mit mittlerem Druck
      const c = CV * (1 + 0.00026 * (temp - 320));
      let t2 = temp + (dq - wand - druck * (vb - va)) / (m * c);
      const p2 = (m * R * t2) / vb;
      t2 = temp + (dq - wand - ((druck + p2) / 2) * (vb - va)) / (m * c);
      temp = t2;
      druck = (m * R * temp) / vb;
      const xb = brand(b);
      if (klopft === null && xb < 0.93) {
        // Restgas wird nur verdichtet, es brennt noch nicht
        const tu = T_AN * (druck / P_AN) ** (0.31 / 1.31);
        const verzug = 0.01768 * (OKTAN / 100) ** 3.402 * (druck / 101325) ** -1.7 * Math.exp(3800 / tu);
        zuendreife += zeit / N / verzug;
        if (zuendreife >= 1) {
          klopft = b;
          rest = 1 - xb;
        }
      }
    }
    p[g + 1] = druck;
    T[g + 1] = temp;
    x[g + 1] = g + 1 <= start ? 0 : 1 - Math.exp(-5 * ((g + 1 - start) / dauer) ** 3);
  }
  for (let g = 541; g <= 720; g++) {
    const u = 1 - Math.exp(-(g - 540) / 18);
    p[g] = p[540]! + (P_AUS - p[540]!) * u;
    T[g] = T[540]! + (850 - T[540]!) * u;
    x[g] = 1;
  }
  let arbeit = 0,
    spitze = 0;
  for (let g = 0; g < 720; g++) {
    arbeit += ((p[g]! + p[g + 1]!) / 2) * (volumen(g + 1, e.eps) - volumen(g, e.eps));
    spitze = Math.max(spitze, p[g]!);
  }
  return {
    p,
    T,
    x,
    arbeit,
    wirkungsgrad: arbeit / (waerme / 0.92),
    spitze,
    klopft,
    rest,
    leistung: (arbeit * e.n) / 120,
  };
}

/** Zündzeitpunkt mit der meisten Arbeit */
export function besteZuendung(eps: number, n: number): number {
  let bester = 0,
    w = -Infinity;
  for (let z = -50; z <= 10; z++) {
    const a = umlauf({ eps, n, zuendung: z }).arbeit;
    if (a > w) [w, bester] = [a, z];
  }
  return bester;
}
export const TAKTE = ['Ansaugen', 'Verdichten', 'Arbeiten', 'Ausstoßen'] as const;
export const takt = (grad: number): 0 | 1 | 2 | 3 =>
  Math.floor((((grad % 720) + 720) % 720) / 180) as 0 | 1 | 2 | 3;
/** Ventilhub 0 … 1; Einlass öffnet kurz vor 0 und schließt nach 180, Auslass 540 bis 720 */
export function ventil(grad: number, welches: 'ein' | 'aus'): number {
  const m = welches === 'ein' ? 100 : 620,
    b = 118;
  const d = ((((grad - m) % 720) + 1080) % 720) - 360;
  return Math.abs(d) >= b ? 0 : Math.cos((d / b) * (Math.PI / 2)) ** 2;
}
