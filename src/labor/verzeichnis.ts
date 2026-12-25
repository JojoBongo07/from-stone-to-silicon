import type { ComponentType } from 'react';

/**
 * Verzeichnis aller Experimente. Modelle (reine Rechnung) und Ansichten werden erst beim
 * Öffnen geladen. `aufgaben` sind die Kennungen, die das Feldbuch als gelöst speichert.
 */
export interface LaborEintrag {
  id: string;
  titel: string;
  frage: string;
  /** Epoche, die Farbe und Einordnung bestimmt */
  epoche: import('../content/vocab.ts').EpochId;
  tech: string[];
  aufgaben: string[];
  laden: () => Promise<{ default: ComponentType }>;
}

export const LABORE: LaborEintrag[] = [];

export const labor = (id: string): LaborEintrag | undefined => LABORE.find((l) => l.id === id);
