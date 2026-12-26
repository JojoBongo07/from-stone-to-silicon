import { describe, expect, it } from 'vitest';
import {
  HOECHSTE,
  SYSTEME,
  kern60,
  raetsel,
  stellen,
  zeichen,
  zeichenFuer,
} from '../../src/labor/modelle/zahlschrift.ts';
import { zufall } from '../../src/core/zufall.ts';

describe('Eine Zahl, sieben Schriften', () => {
  it('zerlegt jede Zahl so, dass die Summe wieder stimmt', () => {
    for (const { id, basis } of SYSTEME)
      for (const n of [0, 1, 9, 59, 60, 61, 304, 400, 1000, 2026, 3600, HOECHSTE]) {
        const s = stellen(id, n);
        expect(s.reduce((a, q) => a + q.ziffer * q.wert, 0)).toBe(n);
        expect(s.every((q) => q.ziffer >= 0 && q.ziffer < basis)).toBe(true);
        if (n) expect(s[0]!.ziffer).toBeGreaterThan(0);
      }
  });
  it('füllt auf Wunsch leere Stellen vorn auf', () => {
    expect(stellen('quipu', 304, 4)).toEqual([
      { wert: 1000, ziffer: 0 },
      { wert: 100, ziffer: 3 },
      { wert: 10, ziffer: 0 },
      { wert: 1, ziffer: 4 },
    ]);
  });
  it('kennt bekannte Beispiele', () => {
    expect(stellen('keil', 205).map((s) => s.ziffer)).toEqual([3, 25]);
    expect(stellen('maya', 2026).map((s) => s.ziffer)).toEqual([5, 1, 6]);
    expect(
      stellen('binaer', 13)
        .map((s) => s.ziffer)
        .join(''),
    ).toBe('1101');
  });
  it('zählt die Zeichen, die man schreiben muss', () => {
    expect(zeichen('aegypten', 1000)).toBe(1);
    expect(zeichen('aegypten', 9999)).toBe(36);
    expect(zeichen('ziffern', 1000)).toBe(4);
    // 25 sind zwei Winkel und fünf Keile, 60 dreimal ein Keil mehr
    expect(zeichen('keil', 205)).toBe(10);
    // 19 sind drei Balken und vier Punkte
    expect(zeichenFuer('maya', { wert: 1, ziffer: 19 })).toBe(7);
    expect(zeichenFuer('staebchen', { wert: 1, ziffer: 9 })).toBe(5);
    expect(zeichen('quipu', 304)).toBe(4);
    expect(zeichen('aegypten', 0)).toBe(0);
    expect(zeichen('maya', 0)).toBe(1);
  });
  it('erkennt Zahlen, die in Keilschrift gleich aussehen', () => {
    expect(kern60(60)).toBe(1);
    expect(kern60(3600)).toBe(1);
    expect(kern60(120)).toBe(2);
    expect(kern60(61)).toBe(61);
  });
  it('stellt nur eindeutig lesbare Rätsel', () => {
    const z = zufall(4);
    for (const { id } of SYSTEME)
      for (let i = 0; i < 200; i++) {
        const n = raetsel(id, z);
        expect(n).toBeGreaterThan(10);
        expect(n).toBeLessThan(1500);
        if (id === 'keil') expect(n % 60).not.toBe(0);
      }
  });
});
