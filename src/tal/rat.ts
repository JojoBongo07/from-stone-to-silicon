import { BAUTEN, KOENNEN_NACH_ID } from './koennen.ts';
import {
  KETTE,
  baubar,
  freieHaende,
  grundlage,
  kraefte,
  leererPlan,
  maengel,
  moeglichkeiten,
  rechne,
  summe,
} from './maschine.ts';
import { NAHRUNG, type ArbeitId, type BauId, type Plan, type Zustand } from './typen.ts';
import { WELTEN } from './welten.ts';

/**
 * Der Rat der Alten: ein vernünftiger, nicht perfekter Vorschlag. Er verteilt Hände, wählt Ideen und Bauten.
 * Dieselben Regeln steuern die Testspieler, mit denen das Spiel ausbalanciert ist.
 */
export function rateFokus(z: Zustand, n = z.plan.versuchen >= 4 ? 2 : 1): string[] {
  const reif = Object.keys(z.ideen).filter(
    (id) => maengel(z, KOENNEN_NACH_ID.get(id)!.braucht, KOENNEN_NACH_ID.get(id)!.stufe).length === 0,
  );
  const wert = (id: string): number => {
    const x = KOENNEN_NACH_ID.get(id)!,
      i = z.ideen[id]!,
      rest = Math.max(0.3, x.muehe - i.stand) / (grundlage(z, x) * (i.von ? 1.5 : 1));
    const nutzen =
      1 +
      (KETTE.includes(id) ? 1.4 : 0) +
      (x.w.felder ?? 1) +
      (x.w.land ?? 1) * 0.6 +
      (x.w.werkzeug ?? 0) * 3 +
      (x.w.gesund ?? 0) * 3 +
      (x.w.versuchen ?? 1) * 1.5 +
      (x.w.lehren ?? 1) * 0.6 +
      (id === 'ackerbau' && z.menschen > 60 ? 3 : 0);
    return nutzen / rest;
  };
  return reif.sort((a, b) => wert(b) - wert(a)).slice(0, n);
}
export function rateBau(z: Zustand): BauId | null {
  if (z.baustelle) return z.baustelle.id;
  const offen = BAUTEN.filter((b) => !z.bauten.includes(b.id) && baubar(z, b.id).length === 0);
  return offen.sort((a, b) => a.kosten - b.kosten)[0]?.id ?? null;
}
export function ratePlan(z: Zustand): Plan {
  const n = freieHaende(z),
    q = kraefte(z),
    p: Plan = leererPlan();
  const nahrung = NAHRUNG.filter(
    (a) => (a !== 'felder' || z.wissen.ackerbau) && (a !== 'herden' || z.wissen.viehhaltung),
  );
  const welt = WELTEN[z.welt],
    fern = Math.max(...welt.orte.map((o) => o.weit), ...welt.nachbarn.map((x) => x.weit));
  const bau = rateBau(z) !== null,
    unbekannt = z.erkundet < fern,
    bekannt = welt.nachbarn.some((x) => z.nachbarn[x.id]!.entdeckt);
  p.handwerk = 1;
  p.lehren = 1;
  // Handel bringt Zinn, Ideen und später auch Getreide, deshalb zählt er vor den Feldern
  if (bekannt && z.menschen > 120)
    for (let i = 0; i < 2; i++)
      if (rechne(z, p, q).partner.length < 3 && (i === 0 || rechne(z, p, q).partner.length === 0)) p.handel++;
  // So viel Nahrung wie nötig. Je mehr Hände das bindet, desto eher begnügt sich der Rat mit einem Tal, das nicht wächst
  for (let i = 0; summe(p) < n - 2; i++) {
    const f = rechne(z, p, q).f + Math.min(0.05, z.vorrat * 0.15);
    if (f >= (i <= 5 ? 1.14 : i === 6 ? 1.03 : 0.93)) break;
    const beste = nahrung
      .map((a) => ({ a, f: rechne(z, { ...p, [a]: p[a] + 1 }, q).f }))
      .sort((x, y) => y.f - x.f)[0]!;
    // Ist das Land voll, bringt eine weitere Hand kaum noch etwas
    if (f > 0.9 && beste.f - rechne(z, p, q).f < 0.06) break;
    p[beste.a]++;
  }
  const wuensche: [ArbeitId, boolean][] = [
    ['versuchen', true],
    ['bauen', bau],
    ['erkunden', unbekannt],
    ['rohstoffe', true],
    ['versuchen', true],
    ['versuchen', true],
    ['bauen', bau],
    ['handwerk', true],
    ['versuchen', true],
    ['handel', bekannt && rechne(z, p, q).partner.length < 3],
    ['rohstoffe', true],
    ['lehren', true],
    ['versuchen', true],
    ['bauen', bau],
    ['versuchen', true],
    ['versuchen', true],
    ['lehren', true],
  ];
  // Ohne jemanden, der Holz und Ton holt, entsteht manche Beobachtung nie: ab und zu wechseln
  if (z.runde % 3 === 0) wuensche.unshift(['rohstoffe', true]);
  for (const [a, sinn] of wuensche) if (summe(p) < n && sinn) p[a]++;
  while (summe(p) < n) p.versuchen++;
  return p;
}
/** Entscheidung nach Augenmaß: Menschen zählen am meisten */
export function rateWahl(z: Zustand): string {
  const w = moeglichkeiten(z).filter((o) => o.frei);
  const wert = (o: (typeof w)[number]): number =>
    (o.w.menschen ?? 0) * 6 +
    (o.w.halt ?? 0) * (z.halt < 0.45 ? 5 : 2) +
    (o.w.vorrat ?? 0) * 1.2 +
    (o.w.wald ?? 0) * 3 +
    (o.w.boden ?? 0) * 2 -
    (o.w.salz ?? 0) * 3 +
    (o.w.gesund ?? 0) * 2 +
    (o.w.luft ?? 0) * 2 -
    (o.w.bindung ? o.w.bindung[0] * o.w.bindung[1] * 0.07 : 0) +
    (o.w.ideen ?? []).reduce((s, [, a]) => s + a, 0) * 0.8 +
    (o.w.kraft ?? []).reduce((s, [, a]) => s + a, 0) * 1.2 +
    (o.w.gunst ?? []).reduce((s, [, a]) => s + a, 0) * 0.5 -
    (o.w.krise ?? []).reduce((s, [, a]) => s + a, 0) * 0.06 +
    (o.w.bau ? 0.8 : 0) +
    (o.w.marken ?? []).reduce(
      (s, [m, d]) =>
        s +
        (['saatarm', 'zoegern', 'absonderung', 'haerte', 'ungleich', 'winter'].includes(m)
          ? -0.25
          : d === 0
            ? 0.35
            : 0.1),
      0,
    );
  return w.sort((a, b) => wert(b) - wert(a))[0]!.id;
}
