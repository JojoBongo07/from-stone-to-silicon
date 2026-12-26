import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { mehrsprachig } from '../i18n/index.ts';
import { Buehne, type Umfeld } from '../three/buehne.ts';
import type { Werkbank } from '../three/werkbank.ts';
import { Aufbau, cx } from '../ui/index.tsx';
import s from './rahmen.module.css';

/**
 * Gemeinsamer Rahmen aller Experimente. Das Experiment füllt drei Plätze: den Tisch (dunkle
 * Fläche), die Griffe (Leiste am Tisch mit den wichtigsten Handlungen, auch auf dem Handy immer
 * sichtbar) und die Steuerung auf der hellen Tafel. Gelöste Aufgaben meldet es mit `loese`.
 */
export interface Laborplatz {
  tisch: HTMLElement | null;
  griffe: HTMLElement | null;
  steuerung: HTMLElement | null;
  loese: (aufgabe: string) => void;
  geloest: ReadonlySet<string>;
}
export const LaborKontext = createContext<Laborplatz>({
  tisch: null,
  griffe: null,
  steuerung: null,
  loese: () => undefined,
  geloest: new Set(),
});
export const useLabor = (): Laborplatz => useContext(LaborKontext);

export function Tisch({ children }: { children: ReactNode }) {
  const { tisch } = useLabor();
  return tisch ? createPortal(children, tisch) : null;
}
export function Griffe({ children }: { children: ReactNode }) {
  const { griffe } = useLabor();
  return griffe ? createPortal(<div className={s.griffe}>{children}</div>, griffe) : null;
}
export function Steuerung({ children }: { children: ReactNode }) {
  const { steuerung } = useLabor();
  return steuerung ? createPortal(<div className={s.steuerung}>{children}</div>, steuerung) : null;
}
export function Gruppe({ titel, children }: { titel?: string; children: ReactNode }) {
  return (
    <section className={s.gruppe}>
      {titel && <h2>{titel}</h2>}
      {children}
    </section>
  );
}
export const Reihe = ({ children }: { children: ReactNode }) => <div className={s.reihe}>{children}</div>;

/** Ablesbare Größe; `anteil` zeichnet einen Balken von 0 bis 1 */
export function Messwert({
  name,
  wert,
  einheit,
  anteil,
  warnung,
}: {
  name: ReactNode;
  wert: ReactNode;
  einheit?: string;
  anteil?: number;
  warnung?: boolean;
}) {
  return (
    <div className={cx(s.messwert, warnung && s.warnung)}>
      <dt>{name}</dt>
      <dd>
        <strong>{wert}</strong>
        {einheit && ` ${einheit}`}
      </dd>
      {anteil !== undefined && (
        <span className={s.balken} aria-hidden="true">
          <i style={{ width: `${Math.min(1, Math.max(0, anteil)) * 100}%` }} />
        </span>
      )}
    </div>
  );
}
export const Messwerte = ({ children }: { children: ReactNode }) => (
  <dl className={s.messwerte}>{children}</dl>
);

/** Rückmeldung auf die letzte Handlung; wird vorgelesen */
export const Befund = ({ children, art }: { children: ReactNode; art?: 'gut' | 'schlecht' | null }) => (
  <p className={cx('lese', s.befund)} data-art={art ?? undefined} role="status">
    {children}
  </p>
);

const txt = mehrsprachig({
  de: {
    ohne: 'Dieses Experiment braucht 3D-Grafik (WebGL), die dein Browser gerade nicht bereitstellt.',
    aufbau: 'Versuch wird aufgebaut',
  },
});

/**
 * Bindet ein 3D-Programm an ein Canvas. `bau` läuft einmal; der zurückgegebene Zeiger führt
 * zum Programm, damit Regler es verändern können.
 */
export function useProgramm<P extends Pick<Werkbank, 'szene' | 'kamera'>>(
  bau: (u: Umfeld) => P,
): {
  canvas: RefObject<HTMLCanvasElement | null>;
  p: RefObject<P | null>;
  da: boolean;
  ohne: boolean;
  umfeld: RefObject<Umfeld | null>;
} {
  const canvas = useRef<HTMLCanvasElement>(null);
  const p = useRef<P | null>(null);
  const umfeld = useRef<Umfeld | null>(null);
  const [lage, setLage] = useState<'wartet' | 'da' | 'ohne'>('wartet');
  const f = useRef(bau);
  const { tisch } = useLabor();
  useEffect(() => {
    if (!canvas.current) return;
    const weg = Buehne.bald(canvas.current, (b) => {
      if (!b) return setLage('ohne');
      umfeld.current = b.umfeld;
      try {
        p.current = f.current(b.umfeld);
      } catch (e) {
        // Lieber der Hinweis auf dem Tisch als eine leere Fläche
        console.error(e);
        return setLage('ohne');
      }
      b.setze(p.current, () => setLage('da'));
    });
    return () => {
      p.current = null;
      weg();
    };
  }, [tisch]);
  return { canvas, p, da: lage === 'da', ohne: lage === 'ohne', umfeld };
}

/** Canvas des Tisches mit Beschreibung und Ersatztext */
export function Leinwand({
  r,
  label,
  children,
  onKeyDown,
  tabIndex,
}: {
  r: ReturnType<typeof useProgramm>;
  label: string;
  children?: ReactNode;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  tabIndex?: number;
}) {
  const t = txt.use();
  return (
    <>
      <canvas
        ref={r.canvas}
        className={s.leinwand}
        role="img"
        aria-label={label}
        tabIndex={tabIndex}
        onKeyDown={onKeyDown}
      />
      {!r.da && !r.ohne && <Aufbau text={t.aufbau} />}
      {r.ohne && <p className={s.ohne}>{t.ohne}</p>}
      {children}
    </>
  );
}
export { s as rahmenStil };
