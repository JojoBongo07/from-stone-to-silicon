import { describe, expect, it } from 'vitest';
import { effektiv, generator, kurbelzahl, lampenleistung, laufeGenerator, laufeMotor, motor, type Generator, type Motor } from '../../src/labor/modelle/elektrisch.ts';
import { lampen, loeseNetz, untersuche, type Brett, type Teil } from '../../src/labor/modelle/stromkreis.ts';

const drehe = (w: Partial<Generator>, s = 6): Generator => {
  const g = Object.assign(generator(), w);
  for (let t = 0; t < s; t += 1 / 60) laufeGenerator(g, 1 / 60);
  return g;
};
describe('Generator', () => {
  it('gibt ohne Bewegung keine Spannung', () => {
    const g = drehe({ hand: 0 });
    expect(effektiv(g.volt)).toBe(0);
  });
  it('dreht bei gleicher Kraft leichter, wenn kein Strom fließt', () => {
    const an = drehe({ hand: 8, windungen: 300 }), aus = drehe({ hand: 8, windungen: 300, zu: false });
    expect(kurbelzahl(aus)).toBeGreaterThan(kurbelzahl(an) * 1.5);
  });
  it('bringt die Lampe in erreichbaren Bereichen zum vollen Leuchten', () => {
    const g = drehe({ hand: 6, windungen: 200 });
    expect(lampenleistung(g)).toBeGreaterThan(2.7);
    expect(kurbelzahl(g)).toBeLessThan(140);
  });
  it('erreicht mit mehr Windungen dieselbe Helligkeit bei halber Drehzahl', () => {
    const finde = (windungen: number): Generator => {
      for (let hand = 1; hand <= 20; hand += 0.5) {
        const g = drehe({ hand, windungen });
        if (lampenleistung(g) >= 2.7) return g;
      }
      throw new Error('nicht erreichbar');
    };
    expect(kurbelzahl(finde(600))).toBeLessThan(kurbelzahl(finde(200)) * 0.55);
  });
  it('erhält die Energie: Lampe bekommt weniger als die Hand leistet', () => {
    const g = drehe({ hand: 9, windungen: 300 }, 10);
    const hand = g.hand * 0.15 * (g.w / 8);
    expect(lampenleistung(g)).toBeLessThan(hand);
  });
});

const fahre = (m: Motor, s: number, jeder?: (m: Motor) => void): Motor => {
  for (let t = 0; t < s; t += 1 / 60) {
    jeder?.(m);
    laufeMotor(m, 1 / 60);
  }
  return m;
};
describe('Gleichstrommotor', () => {
  it('bleibt ohne Umpolen stehen', () => {
    const m = fahre(motor(), 30);
    expect(Math.abs(m.w)).toBeLessThan(0.5);
    expect(Math.abs(Math.cos(m.winkel))).toBeLessThan(0.3);
    expect(m.winkel).toBeLessThan(2 * Math.PI);
  });
  it('läuft, wenn von Hand kurz nach dem Totpunkt umgepolt wird', () => {
    const m = fahre(motor(), 6, (x) => (x.pol = Math.cos(x.winkel - 0.1) >= 0 ? 1 : -1));
    expect(m.winkel / (2 * Math.PI)).toBeGreaterThan(3);
  });
  it('dreht mit Stromwender von selbst und schneller bei mehr Spannung', () => {
    const a = fahre(Object.assign(motor(), { wender: true, spannung: 3 }), 6), b = fahre(Object.assign(motor(), { wender: true, spannung: 6 }), 6);
    expect(a.w).toBeGreaterThan(12);
    expect(b.w).toBeGreaterThan(a.w * 1.7);
    expect(b.w).toBeLessThan(80);
  });
  it('zieht unter Last mehr Strom und dreht langsamer', () => {
    const leer = fahre(Object.assign(motor(), { wender: true, spannung: 4.5 }), 6), last = fahre(Object.assign(motor(), { wender: true, spannung: 4.5, last: 0.08 }), 6);
    expect(last.w).toBeLessThan(leer.w);
    expect(last.w).toBeGreaterThan(5);
    expect(last.mittel).toBeGreaterThan(leer.mittel * 2);
  });
});

describe('Stromkreis', () => {
  const ring = (oben: Record<string, Teil>): Brett => ({ '0,0,s': { art: 'batterie' }, '0,1,w': { art: 'draht' }, '1,1,w': { art: 'draht' }, '2,0,s': { art: 'draht' }, ...oben });
  it('lässt eine Lampe voll leuchten und rechnet nach Ohm', () => {
    const b = ring({ '0,0,w': { art: 'lampe' }, '1,0,w': { art: 'draht' } });
    expect(lampen(b)['0,0,w']).toBeCloseTo(1, 1);
    expect(loeseNetz(b).batteriestrom).toBeCloseTo(4.5 / 15.43, 2);
  });
  it('halbiert den Strom in der Reihe', () => {
    const b = ring({ '0,0,w': { art: 'lampe' }, '1,0,w': { art: 'lampe' } });
    expect(untersuche(b)).toMatchObject({ leuchtet: 2, reihe: true, neben: false });
  });
  it('gibt nebeneinander beiden volle Kraft und erkennt den Schalter im Zweig', () => {
    const b: Brett = { '0,0,s': { art: 'batterie' }, '0,0,w': { art: 'draht' }, '0,1,w': { art: 'draht' }, '1,0,s': { art: 'lampe' }, '1,0,w': { art: 'schalter', zu: true }, '1,1,w': { art: 'draht' }, '2,0,s': { art: 'lampe' } };
    expect(untersuche(b)).toMatchObject({ leuchtet: 2, neben: true, reihe: false, schalter: true });
  });
  it('erkennt Kurzschluss und offene Kreise', () => {
    expect(loeseNetz(ring({ '0,0,w': { art: 'draht' }, '1,0,w': { art: 'draht' } })).kurzschluss).toBe(true);
    expect(loeseNetz(ring({ '0,0,w': { art: 'lampe' } })).batteriestrom).toBeLessThan(1e-6);
  });
  it('erfüllt die Knotenregel', () => {
    const b: Brett = { '0,0,s': { art: 'batterie' }, '0,0,w': { art: 'draht' }, '0,1,w': { art: 'draht' }, '1,0,s': { art: 'lampe' }, '1,0,w': { art: 'widerstand' }, '1,1,w': { art: 'draht' }, '2,0,s': { art: 'lampe' } };
    const { strom } = loeseNetz(b);
    expect(strom['0,0,w']!).toBeCloseTo(strom['1,0,s']! + strom['1,0,w']!, 6);
  });
});
