/** Grundbegriffe des Spiels „Das Tal“. Alles hier ist sprachfrei; Texte stehen in `texte.de.ts`. */

/** Zwölf Arbeiten für zwölf Hände */
export const ARBEITEN = [
  'sammeln',
  'jagen',
  'fischen',
  'felder',
  'herden',
  'rohstoffe',
  'handwerk',
  'bauen',
  'versuchen',
  'lehren',
  'erkunden',
  'handel',
] as const;
export type ArbeitId = (typeof ARBEITEN)[number];
export type Plan = Record<ArbeitId, number>;
export const HAENDE = 12;
export const NAHRUNG: readonly ArbeitId[] = ['sammeln', 'jagen', 'fischen', 'felder', 'herden'];

export const STOFFE = [
  'feuerstein',
  'ton',
  'kalk',
  'kupfer',
  'zinn',
  'gold',
  'eisenerz',
  'kohle',
  'sand',
  'salz',
  'magnetit',
  'erdoel',
] as const;
export type StoffId = (typeof STOFFE)[number];

/** Malnehmende Wirkungen auf Arbeiten */
export type Faktor = ArbeitId | 'land';
/** Hinzuzählende Wirkungen */
export type Zusatz = 'werkzeug' | 'gesund' | 'halt' | 'vorrat' | 'wachstum' | 'bewahren' | 'schutz' | 'erde';
export interface Wirkung extends Partial<Record<Faktor, number>>, Partial<Record<Zusatz, number>> {
  /** höchste erreichbare Temperatur in Grad */
  hitze?: number;
  /** Brennstoffbedarf der Verfahren, trifft den Wald oder später die Luft */
  brennstoff?: number;
  /** Rauch und Abgase je Generation */
  rauch?: number;
}

export type BauId =
  | 'dorf'
  | 'steinkreis'
  | 'ofenplatz'
  | 'kanal'
  | 'terrassen'
  | 'hafen'
  | 'strasse'
  | 'rennofen'
  | 'schule'
  | 'muehle'
  | 'wasserleitung'
  | 'spital'
  | 'hochofen'
  | 'druckerei'
  | 'akademie'
  | 'zeche'
  | 'fabrik'
  | 'bahn'
  | 'kraftwerk'
  | 'labor'
  | 'windpark'
  | 'reinraum';

export interface Bedingung {
  /** alle diese Fertigkeiten */
  k?: string[];
  /** aus jeder Gruppe mindestens eine */
  eines?: string[][];
  stoffe?: StoffId[];
  hitze?: number;
  /** zusätzlich zur Mindestgröße, die aus der Stufe folgt */
  menschen?: number;
  /** so viele Nachbarn, mit denen gehandelt wird */
  partner?: number;
  bau?: BauId[];
  herde?: boolean;
  zug?: boolean;
  wasser?: boolean;
}

export interface Koennen {
  id: string;
  /** Eintrag im Archiv, wenn er anders heißt */
  archiv?: string;
  /** Schwierigkeit der Weitergabe, 1 bis 6 */
  stufe: 1 | 2 | 3 | 4 | 5 | 6;
  /** so viele Hände müssen eine Generation lang probieren */
  muehe: number;
  /** die Arbeit, bei der man es ausübt und dadurch behält */
  arbeit: ArbeitId;
  braucht: Bedingung;
  /** Beobachtung entsteht, wenn an diesen Arbeiten Hände sind */
  spur?: { a?: ArbeitId[]; k?: string[]; stoffe?: StoffId[]; menschen?: number };
  /** erst im Großen gebaut wirkt es voll */
  bau?: BauId;
  w: Wirkung;
  /** nur in diesen Tälern */
  nur?: WeltId[];
  nicht?: WeltId[];
}

export interface Bau {
  id: BauId;
  /** Baupunkte */
  kosten: number;
  braucht: Bedingung;
  /** eigene Wirkung über die der Fertigkeit hinaus */
  w: Wirkung;
}

