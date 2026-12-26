import { useState, useSyncExternalStore } from 'react';

/**
 * Hash-Router: läuft auf jedem statischen Server, in Unterverzeichnissen und als lokale Datei.
 * Aufbau der Adressen: #/ansicht/kennung?schluessel=wert
 */
export const VIEWS = [
  'start',
  'reise',
  'baum',
  'archiv',
  'werkstatt',
  'tal',
  'karte',
  'feldbuch',
  'quellen',
  'ueber',
] as const;
export type View = (typeof VIEWS)[number];

export interface Route {
  view: View | 'unbekannt';
  id?: string;
  params: Readonly<Record<string, string>>;
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#?\/?/, '');
  const [path = '', query = ''] = raw.split('?');
  const [view = '', id] = path.split('/').map((s) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  });
  const params = Object.fromEntries(new URLSearchParams(query));
  if (!view) return { view: 'start', params };
  if ((VIEWS as readonly string[]).includes(view)) return { view: view as View, id: id || undefined, params };
  return { view: 'unbekannt', id: view, params };
}

export function href(view: View, id?: string, params?: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined && v !== '') q.set(k, v);
  const qs = q.toString();
  const base = view === 'start' ? '#/' : `#/${view}${id ? '/' + encodeURIComponent(id) : ''}`;
  return qs ? `${base}?${qs}` : base;
}

/** Zahl aus der Adresse. Was keine ist, zählt nicht: Adressen werden gekürzt, abgetippt und vertippt */
export function zahlAus(roh: string | undefined): number | null {
  const n = roh?.trim() ? Number(roh) : NaN;
  return Number.isFinite(n) ? n : null;
}

let current = typeof window === 'undefined' ? parseRoute('') : parseRoute(window.location.hash);
let currentHash = typeof window === 'undefined' ? '' : window.location.hash;
const listeners = new Set<() => void>();

function sync(): void {
  if (window.location.hash === currentHash) return;
  currentHash = window.location.hash;
  current = parseRoute(currentHash);
  listeners.forEach((l) => l());
}
if (typeof window !== 'undefined') window.addEventListener('hashchange', sync);

export function navigate(to: string, opts: { replace?: boolean } = {}): void {
  if (opts.replace) window.history.replaceState(window.history.state, '', to);
  else window.location.hash = to;
  // Sofort abgleichen: hashchange kommt später oder gar nicht, und der nächste schnelle Tastendruck
  // muss schon mit der neuen Adresse rechnen
  sync();
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getRoute = (): Route => current;
export const useRoute = (): Route => useSyncExternalStore(subscribe, getRoute);
/**
 * Text eines Suchfelds, den die Ansicht verzögert in die Adresse schreibt. Ändert sich die Adresse von außen, etwa
 * durch „Zurück“ oder den Verweis in der Kopfzeile, folgt ihr das Feld.
 */
export function useSuchwort(ausAdresse: string): [string, (q: string) => void] {
  const [q, setQ] = useState(ausAdresse),
    [stand, setStand] = useState(ausAdresse);
  if (stand !== ausAdresse) {
    setStand(ausAdresse);
    setQ(ausAdresse);
  }
  return [q, setQ];
}
