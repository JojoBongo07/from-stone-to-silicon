import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  alleTech,
  artName,
  epoche,
  epochenIndex,
  graph,
  kategorieName,
  ladeArtikel,
  ladeQuellen,
  regionName,
  tech,
  useLaden,
  vokabular,
} from '../../content/data.ts';
import type { Article, Edge, Source, TechCore } from '../../content/types.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href } from '../../core/router.ts';
import { datierung } from '../../core/time.ts';
import { NichtGefunden } from '../../app/NichtGefunden.tsx';
import { Weltkarte, kartenStil } from '../../karte/Weltkarte.tsx';
import { punkt } from '../../karte/projektion.ts';
import { labor } from '../../labor/verzeichnis.ts';
import { Vitrine } from '../../three/Vitrine.tsx';
import {
  Icon,
  KategorieIcon,
  Knopf,
  KnopfVerweis,
  Laedt,
  Zeitmarke,
  cx,
  uiStil,
  zeitStil,
} from '../../ui/index.tsx';
import { txt } from './texte.ts';
import s from './artikel.module.css';

export function Artikel({ id }: { id: string }) {
  const t = tech(id);
  const tx = txt.use();
  if (!t) return <NichtGefunden text={tx.fehlt} />;
  return <Inhalt t={t} />;
}

