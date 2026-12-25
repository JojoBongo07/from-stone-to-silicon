import type { Comparison, Epoch, Path, Source, Station, Tech, Vocab } from './schema.ts';
import type { CategoryId, EpochId, KindId, LinkType, RegionId } from './vocab.ts';

/** Leichtgewichtiger Eintrag: genug für Baum, Listen, Karte und Suche. */
export interface TechCore {
  id: string;
  name: string;
  auch: string[];
  kurz: string;
  epoche: EpochId;
  kategorie: CategoryId;
  art: KindId;
  gewicht: 1 | 2 | 3;
  jahr: number;
  bis?: number;
  genauigkeit: 'genau' | 'circa' | 'spanne';
  umstritten?: boolean;
  /** Regionen in der Reihenfolge ihres ersten Auftretens; [0] ist die Ursprungsregion. */
  regionen: RegionId[];
  personen: string[];
  labor?: string;
}

export interface Edge {
  /** Voraussetzung bzw. älterer Eintrag */
  a: string;
  /** Folgeentwicklung bzw. jüngerer Eintrag */
  b: string;
  typ: LinkType;
  text: string;
}

export interface MapPoint {
  tech: string;
  jahr: number;
  art: KindId;
  region: RegionId;
  ort: string;
  lat: number;
  lon: number;
  text: string;
  umstritten?: boolean;
}

export interface CoreData {
  sprache: string;
  epochen: Epoch[];
  tech: TechCore[];
  kanten: Edge[];
  vokabular: Vocab;
}

export type Article = Pick<
  Tech,
  | 'id'
  | 'personen'
  | 'materialien'
  | 'problem'
  | 'funktion'
  | 'herstellung'
  | 'wirkung'
  | 'besonders'
  | 'debatte'
  | 'stationen'
  | 'quellen'
>;

export interface ExtraData {
  vergleiche: Comparison[];
  pfade: Path[];
}

/** Quelle samt dem, was sie belegt: Einträge, `labor:<id>`, `vergleich:<id>`, `tal` */
export interface Beleg extends Source {
  fuer: string[];
  /** gegen Crossref, Open Library oder die Webseite abgeglichen (scripts/verify-sources.ts) */
  geprueft?: boolean;
}

export type { Comparison, Epoch, Path, Source, Station, Tech, Vocab };
