import type { TechCore } from '../content/types.ts';

/** Bezugsjahr für Angaben „vor … Jahren“. */
export const HEUTE = 2026;

/** Schmales geschütztes Leerzeichen als Tausendertrennung, Komma als Dezimaltrennung. */
export function zahl(n: number, stellen = 0): string {
  const [ganz, dez] = Math.abs(n).toFixed(stellen).split('.') as [string, string?];
  const grouped = ganz.length > 4 ? ganz.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') : ganz;
  return (n < 0 ? '−' : '') + grouped + (dez ? ',' + dez : '');
}

/** „eine Stunde“, sonst „3 Stunden“ */
export const viele = (n: number, eins: string, mehr: string): string =>
  n === 1 ? eins : `${zahl(n)} ${mehr}`;

/**
 * Jahreszahlen sind durchgehend astronomisch-bürgerlich: negativ = v. Chr. Ab hier abwärts ist
 * „vor … Jahren“ die übliche und ehrlichere Angabe.
 */
export const VOR_GRENZE = -15_000;

/** Alter in Jahren. Jenseits von 35 000 Jahren sind 2000 Jahre Versatz kleiner als jede Messunsicherheit. */
export function alter(jahr: number): number {
  if (jahr <= -35_000) return -jahr;
  const a = HEUTE - jahr;
  return a > 10_000 ? Math.round(a / 500) * 500 : a;
}

/** Zeitdauer im Dativ: „3,3 Mio. Jahren“, „71 000 Jahren“ */
export function alterText(jahre: number): string {
  if (jahre >= 1_000_000) {
    const mio = jahre / 1_000_000;
    const zehntel = Math.abs(mio * 10 - Math.round(mio * 10)) < 1e-6;
    return `${zahl(mio, zehntel ? 1 : 2)} Mio. Jahren`;
  }
  return `${zahl(jahre)} Jahren`;
}

const vChr = (jahr: number): string => `${zahl(-jahr)} v. Chr.`;

/** Einzelnes Jahr als Text: „vor 3,3 Mio. Jahren“, „3500 v. Chr.“, „1712“ */
export function jahrText(jahr: number): string {
  if (jahr <= VOR_GRENZE) return `vor ${alterText(alter(jahr))}`;
  if (jahr < 0) return vChr(jahr);
  if (jahr < 1000) return `${jahr} n. Chr.`;
  return String(jahr);
}

/** Wie jahrText, aber ohne das Wort „Jahren“; für Achsen */
export const jahrAchse = (jahr: number): string => jahrText(jahr).replace(/ Jahren$/, '');

type Datiert = Pick<TechCore, 'jahr' | 'bis' | 'genauigkeit'>;

/** Datierung eines Eintrags in voller Länge. */
export function datierung(t: Datiert): string {
  const { jahr, bis, genauigkeit } = t;
  if (genauigkeit === 'spanne' && bis !== undefined) {
    if (jahr <= -1_000_000 && bis <= -1_000_000)
      return `vor ${zahl(-jahr / 1e6, 1)}–${zahl(-bis / 1e6, 1)} Mio. Jahren`;
    if (jahr <= VOR_GRENZE && bis <= VOR_GRENZE) return `vor ${zahl(alter(jahr))}–${zahl(alter(bis))} Jahren`;
    if (jahr < 0 && bis < 0) return `${zahl(-jahr)}–${zahl(-bis)} v. Chr.`;
    if (jahr < 0) return `${vChr(jahr)} – ${bis} n. Chr.`;
    return `${jahr}–${bis}`;
  }
  if (genauigkeit === 'genau') return jahrText(jahr);
  if (jahr <= VOR_GRENZE) return `vor etwa ${alterText(alter(jahr))}`;
  return `um ${jahrText(jahr)}`;
}

/** Kurzform für Baumknoten und Listen: „3,3 Mio. J.“, „71 Tsd. J.“, „3500 v. Chr.“, „1712“ */
export function datumKurz(jahr: number): string {
  if (jahr <= -1_000_000) return `${zahl(-jahr / 1e6, 1)} Mio. J.`;
  if (jahr <= VOR_GRENZE) return `${zahl(Math.round(alter(jahr) / 1000))} Tsd. J.`;
  if (jahr < 0) return vChr(jahr);
  if (jahr < 1000) return `${jahr} n. Chr.`;
  return String(jahr);
}

/** Position auf einer 24-Stunden-Uhr, wenn 3,3 Mio. Jahre ein Tag wären (Sekunden seit Mitternacht). */
export const TAG_BEGINN = -3_300_000;
export function tageszeit(jahr: number): number {
  return ((jahr - TAG_BEGINN) / (HEUTE - TAG_BEGINN)) * 86_400;
}

export function uhrzeit(sekunden: number): string {
  const s = Math.min(86_400, Math.max(0, sekunden));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number): string => String(n).padStart(2, '0');
  const secText = h === 23 && m === 59 ? zahl(sec, 1).padStart(4, '0') : p(Math.floor(sec));
  return `${p(h)}:${p(m)}:${secText}`;
}
