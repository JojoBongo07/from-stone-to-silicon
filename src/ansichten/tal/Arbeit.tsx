import { useState } from 'react';
import { zahl } from '../../core/time.ts';
import { HINWEISE, hilft } from '../../tal/auskunft.ts';
import { summe } from '../../tal/maschine.ts';
import { talTexte } from '../../tal/texte/index.ts';
import { HAENDE, NAHRUNG, type ArbeitId } from '../../tal/typen.ts';
import { Icon, Knopf, SymbolKnopf, cx } from '../../ui/index.tsx';
import { Hand } from './Hand.tsx';
import type { Spiel } from './spielstand.ts';
import s from './tal.module.css';

/** Kurze Auskunft je Arbeit: was die Hände dort gerade bewirken */
function useWirkung(sp: Spiel): (a: ArbeitId) => string {
  const t = talTexte.use(),
    { z, a: i } = sp,
    { ui } = t;
  return (a) => {
    if ((a === 'felder' && !z.wissen.ackerbau) || (a === 'herden' && !z.wissen.viehhaltung))
      return ui.nochNicht;
    const n = z.plan[a];
    if (NAHRUNG.includes(a)) return n ? ui.ernaehrt(Math.round(i.p.ertrag[a])) : '';
    switch (a) {
      case 'rohstoffe':
        return z.plan.handwerk + z.plan.bauen > 0 ? ui.bedarf(Math.round(i.p.versorgt * 100)) : ui.keinBedarf;
      case 'handwerk':
        return n
          ? `${ui.werkzeug(Math.round(i.p.werkzeug * 100))}${i.p.ware > 0.12 ? `, ${ui.ueberschuss}` : ''}`
          : ui.werkzeug(Math.round(i.p.werkzeug * 100));
      case 'bauen':
        return !i.bau
          ? ui.bauNichts
          : i.bau.fehlt.length
            ? ui.bauSteht
            : i.bau.g
              ? ui.bauFertig(t.bau[i.bau.id].n, i.bau.g)
              : n
                ? ''
                : t.bau[i.bau.id].n;
      case 'versuchen':
        return !i.idee
          ? ui.ideeKeine
          : i.idee.g
            ? ui.ideeFertig(t.koennen(z.welt, i.idee.id).n, i.idee.g)
            : n
              ? ui.ideeStockt
              : '';
      case 'lehren':
        return ui.haelt(Object.keys(z.wissen).length - i.verblassend.length, Object.keys(z.wissen).length);
      case 'erkunden':
        return i.fund === null ? ui.allesBekannt : i.fund === Infinity ? '' : ui.naechsterFund(i.fund);
      case 'handel':
        return i.p.partner.length
          ? ui.tauschMit(t.und(i.p.partner.map((p) => t.nachbar[p]!.die)))
          : Object.values(z.nachbarn).some((x) => x.entdeckt)
            ? n || i.naechster
              ? i.naechster
                ? `${t.nachbar[i.naechster.id]!.n}: ${ui.braucht(i.naechster.haende).replace(/^Dorthin /, '')}`
                : ui.tauschZuSchwach
              : ''
            : ui.tauschNiemand;
      default:
        return '';
    }
  };
}

