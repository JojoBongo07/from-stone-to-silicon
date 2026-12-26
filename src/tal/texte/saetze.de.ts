import { zahl } from '../../core/time.ts';
import type { Wandel } from '../ereignisse.ts';
import { moeglichkeiten, type Mangel } from '../maschine.ts';
import type { Eintrag, StoffId, WeltId, Zustand } from '../typen.ts';
import { EREIGNIS_TEXT, type Fuellung } from './ereignisse.de.ts';
import { KOENNEN_JE_WELT, KOENNEN_TEXT, type KoennenText } from './koennen.de.ts';
import { BAU_TEXT, MARKE_TEXT, NACHBAR_TEXT, ORT_TEXT, STOFF_TEXT, VERMAECHTNIS_TEXT } from './tal.de.ts';

/** Sätze, die sich aus dem Spielstand ergeben */
export type Ton = 'gut' | 'schlecht' | null;
export interface Folge {
  text: string;
  ton: Ton;
}
const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const oder = (l: string[]): string =>
  l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} oder ${l.at(-1)}`;
export const und = (l: string[]): string =>
  l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`;
export const generationen = (n: number): string => (n === 1 ? 'eine Generation' : `${zahl(n)} Generationen`);
/** Nach „in“ und „in etwa“ */
export const generationenDativ = (n: number): string => (n === 1 ? 'einer Generation' : generationen(n));
export const menschen = (n: number): string => (n === 1 ? 'ein Mensch' : `${zahl(n)} Menschen`);

export function koennenText(welt: WeltId, id: string): KoennenText {
  return { ...KOENNEN_TEXT[id]!, ...KOENNEN_JE_WELT[welt][id] };
}
const name = (w: WeltId, id: string): string => koennenText(w, id).n;

/** Was fehlt, als kurze Wortgruppe. `wo` weiß, ob ein bekannter Nachbar den Stoff hat. */
export function mangelText(welt: WeltId, m: Mangel, wo?: (s: StoffId) => string | undefined): string {
  switch (m.art) {
    case 'k':
      return name(welt, m.id);
    case 'eines':
      return oder(m.ids.map((id) => name(welt, id)));
    case 'stoff': {
      const n = wo?.(m.id);
      return `${STOFF_TEXT[m.id]} (${n ? `gibt es bei ${NACHBAR_TEXT[n]!.den}` : 'noch nicht gefunden'})`;
    }
    case 'hitze':
      return `ein Ofen mit ${zahl(m.n)} Grad`;
    case 'menschen':
      return `mindestens ${menschen(m.n)}`;
    case 'partner':
      return m.n === 1
        ? 'Tausch mit einem Nachbarn'
        : `Tausch mit ${['', '', 'zwei', 'drei'][m.n] ?? m.n} Nachbarn zugleich`;
    case 'bau':
      return BAU_TEXT[m.id].n;
    case 'herde':
      return 'zähmbare Herdentiere';
    case 'zug':
      return 'Tiere, die ziehen können';
  }
}

export function fuellung(z: Zustand, ziel?: string): Fuellung {
  const n = ziel ? NACHBAR_TEXT[ziel] : undefined;
  const k = (id: string | undefined): string => (id && KOENNEN_TEXT[id] ? name(z.welt, id) : '');
  // Ein Fund kann zwei Ideen dienen; die zweite steht nur in den Folgen
  const zweite = z.ereignis?.id === 'fund' ? moeglichkeiten(z)[1]?.w.ideen?.[0]?.[0] : undefined;
  return { die: n?.die ?? '', den: n?.den ?? '', a: k(ziel), b: k(zweite), n: z.menschen, welt: z.welt };
}

const ANFANG: Record<WeltId, string> = {
  aue: 'Dreißig Menschen schlagen am Fluss ihr Lager auf.',
  savanne: 'Dreißig Menschen lagern im Schatten des Galeriewalds.',
  kueste: 'Dreißig Menschen lagern in der Bucht, gleich über der Flutlinie.',
  hochland: 'Dreißig Menschen lagern am Ufer des Bergsees.',
};

