import { lesen, loeschen, schreiben } from '../core/persist.ts';
import { EREIGNISSE } from './ereignisse.ts';
import { BAUTEN_NACH_ID, KOENNEN_NACH_ID, MITGEBRACHT } from './koennen.ts';
import { neu, passeAn } from './maschine.ts';
import { ARBEITEN, type BauId, type Plan, type WeltId, type Zustand } from './typen.ts';
import { WELTEN } from './welten.ts';

/** Gespeicherte Täler: ein kleines Verzeichnis und je Tal ein eigener Eintrag */
export interface Spielstand {
  art: 'tal';
  version: 1;
  id: string;
  /** zuletzt gespielt */
  zeit: number;
  z: Zustand;
  /** Hinweise, die schon weggeklickt sind */
  hinweise: string[];
}
export interface Verzeichnis {
  id: string;
  welt: WeltId;
  runde: number;
  menschen: number;
  zeit: number;
  zuEnde: Zustand['zuEnde'];
  vermaechtnisse: string[];
}
export const PLAETZE = 8;
const LISTE = 'tal',
  platz = (id: string): string => `tal:${id}`;

export function taeler(): Verzeichnis[] {
  const l = lesen<unknown>(LISTE);
  if (!Array.isArray(l)) return [];
  return l
    .filter(
      (x): x is Verzeichnis =>
        istObjekt(x) &&
        typeof x.id === 'string' &&
        typeof x.welt === 'string' &&
        x.welt in WELTEN &&
        zahlOk(x.runde) &&
        zahlOk(x.menschen) &&
        zahlOk(x.zeit),
    )
    .map((x) => ({ ...x, zuEnde: x.zuEnde ?? null, vermaechtnisse: texte(x.vermaechtnisse) }))
    .sort((a, b) => b.zeit - a.zeit);
}
export function neuesTal(welt: WeltId, jetzt = Date.now()): Spielstand {
  const s: Spielstand = {
    art: 'tal',
    version: 1,
    id: `${welt}-${jetzt.toString(36)}`,
    zeit: jetzt,
    z: neu(welt, jetzt % 2147483647),
    hinweise: [],
  };
  sichere(s);
  return s;
}
export function sichere(s: Spielstand): boolean {
  const { z } = s;
  const kopf: Verzeichnis = {
    id: s.id,
    welt: z.welt,
    runde: z.runde,
    menschen: z.menschen,
    zeit: s.zeit,
    zuEnde: z.zuEnde,
    vermaechtnisse: z.vermaechtnisse,
  };
  const gut = schreiben(platz(s.id), s);
  schreiben(LISTE, [kopf, ...taeler().filter((x) => x.id !== s.id)]);
  return gut;
}
export const holeTal = (id: string): Spielstand | null => pruefe(lesen<unknown>(platz(id)));
export function vergiss(id: string): void {
  loeschen(platz(id));
  schreiben(
    LISTE,
    taeler().filter((x) => x.id !== id),
  );
}
/** Fremde Datei: bekommt eine neue Kennung, damit sie nichts überschreibt */
export function liesDatei(text: string, jetzt = Date.now()): Spielstand | null {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    return null;
  }
  const s = pruefe(roh);
  if (!s) return null;
  const da = { ...s, id: `${s.z.welt}-${jetzt.toString(36)}`, zeit: jetzt };
  sichere(da);
  return da;
}

// ------------------------------------------------------------------ Prüfung
const istObjekt = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const zahlOk = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const texte = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length < 80))] : [];
const anteil = (v: unknown, sonst: number): number => (zahlOk(v) ? Math.min(1, Math.max(0, v)) : sonst);
const ganz = (v: unknown, sonst: number, max = 1e7): number =>
  zahlOk(v) ? Math.min(max, Math.max(0, Math.round(v))) : sonst;
const eintraege = (v: unknown): [string, Record<string, unknown>][] =>
  istObjekt(v)
    ? Object.entries(v).filter((e): e is [string, Record<string, unknown>] => istObjekt(e[1]))
    : [];

/**
 * Übernimmt nur, was gültig ist, und ergänzt den Rest aus einem frischen Tal. So bleibt ein Spielstand lesbar,
 * auch wenn jemand ihn von Hand verändert hat oder eine Fertigkeit inzwischen anders heißt.
 */
