import { describe, expect, it } from 'vitest';
import { zufall } from '../../src/core/zufall.ts';
import { EREIGNISSE, MARKEN } from '../../src/tal/ereignisse.ts';
import { BAUTEN, KOENNEN, KOENNEN_NACH_ID, MITGEBRACHT } from '../../src/tal/koennen.ts';
import {
  KETTE,
  VERMAECHTNISSE,
  entscheide,
  freieHaende,
  leererPlan,
  maengel,
  moeglichkeiten,
  neu,
  passeAn,
  rechne,
  runde,
  summe,
} from '../../src/tal/maschine.ts';
import { rateBau, rateFokus, ratePlan, rateWahl } from '../../src/tal/rat.ts';
import { ARBEITEN, HAENDE, STOFFE, type Plan, type WeltId, type Zustand } from '../../src/tal/typen.ts';
import { WELTEN, WELT_REIHE } from '../../src/tal/welten.ts';

type Spieler = (z: Zustand) => Plan;
/** spielt ohne Oberfläche; die Ratschläge wählen Ideen, Bauten und Entscheidungen */
function spiele(
  welt: WeltId,
  saat: number,
  bis: number,
  plan: Spieler = ratePlan,
  wahl: (z: Zustand) => string = rateWahl,
): Zustand {
  let z = neu(welt, saat);
  while (!z.zuEnde && z.runde <= bis) {
    if (z.ereignis) {
      z = entscheide(z, wahl(z));
      continue;
    }
    const b = rateBau(z);
    z = runde(
      { ...z, fokus: rateFokus(z), baustelle: z.baustelle ?? (b ? { id: b, stand: 0 } : null) },
      passeAn(z, plan(z)),
    );
  }
  return z;
}
const ANTEILE = ['vorrat', 'wald', 'wild', 'boden', 'salz', 'luft', 'halt', 'gesund'] as const;

describe('Das Tal: Bestand', () => {
  it('verweist nur auf Vorhandenes', () => {
    const ids = new Set(KOENNEN.map((x) => x.id));
    expect(ids.size).toBe(KOENNEN.length);
    for (const x of KOENNEN) {
      for (const id of [...(x.braucht.k ?? []), ...(x.braucht.eines ?? []).flat(), ...(x.spur?.k ?? [])])
        expect(ids, `${x.id} braucht ${id}`).toContain(id);
      for (const s of [...(x.braucht.stoffe ?? []), ...(x.spur?.stoffe ?? [])]) expect(STOFFE).toContain(s);
      if (x.bau) expect(BAUTEN.map((b) => b.id)).toContain(x.bau);
    }
    for (const b of BAUTEN)
      for (const id of [...(b.braucht.k ?? []), ...(b.braucht.eines ?? []).flat()]) expect(ids).toContain(id);
    for (const w of Object.values(WELTEN)) {
      expect(new Set(w.orte.map((o) => o.platz)).size).toBe(w.orte.length);
      for (const n of w.nachbarn) for (const id of n.stark) expect(ids, `${n.id}: ${id}`).toContain(id);
    }
  });

  it('führt jede Fertigkeit auf Mitgebrachtes zurück, ohne Kreise', () => {
    const da = new Set(MITGEBRACHT);
    for (let neues = true; neues;) {
      neues = false;
      for (const x of KOENNEN)
        if (
          !da.has(x.id) &&
          (x.braucht.k ?? []).every((id) => da.has(id)) &&
          (x.braucht.eines ?? []).every((g) => g.some((id) => da.has(id)))
        ) {
          da.add(x.id);
          neues = true;
        }
    }
    expect(KOENNEN.filter((x) => !da.has(x.id)).map((x) => x.id)).toEqual([]);
  });

  it('bekommt jeden Rohstoff in jedem Tal, selbst oder durch Handel', () => {
    for (const w of Object.values(WELTEN)) {
      const da = new Set([...w.orte.flatMap((o) => o.stoffe), ...w.nachbarn.flatMap((n) => n.stoffe)]);
      const nötig = new Set(KETTE.flatMap((id) => KOENNEN_NACH_ID.get(id)!.braucht.stoffe ?? []));
      for (const s of nötig) expect(da, `${w.id}: ${s}`).toContain(s);
    }
  });
});

