import { describe, expect, it } from 'vitest';
import {
  REZEPT,
  fuehreAus,
  grenze,
  neueScheibe,
  pruefe,
  type LichtId,
} from '../../src/labor/modelle/lithografie.ts';

const baue = (licht: LichtId, nm: number, bis = REZEPT.length) => {
  let s = neueScheibe();
  for (const r of REZEPT.slice(0, bis)) {
    const f = fuehreAus(s, r.schritt, { maske: r.maske ?? 'gate', licht, nm });
    expect(f.ok, `${r.schritt}: ${f.text}`).toBe(true);
    s = f.s;
  }
  return s;
};
describe('Chipfertigung', () => {
  it('ergibt nach dem Rezept einen Transistor', () => {
    expect(pruefe(baue('g', 1000, 7))).toMatchObject({ gate: true, kanal: false });
    expect(pruefe(baue('g', 1000, 8))).toMatchObject({ kanal: true, anschluss: false });
    expect(pruefe(baue('g', 1000))).toMatchObject({ gate: true, kanal: true, anschluss: true });
    expect(pruefe(baue('euv', 20))).toMatchObject({ anschluss: true });
  });
  it('druckt feine Linien nur mit kurzwelligem Licht', () => {
    expect(grenze('g')).toBeGreaterThan(250);
    expect(grenze('duv')).toBeLessThan(250);
    expect(grenze('immersion')).toBeGreaterThan(20);
    expect(grenze('immersion')).toBeLessThan(60);
    expect(grenze('euv')).toBeLessThan(20);
    let s = neueScheibe();
    for (const r of REZEPT.slice(0, 5))
      s = fuehreAus(s, r.schritt, { maske: r.maske ?? 'gate', licht: 'immersion', nm: 20 }).s;
    expect(s.lack.some((l) => l > 0)).toBe(false);
  });
  it('erkennt Fehler im Ablauf', () => {
    const w = { maske: 'gate', licht: 'g', nm: 1000 } as const;
    const blank = neueScheibe();
    expect(fuehreAus(blank, 'aetzen', w).ok).toBe(false);
    expect(fuehreAus(blank, 'belichten', w).ok).toBe(false);
    expect(fuehreAus(fuehreAus(blank, 'lack', w).s, 'oxidieren', w).ok).toBe(false);
    // erst dotieren, dann Gate: Schalter ohne Aus
    let s = fuehreAus(blank, 'oxidieren', w).s;
    s = fuehreAus(s, 'dotieren', w).s;
    for (const r of REZEPT.slice(1, 7)) s = fuehreAus(s, r.schritt, w).s;
    expect(pruefe(s)).toMatchObject({ gate: true, kanal: false });
    // Metall ohne Strukturierung verbindet beide Seiten
    expect(pruefe(baue('g', 1000, 15)).text).toMatch(/Kurzschluss/);
  });
});