export function pruefe(roh: unknown): Spielstand | null {
  if (!istObjekt(roh) || roh.art !== 'tal' || roh.version !== 1 || !istObjekt(roh.z)) return null;
  const a = roh.z,
    welt = a.welt as WeltId;
  if (
    a.version !== 1 ||
    typeof welt !== 'string' ||
    !(welt in WELTEN) ||
    !zahlOk(a.runde) ||
    !zahlOk(a.menschen)
  )
    return null;
  const w = WELTEN[welt],
    z = neu(welt, ganz(a.saat, 1));
  z.wuerfel = zahlOk(a.wuerfel) ? a.wuerfel | 0 : z.wuerfel;
  z.runde = Math.max(1, ganz(a.runde, 1, 100000));
  z.menschen = ganz(a.menschen, 30);
  for (const k of ['vorrat', 'wald', 'wild', 'boden', 'salz', 'luft', 'halt', 'gesund', 'gueter'] as const)
    z[k] = anteil(a[k], z[k]);
  z.erkundet = zahlOk(a.erkundet) ? Math.max(0, a.erkundet) : 0;
  const orte = new Set(texte(a.orte));
  z.orte = w.orte.filter((o) => o.weit === 0 || orte.has(o.id)).map((o) => o.id);
  for (const [id, n] of eintraege(a.nachbarn))
    if (z.nachbarn[id])
      z.nachbarn[id] = {
        entdeckt: n.entdeckt === true,
        gunst: anteil(n.gunst, 0.4),
        stand: zahlOk(n.stand) ? n.stand : 3,
        krise: ganz(n.krise, 0, 50),
        handel: n.handel === true,
      };
  const wissen: Zustand['wissen'] = {};
  for (const [id, s] of eintraege(a.wissen))
    if (KOENNEN_NACH_ID.has(id))
      wissen[id] = {
        kraft: anteil(s.kraft, 0.3),
        seit: ganz(s.seit, 0),
        ...(typeof s.von === 'string' && (s.von === 'schrift' || s.von in z.nachbarn) ? { von: s.von } : {}),
        ...(s.schrift === true ? { schrift: true } : {}),
      };
  for (const id of MITGEBRACHT) wissen[id] ??= { kraft: 0.9, seit: 0 };
  z.wissen = wissen;
  z.ideen = {};
  for (const [id, s] of eintraege(a.ideen))
    if (KOENNEN_NACH_ID.has(id) && !wissen[id])
      z.ideen[id] = {
        seit: ganz(s.seit, 1),
        stand: zahlOk(s.stand) ? Math.max(0, s.stand) : 0,
        ...(typeof s.von === 'string' && (s.von === 'schrift' || s.von in z.nachbarn) ? { von: s.von } : {}),
      };
  z.verloren = (Array.isArray(a.verloren) ? a.verloren : [])
    .filter(
      (v): v is { id: string; r: number } =>
        istObjekt(v) && typeof v.id === 'string' && KOENNEN_NACH_ID.has(v.id) && zahlOk(v.r),
    )
    .map(({ id, r }) => ({ id, r }));
  const bau = (id: unknown): id is BauId => typeof id === 'string' && BAUTEN_NACH_ID.has(id as BauId);
  z.bauten = texte(a.bauten).filter(bau);
  z.baustelle =
    istObjekt(a.baustelle) && bau(a.baustelle.id) && !z.bauten.includes(a.baustelle.id)
      ? { id: a.baustelle.id, stand: zahlOk(a.baustelle.stand) ? Math.max(0, a.baustelle.stand) : 0 }
      : null;
  z.fokus = texte(a.fokus)
    .filter((id) => z.ideen[id])
    .slice(0, 3);
  z.bindungen = (Array.isArray(a.bindungen) ? a.bindungen : [])
    .filter(
      (b): b is Zustand['bindungen'][number] =>
        istObjekt(b) && typeof b.id === 'string' && zahlOk(b.haende) && zahlOk(b.dauer),
    )
    .slice(0, 8)
    .map(({ id, haende, dauer }) => ({ id, haende: ganz(haende, 0, 4), dauer: ganz(dauer, 1, 50) }));
  z.marken = istObjekt(a.marken)
    ? (Object.fromEntries(Object.entries(a.marken).filter(([k, v]) => k.length < 40 && zahlOk(v))) as Record<
        string,
        number
      >)
    : {};
  z.zuletzt = istObjekt(a.zuletzt)
    ? (Object.fromEntries(Object.entries(a.zuletzt).filter(([k, v]) => k.length < 40 && zahlOk(v))) as Record<
        string,
        number
      >)
    : {};
  z.ereignis =
    istObjekt(a.ereignis) && EREIGNISSE.some((e) => e.id === (a.ereignis as { id?: unknown }).id)
      ? {
          id: String(a.ereignis.id),
          ...(typeof a.ereignis.ziel === 'string' ? { ziel: a.ereignis.ziel } : {}),
        }
      : null;
  z.chronik = (Array.isArray(a.chronik) ? a.chronik : [])
    .filter(
      (e): e is Zustand['chronik'][number] =>
        istObjekt(e) &&
        zahlOk(e.r) &&
        typeof e.art === 'string' &&
        kennt(e as unknown as Zustand['chronik'][number], z),
    )
    .slice(-4000);
  z.schichten = (Array.isArray(a.schichten) ? a.schichten : [])
    .filter((s): s is Zustand['schichten'][number] => istObjekt(s) && zahlOk(s.m) && zahlOk(s.k))
    .map((s) => ({
      m: ganz(s.m, 0),
      f: zahlOk(s.f) ? s.f : 1,
      wald: anteil(s.wald, 1),
      k: ganz(s.k, 0, 200),
      ...(s.not === 'hunger' || s.not === 'seuche' ? { not: s.not } : {}),
    }));
  const c = istObjekt(a.zaehler) ? a.zaehler : {};
  z.zaehler = { satt: ganz(c.satt, 0), wald: ganz(c.wald, 0), uebernommen: ganz(c.uebernommen, 0) };
  z.vermaechtnisse = texte(a.vermaechtnisse);
  z.zuEnde = a.zuEnde === 'erloschen' || a.zuEnde === 'geschlossen' ? a.zuEnde : null;
  const p = istObjekt(a.plan) ? a.plan : {};
  z.plan = passeAn(z, Object.fromEntries(ARBEITEN.map((x) => [x, ganz(p[x], 0, 12)])) as Plan);
  return {
    art: 'tal',
    version: 1,
    id: typeof roh.id === 'string' && roh.id.length < 60 ? roh.id : `${welt}-0`,
    zeit: zahlOk(roh.zeit) ? roh.zeit : 0,
    z,
    hinweise: texte(roh.hinweise),
  };
}
/** Nur Sätze behalten, zu denen es noch Text gibt */
function kennt(e: { art: string; id?: unknown; von?: unknown }, z: Zustand): boolean {
  const id = typeof e.id === 'string' ? e.id : '',
    von = typeof e.von === 'string' ? e.von : undefined;
  switch (e.art) {
    case 'ort':
      return WELTEN[z.welt].orte.some((o) => o.id === id);
    case 'nachbar':
    case 'handel':
    case 'handelsende':
    case 'erholt':
      return id in z.nachbarn;
    case 'gelernt':
      return KOENNEN_NACH_ID.has(id) && (von === undefined || von === 'schrift' || von in z.nachbarn);
    case 'gehoert':
      return KOENNEN_NACH_ID.has(id) && von !== undefined && von in z.nachbarn;
    case 'beobachtet':
    case 'verloren':
    case 'verblasst':
      return KOENNEN_NACH_ID.has(id);
    case 'bau':
      return BAUTEN_NACH_ID.has(id as BauId);
    case 'ereignis': {
      const [ev, wahl] = id.split('.');
      return EREIGNISSE.some((x) => x.id === ev && x.wahl.some((w) => w.id === wahl));
    }
    case 'vermaechtnis':
      return ['silizium', 'satt', 'wald', 'gedaechtnis', 'drehscheibe', 'eigen', 'stadt', 'himmel'].includes(
        id,
      );
    default:
      return ['anfang', 'hunger', 'wald50', 'wald25', 'spaltung', 'menschen', 'erloschen'].includes(e.art);
  }
}
