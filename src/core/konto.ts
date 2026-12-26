import { create } from 'zustand';

/**
 * Auf claude.ai stellt die umgebende Seite Dienste bereit: einen Speicher im Konto der Person und das Sichern von
 * Dateien. Überall sonst gibt es `window.claude` nicht, dann bleibt alles hier ohne Wirkung.
 */
interface Dienste {
  use(name: string): Promise<unknown>;
}
const dienste = (): Dienste | undefined => (globalThis as { claude?: Dienste }).claude;

export const aufClaude = (): boolean => typeof dienste()?.use === 'function';
/** Ein Dienst oder null, wenn die Seite ihn hier nicht anbietet */
export const dienst = async <T>(name: string): Promise<T | null> => {
  try {
    return ((await dienste()?.use(name)) as T | null | undefined) ?? null;
  } catch {
    return null;
  }
};

interface Konto {
  /** Der Fortschritt liegt auch im Konto */
  verbunden: boolean;
  /** Steigt, wenn sich die Täler durch ein anderes Gerät geändert haben */
  nr: number;
  /** Je Tal, wie oft ein anderes Gerät einen neueren Stand geliefert hat */
  fern: Record<string, number>;
}
export const useKonto = create<Konto>()(() => ({ verbunden: false, nr: 0, fern: {} }));
