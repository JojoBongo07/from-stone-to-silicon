import { readFileSync, readdirSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  abschriften,
  eindeutig,
  fortsetzungen,
  istWort,
  lies,
  luft,
  satzende,
  schleife,
  verteile,
  zerlege,
  ziehe,
  type Korpus,
} from '../../src/labor/modelle/sprache.ts';

const klein = lies([
  { titel: 'Rad', absaetze: ['Das Rad rollt. Das Rad dreht sich um eine Achse.'] },
  { titel: 'Feuer', absaetze: ['Das Feuer brennt.'] },
]);
const folge = (k: Korpus, t: string): number[] => zerlege(t).map((w) => k.nummer.get(w)!);

describe('Sprachmodell', () => {
  it('zerlegt Text in Wörter, Zahlen und Satzzeichen', () => {
    expect(zerlege('Um 3200 v. Chr. rollte das erste „Rad“, 40\u202f000 Jahre später.')).toEqual([
      'Um',
      '3200',
      'v. Chr.',
      'rollte',
      'das',
      'erste',
      '„',
      'Rad',
      '“',
      ',',
      '40\u202f000',
      'Jahre',
      'später',
      '.',
    ]);
    expect(zerlege('Jacquard-Webstuhl, 1,5 Meter')).toEqual(['Jacquard-Webstuhl', ',', '1,5', 'Meter']);
  });
  it('zählt, was auf die letzten Wörter folgte', () => {
    const f = fortsetzungen(klein, folge(klein, 'Das'), 1);
    expect(f.wahl.map((w) => [klein.worte[w.wort], w.zahl])).toEqual([
      ['Rad', 2],
      ['Feuer', 1],
    ]);
    expect(f.summe).toBe(3);
    expect(fortsetzungen(klein, folge(klein, 'Das Rad'), 2).wahl).toHaveLength(2);
  });
  it('vergisst schrittweise, wenn es eine Folge nie gelesen hat', () => {
    const f = fortsetzungen(klein, folge(klein, 'Feuer rollt'), 2);
    expect(f.tiefe).toBe(1);
    expect(klein.worte[f.wahl[0]!.wort]).toBe('.');
  });
  it('verteilt nach Wagemut', () => {
    const w = [{ zahl: 6 }, { zahl: 3 }, { zahl: 1 }];
    expect(verteile(w, 0)).toEqual([1, 0, 0]);
    expect(verteile(w, 1).map((x) => Math.round(x * 10))).toEqual([6, 3, 1]);
    expect(verteile(w, 2)[2]).toBeGreaterThan(0.1);
    expect(verteile(w, 0.5)[0]).toBeGreaterThan(0.6);
    expect(ziehe([0.6, 0.3, 0.1], 0.65)).toBe(1);
    expect(ziehe([0.6, 0.3, 0.1], 1)).toBe(2);
  });
  it('erkennt wörtliche Übernahmen und ihre Herkunft', () => {
    const a = abschriften(klein, folge(klein, 'Das Feuer brennt. Das Rad dreht sich um eine Achse.'), 6);
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ laenge: 7, aus: 0 });
  });
  it('erkennt, wenn sich der Text im Kreis dreht', () => {
    expect(schleife([9, 1, 2, 3, 1, 2, 3, 1, 2, 3])).toBe(3);
    expect(schleife([1, 2, 3, 4, 5, 6, 7])).toBe(0);
  });
  it('setzt Leerzeichen wie im Deutschen', () => {
    expect(luft('Rad', ',')).toBe(false);
    expect(luft('„', 'Rad')).toBe(false);
    expect(luft('das', 'Rad')).toBe(true);
    expect(luft(undefined, 'Das')).toBe(false);
  });
});

describe('Sprachmodell auf den Texten des Museums', () => {
  let k: Korpus;
  beforeAll(() => {
    const d = 'src/generated/de/',
      core = JSON.parse(readFileSync(`${d}core.json`, 'utf8')) as {
        tech: { id: string; name: string; kurz: string }[];
      };
    const art = Object.assign(
      {},
      ...readdirSync(d)
        .filter((f) => f.startsWith('artikel-'))
        .map((f) => JSON.parse(readFileSync(d + f, 'utf8')) as object),
    ) as Record<string, Record<string, unknown>>;
    k = lies(
      core.tech.map((t) => ({
        titel: t.name,
        absaetze: [
          t.kurz,
          ...['problem', 'funktion', 'herstellung', 'wirkung', 'besonders', 'debatte']
            .map((f) => art[t.id]![f])
            .filter((x): x is string => typeof x === 'string'),
        ],
      })),
    );
  });
  it('hat genug gelesen, und langes Gedächtnis lässt kaum Wahl', () => {
    expect(k.umfang).toBeGreaterThan(40_000);
    expect(eindeutig(k, 1)).toBeLessThan(0.35);
    expect(eindeutig(k, 3)).toBeGreaterThan(0.8);
  });
  it('schreibt mit langem Gedächtnis ab und dreht sich ohne Wagemut im Kreis', () => {
    const schreibe = (start: string, tiefe: number, wagemut: number, n: number): number[] => {
      const t = folge(k, start);
      let r = 7;
      for (let i = 0; i < n; i++) {
        r = (r * 16807) % 2147483647;
        const f = fortsetzungen(k, t, tiefe);
        t.push(f.wahl[ziehe(verteile(f.wahl, wagemut), r / 2147483647)]!.wort);
      }
      return t;
    };
    expect(
      Math.max(0, ...abschriften(k, schreibe('Das Rad', 4, 1, 60)).map((a) => a.laenge)),
    ).toBeGreaterThanOrEqual(15);
    expect(schleife(schreibe('Das Rad', 1, 0, 90))).toBeGreaterThan(0);
    const t = schreibe('Das Rad', 2, 1, 60).map((w) => k.worte[w]!);
    expect(t.some(satzende)).toBe(true);
    expect(t.filter(istWort).length).toBeGreaterThan(40);
  });
});
