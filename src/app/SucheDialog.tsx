import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { epoche, tech } from '../content/data.ts';
import { datierung } from '../core/time.ts';
import { ladeSuchraum, sucheOrte, sucheTech } from '../core/suchraum.ts';
import { href, navigate } from '../core/router.ts';
import { useT } from '../i18n/index.ts';
import { labor } from '../labor/verzeichnis.ts';
import type { EpochId } from '../content/vocab.ts';
import { Icon, KategorieIcon, SymbolKnopf, Zeitmarke, cx, uiStil } from '../ui/index.tsx';
import s from './suche.module.css';

interface Treffer {
  key: string;
  ziel: string;
  gruppe: string;
  inhalt: React.ReactNode;
}

export function SucheDialog({ offen, onZu }: { offen: boolean; onZu: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (offen && !d.open) d.showModal();
    if (!offen && d.open) d.close();
  }, [offen]);
  const t = useT();
  return (
    <dialog
      ref={ref}
      className={cx('kreide', s.dialog)}
      aria-label={t.nav.suche}
      // Das Ereignis kommt verspätet: Ist das Fenster schon wieder offen, gilt es nicht mehr
      onClose={() => !ref.current?.open && onZu()}
      onClick={(e) => e.target === e.currentTarget && onZu()}
    >
      {offen && <SucheInhalt onZu={onZu} />}
    </dialog>
  );
}

function SucheInhalt({ onZu }: { onZu: () => void }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [bereit, setBereit] = useState(false);
  const frage = useDeferredValue(q.trim());
  // Die Auswahl gehört zu ihrer Frage: Neue Treffer beginnen wieder oben
  const [stand, setStand] = useState({ frage: '', i: 0 });
  const wahl = stand.frage === frage ? stand.i : 0;
  const setWahl = (i: number): void => setStand({ frage, i });
  const liste = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let lebt = true;
    ladeSuchraum().then(
      () => lebt && setBereit(true),
      () => undefined,
    );
    return () => {
      lebt = false;
    };
  }, []);

  const treffer = useMemo<Treffer[]>(() => {
    if (!frage) return [];
    const orte = sucheOrte(frage);
    const eintraege = sucheTech(frage, 24).map((id) => {
      const e = tech(id)!;
      return {
        key: `t:${id}`,
        ziel: href('archiv', id),
        gruppe: t.suche.eintraege,
        inhalt: (
          <>
            <KategorieIcon id={e.kategorie} />
            <span className={s.name}>{e.name}</span>
            <span className={s.neben}>
              <Zeitmarke epoche={e.epoche} /> {datierung(e)}
            </span>
          </>
        ),
      };
    });
    const stationen = orte.stationen.slice(0, 3).map((id) => {
      const e = epoche(id as EpochId);
      return {
        key: `s:${id}`,
        ziel: href('reise', id),
        gruppe: t.suche.epochen,
        inhalt: (
          <>
            <Icon name="reise" />
            <span className={s.name}>{e.titel}</span>
            <span className={s.neben}>
              <Zeitmarke epoche={e.id} /> {e.name}
            </span>
          </>
        ),
      };
    });
    const labore = orte.labore.slice(0, 3).map((id) => {
      const l = labor(id)!;
      return {
        key: `l:${id}`,
        ziel: href('werkstatt', id),
        gruppe: t.suche.experimente,
        inhalt: (
          <>
            <Icon name="werkstatt" />
            <span className={s.name}>{l.titel}</span>
            <span className={s.neben} />
          </>
        ),
      };
    });
    return [...eintraege.slice(0, 5), ...stationen, ...labore, ...eintraege.slice(5)];
    // `bereit` löst nach dem Nachladen der Zusatzwörter eine neue Suche aus
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frage, bereit, t]);

  useEffect(() => {
    liste.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [wahl]);

  const oeffne = (z: Treffer | undefined): void => {
    if (!z) return;
    onZu();
    navigate(z.ziel);
  };
  const taste = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setWahl(Math.min(wahl + 1, treffer.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setWahl(Math.max(wahl - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (q.trim() === frage) return oeffne(treffer[wahl]);
      // Wer schnell tippt, drückt die Eingabetaste, bevor die Treffer stehen
      const id = sucheTech(q.trim(), 1)[0];
      if (!id) return;
      onZu();
      navigate(href('archiv', id));
    } else if (e.key === 'Escape') {
      // Suchfelder leeren bei Escape zuerst den Text; hier soll sich das Fenster sofort schließen
      e.preventDefault();
      onZu();
    }
  };

  return (
    <div className={s.suche}>
      <div className={s.zeile}>
        <Icon name="suche" />
        <input
          autoFocus
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={taste}
          placeholder={t.suche.platzhalter}
          aria-label={t.nav.suche}
          role="combobox"
          aria-expanded={treffer.length > 0}
          aria-controls="suchtreffer"
          aria-activedescendant={treffer[wahl] ? `treffer-${wahl}` : undefined}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
        />
        <SymbolKnopf name="schliessen" label={t.allgemein.schliessen} onClick={onZu} />
      </div>
      <p className="nur-vorlesen" role="status">
        {frage ? t.suche.treffer(treffer.length) : ''}
      </p>
      {!frage && (
        <div className={s.beispiele}>
          <span>{t.suche.tippe}</span>
          {t.suche.beispiele.map((b) => (
            <button key={b} type="button" className={cx(uiStil.knopf, uiStil.klein)} onClick={() => setQ(b)}>
              {b}
            </button>
          ))}
        </div>
      )}
      {frage && treffer.length === 0 && <p className={s.leer}>{t.suche.leer}</p>}
      <div
        ref={liste}
        id="suchtreffer"
        role="listbox"
        aria-label={t.suche.treffer(treffer.length)}
        className={s.liste}
      >
        {treffer.map((z, i) => (
          <a
            key={z.key}
            id={`treffer-${i}`}
            role="option"
            aria-selected={i === wahl}
            href={z.ziel}
            tabIndex={-1}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              oeffne(z);
            }}
            onPointerMove={() => setWahl(i)}
          >
            {z.inhalt}
          </a>
        ))}
      </div>
      {treffer.length > 0 && <p className={s.hinweis}>{t.suche.hinweis}</p>}
    </div>
  );
}