/** Ein Satz der Chronik */
export function chronikSatz(welt: WeltId, e: Eintrag): Folge {
  const s = (text: string, ton: Ton = null): Folge => ({ text, ton });
  const N = e.id ? NACHBAR_TEXT[e.id] : undefined;
  switch (e.art) {
    case 'anfang':
      return s(ANFANG[welt]);
    case 'hunger':
      return s(
        e.n
          ? `Hunger. ${gross(menschen(e.n))} ${e.n === 1 ? 'stirbt oder zieht' : 'sterben oder ziehen'} fort.`
          : 'Es werden nicht alle satt.',
        'schlecht',
      );
    case 'wald50':
      return s('Die Hälfte des Waldes ist fort.', 'schlecht');
    case 'wald25':
      return s('Vom Wald steht nur noch ein Viertel.', 'schlecht');
    case 'ort':
      return s(`Entdeckt: ${ORT_TEXT[e.id!]!.n}. ${ORT_TEXT[e.id!]!.t}`, 'gut');
    case 'nachbar':
      return s(`Erste Begegnung: ${N!.n}. ${N!.t}`, 'gut');
    case 'handel':
      return s(`Der Tausch mit ${N!.den} beginnt.`, 'gut');
    case 'handelsende':
      return s(`Der Tausch mit ${N!.den} endet.`, 'schlecht');
    case 'erholt':
      return s(`${gross(N!.den)} geht es wieder besser.`, 'gut');
    case 'bau':
      return s(
        `Fertig: ${BAU_TEXT[e.id as keyof typeof BAU_TEXT].n}. ${BAU_TEXT[e.id as keyof typeof BAU_TEXT].t}`,
        'gut',
      );
    case 'verloren':
      return s(`${name(welt, e.id!)}: vergessen. Niemand im Tal kann es mehr.`, 'schlecht');
    case 'verblasst':
      return s(`${name(welt, e.id!)}: Nur noch wenige können es.`, 'schlecht');
    case 'spaltung':
      return s(
        `Der Streit ist zu groß geworden. ${gross(menschen(e.n!))} ${e.n === 1 ? 'verlässt' : 'verlassen'} das Tal.`,
        'schlecht',
      );
    case 'menschen':
      return s(`Im Tal leben jetzt mehr als ${zahl(e.n!)} Menschen.`, 'gut');
    case 'erloschen':
      return s(
        'Zu wenige sind übrig. Die Letzten schließen sich einer anderen Gruppe an, und das Tal wird still.',
        'schlecht',
      );
    case 'vermaechtnis':
      return s(`Vermächtnis: ${VERMAECHTNIS_TEXT[e.id!]!.n}. ${VERMAECHTNIS_TEXT[e.id!]!.da}`, 'gut');
    case 'gelernt':
      return s(
        e.von === 'schrift'
          ? `Wiedergefunden in alten Schriften: ${name(welt, e.id!)}.`
          : e.von
            ? `Gelernt von ${NACHBAR_TEXT[e.von]!.den}: ${name(welt, e.id!)}.`
            : `Gelungen: ${name(welt, e.id!)}.`,
        'gut',
      );
    case 'gehoert':
      return s(`${gross(NACHBAR_TEXT[e.von!]!.die)} kennen etwas Neues: ${name(welt, e.id!)}.`);
    case 'beobachtet':
      return s(koennenText(welt, e.id!).spur);
    case 'ereignis': {
      const [id, wahl] = e.id!.split('.') as [string, string];
      const t = EREIGNIS_TEXT[id]!,
        o = t.wahl[wahl]!;
      const k = e.von && KOENNEN_TEXT[e.von] ? name(welt, e.von) : '';
      return s(
        `${t.titel}${t.titel.endsWith('?') ? '' : ':'} ${typeof o.n === 'string' ? o.n : o.n({ die: '', den: '', a: k, b: k, n: 0, welt })}.`,
      );
    }
    default:
      return s('');
  }
}

