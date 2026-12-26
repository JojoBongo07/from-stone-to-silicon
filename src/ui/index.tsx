import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { create } from 'zustand';
import { useT } from '../i18n/index.ts';
import type { EpochId } from '../content/vocab.ts';
import { epochenfarbe } from '../content/data.ts';
import { Icon, type IconName } from './Icon.tsx';
import s from './ui.module.css';

export { Icon, KategorieIcon } from './Icon.tsx';
export type { IconName } from './Icon.tsx';

export const cx = (...c: (string | false | null | undefined)[]): string => c.filter(Boolean).join(' ');

/** Inline-Variablen für die Zeitfarbe einer Epoche; zusammen mit der Klasse „zeit“ verwenden. */
export function zeitStil(epoche: EpochId): CSSProperties {
  const f = epochenfarbe(epoche);
  return { '--zeit-f': f.flint, '--zeit-k': f.kreide, '--zeit-r': f.roh } as CSSProperties;
}

export function Zeitmarke({ epoche }: { epoche: EpochId }) {
  return <i className={cx('zeit', s.marke)} style={zeitStil(epoche)} aria-hidden="true" />;
}

type Art = 'haupt' | 'neben' | 'still';
interface KnopfProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  art?: Art;
  klein?: boolean;
  icon?: IconName;
}
export function Knopf({
  art = 'neben',
  klein,
  icon,
  className,
  children,
  type = 'button',
  ...rest
}: KnopfProps) {
  return (
    <button
      type={type}
      className={cx(
        s.knopf,
        art === 'haupt' && s.haupt,
        art === 'still' && s.still,
        klein && s.klein,
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={klein ? 16 : 18} />}
      {children}
    </button>
  );
}

interface VerweisProps {
  href: string;
  art?: Art;
  klein?: boolean;
  icon?: IconName;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}
/** Verweis im Aussehen eines Knopfes */
export function KnopfVerweis({
  href,
  art = 'neben',
  klein,
  icon,
  className,
  children,
  onClick,
}: VerweisProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={cx(
        s.knopf,
        art === 'haupt' && s.haupt,
        art === 'still' && s.still,
        klein && s.klein,
        className,
      )}
    >
      {icon && <Icon name={icon} size={klein ? 16 : 18} />}
      {children}
    </a>
  );
}

interface SymbolProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  name: IconName;
  label: string;
  klein?: boolean;
  voll?: boolean;
}
/** Knopf nur mit Zeichen. `label` ist Pflicht und erscheint als Kurzhinweis. */
export function SymbolKnopf({ name, label, klein, voll, className, type = 'button', ...rest }: SymbolProps) {
  return (
    <button
      type={type}
      className={cx(s.symbol, klein && s.symbolKlein, className)}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={name} voll={voll} />
    </button>
  );
}

