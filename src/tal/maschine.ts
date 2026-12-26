import { klemme, stufe } from './rechnen.ts';
import {
  BAUTEN_NACH_ID,
  KOENNEN,
  KOENNEN_NACH_ID,
  MENSCHEN_JE_STUFE,
  MITGEBRACHT,
  REIHENFOLGE,
} from './koennen.ts';
import { EREIGNISSE, MARKEN, type Lage, type Wandel } from './ereignisse.ts';
import {
  ARBEITEN,
  HAENDE,
  NAHRUNG,
  type ArbeitId,
  type BauId,
  type Bedingung,
  type Eintrag,
  type Faktor,
  type Koennen,
  type Plan,
  type StoffId,
  type WeltId,
  type Zusatz,
  type Zustand,
} from './typen.ts';
import { WELTEN } from './welten.ts';

/**
 * Die Rechenmaschine des Tals: rein, ohne Oberfläche, mit reproduzierbarem Zufall. `runde` nimmt Zustand
 * und Plan und liefert einen neuen Zustand. Eine Runde steht für eine Generation.
 */

// ------------------------------------------------------------------ Hilfen
const FAKTOREN: readonly Faktor[] = [...ARBEITEN, 'land'];
const ZUSAETZE: readonly Zusatz[] = [
  'werkzeug',
  'gesund',
  'halt',
  'vorrat',
  'wachstum',
  'bewahren',
  'schutz',
  'erde',
];

