import type { TechCore } from '../content/types.ts';

/** Bezugsjahr für Angaben „vor … Jahren“. */
export const HEUTE = 2026;

/** Schmales geschütztes Leerzeichen als Tausendertrennung, Komma als Dezimaltrennung. */
export function zahl(n: number, stellen = 0): string {
  const [ganz, dez] = Math.abs(n).toFixed(stellen).split('.') as [string, string?];
  const grouped = ganz.length > 4 ? ganz.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') : ganz;
  return (n < 0 ? '−' : '') + grouped + (dez ? ',' + dez : '');
}

function runden(n: number): number {
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  const fine = n % mag === 0 ? n : Math.round(n / (mag / 10)) * (mag / 10);
  return Math.round(fine);
}

/** Einzelnes Jahr als Text: „vor 3,3 Mio. Jahren“, „3500 v. Chr.“, „1712“ */
export function jahrText(jahr: number): string {
  if (jahr <= -10_000) return `vor ${alterText(-jahr)}`;
  if (jahr < 0) return `${-jahr} v. Chr.`;
  if (jahr < 1000) return `${jahr} n. Chr.`;
  return String(jahr);
}

/** Zeitdauer: „3,3 Mio. Jahren“ bzw. „71 000 Jahren“ (Dativ) */
export function alterText(jahre: number): string {
  if (jahre >= 1_000_000) {
    const mio = jahre / 1_000_000;
    return `${zahl(mio, Number.isInteger(Math.round(mio * 100) / 10) || mio % 0.1 < 1e-9 ? 1 : 2)} Mio. Jahren`;
  }
  return `${zahl(runden(jahre))} Jahren`;
}

type Datiert = Pick<TechCore, 'jahr' | 'bis' | 'genauigkeit'>;

/** Datierung eines Eintrags in voller Länge. */
export function datierung(t: Datiert): string {
  const { jahr, bis, genauigkeit } = t;
  if (genauigkeit === 'spanne' && bis !== undefined) {
    if (jahr <= -10_000 && bis <= -10_000) {
      if (jahr <= -1_000_000 && bis <= -1_000_000)
        return `vor ${zahl(-jahr / 1e6, 1)}–${zahl(-bis / 1e6, 1)} Mio. Jahren`;
      return `vor ${zahl(-jahr)}–${zahl(-bis)} Jahren`;
    }
    if (jahr < 0 && bis < 0) return `${-jahr}–${-bis} v. Chr.`;
    if (jahr < 0) return `${-jahr} v. Chr. – ${bis} n. Chr.`;
    return `${jahr}–${bis}`;
  }
  if (genauigkeit === 'genau') return jahrText(jahr);
  if (jahr <= -10_000) return `vor etwa ${alterText(-jahr)}`;
  return `um ${jahrText(jahr)}`;
}

/** Kurzform für Baumknoten und Listen: „3,3 Mio.“, „71 Tsd.“, „−3500“, „1712“ */
export function datumKurz(jahr: number): string {
  if (jahr <= -1_000_000) return `${zahl(-jahr / 1e6, 1)} Mio. J.`;
  if (jahr <= -10_000) return `${zahl(Math.round(-jahr / 1000))} Tsd. J.`;
  if (jahr < 0) return `${-jahr} v. Chr.`;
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
