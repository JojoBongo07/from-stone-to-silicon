import { BAUTEN, BAUTEN_NACH_ID, KOENNEN, KOENNEN_NACH_ID, REIHENFOLGE } from './koennen.ts';
import {
  ausgeuebt,
  baubar,
  freieHaende,
  gebunden,
  greifbar,
  grundlage,
  kraefte,
  maengel,
  moeglich,
  rechne,
  stoffe,
  summe,
  wirkgrad,
  zielkraft,
  type Kraefte,
  type Mangel,
  type Prognose,
} from './maschine.ts';
import { type ArbeitId, type BauId, type Koennen, type StoffId, type WeltId, type Zustand } from './typen.ts';
import { WELTEN } from './welten.ts';

/** Was die Oberfläche über einen Spielstand wissen will: Vorausschau, Engpässe, Ahnungen. Rein und ohne Text. */
export interface Auskunft {
  q: Kraefte;
  p: Prognose;
  frei: number;
  gebunden: number;
  /** so viele Menschen werden aus der laufenden Ernte satt */
  nahrung: number;
  hungern: number;
  ausVorrat: boolean;
  danach: number;
  /** Fertigkeiten, deren Verbreitung bei diesem Plan unter ein Fünftel sinkt */
  verblassend: string[];
  idee: { id: string; g: number | null } | null;
  bau: { id: BauId; g: number | null; fehlt: Mangel[] } | null;
  /** Generationen bis zum nächsten Fund, null = nichts mehr zu finden, Infinity = niemand sucht */
  fund: number | null;
  naechster: { id: string; haende: number } | null;
}

/** Eintrag im Archiv, der für die Fertigkeit steht */
export const archivId = (welt: WeltId, id: string): string =>
  WELTEN[welt].archiv[id] ?? KOENNEN_NACH_ID.get(id)?.archiv ?? id;

/** Generationen, bis eine verfolgte Idee gelingt */
export function ideeDauer(
  z: Zustand,
  id: string,
  p: Prognose,
  verfolgt = z.fokus.includes(id),
): number | null {
  const x = KOENNEN_NACH_ID.get(id)!,
    i = z.ideen[id];
  if (!i || maengel(z, x.braucht, x.stufe).length) return null;
  const je =
    ((verfolgt ? p.versuch * (i.von ? 1.5 : 1) : 0) + (z.plan[x.arbeit] > 0 ? 0.12 : 0)) * grundlage(z, x);
  return je > 0 ? Math.max(1, Math.ceil((x.muehe - i.stand) / je)) : null;
}
export function auskunft(z: Zustand): Auskunft {
  const q = kraefte(z),
    p = rechne(z, z.plan, q),
    w = WELTEN[z.welt],
    geuebt = ausgeuebt(z, z.plan);
  const verblassend = Object.keys(z.wissen).filter(
    (id) => zielkraft(z, KOENNEN_NACH_ID.get(id)!, z.plan, q, geuebt) < 0.2,
  );
  const f =
    z.fokus.map((id) => ({ id, g: ideeDauer(z, id, p) })).sort((a, b) => (a.g ?? 999) - (b.g ?? 999))[0] ??
    null;
  let bau: Auskunft['bau'] = null;
  if (z.baustelle) {
    const b = BAUTEN_NACH_ID.get(z.baustelle.id)!,
      fehlt = baubar(z, b.id).filter((x) => x.art !== 'menschen');
    bau = {
      id: b.id,
      fehlt,
      g: p.bau > 0 && !fehlt.length ? Math.max(1, Math.ceil((b.kosten - z.baustelle.stand) / p.bau)) : null,
    };
  }
  const offen = [
    ...w.orte.filter((o) => !z.orte.includes(o.id)).map((o) => o.weit),
    ...w.nachbarn.filter((n) => !z.nachbarn[n.id]!.entdeckt).map((n) => n.weit),
  ].sort((a, b) => a - b)[0];
  const je = z.plan.erkunden * 0.8 * q.mal.erkunden;
  let naechster: Auskunft['naechster'] = null;
  const kandidaten = w.nachbarn
    .filter((n) => z.nachbarn[n.id]!.entdeckt && z.nachbarn[n.id]!.krise === 0 && !p.partner.includes(n.id))
    .sort((a, b) => a.weg - b.weg);
  if (kandidaten.length)
    for (let h = 1; h <= 6 && !naechster; h++) {
      const mehr = rechne(z, { ...z.plan, handel: z.plan.handel + h }, q).partner.find(
        (n) => !p.partner.includes(n),
      );
      if (mehr) naechster = { id: mehr, haende: z.plan.handel + h };
    }
  const danach = Math.max(0, Math.round(z.menschen * (1 + p.wachstum)));
  return {
    q,
    p,
    frei: freieHaende(z) - summe(z.plan),
    gebunden: gebunden(z),
    nahrung: Math.floor(p.f * z.menschen + 1e-6),
    hungern: Math.max(0, Math.round(z.menschen * (1 - p.gedeckt))),
    ausVorrat: p.f < 1 && z.vorrat > 0.005,
    danach,
    verblassend,
    idee: f,
    bau,
    fund:
      offen === undefined
        ? null
        : je > 0
          ? Math.max(1, Math.ceil((offen - z.erkundet) / je - 1e-9))
          : Infinity,
    naechster,
  };
}

