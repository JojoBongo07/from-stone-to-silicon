import { describe, expect, it } from 'vitest';
import {
  FASERN,
  MEISTE,
  STUECK,
  besteDrehung,
  dreheFrei,
  guete,
  kilo,
  kraft,
  meisterSchlag,
  neigung,
  ruhelage,
  rutscht,
  seilLaenge,
  steht,
  strangLaenge,
  type Faser,
  type Lauf,
} from '../../src/labor/modelle/seil.ts';

const GRAD = 180 / Math.PI,
  faden = (faser: Faser, ns: number) => ({ faser, straenge: 1, ns, nr: 0 });
const alle = Object.keys(FASERN) as Faser[];
const frei = (straenge: number, ns: number, l: Lauf = { nr: 0, v: 0 }): Lauf => {
  for (let i = 0; i < 600; i++) l = dreheFrei(l, straenge, ns, 1 / 60);
  return l;
};
describe('Der einzelne Strang', () => {
  it('Lose Fasern halten fast nichts, gedreht tragen sie vielfach', () => {
    for (const f of alle) expect(kraft(faden(f, besteDrehung(f))) / kraft(faden(f, 0))).toBeGreaterThan(40);
    expect(rutscht(faden('baumwolle', 0.3))).toBe(true);
    expect(rutscht(faden('baumwolle', 3))).toBe(false);
  });
  it('Es gibt eine beste Drehung, und kurze Fasern brauchen mehr davon', () => {
    const b = besteDrehung('baumwolle'),
      w = besteDrehung('wolle'),
      f = besteDrehung('flachs');
    expect(b).toBeGreaterThan(w);
    expect(w).toBeGreaterThan(f);
    expect(f).toBeGreaterThan(0.3);
    expect(b).toBeLessThan(MEISTE * 0.6);
    expect(neigung(b) * GRAD).toBeGreaterThan(15);
    expect(neigung(b) * GRAD).toBeLessThan(28);
    expect(guete(faden('baumwolle', MEISTE)).anteil).toBeLessThan(guete(faden('baumwolle', b)).anteil * 0.6);
  });
  it('Nur Flachs kommt mit einer halben Drehung aus', () => {
    const anteil = (f: Faser): number =>
      guete(faden(f, 0.5)).anteil / guete(faden(f, besteDrehung(f))).anteil;
    expect(alle.filter((f) => anteil(f) > 0.95)).toEqual(['flachs']);
  });
  it('Losgelassen dreht er sich auf und verliert seine Kraft', () => {
    const l = frei(1, 3);
    expect(3 - l.nr).toBeLessThan(0.05);
    expect(steht(l, 1, 3)).toBe(true);
    expect(kilo({ faser: 'flachs', straenge: 1, ns: 3, nr: l.nr })).toBeLessThan(30);
  });
});
describe('Das Seil', () => {
  it('Gedrehte Stränge legen sich von selbst gegenläufig umeinander und bleiben stehen', () => {
    for (const n of [2, 3]) {
      const l = frei(n, 3);
      expect(l.nr).toBeCloseTo(2, 1);
      expect(l.nr).toBeCloseTo(ruhelage(n, 3), 1);
      expect(steht(l, n, 3)).toBe(true);
    }
  });
  it('Auch falsch herum geschlagen kehrt es sich um', () =>
    expect(frei(3, 3, { nr: -2, v: 0 }).nr).toBeCloseTo(2, 1));
  it('Mit freiem Ende hält es, wo ein einzelner Strang längst auseinandergleitet', () => {
    for (const f of alle) {
      const drei = kilo({ faser: f, straenge: 3, ns: 3.2, nr: ruhelage(3, 3.2) }),
        eins = kilo({ faser: f, straenge: 1, ns: 3.2, nr: ruhelage(1, 3.2) });
      expect(drei).toBeGreaterThan(20 * eins);
    }
  });
  it('So eng wie möglich geschlagen bleiben rund zwei Drittel der Stranglänge übrig', () => {
    for (const [n, soll] of [
      [2, 0.63],
      [3, 0.68],
      [4, 0.69],
    ] as const)
      expect(seilLaenge(n, meisterSchlag(n), meisterSchlag(n) * 1.2) / strangLaenge(0)).toBeCloseTo(soll, 1);
    expect(strangLaenge(0)).toBe(STUECK);
  });
});
