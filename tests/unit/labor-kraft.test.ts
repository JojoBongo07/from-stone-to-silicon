import { describe, expect, it } from 'vitest';
import * as D from '../../src/labor/modelle/dampfmaschine.ts';
import { G, MENSCH, seilweg, wirkungsgrad, zugkraft } from '../../src/labor/modelle/flaschenzug.ts';

describe('Flaschenzug', () => {
  it('teilt die Last ohne Reibung auf die Stränge auf', () => {
    for (const n of [1, 2, 5]) expect(zugkraft(100, n, false)).toBeCloseTo((100 * G) / n, 9);
  });
  it('spart Kraft, aber keine Arbeit', () => {
    for (const n of [1, 3, 6]) expect(zugkraft(80, n, false) * seilweg(n, 1)).toBeCloseTo(80 * G, 9);
    for (const n of [1, 3, 6]) expect(zugkraft(80, n, true) * seilweg(n, 1)).toBeGreaterThan(80 * G);
  });
  it('hebt den Steinblock mit Reibung erst bei sechs Strängen', () => {
    expect(zugkraft(240, 5, true)).toBeGreaterThan(MENSCH);
    expect(zugkraft(240, 6, true)).toBeLessThan(MENSCH);
  });
  it('verliert mit jeder Rolle mehr an Reibung', () => {
    for (let n = 2; n <= 6; n++) expect(wirkungsgrad(50, n, true)).toBeLessThan(wirkungsgrad(50, n - 1, true));
    expect(wirkungsgrad(50, 6, false)).toBeCloseTo(1, 9);
  });
});

describe('Dampfmaschine', () => {
  const laeuft = (art: D.Art, s: number): D.Lage => {
    const z = D.neu(art);
    z.auto = true;
    for (let t = 0; t < s; t += 1 / 60) D.laufe(z, 1 / 60);
    return z;
  };
  it('tut ohne Dampf nichts', () => {
    const z = D.neu('newcomen');
    for (let i = 0; i < 300; i++) D.laufe(z, 1 / 60);
    expect(z.x).toBeLessThan(0.03);
    expect(z.huebe).toBe(0);
  });
  it('hebt den Kolben mit Dampf und lässt ihn vom Luftdruck senken', () => {
    const z = D.neu('newcomen');
    z.dampf = true;
    for (let i = 0; i < 360; i++) D.laufe(z, 1 / 60);
    expect(z.x).toBe(1);
    // Allein durch Schließen des Dampfs fällt er nicht sofort
    z.dampf = false;
    for (let i = 0; i < 30; i++) D.laufe(z, 1 / 60);
    expect(z.x).toBeGreaterThan(0.95);
    z.kalt = true;
    for (let i = 0; i < 300; i++) D.laufe(z, 1 / 60);
    expect(z.x).toBe(0);
    expect(z.huebe).toBe(1);
  });
  it('macht mit Steuerstange etwa zehn bis zwanzig Hübe in der Minute', () => {
    for (const art of ['newcomen', 'watt'] as const) {
      const n = laeuft(art, 60).huebe;
      expect(n, art).toBeGreaterThanOrEqual(9);
      expect(n, art).toBeLessThanOrEqual(22);
    }
  });
  it('spart mit Watts Kondensator mehr als die Hälfte der Kohle', () => {
    const n = laeuft('newcomen', 80), w = laeuft('watt', 80);
    expect(D.kohle(w)!).toBeLessThan(D.kohle(n)! / 2);
    // Größenordnung historischer Maschinen: unter 1 % und um 1 bis 3 %
    expect(D.wirkungsgrad(n)!).toBeGreaterThan(0.002);
    expect(D.wirkungsgrad(n)!).toBeLessThan(0.01);
    expect(D.wirkungsgrad(w)!).toBeGreaterThan(0.009);
    expect(D.wirkungsgrad(w)!).toBeLessThan(0.03);
  });
});
