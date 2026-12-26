import { describe, expect, it } from 'vitest';
import {
  AUFTRAEGE,
  REIHE,
  STOFFE,
  biege,
  federarbeit,
  feuerFuer,
  grenzlast,
  imFeuer,
  lastVon,
  mohs,
  pruefe,
  ritzt,
  verlauf,
} from '../../src/labor/modelle/material.ts';

describe('Materialvergleich', () => {
  it('ordnet die Härten wie die Ritzprobe', () => {
    expect(ritzt('feuerstein', 'stahl')).toBe(1);
    expect(ritzt('stahl', 'glas')).toBe(1);
    expect(ritzt('kupfer', 'glas')).toBe(-1);
    expect(ritzt('bronze', 'eisen')).toBe(1);
    for (const a of REIHE) for (const b of REIHE) expect(ritzt(a, b) + ritzt(b, a), `${a} ${b}`).toBe(0);
    expect(mohs(STOFFE.feuerstein.hv)).toBeCloseTo(6.8, 0);
    expect(mohs(STOFFE.glas.hv)).toBeCloseTo(5, 0);
    expect(REIHE.filter((x) => ritzt(x, 'glas') === 1).length).toBeGreaterThanOrEqual(3);
  });
  it('biegt nach dem Balkengesetz und bricht oder fließt an der Grenze', () => {
    expect(grenzlast('stahl')).toBeCloseTo(76.1, 0);
    expect(grenzlast('glas')).toBeCloseTo(2.7, 1);
    expect(biege('feuerstein', 5).lage).toBe('haelt');
    expect(biege('feuerstein', 6.5).lage).toBe('gebrochen');
    expect(biege('feuerstein', 5).mm).toBeLessThan(biege('holz', 5).mm / 4);
    expect(biege('eisen', 14).lage).toBe('verbogen');
    expect(biege('eisen', 14).bleibt).toBeGreaterThan(1);
    expect(biege('stahl', 60)).toMatchObject({ lage: 'haelt', bleibt: 0 });
    for (const id of REIHE) {
      const v = verlauf(id, 110);
      for (let i = 1; i < v.length; i++) expect(v[i]![0], id).toBeGreaterThanOrEqual(v[i - 1]![0] - 1e-9);
    }
    expect(lastVon(0)).toBe(0);
    expect(lastVon(100)).toBeGreaterThan(grenzlast('stahl') * 1.2);
  });
  it('schmilzt Bronze vor Kupfer und Eisen zuletzt', () => {
    expect(imFeuer('bronze', 1030).lage).toBe('fluessig');
    expect(imFeuer('kupfer', 1030).lage).toBe('fest');
    expect(imFeuer('eisen', 1250).lage).toBe('fest');
    expect(imFeuer('eisen', 1560).lage).toBe('fluessig');
    expect(feuerFuer(1030).name).toBe('Töpferofen');
  });
  it('hat für jeden Auftrag eine Lösung und für jeden falschen Stoff einen Grund', () => {
    for (const a of AUFTRAEGE) {
      for (const id of a.gut) for (const [f] of a.muss) expect(f(STOFFE[id], id), `${a.id} ${id}`).toBe(true);
      for (const id of REIHE) {
        const q = pruefe(a, id);
        expect(q.text).not.toBe('Es gibt einen besseren.');
        expect(q.gut).toBe(a.gut.includes(id));
      }
    }
    expect(federarbeit('holz') / federarbeit('stahl')).toBeGreaterThan(0.9);
    expect(STOFFE.stahl.dichte / STOFFE.holz.dichte).toBeGreaterThan(11);
  });
});
