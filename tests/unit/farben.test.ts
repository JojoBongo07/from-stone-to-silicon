import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  hexToLinear,
  interferenzLinear,
  kontrast,
  toOklch,
  zeitfarbe,
} from '../../src/design/interferenz.ts';

const kern = JSON.parse(
  readFileSync(new URL('../../src/generated/de/core.json', import.meta.url), 'utf8'),
) as { epochen: { id: string; gamma: number }[] };
const farben = kern.epochen.map((e) => ({ id: e.id, ...zeitfarbe(e.gamma) }));
const FEUERSTEIN = '#1b2025',
  KREIDE = '#e4e8e5';

describe('Zeitfarben', () => {
  it('folgen der Michel-Lévy-Reihe: ohne Gangunterschied schwarz, dann Grau, Gelb, Rot, Blau', () => {
    expect(interferenzLinear(0)).toEqual([0, 0, 0]);
    const grau = toOklch(interferenzLinear(150)),
      gelb = interferenzLinear(430),
      rot = interferenzLinear(530),
      blau = interferenzLinear(640);
    expect(grau[1], 'erste Ordnung ist fast unbunt').toBeLessThan(0.05);
    expect(gelb[0] > gelb[2] && gelb[1] > gelb[2]).toBe(true);
    expect(rot[0] > rot[1]).toBe(true);
    expect(blau[2] > blau[0] && blau[2] > blau[1]).toBe(true);
  });
  it('bleiben auf beiden Gründen lesbar (WCAG AA, 4,5 : 1)', () => {
    for (const f of farben) {
      expect(kontrast(f.kreide, KREIDE), `${f.id} auf Kreide`).toBeGreaterThanOrEqual(4.5);
      expect(kontrast(f.flint, FEUERSTEIN), `${f.id} auf Feuerstein`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('unterscheiden benachbarte Epochen', () => {
    const lab = (hex: string): [number, number, number] => {
      const [l, c, h] = toOklch(hexToLinear(hex)),
        r = (h * Math.PI) / 180;
      return [l, c * Math.cos(r), c * Math.sin(r)];
    };
    farben.slice(1).forEach((f, i) => {
      const [a, b] = [lab(f.flint), lab(farben[i]!.flint)];
      expect(
        100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
        `${farben[i]!.id} und ${f.id}`,
      ).toBeGreaterThan(5);
    });
  });
});
