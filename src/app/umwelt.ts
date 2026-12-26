import { useEffect, useSyncExternalStore } from 'react';
import { useFeldbuch } from '../core/feldbuch.ts';

/** Medienabfrage als Hook */
export function useMedien(query: string): boolean {
  return useSyncExternalStore(
    (l) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', l);
      return () => m.removeEventListener('change', l);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Telefon hochkant: eine Spalte, Navigation unten. Dieselben Grenzen stehen in den Stilen. */
export const SCHMAL = '(max-width: 34.99rem), (max-width: 47.99rem) and (min-height: 30.01rem)';
/** Telefon quer oder ein niedriges Fenster: Die Höhe ist knapp, Bühne und Text stehen nebeneinander. */
export const FLACH = '(max-height: 30rem) and (min-width: 35rem)';
/** Wenig Platz in einer der beiden Richtungen */
export const KNAPP = `${SCHMAL}, ${FLACH}`;
/** Bühne oben, Text darunter: Telefon oder Tablet hochkant */
export const GESTAPELT = `${SCHMAL}, (max-width: 63.99rem) and (orientation: portrait)`;
export const HOCHKANT = '(max-aspect-ratio: 1/1)';

/** Wahr, wenn Bewegung vermieden werden soll (System oder Einstellung). */
export function useRuhe(): boolean {
  const system = useMedien('(prefers-reduced-motion: reduce)');
  const wahl = useFeldbuch((s) => s.einstellungen.bewegung);
  return system || wahl === 'reduziert';
}
export function ruhe(): boolean {
  return (
    useFeldbuch.getState().einstellungen.bewegung === 'reduziert' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Tastenkürzel auf Dokumentebene; ignoriert Eingabefelder und offene Dialoge. */
export function useTaste(handler: (e: KeyboardEvent) => void, aktiv = true): void {
  useEffect(() => {
    if (!aktiv) return;
    const h = (e: KeyboardEvent): void => {
      const z = e.target as HTMLElement | null;
      if (z && (z.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(z.tagName))) return;
      if (document.querySelector('dialog[open]')) return;
      handler(e);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [handler, aktiv]);
}
