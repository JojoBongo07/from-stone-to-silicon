import type { EpochId } from '../../content/vocab.ts';

/** Kurze Epochennamen in Silben, für zwei Zeilen über schmalen Spalten */
export const EPOCHENSILBEN: Partial<Record<EpochId, readonly string[]>> = {
  schlag: ['Homi', 'ninen'],
  gefuege: ['Alt', 'stein', 'zeit'],
  saat: ['Neo', 'li', 'thikum'],
  erz: ['Bronze', 'zeit'],
  wege: ['Mittel', 'alter'],
  druck: ['Renais', 'sance'],
  mass: ['For', 'schung'],
  band: ['Fließ', 'band'],
  rechnen: ['Com', 'puter'],
  orbit: ['Raum', 'fahrt'],
  netz: ['Digi', 'tal'],
};
