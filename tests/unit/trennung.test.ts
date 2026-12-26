import { describe, expect, it } from 'vitest';
import { TRENNBARE, trennbar } from '../../src/content/trennung.ts';
import { FRAGMENT } from '../../src/duennschliff/shader.ts';
import { LABORE } from '../../src/labor/verzeichnis.ts';
import extra from '../../src/generated/de/extra.json' with { type: 'json' };
import kern from '../../src/generated/de/core.json' with { type: 'json' };

/** Alles, was irgendwo als Überschrift steht */
const TITEL = [
  ...kern.tech.map((t) => t.name),
  ...kern.epochen.flatMap((e) => [e.titel, e.name, e.kuerzel]),
  ...LABORE.map((l) => l.titel),
  ...extra.vergleiche.map((v) => v.titel),
  ...extra.pfade.map((p) => p.titel),
];
const WOERTER = new Set(TITEL.flatMap((t) => t.match(/\p{L}+/gu) ?? []));

describe('Trennstellen in Titeln', () => {
  it('gibt es für jedes lange Wort, damit Überschriften auch ohne Wörterbuch des Browsers passen', () => {
    const da = new Set(TRENNBARE);
    expect([...WOERTER].filter((w) => w.length >= 12 && !da.has(w))).toEqual([]);
  });
  it('stehen nur für Wörter, die es in einem Titel gibt', () => {
    expect(TRENNBARE.filter((w) => !WOERTER.has(w))).toEqual([]);
  });
  it('verändern den Text nicht und lassen höchstens fünfzehn Buchstaben zusammen', () => {
    for (const t of TITEL) {
      const g = trennbar(t);
      expect(g.replaceAll('\u00AD', '')).toBe(t);
      for (const teil of g.split(/[^\p{L}]+/u)) expect(teil.length, t).toBeLessThanOrEqual(15);
      expect(t.includes('\u00AD'), `${t}: Trennstellen gehören in trennung.ts`).toBe(false);
    }
  });
});

it('Der Dünnschliff rechnet Zufallszahlen auch auf Telefonen mit 32 Bit', () => {
  const kopf = FRAGMENT.slice(0, FRAGMENT.indexOf('uniform'));
  for (const typ of ['float', 'int', 'sampler2D']) expect(kopf).toContain(`precision highp ${typ};`);
});
