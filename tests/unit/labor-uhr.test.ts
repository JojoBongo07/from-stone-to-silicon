import { describe, expect, it } from 'vitest';
import {
  ANKER,
  KRONE,
  PENDEL0,
  WAAG0,
  ZAEHNE,
  anker,
  gOrt,
  gang,
  klaue,
  pendelschlag,
  schwere,
  sekundenpendel,
  tag,
  waagbewegung,
  waagschlag,
} from '../../src/labor/modelle/uhr.ts';

const G = Math.PI / 180;
/** Abstand vom Rand eines Vielecks, negativ innen */
function abstand(p: [number, number][], x: number, y: number): number {
  let innen = false,
    d = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [x1, y1] = p[i]!,
      [x2, y2] = p[j]!;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) innen = !innen;
    const l = (x2 - x1) ** 2 + (y2 - y1) ** 2,
      t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / l));
    d = Math.min(d, Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)));
  }
  return innen ? -d : d;
}

describe('Gang der Uhren', () => {
  it('rechnet mit der Schwere am Ort', () => {
    expect(schwere(0)).toBeCloseTo(9.7803, 4);
    expect(schwere(90)).toBeCloseTo(9.8322, 4);
    expect(sekundenpendel(gOrt('paris'))).toBeCloseTo(0.9938, 4);
  });
  it('lässt eine Pariser Uhr in Cayenne gut zwei Minuten nachgehen, in Lappland vor', () => {
    const p = { ...PENDEL0, l: sekundenpendel(gOrt('paris')) };
    expect(Math.abs(gang(pendelschlag(p, gOrt('paris')), 1))).toBeLessThan(0.1);
    const c = gang(pendelschlag(p, gOrt('cayenne')), 1);
    expect(c).toBeLessThan(-120);
    expect(c).toBeGreaterThan(-135);
    const l = gang(pendelschlag(p, gOrt('pello')), 1);
    expect(l).toBeGreaterThan(55);
    expect(l).toBeLessThan(68);
    // Das Pendel muss dort knapp drei Millimeter kürzer sein
    expect((sekundenpendel(gOrt('paris')) - sekundenpendel(gOrt('cayenne'))) * 1000).toBeCloseTo(2.9, 1);
  });
  it('kümmert sich beim Pendel kaum um Gewichte, bei der Waag sehr', () => {
    const g = gOrt('paris'),
      p = { ...PENDEL0, l: sekundenpendel(g) };
    expect(pendelschlag({ ...p, linse: 8 }, g)).toBe(pendelschlag(p, g));
    expect(Math.abs(gang(pendelschlag({ ...p, antrieb: p.antrieb * 2 }, g), 1))).toBeLessThan(8);
    expect(gang(waagschlag({ ...WAAG0, antrieb: WAAG0.antrieb * 2 }), 1.5) / 3600).toBeCloseTo(9.94, 1);
    expect(waagschlag({ ...WAAG0, arm: 0.25 })).toBeGreaterThan(waagschlag(WAAG0));
  });
  it('streut an einem Tag bei der Waag um Minuten, beim Pendel um Sekunden', () => {
    const g = gOrt('paris'),
      t = Array.from({ length: 200 }, (_, s) => tag({ ...PENDEL0, l: sekundenpendel(g) }, WAAG0, g, s + 1)),
      mittel = (l: number[]): number => l.reduce((a, b) => a + Math.abs(b), 0) / l.length;
    expect(mittel(t.map((x) => x.waag)) / 60).toBeGreaterThan(5);
    expect(mittel(t.map((x) => x.waag)) / 60).toBeLessThan(15);
    expect(Math.max(...t.map((x) => Math.abs(x.pendel)))).toBeLessThan(6);
  });
});

describe('Ankerhemmung', () => {
  it('rückt je Schlag einen halben Zahn weiter, und kein Zahn dringt in den Anker', () => {
    for (const weit of [1.6, 2, 2.9]) {
      const k = [klaue(true, weit), klaue(false, weit)];
      let naechste = Infinity;
      for (let i = 0; i < 800; i++) {
        const { phi, psi } = anker(i / 400, weit);
        for (let z = 0; z < ZAEHNE; z++) {
          const w = (135 - psi + z * 12) * G,
            x = Math.cos(w),
            y = Math.sin(w) - ANKER,
            c = Math.cos(-phi * G),
            s = Math.sin(-phi * G);
          for (const q of k) {
            const d = abstand(q, x * c - y * s, x * s + y * c);
            expect(d).toBeGreaterThan(-0.0006);
            naechste = Math.min(naechste, Math.abs(d));
          }
        }
      }
      expect(naechste).toBeLessThan(0.0005);
    }
    expect(anker(2, 2).psi - anker(0, 2).psi).toBeCloseTo(12, 6);
    expect(anker(0.9999, 2).psi).toBeCloseTo(6, 3);
  });
  it('bewegt sich ohne Sprung', () => {
    for (let i = 1; i < 4000; i++) {
      const a = anker(i / 1000, 2),
        b = anker((i - 1) / 1000, 2);
      expect(a.psi - b.psi).toBeGreaterThanOrEqual(-1e-9);
      expect(a.psi - b.psi).toBeLessThan(0.12);
      expect(Math.abs(a.phi - b.phi)).toBeLessThan(0.01);
    }
  });
});

describe('Spindelhemmung', () => {
  it('stößt das Kronrad erst zurück und lässt dann einen halben Zahn durch', () => {
    const halb = 180 / KRONE.zaehne;
    expect(waagbewegung(1).psi - waagbewegung(0).psi).toBeCloseTo(halb, 6);
    let zurueck = false,
      weitester = 0;
    for (let i = 1; i < 3000; i++) {
      const a = waagbewegung(i / 1000),
        b = waagbewegung((i - 1) / 1000);
      if (a.psi < b.psi - 1e-6) zurueck = true;
      expect(Math.abs(a.psi - b.psi)).toBeLessThan(0.4);
      expect(Math.abs(a.chi - b.chi)).toBeLessThan(0.3);
      weitester = Math.max(weitester, Math.abs(a.chi));
    }
    expect(zurueck).toBe(true);
    expect(weitester).toBeGreaterThan(45);
    expect(weitester).toBeLessThan(55);
  });
});