/** Zufallszahl aus dem Zustand; der Würfel läuft mit, damit Spielstände exakt weiterlaufen */
function wurf(z: Zustand): number {
  const a = (z.wuerfel = (z.wuerfel + 0x6d2b79f5) | 0);
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const leererPlan = (): Plan => Object.fromEntries(ARBEITEN.map((a) => [a, 0])) as Plan;
export const summe = (p: Plan): number => ARBEITEN.reduce((s, a) => s + p[a], 0);
export const gebunden = (z: Zustand): number =>
  Math.min(
    4,
    z.bindungen.reduce((s, b) => s + b.haende, 0),
  );
export const freieHaende = (z: Zustand): number => HAENDE - gebunden(z);
export const markeAn = (z: Zustand, m: string): boolean =>
  z.marken[m] !== undefined && (z.marken[m] === 0 || z.marken[m]! >= z.runde);
export const sesshaft = (z: Zustand): boolean => z.bauten.includes('dorf');

/** Wirkungsgrad einer Fertigkeit: braucht Leute, die sie können, und oft einen Bau im Großen */
export function wirkgrad(z: Zustand, id: string): number {
  const w = z.wissen[id];
  if (!w) return 0;
  const bau = KOENNEN_NACH_ID.get(id)?.bau;
  return stufe(0.06, 0.6, w.kraft) * (bau && !z.bauten.includes(bau) ? 0.4 : 1);
}
/** Zu Erreichbares: Fundorte im Tal und Waren der Handelspartner */
export function stoffe(z: Zustand): Map<StoffId, string> {
  const aus = new Map<StoffId, string>();
  for (const o of WELTEN[z.welt].orte) if (z.orte.includes(o.id)) for (const s of o.stoffe) aus.set(s, o.id);
  for (const n of WELTEN[z.welt].nachbarn)
    if (z.nachbarn[n.id]?.handel) for (const s of n.stoffe) if (!aus.has(s)) aus.set(s, n.id);
  return aus;
}
export const partner = (z: Zustand): string[] =>
  WELTEN[z.welt].nachbarn.filter((n) => z.nachbarn[n.id]?.handel).map((n) => n.id);

export interface Kraefte {
  mal: Record<Faktor, number>;
  plus: Record<Zusatz, number>;
  hitze: number;
  brennstoff: number;
  rauch: number;
}
export function kraefte(z: Zustand): Kraefte {
  const mal = Object.fromEntries(FAKTOREN.map((f) => [f, 1])) as Record<Faktor, number>;
  const plus = Object.fromEntries(ZUSAETZE.map((f) => [f, 0])) as Record<Zusatz, number>;
  const q: Kraefte = { mal, plus, hitze: 700, brennstoff: 0, rauch: 0 };
  const wirke = (w: Koennen['w'], s: number): void => {
    for (const f of FAKTOREN) if (w[f] !== undefined) mal[f] *= 1 + (w[f] - 1) * s;
    for (const f of ZUSAETZE) if (w[f] !== undefined) plus[f] += w[f] * s;
    if (w.hitze && s > 0.45) q.hitze = Math.max(q.hitze, w.hitze);
    q.brennstoff += (w.brennstoff ?? 0) * s;
    q.rauch += (w.rauch ?? 0) * s;
  };
  for (const id in z.wissen) wirke(KOENNEN_NACH_ID.get(id)!.w, wirkgrad(z, id));
  for (const b of z.bauten) wirke(BAUTEN_NACH_ID.get(b)!.w, 1);
  for (const m in z.marken) if (markeAn(z, m) && MARKEN[m]) wirke(MARKEN[m], 1);
  return q;
}

// ------------------------------------------------------------------ Bedingungen
export type Mangel =
  | { art: 'k'; id: string }
  | { art: 'eines'; ids: string[] }
  | { art: 'stoff'; id: StoffId }
  | { art: 'hitze' | 'menschen' | 'partner'; n: number }
  | { art: 'bau'; id: BauId }
  | { art: 'herde' | 'zug' };
export function maengel(z: Zustand, b: Bedingung, stufeK = 0): Mangel[] {
  const aus: Mangel[] = [],
    da = stoffe(z),
    kann = (id: string): boolean => (z.wissen[id]?.kraft ?? 0) > 0;
  for (const id of b.k ?? []) if (!kann(id)) aus.push({ art: 'k', id });
  for (const g of b.eines ?? []) if (!g.some(kann)) aus.push({ art: 'eines', ids: g });
  for (const s of b.stoffe ?? []) if (!da.has(s)) aus.push({ art: 'stoff', id: s });
  if (b.hitze && kraefte(z).hitze < b.hitze) aus.push({ art: 'hitze', n: b.hitze });
  const n = Math.max(b.menschen ?? 0, MENSCHEN_JE_STUFE[stufeK] ?? 0);
  if (z.menschen < n) aus.push({ art: 'menschen', n });
  if (b.partner && partner(z).length < b.partner) aus.push({ art: 'partner', n: b.partner });
  for (const id of b.bau ?? []) if (!z.bauten.includes(id)) aus.push({ art: 'bau', id });
  if (b.herde && !WELTEN[z.welt].herde) aus.push({ art: 'herde' });
  if (b.zug && !WELTEN[z.welt].zug && !markeAn(z, 'zugtiere')) aus.push({ art: 'zug' });
  return aus;
}
export const moeglich = (z: Zustand, x: Koennen): boolean =>
  (!x.nur || x.nur.includes(z.welt)) && !x.nicht?.includes(z.welt);
/** Fertigkeiten, deren Wissensgrundlage da ist, auch wenn noch Stoffe, Hitze oder Menschen fehlen */
export const greifbar = (z: Zustand, x: Koennen): boolean =>
  maengel(z, { k: x.braucht.k ?? [], eines: x.braucht.eines ?? [] }).length === 0;
export function baubar(z: Zustand, id: BauId): Mangel[] {
  return maengel(z, BAUTEN_NACH_ID.get(id)!.braucht);
}

// ------------------------------------------------------------------ Vorausberechnung
export interface Prognose {
  ertrag: Record<ArbeitId, number>;
  einfuhr: number;
  /** Nahrung im Verhältnis zum Bedarf, ohne und mit Vorrat */
  f: number;
  gedeckt: number;
  wachstum: number;
  /** 0 bis 1: Anteil der Menschen mit gutem Werkzeug */
  werkzeug: number;
  /** wie weit Holz, Ton und Erz für Handwerk und Bau reichen */
  versorgt: number;
  /** überschüssige Waren, 0 bis 1 gesättigt */
  ware: number;
  waren: number;
  handelskraft: number;
  partner: string[];
  bau: number;
  /** Fortschritt je verfolgter Idee, ehe der Zufall mitredet */
  versuch: number;
}
export function rechne(z: Zustand, plan: Plan, q = kraefte(z)): Prognose {
  const w = WELTEN[z.welt],
    M = z.menschen,
    m = q.mal,
    hand = M / HAENDE,
    ses = sesshaft(z);
  const kohle = wirkgrad(z, 'kokshochofen');
  const roh =
    1 +
    plan.rohstoffe *
      1.7 *
      m.rohstoffe ** 0.8 *
      (z.wald < 0.3 ? 0.55 + 0.45 * Math.max(kohle, z.wald / 0.3) : 1);
  const abnahme = plan.handwerk + plan.bauen;
  const versorgt = abnahme > 0 ? Math.min(1, roh / abnahme) : 1;
  const waren = plan.handwerk * m.handwerk * versorgt;
  const werkzeug = Math.min(1, (0.3 + waren) / 1.25);
  const T = (0.84 + 0.16 * werkzeug) * (1 + q.plus.werkzeug * werkzeug);
  const ueber = Math.max(0, waren - 1.25),
    ware = ueber / (ueber + 2.2);

  const eff = (h: number, tragkraft: number, je: number): number =>
    h > 0 && tragkraft > 1 ? tragkraft * (1 - Math.exp((-h * hand * je) / tragkraft)) : 0;
  const kunst = wirkgrad(z, 'haber-bosch');
  const erde0 = (0.3 + 0.7 * z.boden) * (1 - z.salz * (markeAn(z, 'gerste') ? 0.35 : 0.75));
  const erde = erde0 + (1 - erde0) * 0.8 * kunst;
  const ertrag = leererPlan();
  ertrag.sammeln = eff(plan.sammeln, w.pflanzen * (0.35 + 0.65 * z.wald) * m.sammeln, 2.5 * m.sammeln ** 0.6);
  ertrag.jagen = eff(
    plan.jagen,
    w.wild * z.wild * m.jagen,
    2.9 * m.jagen ** 0.5 * T ** 0.4 * (ses ? 0.85 : 1),
  );
  ertrag.fischen = eff(plan.fischen, w.fisch * m.fischen, 2.2 * m.fischen ** 0.6);
  if (z.wissen.ackerbau)
    ertrag.felder = eff(
      plan.felder,
      w.land * 2.8 * m.land * erde,
      2.1 * m.felder * T * (ses ? 1 : 0.55) * (0.4 + 0.6 * erde),
    );
  if (z.wissen.viehhaltung)
    ertrag.herden = eff(
      plan.herden,
      w.weide * 1.6 * m.herden * (1.1 - 0.4 * z.wald),
      1.95 * m.herden * T ** 0.4,
    );

  const handelskraft = plan.handel * 0.75 * m.handel ** 0.75 * (0.55 + 0.45 * ware);
  const verbunden: string[] = [];
  let rest = handelskraft;
  for (const n of [...w.nachbarn].sort((a, b) => a.weg - b.weg)) {
    const s = z.nachbarn[n.id];
    if (!s?.entdeckt || s.krise > 0 || s.gunst < 0.12 || rest < n.weg) continue;
    rest -= n.weg;
    verbunden.push(n.id);
  }
  const einfuhr = verbunden.length ? M * Math.min(0.45, (handelskraft / HAENDE) * 0.4 * ware) : 0;
  const f = (NAHRUNG.reduce((s, a) => s + ertrag[a], 0) + einfuhr) / M;
  const gedeckt = f < 1 ? Math.min(1, f + z.vorrat) : f;
  const kinder = 1 - 0.45 * ware * wirkgrad(z, 'zeitschrift');
  const spitze = (ses ? 0.15 : 0.066) + q.plus.wachstum;
  const wachstum =
    gedeckt >= 0.999
      ? spitze *
          klemme((gedeckt - 1) / 0.2 + 0.1) *
          (0.45 + 0.75 * z.gesund) *
          (0.85 + 0.25 * z.halt) *
          kinder -
        (z.gesund < 0.25 ? (0.25 - z.gesund) * 0.15 : 0)
      : -(1 - gedeckt) * (M < 60 ? 0.6 : 0.8);
  return {
    ertrag,
    einfuhr,
    f,
    gedeckt,
    wachstum,
    werkzeug,
    versorgt,
    ware,
    waren,
    handelskraft,
    partner: verbunden,
    bau: plan.bauen * m.bauen * versorgt * (0.75 + 0.18 * Math.log10(Math.max(10, M))),
    versuch: (plan.versuchen * 0.85 * m.versuchen * (0.65 + 0.55 * z.halt)) / Math.max(1, z.fokus.length),
  };
}
/** Wie gut die Voraussetzungen sitzen, bestimmt das Tempo der Versuche */
export function grundlage(z: Zustand, x: Koennen): number {
  const alle = [
    ...(x.braucht.k ?? []),
    ...(x.braucht.eines ?? []).map((g) =>
      g.reduce((a, c) => ((z.wissen[c]?.kraft ?? 0) > (z.wissen[a]?.kraft ?? 0) ? c : a)),
    ),
  ];
  return alle.length
    ? 0.55 + 0.45 * Math.min(...alle.map((id) => klemme((z.wissen[id]?.kraft ?? 0) * 1.4)))
    : 1;
}
/** wohin sich die Verbreitung einer Fertigkeit bei diesem Plan bewegt */
export function zielkraft(
  z: Zustand,
  x: Koennen,
  plan: Plan,
  q: Kraefte,
  geuebt: ReadonlySet<string>,
): number {
  const enge = Math.max(
    0,
    Math.log10(Math.max(20, MENSCHEN_JE_STUFE[x.stufe]! * 0.8)) - Math.log10(Math.max(1, z.menschen)),
  );
  return klemme(
    0.02 +
      (geuebt.has(x.id) ? 0.44 : 0) +
      Math.min(0.5, 0.17 * plan.lehren * q.mal.lehren ** 0.7) +
      (z.wissen[x.id]?.schrift ? q.plus.bewahren : q.plus.bewahren * 0.3) -
      enge * 0.8 -
      (x.stufe - 1) * 0.03,
  );
}
/** Ausgeübt wird, wozu Hände und Stoffe da sind, und alles, worauf es aufbaut */
export function ausgeuebt(z: Zustand, plan: Plan): Set<string> {
  const da = stoffe(z),
    aus = new Set<string>();
  const mit = (id: string): void => {
    if (aus.has(id) || !z.wissen[id]) return;
    aus.add(id);
    const b = KOENNEN_NACH_ID.get(id)!.braucht;
    (b.k ?? []).forEach(mit);
    (b.eines ?? []).forEach((g) => g.filter((x) => z.wissen[x]).forEach(mit));
  };
  for (const id in z.wissen) {
    const x = KOENNEN_NACH_ID.get(id)!;
    if (plan[x.arbeit] > 0 && (x.braucht.stoffe ?? []).every((s) => da.has(s))) mit(id);
  }
  return aus;
}

// ------------------------------------------------------------------ Anfang
export function neu(welt: WeltId, saat: number): Zustand {
  const w = WELTEN[welt];
  return {
    version: 1,
    welt,
    saat,
    wuerfel: saat | 0,
    runde: 1,
    menschen: 30,
    vorrat: 0,
    wald: 0.96,
    wild: 0.95,
    boden: 0.95,
    salz: 0,
    luft: 1,
    halt: 0.7,
    gesund: 0.75,
    gueter: 0,
    erkundet: 0,
    orte: w.orte.filter((o) => o.weit === 0).map((o) => o.id),
    nachbarn: Object.fromEntries(
      w.nachbarn.map((n) => [n.id, { entdeckt: false, gunst: 0.4, stand: 3, krise: 0, handel: false }]),
    ),
    wissen: Object.fromEntries(MITGEBRACHT.map((id) => [id, { kraft: 0.9, seit: 0 }])),
    ideen: { schnur: { seit: 1, stand: 0 } },
    verloren: [],
    bauten: [],
    baustelle: null,
    fokus: ['schnur'],
    plan: { ...leererPlan(), sammeln: 4, jagen: 3, handwerk: 1, versuchen: 2, lehren: 1, erkunden: 1 },
    bindungen: [],
    marken: {},
    ereignis: null,
    zuletzt: {},
    chronik: [{ r: 1, art: 'anfang' }],
    schichten: [],
    zaehler: { satt: 0, wald: 0, uebernommen: 0 },
    vermaechtnisse: [],
    zuEnde: null,
  };
}

/** Nicht mehr Hände verteilen, als da sind; überzählige zuerst dort wegnehmen, wo es am wenigsten schmerzt */
export function passeAn(z: Zustand, plan: Plan): Plan {
  const p = { ...leererPlan() };
  for (const a of ARBEITEN) p[a] = Math.max(0, Math.round(plan[a] ?? 0));
  if (!z.wissen.ackerbau) p.felder = 0;
  if (!z.wissen.viehhaltung) p.herden = 0;
  const zuerst: ArbeitId[] = [
    'bauen',
    'erkunden',
    'versuchen',
    'handel',
    'handwerk',
    'rohstoffe',
    'lehren',
    'jagen',
    'sammeln',
    'fischen',
    'herden',
    'felder',
  ];
  for (let zuviel = summe(p) - freieHaende(z); zuviel > 0;) {
    const a = zuerst.filter((x) => p[x] > 0).sort((x, y) => p[y] - p[x])[0]!;
    p[a]--;
    zuviel--;
  }
  return p;
}

// ------------------------------------------------------------------ Eine Generation
export function runde(alt: Zustand, wunsch: Plan = alt.plan): Zustand {
  if (alt.ereignis || alt.zuEnde) return alt;
  const z = structuredClone(alt),
    w = WELTEN[z.welt],
    plan = passeAn(z, wunsch);
  z.plan = plan;
  const q = kraefte(z),
    p = rechne(z, plan, q),
    r = z.runde,
    ses = sesshaft(z);
  const melde = (e: Omit<Eintrag, 'r'>): void => void z.chronik.push({ r, ...e });
  let not: 'hunger' | 'seuche' | undefined;

  // Nahrung und Bevölkerung
  if (p.f < 1) z.vorrat = Math.max(0, z.vorrat - (1 - p.f));
  else z.vorrat = Math.min(vorratsraum(q), z.vorrat * 0.96 + (p.f - 1) * 0.5);
  const vorher = z.menschen;
  z.menschen = Math.max(0, Math.round(z.menschen * (1 + p.wachstum) + (p.wachstum > 0.01 ? 0.5 : 0)));
  if (p.gedeckt < 0.94) {
    not = 'hunger';
    melde({ art: 'hunger', n: vorher - z.menschen });
  }
  z.zaehler.satt = p.gedeckt < 0.985 ? 0 : z.zaehler.satt + 1;

  // Wild, Wald, Boden, Luft
  const jagd = p.ertrag.jagen / Math.max(1, w.wild * z.wild * q.mal.jagen);
  z.wild = klemme(z.wild + 0.3 * (1 - z.wild) * (0.35 + 0.65 * z.wald) - 0.16 * jagd, 0.08, 1);
  const kohle = wirkgrad(z, 'kokshochofen'),
    anbau = Math.min(1, p.ertrag.felder / (w.land * 5));
  const platz = 1 - 0.55 * anbau - 0.12 * Math.min(1, z.menschen / 9000);
  const feuerung =
    (q.brennstoff * plan.handwerk ** 0.7 * 0.0009 * (z.menschen / 100) ** 0.3 + z.menschen * 0.0000018) *
    (1 - 0.75 * kohle);
  const zuwachs = Math.min(
    Math.max(0, platz - z.wald),
    0.03 * (0.4 + z.wald) * (markeAn(z, 'schonwald') ? 2 : 1),
  );
  const lage = z.wald;
  z.wald = klemme(z.wald + zuwachs - feuerung - Math.max(0, z.wald - platz) * 0.3, 0.03, 1);
  if (lage >= 0.5 && z.wald < 0.5) melde({ art: 'wald50' });
  if (lage >= 0.25 && z.wald < 0.25) melde({ art: 'wald25' });
  const pflege = 0.007 + 0.011 * Math.min(1, plan.herden) + q.plus.erde;
  z.boden = klemme(
    z.boden +
      pflege * (1.2 - z.boden) -
      (p.ertrag.felder > 0 ? 0.0036 * plan.felder * (0.5 + anbau) : 0) -
      (z.wald < 0.3 ? (0.3 - z.wald) * 0.05 : 0),
    0.12,
    1,
  );
  if (z.bauten.includes('kanal'))
    z.salz = klemme(
      z.salz + (markeAn(z, 'draenage') ? -0.03 : w.salz * Math.min(1, plan.felder / 3)) - 0.003,
      0,
      1,
    );
  z.luft = klemme(
    z.luft -
      q.rauch *
        0.0018 *
        Math.min(2, 0.4 + p.waren / 12) *
        (markeAn(z, 'sauber') ? 0.6 : 1) *
        (1 - 0.8 * wirkgrad(z, 'sonnenstrom')) +
      0.005 * (1 - z.luft),
    0.15,
    1,
  );

  // Erkunden
  z.erkundet += plan.erkunden * 0.8 * q.mal.erkunden;
  for (const o of w.orte)
    if (!z.orte.includes(o.id) && o.weit <= z.erkundet) {
      z.orte.push(o.id);
      melde({ art: 'ort', id: o.id });
    }
  for (const n of w.nachbarn)
    if (!z.nachbarn[n.id]!.entdeckt && n.weit <= z.erkundet) {
      z.nachbarn[n.id]!.entdeckt = true;
      melde({ art: 'nachbar', id: n.id });
    }

  // Nachbarn und Handel
  for (const n of w.nachbarn) {
    const s = z.nachbarn[n.id]!,
      an = p.partner.includes(n.id);
    s.stand += n.tempo * (0.6 + 0.8 * wurf(z)) * (s.krise > 0 ? 0.2 : 1) + (an ? 0.12 : 0);
    if (an && !s.handel) melde({ art: 'handel', id: n.id });
    if (!an && s.handel) melde({ art: 'handelsende', id: n.id });
    s.handel = an;
    s.gunst = klemme(s.gunst + (an ? 0.05 : (0.4 - s.gunst) * 0.05));
    if (s.krise > 0 && --s.krise === 0) melde({ art: 'erholt', id: n.id });
    if (an && wurf(z) < 0.2 + 0.1 * Math.min(3, plan.handel) * s.gunst) uebernimm(z, n.id, melde);
  }

  // Bauen
  let leistung = p.bau;
  while (z.baustelle && leistung > 0) {
    const b = BAUTEN_NACH_ID.get(z.baustelle.id)!,
      rest = b.kosten - z.baustelle.stand;
    if (baubar(z, b.id).some((x) => x.art !== 'menschen')) break;
    if (leistung < rest) {
      z.baustelle.stand += leistung;
      leistung = 0;
    } else {
      z.bauten.push(b.id);
      z.baustelle = null;
      melde({ art: 'bau', id: b.id });
      leistung = 0;
    }
  }

  // Versuche: gelingen, wenn genug Mühe geleistet ist und nichts fehlt
  const geuebt = ausgeuebt(z, plan);
  for (const id of Object.keys(z.ideen)) {
    const x = KOENNEN_NACH_ID.get(id)!,
      idee = z.ideen[id]!;
    if (maengel(z, x.braucht, x.stufe).length) continue;
    const fokus = z.fokus.includes(id) ? p.versuch * (idee.von ? 1.5 : 1) * (0.7 + 0.6 * wurf(z)) : 0;
    idee.stand += (fokus + (plan[x.arbeit] > 0 ? 0.12 : 0)) * grundlage(z, x);
    if (idee.stand >= x.muehe) lerne(z, x, idee.von, melde);
  }
  z.fokus = z.fokus.filter((id) => z.ideen[id]);

  // Wissen festigt sich durch Übung und Lehre, sonst verblasst es
  for (const id of Object.keys(z.wissen)) {
    const x = KOENNEN_NACH_ID.get(id)!,
      s = z.wissen[id]!;
    if (s.seit === r) continue;
    const ziel = zielkraft(z, x, plan, q, geuebt),
      davor = s.kraft;
    s.kraft = klemme(s.kraft + (ziel - s.kraft) * (ziel > s.kraft ? 0.35 : 0.2) + (wurf(z) - 0.5) * 0.03);
    if (!s.schrift && q.plus.bewahren > 0.1 && s.kraft > 0.45) s.schrift = true;
    if (s.kraft < 0.07 && !MITGEBRACHT.includes(id)) {
      delete z.wissen[id];
      z.verloren.push({ id, r });
      melde({ art: 'verloren', id });
      if (s.schrift) z.ideen[id] = { seit: r, stand: x.muehe * 0.6, von: 'schrift' };
    } else if (davor >= 0.2 && s.kraft < 0.2) melde({ art: 'verblasst', id });
  }

  beobachte(z, plan, melde);

  // Gesundheit und Zusammenhalt
  const M = Math.max(1, z.menschen);
  const gesund =
    0.78 -
    (ses ? 0.1 : 0) -
    (plan.herden ? 0.03 : 0) -
    Math.max(0, Math.log10(M / 250)) * 0.17 -
    (1 - z.luft) * 0.3 +
    q.plus.gesund -
    (not ? 0.12 : 0);
  z.gesund = klemme(z.gesund + (gesund - z.gesund) * 0.4, 0.05, 0.98);
  const halt = 0.54 + q.plus.halt - Math.max(0, Math.log10(M / 150)) * 0.17 + 0.08 * p.ware - (not ? 0.2 : 0);
  z.halt = klemme(z.halt + (halt - z.halt) * 0.3, 0.02, 1);
  if (z.halt < 0.2 && M > 60) {
    const weg = Math.round(M * 0.18);
    z.menschen -= weg;
    z.halt += 0.18;
    melde({ art: 'spaltung', n: weg });
  }
  z.gueter = p.ware;

  // Bindungen, Marken, Zähler
  z.bindungen = z.bindungen.map((b) => ({ ...b, dauer: b.dauer - 1 })).filter((b) => b.dauer > 0);
  for (const m of Object.keys(z.marken)) if (z.marken[m] !== 0 && z.marken[m]! <= r) delete z.marken[m];
  z.zaehler.wald = z.wald >= 0.7 && z.menschen >= 300 ? z.zaehler.wald + 1 : 0;
  for (const [n, name] of [
    [100, 'm100'],
    [1000, 'm1000'],
    [10000, 'm10000'],
  ] as const)
    if (z.menschen >= n && z.zuletzt[name] === undefined) {
      z.zuletzt[name] = r;
      melde({ art: 'menschen', n });
    }
  z.schichten.push({
    m: z.menschen,
    f: Math.round(p.gedeckt * 100) / 100,
    wald: Math.round(z.wald * 100) / 100,
    k: Math.max(...Object.keys(z.wissen).map((id) => REIHENFOLGE.get(id)!)),
    ...(not ? { not } : {}),
  });
  z.runde++;
  if (z.menschen < 8) {
    z.zuEnde = 'erloschen';
    melde({ art: 'erloschen' });
    return z;
  }
  for (const v of VERMAECHTNISSE)
    if (!z.vermaechtnisse.includes(v.id) && v.stand(z) >= 1) {
      z.vermaechtnisse.push(v.id);
      melde({ art: 'vermaechtnis', id: v.id });
    }
  ziehe(z, p, q);
  return z;
}
export const vorratsraum = (q: Kraefte): number => Math.min(0.85, q.plus.vorrat);

type Melder = (e: Omit<Eintrag, 'r'>) => void;
function lerne(z: Zustand, x: Koennen, von: string | undefined, melde: Melder): void {
  delete z.ideen[x.id];
  z.wissen[x.id] = { kraft: von ? 0.45 : 0.35, seit: z.runde, ...(von ? { von } : {}) };
  z.verloren = z.verloren.filter((v) => v.id !== x.id);
  if (von && von !== 'schrift') z.zaehler.uebernommen++;
  melde({ art: 'gelernt', id: x.id, ...(von ? { von } : {}) });
}
/** Was ein Nachbar kann: ungefähr der Reihe nach, in seinen Stärken früher */
export function nachbarKann(z: Zustand, n: string, id: string): boolean {
  const i = REIHENFOLGE.get(id)!,
    def = WELTEN[z.welt].nachbarn.find((x) => x.id === n)!;
  const eigen = Math.max(...Object.keys(z.wissen).map((k) => REIHENFOLGE.get(k)!));
  return (
    i <= eigen + 6 &&
    i <= KOENNEN.length - 6 &&
    z.nachbarn[n]!.stand * 1.02 >= i - (def.stark.includes(id) ? 15 : 0)
  );
}
function uebernimm(z: Zustand, n: string, melde: Melder): void {
  const wahl = KOENNEN.filter(
    (x) =>
      moeglich(z, x) && !z.wissen[x.id] && !z.ideen[x.id]?.von && nachbarKann(z, n, x.id) && greifbar(z, x),
  );
  if (!wahl.length) return;
  const x = wahl[Math.floor(wurf(z) * Math.min(4, wahl.length))]!,
    da = z.ideen[x.id];
  z.ideen[x.id] = { seit: da?.seit ?? z.runde, stand: (da?.stand ?? 0) + x.muehe * 0.3, von: n };
  melde({ art: 'gehoert', id: x.id, von: n });
}
function beobachte(z: Zustand, plan: Plan, melde: Melder): void {
  const da = stoffe(z);
  let neuheiten = 0;
  for (const x of KOENNEN) {
    if (neuheiten >= 2) break;
    if (z.wissen[x.id] || z.ideen[x.id] || !moeglich(z, x) || !greifbar(z, x)) continue;
    const s = x.spur ?? {};
    if (s.menschen && z.menschen < s.menschen) continue;
    if (s.a && !s.a.every((a) => plan[a] > 0)) continue;
    if (s.k && !s.k.every((id) => z.wissen[id])) continue;
    if (s.stoffe && !s.stoffe.every((o) => da.has(o))) continue;
    const haende = Math.max(1, ...(s.a ?? []).map((a) => plan[a]));
    if (wurf(z) > 0.24 + 0.09 * haende + 0.03 * plan.versuchen) continue;
    z.ideen[x.id] = { seit: z.runde, stand: 0 };
    neuheiten++;
    melde({ art: 'beobachtet', id: x.id });
    if (z.fokus.length < 1) z.fokus.push(x.id);
  }
}

// ------------------------------------------------------------------ Ereignisse
export const lageVon = (z: Zustand, p = rechne(z, z.plan), q = kraefte(z)): Lage => ({
  p,
  q,
  ses: sesshaft(z),
  grad: (id) => wirkgrad(z, id),
  welt: WELTEN[z.welt],
  partner: partner(z),
});
function ziehe(z: Zustand, p: Prognose, q: Kraefte): void {
  const h = lageVon(z, p, q),
    r = z.runde;
  const seit = (id: string): number => r - (z.zuletzt[id] ?? -99);
  const liste = EREIGNISSE.map((e) => ({ e, g: seit(e.id) < e.pause ? 0 : e.gewicht(z, h) })).filter(
    (x) => x.g > 0,
  );
  if (!liste.length) return;
  // Dringendes kommt sofort, alles andere höchstens jede zweite Generation
  const eilig = liste.filter((x) => x.g >= 100);
  const topf = eilig.length ? eilig : r < 4 || seit('irgendeins') < 2 || wurf(z) > 0.42 ? [] : liste;
  if (!topf.length) return;
  let los = wurf(z) * topf.reduce((s, x) => s + x.g, 0);
  const e = (topf.find((x) => (los -= x.g) <= 0) ?? topf[0]!).e;
  const ziel = e.ziel?.(z, h);
  z.ereignis = { id: e.id, ...(ziel ? { ziel } : {}) };
  z.zuletzt[e.id] = r;
  z.zuletzt.irgendeins = r;
}
export const ereignisVon = (id: string): (typeof EREIGNISSE)[number] => EREIGNISSE.find((e) => e.id === id)!;
export function moeglichkeiten(z: Zustand): { id: string; w: Wandel; frei: boolean }[] {
  if (!z.ereignis) return [];
  const h = lageVon(z);
  return ereignisVon(z.ereignis.id).wahl.map((o) => ({
    id: o.id,
    w: o.w(z, h, z.ereignis!.ziel),
    frei: o.wenn?.(z, h, z.ereignis!.ziel) ?? true,
  }));
}
export function entscheide(alt: Zustand, wahl: string): Zustand {
  if (!alt.ereignis) return alt;
  const o = moeglichkeiten(alt).find((x) => x.id === wahl);
  if (!o?.frei) return alt;
  const z = structuredClone(alt),
    e = z.ereignis!;
  z.ereignis = null;
  // Bei einem Fund merkt sich die Chronik, wofür er genutzt wurde
  const ziel = e.id === 'fund' ? (o.w.ideen?.[0]?.[0] ?? e.ziel) : e.ziel;
  z.chronik.push({ r: z.runde - 1, art: 'ereignis', id: `${e.id}.${wahl}`, ...(ziel ? { von: ziel } : {}) });
  wende(z, o.w);
  if (e.id === 'seuche' && z.schichten.length) z.schichten.at(-1)!.not = 'seuche';
  if (z.menschen < 8) {
    z.zuEnde = 'erloschen';
    z.chronik.push({ r: z.runde - 1, art: 'erloschen' });
  }
  return z;
}
function wende(z: Zustand, w: Wandel): void {
  if (w.menschen) z.menschen = Math.max(0, Math.round(z.menschen * (1 + w.menschen)));
  for (const f of ['vorrat', 'halt', 'gesund', 'wald', 'wild', 'boden', 'salz', 'luft'] as const)
    if (w[f]) z[f] = klemme(z[f] + w[f]!, 0, 1);
  for (const [id, d] of w.gunst ?? [])
    for (const n of id === 'alle' ? Object.keys(z.nachbarn) : [id])
      if (z.nachbarn[n]) z.nachbarn[n]!.gunst = klemme(z.nachbarn[n]!.gunst + d);
  for (const [id, d] of w.krise ?? []) if (z.nachbarn[id]) z.nachbarn[id]!.krise = d;
  if (w.bindung)
    z.bindungen.push({ id: z.ereignis?.id ?? 'arbeit', haende: w.bindung[0], dauer: w.bindung[1] });
  for (const [m, d] of w.marken ?? []) z.marken[m] = d === 0 ? 0 : z.runde + d - 1;
  for (const m of w.ohne ?? []) delete z.marken[m];
  for (const [id, anteil] of w.ideen ?? []) {
    const x = KOENNEN_NACH_ID.get(id);
    if (!x || z.wissen[id]) continue;
    z.ideen[id] = { ...(z.ideen[id] ?? { seit: z.runde, stand: 0 }) };
    z.ideen[id]!.stand += x.muehe * anteil;
  }
  for (const [id, d] of w.kraft ?? [])
    for (const n of id === 'alle' ? Object.keys(z.wissen) : [id])
      if (z.wissen[n]) z.wissen[n]!.kraft = klemme(z.wissen[n]!.kraft + d);
  for (const id of w.schrift ?? []) if (z.wissen[id]) z.wissen[id]!.schrift = true;
  if (w.bau && !z.bauten.includes(w.bau)) z.bauten.push(w.bau);
}

// ------------------------------------------------------------------ Vermächtnisse
export interface Vermaechtnis {
  id: string;
  /** Anteil des Weges, 1 = erreicht */
  stand: (z: Zustand) => number;
}
const zahlKoennen = (z: Zustand): number => Object.keys(z.wissen).length - MITGEBRACHT.length;
export const VERMAECHTNISSE: readonly Vermaechtnis[] = [
  {
    id: 'silizium',
    stand: (z) =>
      z.bauten.includes('reinraum')
        ? 1
        : Math.min(0.99, KETTE.filter((id) => z.wissen[id]).length / KETTE.length),
  },
  { id: 'satt', stand: (z) => (sesshaft(z) ? z.zaehler.satt / 40 : 0) },
  { id: 'wald', stand: (z) => z.zaehler.wald / 40 },
  {
    id: 'gedaechtnis',
    stand: (z) => (z.chronik.some((e) => e.art === 'verloren') ? 0 : zahlKoennen(z) / 60),
  },
  { id: 'drehscheibe', stand: (z) => z.zaehler.uebernommen / 12 },
  { id: 'eigen', stand: (z) => Object.values(z.wissen).filter((s) => !s.von && s.seit > 0).length / 45 },
  { id: 'stadt', stand: (z) => z.menschen / 10000 },
  {
    id: 'himmel',
    stand: (z) =>
      z.bauten.includes('windpark') && z.luft >= 0.7
        ? 1
        : z.wissen.sonnenstrom
          ? 0.6
          : z.wissen.stromnetz
            ? 0.3
            : 0,
  },
];
/** alles, was der Chip mindestens voraussetzt */
export const KETTE: readonly string[] = (() => {
  const aus = new Set<string>();
  const geh = (id: string): void => {
    if (aus.has(id) || MITGEBRACHT.includes(id)) return;
    aus.add(id);
    const b = KOENNEN_NACH_ID.get(id)!.braucht;
    (b.k ?? []).forEach(geh);
    (b.eines ?? []).forEach((g) => geh(g[0]!));
  };
  geh('ic');
  return [...aus];
})();
