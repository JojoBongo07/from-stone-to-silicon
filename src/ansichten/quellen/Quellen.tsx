import { useDeferredValue, useMemo, useState } from 'react';
import { ladeExtra, ladeQuellen, tech, useLaden } from '../../content/data.ts';
import type { Beleg } from '../../content/types.ts';
import { href, navigate, useRoute } from '../../core/router.ts';
import { labor } from '../../labor/verzeichnis.ts';
import { Icon, Knopf, Laedt, Segmente, cx, uiStil } from '../../ui/index.tsx';
import { txt } from './texte.ts';
import s from './quellen.module.css';

const ARTEN: readonly Beleg['typ'][] = [
  'artikel',
  'buch',
  'institution',
  'museum',
  'nachschlagewerk',
  'primaer',
  'patent',
];
const glatt = (x: string): string =>
  x
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
/** Unter welchem Buchstaben jemand nachschlagen würde: „al-Hassan“ unter H, „de Heinzelin“ unter H */
export const schlagwort = (q: Beleg): string =>
  (q.autoren || q.titel)
    .replace(/^(?:al-|ibn |de la |de |da |van der |van den |van |von |le |la |d['’])/i, '')
    .replace(/^[^\p{L}\d]+/u, '');

/** Webseiten ohne Erscheinungsjahr stehen am Ende */
const jahrVon = (q: Beleg): number => (q.jahr === undefined ? -Infinity : parseInt(String(q.jahr), 10));

export default function Quellen() {
  const t = txt.use(),
    route = useRoute();
  const { daten, fehler, nochmal } = useLaden('quellen', ladeQuellen),
    extra = useLaden('extra', ladeExtra).daten;
  const [q, setQ] = useState(route.params.q ?? '');
  const art = ARTEN.find((a) => a === route.params.art) ?? null,
    jahr = route.params.folge === 'jahr';
  const frage = useDeferredValue(q);
  const stelle = (p: Record<string, string | undefined>): void =>
    navigate(
      href('quellen', undefined, {
        q: q || undefined,
        art: art ?? undefined,
        folge: jahr ? 'jahr' : undefined,
        ...p,
      }),
      { replace: true },
    );

  /** Name und Ziel zu einem Beleg-Verweis */
  const ziel = useMemo(
    () =>
      (f: string): { name: string; href: string } | null => {
        const [k, id] = f.split(':') as [string, string?];
        if (k === 'labor' && id)
          return labor(id)
            ? { name: t.versuch(labor(id)!.titel.replaceAll('\u00ad', '')), href: href('werkstatt', id) }
            : null;
        if (k === 'vergleich' && id) {
          const v = extra?.vergleiche.find((x) => x.id === id);
          return v ? { name: t.vergleich(v.titel), href: href('archiv', v.a.tech) } : null;
        }
        if (k === 'tal') return { name: t.tal, href: href('tal') };
        return tech(k) ? { name: tech(k)!.name, href: href('archiv', k) } : null;
      },
    [t, extra],
  );
  const liste = useMemo(() => {
    if (!daten) return [];
    const w = glatt(frage).split(/\s+/).filter(Boolean);
    const text = (x: Beleg): string =>
      glatt([x.autoren, x.titel, x.in, x.jahr, ...x.fuer.map((f) => tech(f)?.name ?? '')].join(' '));
    return daten
      .filter((x) => {
        if (!w.length) return true;
        const inhalt = text(x);
        return w.every((y) => inhalt.includes(y));
      })
      .sort(
        (a, b) =>
          (jahr ? jahrVon(b) - jahrVon(a) : 0) ||
          schlagwort(a).localeCompare(schlagwort(b), 'de') ||
          jahrVon(a) - jahrVon(b),
      );
  }, [daten, frage, jahr]);
  const l = art ? liste.filter((x) => x.typ === art) : liste;
  const gruppen = useMemo(() => {
    const g = new Map<string, Beleg[]>();
    for (const x of l) {
      const k = jahr
        ? x.jahr === undefined
          ? t.ohneJahr
          : String(x.jahr)
        : (glatt(schlagwort(x))[0] ?? '#').toUpperCase();
      g.set(k, [...(g.get(k) ?? []), x]);
    }
    return [...g];
  }, [l, jahr, t]);

  if (fehler)
    return (
      <div className={cx('kreide', s.quellen)}>
        <p role="alert" className={s.leer}>
          {t.fehler}{' '}
          <Knopf klein onClick={nochmal}>
            {t.nochmal}
          </Knopf>
        </p>
      </div>
    );
  if (!daten) return <Laedt />;
  return (
    <div className={cx('kreide', s.quellen)}>
      <header className={s.kopf}>
        <h1>{t.titel}</h1>
        <p className="lese">{t.einleitung(daten.length, daten.filter((x) => x.geprueft).length)}</p>
      </header>
      <div className={s.leiste}>
        <label className={s.suchfeld}>
          <span className="sr">{t.suche}</span>
          <Icon name="suche" size={18} />
          <input
            className={uiStil.feld}
            type="search"
            value={q}
            placeholder={t.suche}
            onChange={(e) => setQ(e.target.value)}
            onBlur={() => stelle({})}
          />
        </label>
        <Segmente
          label={t.ordnung}
          wert={jahr ? 'jahr' : 'name'}
          onWahl={(v) => stelle({ folge: v === 'jahr' ? 'jahr' : undefined })}
          optionen={[
            { wert: 'name', name: t.nachName },
            { wert: 'jahr', name: t.nachJahr },
          ]}
        />
        <div className={s.arten} role="group" aria-label={t.art}>
          <button type="button" aria-pressed={!art} onClick={() => stelle({ art: undefined })}>
            {t.alle} <span className="zahl">{liste.length}</span>
          </button>
          {ARTEN.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={art === a}
              onClick={() => stelle({ art: art === a ? undefined : a })}
            >
              {t.arten[a]} <span className="zahl">{liste.filter((x) => x.typ === a).length}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="sr" role="status">
        {t.treffer(l.length)}
      </p>
      {l.length === 0 && (
        <p className={s.leer}>
          {t.keine}{' '}
          <Knopf klein onClick={() => (setQ(''), stelle({ q: undefined, art: undefined }))}>
            {t.zuruecksetzen}
          </Knopf>
        </p>
      )}
      <div className={s.inhalt}>
        {!jahr && gruppen.length > 4 && (
          <nav className={s.register} aria-label={t.buchstaben}>
            {gruppen.map(([k]) => (
              <button
                key={k}
                type="button"
                onClick={() => document.getElementById(`quellen-${k}`)?.scrollIntoView({ block: 'start' })}
              >
                {k}
              </button>
            ))}
          </nav>
        )}
        <div>
          {gruppen.map(([k, g]) => (
            <section
              key={k}
              id={`quellen-${k}`}
              className={s.gruppe}
              style={{ containIntrinsicSize: `auto ${g.length * 104}px` }}
            >
              <h2 className="zahl">{k}</h2>
              <ol>
                {g.map((x) => (
                  <Quelle key={x.id} q={x} ziel={ziel} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function Quelle({ q, ziel }: { q: Beleg; ziel: (f: string) => { name: string; href: string } | null }) {
  const t = txt.use(),
    adresse = q.doi ? `https://doi.org/${q.doi}` : q.url;
  const belege = q.fuer.flatMap((f) => ziel(f) ?? []);
  return (
    <li>
      <p>
        {q.autoren}
        {q.jahr !== undefined && <span className="zahl"> ({q.jahr})</span>}
      </p>
      <p className={cx('lese', s.werk)}>
        {adresse ? (
          <a href={adresse} target="_blank" rel="noreferrer">
            {q.titel} <Icon name="extern" size={14} />
          </a>
        ) : (
          q.titel
        )}
      </p>
      {(q.in || q.isbn) && (
        <p className={s.angaben}>
          {[q.in, !adresse && q.isbn ? `${t.isbn} ${q.isbn}` : null].filter(Boolean).join(', ')}
        </p>
      )}
      <p className={s.belegt}>
        {belege.length ? `${t.belegt} ` : t.ohne}
        {belege.map((b, i) => (
          <span key={b.href + b.name}>
            {i > 0 && ', '}
            <a href={b.href}>{b.name}</a>
          </span>
        ))}
      </p>
    </li>
  );
}
