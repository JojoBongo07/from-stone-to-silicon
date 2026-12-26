/**
 * Übersetzt die redaktionellen YAML-Dateien in kompakte JSON-Pakete:
 *   core.json            Epochen, Vokabular, Index aller Technologien, Kanten (sofort geladen)
 *   artikel-<epoche>.json  Volltexte (bei Bedarf)
 *   punkte.json          Kartenpunkte (bei Bedarf)
 *   quellen.json, extra.json
 *
 * Weitere Sprachen: content/sprachen/<kürzel>/ mit gleicher Struktur, aber nur den
 * übersetzten Feldern. Fehlendes fällt auf Deutsch zurück.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { CONTENT, ContentError, ROOT, loadContent } from './lib-content.ts';
import type { Content } from './lib-content.ts';
import type { Article, Beleg, CoreData, Edge, ExtraData, MapPoint, TechCore } from '../src/content/types.ts';
import type { RegionId } from '../src/content/vocab.ts';

const OUT = join(ROOT, 'src/generated');

/** Tiefes Zusammenführen: Listen von Objekten mit `id` werden über die ID zugeordnet, sonst über die Position. */
export function overlay<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base)) {
    if (!Array.isArray(over)) return base;
    const byId = new Map(
      over
        .filter((o): o is { id: string } => typeof o === 'object' && o !== null && 'id' in o)
        .map((o) => [o.id, o]),
    );
    return base.map((b, i) => {
      const key = typeof b === 'object' && b !== null && 'id' in b ? (b as { id: string }).id : undefined;
      return overlay(b, key !== undefined ? byId.get(key) : over[i]);
    }) as T;
  }
  if (typeof base === 'object' && base !== null) {
    if (typeof over !== 'object') return base;
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(over)) if (k in out) out[k] = overlay(out[k], v);
    return out as T;
  }
  return over as T;
}

function localized(content: Content, lang: string): Content {
  const dir = join(CONTENT, 'sprachen', lang);
  const read = (f: string): unknown =>
    existsSync(join(dir, f)) ? parse(readFileSync(join(dir, f), 'utf8')) : undefined;
  const techOver = existsSync(join(dir, 'tech'))
    ? readdirSync(join(dir, 'tech'))
        .filter((f) => f.endsWith('.yaml'))
        .flatMap((f) => (read(join('tech', f)) as unknown[]) ?? [])
    : [];
  return {
    ...content,
    epochen: overlay(content.epochen, read('epochen.yaml')),
    vokabular: overlay(content.vokabular, read('vokabular.yaml')),
    tech: overlay(content.tech, techOver),
    vergleiche: overlay(content.vergleiche, read('vergleiche.yaml')),
    pfade: overlay(content.pfade, read('pfade.yaml')),
  };
}

/** „67 800“ → schmales geschütztes Leerzeichen, „5 km“ → geschütztes Leerzeichen. */
export function mikrotypografie(s: string): string {
  return s
    .replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202f')
    .replace(
      /(\d) (?=(?:km|cm|mm|kg|g|t|m|W|V|nm|Grad|Meter|Kilometer|Zentimeter|Millimeter|Kilogramm|Gramm|Tonnen|Prozent|Mio\.|v\. Chr\.|n\. Chr\.)(?![a-zäöüß]))/g,
      '$1\u00a0',
    )
    .replace(/\b(v|n)\. Chr\./g, '$1.\u00a0Chr.');
}

