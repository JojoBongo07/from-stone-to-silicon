import { VERMAECHTNISSE, markeAn, vorratsraum } from '../../tal/maschine.ts';
import { talTexte } from '../../tal/texte/index.ts';
import type { StoffId, Zustand } from '../../tal/typen.ts';
import { WELTEN } from '../../tal/welten.ts';
import { cx } from '../../ui/index.tsx';
import { Balken } from './Ideen.tsx';
import type { Spiel } from './spielstand.ts';
import s from './tal.module.css';

const WERTE = ['halt', 'gesund', 'vorrat', 'wald', 'wild', 'boden', 'salz', 'luft'] as const;

export function Land({ sp }: { sp: Spiel }) {
  const t = talTexte.use(),
    { ui } = t,
    { z, a } = sp,
    w = WELTEN[z.welt];
  const marken = Object.keys(z.marken).filter((m) => markeAn(z, m) && t.marke[m]);
  const bekannt = w.nachbarn.filter((n) => z.nachbarn[n.id]!.entdeckt);
  const offen = w.orte.length - z.orte.length;
  const zeig = (k: (typeof WERTE)[number]): boolean =>
    (k !== 'salz' || z.salz > 0.02) &&
    (k !== 'luft' || z.luft < 0.985) &&
    (k !== 'vorrat' || vorratsraum(a.q) > 0);
  return (
    <div className={s.blatt}>
      <section>
        <header className={s.blattkopf}>
          <h2>{ui.zustand}</h2>
        </header>
        <dl className={s.werte}>
          {WERTE.filter(zeig).map((k) => {
            const v = z[k],
              schlecht = k === 'salz' ? v > 0.35 : k === 'vorrat' ? false : v < 0.35;
            return (
              <div key={k} data-schlecht={schlecht || undefined}>
                <dt>{ui.werte[k]![0]}</dt>
                <dd>
                  <Balken anteil={v} />
                  <b className="zahl">{Math.round(v * 100)}</b>
                </dd>
                <p>{ui.werte[k]![1]}</p>
              </div>
            );
          })}
        </dl>
        {marken.length > 0 && (
          <>
            <h3>{ui.nachwirkungen}</h3>
            <ul className={s.marken}>
              {marken.map((m) => (
                <li key={m}>
                  {t.marke[m]!.n}
                  {z.marken[m] !== 0 && ` (${t.generationen(Math.max(1, z.marken[m]! - z.runde + 1))})`}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section>
        <header className={s.blattkopf}>
          <h2>{ui.nachbarn}</h2>
        </header>
        {bekannt.length === 0 && <p>{ui.keineNachbarn}</p>}
        <ul className={s.nachbarn}>
          {bekannt.map((n) => {
            const x = z.nachbarn[n.id]!,
              tausch = a.p.partner.includes(n.id);
            return (
              <li key={n.id}>
                <h3>{t.nachbar[n.id]!.n}</h3>
                <p>{t.nachbar[n.id]!.t}</p>
                <p>{ui.haben(t.und(n.stoffe.map((st: StoffId) => t.stoff[st])))}</p>
                <p className={s.leise}>
                  {ui.gunst[Math.min(3, Math.floor(x.gunst * 4))]},{' '}
                  {x.krise > 0
                    ? ui.inNot(x.krise)
                    : tausch
                      ? ui.tauscht
                      : `${ui.keinTausch}${a.naechster?.id === n.id ? `. ${ui.braucht(a.naechster.haende)}` : ''}`}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <header className={s.blattkopf}>
          <h2>{ui.fundorte}</h2>
        </header>
        <dl className={s.paare}>
          {w.orte
            .filter((o) => z.orte.includes(o.id))
            .map((o) => (
              <div key={o.id}>
                <dt>{t.ort[o.id]!.n}</dt>
                <dd>{o.stoffe.map((st) => t.stoff[st]).join(', ')}</dd>
              </div>
            ))}
        </dl>
        {offen > 0 && <p className={s.leise}>{ui.unentdeckt(offen)}</p>}
      </section>

      <Vermaechtnisse z={z} />
    </div>
  );
}

export function Vermaechtnisse({ z }: { z: Zustand }) {
  const t = talTexte.use(),
    { ui } = t;
  return (
    <section>
      <header className={s.blattkopf}>
        <h2>{ui.vermaechtnisse}</h2>
        <p>{ui.kann(z.vermaechtnisse.length, VERMAECHTNISSE.length)}</p>
      </header>
      <p className={s.leise}>{ui.vermaechtnisText}</p>
      <ul className={s.vermaechtnisse}>
        {VERMAECHTNISSE.map((v) => {
          const da = z.vermaechtnisse.includes(v.id),
            x = t.vermaechtnis[v.id]!;
          return (
            <li key={v.id} className={cx(da && s.erreicht)}>
              <h3>{x.n}</h3>
              <p>{da ? x.da : x.ziel}</p>
              {!da && (
                <Balken anteil={v.stand(z)} name={`${Math.round(Math.min(0.99, v.stand(z)) * 100)} %`} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