export function Arbeit({ sp }: { sp: Spiel }) {
  const t = talTexte.use(),
    { ui } = t,
    { z, a } = sp;
  const [offen, setOffen] = useState<ArbeitId | null>(null);
  const wirkung = useWirkung(sp);
  const verteilt = summe(z.plan);
  let lauf = 0;
  return (
    <div className={s.arbeit}>
      <header className={s.handkopf}>
        <h2>{ui.haende}</h2>
        <p role="status" className={cx(a.frei > 0 && s.offen)}>
          {a.gebunden > 0 && <span>{ui.gebunden(a.gebunden)}. </span>}
          {ui.frei(a.frei)}
        </p>
        <div className={s.wand} aria-hidden="true">
          {Array.from({ length: HAENDE }, (_, i) => (
            <Hand key={i} i={i} leer={i < verteilt + a.gebunden} />
          ))}
        </div>
      </header>
      {t.gruppen.map((g) => (
        <section key={g.id} className={s.gruppe} aria-label={g.n}>
          <h3>{g.n}</h3>
          <ul>
            {g.a.map((w) => {
              const n = z.plan[w],
                gesperrt =
                  (w === 'felder' && !z.wissen.ackerbau) || (w === 'herden' && !z.wissen.viehhaltung),
                text = wirkung(w);
              const von = lauf;
              lauf += n;
              return (
                <li
                  key={w}
                  className={s.zeile}
                  data-null={n === 0 || undefined}
                  data-gesperrt={gesperrt || undefined}
                >
                  <button
                    type="button"
                    className={s.zeilenname}
                    aria-expanded={offen === w}
                    onClick={() => setOffen(offen === w ? null : w)}
                  >
                    <strong>{t.arbeit[w].n}</strong>
                    {text && (
                      <span
                        data-warnung={
                          (w === 'lehren' && a.verblassend.length > 0) ||
                          (w === 'rohstoffe' && a.p.versorgt < 0.6 && z.plan.handwerk + z.plan.bauen > 0) ||
                          undefined
                        }
                      >
                        {text}
                      </span>
                    )}
                  </button>
                  <span className={s.reihe} aria-hidden="true">
                    {Array.from({ length: n }, (_, i) => (
                      <Hand key={i} i={von + i} klein />
                    ))}
                  </span>
                  <span className={s.steller}>
                    <SymbolKnopf
                      name="minus"
                      label={ui.weniger(t.arbeit[w].n)}
                      disabled={n === 0}
                      onClick={() => sp.hand(w, -1)}
                    />
                    <output className="sr">{ui.handZahl(t.arbeit[w].n, n)}</output>
                    <SymbolKnopf
                      name="plus"
                      label={ui.mehr(t.arbeit[w].n)}
                      disabled={gesperrt || a.frei <= 0}
                      onClick={() => sp.hand(w, 1)}
                    />
                  </span>
                  {offen === w && <Erklaerung sp={sp} a={w} />}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <div className={s.handfuss}>
        <Knopf klein onClick={sp.rat} title={ui.ratText}>
          {ui.rat}
        </Knopf>
        <Knopf klein art="still" onClick={sp.leeren} disabled={verteilt === 0}>
          {ui.leeren}
        </Knopf>
      </div>
    </div>
  );
}

function Erklaerung({ sp, a }: { sp: Spiel; a: ArbeitId }) {
  const t = talTexte.use(),
    h = hilft(sp.z, a).slice(0, 6);
  return (
    <div className={s.erklaerung}>
      <p>{t.arbeit[a].t}</p>
      {h.length > 0 && (
        <ul>
          {h.map((x) => (
            <li key={x.id}>
              {t.koennen(sp.z.welt, x.id).n}{' '}
              <b className="zahl">
                {x.d > 0 ? '+' : '−'}
                {zahl(Math.abs(Math.round(x.d * 100)))} %
              </b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Vorausschau und die Knöpfe, die die Zeit weiterlaufen lassen */
export function Zeitlauf({ sp }: { sp: Spiel }) {
  const t = talTexte.use(),
    { ui } = t,
    { z, a } = sp;
  const wartet = !!z.ereignis;
  return (
    <div className={s.zeitlauf}>
      <p className={s.vorschau} data-warnung={a.hungern > 0 || undefined}>
        <strong>
          {a.nahrung >= z.menschen
            ? ui.nahrungGenug(a.nahrung, z.menschen)
            : ui.nahrungFuer(a.nahrung, z.menschen)}
          .
        </strong>{' '}
        {a.hungern > 0 ? ui.hunger(a.hungern) : a.ausVorrat ? ui.ausVorrat : ''} {ui.dann(a.danach)}
      </p>
      {sp.laeuft ? (
        <Knopf art="haupt" icon="pause" onClick={sp.halt}>
          {ui.halt}
        </Knopf>
      ) : (
        <>
          <Knopf art="haupt" onClick={sp.weiter} disabled={wartet || !!z.zuEnde}>
            {wartet ? ui.erstWaehlen : ui.weiter}
          </Knopf>
          <SymbolKnopf
            name="abspielen"
            label={ui.weiterViele}
            onClick={sp.viele}
            disabled={wartet || !!z.zuEnde}
          />
        </>
      )}
    </div>
  );
}

/** Ein Hinweis zur Bedienung, immer nur einer und nur, solange er passt */
export function Hinweis({ sp }: { sp: Spiel }) {
  const t = talTexte.use();
  const h =
    sp.z.ereignis || sp.nachklang
      ? undefined
      : HINWEISE.find((x) => !sp.stand.hinweise.includes(x.id) && x.wenn(sp.z, sp.a));
  if (!h) return null;
  return (
    <aside className={s.hinweis}>
      <Icon name="info" />
      <p>{t.hinweis[h.id]}</p>
      <Knopf klein art="still" onClick={() => sp.hinweisWeg(h.id)}>
        {t.ui.hinweisWeg}
      </Knopf>
    </aside>
  );
}
