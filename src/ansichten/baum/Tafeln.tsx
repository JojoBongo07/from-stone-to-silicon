import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { graph, tech, vokabular } from '../../content/data.ts';
import type { Edge, Path } from '../../content/types.ts';
import { trennbar } from '../../content/trennung.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href, navigate, zahlAus } from '../../core/router.ts';
import { datierung } from '../../core/time.ts';
import { Icon, Knopf, KnopfVerweis, SymbolKnopf, Zeitmarke, cx, zeitStil } from '../../ui/index.tsx';
import { Bild } from '../archiv/Bestand.tsx';
import { Kantenbild } from './Kantenbild.tsx';
import type { Baumbild } from './zeichnung.ts';
import { txt } from './texte.ts';
import s from './baum.module.css';

/** Hebt im Baum alle Voraussetzungen oder alle Folgen eines Eintrags hervor */
export type Zug = 'vor' | 'nach' | null;

export function Tafelrahmen({
  titel,
  onZu,
  children,
  kopf,
}: {
  titel: string;
  onZu: () => void;
  children: ReactNode;
  kopf?: ReactNode;
}) {
  const t = txt.use();
  return (
    <section className={cx('kreide', s.tafel)} aria-label={titel} tabIndex={-1} data-tafel>
      <header>
        {kopf ?? <h2>{titel}</h2>}
        <SymbolKnopf name="schliessen" label={t.schliessen} onClick={() => onZu()} />
      </header>
      <div className={s.inhalt}>{children}</div>
    </section>
  );
}

export function Knotentafel({
  id,
  zug,
  onZug,
  onZu,
  onGehe,
}: {
  id: string;
  zug: Zug;
  onZug: (z: Zug) => void;
  onZu: () => void;
  onGehe: (id: string) => void;
}) {
  const t = txt.use();
  const g = graph();
  const e = tech(id)!;
  const vor = useMemo(() => g.ancestors(id).size, [g, id]);
  const nach = useMemo(() => g.descendants(id).size, [g, id]);
  const liste = (l: readonly Edge[], leer: string): ReactNode =>
    l.length === 0 ? (
      <p className={s.keine}>{leer}</p>
    ) : (
      <ul className={s.kanten}>
        {[...l]
          .sort((x, y) => jahrVon(x, id) - jahrVon(y, id))
          .map((k) => {
            const o = k.a === id ? k.b : k.a;
            return (
              <li key={o}>
                <button type="button" onClick={() => onGehe(o)}>
                  <Zeitmarke epoche={tech(o)!.epoche} />
                  <strong>{trennbar(tech(o)!.name)}</strong>
                  <Kantenbild typ={k.typ} farbe={k.a} />
                </button>
                <p className="lese">{k.text}</p>
              </li>
            );
          })}
      </ul>
    );
  const par = g.parallels(id);
  return (
    <Tafelrahmen
      titel={e.name}
      onZu={onZu}
      kopf={
        <div className={s.kopf}>
          <Bild id={id} />
          <div>
            <h2>{trennbar(e.name)}</h2>
            <p>{datierung(e)}</p>
          </div>
        </div>
      }
    >
      <p className="lese">{e.kurz}</p>
      <div className={s.zuege}>
        <Knopf
          klein
          icon="ahnen"
          aria-pressed={zug === 'vor'}
          disabled={!vor}
          title={t.ahnenHinweis}
          onClick={() => onZug(zug === 'vor' ? null : 'vor')}
        >
          {t.zeigeAhnen(vor)}
        </Knopf>
        <Knopf
          klein
          icon="nachfahren"
          aria-pressed={zug === 'nach'}
          disabled={!nach}
          title={t.folgenHinweis}
          onClick={() => onZug(zug === 'nach' ? null : 'nach')}
        >
          {t.zeigeFolgen(nach)}
        </Knopf>
        <KnopfVerweis klein art="haupt" href={href('archiv', id)}>
          {t.lesen}
        </KnopfVerweis>
      </div>
      <h3>{t.vorher}</h3>
      {liste(g.incoming(id), t.keineAhnen)}
      <h3>{t.nachher}</h3>
      {liste(g.outgoing(id), t.keineFolgen)}
      {par.length > 0 && (
        <>
          <h3>{t.parallel}</h3>
          {liste(par, '')}
        </>
      )}
    </Tafelrahmen>
  );
}
const jahrVon = (k: Edge, id: string): number => tech(k.a === id ? k.b : k.a)!.jahr;

