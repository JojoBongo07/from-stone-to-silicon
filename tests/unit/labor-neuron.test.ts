import { describe, expect, it } from 'vitest';
import {
  antwort,
  ausLinie,
  beispiele,
  lerne,
  linie,
  netz,
  ruecke,
  treffer,
} from '../../src/labor/modelle/neuron.ts';

const uebe = (mitte: number, m: 'kreuz' | 'ring', seed: number, runden = 1500): number => {
  const l = beispiele(m),
    n = netz(mitte, seed);
  for (let i = 0; i < runden; i++) lerne(n, l);
  return treffer(n, l) / l.length;
};
describe('Neuron', () => {
  it('findet nach der Regel von 1958 eine trennende Linie, wenn es sie gibt', () => {
    const l = beispiele('haufen');
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const n = netz(0, seed);
      let ruhig = 0,
        schritte = 0;
      while (ruhig < l.length && schritte < 4000)
        ruhig = ruecke(n, l[schritte++ % l.length]!) ? 0 : ruhig + 1;
      expect(treffer(n, l)).toBe(l.length);
    }
  });
  it('lässt sich von Hand einstellen', () => {
    const l = beispiele('haufen');
    let bestes = 0;
    for (let g = 0; g < 360; g += 5)
      for (let w = -0.6; w <= 0.6; w += 0.05) bestes = Math.max(bestes, treffer(ausLinie(g, w), l));
    expect(bestes).toBe(l.length);
    expect(linie(ausLinie(130, 0.2))).toMatchObject({
      grad: expect.closeTo(130, 6) as number,
      weg: expect.closeTo(0.2, 6) as number,
    });
  });
  it('scheitert allein am Kreuzmuster, egal wie die Linie liegt', () => {
    const l = beispiele('kreuz');
    let bestes = 0;
    for (let g = 0; g < 360; g += 4)
      for (let w = -1; w <= 1; w += 0.04) bestes = Math.max(bestes, treffer(ausLinie(g, w), l));
    expect(bestes / l.length).toBeLessThan(0.8);
  });
  it('löst Kreuz und Ring mit Zwischenneuronen meistens', () => {
    const quote = (mitte: number, m: 'kreuz' | 'ring'): number =>
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((s) => uebe(mitte, m, s) === 1).length;
    expect(quote(3, 'kreuz')).toBeGreaterThanOrEqual(6);
    expect(quote(4, 'kreuz')).toBeGreaterThanOrEqual(8);
    expect(quote(3, 'ring')).toBeGreaterThanOrEqual(5);
    expect(quote(2, 'ring')).toBe(0);
  });
  it('antwortet mit Zwischenneuronen weich, allein hart', () => {
    expect([0, 1]).toContain(antwort(netz(0, 3), 0.2, 0.1));
    const a = antwort(netz(4, 3), 0.2, 0.1);
    expect(a > 0 && a < 1).toBe(true);
  });
});
