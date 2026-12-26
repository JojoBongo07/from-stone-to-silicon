import { alleTech, epochenIndex, tech } from '../content/data.ts';
import {
  CATEGORIES,
  EPOCHS,
  KINDS,
  REGIONS,
  type CategoryId,
  type EpochId,
  type KindId,
  type RegionId,
} from '../content/vocab.ts';
import type { TechCore } from '../content/types.ts';
import { sucheTech } from './suchraum.ts';

/** Gemeinsamer Filter von Archiv, Baum und Karte. Er steht vollständig in der Adresse. */
export interface Filter {
  q: string;
  epochen: EpochId[];
  kategorien: CategoryId[];
  regionen: RegionId[];
  arten: KindId[];
}
export const OHNE: Filter = { q: '', epochen: [], kategorien: [], regionen: [], arten: [] };

const liste = <T extends string>(roh: string | undefined, erlaubt: readonly T[]): T[] =>
  (roh ?? '').split('.').filter((x): x is T => (erlaubt as readonly string[]).includes(x));

export const filterAus = (p: Readonly<Record<string, string>>): Filter => ({
  q: p.q ?? '',
  epochen: liste(p.e, EPOCHS),
  kategorien: liste(p.k, CATEGORIES),
  regionen: liste(p.r, REGIONS),
  arten: liste(p.a, KINDS),
});
export const filterParams = (f: Filter): Record<string, string | undefined> => ({
  q: f.q || undefined,
  e: f.epochen.join('.') || undefined,
  k: f.kategorien.join('.') || undefined,
  r: f.regionen.join('.') || undefined,
  a: f.arten.join('.') || undefined,
});
export const istLeer = (f: Filter): boolean =>
  !f.q.trim() && !f.epochen.length && !f.kategorien.length && !f.regionen.length && !f.arten.length;

export const passt = (t: TechCore, f: Filter): boolean =>
  (!f.epochen.length || f.epochen.includes(t.epoche)) &&
  (!f.kategorien.length || f.kategorien.includes(t.kategorie)) &&
  (!f.regionen.length || t.regionen.some((r) => f.regionen.includes(r))) &&
  (!f.arten.length || f.arten.includes(t.art));

/** Treffer; bei einer Suche nach Güte, sonst zeitlich sortiert */
export function filtere(f: Filter): TechCore[] {
  const q = f.q.trim();
  const basis = q
    ? sucheTech(q, 500).map((id) => tech(id)!)
    : [...alleTech()].sort((a, b) => a.jahr - b.jahr || epochenIndex(a.epoche) - epochenIndex(b.epoche));
  return basis.filter((t) => passt(t, f));
}
export const umschalten = <T>(l: T[], x: T): T[] => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
