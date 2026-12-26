import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { epoche, epochenIndex, ladeQuellen, tech, useLaden } from '../../content/data.ts';
import { trennbar } from '../../content/trennung.ts';
import { klang } from '../../core/klang.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href, useRoute } from '../../core/router.ts';
import { LaborKontext } from '../../labor/rahmen.tsx';
import type { LaborEintrag, Versuchsgruppe } from '../../labor/typen.ts';
import { GRUPPEN, LABORE, labor } from '../../labor/verzeichnis.ts';
import { Icon, Knopf, Laedt, Zeitmarke, cx, melde, zeitStil } from '../../ui/index.tsx';
import { NichtGefunden } from '../../app/NichtGefunden.tsx';
import { Quelle } from '../archiv/Artikel.tsx';
import { Bild } from '../archiv/Bestand.tsx';
import { txt } from './texte.ts';
import s from './werkstatt.module.css';

export default function Werkstatt() {
  const { id } = useRoute();
  const t = txt.use();
  if (!id) return <Uebersicht />;
  const l = labor(id);
  return l ? <Versuch key={l.id} l={l} /> : <NichtGefunden text={t.fehlt} />;
}

function Uebersicht() {
  const t = txt.use();
  const labore = useFeldbuch((z) => z.labore);
  return (
    <div className={cx('kreide', s.uebersicht)}>
      <header>
        <h1>{t.titel}</h1>
        <p className="lese">{t.einleitung}</p>
      </header>
      {(Object.keys(GRUPPEN) as Versuchsgruppe[]).map((g) => {
        const l = LABORE.filter((x) => x.gruppe === g);
        if (!l.length) return null;
        return (
          <section key={g}>
            <h2>{GRUPPEN[g]}</h2>
            <ul>
              {l.map((x) => {
                const n = x.aufgaben.filter((a) => labore[x.id]?.includes(a)).length;
                return (
                  <li key={x.id}>
                    <a href={href('werkstatt', x.id)} className="zeit" style={zeitStil(x.epoche)}>
                      <Bild id={x.tech.find((q) => tech(q)) ?? ''} />
                      <span className={s.frage}>
                        <strong>{trennbar(x.titel)}</strong>
                        <span className="lese">{x.frage}</span>
                      </span>
                      <span className={s.stand} role="img" aria-label={t.geloest(n, x.aufgaben.length)}>
                        {x.aufgaben.map((a) => (
                          <i key={a} data-an={labore[x.id]?.includes(a) || undefined} />
                        ))}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Versuch({ l }: { l: LaborEintrag }) {
  const t = txt.use();
  const [tisch, setTisch] = useState<HTMLElement | null>(null);
  const [griffe, setGriffe] = useState<HTMLElement | null>(null);
  const [steuerung, setSteuerung] = useState<HTMLElement | null>(null);
  const modul = useLaden(`labor:${l.id}`, l.laden);
  const quellen = useLaden('quellen', ladeQuellen);
  const geloest = useFeldbuch((z) => z.labore[l.id]);
  const loese = useFeldbuch((z) => z.loese);
  const platz = useMemo(
    () => ({
      tisch,
      griffe,
      steuerung,
      geloest: new Set(geloest ?? []),
      loese: (a: string) => {
        if (!l.aufgaben.includes(a)) throw new Error(`Unbekannte Aufgabe ${a} in ${l.id}`);
        if (loese(l.id, a)) {
          klang('gelungen');
          melde(t.aufgabeGeloest, 'haken');
        }
      },
    }),
    [tisch, griffe, steuerung, geloest, loese, l, t],
  );
  useEffect(() => {
    document.title = `${l.titel} – From Stone to Silicon`;
  }, [l]);
  const i = LABORE.indexOf(l);
  const next = LABORE[(i + 1) % LABORE.length]!;
  const e = epoche(l.epoche);
  const V = modul.daten?.default;
  const text = modul.daten?.text;
  return (
    <div className={s.versuch}>
      <div className={cx('flint', s.arbeitsplatz)}>
        <div ref={setTisch} className={cx('bildgrund', s.tisch)} data-tisch />
        <div ref={setGriffe} />
      </div>
      <div className={cx('kreide', s.tafel)} tabIndex={-1}>
        <div
          className={cx('zeit', s.inhalt)}
          style={
            {
              ...zeitStil(l.epoche),
              '--schaerfe': 100 - (epochenIndex(l.epoche) / 16) * 100,
            } as CSSProperties
          }
        >
          <header>
            <a href={href('werkstatt')} className={s.zurueck}>
              <Icon name="zurueck" size={18} /> {t.alle}
            </a>
            <h1>{trennbar(l.titel)}</h1>
            <p className="lese">{l.frage}</p>
          </header>
          <div ref={setSteuerung} className={s.steuerung}>
            {modul.laedt && <Laedt />}
            {modul.fehler && (
              <div role="alert" className={s.fehler}>
                <p>{t.fehler}</p>
                <Knopf onClick={modul.nochmal}>{t.nochmal}</Knopf>
              </div>
            )}
          </div>
          {text && (
            <section className={s.aufgaben}>
              <h2>{t.aufgaben}</h2>
              <ul>
                {l.aufgaben.map((a) => (
                  <li key={a} data-an={geloest?.includes(a) || undefined}>
                    <i aria-hidden="true">{geloest?.includes(a) && <Icon name="haken" size={16} />}</i>
                    <span>
                      {text.aufgaben[a]}
                      {geloest?.includes(a) && <span className="sr"> ({t.aufgabeGeloest})</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {text && (
            <>
              <section className="lese">
                <h2>{t.dahinter}</h2>
                {text.erklaerung.map((p, n) => (
                  <p key={n}>{p}</p>
                ))}
              </section>
              <section className={s.vereinfacht}>
                <h2>{t.vereinfacht}</h2>
                <p className="lese">{text.vereinfacht}</p>
              </section>
              <section>
                <h2>{t.eintraege}</h2>
                <ul className={s.eintraege}>
                  {l.tech
                    .filter((x) => tech(x))
                    .map((x) => (
                      <li key={x}>
                        <a href={href('archiv', x)}>
                          <Zeitmarke epoche={tech(x)!.epoche} /> {tech(x)!.name}
                        </a>
                      </li>
                    ))}
                  <li>
                    <a href={href('reise', e.id)}>{e.titel}</a>
                  </li>
                </ul>
              </section>
              <section>
                <h2>{t.quellen}</h2>
                <ol className={s.quellen}>
                  {text.quellen.map((q) => {
                    const f = quellen.daten?.find((x) => x.id === q);
                    return f ? (
                      <li key={q}>
                        <Quelle q={f} />
                      </li>
                    ) : null;
                  })}
                </ol>
              </section>
            </>
          )}
          {next !== l && (
            <a href={href('werkstatt', next.id)} className={s.naechstes}>
              <span>
                {t.naechstes} <Icon name="vor" size={18} />
              </span>
              <strong>{trennbar(next.titel)}</strong>
            </a>
          )}
        </div>
      </div>
      {V && tisch && griffe && steuerung && (
        <LaborKontext.Provider value={platz}>
          <V />
        </LaborKontext.Provider>
      )}
    </div>
  );
}
