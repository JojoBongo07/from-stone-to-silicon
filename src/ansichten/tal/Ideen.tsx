import { ahnungen, archivId, bauliste, ideeDauer } from '../../tal/auskunft.ts';
import { BAUTEN_NACH_ID, KOENNEN, KOENNEN_NACH_ID } from '../../tal/koennen.ts';
import { maengel, moeglich } from '../../tal/maschine.ts';
import { talTexte } from '../../tal/texte/index.ts';
import type { StoffId, Zustand } from '../../tal/typen.ts';
import { WELTEN } from '../../tal/welten.ts';
import { tech } from '../../content/data.ts';
import { Knopf, cx, zeitStil } from '../../ui/index.tsx';
import type { Spiel } from './spielstand.ts';
import s from './tal.module.css';

/** Bekannter Nachbar, der einen Stoff hat */
export const woher =
  (z: Zustand) =>
  (st: StoffId): string | undefined =>
    WELTEN[z.welt].nachbarn.find((n) => z.nachbarn[n.id]?.entdeckt && n.stoffe.includes(st))?.id;

export function Balken({ anteil, name }: { anteil: number; name?: string }) {
  return (
    <span className={s.balken} role={name ? 'img' : undefined} aria-label={name}>
      <i style={{ width: `${Math.round(Math.min(1, Math.max(0, anteil)) * 100)}%` }} />
    </span>
  );
}

export function Ideen({ sp }: { sp: Spiel }) {
  const t = talTexte.use(),
    { ui } = t,
    { z, a } = sp;
  const liste = Object.entries(z.ideen)
    .map(([id, i]) => {
      const x = KOENNEN_NACH_ID.get(id)!;
      return { id, i, x, fehlt: maengel(z, x.braucht, x.stufe), verfolgt: z.fokus.includes(id) };
    })
    .sort(
      (p, q) =>
        Number(q.verfolgt) - Number(p.verfolgt) ||
        p.fehlt.length - q.fehlt.length ||
        q.i.stand / q.x.muehe - p.i.stand / p.x.muehe,
    );
  const bauten = bauliste(z),
    ahnt = ahnungen(z);
  return (
    <div className={s.blatt}>
      <section>
        <header className={s.blattkopf}>
          <h2>{ui.ideen}</h2>
          {liste.length > 0 && <p>{ui.verfolgt(z.fokus.length)}</p>}
        </header>
        {liste.length === 0 && (
          <p className="lese">
            {KOENNEN.every((x) => z.wissen[x.id] || !moeglich(z, x)) ? ui.allesGefunden : ui.keineIdeen}
          </p>
        )}
        <ul className={s.ideen}>
          {liste.map(({ id, i, x, fehlt, verfolgt }) => {
            const k = t.koennen(z.welt, id),
              p = Math.min(1, i.stand / x.muehe),
              g = verfolgt ? ideeDauer(z, id, a.p) : null;
            return (
              <li
                key={id}
                className={cx('zeit', s.idee)}
                style={zeitStil(tech(archivId(z.welt, id))!.epoche)}
                data-verfolgt={verfolgt || undefined}
                data-blockiert={fehlt.length > 0 || undefined}
              >
                <h3>{k.n}</h3>
                <p className={s.spur}>{k.spur}</p>
                <p className={s.quelle}>
                  {i.von === 'schrift'
                    ? ui.ausSchrift
                    : i.von
                      ? ui.vonNachbar(t.nachbar[i.von]!.den)
                      : ui.beobachtung}
                </p>
                {fehlt.length > 0 && (
                  <p className={s.fehlt}>
                    <b>{ui.fehltNoch}:</b> {t.und(fehlt.map((m) => t.mangel(z.welt, m, woher(z))))}
                  </p>
                )}
                <div className={s.ideefuss}>
                  <Balken anteil={p} name={ui.fortschritt(Math.round(p * 100))} />
                  <span className="zahl">
                    {g
                      ? ui.kosten(g)
                      : fehlt.length
                        ? ''
                        : p > 0
                          ? ui.fortschritt(Math.round(p * 100))
                          : ui.reif}
                  </span>
                  <Knopf
                    klein
                    aria-pressed={verfolgt}
                    art={verfolgt ? 'haupt' : 'neben'}
                    onClick={() => sp.verfolge(id)}
                    disabled={!verfolgt && z.fokus.length >= 3}
                    aria-label={`${k.n}: ${verfolgt ? ui.verfolgtKnopf : ui.verfolgen}`}
                  >
                    {verfolgt ? ui.verfolgtKnopf : ui.verfolgen}
                  </Knopf>
                </div>
              </li>
            );
          })}
        </ul>
        {ahnt.length > 0 && (
          <div className={s.ahnungen}>
            <h3>{ui.ahnungen}</h3>
            <ul>
              {ahnt.map((h, n) => (
                <li key={n}>
                  {h.art === 'arbeit'
                    ? ui.ahnungArbeit(h.a.map((x) => t.arbeit[x].n))
                    : h.art === 'menschen'
                      ? ui.ahnungMenschen(h.n)
                      : h.art === 'stoff'
                        ? ui.ahnungStoff
                        : h.art === 'fern'
                          ? ui.ahnungFern
                          : ui.ahnungZeit}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section>
        <header className={s.blattkopf}>
          <h2>{ui.imGrossen}</h2>
        </header>
        <p className={s.leise}>{ui.imGrossenText}</p>
        {bauten.length === 0 && <p>{ui.keinBau}</p>}
        <ul className={s.bauten}>
          {bauten.map((b) => {
            const an = z.baustelle?.id === b.id,
              dauer = a.p.bau > 0 ? Math.max(1, Math.ceil(b.kosten / a.p.bau)) : Infinity,
              gesamt = BAUTEN_NACH_ID.get(b.id)!.kosten;
            return (
              <li key={b.id} data-verfolgt={an || undefined}>
                <h3>{t.bau[b.id].n}</h3>
                <p className={s.spur}>{t.bau[b.id].t}</p>
                {b.fehlt.length > 0 && (
                  <p className={s.fehlt}>
                    <b>{ui.fehltNoch}:</b> {t.und(b.fehlt.map((m) => t.mangel(z.welt, m, woher(z))))}
                  </p>
                )}
                <div className={s.ideefuss}>
                  {an ? <Balken anteil={1 - b.kosten / gesamt} name={ui.baustelle} /> : <span />}
                  <span className="zahl">{ui.kosten(dauer)}</span>
                  <Knopf
                    klein
                    art={an ? 'haupt' : 'neben'}
                    onClick={() => sp.baue(an ? null : b.id)}
                    disabled={!an && b.fehlt.length > 0}
                    aria-label={`${t.bau[b.id].n}: ${an ? ui.abbrechen : ui.bauen}`}
                  >
                    {an ? ui.abbrechen : ui.bauen}
                  </Knopf>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
