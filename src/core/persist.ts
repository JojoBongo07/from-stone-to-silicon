/**
 * Lokale Speicherung mit Rückfallebene. In gesperrten Umgebungen (privater Modus,
 * eingebettete Vorschau, Datei-URL) bleibt die Anwendung benutzbar; Daten liegen dann
 * nur im Arbeitsspeicher und `dauerhaft()` liefert false.
 */
const PREFIX = 'stein-silizium:';
const memory = new Map<string, string>();
let store: Storage | null | undefined;

function storage(): Storage | null {
  if (store !== undefined) return store;
  try {
    const s = window.localStorage;
    const probe = PREFIX + 'probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    store = s;
  } catch {
    store = null;
  }
  return store;
}

export const dauerhaft = (): boolean => storage() !== null;

type FailListener = (reason: 'voll' | 'gesperrt') => void;
let onFail: FailListener | null = null;
export const beiSpeicherfehler = (l: FailListener): void => {
  onFail = l;
};

let onChange: ((key: string) => void) | null = null;
/** Meldet jeden Eintrag, der geschrieben oder gelöscht wurde */
export const beiAenderung = (l: ((key: string) => void) | null): void => {
  onChange = l;
};

export const roh = (key: string): string | undefined =>
  storage()?.getItem(PREFIX + key) ?? memory.get(key) ?? undefined;

export function lesen<T>(key: string): T | undefined {
  const raw = roh(key);
  if (raw == null) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

export function schreiben(key: string, value: unknown): boolean {
  const gut = lege(key, JSON.stringify(value));
  onChange?.(key);
  return gut;
}
function lege(key: string, raw: string): boolean {
  const s = storage();
  if (!s) {
    memory.set(key, raw);
    return false;
  }
  try {
    s.setItem(PREFIX + key, raw);
    return true;
  } catch {
    memory.set(key, raw);
    onFail?.('voll');
    return false;
  }
}

export function loeschen(key: string): void {
  memory.delete(key);
  storage()?.removeItem(PREFIX + key);
  onChange?.(key);
}
