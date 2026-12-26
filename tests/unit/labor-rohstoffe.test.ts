import { describe, expect, it } from 'vitest';
import { TEILE, offen, versuche, type TeilId } from '../../src/labor/modelle/smartphone.ts';
import {
  GOLD_JE_GERAET,
  LAENDER,
  ROHSTOFFE,
  anteil,
  erzFuer,
  knapp,
  rang,
  rest,
  richtig,
  type Land,
} from '../../src/labor/modelle/rohstoffe.ts';

describe('Rohstoffe', () => {
  it('zählt je Rohstoff höchstens die Weltmenge zusammen', () => {
    for (const r of ROHSTOFFE) {
      const summe = rang(r).reduce((s, [, a]) => s + a, 0);
      expect(summe, r.name).toBeGreaterThan(0.45);
      expect(summe, r.name).toBeLessThanOrEqual(1.005);
    }
  });
  it('findet China als größten Engpass und den Kongo beim Kobalt', () => {
    const jeLand = (Object.keys(LAENDER) as Land[])
      .map((l) => [l, knapp(new Set([l])).length] as const)
      .sort((a, b) => b[1] - a[1]);
    expect(jeLand[0]).toEqual(['CN', 7]);
    expect(jeLand[1]![1]).toBeLessThan(3);
    expect(knapp(new Set<Land>(['CD'])).map((r) => r.id)).toEqual(['kobalt']);
    expect(
      anteil(
        ROHSTOFFE.find((r) => r.id === 'lithium')!,
        'AU',
      ),
    ).toBeCloseTo(0.367, 2);
    expect(rest(ROHSTOFFE[0]!, new Set(['CN']))).toBeCloseTo(0.152, 2);
  });
  it('rechnet Gold in Gestein um', () => {
    expect(erzFuer(1, 1)).toBeCloseTo(16.83, 2);
    expect(GOLD_JE_GERAET * 238).toBeCloseTo(4, 1);
    expect(richtig([0, 1, 2])).toBe(true);
    expect(richtig([1, 0, 2])).toBe(false);
  });
});

describe('Smartphone zerlegen', () => {
  it('lässt sich in erlaubten Schritten vollständig zerlegen', () => {
    const fertig = new Set<TeilId>();
    for (let i = 0; i < 40 && fertig.size < TEILE.length; i++) {
      const id = offen(fertig)[0]!;
      const t = TEILE.find((x) => x.id === id)!;
      expect(versuche(id, t.werkzeug, fertig).ok, id).toBe(true);
      fertig.add(id);
    }
    expect(fertig.size).toBe(TEILE.length);
  });
  it('warnt vor Metall am Akku, kaltem Kleber und Strom', () => {
    const offenes = new Set<TeilId>(['strom', 'schrauben', 'display']);
    expect(versuche('kamera', 'pinzette', offenes)).toMatchObject({ ok: false, schaden: 'kurzschluss' });
    expect(versuche('akku', 'dreher', new Set([...offenes, 'akkustecker'] as TeilId[]))).toMatchObject({
      schaden: 'brand',
    });
    expect(versuche('display', 'spatel', new Set<TeilId>(['strom', 'schrauben']))).toMatchObject({
      schaden: 'glas',
    });
  });
});
