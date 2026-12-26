import { Suspense, lazy, useEffect, useRef, type ComponentType } from 'react';
import { useFeldbuch } from '../core/feldbuch.ts';
import { beiSpeicherfehler } from '../core/persist.ts';
import { useRoute, type View } from '../core/router.ts';
import { T, useT } from '../i18n/index.ts';
import { Laedt, Meldungen, melde } from '../ui/index.tsx';
import { Fehlergrenze } from './Fehlergrenze.tsx';
import { Kopf } from './Kopf.tsx';
import { NichtGefunden } from './NichtGefunden.tsx';
import { Start } from '../ansichten/start/Start.tsx';
import s from './app.module.css';

const ANSICHTEN: Partial<Record<View, ComponentType>> = {
  start: Start,
  reise: lazy(() => import('../ansichten/reise/Reise.tsx')),
  baum: lazy(() => import('../ansichten/baum/Baum.tsx')),
  archiv: lazy(() => import('../ansichten/archiv/Archiv.tsx')),
  werkstatt: lazy(() => import('../ansichten/werkstatt/Werkstatt.tsx')),
  tal: lazy(() => import('../ansichten/tal/Tal.tsx')),
  karte: lazy(() => import('../ansichten/karte/Karte.tsx')),
  feldbuch: lazy(() => import('../ansichten/feldbuch/Feldbuch.tsx')),
  quellen: lazy(() => import('../ansichten/quellen/Quellen.tsx')),
  ueber: lazy(() => import('../ansichten/ueber/Ueber.tsx')),
};

export function App() {
  const route = useRoute();
  const t = useT();
  const haupt = useRef<HTMLElement>(null);
  const einstellungen = useFeldbuch((z) => z.einstellungen);
  const Ansicht = route.view === 'unbekannt' ? undefined : ANSICHTEN[route.view];
  const adresse = `${route.view}/${route.id ?? ''}`;
  const erste = useRef(true),
    vorige = useRef('');

  useEffect(() => {
    const d = document.documentElement;
    d.dataset.schrift = einstellungen.schrift;
    d.dataset.bewegung = einstellungen.bewegung;
  }, [einstellungen.schrift, einstellungen.bewegung]);

  useEffect(() => beiSpeicherfehler(() => melde(T().fehler.speicher, 'warnung', 9000)), []);

  // Seitenwechsel: Titel, Rollposition und Fokus wie bei einem echten Seitenaufruf
  useEffect(() => {
    const name = route.view === 'start' ? t.allgemein.untertitel : t.titel[route.view];
    document.title =
      route.view === 'start' ? `${t.allgemein.marke} – ${name}` : `${name} – ${t.allgemein.marke}`;
    const bleibt = vorige.current === route.view && (route.view === 'baum' || route.view === 'karte');
    vorige.current = route.view;
    if (erste.current) {
      erste.current = false;
      return;
    }
    // In Baum und Karte ist ein Schritt zum nächsten Eintrag kein Seitenwechsel: Der Fokus bleibt, wo er ist
    if (bleibt && document.activeElement !== document.body && haupt.current?.contains(document.activeElement))
      return;
    window.scrollTo(0, 0);
    haupt.current?.focus({ preventScroll: true });
  }, [adresse, route.view, t]);

  return (
    <>
      <a href="#inhalt" className="sprungmarke" onClick={(e) => (e.preventDefault(), haupt.current?.focus())}>
        {t.allgemein.zumInhalt}
      </a>
      <Kopf />
      <main ref={haupt} id="inhalt" tabIndex={-1} className={s.inhalt} data-ansicht={route.view}>
        <Fehlergrenze schluessel={adresse}>
          <Suspense fallback={<Laedt />}>{Ansicht ? <Ansicht /> : <NichtGefunden />}</Suspense>
        </Fehlergrenze>
      </main>
      <Meldungen />
    </>
  );
}
