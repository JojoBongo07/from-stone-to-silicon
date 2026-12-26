import { useSyncExternalStore } from 'react';
import { de } from './de.ts';

/**
 * Oberflächentexte. Jede Sprache ist ein Objekt gleicher Form; TypeScript meldet fehlende
 * Schlüssel. Texte der Rahmenanwendung liegen in de.ts, Texte einzelner Bereiche stehen mit
 * `mehrsprachig` direkt neben ihrem Bauteil und werden nur mit ihm geladen.
 * Redaktionelle Inhalte (Artikel, Epochen) liegen getrennt unter content/.
 */
export type Texte = typeof de;

/** Weitere Sprachen hier eintragen und in jedem `mehrsprachig`-Block ergänzen. */
export const SPRACHEN: Record<string, { name: string; texte: Texte }> = {
  de: { name: 'Deutsch', texte: de },
};

let kuerzel = 'de';
const listeners = new Set<() => void>();
const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function setzeSprache(k: string): void {
  if (!SPRACHEN[k]) throw new Error(`Unbekannte Sprache: ${k}`);
  kuerzel = k;
  if (typeof document !== 'undefined') document.documentElement.lang = k;
  listeners.forEach((l) => l());
}

export const sprache = (): string => kuerzel;
export const T = (): Texte => SPRACHEN[kuerzel]!.texte;
export const useT = (): Texte => useSyncExternalStore(subscribe, T);

/** Texte eines Bereichs: `const txt = mehrsprachig({ de: {…} })`, im Bauteil `const t = txt.use()`. */
export function mehrsprachig<X>(varianten: { de: X } & Partial<Record<string, X>>): {
  get: () => X;
  use: () => X;
} {
  const get = (): X => (varianten as Record<string, X | undefined>)[kuerzel] ?? varianten.de;
  return { get, use: () => useSyncExternalStore(subscribe, get) };
}
