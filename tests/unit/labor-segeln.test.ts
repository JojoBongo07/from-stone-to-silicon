import { describe, expect, it } from 'vitest';
import {
  BOOTE,
  besteStellung,
  besterLuv,
  gleichgewicht,
  kraefte,
  polare,
  schnellster,
  schritt,
  weg,
  type BootId,
} from '../../src/labor/modelle/segeln.ts';
import { START, ZIEL, imWasser, karte, ort, ufer } from '../../src/labor/versuche/segeln.bild.ts';

const ids = Object.keys(BOOTE) as BootId[];

describe('Segeln', () => {
  it('hält Kurs und Höhe der Nachbauten ein', () => {
    // Zwölf Nachbauten mit Rahsegel: 60 bis 70 Grad am Wind (Whitewright 2011)
    expect(besterLuv('kauf').kurs).toBeGreaterThanOrEqual(57);
    expect(besterLuv('kauf').kurs).toBeLessThanOrEqual(70);
    expect(besterLuv('kauf').luv).toBeGreaterThan(1);
    expect(besterLuv('kauf').luv).toBeLessThan(2);
    // Doppelkanus: etwa 75 Grad wirklicher Weg (Finney 1977)
    expect(besterLuv('kanu').winkel).toBeGreaterThan(71);
    expect(besterLuv('kanu').winkel).toBeLessThan(77);
  });
  it('macht zwischen Rah- und Lateinersegel kaum einen Unterschied', () => {
    expect(Math.abs(besterLuv('kauf').luv - besterLuv('latein').luv)).toBeLessThan(0.3);
  });
  it('lässt das Flussboot keine Höhe gewinnen, die Yacht dafür dreimal so viel', () => {
    expect(besterLuv('fluss').luv).toBeLessThan(0);
    expect(besterLuv('yacht').luv).toBeGreaterThan(2.5 * besterLuv('kauf').luv);
  });
  it('fährt quer zum Wind schneller als davor und nie direkt dagegen', () => {
    for (const id of ids) {
      const p = polare(id),
        s = schnellster(id);
      expect(s.kurs, id).toBeGreaterThan(80);
      expect(s.kurs, id).toBeLessThan(125);
      expect(s.fahrt, id).toBeGreaterThan(p.at(-1)!.fahrt);
      expect(p[0]!.luv, id).toBeLessThan(0);
      expect(p[5]!.luv, id).toBeLessThan(0);
    }
  });
  it('treibt immer nach Lee ab und bleibt endlich', () => {
    for (const id of ids)
      for (let k = 0; k <= 180; k += 15) {
        const l = gleichgewicht(BOOTE[id], k);
        expect(Number.isFinite(l.v + l.u), `${id} ${k}`).toBe(true);
        expect(l.u, `${id} ${k}`).toBeGreaterThanOrEqual(-1e-6);
        if (k >= 60) expect(weg(k, l).winkel, `${id} ${k}`).toBeGreaterThanOrEqual(k - 1e-6);
      }
  });
  it('belohnt die richtige Segelstellung', () => {
    const b = BOOTE.kauf,
      v = (st: number | null) => gleichgewicht(b, 95, st).v;
    expect(v(null)).toBeGreaterThan(6);
    const beste = Math.max(...[40, 45, 50, 55, 60].map(v));
    expect(beste).toBeGreaterThan(5.95);
    expect(v(85)).toBeLessThan(0.6 * beste);
    const l = gleichgewicht(b, 95),
      wa = kraefte(b, 95, l, null).wa;
    expect(besteStellung(b, wa)).toBeGreaterThan(b.eng);
    expect(besteStellung(b, wa)).toBeLessThan(75);
  });
  it('kommt mit kleinen und großen Zeitschritten zum selben Ergebnis', () => {
    const lauf = (dt: number) => {
      let l = { v: 0, u: 0 };
      for (let t = 0; t < 14; t += dt) l = schritt(BOOTE.kauf, 70, l, null, dt);
      return l.v;
    };
    expect(lauf(0.016)).toBeCloseTo(lauf(0.16), 1);
  });
});

describe('Bucht', () => {
  it('legt beide Häfen ins Wasser und lässt überall Platz zum Kreuzen', () => {
    expect(imWasser(START)).toBe(true);
    expect(imWasser(ZIEL)).toBe(true);
    for (let y = -1.9; y <= 1.9; y += 0.1) expect(ufer(y, 1) - ufer(y, -1)).toBeGreaterThan(1.6);
  });
  it('rechnet Bildpunkte in Seemeilen und zurück', () => {
    for (const [b, h] of [
      [976, 762],
      [390, 304],
    ] as const) {
      const k = karte(b, h),
        [x, y] = ort(k, b, h, k.x([0.7, -1.2]), k.y([0.7, -1.2]));
      expect(x).toBeCloseTo(0.7, 6);
      expect(y).toBeCloseTo(-1.2, 6);
    }
  });

  it('vor dem Wind bleibt die Fahrt stetig, und ein dicht geholtes Segel zieht dort schlechter', () => {
    for (const id of Object.keys(BOOTE) as BootId[]) {
      // Knick statt Steigung prüfen: Die Kurve darf fallen, aber nicht springen
      const f = polare(id)
        .filter((x) => x.kurs >= 165)
        .map((x) => x.fahrt);
      for (let i = 2; i < f.length; i++)
        expect(Math.abs(f[i]! - 2 * f[i - 1]! + f[i - 2]!), `${id} bei ${165 + 3 * i}`).toBeLessThan(0.08);
    }
    const quer = gleichgewicht(BOOTE.kauf, 180, 90).v,
      dicht = gleichgewicht(BOOTE.kauf, 180, 40).v;
    expect(dicht).toBeLessThan(quer - 0.8);
  });
});
