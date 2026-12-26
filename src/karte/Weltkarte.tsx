import type { ReactNode, Ref } from 'react';
import { useLaden } from '../content/data.ts';
import { cx } from '../ui/index.tsx';
import { KARTE_B, KARTE_H, MITTE, ladeKarte } from './projektion.ts';
import s from './karte.module.css';

/** Kartengrund als SVG; Punkte und Wege kommen als Kinder in Kartenkoordinaten (1000 × 487). */
export function Weltkarte({
  children,
  label,
  className,
  ref,
  ausschnitt,
  mitte = MITTE,
}: {
  children?: ReactNode;
  label: string;
  className?: string;
  ref?: Ref<SVGSVGElement>;
  ausschnitt?: string;
  /** Mittelmeridian; die Kinder brauchen denselben */
  mitte?: number;
}) {
  const { daten } = useLaden(`karte:${mitte}`, () => ladeKarte(mitte));
  return (
    <svg
      ref={ref}
      viewBox={ausschnitt ?? `0 0 ${KARTE_B} ${KARTE_H}`}
      className={cx(s.karte, className)}
      role="group"
      aria-label={label}
    >
      {daten && (
        <>
          <path d={daten.rand} className={s.meer} />
          <path d={daten.netz} className={s.netz} />
          <path d={daten.land} className={s.land} />
        </>
      )}
      {children}
    </svg>
  );
}
export { s as kartenStil };
