import { zufall } from '../../core/zufall.ts';

/** Steht eine Letter auf dem Kopf, druckt sie einen anderen Buchstaben. */
export const KOPFSTAND: Record<string, string> = { b: 'q', q: 'b', d: 'p', p: 'd', n: 'u', u: 'n' };

export const VORLAGE = ['am anfang', 'schuf gott', 'himmel', 'und erde'];
/** Satz mit genau einer verkehrt eingesetzten Letter */
export function mitFehler(
  saat: number,
  vorlage: string[] = VORLAGE,
): { zeilen: string[]; ort: [number, number] } {
  const orte: [number, number][] = [];
  vorlage.forEach((z, i) => [...z].forEach((c, k) => KOPFSTAND[c] && orte.push([i, k])));
  const ort = orte[Math.floor(zufall(saat)() * orte.length)]!;
  return {
    zeilen: vorlage.map((z, i) =>
      i === ort[0] ? z.slice(0, ort[1]) + KOPFSTAND[z[ort[1]]!] + z.slice(ort[1] + 1) : z,
    ),
    ort,
  };
}

export const FARBE_JE_GANG = 0.6,
  FARBE_MAX = 2.4;
/** übertragene Farbmenge; 1 ist ein satter Druck */
export const menge = (farbe: number, kraft: number): number => farbe * kraft;
export type Guete = 'leer' | 'blass' | 'gut' | 'verschmiert';
export function guete(farbe: number, kraft: number): Guete {
  const m = menge(farbe, kraft);
  return m < 0.12 ? 'leer' : m < 0.72 ? 'blass' : m <= 1.5 ? 'gut' : 'verschmiert';
}
export const nachDruck = (farbe: number): number => farbe * 0.55;

/** Arbeitszeit je Exemplar einer Seite in Stunden. Alle Werte sind Annahmen. */
export interface Aufwand {
  schreiben: number;
  setzen: number;
  /** Abzüge je Stunde einer Presse mit zwei Leuten */
  abzuege: number;
}
export const AUFWAND: Aufwand = { schreiben: 2.5, setzen: 8, abzuege: 180 };
export const jeExemplar = (n: number, a: Aufwand): number => a.setzen / n + 2 / a.abzuege;
/** kleinste Auflage, ab der Drucken schneller ist als Abschreiben */
export const lohntAb = (a: Aufwand): number => Math.floor(a.setzen / (a.schreiben - 2 / a.abzuege)) + 1;