function Inhalt({ t }: { t: TechCore }) {
  const tx = txt.use();
  const { daten: a, fehler } = useLaden(`artikel:${t.id}`, () => ladeArtikel(t.id));
  const lies = useFeldbuch((z) => z.lies);
  if (fehler) throw fehler;

  useEffect(() => {
    document.title = `${t.name} – From Stone to Silicon`;
    const h = setTimeout(() => lies(t.id), 4000);
    return () => clearTimeout(h);
  }, [t, lies]);

  const e = epoche(t.epoche);
  const stil = {
    ...zeitStil(t.epoche),
    '--schaerfe': 100 - (epochenIndex(t.epoche) / 16) * 100,
  } as CSSProperties;
  const { aelter, juenger } = useMemo(() => {
    const l = [...alleTech()].sort((x, y) => x.jahr - y.jahr);
    const i = l.findIndex((x) => x.id === t.id);
    return { aelter: l[i - 1], juenger: l[i + 1] };
  }, [t]);

  return (
    <article className={cx(s.artikel, 'zeit')} style={stil}>
      <Vitrine id={t.id} name={t.name} className={s.vitrine} />
      <div className={cx('kreide', s.text)}>
        <div className={cx(s.spalte, 'zeit')}>
          <p className={s.pfad}>
            <a href="#/archiv">
              <Icon name="zurueck" size={18} /> {tx.zurueck}
            </a>
          </p>
          <header>
            <h1 lang="de">{t.name}</h1>
            <p className={s.datum}>
              <Zeitmarke epoche={t.epoche} />
              {datierung(t)}
              {t.umstritten && <em>{tx.umstritten}</em>}
            </p>
            <p className={cx('lese', s.kurz)}>{t.kurz}</p>
            <Werkzeuge t={t} />
          </header>
          {!a ? (
            <Laedt />
          ) : (
            <>
              <Abschnitt titel={tx.problem}>{a.problem}</Abschnitt>
              <Abschnitt titel={tx.funktion}>{a.funktion}</Abschnitt>
              {t.labor && labor(t.labor) && (
                <KnopfVerweis
                  art="haupt"
                  icon="werkstatt"
                  href={href('werkstatt', t.labor)}
                  className={s.versuch}
                >
                  {labor(t.labor)!.titel}
                </KnopfVerweis>
              )}
              <Abschnitt titel={tx.herstellung}>{a.herstellung}</Abschnitt>
              <Abschnitt titel={tx.wirkung}>{a.wirkung}</Abschnitt>
              <Abschnitt titel={tx.besonders}>{a.besonders}</Abschnitt>
              {a.debatte && (
                <Abschnitt titel={tx.debatte} className={s.debatte}>
                  {a.debatte}
                </Abschnitt>
              )}
              <dl className={s.fakten}>
                <Fakt name={tx.artKurz}>
                  <span title={vokabular().arten[t.art].text}>{artName(t.art)}</span>
                </Fakt>
                <Fakt name={tx.epocheKurz}>
                  <a href={href('reise', t.epoche)}>{e.name}</a>
                </Fakt>
                <Fakt name={tx.ort}>
                  {t.regionen.map((r, i) => (
                    <span key={r}>
                      {i > 0 && ', '}
                      <a href={href('archiv', undefined, { r })}>{regionName(r)}</a>
                    </span>
                  ))}
                </Fakt>
                <Fakt name={kategorieName(t.kategorie)} icon={<KategorieIcon id={t.kategorie} size={18} />}>
                  {vokabular().kategorien[t.kategorie].text}
                </Fakt>
                <Fakt name={tx.personen}>
                  {a.personen.length === 0
                    ? tx.niemand
                    : a.personen.map((p) => (
                        <span key={p.name} className={s.person}>
                          <strong>{p.name}</strong>
                          {p.leben && ` (${p.leben})`}, {p.rolle}
                        </span>
                      ))}
                </Fakt>
                <Fakt name={tx.materialien}>{a.materialien.join(', ')}</Fakt>
                {t.auch.length > 0 && <Fakt name={tx.auch}>{t.auch.join(', ')}</Fakt>}
              </dl>
              <Stationen t={t} a={a} />
              <Verbindungen t={t} />
              <Quellen a={a} />
              <nav className={s.nachbarn} aria-label={tx.nachbarn}>
                {aelter && (
                  <a href={href('archiv', aelter.id)} rel="prev">
                    <span>
                      <Icon name="zurueck" size={18} /> {tx.aelter}
                    </span>
                    <strong>{aelter.name}</strong>
                  </a>
                )}
                {juenger && (
                  <a href={href('archiv', juenger.id)} rel="next">
                    <span>
                      {tx.juenger} <Icon name="vor" size={18} />
                    </span>
                    <strong>{juenger.name}</strong>
                  </a>
                )}
              </nav>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

const Abschnitt = ({
  titel,
  children,
  className,
}: {
  titel: string;
  children: ReactNode;
  className?: string;
}) => (
  <section className={cx(s.abschnitt, className)}>
    <h2>{titel}</h2>
    <p className="lese">{children}</p>
  </section>
);
const Fakt = ({ name, children, icon }: { name: string; children: ReactNode; icon?: ReactNode }) => (
  <div>
    <dt>
      {icon}
      {name}
    </dt>
    <dd>{children}</dd>
  </div>
);

function Werkzeuge({ t }: { t: TechCore }) {
  const tx = txt.use();
  const gemerkt = useFeldbuch((z) => z.gemerkt.includes(t.id));
  const notiz = useFeldbuch((z) => z.notizen[t.id] ?? '');
  const merke = useFeldbuch((z) => z.merke);
  const notiere = useFeldbuch((z) => z.notiere);
  const [offen, setOffen] = useState(false);
  return (
    <>
      <div className={s.werkzeuge}>
        <Knopf klein art="still" icon="merken" aria-pressed={gemerkt} onClick={() => merke(t.id)}>
          {gemerkt ? tx.gemerkt : tx.merken}
        </Knopf>
        <Knopf klein art="still" icon="notiz" aria-expanded={offen} onClick={() => setOffen(!offen)}>
          {tx.notiz}
        </Knopf>
        <KnopfVerweis klein art="still" icon="baum" href={href('baum', t.id)}>
          {tx.imBaumZeigen}
        </KnopfVerweis>
        <KnopfVerweis klein art="still" icon="karte" href={href('karte', t.id)}>
          {tx.aufKarteZeigen}
        </KnopfVerweis>
      </div>
      {offen && (
        <label className={s.notiz}>
          <span className="nur-vorlesen">{tx.notizFeld}</span>
          <textarea
            className={uiStil.feld}
            rows={4}
            defaultValue={notiz}
            placeholder={tx.notizFeld}
            onChange={(e) => notiere(t.id, e.target.value)}
            autoFocus
          />
          <small>{tx.notizHinweis}</small>
        </label>
      )}
    </>
  );
}

function Stationen({ t, a }: { t: TechCore; a: Article }) {
  const tx = txt.use();
  const orte = a.stationen.map((x, i) => ({ ...x, n: i + 1 }));
  const mitOrt = orte.filter((o) => o.lat !== undefined && o.lon !== undefined);
  return (
    <section className={s.abschnitt}>
      <h2>{tx.stationen}</h2>
      {mitOrt.length > 0 && (
        <Weltkarte label={tx.karte(t.name)} className={s.karte}>
          {entzerrt(mitOrt.map((o) => ({ n: o.n, p: punkt(o.lon!, o.lat!) }))).map(({ n, p, z }) => (
            <g key={n} className={kartenStil.ort}>
              {(p[0] !== z[0] || p[1] !== z[1]) && <path d={`M${p.join()}L${z.join()}`} stroke="var(--fg)" />}
              <circle cx={z[0]} cy={z[1]} r={11} style={{ fill: 'var(--umkehr-bg)' }} />
              <text x={z[0]} y={z[1]} style={{ fill: 'var(--umkehr-fg)' }}>
                {n}
              </text>
            </g>
          ))}
        </Weltkarte>
      )}
      <ol className={s.stationen}>
        {orte.map((o) => (
          <li key={o.n}>
            <strong>
              {datierung({
                jahr: o.jahr,
                bis: o.bis,
                genauigkeit: o.bis !== undefined ? 'spanne' : o.jahr > 1000 ? 'genau' : 'circa',
              })}
            </strong>
            <span className={s.ortsname}>
              {o.ort} <em>{artName(o.art)}</em>
              {o.umstritten && <em>{tx.stationUmstritten}</em>}
            </span>
            <p className="lese">{o.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Schiebt überlappende Ortsmarken auseinander; die Linie führt zum wahren Ort zurück. */
export function entzerrt(
  l: { n: number; p: [number, number] }[],
  abstand = 24,
): { n: number; p: [number, number]; z: [number, number] }[] {
  const r = l.map((o) => ({ ...o, z: [...o.p] as [number, number] }));
  for (let k = 0; k < 60; k++) {
    let ruhe = true;
    for (let i = 0; i < r.length; i++)
      for (let j = i + 1; j < r.length; j++) {
        const a = r[i]!.z,
          b = r[j]!.z;
        let dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const d = Math.hypot(dx, dy);
        if (d >= abstand) continue;
        ruhe = false;
        if (d < 0.01) dx = 1;
        const m = (abstand - d) / 2 / (d || 1);
        a[0] -= dx * m;
        a[1] -= dy * m;
        b[0] += dx * m;
        b[1] += dy * m;
      }
    if (ruhe) break;
  }
  return r;
}

function Verbindungen({ t }: { t: TechCore }) {
  const tx = txt.use();
  const g = graph();
  const zeit = (e: Edge): number => tech(e.a === t.id ? e.b : e.a)!.jahr;
  const nach = (l: readonly Edge[]): Edge[] => [...l].sort((x, y) => zeit(x) - zeit(y));
  const hin = nach(g.incoming(t.id)),
    weg = nach(g.outgoing(t.id)),
    neben = nach(g.parallels(t.id));
  return (
    <section className={s.abschnitt}>
      <h2>{tx.verbindungen}</h2>
      <h3>{tx.vorher}</h3>
      {hin.length ? <Kanten l={hin} t={t} /> : <p className={s.leer}>{tx.keineVorher}</p>}
      <h3>{tx.nachher}</h3>
      {weg.length ? <Kanten l={weg} t={t} /> : <p className={s.leer}>{tx.keineNachher}</p>}
      {neben.length > 0 && (
        <>
          <h3>{tx.parallel}</h3>
          <Kanten l={neben} t={t} />
        </>
      )}
    </section>
  );
}
function Kanten({ l, t }: { l: Edge[]; t: TechCore }) {
  return (
    <ul className={s.kanten}>
      {l.map((k) => {
        const o = tech(k.a === t.id ? k.b : k.a)!;
        return (
          <li key={o.id} data-typ={k.typ} className="zeit" style={zeitStil(o.epoche)}>
            <a href={href('archiv', o.id)}>{o.name}</a> <span className={s.kantenzeit}>{datierung(o)}</span>
            <p className="lese">{k.text}</p>
            <small title={vokabular().beziehungen[k.typ].text}>{vokabular().beziehungen[k.typ].name}</small>
          </li>
        );
      })}
    </ul>
  );
}

function Quellen({ a }: { a: Article }) {
  const tx = txt.use();
  const { daten } = useLaden('quellen', ladeQuellen);
  const l = a.quellen.map((id) => daten?.find((q) => q.id === id)).filter((q) => !!q);
  return (
    <section className={s.abschnitt}>
      <h2>{tx.quellen}</h2>
      <ol className={s.quellen}>
        {l.map((q) => (
          <li key={q.id}>
            <Quelle q={q} />
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Quelle({ q }: { q: Source }) {
  const tx = txt.use();
  return (
    <>
      {q.autoren}
      {q.jahr !== undefined && ` (${q.jahr})`}: <cite>{q.titel}</cite>
      {q.in && `. ${q.in}`}.{' '}
      {q.doi && (
        <a href={`https://doi.org/${q.doi}`} target="_blank" rel="noreferrer">
          {tx.doi} {q.doi}
        </a>
      )}
      {!q.doi && q.url && (
        <a href={q.url} target="_blank" rel="noreferrer">
          {new URL(q.url).hostname.replace(/^www\./, '')}
        </a>
      )}
      {!q.doi && !q.url && q.isbn && `${tx.isbn} ${q.isbn}`}
    </>
  );
}
