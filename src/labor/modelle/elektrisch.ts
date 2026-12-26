/** Generator und Gleichstrommotor als Drehbewegungen mit Gegenspannung. SI-Einheiten. */

/* ---- Generator mit Handkurbel ---- */
export const UEBERSETZUNG = 8;
const KURBEL = 0.15;
/** magnetischer Fluss je Windung in Wb */
const FLUSS = 1.2e-3;
const TRAEGHEIT = 0.0035;
export const LAMPE = { ohm: 12, watt: 3 };

export interface Generator {
  winkel: number;
  /** Winkelgeschwindigkeit des Magneten in rad/s */
  w: number;
  /** Kraft am Kurbelgriff in Newton */
  hand: number;
  windungen: number;
  lampen: 1 | 2;
  zu: boolean;
  /** Augenblickswerte */
  spannung: number;
  strom: number;
  /** gleitende Mittel */
  volt: number;
  ampere: number;
}
export const generator = (): Generator => ({
  winkel: 0,
  w: 0,
  hand: 0,
  windungen: 200,
  lampen: 1,
  zu: true,
  spannung: 0,
  strom: 0,
  volt: 0,
  ampere: 0,
});
const innen = (n: number): number => n * 0.01;

export function laufeGenerator(g: Generator, dt: number): void {
  const n = Math.max(1, Math.ceil(dt / 0.001));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    const emk = g.windungen * FLUSS * g.w * Math.sin(g.winkel);
    const last = LAMPE.ohm / g.lampen;
    g.strom = g.zu ? emk / (last + innen(g.windungen)) : 0;
    g.spannung = g.zu ? g.strom * last : emk;
    // Lenz: Der Strom bremst genau mit der Leistung, die er mitnimmt
    const bremse = g.w > 0.01 ? (emk * g.strom) / g.w : 0;
    const antrieb = (g.hand * KURBEL) / UEBERSETZUNG;
    const reibung = g.w > 0 ? 0.006 + 0.00035 * g.w : 0;
    g.w = Math.max(0, g.w + ((antrieb - bremse - reibung) / TRAEGHEIT) * h);
    g.winkel += g.w * h;
    const k = 1 - Math.exp(-h / 0.35);
    g.volt += (g.spannung ** 2 - g.volt) * k;
    g.ampere += (g.strom ** 2 - g.ampere) * k;
  }
}
export const effektiv = (q: number): number => Math.sqrt(Math.max(0, q));
/** Leistung je Lampe in Watt */
export const lampenleistung = (g: Generator): number => (g.zu ? g.volt / LAMPE.ohm : 0);
export const kurbelzahl = (g: Generator): number => (g.w / UEBERSETZUNG / (2 * Math.PI)) * 60;

/* ---- Gleichstrommotor ---- */
const K = 0.15,
  OHM = 2,
  J = 0.012;
export interface Motor {
  winkel: number;
  w: number;
  spannung: number;
  /** +1 oder −1: Richtung des Stroms in der Spule, solange von Hand umgepolt wird */
  pol: 1 | -1;
  wender: boolean;
  /** Bremsmoment in N·m */
  last: number;
  strom: number;
  mittel: number;
}
export const motor = (): Motor => ({
  winkel: 0.4,
  w: 0,
  spannung: 3,
  pol: 1,
  wender: false,
  last: 0,
  strom: 0,
  mittel: 0,
});

/**
 * Winkel 0: Spulenebene liegt im Feld, die Kraft wirkt voll. Hohle Polschuhe halten das Feld über
 * einen weiten Bereich gleich stark; erst nahe dem Totpunkt fällt es auf null.
 */
export const feld = (winkel: number): number => Math.max(-1, Math.min(1, Math.cos(winkel) * 2.2));

export function laufeMotor(m: Motor, dt: number): void {
  const n = Math.max(1, Math.ceil(dt / 0.0005)),
    h = dt / n;
  for (let i = 0; i < n; i++) {
    const f = feld(m.winkel);
    // Im Umschaltpunkt überbrückt die Bürste kurz beide Hälften: kein Strom
    const s = m.wender ? (Math.abs(f) < 0.12 ? 0 : Math.sign(f)) : m.pol;
    m.strom = s === 0 ? 0 : (s * m.spannung - K * m.w * f) / OHM;
    const kraft = K * m.strom * f;
    const halt = m.last + 0.004;
    const reibung = 0.0011 * m.w;
    if (Math.abs(m.w) < 0.05 && Math.abs(kraft) <= halt) m.w = 0;
    else {
      const w0 = m.w;
      m.w += ((kraft - reibung - halt * Math.sign(m.w || kraft)) / J) * h;
      // Reibung hält an, sie dreht nicht zurück
      if (w0 !== 0 && Math.sign(w0) !== Math.sign(m.w) && Math.abs(kraft) <= halt) m.w = 0;
    }
    m.winkel += m.w * h;
    m.mittel += (Math.abs(m.strom) - m.mittel) * (1 - Math.exp(-h / 0.3));
  }
}
const dauer = new Map<string, number>();
/** Mittlerer Strom eines Motors mit Stromwender, der unter gleicher Last gleichmäßig läuft */
export function dauerstrom(spannung: number, last = 0): number {
  const k = `${spannung}|${last}`;
  let i = dauer.get(k);
  if (i === undefined) {
    const m: Motor = { ...motor(), wender: true, spannung };
    for (let n = 0; n < 300; n++) laufeMotor(m, 0.02);
    m.last = last;
    for (let n = 0; n < 200; n++) laufeMotor(m, 0.02);
    i = 0;
    for (let n = 0; n < 100; n++) {
      laufeMotor(m, 0.02);
      i += m.mittel / 100;
    }
    dauer.set(k, i);
  }
  return i;
}
/** Drehmoment auf die Spule bei gegebener Lage */
export const moment = (m: Motor): number => K * m.strom * feld(m.winkel);