/** Folgen einer Entscheidung, offen ausgewiesen */
export function folgen(z: Zustand, w: Wandel): Folge[] {
  const aus: Folge[] = [],
    f = (text: string, ton: Ton): void => void aus.push({ text, ton });
  const pm = (d: number): string => `${d > 0 ? '+' : '−'}${zahl(Math.abs(Math.round(d * 100)))}`;
  if (w.menschen) {
    const n = Math.max(1, Math.round(z.menschen * Math.abs(w.menschen)));
    f(`${gross(menschen(n))} ${w.menschen > 0 ? 'mehr' : 'weniger'}`, w.menschen > 0 ? 'gut' : 'schlecht');
  }
  if (w.vorrat) {
    const m = Math.max(1, Math.round(Math.abs(w.vorrat) * 12));
    f(
      `Vorrat für ${m === 1 ? 'einen Monat' : `${m} Monate`} ${w.vorrat > 0 ? 'mehr' : 'weniger'}`,
      w.vorrat > 0 ? 'gut' : 'schlecht',
    );
  }
  const werte = [
    ['halt', 'Zusammenhalt', 1],
    ['gesund', 'Gesundheit', 1],
    ['wald', 'Wald', 1],
    ['wild', 'Wild', 1],
    ['boden', 'Boden', 1],
    ['salz', 'Salz im Boden', -1],
    ['luft', 'Luft', 1],
  ] as const;
  for (const [k, n, r] of werte) if (w[k]) f(`${n} ${pm(w[k])}`, w[k] * r > 0 ? 'gut' : 'schlecht');
  for (const [id, d] of w.gunst ?? [])
    f(
      `Gunst ${id === 'alle' ? 'aller Nachbarn' : NACHBAR_TEXT[id] ? `der ${NACHBAR_TEXT[id].die.slice(4)}` : id} ${pm(d)}`,
      d > 0 ? 'gut' : 'schlecht',
    );
  for (const [id, d] of w.krise ?? [])
    f(
      d > 0
        ? `Not bei ${NACHBAR_TEXT[id]?.den ?? id}, ${generationen(d)} lang`
        : `Die Not bei ${NACHBAR_TEXT[id]?.den ?? id} endet`,
      d > 0 ? 'schlecht' : 'gut',
    );
  if (w.bindung)
    f(
      `${w.bindung[0] === 1 ? 'Eine Hand' : `${['', '', 'Zwei', 'Drei', 'Vier'][w.bindung[0]] ?? w.bindung[0]} Hände`} gebunden, ${generationen(w.bindung[1])} lang`,
      'schlecht',
    );
  for (const [id, a] of w.ideen ?? [])
    if (!z.wissen[id]) f(`${name(z.welt, id)}: ${zahl(Math.round(a * 100))} % der Mühe gespart`, 'gut');
  for (const [id, d] of w.kraft ?? [])
    f(id === 'alle' ? `Alles Können ${pm(d)}` : `${name(z.welt, id)} ${pm(d)}`, d > 0 ? 'gut' : 'schlecht');
  for (const id of w.schrift ?? []) if (z.wissen[id]) f(`${name(z.welt, id)} steht in Schriften`, 'gut');
  if (w.bau) f(`Fertig: ${BAU_TEXT[w.bau].n}`, 'gut');
  for (const [m, d] of w.marken ?? []) {
    const t = MARKE_TEXT[m]!;
    f(`${t.n}${d === 0 ? '' : ` (${generationen(d)})`}`, t.gut === null ? null : t.gut ? 'gut' : 'schlecht');
  }
  for (const m of w.ohne ?? [])
    if (z.marken[m] !== undefined) f(`Endet: ${MARKE_TEXT[m]!.n.split(':')[0]}`, null);
  return aus;
}
