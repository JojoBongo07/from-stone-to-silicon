import { describe, expect, it } from 'vitest';
import {
  HAEUFIG,
  KABEL,
  LEITUNG,
  MORSE,
  VERKEHRT,
  ankunft,
  buchstaben,
  empfang,
  gelesen,
  grenze,
  kommtAn,
  lesen,
  rc,
  sauber,
  spannung,
  strom,
  takteVon,
  taktzeit,
  tasten,
} from '../../src/labor/modelle/telegraf.ts';

describe('Zeichen', () => {
  it('Jedes Wort lässt sich zurücklesen', () => {
    for (const w of ['TEE', 'ALLES GUT', 'ÜBER', 'JA', 'QUARZ']) expect(lesen(tasten(w))).toBe(w);
    expect(sauber('straße 12 öl')).toBe('STRASSE ÖL');
    expect(buchstaben(tasten('EI E')).map((q) => q.neu)).toEqual([false, false, true]);
  });
  it('Häufige Buchstaben sind schnell, umgekehrt verteilt dauert es fast doppelt so lang', () => {
    const schnitt = (t: Readonly<Record<string, string>>): number =>
      Object.entries(HAEUFIG).reduce((a, [b, h]) => a + (h / 100) * takteVon(t[b]!), 0);
    expect(schnitt(MORSE)).toBeCloseTo(5.5, 1);
    expect(schnitt(VERKEHRT)).toBeGreaterThan(10.5);
    expect(new Set(Object.values(VERKEHRT)).size).toBe(26);
    expect(Object.values(HAEUFIG).reduce((a, b) => a + b, 0)).toBeGreaterThan(98);
  });
});
describe('Landleitung', () => {
  it('Trocken gilt fast nur der Drahtwiderstand', () => {
    const i = strom(20, 64, false),
      einfach = (1000 * 20 * LEITUNG.volt) / (64 * LEITUNG.ohm + LEITUNG.spule + 20 * LEITUNG.innen);
    expect(i / einfach).toBeGreaterThan(0.97);
    expect(strom(20, 64, false, 0)).toBeGreaterThan(i);
  });
  it('Bei Regen hilft auf 600 km kein Batterieberg, wohl aber ein Relais', () => {
    expect(kommtAn(60, 600, 0, false)).toBe(true);
    expect(kommtAn(100, 600, 0, true)).toBe(false);
    expect(kommtAn(60, 600, 1, true)).toBe(true);
  });
});
describe('Seekabel', () => {
  const k = rc(KABEL.lang);
  it('Die Ankunftskurve steigt glatt von null auf eins, beide Reihen passen zusammen', () => {
    expect(ankunft(0, k)).toBe(0);
    expect(ankunft(2 * k, k)).toBeCloseTo(1, 4);
    expect(ankunft(0.11999 * k, k)).toBeCloseTo(ankunft(0.12001 * k, k), 3);
    expect(ankunft(0.1388 * k, k)).toBeCloseTo(0.5, 2);
  });
  it('Das Gesetz der Quadrate: halbes Kabel, vierfaches Tempo', () => {
    for (const wer of ['relais', 'spiegel'] as const) {
      const a = grenze(tasten('NEUES'), k, wer),
        b = grenze(tasten('NEUES'), k / 4, wer);
      expect(b / a).toBeGreaterThan(3.6);
      expect(b / a).toBeLessThan(4.4);
    }
  });
  it('Relais und Spiegel erreichen die Tempi, die Russell 1865 nennt', () => {
    expect(grenze(tasten('NEUES'), k, 'relais')).toBeGreaterThan(2);
    expect(grenze(tasten('NEUES'), k, 'relais')).toBeLessThan(3.5);
    expect(grenze(tasten('NEUES'), k, 'spiegel')).toBeGreaterThan(6);
    expect(grenze(tasten('NEUES'), k, 'spiegel')).toBeLessThan(9);
  });
  it('Zu schnell gesendet liest das Relais Unsinn', () => {
    const t = tasten('TEE');
    expect(gelesen(t, taktzeit(5), k, 'relais').fehler).toBeGreaterThan(0);
    expect(gelesen(t, taktzeit(2), k, 'relais').fehler).toBe(0);
  });
  it('Die Spannung fällt entlang des Kabels und bleibt zwischen null und eins', () => {
    const t = tasten('TEE'),
      v = spannung(0.4, t, 0.24, k);
    expect(v[0]).toBeGreaterThan(0.95);
    expect(v.at(-1)).toBeCloseTo(0, 5);
    expect(Math.min(...v)).toBeGreaterThanOrEqual(0);
    expect(empfang(-1, t, 0.24, k)).toBe(0);
  });
});
