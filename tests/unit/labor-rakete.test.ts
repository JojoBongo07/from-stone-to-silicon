import { describe, expect, it } from 'vitest';
import {
  BERG,
  ERDE,
  Flug,
  STARTMASSE,
  bahn,
  baue,
  fluchttempo,
  kreistempo,
  tempovorrat,
  verlauf,
  wirf,
} from '../../src/labor/modelle/rakete.ts';

function fliege(stufen: number, last: number, lenke?: (f: Flug) => number): Flug {
  const f = new Flug(stufen, last);
  while (f.stand === 'flug' && f.zeit < 4000) {
    f.neigung = lenke ? lenke(f) : f.empfehlung();
    f.schritt(0.25);
  }
  return f;
}

describe('Bahnen', () => {
  it('kennt Kreis- und Fluchttempo', () => {
    expect(kreistempo(0)).toBeCloseTo(7.91, 2);
    expect(fluchttempo(0)).toBeCloseTo(11.19, 2);
    const k = bahn(ERDE + 200, 0, kreistempo(200));
    expect(k.e).toBeCloseTo(0, 5);
    expect(k.umlauf / 60).toBeCloseTo(88.5, 0);
    const ellipse = bahn(ERDE + 200, 0, 9);
    expect(ellipse.tief).toBeCloseTo(200, 3);
    expect(ellipse.hoch).toBeGreaterThan(5000);
  });
  it('läuft vom Ort aus in die richtige Richtung weiter', () => {
    const v = verlauf(ERDE + 100, 2, 3);
    expect(v[0]![1]).toBeCloseTo(ERDE + 100, 6);
    expect(v[4]![1]).toBeGreaterThan(ERDE + 100);
    expect(v[v.length - 1]![1]).toBe(ERDE);
    // Kurzer Wurf: genug Punkte, und die Weite stimmt mit dem Wurf über ebenem Boden überein
    const kurz = verlauf(ERDE, 0.5, 0.5),
      weite = kurz[kurz.length - 1]![0] * ERDE;
    expect(kurz.length).toBeGreaterThan(200);
    expect(weite).toBeGreaterThan(50);
    expect(weite).toBeLessThan(54);
  });
  it('lässt Newtons Kugel fallen, kreisen oder verschwinden', () => {
    expect(wirf(3).ende).toBe('boden');
    expect(wirf(6).weite).toBeGreaterThan(wirf(3).weite);
    expect(wirf(kreistempo(BERG)).ende).toBe('umlauf');
    expect(wirf(9.5).ende).toBe('umlauf');
    expect(wirf(fluchttempo(BERG) + 0.01).ende).toBe('fort');
  });
});
describe('Rakete', () => {
  it('besteht fast ganz aus Treibstoff', () => {
    const s = baue(2, 1),
      m = s.reduce((a, x) => a + x.leer + x.sprit, 0);
    expect(m).toBeCloseTo(STARTMASSE, 6);
    expect(s.reduce((a, x) => a + x.sprit, 0) / m).toBeCloseTo(0.92, 6);
    expect(tempovorrat(baue(1, 1), 1)).toBeLessThan(8);
    expect(tempovorrat(baue(2, 1), 1)).toBeGreaterThan(10);
  });
  it('kommt mit einer Stufe in den Raum, aber mit keiner Neigung in den Umlauf', () => {
    expect(fliege(1, 0.1).stand).toBe('boden');
    expect(fliege(1, 0.1).hoechste).toBeGreaterThan(100);
    for (const ende of [60, 75, 85, 92])
      for (const hoehe of [40, 90, 200])
        expect(
          fliege(1, 0.1, (f) => ende * Math.min(1, Math.max(0, f.hoehe - 0.6) / hoehe) ** 0.5).stand,
        ).toBe('boden');
  });
  it('erreicht mit zwei Stufen den Umlauf und trägt mit drei mehr', () => {
    for (const last of [0.084, 1, 3]) expect(fliege(2, last).stand, `${last} t`).toBe('umlauf');
    expect(fliege(2, 5).stand).toBe('boden');
    expect(fliege(3, 5).stand).toBe('umlauf');
  });
  it('fällt senkrecht geflogen wieder herunter', () => {
    const f = fliege(2, 5, () => 0);
    expect(f.hoechste).toBeGreaterThan(1000);
    expect(f.stand).toBe('boden');
  });
});
