import { useEffect, useId, useRef, useState } from 'react';
import { href, useRoute, type View } from '../core/router.ts';
import { useT } from '../i18n/index.ts';
import { Icon, SymbolKnopf, cx, type IconName } from '../ui/index.tsx';
import { EinstellungenDialog } from './EinstellungenDialog.tsx';
import { SucheDialog } from './SucheDialog.tsx';
import { SCHMAL, useMedien } from './umwelt.ts';
import s from './app.module.css';

const HAUPT: { view: View; icon: IconName }[] = [
  { view: 'reise', icon: 'reise' },
  { view: 'baum', icon: 'baum' },
  { view: 'archiv', icon: 'archiv' },
  { view: 'werkstatt', icon: 'werkstatt' },
  { view: 'tal', icon: 'tal' },
];
const WEITERE: { view: View; icon: IconName }[] = [
  { view: 'karte', icon: 'karte' },
  { view: 'feldbuch', icon: 'feldbuch' },
  { view: 'quellen', icon: 'buch' },
  { view: 'ueber', icon: 'info' },
];

export function Marke() {
  return (
    <svg viewBox="0 0 22 24" width="22" height="24" aria-hidden="true" className={s.markeBild}>
      <path d="M10 1 0 11l2 12 8 1z" />
      <path d="M12 1v23h10V8l-5-7zM15.500 8h3v3h-3zM15.500 15h3v3h-3z" fillRule="evenodd" />
    </svg>
  );
}

export function Kopf() {
  const t = useT();
  const route = useRoute();
  const schmal = useMedien(SCHMAL);
  const [suche, setSuche] = useState(false);
  const [einst, setEinst] = useState(false);

  useEffect(() => {
    const h = (e: KeyboardEvent): void => {
      const z = e.target as HTMLElement | null;
      const imFeld = !!z && (z.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(z.tagName));
      if (
        (e.key === 'k' && (e.metaKey || e.ctrlKey)) ||
        (e.key === '/' && !imFeld && !e.ctrlKey && !e.metaKey)
      ) {
        if (document.querySelector('dialog[open]')) return;
        e.preventDefault();
        setSuche(true);
      }
    };
    // Wer mit der Zurück-Taste die Seite wechselt, soll nicht vor dem Fenster der alten stehen
    const zu = (): void => {
      setSuche(false);
      setEinst(false);
    };
    window.addEventListener('keydown', h);
    window.addEventListener('hashchange', zu);
    return () => {
      window.removeEventListener('keydown', h);
      window.removeEventListener('hashchange', zu);
    };
  }, []);

  const links = HAUPT.map(({ view, icon }) => (
    <li key={view}>
      <a href={href(view)} aria-current={route.view === view ? 'page' : undefined}>
        {schmal && <Icon name={icon} size={22} />}
        <span>{t.nav[view as keyof typeof t.nav]}</span>
      </a>
    </li>
  ));

  return (
    <>
      <header className={cx('flint', s.kopf)}>
        <a href="#/" className={s.marke} aria-label={`${t.allgemein.marke}, ${t.nav.start}`}>
          <Marke />
          <span>{t.allgemein.marke}</span>
        </a>
        {!schmal && (
          <nav aria-label={t.nav.haupt} className={s.nav}>
            <ul>{links}</ul>
          </nav>
        )}
        <div className={s.werkzeuge}>
          <SymbolKnopf
            name="suche"
            label={t.nav.suche}
            aria-keyshortcuts="/ Control+K"
            onClick={() => setSuche(true)}
          />
          {!schmal && (
            <a
              href={href('feldbuch')}
              className={s.symbolLink}
              aria-label={t.nav.feldbuch}
              title={t.nav.feldbuch}
            >
              <Icon name="feldbuch" />
            </a>
          )}
          <Menue onEinstellungen={() => setEinst(true)} />
        </div>
      </header>
      {schmal && (
        <nav aria-label={t.nav.haupt} className={cx('flint', s.fuss)}>
          <ul>{links}</ul>
        </nav>
      )}
      <SucheDialog offen={suche} onZu={() => setSuche(false)} />
      <EinstellungenDialog offen={einst} onZu={() => setEinst(false)} />
    </>
  );
}

function Menue({ onEinstellungen }: { onEinstellungen: () => void }) {
  const t = useT();
  const route = useRoute();
  const [offen, setOffen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!offen) return;
    const zu = (e: Event): void => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (e instanceof PointerEvent && ref.current?.contains(e.target as Node)) return;
      setOffen(false);
      if (e instanceof KeyboardEvent) ref.current?.querySelector('button')?.focus();
    };
    window.addEventListener('pointerdown', zu);
    window.addEventListener('keydown', zu);
    return () => {
      window.removeEventListener('pointerdown', zu);
      window.removeEventListener('keydown', zu);
    };
  }, [offen]);
  useEffect(() => setOffen(false), [route]);

  return (
    <div ref={ref} className={s.menue}>
      <SymbolKnopf
        name="menue"
        label={t.nav.menue}
        aria-expanded={offen}
        aria-controls={id}
        onClick={() => setOffen(!offen)}
      />
      <div id={id} className={cx('flint', s.menueListe)} hidden={!offen}>
        <nav aria-label={t.nav.weitere}>
          <ul>
            {WEITERE.map(({ view, icon }) => (
              <li key={view}>
                <a href={href(view)} aria-current={route.view === view ? 'page' : undefined}>
                  <Icon name={icon} />
                  {t.nav[view as keyof typeof t.nav]}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          onClick={() => {
            setOffen(false);
            onEinstellungen();
          }}
        >
          <Icon name="einstellungen" />
          {t.nav.einstellungen}
        </button>
      </div>
    </div>
  );
}
