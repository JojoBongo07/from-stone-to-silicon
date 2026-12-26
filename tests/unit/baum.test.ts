import { describe, expect, it } from 'vitest';
import { CATEGORIES, EPOCHS } from '../../src/content/vocab.ts';
import type { Edge, Epoch, TechCore } from '../../src/content/types.ts';
import { TechGraph } from '../../src/core/graph.ts';
import { zufall } from '../../src/core/zufall.ts';
import { KB, KH, kurve, kurvenpunkt, ordne } from '../../src/ansichten/baum/anordnung.ts';
import { EPOCHENSILBEN, TRENNSTELLEN } from '../../src/ansichten/baum/trennung.ts';
import kern from '../../src/generated/de/core.json';

/** Künstlicher Datenbestand in der Größe, die der Baum langfristig tragen soll */
function gross(n: number, m: number): { techs: TechCore[]; kanten: Edge[] } {
  const z = zufall(7);
  const techs = Array.from({ length: n }, (_, i): TechCore => {
    const ep = Math.floor((i / n) * EPOCHS.length);
    return {
      id: `t${i}`,
      name: `Eintrag ${i}`,
      auch: [],
      kurz: '',
      epoche: EPOCHS[ep]!,
      kategorie: CATEGORIES[Math.floor(z() * CATEGORIES.length)]!,
      art: 'erfindung',
      gewicht: ((i % 3) + 1) as 1 | 2 | 3,
      jahr: -10000 + i * 6,
      genauigkeit: 'circa',
      regionen: ['europa'],
      personen: [],
    };
  });
  const kanten: Edge[] = [];
  while (kanten.length < m) {
    const b = 1 + Math.floor(z() * (n - 1)),
      a = Math.max(0, b - 1 - Math.floor(z() ** 2 * 200));
    kanten.push({
      a: `t${a}`,
      b: `t${b}`,
      typ: (['technisch', 'historisch', 'parallel', 'plausibel'] as const)[Math.floor(z() * 4)]!,
      text: '',
    });
  }
  return { techs, kanten };
}

const pruefe = (techs: TechCore[], kanten: Edge[]): ReturnType<typeof ordne> => {
  const a = ordne(techs, kanten, EPOCHS);
  expect(a.knoten).toHaveLength(techs.length);
  // Keine zwei Knoten überlappen
  const reihen = new Map<string, typeof a.knoten>();
  for (const k of a.knoten) {
    const key = `${k.bahn}|${k.reihe}`;
    reihen.set(key, [...(reihen.get(key) ?? []), k]);
  }
  for (const r of reihen.values()) {
    r.sort((p, q) => p.x - q.x);
    for (let i = 1; i < r.length; i++) expect(r[i]!.x).toBeGreaterThanOrEqual(r[i - 1]!.x + KB);
  }
  // Knoten liegen in ihrer Bahn und in der Fläche
  for (const k of a.knoten) {
    const b = a.bahnen[k.bahn]!;
    expect(k.y).toBeGreaterThanOrEqual(b.y);
    expect(k.y + KH).toBeLessThanOrEqual(b.y + b.h);
    expect(k.x + KB).toBeLessThanOrEqual(a.breite);
  }
  return a;
};

describe('Anordnung des Baums', () => {
  const techs = kern.tech as unknown as TechCore[];
  const kanten = kern.kanten as unknown as Edge[];
  it('ordnet den echten Bestand ohne Überlappung', () => {
    const a = pruefe(techs, kanten);
    // Voraussetzungen stehen nie rechts von ihren Folgen
    for (const k of kanten)
      if (k.typ !== 'parallel')
        expect(a.nach.get(k.a)!.x, `${k.a} → ${k.b}`).toBeLessThan(a.nach.get(k.b)!.x);
    // Innerhalb einer Epoche steht Jüngeres nie links von Älterem
    for (const e of EPOCHS) {
      const l = techs.filter((t) => t.epoche === e).sort((p, q) => p.jahr - q.jahr);
      for (let i = 1; i < l.length; i++)
        if (l[i]!.jahr > l[i - 1]!.jahr)
          expect(a.nach.get(l[i]!.id)!.x, l[i]!.id).toBeGreaterThanOrEqual(a.nach.get(l[i - 1]!.id)!.x);
    }
    // Epochen liegen lückenlos in zeitlicher Reihenfolge
    for (let i = 1; i < a.epochen.length; i++) expect(a.epochen[i]!.x0).toBe(a.epochen[i - 1]!.x1);
  });
  it('trägt 2000 Knoten und 6000 Kanten in unter zwei Sekunden', () => {
    const g = gross(2000, 6000);
    const t = performance.now();
    pruefe(g.techs, g.kanten);
    expect(performance.now() - t).toBeLessThan(2000);
  });
  it('ist unabhängig von der Eingabereihenfolge', () => {
    const a = ordne(techs, kanten, EPOCHS),
      b = ordne([...techs].reverse(), [...kanten].reverse(), EPOCHS);
    for (const k of a.knoten) expect(b.nach.get(k.id)!.x).toBeCloseTo(k.x, 6);
  });
});

