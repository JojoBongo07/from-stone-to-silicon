import type { ComponentType } from 'react';
import type { EpochId } from '../content/vocab.ts';

/** Texte eines Experiments; sie werden mit dem Experiment geladen */
export interface VersuchsText {
  /** Kennungen müssen zu `aufgaben` im Verzeichnis passen */
  aufgaben: Record<string, string>;
  /** Was dahintersteckt; jeder Absatz erklärt eine Beobachtung */
  erklaerung: string[];
  /** Was das Modell weglässt oder vereinfacht */
  vereinfacht: string;
  quellen: string[];
}
export interface Versuchsmodul {
  default: ComponentType;
  text: VersuchsText;
}
export type Versuchsgruppe = 'hand' | 'erde' | 'kraft' | 'strom' | 'leben' | 'zeichen';

/**
 * Eintrag im Verzeichnis der Werkstatt. Modell, Ansicht und Texte werden erst beim Öffnen
 * geladen. `aufgaben` sind die Kennungen, die das Feldbuch als gelöst speichert.
 */
export interface LaborEintrag {
  id: string;
  titel: string;
  frage: string;
  gruppe: Versuchsgruppe;
  /** Epoche, die Farbe und Einordnung bestimmt */
  epoche: EpochId;
  tech: string[];
  aufgaben: string[];
  laden: () => Promise<Versuchsmodul>;
}
