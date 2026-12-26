import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import {
  comparisonSchema,
  epochSchema,
  pathSchema,
  sourceSchema,
  techSchema,
  vocabSchema,
} from '../src/content/schema.ts';
import type { Comparison, Epoch, Path, Source, Tech, Vocab } from '../src/content/schema.ts';
import { EPOCHS } from '../src/content/vocab.ts';

export const ROOT = new URL('..', import.meta.url).pathname;
export const CONTENT = join(ROOT, 'content');

export interface Content {
  epochen: Epoch[];
  vokabular: Vocab;
  tech: Tech[];
  quellen: Source[];
  vergleiche: Comparison[];
  pfade: Path[];
}

export class ContentError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`${problems.length} Problem(e) in den Inhalten:\n- ${problems.join('\n- ')}`);
    this.problems = problems;
  }
}

function yamlFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => join(dir, f));
}

function load(file: string): unknown {
  try {
    return parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new ContentError([`${file.replace(ROOT, '')}: ${(e as Error).message}`]);
  }
}

function parseList<T>(file: string, schema: z.ZodType<T>, problems: string[]): T[] {
  const raw = load(file);
  const short = file.replace(ROOT, '');
  if (!Array.isArray(raw)) {
    problems.push(`${short}: Liste erwartet`);
    return [];
  }
  const out: T[] = [];
  raw.forEach((item, i) => {
    const res = schema.safeParse(item);
    const label = (item as { id?: string } | null)?.id ?? `#${i + 1}`;
    if (res.success) out.push(res.data);
    else
      for (const issue of res.error.issues)
        problems.push(`${short} › ${label} › ${issue.path.join('.')}: ${issue.message}`);
  });
  return out;
}

/**
 * Entfernt Verweise auf (noch) nicht vorhandene Einträge. Nur für den Entwurfsmodus
 * (`npm run content -- --entwurf`), damit während der Redaktion gearbeitet werden kann.
 */
export function dropDangling(c: Content): string[] {
  const ids = new Set(c.tech.map((t) => t.id));
  const dropped: string[] = [];
  const keep = (where: string, id: string): boolean => {
    if (ids.has(id)) return true;
    dropped.push(`${where} → ${id}`);
    return false;
  };
  for (const t of c.tech) t.links = t.links.filter((l) => keep(t.id, l.von));
  c.vergleiche = c.vergleiche.filter(
    (v) => keep(`Vergleich ${v.id}`, v.a.tech) && keep(`Vergleich ${v.id}`, v.b.tech),
  );
  for (const e of c.epochen) {
    e.fundstuecke = e.fundstuecke.filter((f) => keep(`Epoche ${e.id}`, f.tech));
    if (e.vergleich && !c.vergleiche.some((v) => v.id === e.vergleich)) delete e.vergleich;
  }
  for (const w of c.pfade) w.schritte = w.schritte.filter((s) => keep(`Pfad ${w.id}`, s.tech));
  return dropped;
}

/** Liest und validiert alle Inhalte. Wirft ContentError mit sämtlichen Fundstellen. */
export function loadContent(entwurf = false): Content {
  const problems: string[] = [];
  const epochen = parseList(join(CONTENT, 'epochen.yaml'), epochSchema, problems);
  const vocabRes = vocabSchema.safeParse(load(join(CONTENT, 'vokabular.yaml')));
  if (!vocabRes.success)
    for (const i of vocabRes.error.issues)
      problems.push(`vokabular.yaml › ${i.path.join('.')}: ${i.message}`);
  const tech = yamlFiles(join(CONTENT, 'tech')).flatMap((f) => parseList(f, techSchema, problems)) as Tech[];
  const quellen = yamlFiles(join(CONTENT, 'quellen')).flatMap((f) => parseList(f, sourceSchema, problems));
  const vergleiche = parseList(join(CONTENT, 'vergleiche.yaml'), comparisonSchema, problems);
  const pfade = parseList(join(CONTENT, 'pfade.yaml'), pathSchema, problems);
  if (problems.length) throw new ContentError(problems);

  const content: Content = { epochen, vokabular: vocabRes.data!, tech, quellen, vergleiche, pfade };
  if (entwurf) {
    const dropped = dropDangling(content);
    if (dropped.length)
      console.warn(`Entwurf: ${dropped.length} Verweise auf fehlende Einträge übersprungen`);
  }
  const refs = checkReferences(content);
  if (refs.length) throw new ContentError(refs);
  return content;
}