describe('Kantenkurven', () => {
  it('beginnen am Vorläufer und enden an der linken Seite der Folge', () => {
    const c = kurve({ x: 0, y: 0 }, { x: 600, y: 300 });
    expect(kurvenpunkt(c, 0)).toEqual([KB, KH / 2]);
    expect(kurvenpunkt(c, 1)).toEqual([600, 300 + KH / 2]);
  });
  it('weichen bei zeitlicher Überlappung nach oben oder unten aus', () => {
    expect(kurve({ x: 0, y: 0 }, { x: 60, y: 200 })[1]).toBe(KH);
    expect(kurve({ x: 0, y: 200 }, { x: 60, y: 0 })[1]).toBe(200);
  });
});

describe('Graph', () => {
  const t = (id: string, jahr: number): TechCore => ({
    id,
    name: id,
    auch: [],
    kurz: '',
    epoche: 'schlag',
    kategorie: 'werkzeug',
    art: 'erfindung',
    gewicht: 1,
    jahr,
    genauigkeit: 'circa',
    regionen: [],
    personen: [],
  });
  const g = new TechGraph(
    [t('a', 1), t('b', 2), t('c', 3), t('d', 4), t('e', 5), t('f', 6)],
    [
      { a: 'a', b: 'b', typ: 'technisch', text: '' },
      { a: 'b', b: 'c', typ: 'historisch', text: '' },
      { a: 'a', b: 'c', typ: 'plausibel', text: '' },
      { a: 'a', b: 'd', typ: 'technisch', text: '' },
      { a: 'c', b: 'd', typ: 'parallel', text: '' },
      { a: 'x', b: 'd', typ: 'technisch', text: '' },
    ],
  );
  it('verwirft Kanten zu fehlenden Einträgen', () => expect(g.edges).toHaveLength(5));
  it('zählt Parallelen nie zur Abstammung', () => {
    expect([...g.ancestors('d').keys()]).toEqual(['a']);
    expect(g.descendants('a').get('c')).toBe(1);
  });
  it('findet gerichtete Wege und dreht die Zeitrichtung selbst', () => {
    expect(g.connect('c', 'a')).toMatchObject({ gerichtet: true, schritte: [{ von: 'a', nach: 'c' }] });
  });
  it('geht ohne durchgehende Linie über gemeinsame Vorfahren', () => {
    const w = g.connect('b', 'd')!;
    expect(w.gerichtet).toBe(false);
    expect(w.schritte.map((s) => s.nach)).toEqual(['a', 'd']);
  });
  it('meldet fehlende Verbindungen', () => {
    expect(g.connect('a', 'e')).toBeNull();
    expect(g.connect('a', 'a')).toBeNull();
    expect(g.connect('a', 'zz')).toBeNull();
  });
  it('hat im echten Bestand keine Kreise', () => {
    const e = new TechGraph(kern.tech as unknown as TechCore[], kern.kanten as unknown as Edge[]);
    for (const x of e.nodes.keys()) expect(e.ancestors(x).has(x)).toBe(false);
    for (const k of e.edges)
      if (k.typ !== 'parallel')
        expect(e.get(k.a)!.jahr, `${k.a} → ${k.b}`).toBeLessThanOrEqual(e.get(k.b)!.jahr);
  });
});

describe('Trennstellen', () => {
  it('gehören zu echten Einträgen und verändern deren Namen nicht', () => {
    const namen = new Map((kern.tech as unknown as TechCore[]).map((t) => [t.id, t.name]));
    for (const [id, name] of Object.entries(TRENNSTELLEN))
      expect(name.replaceAll('\u00AD', ''), id).toBe(namen.get(id));
  });
  it('gibt es für jeden Epochennamen, der über einer schmalen Spalte nicht in eine Zeile passt', () => {
    for (const e of kern.epochen as unknown as Epoch[]) {
      const silben = EPOCHENSILBEN[e.id];
      if (silben) expect(silben.join('')).toBe(e.kuerzel);
      else expect(e.kuerzel.length, e.kuerzel).toBeLessThan(7);
    }
  });
});
