import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HINWEISE, auskunft } from '../../src/tal/auskunft.ts';
import { EREIGNISSE, MARKEN } from '../../src/tal/ereignisse.ts';
import { BAUTEN, KOENNEN } from '../../src/tal/koennen.ts';
import {
  VERMAECHTNISSE,
  entscheide,
  freieHaende,
  leererPlan,
  moeglichkeiten,
  neu,
  runde,
} from '../../src/tal/maschine.ts';
import { rateBau, rateFokus, ratePlan, rateWahl } from '../../src/tal/rat.ts';
import { holeTal, liesDatei, neuesTal, pruefe, sichere, taeler, vergiss } from '../../src/tal/speicher.ts';
import { ARBEITEN, STOFFE, type Plan, type WeltId, type Zustand } from '../../src/tal/typen.ts';
import { WELTEN, WELT_REIHE } from '../../src/tal/welten.ts';
import { talTexte } from '../../src/tal/texte/index.ts';

const t = talTexte.get();
const kern = JSON.parse(readFileSync('src/generated/de/core.json', 'utf8')) as { tech: { id: string }[] };
const archiv = new Set(kern.tech.map((x) => x.id));
const quellen = JSON.parse(readFileSync('src/generated/de/quellen.json', 'utf8')) as
  { id: string }[] | Record<string, unknown>;
const quelle = new Set(Array.isArray(quellen) ? quellen.map((x) => x.id) : Object.keys(quellen));

/** Spielt mit dem Rat der Alten */
function spiele(welt: WeltId, saat: number, runden: number, je?: (z: Zustand) => void): Zustand {
  let z = neu(welt, saat);
  for (let i = 0; i < runden && !z.zuEnde; i++) {
    if (z.ereignis) z = entscheide(z, rateWahl(z));
    const id = rateBau(z);
    z = { ...z, fokus: rateFokus(z), baustelle: z.baustelle ?? (id ? { id, stand: 0 } : null) };
    z = runde(z, ratePlan(z));
    je?.(z);
  }
  return z;
}

