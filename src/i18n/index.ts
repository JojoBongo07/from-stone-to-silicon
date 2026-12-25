import { useSyncExternalStore } from 'react';
import { de } from './de.ts';

/**
 * Oberflächentexte. Eine weitere Sprache ist ein Objekt vom Typ `Texte`; TypeScript meldet
 * jeden fehlenden Schlüssel. Inhalte (Artikel, Epochen) liegen getrennt unter content/.
 */
export type Texte = typeof de;

type Lader = () => Promise<Texte>;
/** Hier weitere Sprachen eintragen, z. B. en: () => import('./en.ts').then((m) => m.en) */
export const SPRACHEN: Record<string, { name: string; laden: Lader }> = {
  de: { name: 'Deutsch', laden: () => Promise.resolve(de) },
};

let kuerzel = 'de';
let texte: Texte = de;
const listeners = new Set<() => void>();

export async function setzeSprache(k: string): Promise<void> {
  const s = SPRACHEN[k];
  if (!s) throw new Error(`Unbekannte Sprache: ${k}`);
  texte = await s.laden();
  kuerzel = k;
  if (typeof document !== 'undefined') document.documentElement.lang = k;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const sprache = (): string => kuerzel;
export const T = (): Texte => texte;
export const useT = (): Texte => useSyncExternalStore(subscribe, T);
