import { alleTech, epochen, kategorieName, ladeSuchwoerter, regionName } from '../content/data.ts';
import { LABORE } from '../labor/verzeichnis.ts';
import { SearchIndex, type SearchDoc } from './search.ts';

/** Gemeinsamer Suchraum für Kopfzeile, Baum und Archiv. */
let index: SearchIndex | undefined;
let erweitert = false;

function dokumente(zusatz: Record<string, string>): SearchDoc[] {
  return alleTech().map((t) => ({
    id: t.id,
    boost: t.gewicht / 3,
    fields: [
      { text: t.name, weight: 10 },
      { text: t.auch.join(' '), weight: 7 },
      { text: t.personen.join(' '), weight: 7 },
      { text: `${kategorieName(t.kategorie)} ${t.regionen.map(regionName).join(' ')}`, weight: 3 },
      { text: t.kurz, weight: 3 },
      { text: zusatz[t.id] ?? '', weight: 2.5 },
    ],
  }));
}

/** Lädt Orte, Stoffe und Problembeschreibungen nach. */
export async function ladeSuchraum(): Promise<void> {
  if (erweitert) return;
  const zusatz = await ladeSuchwoerter();
  index = new SearchIndex(dokumente(zusatz));
  erweitert = true;
}

export function sucheTech(q: string, limit = 40): string[] {
  index ??= new SearchIndex(dokumente({}));
  return index.search(q, limit).map((r) => r.id);
}

let rest: SearchIndex | undefined;
/** Stationen und Experimente; Kennungen tragen ein Präfix. */
export function sucheOrte(q: string): { stationen: string[]; labore: string[] } {
  rest ??= new SearchIndex([
    ...epochen().map((e) => ({
      id: `s:${e.id}`,
      fields: [
        { text: e.titel, weight: 10 },
        { text: `${e.name} ${e.ort}`, weight: 8 },
        { text: e.kurz, weight: 2 },
      ],
    })),
    ...LABORE.map((l) => ({
      id: `l:${l.id}`,
      fields: [
        { text: l.titel, weight: 10 },
        { text: l.frage, weight: 4 },
      ],
    })),
  ]);
  const r = rest.search(q, 12).map((x) => x.id);
  return {
    stationen: r.filter((i) => i.startsWith('s:')).map((i) => i.slice(2)),
    labore: r.filter((i) => i.startsWith('l:')).map((i) => i.slice(2)),
  };
}
