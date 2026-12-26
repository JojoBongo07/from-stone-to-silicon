import { describe, expect, it } from 'vitest';
import { baueStationen, baueWeg } from '../../src/ansichten/karte/kartenbild.ts';
import type { MapPoint, TechCore } from '../../src/content/types.ts';
import { entzerrt } from '../../src/karte/entzerren.ts';
import { KARTE_B, MITTE, PAZIFIK, mitteFuer, punkt } from '../../src/karte/projektion.ts';
import kern from '../../src/generated/de/core.json';
import punkte from '../../src/generated/de/punkte.json';

const l = punkte as unknown as MapPoint[],
  techs = new Map((kern.tech as unknown as TechCore[]).map((t) => [t.id, t]));
const je = new Map<string, MapPoint[]>();
for (const p of l) je.set(p.tech, [...(je.get(p.tech) ?? []), p]);
const weite = (o: readonly MapPoint[], mitte: number): number => {
  const x = o.map((p) => punkt(p.lon, p.lat, mitte)[0]);
  return Math.max(...x) - Math.min(...x);
};

describe('Mittelmeridian der Karte', () => {
  it('rückt den Pazifik in die Mitte, wenn der Rand einen Weg zerreißt', () => {
    for (const id of ['navigation', 'auslegerkanu']) {
      const o = je.get(id)!;
      expect(mitteFuer(o), id).toBe(PAZIFIK);
      expect(weite(o, PAZIFIK), id).toBeLessThan(KARTE_B * 0.3);
    }
  });
  it('bleibt sonst bei der gewöhnlichen Karte', () => {
    for (const id of ['papier', 'kartoffel', 'transistor', 'smartphone', 'trommelsprache'])
      expect(mitteFuer(je.get(id)!), id).toBe(MITTE);
    expect(mitteFuer([])).toBe(MITTE);
    expect(mitteFuer([{ lon: 178, lat: -18 }])).toBe(MITTE);
  });
  it('zeigt jeden Weg höchstens über drei Viertel der Erde', () => {
    for (const [id, o] of je) expect(weite(o, mitteFuer(o)), id).toBeLessThan(KARTE_B * 0.75);
  });
});

describe('Ortsmarken', () => {
  it('stehen nie übereinander und nah am wahren Ort', () => {
    for (const [id, o] of je) {
      const z = entzerrt(
        o.map((p, n) => ({ n, p: punkt(p.lon, p.lat, mitteFuer(o)) })),
        23,
      );
      for (const a of z) {
        expect(Math.hypot(a.z[0] - a.p[0], a.z[1] - a.p[1]), id).toBeLessThan(60);
        for (const b of z)
          if (a.n < b.n)
            expect(Math.hypot(a.z[0] - b.z[0], a.z[1] - b.z[1]), `${id} ${a.n}/${b.n}`).toBeGreaterThan(20);
      }
    }
  });
});

describe('Wege', () => {
  const st = baueStationen(
    l,
    (j) => j,
    (id) => techs.get(id),
    () => '#fff',
  );
  it('haben Bögen nur zu Orten der Verbreitung', () => {
    for (const id of je.keys()) {
      const w = baueWeg(st, id);
      expect(w.orte.length).toBe(je.get(id)!.length);
      for (const b of w.boegen) expect(st[b.nach]!.art).toBe('verbreitung');
    }
  });
});
