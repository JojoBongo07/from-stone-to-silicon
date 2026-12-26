import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { rundeJahr, zeitskala } from '../../src/core/zeitskala.ts';
import { jahrText } from '../../src/core/time.ts';

const { epochen } = JSON.parse(readFileSync('src/generated/de/core.json', 'utf8')) as {
  epochen: { id: string; von: number }[];
};
const punkte = JSON.parse(readFileSync('src/generated/de/punkte.json', 'utf8')) as { jahr: number }[];
const z = zeitskala(epochen.map((e) => e.von));

describe('Zeitskala', () => {
  it('teilt den Streifen in gleich breite Epochen', () => {
    epochen.forEach((e, i) => expect(z.lage(e.von)).toBeCloseTo(i / epochen.length, 9));
    expect(z.lage(2027)).toBe(1);
    expect(z.lage(-9e9)).toBe(0);
    expect(z.epoche(0)).toBe(0);
    expect(z.epoche(1)).toBe(epochen.length - 1);
  });
  it('steigt streng an und lässt sich umkehren', () => {
    let davor = -1;
    for (let x = 0; x <= 1; x += 0.001) {
      const j = z.jahr(x),
        l = z.lage(j);
      expect(l).toBeCloseTo(x, 6);
      expect(l).toBeGreaterThan(davor);
      davor = l;
    }
  });
  it('verteilt die Fundorte brauchbar', () => {
    const faecher = new Array<number>(20).fill(0);
    for (const p of punkte) faecher[Math.min(19, Math.floor(z.lage(p.jahr) * 20))]!++;
    expect(Math.max(...faecher)).toBeLessThan(punkte.length * 0.16);
  });
  it('rundet passend zur Tiefe der Zeit', () => {
    expect(jahrText(rundeJahr(-1_834_567))).toBe('vor 1,8 Mio. Jahren');
    expect(jahrText(rundeJahr(-45_321))).toBe('vor 45\u202f000 Jahren');
    expect(jahrText(rundeJahr(-17_900))).toBe('vor 20\u202f000 Jahren');
    expect(jahrText(rundeJahr(-3217))).toBe('3200 v. Chr.');
    expect(rundeJahr(1455.4)).toBe(1455);
    expect(rundeJahr(633)).toBe(630);
  });
});
