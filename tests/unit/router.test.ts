// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { getRoute, href, navigate, parseRoute, zahlAus } from '../../src/core/router.ts';

describe('Adressen', () => {
  it('liest Ansicht, Kennung und Parameter', () => {
    expect(parseRoute('#/archiv/3d-druck?q=glas%20fl%C3%BCssig')).toEqual({
      view: 'archiv',
      id: '3d-druck',
      params: { q: 'glas flüssig' },
    });
    expect(parseRoute('').view).toBe('start');
    expect(parseRoute('#/').view).toBe('start');
  });
  it('unbekannte und kaputte Adressen führen auf die Fehlerseite statt zu einem Absturz', () => {
    expect(parseRoute('#/gibtsnicht/x')).toMatchObject({ view: 'unbekannt', id: 'gibtsnicht' });
    expect(parseRoute('#/archiv/%E0%A4%A')).toMatchObject({ view: 'archiv', id: '%E0%A4%A' });
  });
  it('nimmt nur Zahlen als Zahl', () => {
    expect(['3', '-52000', '1.5', '0'].map(zahlAus)).toEqual([3, -52000, 1.5, 0]);
    expect([undefined, '', ' ', 'abc', '3x', 'Infinity', 'NaN'].map(zahlAus)).toEqual(Array(7).fill(null));
  });
  it('schreibt Adressen, die es selbst wieder liest', () => {
    const a = href('baum', 'aufbau/abc', { region: 'ostasien', leer: '', q: 'a&b' });
    expect(parseRoute(a)).toEqual({
      view: 'baum',
      id: 'aufbau/abc',
      params: { region: 'ostasien', q: 'a&b' },
    });
    expect(href('start')).toBe('#/');
  });
  it('nach dem Navigieren gilt die neue Adresse sofort, auch bei schnellen Tastendrücken', () => {
    navigate(href('reise', 'saat'));
    expect(getRoute()).toMatchObject({ view: 'reise', id: 'saat' });
    navigate(href('reise', 'erz'));
    expect(getRoute().id).toBe('erz');
    navigate(href('reise', 'eisen'), { replace: true });
    expect(getRoute().id).toBe('eisen');
    expect(window.location.hash).toBe('#/reise/eisen');
  });
});
