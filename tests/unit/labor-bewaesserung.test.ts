import { describe, expect, it } from 'vitest';
import {
  LANGSAM,
  SCHNELL,
  boden,
  gesamt,
  leererPlan,
  rechneJahr,
  tempo,
  type Plan,
  type Wahl,
} from '../../src/labor/modelle/bewaesserung.ts';

const lies = (t: string): Plan =>
  t
    .trim()
    .split(/\s+/)
    .map((z) => [...z].map((c) => c === 'x'));
const reihum = lies(`x...xxx x..x.xx .x..xxx x..xx.x xxxxxxx xx.xx.x`);
const w = (x: Partial<Wahl> = {}): Wahl => ({
  plan: reihum,
  korn: 'weizen',
  gefaelle: 30,
  draenage: false,
  brache: false,
  ...x,
});
const jahre = (n: number, x: Partial<Wahl>): number[] => {
  let b = boden();
  return Array.from({ length: n }, () => {
    const j = rechneJahr(b, w(x));
    b = j.boden;
    return gesamt(j.ertrag);
  });
};
describe('Bewässerung', () => {
  it('lässt die unteren Felder leer ausgehen, wenn alle Schleusen offen stehen', () => {
    const e = rechneJahr(boden(), w({ plan: leererPlan(true), gefaelle: 20 })).ertrag;
    expect(e[0]).toBeGreaterThan(0.9);
    expect(e[5]).toBeLessThan(0.5);
    expect(Math.max(...rechneJahr(boden(), w({ plan: leererPlan() })).ertrag)).toBeLessThan(0.2);
  });
  it('versorgt mit einem Plan alle Felder', () => {
    expect(Math.min(...rechneJahr(boden(), w()).ertrag)).toBeGreaterThan(0.75);
  });
  it('versalzt ohne Entwässerung und hält mit ihr', () => {
    const ohne = jahre(30, {}),
      gerste = jahre(30, { korn: 'gerste' }),
      mit = jahre(30, { draenage: true }),
      brache = jahre(30, { brache: true });
    expect(ohne[0]).toBeGreaterThan(0.9);
    expect(ohne[29]).toBeLessThan(0.1);
    expect(gerste[12]!).toBeGreaterThan(ohne[12]! + 0.2);
    expect(mit[29]).toBeGreaterThan(0.9);
    expect(brache[28]).toBeGreaterThan(0.35);
  });
  it('kennt zu flache und zu steile Kanäle', () => {
    expect(tempo(4)).toBeLessThan(LANGSAM);
    expect(tempo(33)).toBeLessThan(SCHNELL);
    expect(tempo(40)).toBeGreaterThan(SCHNELL);
    expect(rechneJahr(boden(), w({ gefaelle: 45 }))).toMatchObject({ bruch: true });
    expect(rechneJahr(boden(), w({ gefaelle: 5 })).boden.schlamm).toBeGreaterThan(0.03);
  });
});
