import { describe, expect, it } from 'vitest';
import {
  ABRISS,
  GERAETE,
  auftriebsbeiwert,
  druck,
  kraefte,
  mindesttempo,
  stromlinien,
  teilung,
  umriss,
  wettlauf,
} from '../../src/labor/modelle/fluegel.ts';

const [gleiter, flyer, jet] = GERAETE as [(typeof GERAETE)[0], (typeof GERAETE)[0], (typeof GERAETE)[0]];
const profil = { woelbung: 0.05, dicke: 0.045 };

describe('Flügel', () => {
  it('trägt die drei Geräte bei ihrem überlieferten Tempo mit vernünftigem Winkel', () => {
    const winkel = (g: (typeof GERAETE)[0], v: number): number => {
      for (let a = -4; a <= ABRISS; a += 0.1) if (kraefte(g, v, a, g.woelbung).verhaeltnis >= 1) return a;
      return 99;
    };
    expect(winkel(flyer, 48)).toBeGreaterThan(0);
    expect(winkel(flyer, 48)).toBeLessThan(8);
    expect(winkel(gleiter, 42)).toBeLessThan(10);
    expect(winkel(jet, 830)).toBeLessThan(6);
  });
  it('trägt beim doppelten Tempo viermal so viel', () => {
    expect(kraefte(flyer, 60, 4, 0.05).auftrieb / kraefte(flyer, 30, 4, 0.05).auftrieb).toBeCloseTo(4, 6);
  });
  it('verliert jenseits des kritischen Winkels Auftrieb', () => {
    expect(auftriebsbeiwert(18, 0.05, 4)).toBeLessThan(0.7 * auftriebsbeiwert(ABRISS, 0.05, 4));
    expect(auftriebsbeiwert(12, 0.05, 4)).toBeGreaterThan(auftriebsbeiwert(6, 0.05, 4));
  });
  it('trägt auch als flaches Brett, wenn es angestellt ist', () => {
    expect(auftriebsbeiwert(0, 0, 4)).toBeCloseTo(0, 6);
    expect(auftriebsbeiwert(6, 0, 4)).toBeGreaterThan(0.3);
  });
  it('kennt ein Mindesttempo, bei dem Auftrieb und Gewicht gleich sind', () => {
    for (const g of GERAETE)
      expect(kraefte(g, mindesttempo(g, g.woelbung), ABRISS, g.woelbung).verhaeltnis).toBeCloseTo(1, 6);
    expect(mindesttempo(gleiter, gleiter.woelbung)).toBeGreaterThan(28);
    expect(mindesttempo(gleiter, gleiter.woelbung)).toBeLessThan(40);
  });
  it('führt die Luft nicht durch den Flügel und lenkt sie nach unten ab', () => {
    const u = umriss(profil, 8),
      t = teilung(profil, 8);
    const l = stromlinien(profil, 8, [t - 2, t - 0.5, t - 0.05, t + 0.05, t + 0.5, t + 2]);
    for (const s of l) {
      const ende = s.p[s.p.length - 1]!;
      expect(ende[1]).toBeLessThan(s.p[0]![1]);
      for (const [x, y] of s.p) {
        const oben = u.filter((q) => Math.abs(q[0] - x) < 0.06);
        if (oben.length > 2 && x > -1.8 && x < 1.8) {
          const hoch = Math.max(...oben.map((q) => q[1])),
            tief = Math.min(...oben.map((q) => q[1]));
          expect(y > hoch - 0.12 || y < tief + 0.12, `${x} ${y}`).toBe(true);
        }
      }
    }
  });
  it('bringt die Luft oben früher ans Ziel als unten', () => {
    const w = wettlauf(profil, 6);
    expect(w.zeitOben).toBeLessThan(w.zeitUnten * 0.85);
    // Ein symmetrisches Profil ohne Anstellung macht keinen Unterschied
    const s = wettlauf({ woelbung: 0, dicke: 0.1 }, 0);
    expect(s.zeitOben / s.zeitUnten).toBeCloseTo(1, 1);
  });
  it('saugt oben stärker, als es unten drückt', () => {
    const d = druck(profil, 6),
      u = umriss(profil, 6),
      mitte = (Math.max(...u.map((q) => q[1])) + Math.min(...u.map((q) => q[1]))) / 2;
    expect(mitte).toBeDefined();
    const oben = d.filter((x) => x.aussen[1] > 0.5),
      unten = d.filter((x) => x.aussen[1] < -0.5);
    const m = (l: typeof d): number => l.reduce((s, x) => s + x.cp, 0) / l.length;
    expect(m(oben)).toBeLessThan(-0.4);
    expect(m(unten)).toBeGreaterThan(-0.1);
  });
});
