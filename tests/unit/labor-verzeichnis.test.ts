import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { GRUPPEN, LABORE } from '../../src/labor/verzeichnis.ts';

const lies = (ordner: string): { id: string; labor?: string }[] =>
  readdirSync(ordner).flatMap(
    (d) => parse(readFileSync(`${ordner}/${d}`, 'utf8')) as { id: string; labor?: string }[],
  );
const tech = lies('content/tech'),
  quellen = new Set(lies('content/quellen').map((q) => q.id));
const ids = new Set(tech.map((t) => t.id));

/** Texte stehen in den Experimenten selbst; hier wird nur der Quelltext gelesen, ohne WebGL zu starten. */
const quelltext = (id: string): string => readFileSync(`src/labor/versuche/${id}.tsx`, 'utf8');

describe('Verzeichnis der Werkstatt', () => {
  it('hat eindeutige Kennungen', () => {
    expect(new Set(LABORE.map((l) => l.id)).size).toBe(LABORE.length);
  });
  it('steht in der Reihenfolge der Übersicht, damit „Nächstes Experiment“ ihr folgt', () => {
    const rang = Object.keys(GRUPPEN);
    const folge = LABORE.map((l) => rang.indexOf(l.gruppe));
    expect(folge).toEqual([...folge].sort((a, b) => a - b));
  });
  it.each(LABORE.map((l) => [l.id, l] as const))(
    '%s verweist auf vorhandene Einträge, Quellen und Aufgaben',
    (id, l) => {
      for (const t of l.tech) expect(ids, `${id}: Eintrag ${t}`).toContain(t);
      const q = quelltext(id);
      const liste = /quellen:\s*\[([^\]]*)\]/.exec(q)?.[1] ?? '';
      const qs = [...liste.matchAll(/'([^']+)'/g)].map((m) => m[1]!);
      expect(qs.length, `${id}: Quellen`).toBeGreaterThan(0);
      for (const x of qs) expect(quellen, `${id}: Quelle ${x}`).toContain(x);
      for (const a of l.aufgaben) {
        expect(q, `${id}: Text der Aufgabe ${a}`).toMatch(new RegExp(`\\n\\s+'?${a}'?:`));
        expect(q, `${id}: Lösung der Aufgabe ${a}`).toMatch(new RegExp(`loese\\((?:'${a}'|[^)]*)\\)`));
      }
    },
  );
  it('kennt jedes Experiment, auf das ein Eintrag verweist', () => {
    const da = new Set(LABORE.map((l) => l.id));
    const fehlt = [...new Set(tech.map((t) => t.labor).filter((x): x is string => !!x && !da.has(x)))];
    if (process.env.LABOR_VOLLSTAENDIG) expect(fehlt).toEqual([]);
    else if (fehlt.length) console.info('Noch ohne Experiment:', fehlt.join(', '));
  });
});
