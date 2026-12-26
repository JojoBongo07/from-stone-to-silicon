/**
 * Verhütten im Schachtofen: Zwei Größen entscheiden, wie heiß es ist und wie viel Kohlenmonoxid im
 * Gas steckt. Beide hängen am Gebläse, ziehen aber in verschiedene Richtungen.
 *
 * Die Grenze zwischen Eisenoxid und Eisen folgt dem Gleichgewicht FeO + CO ⇌ Fe + CO₂ (Baur und
 * Glaessner, hier als Gerade in der freien Energie). Temperatur, Gasumsatz und Aufkohlung sind auf
 * bekannte Eckwerte gestimmt: Schlacke läuft ab rund 1200 °C, Gusseisen schmilzt bei etwa 1150 °C.
 */
import { klemme } from '../../core/zahlen.ts';

export type Erz = 'malachit' | 'eisenerz';
export const KUPFER_FLUESSIG = 1085;
export const SCHLACKE_FLUESSIG = 1190;
/** Minuten im Ofen je Sekunde am Bildschirm */
export const RAFFER = 5;

/** Anteil CO an CO + CO₂, ab dem aus Eisenoxid Metall wird */
export function eisengrenze(T: number): number {
  const K = T + 273.15,
    g = -15700 + 19.8 * K;
  return 1 / (1 + Math.exp(-g / (8.314 * K)));
}
/** Kupfer lässt sich den Sauerstoff schon von einer Spur CO nehmen */
export const kupfergrenze = (): number => 0.02;
export const abErz: Record<Erz, number> = { malachit: 650, eisenerz: 780 };
export const grenze = (e: Erz, T: number): number => (e === 'malachit' ? kupfergrenze() : eisengrenze(T));
/** Schmelzpunkt von Eisen mit c Prozent Kohlenstoff */
export const eisenFluessig = (c: number): number => 1538 - 90 * Math.min(c, 4.3);

export interface Ofen {
  erzart: Erz;
  /** Höhe des Schachts in Metern */
  hoehe: number;
  luft: number;
  /** Füllstand der Holzkohle, 1 = bis zum Rand */
  bett: number;
  brennt: boolean;
  offen: boolean;
  /** Minuten seit dem Anzünden */
  zeit: number;
  T: number;
  heissest: number;
  co: number;
  /** Anteile der ursprünglichen Ladung: noch Erz, festes Metall, geflossenes Metall, in der Schlacke verloren */
  erz: number;
  fest: number;
  fluss: number;
  verloren: number;
  /** Kohlenstoff im Eisen, Prozent */
  c: number;
  /** Anteil der Schlacke, der flüssig war und abgelaufen ist */
  abgelaufen: number;
}
export const neuerOfen = (erzart: Erz, hoehe: number): Ofen => ({
  erzart,
  hoehe,
  luft: 0.35,
  bett: 1,
  brennt: false,
  offen: false,
  zeit: 0,
  T: 20,
  heissest: 20,
  co: 0,
  erz: 1,
  fest: 0,
  fluss: 0,
  verloren: 0,
  c: 0,
  abgelaufen: 0,
});

/** Temperatur, auf die der Ofen bei diesem Gebläse zustrebt */
export const zielhitze = (o: Pick<Ofen, 'luft' | 'bett' | 'hoehe'>): number =>
  20 +
  (430 + 1000 * (1 - Math.exp(-2.4 * o.luft)) + 40 * (Math.min(o.hoehe, 3) - 1.3)) *
    klemme(o.bett / 0.25, 0, 1);
/** Je höher das Kohlebett und je langsamer der Wind, desto mehr CO₂ wird an der Glut zu CO */
export const kohlenmonoxid = (o: Pick<Ofen, 'luft' | 'bett' | 'hoehe'>, T: number): number =>
  1 - Math.exp((-1.136 * o.hoehe * o.bett) / (0.15 + o.luft) / (1 + Math.exp(-(T - 820) / 60)));