interface SegmenteProps<V extends string> {
  label: string;
  wert: V;
  optionen: readonly { wert: V; name: ReactNode }[];
  onWahl: (v: V) => void;
  className?: string;
}
/** Auswahl genau einer Möglichkeit (Radiogruppe mit Pfeiltasten) */
export function Segmente<V extends string>({ label, wert, optionen, onWahl, className }: SegmenteProps<V>) {
  const ref = useRef<HTMLDivElement>(null);
  // In seitlich laufenden Leisten bleibt die Wahl im Blick
  useEffect(() => {
    const k = ref.current,
      b = k?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (k && b && k.scrollWidth > k.clientWidth)
      k.scrollTo({ left: b.offsetLeft - k.offsetLeft - (k.clientWidth - b.offsetWidth) / 2 });
  }, [wert]);
  const move = (d: number): void => {
    const i = optionen.findIndex((o) => o.wert === wert);
    const n = (i + d + optionen.length) % optionen.length;
    onWahl(optionen[n]!.wert);
    ref.current?.querySelectorAll('button')[n]?.focus();
  };
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={cx(s.segmente, className)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          move(1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {optionen.map((o) => (
        <button
          key={o.wert}
          type="button"
          role="radio"
          aria-checked={o.wert === wert}
          tabIndex={o.wert === wert ? 0 : -1}
          onClick={() => onWahl(o.wert)}
        >
          {o.name}
        </button>
      ))}
    </div>
  );
}

export function Schalter({
  an,
  onWechsel,
  children,
}: {
  an: boolean;
  onWechsel: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={an}
      className={s.schalter}
      onClick={() => onWechsel(!an)}
    >
      <i aria-hidden="true" />
      <span>{children}</span>
    </button>
  );
}

interface ReglerProps {
  label: ReactNode;
  wert: number;
  min: number;
  max: number;
  schritt?: number;
  text?: string;
  enden?: [string, string];
  onWert: (v: number) => void;
  disabled?: boolean;
}
export function Regler({ label, wert, min, max, schritt = 1, text, enden, onWert, disabled }: ReglerProps) {
  const id = useId();
  const p = ((wert - min) / (max - min)) * 100;
  return (
    <div className={s.regler}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{text ?? wert}</output>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={schritt}
        value={wert}
        disabled={disabled}
        aria-valuetext={text}
        style={{ '--fuellung': `${p}%` } as CSSProperties}
        onChange={(e) => onWert(Number(e.target.value))}
      />
      {enden && (
        <div className={s.reglerEnden} aria-hidden="true">
          <span>{enden[0]}</span>
          <span>{enden[1]}</span>
        </div>
      )}
    </div>
  );
}

export function Schild({
  children,
  className,
  as: As = 'div',
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'aside';
  'aria-label'?: string;
  'aria-labelledby'?: string;
}) {
  return (
    <As className={cx('kreide', s.schild, className)} {...rest}>
      {children}
    </As>
  );
}

interface DialogProps {
  offen: boolean;
  onZu: () => void;
  titel: string;
  children: ReactNode;
  flaeche?: 'kreide' | 'flint';
  className?: string;
}
/** Modaler Dialog auf Basis des nativen <dialog>: Fokusfalle und Escape inklusive. */
export function Dialog({ offen, onZu, titel, children, flaeche = 'kreide', className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useT();
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (offen && !d.open) d.showModal();
    if (!offen && d.open) d.close();
  }, [offen]);
  return (
    <dialog
      ref={ref}
      className={cx(flaeche, s.dialog, className)}
      aria-labelledby={id}
      // Das Ereignis kommt verspätet: Ist das Fenster schon wieder offen, gilt es nicht mehr
      onClose={() => !ref.current?.open && onZu()}
      onClick={(e) => e.target === e.currentTarget && onZu()}
    >
      {offen && (
        <>
          <div className={s.dialogKopf}>
            <h2 id={id}>{titel}</h2>
            <SymbolKnopf name="schliessen" label={t.allgemein.schliessen} onClick={onZu} />
          </div>
          <div className={s.dialogInhalt}>{children}</div>
        </>
      )}
    </dialog>
  );
}

// Meldungen -----------------------------------------------------------------
interface Meldung {
  id: number;
  text: string;
  icon: IconName;
}
const useMeldungen = create<{ liste: Meldung[] }>()(() => ({ liste: [] }));
let naechste = 1;
export function melde(text: string, icon: IconName = 'info', dauer = 4200): void {
  const id = naechste++;
  useMeldungen.setState((z) => ({
    liste: [...z.liste.filter((m) => m.text !== text).slice(-2), { id, text, icon }],
  }));
  setTimeout(() => useMeldungen.setState((z) => ({ liste: z.liste.filter((m) => m.id !== id) })), dauer);
}
export function Meldungen() {
  const liste = useMeldungen((z) => z.liste);
  return (
    <div className={s.meldungen} role="status" aria-live="polite">
      {liste.map((m) => (
        <div key={m.id} className={cx('kreide', s.meldung)}>
          <Icon name={m.icon} />
          <span>{m.text}</span>
        </div>
      ))}
    </div>
  );
}

export function Laedt({ text }: { text?: string }) {
  const t = useT();
  return (
    <div className={s.laedt} role="status">
      <i aria-hidden="true" />
      <span>{text ?? t.allgemein.laedt}</span>
    </div>
  );
}

/** Hinweis am Rand einer 3D-Bühne, die noch nicht steht. Er erscheint erst, wenn es länger dauert. */
export const Aufbau = ({ text }: { text: string }) => <p className={s.aufbau}>{text}</p>;

export const uiStil = s;
