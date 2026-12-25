import type { KindId } from '../content/vocab.ts';

const PFADE: Record<KindId, string> = {
  erfindung: 'M2.4 1H8.2L12 4.4V13H2.4Z',
  entdeckung: 'M7 1a6 6 0 1 0 0 12A6 6 0 1 0 7 1Z',
  weiterentwicklung: 'M7 .6 13.2 12.2H.8Z',
  verbreitung: 'M7 0 14 7 7 14 0 7Z',
  skalierung: 'M.4 3.2H13.6V10.8H.4Z',
};

/** Form je Art des Ereignisses; dieselben Formen zeichnet die Karte */
export function Artzeichen({ art, size = 14 }: { art: KindId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
      <path d={PFADE[art]} fill="currentColor" />
    </svg>
  );
}