export function schritt(o: Ofen, dt: number): void {
  if (!o.brennt) {
    o.T += (20 - o.T) * Math.min(1, dt / 90);
    return;
  }
  o.zeit += dt;
  o.bett = Math.max(0, o.bett - (dt * (0.0012 + 0.0062 * o.luft)) / Math.sqrt(o.hoehe / 1.3));
  o.T += (zielhitze(o) - o.T) * Math.min(1, dt / 24);
  o.heissest = Math.max(o.heissest, o.T);
  o.co = kohlenmonoxid(o, o.T);
  const ab = abErz[o.erzart],
    ueber = o.co - grenze(o.erzart, o.T),
    warm = klemme((o.T - ab) / 260, 0, 1);
  const metall = o.fest + o.fluss;
  if (ueber > 0 && warm > 0) {
    // Erz gibt Sauerstoff ab
    const d = Math.min(o.erz, dt * (0.0035 + 0.0045 * warm) * warm * klemme(ueber / 0.06, 0, 1));
    // Im Rennofen geht viel Eisen in die Schlacke, denn erst Eisenoxid macht sie dünnflüssig
    const neu = d * (o.erzart === 'malachit' ? 0.9 : 0.55 + 0.38 * klemme((o.co - 0.85) / 0.1, 0, 1));
    o.erz -= d;
    o.fest += neu;
    o.verloren += d - neu;
    if (o.erzart === 'eisenerz') o.c = (o.c * metall) / Math.max(1e-6, metall + neu);
  } else if (warm > 0) {
    // Zu viel Luft: Metall verbrennt, heißes Eisenoxid löst sich in der Schlacke
    const v = dt * 0.012 * klemme(-ueber / 0.1, 0.1, 1) * warm;
    const a = Math.min(o.fest, v),
      f = Math.min(o.fluss, v),
      r = o.T > SCHLACKE_FLUESSIG - 60 ? Math.min(o.erz, v * 0.7) : 0;
    o.fest -= a;
    o.fluss -= f;
    o.erz -= r;
    o.verloren += a + f + r;
  }
  if (o.erzart === 'eisenerz' && metall > 0) {
    const ziel = 4.3 * klemme((o.co - 0.85) / 0.09, 0, 1);
    if (o.T > 950)
      o.c +=
        (ziel - o.c) *
        Math.min(1, dt * (ziel > o.c ? 0.012 + 0.03 * klemme((o.T - 1180) / 160, 0, 1) : 0.006));
  }
  // Ab gut zwei Prozent Kohlenstoff beginnt Eisen schon kurz über 1147 °C zu schmelzen
  const punkt =
    o.erzart === 'malachit'
      ? KUPFER_FLUESSIG
      : o.c > 2.1
        ? 1147 + (eisenFluessig(o.c) - 1147) * 0.3
        : Infinity;
  if (o.T > punkt) {
    const d = Math.min(o.fest, dt * 0.05 * klemme((o.T - punkt) / 40, 0.15, 1));
    o.fest -= d;
    o.fluss += d;
  }
  if (o.T > SCHLACKE_FLUESSIG) o.abgelaufen += (1 - o.abgelaufen) * Math.min(1, dt * 0.03);
}
export function nachlegen(o: Ofen): void {
  o.bett = Math.min(1, o.bett + 0.3);
  o.T -= 25;
}

export type Ergebnis =
  | 'kalt'
  | 'geroestet'
  | 'perlen'
  | 'kuchen'
  | 'verbrannt'
  | 'schlacke'
  | 'schwamm'
  | 'luppe'
  | 'stahlluppe'
  | 'guss';
export interface Fund {
  art: Ergebnis;
  /** Anteil des Metalls aus dem Erz, der brauchbar vorliegt */
  ausbeute: number;
  c: number;
  heissest: number;
  hoehe: number;
}
/** Was beim Aufbrechen im Ofen liegt */
export function oeffne(o: Ofen): Fund {
  const metall = o.fest + o.fluss;
  let art: Ergebnis;
  if (o.heissest < 300) art = 'kalt';
  else if (o.erzart === 'malachit')
    art =
      metall < 0.12
        ? o.verloren > 0.4
          ? 'verbrannt'
          : 'geroestet'
        : o.fluss > metall * 0.6
          ? 'kuchen'
          : 'perlen';
  else if (metall < 0.15) art = o.verloren > 0.25 ? 'schlacke' : 'geroestet';
  else if (o.fluss > metall * 0.55) art = 'guss';
  else art = o.abgelaufen < 0.45 ? 'schwamm' : o.c > 0.35 ? 'stahlluppe' : 'luppe';
  return {
    art,
    ausbeute: art === 'geroestet' || art === 'kalt' ? 0 : metall,
    c: o.c,
    heissest: o.heissest,
    hoehe: o.hoehe,
  };
}
