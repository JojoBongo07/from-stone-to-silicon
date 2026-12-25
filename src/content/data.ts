import { useEffect, useState } from 'react';
import { TechGraph } from '../core/graph.ts';
import { zeitfarbe, type Zeitfarbe } from '../design/interferenz.ts';
import type { Article, CoreData, Epoch, ExtraData, MapPoint, Source, TechCore, Vocab } from './types.ts';
import type { CategoryId, EpochId, KindId, LinkType, RegionId } from './vocab.ts';

/** Zugriff auf die gebauten Inhalte. Der Kern wird vor dem ersten Rendern geladen, alles andere bei Bedarf. */

type Json<T> = { default: T };
const kerne = import.meta.glob<Json<CoreData>>('../generated/*/core.json');
const artikelDateien = import.meta.glob<Json<Record<string, Article>>>('../generated/*/artikel-*.json');
const punkteDateien = import.meta.glob<Json<MapPoint[]>>('../generated/*/punkte.json');
const quellenDateien = import.meta.glob<Json<Source[]>>('../generated/*/quellen.json');
const sucheDateien = import.meta.glob<Json<Record<string, string>>>('../generated/*/suche.json');
const extraDateien = import.meta.glob<Json<ExtraData>>('../generated/*/extra.json');

let sprache = 'de';
let kern: CoreData | undefined;
let g: TechGraph | undefined;
let epochMap = new Map<EpochId, Epoch>();
let farben = new Map<EpochId, Zeitfarbe>();

export const INHALTSSPRACHEN = Object.keys(kerne).map((p) => p.split('/').at(-2)!);

export async function ladeKern(lang = 'de'): Promise<void> {
  const loader = kerne[`../generated/${lang}/core.json`] ?? kerne['../generated/de/core.json'];
  if (!loader) throw new Error('Inhalte fehlen. Bitte zuerst „npm run content“ ausführen.');
  kern = (await loader()).default;
  sprache = kern.sprache;
  g = new TechGraph(kern.tech, kern.kanten);
  epochMap = new Map(kern.epochen.map((e) => [e.id, e]));
  farben = new Map(kern.epochen.map((e) => [e.id, zeitfarbe(e.gamma)]));
}

function k(): CoreData {
  if (!kern) throw new Error('Inhalte sind noch nicht geladen');
  return kern;
}

export const epochen = (): Epoch[] => k().epochen;
export const epoche = (id: EpochId): Epoch => epochMap.get(id)!;
export const epochenIndex = (id: EpochId): number => k().epochen.findIndex((e) => e.id === id);
export const alleTech = (): TechCore[] => k().tech;
export const tech = (id: string): TechCore | undefined => g?.get(id);
export const graph = (): TechGraph => g!;
export const vokabular = (): Vocab => k().vokabular;
export const epochenfarbe = (id: EpochId): Zeitfarbe => farben.get(id) ?? { roh: '#888888', flint: '#aaaaaa', kreide: '#555555' };

export const kategorieName = (id: CategoryId): string => k().vokabular.kategorien[id].name;
export const regionName = (id: RegionId): string => k().vokabular.regionen[id].name;
export const artName = (id: KindId): string => k().vokabular.arten[id].name;
export const beziehungName = (id: LinkType): string => k().vokabular.beziehungen[id].name;

const cache = new Map<string, Promise<unknown>>();
function einmal<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key) as Promise<T> | undefined;
  if (hit) return hit;
  const p = load();
  cache.set(key, p);
  // Fehlgeschlagene Ladevorgänge nicht festhalten, damit ein neuer Versuch möglich ist
  p.catch(() => cache.delete(key));
  return p;
}
async function aus<T>(dateien: Record<string, () => Promise<Json<T>>>, name: string): Promise<T> {
  const loader = dateien[`../generated/${sprache}/${name}`];
  if (!loader) throw new Error(`Datei fehlt: ${name}`);
  return (await loader()).default;
}

export const ladeArtikelpaket = (e: EpochId): Promise<Record<string, Article>> =>
  einmal(`artikel-${e}`, () => aus(artikelDateien, `artikel-${e}.json`));
export async function ladeArtikel(id: string): Promise<Article> {
  const t = tech(id);
  if (!t) throw new Error(`Unbekannter Eintrag: ${id}`);
  const paket = await ladeArtikelpaket(t.epoche);
  const a = paket[id];
  if (!a) throw new Error(`Artikel fehlt: ${id}`);
  return a;
}
export const ladePunkte = (): Promise<MapPoint[]> => einmal('punkte', () => aus(punkteDateien, 'punkte.json'));
export const ladeQuellen = (): Promise<Source[]> => einmal('quellen', () => aus(quellenDateien, 'quellen.json'));
export const ladeExtra = (): Promise<ExtraData> => einmal('extra', () => aus(extraDateien, 'extra.json'));

export const ladeSuchwoerter = (): Promise<Record<string, string>> => einmal('suche', () => aus(sucheDateien, 'suche.json'));

export type Zustand<T> = { daten?: T; fehler?: Error; laedt: boolean };

/** Lädt asynchrone Daten; `key` bestimmt, wann neu geladen wird. */
export function useLaden<T>(key: string, load: () => Promise<T>): Zustand<T> & { nochmal: () => void } {
  const [versuch, setVersuch] = useState(0);
  const [z, setZ] = useState<{ key: string; daten?: T; fehler?: Error }>({ key: '' });
  useEffect(() => {
    let aktiv = true;
    load().then(
      (daten) => aktiv && setZ({ key, daten }),
      (e: unknown) => aktiv && setZ({ key, fehler: e instanceof Error ? e : new Error(String(e)) }),
    );
    return () => {
      aktiv = false;
    };
    // `load` darf eine Inline-Funktion sein; maßgeblich ist der Schlüssel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, versuch]);
  const aktuell = z.key === key;
  return {
    daten: aktuell ? z.daten : undefined,
    fehler: aktuell ? z.fehler : undefined,
    laedt: !aktuell,
    nochmal: () => {
      setZ({ key: '' });
      setVersuch((v) => v + 1);
    },
  };
}
