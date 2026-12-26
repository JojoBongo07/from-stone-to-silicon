import { describe, expect, it } from 'vitest';
import {
  KNOTEN,
  LEITUNGEN,
  Netz,
  ankunft,
  anschluesse,
  messe,
  nachbar,
  wege,
  type Nachricht,
} from '../../src/labor/modelle/pakete.ts';

const TEXT = 'Kommt an, auch wenn unterwegs etwas ausfällt.';
const lauf = (w: Netz, m: Nachricht, bis = 200, tu?: (t: number) => void): void => {
  while (m.ende === null && w.uhr < bis) {
    w.schritt(0.05);
    tu?.(w.uhr);
  }
};
const text = (m: Nachricht): string => m.pakete.map((p) => p.text).join('');

describe('Pakete im ARPANET von 1970', () => {
  it('hat 13 Knoten und 17 Leitungen, keiner hängt an nur einer', () => {
    expect(KNOTEN).toHaveLength(13);
    expect(LEITUNGEN).toHaveLength(17);
    for (const a of anschluesse) expect(a.length).toBeGreaterThan(1);
  });
  it('lernt nur durch Nachfragen bei Nachbarn die kürzesten Wege', () => {
    const w = new Netz();
    for (let a = 0; a < KNOTEN.length; a++) {
      const d = new Map([[a, 0]]),
        r = [a];
      for (const k of r)
        for (const i of anschluesse[k]!)
          if (!d.has(nachbar(i, k))) {
            d.set(nachbar(i, k), d.get(k)! + 1);
            r.push(nachbar(i, k));
          }
      for (let z = 0; z < KNOTEN.length; z++)
        expect(w.beste(a, z).d, `${KNOTEN[a]!.name} nach ${KNOTEN[z]!.name}`).toBe(d.get(z));
    }
  });
  it('teilt eine Nachricht auf mehrere Wege auf und setzt sie richtig zusammen', () => {
    const w = new Netz(),
      m = w.sende(TEXT, 5);
    lauf(w, m);
    expect(m.ende).not.toBeNull();
    expect(text(m)).toBe(TEXT);
    expect(wege(m).length).toBeGreaterThan(1);
    expect(ankunft(m)).toHaveLength(m.pakete.length);
  });
  it('findet nach gekappten Leitungen einen anderen Weg', () => {
    const w = new Netz(),
      m = w.sende(TEXT, 5);
    lauf(w, m, 200, (t) => {
      const auf = m.pakete.find((p) => p.ort.art === 'leitung' && p.ort.i > 6);
      if (t > 1.5 && m.kappungen.size < 2 && auf?.ort.art === 'leitung' && !w.kaputt.has(auf.ort.i))
        w.kappe(auf.ort.i);
    });
    expect(m.kappungen.size).toBe(2);
    expect(m.verluste).toBeGreaterThan(0);
    // Zwei Leitungen führen quer durchs Land; sind beide fort, warten die Pakete, bis geflickt wird
    if (m.ende === null) {
      for (const i of [...w.kaputt]) w.flicke(i);
      lauf(w, m, 400);
    }
    expect(m.ende).not.toBeNull();
    expect(text(m)).toBe(TEXT);
  });
  it('wartet, solange das Netz zerrissen ist', () => {
    const w = new Netz();
    const quer = LEITUNGEN.flatMap(([a, b], i) =>
      ['utah-mit', 'rand-bbn'].includes(`${KNOTEN[a]!.id}-${KNOTEN[b]!.id}`) ? [i] : [],
    );
    for (const i of quer) w.kappe(i);
    const m = w.sende(TEXT, 8);
    lauf(w, m, 40);
    expect(m.ende).toBeNull();
    w.flicke(quer[0]!);
    lauf(w, m, 120);
    expect(m.ende).not.toBeNull();
  });
  it('kennt bei Rauschen eine beste Paketgröße zwischen klein und groß', () => {
    const [eins, sechs, alles] = [1, 6, 45].map((g) => messe(TEXT, g, 0.04, 16)) as [number, number, number];
    expect(sechs).toBeLessThan(eins);
    expect(sechs).toBeLessThan(alles);
  });
  it('verliert ein Gespräch, wenn seine Leitung reißt, und merkt falsche Zeichen nicht', () => {
    const w = new Netz(),
      g = w.rufe(TEXT);
    expect(g.kanten).toHaveLength(3);
    while (g.da.length < 10) w.schritt(0.05);
    w.kappe(g.kanten[1]!);
    w.schritt(1);
    expect(g.stand).toBe('getrennt');
    expect(g.da.length).toBeLessThan(TEXT.length);
    const v = new Netz(5);
    v.rauschen = 0.08;
    const h = v.rufe(TEXT);
    while (h.stand !== 'fertig') v.schritt(0.05);
    expect(h.falsch).toBeGreaterThan(0);
    expect(h.da).not.toBe(TEXT);
  });
});
