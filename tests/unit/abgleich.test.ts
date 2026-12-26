// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gleicheAb, type Ablage, type Beleg } from '../../src/core/abgleich.ts';
import { auszug, useFeldbuch } from '../../src/core/feldbuch.ts';
import { useKonto } from '../../src/core/konto.ts';
import { holeTal, neuesTal, sichere, taeler, vergiss } from '../../src/tal/speicher.ts';

/** Ein Konto im Arbeitsspeicher. Was andere Geräte schreiben, kommt über `fern` hinein */
function konto() {
  const inhalt = new Map<string, Record<string, unknown>>();
  let melde: ((ausZwischenspeicher?: boolean) => void) | undefined,
    netz = true,
    geschrieben = 0;
  const ablage: Ablage = {
    doc: (id) => ({
      set: async (d) => {
        if (!netz) throw { code: 'unavailable' };
        geschrieben++;
        inhalt.set(id, d);
        melde?.();
      },
      delete: async () => {
        inhalt.delete(id);
        melde?.();
      },
    }),
    onSnapshot(da) {
      melde = (fromCache = false) =>
        da({
          docs: [...inhalt].map(([id, d]): Beleg => ({ id, data: () => d })),
          metadata: { fromCache },
        });
      return () => (melde = undefined);
    },
  };
  return {
    ablage,
    inhalt,
    melde: (c?: boolean) => melde?.(c),
    netz: (an: boolean) => (netz = an),
    geschrieben: () => geschrieben,
    fern(id: string, wert: unknown) {
      inhalt.set(id, { text: JSON.stringify(wert), von: 'anderes' });
      melde?.();
    },
  };
}
const taelerImKonto = (): string[] => [...k.inhalt.keys()].filter((x) => x.startsWith('tal:'));
const LEER = auszug(useFeldbuch.getState());
const warte = (): Promise<unknown> => vi.advanceTimersByTimeAsync(3000);
let k: ReturnType<typeof konto>, ende: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  useFeldbuch.setState(LEER);
  useKonto.setState({ verbunden: false, nr: 0, fern: {} });
  k = konto();
  ende = gleicheAb(k.ablage, 'ich');
});
afterEach(() => {
  ende();
  vi.useRealTimers();
});

describe('Abgleich mit dem Konto', () => {
  it('sendet erst, wenn das Konto geantwortet hat, und danach nur, was sich ändert', async () => {
    useFeldbuch.getState().merke('rad');
    await warte();
    expect(k.geschrieben()).toBe(0);
    k.melde(true);
    await warte();
    expect(k.geschrieben(), 'eine Antwort aus dem Zwischenspeicher zählt nicht').toBe(0);
    k.melde();
    await warte();
    expect(JSON.parse(k.inhalt.get('feldbuch')!.text as string).gemerkt).toEqual(['rad']);
    const n = k.geschrieben();
    k.melde();
    await warte();
    expect(k.geschrieben()).toBe(n);
  });

  it('nach geleertem Browserspeicher kommt alles aus dem Konto zurück', async () => {
    const tal = neuesTal('aue', 5000);
    useFeldbuch.getState().merke('rad');
    k.melde();
    await warte();
    expect([...k.inhalt.keys()].sort()).toEqual(['feldbuch', `tal:${tal.id}`]);
    ende();
    localStorage.clear();
    useFeldbuch.setState(LEER);
    ende = gleicheAb(k.ablage, 'neu geladen');
    k.melde();
    expect(useFeldbuch.getState().gemerkt).toEqual(['rad']);
    expect(taeler().map((x) => x.id)).toEqual([tal.id]);
    expect(holeTal(tal.id)?.z.menschen).toBe(tal.z.menschen);
    const n = k.geschrieben();
    await warte();
    expect(k.geschrieben(), 'Übernommenes geht nicht wieder zurück').toBe(n);
  });

  it('ein anderes Gerät: Neueres gilt, eigenes Entfernen bleibt, beidseitig Geändertes wird vereint', async () => {
    useFeldbuch.getState().merke('rad');
    k.melde();
    await warte();
    k.fern('feldbuch', { ...LEER, gemerkt: ['papier'] });
    expect(useFeldbuch.getState().gemerkt, 'hier unverändert: das Konto gilt').toEqual(['papier']);
    await warte();
    useFeldbuch.getState().merke('papier');
    await warte();
    expect(JSON.parse(k.inhalt.get('feldbuch')!.text as string).gemerkt).toEqual([]);
    useFeldbuch.getState().merke('kompass');
    k.fern('feldbuch', { ...LEER, gemerkt: ['seil'] });
    await warte();
    expect([...useFeldbuch.getState().gemerkt].sort()).toEqual(['kompass', 'seil']);
    expect(JSON.parse(k.inhalt.get('feldbuch')!.text as string).gemerkt.sort()).toEqual(['kompass', 'seil']);
  });

  it('bei einem Tal gilt der jüngere Stand, und die offene Ansicht erfährt davon', async () => {
    const tal = neuesTal('aue', 5000);
    k.melde();
    await warte();
    k.fern(`tal:${tal.id}`, { ...tal, zeit: 9000, z: { ...tal.z, runde: 40 } });
    expect(holeTal(tal.id)?.z.runde).toBe(40);
    expect(useKonto.getState().fern[tal.id]).toBe(1);
    k.fern(`tal:${tal.id}`, { ...tal, zeit: 6000, z: { ...tal.z, runde: 12 } });
    expect(holeTal(tal.id)?.z.runde, 'ein älterer Stand überschreibt nichts').toBe(40);
    await warte();
    expect(JSON.parse(k.inhalt.get(`tal:${tal.id}`)!.text as string).z.runde).toBe(40);
  });

  it('Löschen wirkt in beide Richtungen; ohne Netz geht nichts verloren', async () => {
    const a = neuesTal('aue', 5000),
      b = neuesTal('aue', 6000);
    k.melde();
    await warte();
    vergiss(a.id);
    await warte();
    expect(taelerImKonto()).toEqual([`tal:${b.id}`]);
    k.inhalt.delete(`tal:${b.id}`);
    k.melde();
    expect(taeler()).toEqual([]);
    k.netz(false);
    const c = neuesTal('aue', 7000);
    await warte();
    expect(taelerImKonto()).toEqual([]);
    k.melde();
    expect(
      taeler().map((x) => x.id),
      'noch nie gesendet, also nicht anderswo gelöscht',
    ).toEqual([c.id]);
    k.netz(true);
    sichere({ ...c, zeit: 8000 });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(taelerImKonto()).toEqual([`tal:${c.id}`]);
  });

  it('verstümmelte Einträge im Konto ändern nichts', async () => {
    useFeldbuch.getState().merke('rad');
    k.inhalt.set('feldbuch', { text: '{kaputt', von: 'x' });
    k.inhalt.set('tal:aue-1', { text: '[]', von: 'x' });
    k.inhalt.set('fremd', { zahl: 3 });
    expect(() => k.melde()).not.toThrow();
    expect(useFeldbuch.getState().gemerkt).toEqual(['rad']);
    expect(taeler()).toEqual([]);
  });
});