/** Welche Fertigkeiten einer Arbeit wie stark helfen */
export function hilft(z: Zustand, a: ArbeitId): { id: string; d: number }[] {
  const aus: { id: string; d: number }[] = [];
  for (const id in z.wissen) {
    const x = KOENNEN_NACH_ID.get(id)!,
      w = x.w[a];
    const d =
      (w === undefined ? 0 : (w - 1) * wirkgrad(z, id)) +
      (a === 'felder' && x.w.land ? (x.w.land - 1) * wirkgrad(z, id) : 0);
    if (Math.abs(d) >= 0.005) aus.push({ id, d });
  }
  return aus.sort((x, y) => y.d - x.d);
}

export type Ahnung =
  { art: 'arbeit'; a: ArbeitId[] } | { art: 'menschen'; n: number } | { art: 'stoff' | 'fern' | 'zeit' };
/** Vage Hinweise darauf, was als Nächstes auffallen könnte, ohne es zu verraten */
export function ahnungen(z: Zustand): Ahnung[] {
  const da = stoffe(z),
    w = WELTEN[z.welt],
    aus: Ahnung[] = [];
  const hier = (s: StoffId): boolean => w.orte.some((o) => o.stoffe.includes(s));
  const dazu = (a: Ahnung): void => {
    if (!aus.some((b) => b.art === a.art && (a.art !== 'arbeit' || JSON.stringify(b) === JSON.stringify(a))))
      aus.push(a);
  };
  for (const x of KOENNEN) {
    if (z.wissen[x.id] || z.ideen[x.id] || !moeglich(z, x) || !greifbar(z, x)) continue;
    const s = x.spur ?? {},
      fehltArbeit = (s.a ?? []).filter((a) => z.plan[a] === 0);
    const fehltStoff = (s.stoffe ?? []).filter((o) => !da.has(o));
    if (s.k?.some((id) => !z.wissen[id])) continue;
    if (fehltStoff.length) dazu({ art: hier(fehltStoff[0]!) ? 'stoff' : 'fern' });
    else if (s.menschen && z.menschen < s.menschen) dazu({ art: 'menschen', n: s.menschen });
    else if (fehltArbeit.length) dazu({ art: 'arbeit', a: fehltArbeit });
    else dazu({ art: 'zeit' });
  }
  const rang = { arbeit: 0, zeit: 1, stoff: 2, menschen: 3, fern: 4 };
  return aus.sort((a, b) => rang[a.art] - rang[b.art]).slice(0, 3);
}

/** Bauten, die man anbieten kann, samt dem, was noch fehlt */
export function bauliste(z: Zustand): { id: BauId; fehlt: Mangel[]; kosten: number }[] {
  return BAUTEN.filter((b) => !z.bauten.includes(b.id))
    .map((b) => ({
      id: b.id,
      kosten: b.kosten - (z.baustelle?.id === b.id ? z.baustelle.stand : 0),
      fehlt: baubar(z, b.id),
    }))
    .filter(
      (b) =>
        b.fehlt.every((x) => x.art === 'menschen' || x.art === 'partner') || (b.id === 'dorf' && z.runde > 4),
    )
    .sort((a, b) => a.fehlt.length - b.fehlt.length || a.kosten - b.kosten);
}

/** Bedingung für einen Hinweis zur Bedienung; der erste zutreffende wird gezeigt */
export const HINWEISE: readonly { id: string; wenn: (z: Zustand, a: Auskunft) => boolean }[] = [
  { id: 'haende', wenn: (z) => z.runde <= 2 },
  { id: 'idee', wenn: (z) => Object.keys(z.ideen).length >= 2 && z.runde >= 3 },
  { id: 'verblasst', wenn: (z, a) => a.verblassend.some((id) => (z.wissen[id]?.kraft ?? 0) < 0.4) },
  {
    id: 'dorf',
    wenn: (z) => !z.bauten.includes('dorf') && z.baustelle?.id !== 'dorf' && baubar(z, 'dorf').length === 0,
  },
  { id: 'nachbar', wenn: (z) => z.plan.handel === 0 && Object.values(z.nachbarn).some((n) => n.entdeckt) },
  { id: 'mangel', wenn: (_z, a) => a.p.versorgt < 0.6 },
  {
    id: 'knapp',
    wenn: (z, a) => z.runde > 8 && z.menschen < 160 && a.p.wachstum < 0.02 && !z.wissen.ackerbau,
  },
  {
    id: 'stoff',
    wenn: (z) =>
      Object.keys(z.ideen).some((id) =>
        maengel(z, KOENNEN_NACH_ID.get(id)!.braucht).some((m) => m.art === 'stoff'),
      ),
  },
  {
    id: 'bau',
    wenn: (z) =>
      Object.keys(z.wissen).some((id) => {
        const b = KOENNEN_NACH_ID.get(id)!.bau;
        return b !== undefined && !z.bauten.includes(b) && z.baustelle?.id !== b;
      }),
  },
  { id: 'wald', wenn: (z) => z.wald < 0.45 },
];

/** jüngste Fertigkeit, nach der sich die Farbe des Tals richtet */
export const juengste = (z: Zustand): Koennen =>
  KOENNEN[Math.max(...Object.keys(z.wissen).map((id) => REIHENFOLGE.get(id)!))]!;