/** Prüft Querverweise, zeitliche Ordnung und Zyklenfreiheit. */
export function checkReferences(c: Content): string[] {
  const p: string[] = [];
  const ids = new Map<string, Tech>();
  for (const t of c.tech) {
    if (ids.has(t.id)) p.push(`Doppelte Technologie-ID: ${t.id}`);
    ids.set(t.id, t);
  }
  const src = new Set<string>();
  for (const s of c.quellen) {
    if (src.has(s.id)) p.push(`Doppelte Quellen-ID: ${s.id}`);
    src.add(s.id);
    if (!s.doi && !s.url && !s.isbn) p.push(`Quelle ${s.id}: DOI, URL oder ISBN erforderlich`);
  }
  for (const e of EPOCHS) if (!c.epochen.some((x) => x.id === e)) p.push(`Epoche fehlt: ${e}`);

  for (const t of c.tech) {
    for (const q of t.quellen) if (!src.has(q)) p.push(`${t.id}: unbekannte Quelle ${q}`);
    const seen = new Set<string>();
    for (const l of t.links) {
      const von = ids.get(l.von);
      if (!von) {
        p.push(`${t.id}: Verbindung zu unbekanntem Eintrag ${l.von}`);
        continue;
      }
      if (l.von === t.id) p.push(`${t.id}: verweist auf sich selbst`);
      if (seen.has(l.von)) p.push(`${t.id}: doppelte Verbindung zu ${l.von}`);
      seen.add(l.von);
      if (l.typ !== 'parallel' && von.jahr > t.jahr)
        p.push(`${t.id} (${t.jahr}): Voraussetzung ${l.von} (${von.jahr}) ist jünger`);
      // Der Baum ordnet Epochen von links nach rechts; Kanten dürfen nicht zurücklaufen
      if (l.typ !== 'parallel' && EPOCHS.indexOf(von.epoche) > EPOCHS.indexOf(t.epoche))
        p.push(`${t.id} (${t.epoche}): Voraussetzung ${l.von} liegt in der späteren Epoche ${von.epoche}`);
    }
    t.stationen.forEach((s, i) => {
      if (s.region !== 'weltraum' && (s.lat === undefined || s.lon === undefined))
        p.push(`${t.id}: Station „${s.ort}“ ohne Koordinaten`);
      if (i > 0 && s.jahr < t.stationen[i - 1]!.jahr)
        p.push(`${t.id}: Stationen nicht zeitlich sortiert (${s.ort})`);
      if (s.bis !== undefined && s.bis < s.jahr) p.push(`${t.id}: Station ${s.ort} endet vor ihrem Beginn`);
    });
  }
  for (const e of c.epochen) {
    for (const f of e.fundstuecke)
      if (!ids.has(f.tech)) p.push(`Epoche ${e.id}: unbekanntes Fundstück ${f.tech}`);
    if (e.vergleich && !c.vergleiche.some((v) => v.id === e.vergleich))
      p.push(`Epoche ${e.id}: unbekannter Vergleich ${e.vergleich}`);
  }
  for (const v of c.vergleiche) {
    for (const s of [v.a, v.b])
      if (!ids.has(s.tech)) p.push(`Vergleich ${v.id}: unbekannter Eintrag ${s.tech}`);
    for (const q of v.quellen) if (!src.has(q)) p.push(`Vergleich ${v.id}: unbekannte Quelle ${q}`);
  }
  for (const w of c.pfade)
    for (const s of w.schritte) if (!ids.has(s.tech)) p.push(`Pfad ${w.id}: unbekannter Eintrag ${s.tech}`);

  p.push(...findCycles(c.tech));
  return p;
}

function findCycles(tech: Tech[]): string[] {
  const parents = new Map(
    tech.map((t) => [t.id, t.links.filter((l) => l.typ !== 'parallel').map((l) => l.von)]),
  );
  const state = new Map<string, 1 | 2>();
  const out: string[] = [];
  const visit = (id: string, stack: string[]): void => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) {
      out.push(`Zyklus: ${[...stack.slice(stack.indexOf(id)), id].join(' → ')}`);
      return;
    }
    state.set(id, 1);
    for (const v of parents.get(id) ?? []) visit(v, [...stack, id]);
    state.set(id, 2);
  };
  for (const t of tech) visit(t.id, []);
  return out;
}
