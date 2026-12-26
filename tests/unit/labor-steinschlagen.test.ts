import { describe, expect, it } from 'vitest';
import {
  GRENZWINKEL,
  kantenwinkel,
  masse,
  rohling,
  schlage,
  schneide,
  vorhersage,
} from '../../src/labor/modelle/steinschlagen.ts';
import type { Flachkoerper } from '../../src/three/stein.ts';

const winkel = (k: Flachkoerper): number[] =>
  Array.from({ length: 72 }, (_, i) => kantenwinkel(k, (i / 72) * Math.PI * 2));
const beste = (k: Flachkoerper): number => {
  const w = winkel(k);
  return (w.indexOf(Math.min(...w)) / 72) * Math.PI * 2;
};
/** Einfache Strategie: immer die spitzeste noch brauchbare Stelle, nach jedem dritten Schlag wenden */
export function schlageReihe(k: Flachkoerper, n: number): number {
  let gelungen = 0;
  const zuletzt: number[] = [];
  for (let i = 0; i < n; i++) {
    const seite = Math.floor(i / 3) % 2 ? 1 : -1;
    let wahl = -1,
      guete = -1;
    winkel(k).forEach((q, j) => {
      if (q > GRENZWINKEL - 4 || q < 38) return;
      const w = (j / 72) * Math.PI * 2;
      const fern = Math.min(
        1.2,
        ...zuletzt.map((x) => Math.abs(Math.atan2(Math.sin(x - w), Math.cos(x - w)))),
      );
      const g = q / 90 + fern;
      if (g > guete) [guete, wahl] = [g, w];
    });
    if (wahl < 0) break;
    const v = vorhersage(k, wahl, 0.075, 0.7);
    if (v.ausgang === 'abschlag') {
      schlage(k, v, seite as 1 | -1);
      gelungen++;
      zuletzt.unshift(wahl);
      zuletzt.length = Math.min(4, zuletzt.length);
    }
  }
  return gelungen;
}

describe('Steinschlagen', () => {
  it('jeder Rohling hat eine brauchbare Stelle, der größte Teil des Randes ist zu stumpf', () => {
    for (let s = 1; s <= 12; s++) {
      const k = rohling(s),
        w = winkel(k);
      expect(Math.min(...w), `Rohling ${s}`).toBeLessThan(80);
      const stumpf = w.filter((x) => x > GRENZWINKEL).length / 72;
      expect(stumpf, `Rohling ${s}`).toBeGreaterThan(0.35);
      expect(stumpf, `Rohling ${s}`).toBeLessThan(0.9);
      expect(schneide(k).scharf).toBe(0);
      expect(masse(k)).toBeGreaterThan(300);
      expect(masse(k)).toBeLessThan(1400);
    }
  });
  it('mehr Abstand von der Kante gibt längere Abschläge und verlangt mehr Kraft', () => {
    const k = rohling(3),
      w = beste(k);
    const a = vorhersage(k, w, 0.05, 1),
      b = vorhersage(k, w, 0.11, 1);
    expect(b.laenge).toBeGreaterThan(a.laenge * 1.8);
    expect(b.noetig).toBeGreaterThan(a.noetig);
  });
  it('mehr Kraft macht den Abschlag nicht länger', () => {
    const k = rohling(3),
      w = beste(k);
    expect(vorhersage(k, w, 0.08, 0.9).laenge).toBe(vorhersage(k, w, 0.08, 0.6).laenge);
  });
  it('unterscheidet die Fehlschläge', () => {
    const k = rohling(3),
      w = beste(k);
    expect(vorhersage(k, w, 0.15, 0.1).ausgang).toBe('schwach');
    expect(vorhersage(k, w, 0.5, 1).ausgang).toBe('innen');
    expect(vorhersage(k, w, 0.01, 1).ausgang).toBe('splitter');
    const q = winkel(k);
    expect(vorhersage(k, (q.indexOf(Math.max(...q)) / 72) * Math.PI * 2, 0.08, 1).ausgang).toBe('stumpf');
  });
  it('eine frische Narbe macht die Kante spitzer und damit wieder brauchbar', () => {
    for (const s of [1, 3, 5]) {
      const k = rohling(s),
        w = beste(k);
      const vorher = kantenwinkel(k, w);
      const stumpf = winkel(k).filter((x) => x > GRENZWINKEL).length;
      const v = vorhersage(k, w, 0.09, 1);
      expect(v.ausgang).toBe('abschlag');
      schlage(k, v, 1);
      expect(kantenwinkel(k, w)).toBeLessThan(vorher + 12);
      expect(winkel(k).filter((x) => x > GRENZWINKEL).length).toBeLessThanOrEqual(stumpf);
    }
  });
  it('wer Narben als Schlagfläche nutzt, kommt um den ganzen Stein', () => {
    for (const s of [1, 2, 3, 4, 5, 6]) {
      const k = rohling(s),
        m = masse(k);
      const n = schlageReihe(k, 28);
      const e = schneide(k);
      expect(n, `Rohling ${s}`).toBeGreaterThan(20);
      expect(masse(k)).toBeLessThan(m * 0.6);
      expect(masse(k)).toBeGreaterThan(m * 0.2);
      expect(e.scharf, `Rohling ${s}`).toBeGreaterThan(25);
      expect(e.beidseitig, `Rohling ${s}`).toBeGreaterThan(0.8);
    }
  });
});
