import { pruefe, sichere, taeler, holeTal, PLAETZE, type Spielstand } from '../tal/speicher.ts';
import { LEER, auszug, pruefeFeldbuch, useFeldbuch, vereine, type FeldbuchDaten } from './feldbuch.ts';

/** Eine Datei mit allem, was diese Anwendung über jemanden weiß: Feldbuch und Täler */
export interface Sicherung {
  art: 'feldbuch';
  version: 1;
  zeit: number;
  feldbuch: FeldbuchDaten;
  taeler: Spielstand[];
}

export const packe = (jetzt = Date.now()): Sicherung => ({
  art: 'feldbuch',
  version: 1,
  zeit: jetzt,
  feldbuch: auszug(useFeldbuch.getState()),
  taeler: taeler().flatMap((t) => holeTal(t.id) ?? []),
});

export function liesSicherung(text: string): Sicherung | null {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof roh !== 'object' || roh === null) return null;
  const r = roh as Record<string, unknown>;
  if (r.art !== 'feldbuch' || r.version !== 1) return null;
  const feldbuch = pruefeFeldbuch(r.feldbuch);
  if (!feldbuch) return null;
  return {
    art: 'feldbuch',
    version: 1,
    zeit: typeof r.zeit === 'number' && Number.isFinite(r.zeit) ? r.zeit : 0,
    feldbuch,
    taeler: Array.isArray(r.taeler) ? r.taeler.slice(0, PLAETZE).flatMap((t) => pruefe(t) ?? []) : [],
  };
}

/** Übernimmt eine Sicherung und meldet, wie viele Täler keinen Platz mehr fanden */
export function spieleEin(s: Sicherung, art: 'vereinen' | 'ersetzen'): { ohnePlatz: number } {
  const f = useFeldbuch.getState();
  f.ersetze(art === 'ersetzen' ? s.feldbuch : vereine(auszug(f), s.feldbuch));
  let ohnePlatz = 0;
  for (const t of s.taeler) {
    const da = taeler(),
      alt = da.find((x) => x.id === t.id);
    if (alt && alt.zeit >= t.zeit) continue;
    if (!alt && da.length >= PLAETZE) ohnePlatz++;
    else sichere(t);
  }
  return { ohnePlatz };
}

/** Fortschritt löschen, Einstellungen behalten */
export const leere = (): void => {
  const f = useFeldbuch.getState();
  f.ersetze({ ...LEER, einstellungen: f.einstellungen });
};
