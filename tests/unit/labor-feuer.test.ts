import { describe, expect, it } from 'vitest';
import { zufall } from '../../src/core/zufall.ts';
import {
  Bohrer,
  Feuer,
  MEHL,
  NASS,
  Nest,
  TROCKEN,
  VORRAT,
  reibung,
  schlag,
  type Brennholz,
} from '../../src/labor/modelle/feuer.ts';

function bohre(b: Bohrer, sekunden: number, druck: number, tempo: number): void {
  for (let t = 0; t < sekunden && !b.glut && b.kraft > 0; t += 0.05) b.schritt(0.05, druck, tempo);
}
function brenne(start: Brennholz[], sekunden = 900): Feuer {
  const f = new Feuer();
  start.forEach((a) => f.lege(a));
  f.zuende();
  for (let t = 0; t < sekunden && !f.aus; t += 0.5) f.schritt(0.5);
  return f;
}

describe('Reiben', () => {
  it('erzeugt Wärme im Verhältnis zu Druck und Tempo', () => {
    expect(reibung(60, 1)).toBeCloseTo(2 * reibung(30, 1), 9);
    expect(reibung(30, 2)).toBeCloseTo(2 * reibung(30, 1), 9);
  });
  it('gibt bei wenig Druck nur braunen Staub', () => {
    const b = new Bohrer('weich', TROCKEN);
    bohre(b, 60, 30, 0.8);
    expect(b.glut).toBe(false);
    expect(b.spitze).toBeLessThan(200);
  });
  it('gelingt mit ruhigem Anfang und Endspurt, nicht mit Vollgas', () => {
    const ruhig = new Bohrer('weich', TROCKEN);
    bohre(ruhig, 15, 40, 1);
    bohre(ruhig, 40, 60, 1.6);
    expect(ruhig.glut).toBe(true);
    expect(ruhig.zeit).toBeLessThan(45);
    const wild = new Bohrer('weich', TROCKEN);
    bohre(wild, 60, 110, 2.4);
    expect(wild.glut).toBe(false);
    expect(wild.kraft).toBe(0);
    expect(wild.mehl).toBeLessThan(MEHL);
  });
  it('bleibt in feuchtem Holz bei hundert Grad stehen', () => {
    const b = new Bohrer('weich', NASS);
    bohre(b, 30, 50, 1.2);
    expect(b.spitze).toBeGreaterThan(97);
    expect(b.spitze).toBeLessThan(112);
  });
  it('kommt mit hartem Holz nicht ans Ziel', () => {
    for (const [d, t] of [
      [50, 1.2],
      [70, 1.8],
      [40, 1.5],
    ] as const) {
      const b = new Bohrer('hart', TROCKEN);
      bohre(b, 120, d, t);
      expect(b.glut).toBe(false);
    }
  });
  it('erholt sich in der Pause', () => {
    const b = new Bohrer('weich', TROCKEN);
    bohre(b, 60, 110, 2.4);
    for (let i = 0; i < 400; i++) b.schritt(0.05, 60, 0);
    expect(b.kraft).toBeGreaterThan(VORRAT * 0.4);
    expect(b.spitze).toBeLessThan(120);
  });
});

describe('Schlagen', () => {
  const quote = (s: Parameters<typeof schlag>[0], z: Parameters<typeof schlag>[1]): number => {
    const w = zufall(3);
    return Array.from({ length: 2000 }, () => schlag(s, z, w)).filter((e) => e.glut).length / 2000;
  };
  it('zündet nur mit brennenden Funken und feinem Zunder', () => {
    expect(quote('feuerstein', 'schwamm')).toBe(0);
    expect(quote('pyrit', 'gras')).toBe(0);
    expect(quote('pyrit', 'schwamm')).toBeGreaterThan(0.09);
    expect(quote('stahl', 'schwamm')).toBeGreaterThan(quote('pyrit', 'schwamm') * 2);
  });
});

describe('Anblasen', () => {
  const blase = (v: number): Nest => {
    const n = new Nest();
    for (let t = 0; t < 60 && !n.flamme && !n.aus; t += 0.05) n.schritt(0.05, v);
    return n;
  };
  it('braucht das richtige Maß an Luft', () => {
    expect(blase(0).flamme).toBe(false);
    expect(blase(0).aus).toBe(false);
    expect(blase(2).flamme).toBe(true);
    expect(blase(5.5).aus).toBe(true);
  });
  it('bleibt im Bereich, den Messungen für schwelendes Holz angeben', () => {
    const n = blase(2);
    expect(n.T).toBeGreaterThan(450);
    expect(n.T).toBeLessThan(750);
  });
});

describe('Nachlegen', () => {
  it('steckt Dickes nur über Stufen an', () => {
    expect(brenne(['scheit', 'scheit']).zaehle('scheit', true)).toBe(0);
    expect(brenne(['reisig', 'aeste']).holz.find((s) => s.art === 'aeste')!.rest).toBe(1);
    expect(brenne(['reisig', 'reisig', 'aeste'], 200).zaehle('aeste', true)).toBe(1);
  });
  it('hält zwei Scheite, aber nicht einen', () => {
    expect(brenne(['reisig', 'reisig', 'aeste', 'aeste', 'scheit', 'scheit']).zaehle('scheit', true)).toBe(2);
    const einer = brenne(['reisig', 'reisig', 'aeste', 'aeste', 'scheit']);
    expect(einer.aus).toBe(true);
    expect(einer.holz.find((s) => s.art === 'scheit')!.rest).toBeGreaterThan(0.5);
  });
});