export type WeltId = 'aue' | 'hochland' | 'kueste' | 'savanne';
export interface Ort {
  id: string;
  stoffe: StoffId[];
  /** Mühe des Erkundens, 0 = von Anfang an bekannt */
  weit: number;
  /** Platz in der Landschaft */
  platz: number;
}
export interface Nachbar {
  id: string;
  /** Mühe des Erkundens */
  weit: number;
  /** Handelskraft, die der Weg kostet */
  weg: number;
  stoffe: StoffId[];
  /** was sie früher können als andere */
  stark: string[];
  /** Entwicklung je Generation */
  tempo: number;
}
export interface Welt {
  id: WeltId;
  /** wie viele Menschen die Wildpflanzen, das Wild, der Fisch, das Feldland und die Weiden ernähren */
  pflanzen: number;
  wild: number;
  fisch: number;
  land: number;
  weide: number;
  herde: boolean;
  zug: boolean;
  /** Versalzung je Generation bei Bewässerung */
  salz: number;
  duerre: number;
  flut: number;
  orte: Ort[];
  nachbarn: Nachbar[];
  /** Eintrag im Archiv, der hier für eine Fertigkeit steht */
  archiv: Record<string, string>;
}

export interface Wissen {
  /** 0 bis 1: wie viele es beherrschen */
  kraft: number;
  /** Generation, in der es gelang */
  seit: number;
  /** von welchem Nachbarn, sonst selbst gefunden */
  von?: string;
  /** steht in Schriften */
  schrift?: boolean;
}
export interface Idee {
  seit: number;
  /** geleistete Mühe */
  stand: number;
  von?: string;
}
export interface NachbarStand {
  entdeckt: boolean;
  /** 0 bis 1 */
  gunst: number;
  /** Entwicklungsstand */
  stand: number;
  /** Generationen, die eine Krise noch dauert */
  krise: number;
  handel: boolean;
}
/** Ein Satz der Chronik: Schlüssel für den Text und Angaben dazu */
export interface Eintrag {
  r: number;
  art: string;
  id?: string;
  n?: number;
  von?: string;
}
/** Eine Schicht im Bohrkern des Tals */
export interface Schicht {
  m: number;
  /** Nahrung im Verhältnis zum Bedarf */
  f: number;
  wald: number;
  /** jüngste Fertigkeit, bestimmt die Farbe */
  k: number;
  not?: 'hunger' | 'seuche';
}
export interface Bindung {
  id: string;
  haende: number;
  dauer: number;
}
export interface Zustand {
  version: 1;
  welt: WeltId;
  saat: number;
  wuerfel: number;
  runde: number;
  menschen: number;
  /** Vorrat in Anteilen eines Jahresbedarfs */
  vorrat: number;
  wald: number;
  wild: number;
  boden: number;
  salz: number;
  luft: number;
  halt: number;
  gesund: number;
  gueter: number;
  erkundet: number;
  orte: string[];
  nachbarn: Record<string, NachbarStand>;
  wissen: Record<string, Wissen>;
  ideen: Record<string, Idee>;
  verloren: { id: string; r: number }[];
  bauten: BauId[];
  baustelle: { id: BauId; stand: number } | null;
  fokus: string[];
  plan: Plan;
  bindungen: Bindung[];
  /** Folgen früherer Entscheidungen; Wert = Generation, bis zu der sie gelten (0 = immer) */
  marken: Record<string, number>;
  /** wartet auf eine Entscheidung */
  ereignis: { id: string; ziel?: string } | null;
  zuletzt: Record<string, number>;
  chronik: Eintrag[];
  schichten: Schicht[];
  /** Zähler für Vermächtnisse */
  zaehler: { satt: number; wald: number; uebernommen: number };
  vermaechtnisse: string[];
  zuEnde: 'erloschen' | 'geschlossen' | null;
}
