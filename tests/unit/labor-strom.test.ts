import { describe, expect, it } from 'vitest';
import {
  dauerstrom,
  effektiv,
  generator,
  kurbelzahl,
  lampenleistung,
  laufeGenerator,
  laufeMotor,
  motor,
  type Generator,
  type Motor,
} from '../../src/labor/modelle/elektrisch.ts';
import { lampen, loeseNetz, untersuche, type Brett, type Teil } from '../../src/labor/modelle/stromkreis.ts';
import {
  AUFGABEN,
  ohne,
  pruefe,
  rechne,
  type Gatter,
  type GatterArt,
  type Schaltung,
} from '../../src/labor/modelle/logik.ts';
import { PROGRAMME, kodiere, laufe, nimmtMal, zaehltAb } from '../../src/labor/modelle/prozessor.ts';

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
    const an = drehe({ hand: 8, windungen: 300 }),
      aus = drehe({ hand: 8, windungen: 300, zu: false });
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
  it('zieht unter Last mehr Strom, bei jeder Spannung lässt sich der Leerlauf verdoppeln', () => {
    for (const spannung of [1.5, 3, 4.5, 6]) {
      const leer = dauerstrom(spannung);
      expect(dauerstrom(spannung, 0.02)).toBeGreaterThan(leer);
      expect(
        Array.from({ length: 24 }, (_, i) => (i + 1) / 100).some(
          (last) => dauerstrom(spannung, last) >= 2 * leer,
        ),
      ).toBe(true);
    }
    expect(dauerstrom(6)).toBeGreaterThan(dauerstrom(3));
  });
  it('läuft, wenn von Hand kurz nach dem Totpunkt umgepolt wird', () => {
    const m = fahre(motor(), 6, (x) => (x.pol = Math.cos(x.winkel - 0.1) >= 0 ? 1 : -1));
    expect(m.winkel / (2 * Math.PI)).toBeGreaterThan(3);
  });
  it('dreht mit Stromwender von selbst und schneller bei mehr Spannung', () => {
    const a = fahre(Object.assign(motor(), { wender: true, spannung: 3 }), 6),
      b = fahre(Object.assign(motor(), { wender: true, spannung: 6 }), 6);
    expect(a.w).toBeGreaterThan(12);
    expect(b.w).toBeGreaterThan(a.w * 1.7);
    expect(b.w).toBeLessThan(80);
  });
  it('zieht unter Last mehr Strom und dreht langsamer', () => {
    const leer = fahre(Object.assign(motor(), { wender: true, spannung: 4.5 }), 6),
      last = fahre(Object.assign(motor(), { wender: true, spannung: 4.5, last: 0.08 }), 6);
    expect(last.w).toBeLessThan(leer.w);
    expect(last.w).toBeGreaterThan(5);
    expect(last.mittel).toBeGreaterThan(leer.mittel * 2);
  });
});

describe('Stromkreis', () => {
  const ring = (oben: Record<string, Teil>): Brett => ({
    '0,0,s': { art: 'batterie' },
    '0,1,w': { art: 'draht' },
    '1,1,w': { art: 'draht' },
    '2,0,s': { art: 'draht' },
    ...oben,
  });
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
    const b: Brett = {
      '0,0,s': { art: 'batterie' },
      '0,0,w': { art: 'draht' },
      '0,1,w': { art: 'draht' },
      '1,0,s': { art: 'lampe' },
      '1,0,w': { art: 'schalter', zu: true },
      '1,1,w': { art: 'draht' },
      '2,0,s': { art: 'lampe' },
    };
    expect(untersuche(b)).toMatchObject({ leuchtet: 2, neben: true, reihe: false, schalter: true });
  });
  it('erkennt Kurzschluss und offene Kreise', () => {
    expect(loeseNetz(ring({ '0,0,w': { art: 'draht' }, '1,0,w': { art: 'draht' } })).kurzschluss).toBe(true);
    expect(loeseNetz(ring({ '0,0,w': { art: 'lampe' } })).batteriestrom).toBeLessThan(1e-6);
  });
  it('erfüllt die Knotenregel', () => {
    const b: Brett = {
      '0,0,s': { art: 'batterie' },
      '0,0,w': { art: 'draht' },
      '0,1,w': { art: 'draht' },
      '1,0,s': { art: 'lampe' },
      '1,0,w': { art: 'widerstand' },
      '1,1,w': { art: 'draht' },
      '2,0,s': { art: 'lampe' },
    };
    const { strom } = loeseNetz(b);
    expect(strom['0,0,w']!).toBeCloseTo(strom['1,0,s']! + strom['1,0,w']!, 6);
  });
});

