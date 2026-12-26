import { describe, expect, it } from 'vitest';
import {
  blick,
  farbsaum,
  fernrohr,
  lesefehler,
  leseunschaerfe,
  mikroskop,
  rohrlaenge,
  schaerfe,
} from '../../src/labor/modelle/linsen.ts';

const GRAD = 180 / Math.PI;

describe('Linsen', () => {
  it('vergrößert im Fernrohr um das Verhältnis der Brennweiten', () => {
    const kepler = { objektiv: 1, okular: 0.05 },
      galilei = { objektiv: 0.98, okular: -0.05 };
    const k = blick(fernrohr({ ...kepler, laenge: rohrlaenge(kepler), oeffnung: 0.015 })).gruen;
    const g = blick(fernrohr({ ...galilei, laenge: rohrlaenge(galilei), oeffnung: 0.015 })).gruen;
    expect(k.v).toBeCloseTo(-20, 6);
    expect(g.v).toBeCloseTo(19.6, 6);
    expect(k.unschaerfe).toBeCloseTo(0, 9);
    expect(g.unschaerfe).toBeCloseTo(0, 9);
  });
  it('wird unscharf, wenn der Auszug nicht stimmt', () => {
    const r = { objektiv: 1, okular: 0.05, oeffnung: 0.02 };
    expect(blick(fernrohr({ ...r, laenge: 1.1 })).gruen.unschaerfe).toBeGreaterThan(0.005);
    // Etwas zu kurz gleicht das Auge selbst aus
    expect(blick(fernrohr({ ...r, laenge: 1.046 })).gruen.unschaerfe).toBeCloseTo(0, 9);
  });
  it('zeigt mit längeren Brennweiten kleinere Farbsäume', () => {
    const saum = (o: number): number => {
      const r = { objektiv: o, okular: o / 20 };
      return farbsaum(blick(fernrohr({ ...r, laenge: rohrlaenge(r), oeffnung: 0.02 })));
    };
    expect(saum(2)).toBeLessThan(saum(1) * 0.55);
    expect(saum(1) * GRAD).toBeGreaterThan(0.05);
  });
  it('erreicht mit einer winzigen Kugel über 250-fach', () => {
    const m = { zwei: false, objektiv: 0.00094, okular: 0.03, rohr: 0.15 };
    const s = blick(mikroskop({ ...m, abstand: schaerfe(m) }));
    expect(Math.abs(s.gruen.v)).toBeCloseTo(266, 0);
    // Bei gleicher Vergrößerung ist der Farbsaum zweier Linsen viel breiter
    const z = { zwei: true, objektiv: 0.005, okular: 0.03, rohr: 0.18 };
    const t = blick(mikroskop({ ...z, abstand: schaerfe(z) }));
    expect(Math.abs(t.gruen.v)).toBeGreaterThan(200);
    expect(t.gruen.unschaerfe).toBeCloseTo(0, 6);
    expect(farbsaum(t)).toBeGreaterThan(farbsaum(s));
  });
  it('kennt das Alter der Augen', () => {
    expect(lesefehler(0.35, 0, 20, 0).rest).toBe(0);
    const alt = lesefehler(0.35, 0, 62, 0);
    expect(alt.rest).toBeLessThan(-1.5);
    expect(leseunschaerfe(alt.rest) * GRAD).toBeGreaterThan(0.25);
    expect(lesefehler(0.35, 2.5, 62, 0).rest).toBe(0);
    // Mit derselben Brille verschwimmt die Ferne
    expect(lesefehler(10, 2.5, 62, 0).rest).toBeGreaterThan(2);
    // Kurzsichtige brauchen hohle Gläser
    expect(lesefehler(10, 0, 30, 3).rest).toBeGreaterThan(2.5);
    expect(lesefehler(10, -3, 30, 3).rest).toBe(0);
  });
});
