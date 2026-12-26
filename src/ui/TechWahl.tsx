import { useDeferredValue, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { tech } from '../content/data.ts';
import { ladeSuchraum, sucheTech } from '../core/suchraum.ts';
import { datumKurz } from '../core/time.ts';
import { Icon, Zeitmarke, cx, uiStil } from './index.tsx';
import s from './techwahl.module.css';

interface Props {
  label: string;
  platzhalter: string;
  wert?: string | null;
  onWahl: (id: string | null) => void;
  /** Feld nach der Wahl leeren (Sprungsuche) statt den Namen zu zeigen */
  leeren?: boolean;
  className?: string;
  autoFocus?: boolean;
}

/** Eingabefeld mit Vorschlagsliste für Technologieeinträge (ARIA-Combobox) */
export function TechWahl({ label, platzhalter, wert, onWahl, leeren, className, autoFocus }: Props) {
  const id = useId();
  const name = wert ? (tech(wert)?.name ?? '') : '';
  const [q, setQ] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [, bereit] = useState(false);
  const frage = useDeferredValue((q ?? '').trim());
  const offen = q !== null && frage.length > 0;
  const treffer = offen ? sucheTech(frage, 8) : [];
  const feld = useRef<HTMLInputElement>(null);

  useEffect(() => setI(0), [frage]);
  const waehle = (t: string | undefined): void => {
    if (!t) return;
    setQ(leeren ? '' : null);
    onWahl(t);
    if (leeren) feld.current?.blur();
  };
  const taste = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!treffer.length) return;
      e.preventDefault();
      setI((n) => (n + (e.key === 'ArrowDown' ? 1 : -1) + treffer.length) % treffer.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      waehle(treffer[i]);
    } else if (e.key === 'Escape' && q !== null) {
      e.stopPropagation();
      setQ(null);
    }
  };
  return (
    <div className={cx(s.wahl, className)}>
      <Icon name="suche" size={18} />
      <input
        ref={feld}
        className={uiStil.feld}
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={offen && treffer.length > 0}
        aria-controls={id}
        aria-activedescendant={offen && treffer[i] ? `${id}-${i}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        spellCheck={false}
        autoFocus={autoFocus}
        placeholder={platzhalter}
        value={q ?? name}
        onFocus={(e) => {
          void ladeSuchraum()
            .then(() => bereit(true))
            .catch(() => undefined);
          e.target.select();
        }}
        onChange={(e) => {
          setQ(e.target.value);
          if (!e.target.value && wert) onWahl(null);
        }}
        onBlur={() => setTimeout(() => setQ(null), 120)}
        onKeyDown={taste}
      />
      {offen && treffer.length > 0 && (
        <ul id={id} role="listbox" aria-label={label} className={cx('kreide', s.liste)}>
          {treffer.map((t, n) => (
            <li
              key={t}
              id={`${id}-${n}`}
              role="option"
              aria-selected={n === i}
              onPointerDown={(e) => {
                e.preventDefault();
                waehle(t);
              }}
              onPointerEnter={() => setI(n)}
            >
              <Zeitmarke epoche={tech(t)!.epoche} />
              <span>{tech(t)!.name}</span>
              <small>{datumKurz(tech(t)!.jahr)}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
