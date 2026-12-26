import { useEffect, useMemo, useRef, useState } from 'react';
import { talTexte } from '../../tal/texte/index.ts';
import type { Eintrag, Zustand } from '../../tal/typen.ts';
import { Knopf } from '../../ui/index.tsx';
import s from './tal.module.css';

export function Saetze({ liste, z }: { liste: Eintrag[]; z: Zustand }) {
  const t = talTexte.use();
  return (
    <ul className={s.saetze}>
      {liste.map((e, i) => {
        const x = t.satz(z.welt, e);
        return (
          <li key={i} data-ton={x.ton ?? undefined}>
            {x.text}
          </li>
        );
      })}
    </ul>
  );
}

const SEITE = 30;
export function Chronik({
  z,
  ziel,
  onRueckblick,
}: {
  z: Zustand;
  ziel: number | null;
  onRueckblick: () => void;
}) {
  const t = talTexte.use(),
    { ui } = t;
  const [zeige, setZeige] = useState(SEITE);
  const ref = useRef<HTMLOListElement>(null);
  const gruppen = useMemo(() => {
    const m = new Map<number, Eintrag[]>();
    for (const e of z.chronik) (m.get(e.r) ?? m.set(e.r, []).get(e.r)!).push(e);
    return [...m].reverse();
  }, [z.chronik]);
  // Aus dem Bohrkern gewählt: aufblättern und hinrollen
  useEffect(() => {
    if (ziel === null) return;
    const i = gruppen.findIndex(([r]) => r <= ziel);
    if (i < 0) return;
    setZeige((n) => Math.max(n, i + 6));
    requestAnimationFrame(() => {
      const el = ref.current?.children[i] as HTMLElement | undefined;
      el?.scrollIntoView({ block: 'center' });
      el?.focus({ preventScroll: true });
    });
  }, [ziel, gruppen]);
  return (
    <div className={s.blatt}>
      <section>
        <header className={s.blattkopf}>
          <h2>{ui.chronik}</h2>
          {z.runde > 5 && (
            <Knopf klein onClick={onRueckblick}>
              {ui.rueckblick}
            </Knopf>
          )}
        </header>
        <ol ref={ref} className={s.chronik}>
          {gruppen.slice(0, zeige).map(([r, l]) => (
            <li key={r} tabIndex={-1} data-ziel={r === ziel || undefined}>
              <h3 className="zahl">{r}</h3>
              <Saetze liste={l} z={z} />
            </li>
          ))}
        </ol>
        {gruppen.length > zeige && (
          <Knopf klein onClick={() => setZeige((n) => n + SEITE)}>
            {ui.chronik}: {zeige + 1} bis {Math.min(gruppen.length, zeige + SEITE)}
          </Knopf>
        )}
      </section>
    </div>
  );
}
