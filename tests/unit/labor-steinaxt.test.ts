import { describe, expect, it } from 'vitest';
import { zufall } from '../../src/core/zufall.ts';
import {
  KLINGEN,
  Versuch,
  bruchgefahr,
  faelle,
  grenzwinkel,
  keilkraft,
  schwung,
  span,
  tiefe,
  type Beil,
} from '../../src/labor/modelle/steinaxt.ts';

const beil = (x: Partial<Beil> = {}): Beil => ({
  stoff: 'basalt',
  geschliffen: true,
  winkel: 64,
  stiel: 0.6,
  futter: true,
  ...x,
});
const mittel = (b: Beil, d: number, n = 6): number => {
  let s = 0;
  for (let i = 0; i < n; i++) s += faelle(b, d, zufall(i * 31 + 3)).schlaege;
  return s / n;
};
describe('Steinbeil', () => {
  it('macht aus dem Stiel einen Hebel mit einer besten Länge', () => {
    const e = (L: number): number => schwung(L, 0.5).energie;
    expect(e(0.6) / e(0)).toBeGreaterThan(3);
    expect(schwung(0.6, 0.5).treffer).toBeGreaterThan(0.9);
    const holz = [0, 0.3, 0.6, 0.7, 1].map((L) => span(tiefe(e(L), 60, 0.2)) * schwung(L, 0.5).treffer);
    expect(holz[2]).toBeGreaterThan(holz[0]! * 4);
    expect(holz[4]).toBeLessThan(holz[3]!);
  });
  it('lässt schlanke Keile tiefer eindringen und Stein eher brechen', () => {
    expect(tiefe(35, 28, 0.05)).toBeGreaterThan(tiefe(35, 66, 0.05) * 1.2);
    expect(keilkraft(25)).toBeGreaterThan(keilkraft(70));
    expect(bruchgefahr(beil({ winkel: 46 }), 36)).toBeGreaterThan(bruchgefahr(beil({ winkel: 70 }), 36) * 50);
    expect(bruchgefahr(beil({ stoff: 'stahl', winkel: 28 }), 45)).toBeLessThan(1e-4);
  });
  it('erlaubt geschliffenen Kanten und zähen Steinen spitzere Winkel', () => {
    expect(grenzwinkel(beil())).toBeLessThan(grenzwinkel(beil({ geschliffen: false })) - 10);
    expect(grenzwinkel(beil({ stoff: 'jadeit' }))).toBeLessThan(grenzwinkel(beil()) - 10);
    expect(grenzwinkel(beil({ stoff: 'stahl' }))).toBeLessThan(grenzwinkel(beil({ stoff: 'kupfer' })));
  });
  it('trifft die gemessenen Verhältnisse: Stein fünf- bis neunmal so viele Schläge wie Stahl, Bronze fast wie Stahl', () => {
    const stein = mittel(beil(), 0.15),
      stahl = mittel(beil({ stoff: 'stahl', winkel: 26 }), 0.15),
      bronze = mittel(beil({ stoff: 'bronze', winkel: 28 }), 0.15);
    expect(stein / stahl).toBeGreaterThan(5);
    expect(stein / stahl).toBeLessThan(9);
    expect(bronze / stahl).toBeLessThan(1.35);
    expect(mittel(beil({ stiel: 0 }), 0.1, 3)).toBeGreaterThan(mittel(beil(), 0.1) * 3);
  });
  it('fällt jeden angebotenen Stamm und rechnet das Holz richtig zusammen', () => {
    for (const d of [0.1, 0.15, 0.2])
      for (const stoff of Object.keys(KLINGEN) as Beil['stoff'][]) {
        const v = new Versuch(beil({ stoff, winkel: KLINGEN[stoff].stein ? 72 : 34 }), d, zufall(9));
        while (!v.stamm.gefallen && v.stamm.schlaege < 4000) {
          v.schlag();
          if (v.kaputt || v.stumpf) v.schleife();
        }
        expect(v.stamm.gefallen, `${stoff} ${d}`).toBe(true);
        expect(v.stamm.weg).toBeLessThanOrEqual(v.stamm.voll);
        expect(Math.min(...v.stamm.r)).toBeGreaterThanOrEqual(0);
      }
  });
});