describe('Logik', () => {
  const g = (id: number, art: GatterArt, ...ein: string[]): Gatter => ({ id, art, s: 0, z: 0, ein });
  const loesungen: Record<string, Schaltung> = {
    nicht: { gatter: [g(1, 'nand', 'A', 'A')], aus: ['g1'] },
    und: { gatter: [g(1, 'nand', 'A', 'B'), g(2, 'nand', 'g1', 'g1')], aus: ['g2'] },
    oder: { gatter: [g(1, 'nicht', 'A'), g(2, 'nicht', 'B'), g(3, 'nand', 'g1', 'g2')], aus: ['g3'] },
    xor: {
      gatter: [
        g(1, 'nand', 'A', 'B'),
        g(2, 'nand', 'A', 'g1'),
        g(3, 'nand', 'g1', 'B'),
        g(4, 'nand', 'g2', 'g3'),
      ],
      aus: ['g4'],
    },
    addierer: { gatter: [g(1, 'und', 'A', 'B'), g(2, 'xor', 'A', 'B')], aus: ['g1', 'g2'] },
    speicher: {
      gatter: [g(1, 'nicht', 'A'), g(2, 'nicht', 'B'), g(3, 'nand', 'g1', 'g4'), g(4, 'nand', 'g2', 'g3')],
      aus: ['g3'],
    },
  };
  it.each(AUFGABEN.map((a) => [a.id, a] as const))('%s ist mit dem Vorrat lösbar', (id, a) => {
    const l = loesungen[id]!;
    expect(l.gatter.every((x) => a.vorrat.includes(x.art))).toBe(true);
    expect(pruefe(a, l).richtig).toBe(true);
  });
  it('lehnt falsche und unverbundene Schaltungen ab', () => {
    expect(pruefe(AUFGABEN[1]!, loesungen.nicht!).richtig).toBe(false);
    expect(pruefe(AUFGABEN[0]!, { gatter: [], aus: [null] }).richtig).toBe(false);
  });
  it('erkennt eine Schaltung, die schwingt', () => {
    expect(rechne({ gatter: [g(1, 'nicht', 'g1')], aus: ['g1'] }, {}).schwingt).toBe(true);
  });
  it('entfernt mit dem Gatter auch seine Drähte', () => {
    const s = ohne(loesungen.und!, 1);
    expect(s.gatter).toHaveLength(1);
    expect(s.gatter[0]!.ein).toEqual([null, null]);
  });
});

describe('Prozessor', () => {
  it('addiert zwei Zahlen', () => {
    const m = laufe([...PROGRAMME.addieren.zellen]);
    expect(m.aus).toEqual([5]);
    expect(m.halt).toBe(true);
    expect(m.befehle).toBe(4);
  });
  it('zählt rückwärts und nimmt mal, wenn das Programm stimmt', () => {
    const ab = [
      kodiere(1, 15),
      kodiere(7),
      kodiere(4, 14),
      kodiere(6, 5),
      kodiere(5, 1),
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      5,
    ];
    expect(zaehltAb(laufe(ab))).toBe(true);
    const mal = [
      kodiere(1, 15),
      kodiere(3, 14),
      kodiere(2, 15),
      kodiere(1, 13),
      kodiere(4, 12),
      kodiere(2, 13),
      kodiere(6, 8),
      kodiere(5, 0),
      kodiere(1, 15),
      kodiere(7),
      0,
      0,
      1,
      6,
      7,
      0,
    ];
    expect(nimmtMal(laufe(mal), mal)).toBe(true);
    expect(
      nimmtMal(laufe([kodiere(1, 15), kodiere(7), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 42]), [42]),
    ).toBe(false);
  });
  it('bricht endlose Programme ab und bleibt in den Daten stehen', () => {
    expect(laufe([...PROGRAMME.zaehlen.zellen], 100).halt).toBe(false);
    expect(laufe([200]).halt).toBe(true);
  });
  it('kann eigene Befehle als Zahlen verändern', () => {
    // Zelle 2 wird überschrieben: aus HALT (0) wird AUSGABE (112)
    const m = laufe([kodiere(1, 15), kodiere(2, 2), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 112]);
    expect(m.aus).toEqual([112]);
  });
});
