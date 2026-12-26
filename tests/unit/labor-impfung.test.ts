import { describe, expect, it } from 'vitest';
import {
  KRANKHEITEN,
  LEUTE,
  Siedlung,
  endgroesse,
  schwelle,
  type Krankheit,
} from '../../src/labor/modelle/impfung.ts';

const [grippe, pocken, masern] = KRANKHEITEN as [Krankheit, Krankheit, Krankheit];
const laeufe = (k: Krankheit, v: number, ring: boolean, n = 15): Siedlung[] =>
  Array.from({ length: n }, (_, s) => {
    const w = new Siedlung(k, v, ring, (s + 1) * 77);
    while (!w.vorbei && w.tag < 1500) w.schritt();
    return w;
  });
const mitte = (l: number[]): number => l.sort((a, b) => a - b)[Math.floor(l.length / 2)]!;

describe('Ansteckung', () => {
  it('endet so, wie Kermack und McKendrick es ausrechnen', () => {
    for (const [k, v] of [
      [grippe, 0],
      [pocken, 0.4],
      [pocken, 0.6],
      [masern, 0.6],
      [masern, 0.8],
    ] as const) {
      const m = mitte(laeufe(k, v, false).map((w) => w.jetzt.je / LEUTE));
      expect(Math.abs(m - endgroesse(k.r0, v)), `${k.id} ${v}`).toBeLessThan(0.05);
    }
  });
  it('bleibt oberhalb der Schwelle klein', () => {
    expect(schwelle(5)).toBeCloseTo(0.8, 6);
    expect(endgroesse(5, 0.82)).toBe(0);
    for (const [k, v] of [
      [pocken, 0.85],
      [masern, 0.95],
    ] as const)
      expect(mitte(laeufe(k, v, false).map((w) => w.jetzt.je / LEUTE))).toBeLessThan(0.03);
  });
  it('lässt sich bei Pocken mit Ringen um jeden Fall stoppen, meist mit weniger als einem Drittel Geimpfter', () => {
    const l = laeufe(pocken, 0, true, 40);
    expect(l.every((w) => w.jetzt.je / LEUTE < 0.05)).toBe(true);
    expect(l.filter((w) => w.impfungen / LEUTE < 1 / 3).length).toBeGreaterThan(24);
  });
  it('verliert und verdoppelt niemanden', () => {
    const w = new Siedlung(pocken, 0.3, false, 5);
    for (let i = 0; i < 60; i++) w.schritt();
    let je = 0;
    for (const x of w.lage) if (x >= 2) je++;
    expect(je).toBe(w.jetzt.je);
    expect(w.lage.length).toBe(LEUTE);
  });
});
