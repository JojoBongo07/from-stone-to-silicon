import { describe, expect, it } from 'vitest';
import {
  SCHEIBE,
  anteil,
  arbeit,
  dauer,
  flug,
  hoeheBei,
  hoeheVon,
  spannarbeit,
  tempo,
  trifft,
  zugkraft,
  type Schuss,
} from '../../src/labor/modelle/wurf.ts';

const s = (x: Partial<Schuss>): Schuss => ({
  geraet: 'hand',
  werfer: 'geuebt',
  m: 0.8,
  zug: 200,
  u: 1,
  ...x,
});

describe('Speer, Schleuder, Bogen', () => {
  it('trifft die gemessenen Geschwindigkeiten', () => {
    // Milks 2019: geübte Werfer, 760 bis 800 g, im Mittel 15,9 m/s, höchstens 20,1 m/s
    expect(tempo(s({}))).toBeGreaterThan(15.9);
    expect(tempo(s({}))).toBeLessThan(20.1);
    // Bebber 2023: 108 Ungeübte
    expect(tempo(s({ werfer: 'neu' }))).toBeCloseTo(9.8, 0);
    expect(tempo(s({ werfer: 'neu', geraet: 'schleuder', m: 0.2 }))).toBeCloseTo(16.2, 0);
    // Whittaker 2017: kaum über 35 m/s
    expect(tempo(s({ geraet: 'schleuder', m: 0.09 }))).toBeLessThan(35);
    // Einfache Holzbögen: 30 bis 60 m/s
    const pfeil = tempo(s({ geraet: 'bogen', m: 0.025 }));
    expect(pfeil).toBeGreaterThan(40);
    expect(pfeil).toBeLessThan(55);
  });
  it('macht leichte Würfe aus der Hand kaum schneller', () => {
    // Cross 2004: sechzigfache Masse, nur 2,4-mal langsamer
    const f = tempo(s({ m: 0.06 })) / tempo(s({ m: 3.6 }));
    expect(f).toBeGreaterThan(2.1);
    expect(f).toBeLessThan(2.7);
  });
  it('gibt dem Speer mehr Energie und dem Pfeil mehr Tempo', () => {
    const e = (x: Schuss): number => 0.5 * x.m * tempo(x) ** 2,
      speer = s({}),
      pfeil = s({ geraet: 'bogen', m: 0.025 });
    expect(e(speer)).toBeGreaterThan(90);
    expect(e(speer)).toBeLessThan(130);
    expect(e(pfeil)).toBeLessThan(e(speer) / 3);
    expect(tempo(pfeil)).toBeGreaterThan(2 * tempo(speer));
    // Für einen schweren Speer taugt der Bogen nicht
    expect(tempo(s({ geraet: 'bogen' }))).toBeLessThan(tempo(speer));
  });
  it('speichert beim Spannen die Fläche unter der Zugkraft', () => {
    let a = 0;
    for (let i = 0; i < 2000; i++) a += (zugkraft(200, (i + 0.5) / 2000) * 0.55) / 2000;
    expect(spannarbeit(200, 1)).toBeCloseTo(a, 2);
    expect(arbeit(s({ geraet: 'bogen' }))).toBeLessThan(spannarbeit(200, 1));
    expect(anteil('bogen', 0.06)).toBeCloseTo(0.75, 5);
    // Der Bogen gibt die Arbeit in wenigen Hundertstelsekunden ab
    expect(dauer(s({ geraet: 'bogen', m: 0.025 }))).toBeLessThan(0.03);
    expect(dauer(s({}))).toBeGreaterThan(0.1);
  });
  it('rechnet Flugbahnen, die zu den Aufgaben passen', () => {
    const weit = (x: Schuss, w: number): number => flug(tempo(x), w, x.m, hoeheVon(x.geraet)).weite;
    const beste = (x: Schuss): number => Math.max(...Array.from({ length: 51 }, (_, w) => weit(x, w)));
    expect(beste(s({}))).toBeGreaterThan(25);
    expect(beste(s({}))).toBeLessThan(40);
    expect(beste(s({ geraet: 'schleuder', m: 0.2 }))).toBeGreaterThan(65);
    expect(beste(s({ geraet: 'bogen', m: 0.025 }))).toBeGreaterThan(120);
    const treffer = (x: Schuss, d: number, bis = 50): boolean =>
      Array.from({ length: bis * 2 + 1 }, (_, i) => i / 2).some((w) =>
        trifft(flug(tempo(x), w, x.m, hoeheVon(x.geraet)), d),
      );
    expect(treffer(s({}), 15)).toBe(true);
    // 80 Meter: nicht aus der Hand, mit dem Bogen schon
    expect(treffer(s({ m: 0.1 }), 80)).toBe(false);
    expect(treffer(s({ geraet: 'bogen', m: 0.025 }), 80)).toBe(true);
    // Flach auf 30 Meter geht nur mit dem Pfeil
    expect(treffer(s({ geraet: 'bogen', m: 0.025 }), 30, 5)).toBe(true);
    expect(treffer(s({ geraet: 'schleuder', m: 0.1 }), 30, 5)).toBe(false);
  });
  it('kennt die Höhe an der Scheibe', () => {
    const f = flug(17, 20, 0.8, 1.85);
    expect(hoeheBei(f, 1000)).toBeNull();
    expect(hoeheBei(f, f.weite - 0.01)!).toBeLessThan(0.1);
    expect(SCHEIBE.r).toBeLessThan(SCHEIBE.hoehe);
  });
});