describe('Das Tal: Rechnung', () => {
  it('ist reproduzierbar: gleiche Saat, gleiche Entscheidungen, gleiche Geschichte', () => {
    expect(spiele('aue', 77, 60)).toEqual(spiele('aue', 77, 60));
    expect(spiele('aue', 77, 60)).not.toEqual(spiele('aue', 78, 60));
  });

  it('übersteht das Speichern an jeder Stelle', () => {
    const a = spiele('kueste', 5, 40);
    const kopie = JSON.parse(JSON.stringify(a)) as Zustand;
    expect(kopie).toEqual(a);
    if (!a.ereignis) expect(runde(kopie, ratePlan(kopie))).toEqual(runde(a, ratePlan(a)));
  });

  it('verändert den übergebenen Zustand nicht', () => {
    const z = neu('savanne', 3),
      vorher = JSON.stringify(z);
    runde(z, ratePlan(z));
    expect(JSON.stringify(z)).toBe(vorher);
  });

  it('bleibt bei Zufallsspiel in sinnvollen Grenzen', () => {
    for (const welt of WELT_REIHE)
      for (let s = 1; s <= 6; s++) {
        const r = zufall(s * 13);
        const z = spiele(
          welt,
          s,
          90,
          (y) => {
            const p = r() < 0.6 ? ratePlan(y) : leererPlan();
            while (summe(p) < freieHaende(y)) p[ARBEITEN[Math.floor(r() * ARBEITEN.length)]!]++;
            return p;
          },
          (y) => {
            const m = moeglichkeiten(y).filter((o) => o.frei);
            expect(m.length, y.ereignis?.id).toBeGreaterThan(0);
            return m[Math.floor(r() * m.length)]!.id;
          },
        );
        for (const f of ANTEILE) {
          expect(z[f], f).toBeGreaterThanOrEqual(0);
          expect(z[f], f).toBeLessThanOrEqual(1);
        }
        expect(Number.isInteger(z.menschen)).toBe(true);
        for (const id in z.wissen) expect(z.wissen[id]!.kraft).toBeGreaterThan(0);
      }
  });

  it('verteilt nie mehr als zwölf Hände', () => {
    const z = neu('aue', 1);
    const p = passeAn(z, { ...leererPlan(), sammeln: 9, jagen: 9, felder: 5, versuchen: 3 });
    expect(summe(p)).toBe(HAENDE);
    expect(p.felder).toBe(0);
    expect(
      passeAn({ ...z, bindungen: [{ id: 'x', haende: 3, dauer: 2 }] }, { ...leererPlan(), sammeln: 12 })
        .sammeln,
    ).toBe(9);
  });

  it('gibt mehr Ertrag für mehr Hände, aber immer weniger dazu', () => {
    const z = neu('aue', 1);
    const e = [1, 2, 3, 4, 5].map(
      (n) => rechne(z, { ...leererPlan(), sammeln: n, handwerk: 1 }).ertrag.sammeln,
    );
    const zuwachs = e.slice(1).map((x, i) => x - e[i]!);
    for (const x of zuwachs) expect(x).toBeGreaterThan(0);
    for (let i = 1; i < zuwachs.length; i++) expect(zuwachs[i]!).toBeLessThan(zuwachs[i - 1]!);
  });
});