function emit(content: Content, lang: string): void {
  const dir = join(OUT, lang);
  mkdirSync(dir, { recursive: true });
  const write = (name: string, data: unknown): void =>
    writeFileSync(
      join(dir, name),
      JSON.stringify(data, (k, v: unknown) =>
        typeof v === 'string' && !/^(doi|url|isbn|id)$/.test(k) ? mikrotypografie(v) : v,
      ),
    );

  const tech: TechCore[] = content.tech
    .map((t) => ({
      id: t.id,
      name: t.name,
      auch: t.auch,
      kurz: t.kurz,
      epoche: t.epoche,
      kategorie: t.kategorie,
      art: t.art,
      gewicht: t.gewicht,
      jahr: t.jahr,
      bis: t.bis,
      genauigkeit: t.genauigkeit,
      umstritten: t.umstritten,
      regionen: [...new Set(t.stationen.map((s) => s.region))] as RegionId[],
      personen: t.personen.map((p) => p.name),
      labor: t.labor,
    }))
    .sort((a, b) => a.jahr - b.jahr || a.id.localeCompare(b.id));

  const kanten: Edge[] = content.tech.flatMap((t) =>
    t.links.map((l) => ({ a: l.von, b: t.id, typ: l.typ, text: l.text })),
  );
  const core: CoreData = {
    sprache: lang,
    epochen: content.epochen,
    tech,
    kanten,
    vokabular: content.vokabular,
  };
  write('core.json', core);

  for (const e of content.epochen) {
    const articles: Record<string, Article> = {};
    for (const t of content.tech)
      if (t.epoche === e.id)
        articles[t.id] = {
          id: t.id,
          personen: t.personen,
          materialien: t.materialien,
          problem: t.problem,
          funktion: t.funktion,
          herstellung: t.herstellung,
          wirkung: t.wirkung,
          besonders: t.besonders,
          debatte: t.debatte,
          stationen: t.stationen,
          quellen: t.quellen,
        };
    write(`artikel-${e.id}.json`, articles);
  }

  const punkte: MapPoint[] = content.tech.flatMap((t) =>
    t.stationen
      .filter((s) => s.lat !== undefined && s.lon !== undefined)
      .map((s) => ({
        tech: t.id,
        jahr: s.jahr,
        art: s.art,
        region: s.region,
        ort: s.ort,
        lat: s.lat!,
        lon: s.lon!,
        text: s.text,
        umstritten: s.umstritten,
      })),
  );
  write(
    'punkte.json',
    punkte.sort((a, b) => a.jahr - b.jahr),
  );
  // Zusatzwörter für die Suche: Orte, Stoffe, Beteiligte. Wird erst beim Öffnen der Suche geladen.
  const suche: Record<string, string> = {};
  for (const t of content.tech)
    suche[t.id] = [
      ...t.stationen.map((s) => s.ort),
      ...t.materialien,
      ...t.personen.map((p) => p.name),
      t.problem,
    ].join(' ');
  write('suche.json', suche);

  const extra: ExtraData = { vergleiche: content.vergleiche, pfade: content.pfade };
  write('extra.json', extra);
  const fuer = nutzung(content);
  const pruefung = join(ROOT, 'docs/quellenpruefung.json');
  const geprueft = existsSync(pruefung)
    ? (JSON.parse(readFileSync(pruefung, 'utf8')) as Record<string, { ok: boolean }>)
    : {};
  write(
    'quellen.json',
    content.quellen.map((q): Beleg => ({
      ...q,
      fuer: fuer.get(q.id) ?? [],
      geprueft: geprueft[q.id]?.ok || undefined,
    })),
  );
}

/** Wofür eine Quelle steht: Einträge, Vergleiche, dazu Experimente und Ereignisse, deren Texte im Code liegen */
function nutzung(content: Content): Map<string, string[]> {
  const m = new Map<string, string[]>();
  const nimm = (q: string, wer: string): void => {
    const l = m.get(q) ?? [];
    if (!l.includes(wer)) m.set(q, [...l, wer]);
  };
  for (const t of content.tech) for (const q of t.quellen) nimm(q, t.id);
  for (const v of content.vergleiche) for (const q of v.quellen) nimm(q, `vergleich:${v.id}`);
  const imCode = (datei: string, wer: string): void => {
    for (const [, l] of readFileSync(datei, 'utf8').matchAll(/quellen: \[([^\]]*)\]/gi))
      for (const [, q] of l!.matchAll(/'([^']+)'/g)) nimm(q!, wer);
  };
  const versuche = join(ROOT, 'src/labor/versuche');
  for (const f of readdirSync(versuche))
    if (f.endsWith('.tsx')) imCode(join(versuche, f), `labor:${f.slice(0, -4)}`);
  for (const f of ['ereignisse', 'bedienung']) imCode(join(ROOT, `src/tal/texte/${f}.de.ts`), 'tal');
  return m;
}

try {
  const content = loadContent(process.argv.includes('--entwurf'));
  rmSync(OUT, { recursive: true, force: true });
  emit(content, 'de');
  const langDir = join(CONTENT, 'sprachen');
  const langs = existsSync(langDir) ? readdirSync(langDir) : [];
  for (const l of langs) emit(localized(content, l), l);
  const used = nutzung(content);
  const fehlt = [...used].filter(([q]) => !content.quellen.some((x) => x.id === q));
  if (fehlt.length)
    throw new ContentError(fehlt.map(([q, wer]) => `Quelle „${q}“ fehlt, gebraucht von ${wer.join(', ')}`));
  const unused = content.quellen.filter((q) => !used.has(q.id)).map((q) => q.id);
  console.log(
    `Inhalte: ${content.tech.length} Technologien, ${content.tech.reduce((n, t) => n + t.links.length, 0)} Verbindungen, ` +
      `${content.tech.reduce((n, t) => n + t.stationen.length, 0)} Stationen, ${content.quellen.length} Quellen` +
      (langs.length ? `, Sprachen: de, ${langs.join(', ')}` : ''),
  );
  if (unused.length) console.warn(`Ungenutzte Quellen: ${unused.join(', ')}`);
} catch (e) {
  if (e instanceof ContentError) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}