describe('Texte des Tals', () => {
  it('kennt zu jeder Kennung einen Text', () => {
    for (const x of KOENNEN)
      for (const w of WELT_REIHE)
        for (const f of ['n', 'spur', 'da'] as const)
          expect(t.koennen(w, x.id)[f], `${x.id}.${f}`).toBeTruthy();
    for (const b of BAUTEN) expect(t.bau[b.id]?.t, b.id).toBeTruthy();
    for (const a of ARBEITEN) expect(t.arbeit[a]?.t, a).toBeTruthy();
    for (const s of STOFFE) expect(t.stoff[s], s).toBeTruthy();
    for (const v of VERMAECHTNISSE) expect(t.vermaechtnis[v.id]?.ziel, v.id).toBeTruthy();
    for (const m of Object.keys(MARKEN)) expect(t.marke[m]?.n, m).toBeTruthy();
    for (const w of WELT_REIHE) {
      expect(t.welt[w].n).toBeTruthy();
      for (const o of WELTEN[w].orte) expect(t.ort[o.id]?.n, o.id).toBeTruthy();
      for (const n of WELTEN[w].nachbarn) expect(t.nachbar[n.id]?.den, n.id).toBeTruthy();
    }
    expect(t.gruppen.flatMap((g) => g.a).sort()).toEqual([...ARBEITEN].sort());
  });
  it('hat zu jedem Ereignis Titel, Text, alle Wahlen und ein belegtes Echo', () => {
    for (const e of EREIGNISSE) {
      const x = t.ereignis[e.id];
      expect(x, e.id).toBeDefined();
      for (const o of e.wahl) expect(x!.wahl[o.id], `${e.id}.${o.id}`).toBeDefined();
      for (const w of WELT_REIHE) {
        const echo = typeof x!.echo === 'function' ? x!.echo(w) : x!.echo;
        expect(echo.archiv !== undefined || (echo.quellen?.length ?? 0) > 0, `${e.id} ohne Beleg`).toBe(true);
        if (echo.archiv) expect(archiv.has(echo.archiv), `${e.id}: ${echo.archiv}`).toBe(true);
        for (const q of echo.quellen ?? []) expect(quelle.has(q), `${e.id}: ${q}`).toBe(true);
      }
    }
    for (const q of t.ui.modellQuellen) expect(quelle.has(q), q).toBe(true);
  });
  it('verwendet Namen, die in eine Kachel passen', () => {
    for (const x of KOENNEN) expect(t.koennen('aue', x.id).n.length, x.id).toBeLessThanOrEqual(26);
  });
  it('erzählt in der Savanne nichts von Schnee und Winter', () => {
    const f = { die: 'die Leute', den: 'den Leuten', a: 'Eisen', b: 'Glas', n: 9, welt: 'savanne' } as const;
    const texte = [
      ...EREIGNISSE.flatMap((e) => {
        const x = t.ereignis[e.id]!;
        return [x.titel, x.text(f), ...e.wahl.map((o) => x.wahl[o.id]!.t)];
      }),
      ...KOENNEN.flatMap((x) => {
        const k = t.koennen('savanne', x.id);
        return [k.spur, k.da];
      }),
    ];
    expect(texte.filter((x) => /Winter|Schnee|Frühling|Herbst|Sommer|Frost|friert|\bWolf\b/.test(x))).toEqual(
      [],
    );
  });
  it('beugt Zahlwörter richtig und nennt den Vorrat, wenn er nicht reicht', () => {
    const { ui } = t;
    expect(ui.bauFertig('Haus für Kranke', 1)).toBe('Haus für Kranke in einer Generation');
    expect(ui.ideeFertig('Räderuhr', 1)).toBe('Räderuhr in etwa einer Generation');
    expect(ui.ideeFertig('Räderuhr', 3)).toBe('Räderuhr in etwa 3 Generationen');
    expect(ui.hunger(1, false)).toBe('Ein Mensch würde hungern.');
    expect(ui.hunger(3, true)).toBe('Trotz Vorrat würden 3 Menschen hungern.');
    expect(ui.bohrkernText(1)).toBe('Jede Schicht ist eine Generation. Noch liegt erst eine da.');
    expect(ui.rueckZahlen(1, 0, 1)).toBe(
      'Eine Fertigkeit habt ihr selbst gefunden, keine von anderen gelernt, eine zwischendurch vergessen.',
    );
    expect(ui.rueckZahlen(41, 12, 0)).toBe(
      '41 Fertigkeiten habt ihr selbst gefunden, 12 von anderen gelernt und keine vergessen.',
    );
  });
  it('bildet für jeden Eintrag und jede Folge vollständige Sätze', () => {
    const arten = new Set<string>();
    for (const w of WELT_REIHE)
      for (const saat of [1, 2]) {
        let gesehen = 0;
        spiele(w, saat, 90, (z) => {
          for (const e of z.chronik.slice(gesehen)) {
            arten.add(e.art);
            const s = t.satz(w, e).text;
            expect(s.length, JSON.stringify(e)).toBeGreaterThan(6);
            expect(s).not.toMatch(/undefined|NaN|null|\bfunction\b|[?!]:/);
          }
          gesehen = z.chronik.length;
          if (!z.ereignis) return;
          const f = t.fuellung(z, z.ereignis.ziel),
            x = t.ereignis[z.ereignis.id]!;
          const kopf = x.text(f);
          expect(kopf, z.ereignis.id).not.toMatch(/undefined|NaN|„“|\s\s/);
          for (const o of moeglichkeiten(z)) {
            const n = x.wahl[o.id]!.n;
            if (o.frei)
              expect(typeof n === 'string' ? n : n(f), `${z.ereignis.id}.${o.id}`).not.toMatch(
                /undefined|„“/,
              );
            for (const g of t.folgen(z, o.w)) expect(g.text).not.toMatch(/undefined|NaN/);
          }
        });
      }
    for (const a of [
      'ort',
      'nachbar',
      'handel',
      'gelernt',
      'gehoert',
      'beobachtet',
      'bau',
      'ereignis',
      'menschen',
    ])
      expect(arten.has(a), a).toBe(true);
  });
});

