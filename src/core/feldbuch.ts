import { create } from 'zustand';
import { EPOCHS } from '../content/vocab.ts';
import { lesen, schreiben } from './persist.ts';

/** Das Feldbuch: gesamter Lernfortschritt und die Einstellungen. */
export interface Einstellungen {
  ton: boolean;
  bewegung: 'system' | 'reduziert';
  qualitaet: 'auto' | 'hoch' | 'mittel' | 'niedrig';
  schrift: 'klein' | 'normal' | 'gross' | 'sehrgross';
}

export interface FeldbuchDaten {
  version: 1;
  stationen: string[];
  gelesen: Record<string, number>;
  gemerkt: string[];
  notizen: Record<string, string>;
  /** Experiment → gelöste Aufgaben */
  labore: Record<string, string[]>;
  pfade: string[];
  einstellungen: Einstellungen;
}

export const LEER: FeldbuchDaten = {
  version: 1,
  stationen: [],
  gelesen: {},
  gemerkt: [],
  notizen: {},
  labore: {},
  pfade: [],
  einstellungen: { ton: false, bewegung: 'system', qualitaet: 'auto', schrift: 'normal' },
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length < 200))] : [];
const oneOf = <T extends string>(v: unknown, all: readonly T[], fallback: T): T =>
  all.includes(v as T) ? (v as T) : fallback;

/** Prüft fremde Daten (Import, alte Speicherstände) und übernimmt nur, was gültig ist. */
export function pruefeFeldbuch(raw: unknown): FeldbuchDaten | null {
  if (!isRecord(raw) || raw.version !== 1) return null;
  const e = isRecord(raw.einstellungen) ? raw.einstellungen : {};
  const gelesen: Record<string, number> = {};
  if (isRecord(raw.gelesen))
    for (const [k, v] of Object.entries(raw.gelesen))
      if (typeof v === 'number' && Number.isFinite(v)) gelesen[k] = v;
  const notizen: Record<string, string> = {};
  if (isRecord(raw.notizen))
    for (const [k, v] of Object.entries(raw.notizen))
      if (typeof v === 'string' && v.trim()) notizen[k] = v.slice(0, 5000);
  const labore: Record<string, string[]> = {};
  if (isRecord(raw.labore)) for (const [k, v] of Object.entries(raw.labore)) labore[k] = strings(v);
  return {
    version: 1,
    stationen: strings(raw.stationen).filter((s) => (EPOCHS as readonly string[]).includes(s)),
    gelesen,
    gemerkt: strings(raw.gemerkt),
    notizen,
    labore,
    pfade: strings(raw.pfade),
    einstellungen: {
      ton: e.ton === true,
      bewegung: oneOf(e.bewegung, ['system', 'reduziert'] as const, 'system'),
      qualitaet: oneOf(e.qualitaet, ['auto', 'hoch', 'mittel', 'niedrig'] as const, 'auto'),
      schrift: oneOf(e.schrift, ['klein', 'normal', 'gross', 'sehrgross'] as const, 'normal'),
    },
  };
}

/** Zwei Feldbücher vereinen. Einstellungen und Reihenfolge kommen vom ersten; bei zwei Notizen bleiben beide. */
export function vereine(a: FeldbuchDaten, b: FeldbuchDaten): FeldbuchDaten {
  const beide = (x: string[], y: string[]): string[] => [...new Set([...x, ...y])];
  const gelesen = { ...b.gelesen };
  for (const [k, v] of Object.entries(a.gelesen)) gelesen[k] = Math.min(v, gelesen[k] ?? v);
  const notizen = { ...a.notizen };
  for (const [k, v] of Object.entries(b.notizen)) {
    const n = notizen[k];
    notizen[k] = !n || v.includes(n) ? v : n.includes(v) ? n : `${n}\n\n${v}`.slice(0, 5000);
  }
  const labore: Record<string, string[]> = {};
  for (const k of beide(Object.keys(a.labore), Object.keys(b.labore)))
    labore[k] = beide(a.labore[k] ?? [], b.labore[k] ?? []);
  return {
    version: 1,
    stationen: beide(a.stationen, b.stationen),
    gelesen,
    gemerkt: beide(a.gemerkt, b.gemerkt),
    notizen,
    labore,
    pfade: beide(a.pfade, b.pfade),
    einstellungen: a.einstellungen,
  };
}

interface FeldbuchStore extends FeldbuchDaten {
  besuche(station: string): void;
  lies(tech: string): void;
  merke(tech: string): void;
  notiere(tech: string, text: string): void;
  loese(labor: string, aufgabe: string): boolean;
  pfadFertig(id: string): void;
  stelle(e: Partial<Einstellungen>): void;
  ersetze(d: FeldbuchDaten): void;
}

const KEY = 'feldbuch';

export const useFeldbuch = create<FeldbuchStore>()((set, get) => ({
  ...(pruefeFeldbuch(typeof window === 'undefined' ? undefined : lesen(KEY)) ?? LEER),
  besuche: (station) => {
    if (!get().stationen.includes(station)) set((s) => ({ stationen: [...s.stationen, station] }));
  },
  lies: (tech) => {
    if (!get().gelesen[tech]) set((s) => ({ gelesen: { ...s.gelesen, [tech]: Date.now() } }));
  },
  merke: (tech) =>
    set((s) => ({
      gemerkt: s.gemerkt.includes(tech) ? s.gemerkt.filter((t) => t !== tech) : [...s.gemerkt, tech],
    })),
  notiere: (tech, text) =>
    set((s) => {
      const notizen = { ...s.notizen };
      if (text.trim()) notizen[tech] = text.slice(0, 5000);
      else delete notizen[tech];
      return { notizen };
    }),
  loese: (labor, aufgabe) => {
    const done = get().labore[labor] ?? [];
    if (done.includes(aufgabe)) return false;
    set((s) => ({ labore: { ...s.labore, [labor]: [...done, aufgabe] } }));
    return true;
  },
  pfadFertig: (id) => {
    if (!get().pfade.includes(id)) set((s) => ({ pfade: [...s.pfade, id] }));
  },
  stelle: (e) => set((s) => ({ einstellungen: { ...s.einstellungen, ...e } })),
  ersetze: (d) => set({ ...d }),
}));

export function auszug(s: FeldbuchDaten): FeldbuchDaten {
  const { version, stationen, gelesen, gemerkt, notizen, labore, pfade, einstellungen } = s;
  return { version, stationen, gelesen, gemerkt, notizen, labore, pfade, einstellungen };
}

if (typeof window !== 'undefined') {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = (): void => {
    clearTimeout(timer);
    timer = undefined;
    schreiben(KEY, auszug(useFeldbuch.getState()));
  };
  useFeldbuch.subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(flush, 250);
  });
  window.addEventListener('pagehide', () => timer && flush());
}
