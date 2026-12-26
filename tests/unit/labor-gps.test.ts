import { describe, expect, it } from 'vitest';
import {
  LICHT,
  ORTE,
  entfernung,
  genauigkeit,
  himmel,
  kreis,
  passung,
  winkel,
  type Satellit,
} from '../../src/labor/modelle/gps.ts';

const mess = (l: readonly Satellit[], ms = 0): { ort: Satellit['ort']; km: number }[] =>
  l.map((s) => ({ ort: s.ort, km: s.km + ms * LICHT }));

describe('Ortung mit Satelliten', () => {
  const lagen = ORTE.map((o, i) => ({ ...o, l: himmel(o.ort, i * 17 + 5) }));
  it('sieht überall genug Satelliten in der richtigen Entfernung', () => {
    for (const { l, ort } of lagen) {
      expect(l.length).toBeGreaterThanOrEqual(5);
      for (const s of l) {
        expect(s.km).toBeGreaterThan(20180);
        expect(s.km).toBeLessThan(25800);
        // Laufzeit zwischen 67 und 86 Tausendstelsekunden
        expect(s.km / LICHT).toBeGreaterThan(67);
        expect(s.km / LICHT).toBeLessThan(87);
        expect(Math.abs(kreis(s.km) - winkel(ort, s.ort))).toBeLessThan(1e-6);
      }
    }
    expect(kreis(entfernung(40))).toBeCloseTo(40, 8);
  });
  it('findet den Ort, sobald die Uhr stimmt', () => {
    for (const { l, ort } of lagen)
      for (const m of [mess(l), mess(l.slice(0, 3))]) {
        const p = passung(m)!;
        expect(p.rest).toBeLessThan(0.5);
        expect(winkel(p.ort, ort) * 111).toBeLessThan(m.length > 3 ? 2 : 60);
      }
  });
  it('merkt mit zwei Satelliten nichts von einer falschen Uhr, mit allen sofort', () => {
    for (const { l } of lagen) {
      expect(passung(mess(l.slice(1, 3), 1.5))!.rest).toBeLessThan(0.5);
      expect(passung(mess(l, 1.5))!.rest).toBeGreaterThan(90);
      expect(passung(mess(l, 0.1))!.rest).toBeGreaterThan(5);
    }
  });
  it('wird genauer mit mehr Satelliten und ungenauer zwischen Häusern', () => {
    for (const { l, ort } of lagen) {
      const alle = genauigkeit(ort, l),
        hoch = [...l].sort((a, b) => b.hoch - a.hoch).slice(0, 3);
      expect(alle).toBeLessThan(7);
      expect(genauigkeit(ort, hoch)).toBeGreaterThan(alle * 1.3);
      // Die Aufgabe mit drei Satelliten ist überall lösbar
      let best = Infinity;
      for (let a = 0; a < l.length; a++)
        for (let b = a + 1; b < l.length; b++)
          for (let c = b + 1; c < l.length; c++)
            best = Math.min(best, genauigkeit(ort, [l[a]!, l[b]!, l[c]!]));
      expect(best).toBeLessThan(9);
    }
    expect(genauigkeit(ORTE[0]!.ort, lagen[0]!.l.slice(0, 2))).toBe(Infinity);
  });
});
