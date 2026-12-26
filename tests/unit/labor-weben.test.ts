import { describe, expect, it } from 'vitest';
import { zufall } from '../../src/core/zufall.ts';
import {
  GRENZE,
  MOTIVE,
  abbinden,
  aufGroesse,
  aus,
  bindung,
  laengste,
  leer,
  lose,
  schaefte,
  setze,
  steigt,
  strecken,
  umgekehrt,
  wechsel,
  type Muster,
} from '../../src/labor/modelle/weben.ts';

const leinwand = (n: number): Muster => aus(n, (x, y) => (x + y) % 2 === 0);
const koeper = aus(4, (x, y) => (x + y) % 4 < 2);
const atlas = (n: number, k: number): Muster => aus(n, (x, y) => (x + n * n - y * k) % n !== 0);

describe('Weben', () => {
  it('kennt die drei Grundbindungen und ihre Eigenschaften', () => {
    expect([
      bindung(leinwand(2)),
      bindung(leinwand(8)),
      bindung(koeper),
      bindung(atlas(5, 2)),
      bindung(atlas(8, 3)),
      bindung(umgekehrt(atlas(5, 3))),
    ]).toEqual(['leinwand', 'leinwand', 'koeper', 'atlas', 'atlas', 'atlas']);
    expect(
      [leinwand(4), koeper, atlas(5, 2), atlas(8, 3)].map((m) => [wechsel(m), laengste(m), schaefte(m)]),
    ).toEqual([
      [1, 1, 2],
      [0.5, 2, 4],
      [0.4, 4, 5],
      [0.25, 7, 8],
    ]);
    for (const m of [leinwand(2), koeper, atlas(5, 2), atlas(8, 3)]) expect(lose(m)).toBeNull();
  });
  it('findet den kleinsten Atlas bei fünf Fäden', () => {
    const alle = (n: number): number => {
      let k = 0;
      const geh = (p: number[]): void => {
        if (p.length === n) return void (k += Number(bindung({ n, z: p.map((x) => 1 << x) }) === 'atlas'));
        for (let x = 0; x < n; x++) if (!p.includes(x)) geh([...p, x]);
      };
      geh([]);
      return k;
    };
    expect([3, 4, 5].map(alle)).toEqual([0, 0, 10]);
  });
  it('zählt freie Strecken über den Rand der Wiederholung', () => {
    const m = setze(setze(leer(8), 3, 0, true), 4, 0, true),
      quer = strecken(m).filter((s) => s.schuss && s.i === 0);
    expect(quer.map((s) => [s.von, s.l, s.vorn])).toEqual([
      [3, 2, false],
      [5, 6, true],
    ]);
    expect(laengste(m)).toBe(Infinity);
  });
  it('erkennt lose Fäden und getrennte Lagen', () => {
    // Ohne Löcher liegt jeder Schussfaden nur obenauf
    expect(lose(leer(4))).toEqual({ schuss: 15, kette: 0 });
    // Zwei Leinwandlagen übereinander: kurze Wege, und doch hält nichts die Lagen zusammen
    const zwei = aus(4, (x, y) => (x % 2 === y % 2 ? ((x >> 1) + (y >> 1)) % 2 === 0 : y % 2 === 1));
    expect(laengste(zwei)).toBeLessThanOrEqual(3);
    expect(lose(zwei)).toEqual({ schuss: 5, kette: 5 });
    expect(bindung(zwei)).toBeNull();
  });
  it('bindet Bilder so ab, dass sie halten und erkennbar bleiben', () => {
    const z = zufall(4),
      zufaellig = Array.from({ length: 40 }, () => aus(16, (x, y) => z() < (x > 8 ? 0.92 : 0.1) || y > 13));
    for (const m of [...Object.values(MOTIVE), ...zufaellig, leer(16)]) {
      const r = abbinden(m);
      let anders = 0;
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) anders += Number(steigt(m, x, y) !== steigt(r, x, y));
      expect(laengste(r)).toBeLessThanOrEqual(GRENZE);
      expect(lose(r)).toBeNull();
      expect(anders).toBeLessThan(52);
    }
    expect(schaefte(abbinden(MOTIVE.vogel))).toBeGreaterThan(10);
  });
  it('wiederholt oder beschneidet beim Wechsel des Rapports', () => {
    expect(bindung(aufGroesse(leinwand(2), 16))).toBe('leinwand');
    expect(aufGroesse(koeper, 2).n).toBe(2);
  });
});
