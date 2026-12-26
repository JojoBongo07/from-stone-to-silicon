import { useEffect, useRef, type RefObject } from 'react';
import { ladeQuellen, tech, useLaden } from '../../content/data.ts';
import { href } from '../../core/router.ts';
import { moeglichkeiten } from '../../tal/maschine.ts';
import type { Folge } from '../../tal/texte/saetze.de.ts';
import { talTexte } from '../../tal/texte/index.ts';
import { Knopf, SymbolKnopf } from '../../ui/index.tsx';
import type { Spiel } from './spielstand.ts';
import s from './tal.module.css';

export function Folgen({ liste }: { liste: Folge[] }) {
  return (
    <ul className={s.folgen}>
      {liste.map((f) => (
        <li key={f.text} data-ton={f.ton ?? undefined}>
          {f.text}
        </li>
      ))}
    </ul>
  );
}
export function Quellenzeile({ ids }: { ids: string[] }) {
  const { daten } = useLaden('quellen', ladeQuellen);
  if (!daten) return null;
  const l = ids.map((id) => daten.find((q) => q.id === id)).filter((q) => q !== undefined);
  return (
    <p className={s.quellen}>
      {l.map((q, i) => {
        const text = `${q.autoren}${q.jahr ? ` (${q.jahr})` : ''}: ${q.titel}`,
          url = q.doi ? `https://doi.org/${q.doi}` : q.url;
        return (
          <span key={q.id}>
            {i > 0 && '; '}
            {url ? (
              <a href={url} target="_blank" rel="noreferrer">
                {text}
              </a>
            ) : (
              text
            )}
          </span>
        );
      })}
    </p>
  );
}

/** Die Karte im Tal: erst die Entscheidung, danach ihre Folgen und das Echo aus der wirklichen Geschichte */
export function Ereignis({
  sp,
  karte,
  klein,
  onKlein,
}: {
  sp: Spiel;
  karte: RefObject<HTMLElement | null>;
  klein: boolean;
  onKlein: (klein: boolean) => void;
}) {
  const t = talTexte.use(),
    { ui } = t,
    { z, nachklang: n } = sp;
  const kopf = useRef<HTMLHeadingElement>(null),
    inhalt = useRef<HTMLDivElement>(null);
  const schluessel = n ? `n-${n.id}` : z.ereignis ? `e-${z.ereignis.id}` : '';
  useEffect(() => {
    onKlein(false);
    if (schluessel) kopf.current?.focus({ preventScroll: true });
    // Wer für seine Antwort nach unten gerollt ist, liest die Folgen trotzdem von vorn
    inhalt.current?.scrollTo({ top: 0 });
  }, [schluessel, onKlein]);
  if (!z.ereignis && !n) return null;
  const id = n?.id ?? z.ereignis!.id,
    vor = n?.vorher ?? z,
    x = t.ereignis[id]!,
    f = t.fuellung(vor, vor.ereignis?.ziel);
  const name = (w: string): string => {
    const o = x.wahl[w]!.n;
    return typeof o === 'string' ? o : o(f);
  };
  const echo = typeof x.echo === 'function' ? x.echo(z.welt) : x.echo;
  const ein = echo.archiv ? tech(echo.archiv) : undefined;
  return (
    <section
      ref={karte}
      className={`kreide ${s.ereignis}`}
      data-klein={klein || undefined}
      aria-labelledby="ereignis"
    >
      <header>
        <h2 id="ereignis" ref={kopf} tabIndex={-1}>
          {x.titel}
        </h2>
        <SymbolKnopf
          name={klein ? 'auf' : 'ab'}
          label={klein ? ui.aufklappen : ui.einklappen}
          onClick={() => onKlein(!klein)}
        />
      </header>
      {!klein && (
        <div className={s.ereignisInhalt} ref={inhalt}>
          {!n ? (
            <>
              <p className="lese">{x.text(f)}</p>
              <ul className={s.wahlen}>
                {moeglichkeiten(z).map((o) => (
                  <li key={o.id}>
                    <button type="button" disabled={!o.frei} onClick={() => sp.waehle(o.id)}>
                      <strong>
                        {name(o.id)}
                        {!o.frei && ` (${ui.gehtNicht})`}
                      </strong>
                      <span>{x.wahl[o.id]!.t}</span>
                      <Folgen liste={t.folgen(z, o.w)} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p>
                <strong>
                  {ui.entschieden}: {name(n.wahl)}.
                </strong>{' '}
                {x.wahl[n.wahl]!.t}
              </p>
              <Folgen liste={t.folgen(vor, moeglichkeiten(vor).find((o) => o.id === n.wahl)!.w)} />
              <div className={s.echo}>
                <h3>{ui.echo}</h3>
                <p className="lese">{echo.text}</p>
                {ein && (
                  <p>
                    <a href={href('archiv', ein.id)}>
                      {ui.imArchiv}: {ein.name}
                    </a>
                  </p>
                )}
                {echo.quellen && <Quellenzeile ids={echo.quellen} />}
              </div>
            </>
          )}
        </div>
      )}
      {!klein && n && (
        <footer>
          <Knopf art="haupt" onClick={sp.verklungen}>
            {ui.verstanden}
          </Knopf>
        </footer>
      )}
    </section>
  );
}
