// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { SPRACHEN, T, mehrsprachig, setzeSprache, sprache } from '../../src/i18n/index.ts';

afterEach(() => {
  setzeSprache('de');
  delete SPRACHEN.xx;
});

describe('Mehrsprachigkeit', () => {
  it('eine neue Sprache braucht nur ihren Eintrag; wo ein Bereich noch fehlt, gilt Deutsch', () => {
    const fertig = mehrsprachig({ de: { gruss: 'Guten Tag' }, xx: { gruss: 'Saluton' } }),
      offen = mehrsprachig({ de: { gruss: 'Guten Tag' } });
    SPRACHEN.xx = { name: 'Probe', texte: SPRACHEN.de!.texte };
    expect([sprache(), fertig.get().gruss]).toEqual(['de', 'Guten Tag']);
    setzeSprache('xx');
    expect([sprache(), fertig.get().gruss, offen.get().gruss]).toEqual(['xx', 'Saluton', 'Guten Tag']);
    expect(document.documentElement.lang).toBe('xx');
    expect(T()).toBe(SPRACHEN.xx.texte);
  });
  it('lehnt eine unbekannte Sprache ab und bleibt bei der alten', () => {
    expect(() => setzeSprache('zz')).toThrow(/Unbekannte Sprache/);
    expect(sprache()).toBe('de');
  });
});
