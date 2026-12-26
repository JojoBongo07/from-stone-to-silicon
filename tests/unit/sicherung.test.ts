// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LEER, auszug, useFeldbuch, vereine, type FeldbuchDaten } from '../../src/core/feldbuch.ts';
import { leere, liesSicherung, packe, spieleEin } from '../../src/core/sicherung.ts';
import { ANFANG, vorschlaege } from '../../src/core/vorschlag.ts';
import { neuesTal, taeler } from '../../src/tal/speicher.ts';
import type { CoreData } from '../../src/content/types.ts';

const kern = JSON.parse(readFileSync('src/generated/de/core.json', 'utf8')) as CoreData;
const buch = (x: Partial<FeldbuchDaten>): FeldbuchDaten => ({ ...LEER, ...x });

describe('Feldbuch vereinen', () => {
  it('verliert nichts und behält die frühere Lesezeit', () => {
    const a = buch({
      gelesen: { rad: 200 },
      gemerkt: ['rad'],
      notizen: { rad: 'kurz' },
      labore: { axt: ['a'] },
      stationen: ['schlag'],
    });
    const b = buch({
      gelesen: { rad: 100, papier: 5 },
      gemerkt: ['papier', 'rad'],
      notizen: { rad: 'anders', papier: 'neu' },
      labore: { axt: ['a', 'b'] },
      stationen: ['feuer'],
    });
    const v = vereine(a, b);
    expect(v.gelesen).toEqual({ rad: 100, papier: 5 });
    expect(v.gemerkt).toEqual(['rad', 'papier']);
    expect(v.notizen).toEqual({ rad: 'kurz\n\nanders', papier: 'neu' });
    expect(v.labore.axt).toEqual(['a', 'b']);
    expect(v.stationen).toEqual(['schlag', 'feuer']);
    // Noch einmal dasselbe einlesen ändert nichts
    expect(vereine(v, b)).toEqual(v);
  });
});

describe('Sicherung', () => {
  beforeEach(() => {
    localStorage.clear();
    useFeldbuch.getState().ersetze(LEER);
  });
  it('enthält Feldbuch und Täler und lässt sich wieder einspielen', () => {
    useFeldbuch.getState().lies('rad');
    useFeldbuch.getState().notiere('rad', 'Töpferscheibe zuerst?');
    neuesTal('aue', 1000);
    const text = JSON.stringify(packe());
    localStorage.clear();
    leere();
    expect(useFeldbuch.getState().gelesen).toEqual({});
    const s = liesSicherung(text)!;
    expect(s.taeler).toHaveLength(1);
    expect(spieleEin(s, 'vereinen')).toEqual({ ohnePlatz: 0 });
    expect(useFeldbuch.getState().notizen.rad).toBe('Töpferscheibe zuerst?');
    expect(taeler()).toHaveLength(1);
  });
  it('überschreibt kein jüngeres Tal und zählt Täler ohne Platz', () => {
    const alt = neuesTal('aue', 1000),
      s = packe();
    for (let i = 0; i < 7; i++) neuesTal('kueste', 2000 + i);
    s.taeler = [
      { ...alt, zeit: 500 },
      { ...alt, id: 'fremd-1' },
    ];
    expect(spieleEin(s, 'vereinen')).toEqual({ ohnePlatz: 1 });
    expect(taeler().find((t) => t.id === alt.id)!.zeit).toBe(1000);
  });
  it('weist Fremdes ab', () => {
    for (const x of [
      '',
      '{',
      '[]',
      'null',
      '{"art":"tal"}',
      '{"art":"feldbuch","version":2}',
      '{"art":"feldbuch","version":1,"feldbuch":{}}',
    ])
      expect(liesSicherung(x)).toBeNull();
    const s = liesSicherung(
      '{"art":"feldbuch","version":1,"feldbuch":{"version":1,"gemerkt":[1,"rad"]},"taeler":[{"böse":true}]}',
    )!;
    expect(s.feldbuch.gemerkt).toEqual(['rad']);
    expect(s.taeler).toEqual([]);
  });
  it('behält beim Leeren die Einstellungen', () => {
    useFeldbuch.getState().stelle({ schrift: 'gross' });
    useFeldbuch.getState().merke('rad');
    leere();
    expect(auszug(useFeldbuch.getState())).toEqual({
      ...LEER,
      einstellungen: { ...LEER.einstellungen, schrift: 'gross' },
    });
  });
});

describe('Vorschläge', () => {
  it('beginnen mit guten Einstiegen', () => {
    expect(ANFANG.every((id) => kern.tech.some((t) => t.id === id))).toBe(true);
    expect(vorschlaege(kern.tech, kern.kanten, new Set()).map((v) => v.id)).toEqual(ANFANG.slice(0, 3));
  });
  it('schließen an Gelesenes an und nennen den Grund', () => {
    const g = new Set(['toepferofen', 'kupfer', 'kupferverhuettung']),
      l = vorschlaege(kern.tech, kern.kanten, g, 3);
    expect(l).toHaveLength(3);
    expect(l.every((v) => !g.has(v.id) && v.wegen.length > 0 && v.wegen.every((w) => g.has(w)))).toBe(true);
  });
  it('enden, wenn alles gelesen ist', () => {
    expect(vorschlaege(kern.tech, kern.kanten, new Set(kern.tech.map((t) => t.id)))).toEqual([]);
  });
});
