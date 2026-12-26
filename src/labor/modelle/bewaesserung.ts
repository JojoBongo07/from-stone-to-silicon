/**
 * Sechs Felder an einem Kanal im Süden Mesopotamiens. Gerechnet wird je Monat: Fluss, Regen,
 * Verdunstung, Bodenfeuchte in Millimetern und Salzgehalt in dS/m. Salzgrenzen nach Maas und
 * Hoffman 1977, die übrigen Zahlen sind plausible Größenordnungen.
 */
export const MONATE = ['Okt', 'Nov', 'Dez', 'Jan', 'Feb', 'Mär', 'Apr'] as const;
export const FELDER = 6;
/** Was der Kanal bei gutem Gefälle führt, in Feldgaben: Im Herbst ist der Fluss am niedrigsten */
export const FLUSS = [2, 2.6, 2.8, 3.2, 4, 5.4, 7];
const REGEN = [5, 20, 28, 28, 25, 24, 18];
const DURST = [30, 45, 40, 45, 75, 120, 130];
const EMPFINDLICH = [0.4, 1.2, 0.6, 0.7, 1.1, 1.6, 1.4];
export const GABE = 90;
const SPEICHER = 170;
export type Korn = 'weizen' | 'gerste';
export const SALZ: Record<Korn, [number, number]> = { weizen: [6, 0.071], gerste: [8, 0.05] };
export type Plan = boolean[][];
export interface Wahl {
  /** plan[feld][monat] */
  plan: Plan;
  korn: Korn;
  /** Gefälle des Kanals in Zentimetern je Kilometer */
  gefaelle: number;
  draenage: boolean;
  /** jedes Feld ruht jedes zweite Jahr */
  brache: boolean;
}
export interface Boden {
  salz: number[];
  /** Grundwasser unter jedem Feld, 0 tief … 1 nahe der Oberfläche */
  grund: number[];
  /** Anteil des Kanals, der zugeschlämmt ist */
  schlamm: number;
  jahr: number;
}
export const boden = (): Boden => ({
  salz: Array(FELDER).fill(1.5),
  grund: Array(FELDER).fill(0.1),
  schlamm: 0,
  jahr: 0,
});
export const leererPlan = (an = false): Plan =>
  Array.from({ length: FELDER }, () => Array(MONATE.length).fill(an) as boolean[]);
export const tempo = (gefaelle: number): number => 0.123 * Math.sqrt(gefaelle);
export const LANGSAM = 0.4,
  SCHNELL = 0.75;
export interface Monatsbild {
  m: number;
  /** Wasser, das jedes Feld bekam, in Gaben */
  gabe: number[];
  feuchte: number[];
  /** Wuchs 0…1 */
  wuchs: number[];
  /** Kanalwasser am Einlass und was unten übrig bleibt */
  zufluss: number;
  rest: number;
  bruch: boolean;
}
export interface Jahr {
  bilder: Monatsbild[];
  ertrag: number[];
  boden: Boden;
  ruht: boolean[];
  bruch: boolean;
}
export const salzfaktor = (z: number, k: Korn): number =>
  Math.min(1, Math.max(0, 1 - (z - SALZ[k][0]) * SALZ[k][1]));

export function rechneJahr(b: Boden, w: Wahl): Jahr {
  const v = tempo(w.gefaelle);
  const kraft = Math.min(1.25, v / 0.55) * (1 - b.schlamm);
  const salz = [...b.salz],
    grund = [...b.grund];
  const f = Array(FELDER).fill(30) as number[],
    stand = Array(FELDER).fill(1) as number[],
    summe = Array(FELDER).fill(0) as number[];
  const ruht = Array.from({ length: FELDER }, (_, i) => w.brache && (i + b.jahr) % 2 === 1);
  const bilder: Monatsbild[] = [];
  let gebrochen = false,
    sperre = 0,
    voll = 0;
  for (let m = 0; m < MONATE.length; m++) {
    let q = FLUSS[m]! * kraft;
    const bruch = !gebrochen && v > SCHNELL && FLUSS[m]! >= 5;
    if (bruch) {
      gebrochen = true;
      sperre = 2;
    }
    if (sperre > 0) {
      sperre--;
      q = 0;
    }
    const zufluss = q,
      gabe: number[] = [];
    for (let i = 0; i < FELDER; i++) {
      const g = w.plan[i]![m] && !ruht[i] ? Math.min(1, q) : 0;
      q -= g;
      gabe[i] = g;
      f[i] = f[i]! + REGEN[m]! + g * GABE + (bruch && i === 0 ? 260 : 0);
      salz[i] = salz[i]! + g * GABE * 0.0028;
      const zuviel = Math.max(0, f[i]! - SPEICHER);
      f[i] = Math.min(SPEICHER, f[i]!);
      if (w.draenage) {
        salz[i] = salz[i]! * Math.exp(-0.005 * zuviel);
        grund[i] = Math.max(0, grund[i]! - 0.05);
      } else grund[i] = Math.min(1, grund[i]! + zuviel * 0.0016 + g * 0.012);
      if (ruht[i]) {
        f[i] = Math.max(0, f[i]! - 18);
        continue;
      }
      if (m === 1) stand[i] = Math.min(1, f[i]! / 60);
      const d = DURST[m]!,
        anteil = Math.min(1, f[i]! / (d * 0.85 + 18));
      f[i] = Math.max(0, f[i]! - d * anteil);
      summe[i] = summe[i]! + EMPFINDLICH[m]! * anteil;
      if (bruch && i === 0) stand[i] = 0;
    }
    voll += EMPFINDLICH[m]!;
    bilder.push({
      m,
      gabe,
      feuchte: [...f],
      wuchs: summe.map((s, i) => (ruht[i] ? 0 : (stand[i]! * salzfaktor(salz[i]!, w.korn) * s) / 7)),
      zufluss,
      rest: Math.max(0, q),
      bruch,
    });
  }
  const ertrag = summe.map((s, i) =>
    ruht[i]
      ? 0
      : stand[i]! * Math.min(1, Math.max(0, (s / voll - 0.3) / 0.62)) * salzfaktor(salz[i]!, w.korn),
  );
  // Sommer: Sonne zieht Grundwasser und Salz nach oben, ruhende Felder trocknen tief aus
  for (let i = 0; i < FELDER; i++) {
    salz[i] = salz[i]! + grund[i]! * 0.55;
    if (w.draenage) salz[i] = salz[i]! * 0.9;
    if (ruht[i]) {
      grund[i] = grund[i]! * 0.55;
      salz[i] = salz[i]! * 0.8;
    }
  }
  const schlamm =
    v < LANGSAM ? Math.min(0.85, b.schlamm + (LANGSAM - v) * 0.45) : Math.max(0, b.schlamm - 0.05);
  return { bilder, ertrag, ruht, bruch: gebrochen, boden: { salz, grund, schlamm, jahr: b.jahr + 1 } };
}
/** Ernte im Verhältnis zu dem, was sechs volle Felder tragen */
export const gesamt = (e: number[]): number => e.reduce((a, b) => a + b, 0) / FELDER;