describe('Hinweise des Tals', () => {
  /** Runde, in der ein Hinweis zum ersten Mal zutrifft */
  const wann = (id: string, zuege: (z: Zustand) => Plan, runden: number, welt: WeltId): number | null => {
    const h = HINWEISE.find((x) => x.id === id)!;
    let z = neu(welt, 4711);
    while (!z.zuEnde && z.runde <= runden) {
      if (z.ereignis) {
        z = entscheide(z, rateWahl(z));
        continue;
      }
      z = { ...z, plan: zuege(z) };
      if (h.wenn(z, auskunft(z))) return z.runde;
      z = runde(z, z.plan);
    }
    return null;
  };
  it('sagt einer Gruppe, die nur sammelt und jagt, woran sie nicht wächst', () => {
    const plan: Plan = { ...leererPlan(), sammeln: 7, jagen: 3, rohstoffe: 1, lehren: 1 };
    for (const welt of WELT_REIHE) {
      const r = wann('knapp', () => plan, 40, welt);
      expect(r, welt).not.toBeNull();
      expect(r, welt).toBeGreaterThan(8);
    }
  });
  it('erklärt die Hände sofort und die Ideen, sobald es welche gibt', () => {
    for (const welt of WELT_REIHE) {
      expect(wann('haende', ratePlan, 5, welt), welt).toBe(1);
      expect(wann('idee', ratePlan, 10, welt), welt).toBeLessThanOrEqual(5);
    }
  });
});

describe('Spielstände des Tals', () => {
  it('legt an, listet, liest und löscht', () => {
    for (const x of taeler()) vergiss(x.id);
    const a = neuesTal('aue', 1000),
      b = neuesTal('savanne', 2000);
    expect(taeler().map((x) => x.id)).toEqual([b.id, a.id]);
    sichere({ ...a, zeit: 3000, z: runde(a.z) });
    expect(taeler()[0]).toMatchObject({ id: a.id, runde: 2, welt: 'aue' });
    expect(holeTal(a.id)!.z.runde).toBe(2);
    vergiss(a.id);
    expect(holeTal(a.id)).toBeNull();
    expect(taeler()).toHaveLength(1);
    vergiss(b.id);
  });
  it('übersteht Sichern und Einlesen ohne Verlust und spielt gleich weiter', () => {
    for (const w of WELT_REIHE) {
      const z = spiele(w, 5, 70),
        s = { art: 'tal' as const, version: 1 as const, id: 'x', zeit: 1, z, hinweise: ['haende'] };
      const da = pruefe(JSON.parse(JSON.stringify(s)))!;
      expect(da.z).toEqual(z);
      expect(da.hinweise).toEqual(['haende']);
      const plan = ratePlan({ ...z, ereignis: null });
      expect(runde({ ...da.z, ereignis: null }, plan)).toEqual(runde({ ...z, ereignis: null }, plan));
    }
  });
  it('weist Fremdes ab und repariert Beschädigtes', () => {
    for (const x of [
      '',
      '{}',
      '[]',
      'null',
      '{"art":"tal"}',
      '{"art":"tal","version":1,"z":{"version":1,"welt":"mond","runde":1,"menschen":3}}',
    ])
      expect(liesDatei(x)).toBeNull();
    const z = spiele('aue', 9, 30) as unknown as Record<string, unknown>;
    const kaputt = {
      ...z,
      wald: 7,
      halt: 'viel',
      wissen: { ...(z.wissen as object), zauberei: { kraft: 1, seit: 1 }, speer: { kraft: -4 } },
      plan: { jagen: 99 },
      bauten: ['dorf', 'schloss'],
      chronik: [
        { r: 1, art: 'quatsch' },
        { r: 1, art: 'anfang' },
      ],
      ereignis: { id: 'gibtsnicht' },
      orte: 'überall',
    };
    const da = pruefe({ art: 'tal', version: 1, id: 'k', zeit: 1, z: kaputt })!;
    expect(da.z.wald).toBe(1);
    expect(da.z.halt).toBe(0.7);
    expect(da.z.wissen.zauberei).toBeUndefined();
    expect(da.z.wissen.speer!.kraft).toBe(0);
    expect(da.z.plan.jagen).toBeLessThanOrEqual(freieHaende(da.z));
    expect(da.z.bauten).toEqual(['dorf']);
    expect(da.z.chronik).toHaveLength(1);
    expect(da.z.ereignis).toBeNull();
    expect(runde(da.z).runde).toBe(da.z.runde + 1);
  });
});
