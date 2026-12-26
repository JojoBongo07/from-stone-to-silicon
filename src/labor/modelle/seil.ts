/**
 * Vom Faserbündel zum Seil.
 *
 * Kraft eines gedrehten Strangs nach Hearle (1965): Reibung hält die Fasern erst, wenn die Drehung sie
 * aneinanderpresst (1 − k / sin α). Zugleich stehen sie schräg zum Zug und tragen weniger (cos² α).
 * Seil: Liegen die Stränge gegenläufig, will der Strang sich aufdrehen und zieht das Seil dabei zu.
 * Längen in Zentimetern, Winkel in Bogenmaß, Drehungen in Umdrehungen auf das ganze Stück.
 */
import { klemme } from '../../core/zahlen.ts';

export type Faser = 'baumwolle' | 'wolle' | 'flachs';
/** lang: Faserlänge in cm; fest: Bruchkraft in Newton je Gramm je Kilometer; k: wie leicht die Fasern rutschen */
export const FASERN: Readonly<Record<Faser, { name: string; lang: number; fest: number; k: number }>> = {
  baumwolle: { name: 'Baumwolle', lang: 3, fest: 0.32, k: 0.09 },
  wolle: { name: 'Wolle', lang: 7, fest: 0.11, k: 0.035 },
  flachs: { name: 'Flachs', lang: 50, fest: 0.54, k: 0.01 },
};
/** Länge des Stücks, Halbmesser eines Strangs, Gramm Fasern je Kilometer Strang */
export const STUECK = 10,
  RADIUS = 0.32,
  GEWICHT = 12000;
/** So viele Drehungen lassen sich in einen Strang bringen, bevor er Schlaufen wirft */
export const MEISTE = 4.5;
/** Fester als bis zu diesem Winkel gegen die Achse lässt sich kein Seil schlagen (Bohr und Olsen 2011) */
const ENG: Readonly<Record<number, number>> = { 2: 50.6, 3: 47.2, 4: 46.2 };
const GRAD = Math.PI / 180;

/** Neigung der äußeren Fasern gegen die Strangachse */
export const neigung = (n: number): number =>
  Math.asin(klemme((2 * Math.PI * RADIUS * Math.abs(n)) / STUECK, 0, 0.95));
/** Abstand der Strangmitte von der Seilachse bei sich berührenden Strängen */
export const achse = (straenge: number, beta = 0): number =>
  straenge < 2 ? 0 : RADIUS * Math.sqrt(1 + 1 / (Math.tan(Math.PI / straenge) * Math.cos(beta)) ** 2);
/** Verkürzung durch die Drehung, gemittelt über Kern und Rand */
export const strangLaenge = (n: number): number => (STUECK * (1 + Math.cos(neigung(n)))) / 2;
export const schlag = (straenge: number, ns: number, nr: number): number =>
  straenge < 2
    ? 0
    : Math.asin(
        klemme(
          (2 * Math.PI * achse(straenge) * Math.abs(nr)) / strangLaenge(ns - nr),
          0,
          Math.sin(ENG[straenge]! * GRAD),
        ),
      );
export const meisterSchlag = (straenge: number): number =>
  straenge < 2 ? 0 : (STUECK * 0.93 * Math.sin(ENG[straenge]! * GRAD)) / (2 * Math.PI * achse(straenge));
export const seilLaenge = (straenge: number, ns: number, nr: number): number =>
  strangLaenge(ns - nr) * Math.cos(schlag(straenge, ns, nr));

export interface Seil {
  faser: Faser;
  straenge: number;
  /** Drehungen, die die Kurbel in jeden Strang gebracht hat */
  ns: number;
  /** Drehungen des Endes. Es lässt Drehung aus den Strängen und wickelt sie dabei umeinander */
  nr: number;
}
export interface Guete {
  /** Anteil der Faserkraft, den die Reibung überträgt */
  halt: number;
  /** Anteil, der trotz Schräge in Zugrichtung wirkt */
  schraege: number;
  anteil: number;
}
export function guete({ faser, straenge, ns, nr }: Seil): Guete {
  const a = neigung(ns - nr),
    b = schlag(straenge, ns, nr),
    druck = Math.hypot(Math.sin(a), 0.45 * Math.sin(b));
  const halt = druck < 1e-6 ? 0 : Math.max(0, 1 - FASERN[faser].k / druck),
    schraege = Math.cos(a) ** 2 * Math.cos(b) ** 2;
  return { halt, schraege, anteil: halt * schraege };
}
/** Lose Fasern haften ein wenig aneinander */
const LOSE = 0.012;
/** Zugkraft beim Versagen in Newton */
export const kraft = (s: Seil): number =>
  s.straenge * GEWICHT * FASERN[s.faser].fest * Math.max(LOSE, guete(s).anteil);
export const kilo = (s: Seil): number => kraft(s) / 9.81;
/** Gleiten die Fasern auseinander, statt zu reißen? */
export const rutscht = (s: Seil): boolean => guete(s).halt < 0.55;
/** Beste Drehung eines einzelnen Strangs */
export function besteDrehung(faser: Faser): number {
  let beste = 0,
    wert = 0;
  for (let n = 0; n <= MEISTE; n += 0.05) {
    const g = guete({ faser, straenge: 1, ns: n, nr: 0 }).anteil;
    if (g > wert) [beste, wert] = [n, g];
  }
  return beste;
}

/** Steifigkeit des Seils gegen Verdrehen im Verhältnis zum Strang; ergibt das Gleichgewicht bei zwei Dritteln */
const GEGEN = 0.5;
/** Drehmoment am freien Ende: Die Stränge wollen sich aufdrehen, das Seil wehrt sich. Ein einzelner Strang hat keinen Gegner. */
export const moment = (straenge: number, ns: number, nr: number): number =>
  ns - nr - gegenmoment(straenge, nr);
export const gegenmoment = (straenge: number, nr: number): number => (straenge < 2 ? 0 : GEGEN * nr);
export const ruhelage = (straenge: number, ns: number): number =>
  straenge < 2 ? ns : Math.min(ns / (1 + GEGEN), meisterSchlag(straenge));
export interface Lauf {
  /** Drehungen des Endes und ihre Geschwindigkeit je Sekunde */
  nr: number;
  v: number;
}
/** Ein Zeitschritt des losgelassenen Endes, mit Reibung und Schwung */
export function dreheFrei(l: Lauf, straenge: number, ns: number, dt: number): Lauf {
  let { nr, v } = l;
  const n = Math.max(1, Math.ceil(dt / 0.004)),
    h = dt / n,
    m = straenge < 2 ? Infinity : meisterSchlag(straenge);
  for (let i = 0; i < n; i++) {
    v += (moment(straenge, ns, nr) * 16 - v * 5) * h;
    nr = klemme(nr + v * h, -m, m);
  }
  return { nr, v };
}
export const steht = (l: Lauf, straenge: number, ns: number): boolean =>
  Math.abs(l.v) < 0.02 && Math.abs(l.nr - ruhelage(straenge, ns)) < 0.02;
