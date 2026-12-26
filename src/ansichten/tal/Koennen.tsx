import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { tech } from '../../content/data.ts';
import { href } from '../../core/router.ts';
import { datierung, zahl } from '../../core/time.ts';
import { archivId } from '../../tal/auskunft.ts';
import { KOENNEN, KOENNEN_NACH_ID } from '../../tal/koennen.ts';
import { moeglich } from '../../tal/maschine.ts';
import { talTexte } from '../../tal/texte/index.ts';
import { ARBEITEN, type Koennen as K, type Zustand } from '../../tal/typen.ts';
import { cx, zeitStil } from '../../ui/index.tsx';
import type { Spiel } from './spielstand.ts';
import s from './tal.module.css';

const SPALTEN = 8;
/** 0 fast vergessen … 4 alle können es */
export const kraftStufe = (kraft: number): number =>
  kraft < 0.2 ? 0 : kraft < 0.4 ? 1 : kraft < 0.6 ? 2 : kraft < 0.8 ? 3 : 4;

export function Koennen({ sp }: { sp: Spiel }) {
  const t = talTexte.use(),
    { ui } = t,
    { z, a } = sp;
  const liste = KOENNEN.filter((x) => moeglich(z, x));
  const [wahl, setWahl] = useState(() => Object.keys(z.wissen).at(-1) ?? 'steinwerkzeug');
  const ref = useRef<HTMLDivElement>(null);
  const taste = (e: KeyboardEvent): void => {
    const i = liste.findIndex((x) => x.id === wahl),
      d = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: SPALTEN,
        ArrowUp: -SPALTEN,
        Home: -i,
        End: liste.length - 1 - i,
      }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    const n = Math.min(liste.length - 1, Math.max(0, i + d));
    setWahl(liste[n]!.id);
    ref.current?.querySelectorAll<HTMLElement>('button')[n]?.focus();
  };
  return (
    <div className={s.blatt}>
      <section>
        <header className={s.blattkopf}>
          <h2>{ui.koennen}</h2>
          <p>{ui.kann(Object.keys(z.wissen).length, liste.length)}</p>
        </header>
        <div
          ref={ref}
          className={s.mosaik}
          role="listbox"
          aria-label={ui.mosaik}
          onKeyDown={taste}
          style={{ '--spalten': SPALTEN } as CSSProperties}
        >
          {liste.map((x) => {
            const w = z.wissen[x.id],
              stand = w ? 'kann' : z.ideen[x.id] ? 'idee' : 'fremd',
              n = t.koennen(z.welt, x.id).n;
            return (
              <button
                key={x.id}
                type="button"
                role="option"
                aria-selected={wahl === x.id}
                aria-label={
                  w
                    ? `${n}, ${ui.kraftStufe[kraftStufe(w.kraft)]}`
                    : stand === 'idee'
                      ? `${n}, ${ui.nurIdee}`
                      : ui.unbekannt
                }
                title={w || stand === 'idee' ? n : ui.unbekannt}
                tabIndex={wahl === x.id ? 0 : -1}
                className="zeit"
                data-stand={stand}
                data-schwach={(w && a.verblassend.includes(x.id)) || undefined}
                style={
                  {
                    ...zeitStil(tech(archivId(z.welt, x.id))!.epoche),
                    '--kraft': w?.kraft ?? 0,
                  } as CSSProperties
                }
                onClick={() => setWahl(x.id)}
              />
            );
          })}
        </div>
      </section>
      <Karte x={KOENNEN_NACH_ID.get(wahl)!} z={z} verblasst={a.verblassend.includes(wahl)} />
    </div>
  );
}

function Karte({ x, z, verblasst }: { x: K; z: Zustand; verblasst: boolean }) {
  const t = talTexte.use(),
    { ui } = t,
    w = z.wissen[x.id],
    i = z.ideen[x.id],
    k = t.koennen(z.welt, x.id),
    e = tech(archivId(z.welt, x.id))!;
  if (!w && !i)
    return (
      <section className={s.karte}>
        <h3>{ui.unbekannt}</h3>
      </section>
    );
  const wirkungen = [
    ...ARBEITEN.filter((a) => x.w[a] !== undefined && x.w[a] !== 1).map(
      (a) => [t.arbeit[a].n, x.w[a]! - 1] as const,
    ),
    ...(x.w.land ? [['Feldland', x.w.land - 1] as const] : []),
    ...(['werkzeug', 'gesund', 'halt', 'vorrat'] as const)
      .filter((q) => x.w[q])
      .map((q) => [q === 'werkzeug' ? 'Werkzeug' : ui.werte[q]![0], x.w[q]!] as const),
  ];
  const stufe = w ? kraftStufe(w.kraft) : 0;
  return (
    <section className={cx('zeit', s.karte)} style={zeitStil(e.epoche)}>
      <h3>{k.n}</h3>
      {w ? (
        <>
          <p className="lese">{k.da}</p>
          <p className={s.verbreitung}>
            <span className={s.kerben} aria-hidden="true">
              {Array.from({ length: 5 }, (_, n) => (
                <i key={n} data-an={n <= stufe || undefined} />
              ))}
            </span>
            {ui.kraftStufe[stufe]}
            {verblasst && <b>, {ui.geuebtBei(t.arbeit[x.arbeit].n)}</b>}
          </p>
          {x.bau && !z.bauten.includes(x.bau) && <p className={s.fehlt}>{ui.kleinesWerk(t.bau[x.bau].n)}</p>}
          <dl className={s.paare}>
            <div>
              <dt>
                {w.von === 'schrift'
                  ? ui.ausSchrift
                  : w.von
                    ? ui.vonNachbar(t.nachbar[w.von]!.den)
                    : w.seit
                      ? ui.beobachtung
                      : ui.immer}
              </dt>
              <dd>{w.seit ? ui.seit(w.seit) : ''}</dd>
            </div>
            {w.schrift && (
              <div>
                <dt>{ui.schrift}</dt>
                <dd />
              </div>
            )}
            {wirkungen.map(([n, d]) => (
              <div key={n}>
                <dt>{n}</dt>
                <dd className="zahl">
                  {d > 0 ? '+' : '−'}
                  {zahl(Math.abs(Math.round(d * 100)))}
                  {(ARBEITEN.some((a) => t.arbeit[a].n === n) || n === 'Feldland') && ' %'}
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="lese">{k.spur}</p>
      )}
      <p>
        <a href={href('archiv', e.id)}>
          {ui.imArchiv}: {e.name}
        </a>
        , {datierung(e)}
      </p>
    </section>
  );
}