export function Pfadband({ pfad }: { pfad: Path }) {
  return (
    <span className={s.pfadband} aria-hidden="true">
      {pfad.schritte.map(
        (x) => tech(x.tech) && <i key={x.tech} className="zeit" style={zeitStil(tech(x.tech)!.epoche)} />,
      )}
    </span>
  );
}

export function Pfadtafel({
  pfad,
  aktiv,
  bild,
  seite,
  unten,
  ruhig,
  onZu,
  onAlle,
}: {
  pfad: Path;
  aktiv?: string;
  bild: { current: Baumbild | null };
  seite: number;
  unten: number;
  ruhig: boolean;
  onZu: () => void;
  onAlle: () => void;
}) {
  const t = txt.use();
  const schritte = pfad.schritte.filter((x) => tech(x.tech));
  const i = Math.max(-1, Math.min(schritte.length - 1, Math.trunc(zahlAus(aktiv) ?? -1)));
  const fertig = useFeldbuch((z) => z.pfadFertig);
  const liste = useRef<HTMLOListElement>(null);
  const setze = (n: number): void =>
    navigate(href('baum', undefined, { pfad: pfad.id, s: n < 0 ? undefined : String(n) }), { replace: true });
  useEffect(() => {
    const b = bild.current;
    if (!b) return;
    if (i < 0) return b.hebe({ aktiv: null });
    const id = schritte[i]!.tech;
    b.hebe({ aktiv: id });
    const nah = [schritte[i - 1], schritte[i], schritte[i + 1]].filter((x) => !!x).map((x) => x.tech);
    b.fliege(b.rahmen(nah, seite, unten, 0.85), ruhig);
    liste.current?.children[i]?.scrollIntoView({ block: 'nearest', behavior: ruhig ? 'auto' : 'smooth' });
    if (i === schritte.length - 1) fertig(pfad.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, pfad]);
  return (
    <Tafelrahmen titel={pfad.titel} onZu={onZu}>
      <p className="lese">{pfad.einleitung}</p>
      <ol ref={liste} className={s.schritte}>
        {schritte.map((x, n) => (
          <li key={x.tech} aria-current={n === i ? 'step' : undefined}>
            <button type="button" onClick={() => setze(n)}>
              <Zeitmarke epoche={tech(x.tech)!.epoche} />
              <strong>{trennbar(tech(x.tech)!.name)}</strong>
              <small>{datierung(tech(x.tech)!)}</small>
            </button>
            <p className="lese">
              {x.text} {n === i && <a href={href('archiv', x.tech)}>{t.lesen}</a>}
            </p>
          </li>
        ))}
      </ol>
      <p className="lese">{pfad.schluss}</p>
      <div className={s.blaettern}>
        <Knopf klein art="still" icon="zurueck" onClick={onAlle}>
          {t.zurueckPfade}
        </Knopf>
        <span />
        <SymbolKnopf name="zurueck" label={t.zurueck} disabled={i <= 0} onClick={() => setze(i - 1)} />
        <SymbolKnopf
          name="vor"
          label={t.vor}
          disabled={i >= schritte.length - 1}
          onClick={() => setze(i + 1)}
        />
      </div>
    </Tafelrahmen>
  );
}

export function Wegpunkt({ id, kante, rueckwaerts }: { id: string; kante?: Edge; rueckwaerts?: boolean }) {
  const v = vokabular();
  return (
    <li className="zeit" style={zeitStil(tech(id)!.epoche)}>
      {kante && (
        <p className="lese" data-rueck={rueckwaerts || undefined}>
          <Icon name={rueckwaerts ? 'auf' : 'ab'} size={16} />
          <span>
            {kante.text} <small>{v.beziehungen[kante.typ].name}</small>
          </span>
        </p>
      )}
      <a href={href('archiv', id)}>
        <strong>{trennbar(tech(id)!.name)}</strong> <small>{datierung(tech(id)!)}</small>
      </a>
    </li>
  );
}