describe('Das Tal: Spielverlauf', () => {
  it('lässt sich in allen vier Tälern bis zum Chip führen', () => {
    for (const welt of WELT_REIHE) {
      const z = spiele(welt, 11, 220);
      expect(z.wissen.ic, `${welt} nach ${z.runde} Generationen`).toBeDefined();
      expect(z.wissen.ic!.seit, welt).toBeGreaterThan(90);
      expect(z.vermaechtnisse).toContain('silizium');
    }
  }, 20_000);

  it('verliert Wissen, wenn niemand lehrt', () => {
    const ohne: Spieler = (z) => {
      const p = ratePlan(z);
      return { ...p, versuchen: p.versuchen + p.lehren, lehren: 0 };
    };
    const verluste = (s: Spieler): number =>
      spiele('aue', 21, 120, s).chronik.filter((e) => e.art === 'verloren').length;
    expect(verluste(ohne)).toBeGreaterThan(verluste(ratePlan) + 5);
  });

  it('kommt ohne Nachbarn nicht zum Chip', () => {
    const allein: Spieler = (z) => {
      const p = ratePlan(z);
      return { ...p, versuchen: p.versuchen + p.handel, handel: 0 };
    };
    for (const welt of WELT_REIHE) expect(spiele(welt, 4, 170, allein).wissen.ic).toBeUndefined();
  }, 20_000);

  it('bleibt klein, wenn alle Hände nur Essen holen', () => {
    const satt: Spieler = (z) => ({
      ...leererPlan(),
      ...(z.wissen.ackerbau ? { felder: 8, sammeln: 3 } : { sammeln: 5, jagen: 4, fischen: 2 }),
      versuchen: 1,
    });
    const z = spiele('aue', 9, 120, satt);
    expect(Object.keys(z.wissen).length).toBeLessThan(30);
  });

  it('lässt eine Gemeinschaft ohne Nahrung verschwinden', () => {
    const z = spiele('hochland', 2, 60, () => ({ ...leererPlan(), versuchen: 12 }));
    expect(z.zuEnde).toBe('erloschen');
    expect(runde(z)).toBe(z);
  });
});

describe('Das Tal: Ereignisse', () => {
  it('bietet immer mindestens zwei Wege und immer einen begehbaren', () => {
    for (const e of EREIGNISSE) {
      expect(e.wahl.length, e.id).toBeGreaterThanOrEqual(2);
      expect(new Set(e.wahl.map((w) => w.id)).size).toBe(e.wahl.length);
      expect(
        e.wahl.some((w) => !w.wenn),
        `${e.id} ohne Bedingung`,
      ).toBe(true);
    }
  });

  it('kann jede Folge anwenden, früh wie spät', () => {
    for (const welt of WELT_REIHE)
      for (const bis of [6, 45, 110]) {
        const z = spiele(welt, 31, bis);
        if (z.zuEnde) continue;
        for (const e of EREIGNISSE)
          for (const w of e.wahl) {
            const y: Zustand = { ...z, ereignis: { id: e.id, ziel: Object.keys(z.nachbarn)[0]! } };
            const danach = entscheide({ ...y, vorrat: 0.5 }, w.id);
            for (const f of ANTEILE) expect(Number.isFinite(danach[f]), `${e.id}.${w.id} ${f}`).toBe(true);
            for (const m in danach.marken)
              expect(
                MARKEN[m] ?? ['hochgelegen', 'draenage', 'sauber', 'kopien', 'zugtiere'].includes(m),
                m,
              ).toBeTruthy();
          }
      }
  }, 20_000);

  it('nimmt nur an, was angeboten ist', () => {
    const z: Zustand = { ...neu('aue', 1), ereignis: { id: 'duerre' }, vorrat: 0 };
    expect(entscheide(z, 'speicher')).toBe(z);
    expect(entscheide(z, 'gibtsnicht')).toBe(z);
    expect(entscheide(z, 'ziehen').ereignis).toBeNull();
  });
});

describe('Das Tal: Vermächtnisse und Bedingungen', () => {
  it('nennt, was fehlt', () => {
    const z = neu('aue', 1);
    const m = maengel(z, KOENNEN_NACH_ID.get('bronze')!.braucht, 4);
    expect(m).toContainEqual({ art: 'k', id: 'kupferverhuettung' });
    expect(m).toContainEqual({ art: 'stoff', id: 'zinn' });
    expect(m).toContainEqual({ art: 'hitze', n: 1000 });
    expect(m.some((x) => x.art === 'menschen')).toBe(true);
  });

  it('misst jedes Vermächtnis zwischen null und erreicht', () => {
    const z = neu('aue', 1);
    for (const v of VERMAECHTNISSE) {
      expect(v.stand(z), v.id).toBeGreaterThanOrEqual(0);
      expect(v.stand(z), v.id).toBeLessThan(1);
    }
  });
});
