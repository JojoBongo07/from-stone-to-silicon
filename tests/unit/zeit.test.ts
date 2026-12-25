import { describe, expect, it } from 'vitest';
import { alter, datierung, datumKurz, jahrText, tageszeit, uhrzeit, zahl } from '../../src/core/time.ts';

const n = (s: string): string => s.replace(/[\u202f\u00a0]/g, ' ');

describe('Jahresangaben', () => {
  it('schreibt sehr alte Daten als Alter', () => {
    expect(n(jahrText(-3_300_000))).toBe('vor 3,3 Mio. Jahren');
    expect(n(jahrText(-300_000))).toBe('vor 300 000 Jahren');
    expect(n(jahrText(-67_800))).toBe('vor 67 800 Jahren');
  });
  it('rechnet den Versatz zur Zeitenwende ein, wo er zählt', () => {
    expect(alter(-21_000)).toBe(23_000);
    expect(alter(-18_000)).toBe(20_000);
    expect(n(jahrText(-28_000))).toBe('vor 30 000 Jahren');
  });
  it('schreibt jüngere Daten v. Chr. und n. Chr.', () => {
    expect(n(jahrText(-12_500))).toBe('12 500 v. Chr.');
    expect(jahrText(-3500)).toBe('3500 v. Chr.');
    expect(jahrText(105)).toBe('105 n. Chr.');
    expect(jahrText(1712)).toBe('1712');
  });
  it('kennzeichnet Genauigkeit', () => {
    expect(datierung({ jahr: -3500, genauigkeit: 'circa' })).toBe('um 3500 v. Chr.');
    expect(datierung({ jahr: 1712, genauigkeit: 'genau' })).toBe('1712');
    expect(n(datierung({ jahr: -300_000, genauigkeit: 'circa' }))).toBe('vor etwa 300 000 Jahren');
    expect(datierung({ jahr: 1600, bis: 1650, genauigkeit: 'spanne' })).toBe('1600–1650');
  });
  it('kürzt für Knoten', () => {
    expect(datumKurz(-2_600_000)).toBe('2,6 Mio. J.');
    expect(datumKurz(-21_000)).toBe('23 Tsd. J.');
    expect(datumKurz(1947)).toBe('1947');
  });
  it('setzt Tausendertrennung erst ab fünf Stellen', () => {
    expect(zahl(3500)).toBe('3500');
    expect(n(zahl(12_500))).toBe('12 500');
    expect(zahl(-0.5, 1)).toBe('−0,5');
  });
});

describe('Tag der Menschheit', () => {
  it('beginnt um Mitternacht und endet heute', () => {
    expect(uhrzeit(tageszeit(-3_300_000))).toBe('00:00:00');
    expect(uhrzeit(tageszeit(2026))).toBe('24:00:00');
  });
  it('legt den Ackerbau in die letzten Minuten', () => {
    expect(uhrzeit(tageszeit(-9500))).toBe('23:54:58');
    expect(uhrzeit(tageszeit(1455)).startsWith('23:59:4')).toBe(true);
  });
});
