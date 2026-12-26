import { describe, expect, it } from 'vitest';
import {
  SCHLACKE_FLUESSIG,
  eisenFluessig,
  eisengrenze,
  nachlegen,
  neuerOfen,
  oeffne,
  schritt,
  type Erz,
  type Fund,
  type Ofen,
} from '../../src/labor/modelle/ofen.ts';

function schmilz(erz: Erz, hoehe: number, luft: number, auf = 0.7): { o: Ofen; f: Fund } {
  const o = neuerOfen(erz, hoehe);
  o.brennt = true;
  o.luft = luft;
  while (o.zeit < 500 && o.erz > 0.03) {
    if (o.bett < auf) nachlegen(o);
    schritt(o, 0.5);
  }
  return { o, f: oeffne(o) };
}

describe('Schachtofen', () => {
  it('trifft die bekannten Eckwerte des Gleichgewichts zwischen Eisenoxid und Eisen', () => {
    expect(eisengrenze(800)).toBeCloseTo(0.65, 1);
    expect(eisengrenze(1000)).toBeCloseTo(0.71, 1);
    expect(eisengrenze(1200)).toBeGreaterThan(eisengrenze(800));
    expect(eisenFluessig(0)).toBe(1538);
    expect(eisenFluessig(4.3)).toBeCloseTo(1151, 0);
  });
  it('behält die Stoffmenge', () => {
    for (const [e, h, l] of [
      ['malachit', 0.5, 1],
      ['eisenerz', 1.3, 0.6],
      ['eisenerz', 3, 0.9],
      ['eisenerz', 0.6, 0.9],
    ] as const) {
      const { o } = schmilz(e, h, l);
      expect(o.erz + o.fest + o.fluss + o.verloren).toBeCloseTo(1, 6);
    }
  });
  it('gibt Kupfer schon in der flachen Grube, Eisen dort nie', () => {
    for (const l of [0.5, 0.7, 1]) {
      expect(schmilz('malachit', 0.5, l).f.art).toBe('kuchen');
      expect(['geroestet', 'schlacke']).toContain(schmilz('eisenerz', 0.5, l).f.art);
    }
    expect(schmilz('malachit', 0.5, 0.25).f.art).toBe('perlen');
  });
  it('liefert im Rennofen nur in einem schmalen Fenster eine Luppe', () => {
    expect(schmilz('eisenerz', 1.3, 0.35).f.art).toBe('schwamm');
    expect(schmilz('eisenerz', 1.3, 0.62).f.art).toBe('luppe');
    expect(schmilz('eisenerz', 1.3, 1).f.art).toBe('schlacke');
  });
  it('zeigt, dass Hitze allein nicht genügt', () => {
    const { o, f } = schmilz('eisenerz', 1.3, 1);
    expect(o.heissest).toBeGreaterThan(SCHLACKE_FLUESSIG);
    expect(f.ausbeute).toBeLessThan(0.1);
  });
  it('lässt Eisen im hohen Schacht fließen', () => {
    const { f } = schmilz('eisenerz', 3, 0.85);
    expect(f.art).toBe('guss');
    expect(f.c).toBeGreaterThan(2);
  });
  it('kühlt ohne Kohle aus', () => {
    const o = neuerOfen('eisenerz', 1.3);
    o.brennt = true;
    o.luft = 0.8;
    for (let i = 0; i < 1400; i++) schritt(o, 0.5);
    expect(o.bett).toBe(0);
    expect(o.T).toBeLessThan(60);
  });
});
