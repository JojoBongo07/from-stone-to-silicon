import type { EpochId } from '../../content/vocab.ts';
import type { Szenenbau } from '../welt.ts';

/** Schauplätze werden erst geladen, wenn die Reise sie erreicht. */
const SZENEN: Partial<Record<EpochId, () => Promise<{ default: Szenenbau }>>> = {
  schlag: () => import('./schlag.ts'),
  feuer: () => import('./feuer.ts'),
  gefuege: () => import('./gefuege.ts'),
  saat: () => import('./saat.ts'),
  erz: () => import('./erz.ts'),
  eisen: () => import('./eisen.ts'),
  antike: () => import('./antike.ts'),
  wege: () => import('./wege.ts'),
  druck: () => import('./druck.ts'),
  mass: () => import('./mass.ts'),
  dampf: () => import('./dampf.ts'),
  strom: () => import('./strom.ts'),
  band: () => import('./band.ts'),
  rechnen: () => import('./rechnen.ts'),
  orbit: () => import('./orbit.ts'),
  netz: () => import('./netz.ts'),
  silizium: () => import('./silizium.ts'),
};
export const ladeSzene = (id: EpochId): Promise<Szenenbau> =>
  (SZENEN[id] ?? SZENEN.schlag!)().then((m) => m.default);
/** Nachbarn im Leerlauf vorladen */
export function ladeVor(id: EpochId | undefined): void {
  if (id) void SZENEN[id]?.().catch(() => undefined);
}
