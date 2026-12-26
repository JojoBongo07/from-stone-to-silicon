import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { bildVon } from '../../bilder/index.ts';
import { alleTech, epochen, kategorieName, regionName, tech } from '../../content/data.ts';
import type { TechCore } from '../../content/types.ts';
import { trennbar } from '../../content/trennung.ts';
import { OHNE, filterAus, filterParams, filtere, istLeer, type Filter } from '../../core/filter.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href, navigate, useRoute, useSuchwort } from '../../core/router.ts';
import { ladeSuchraum } from '../../core/suchraum.ts';
import { datierung } from '../../core/time.ts';
import { Artenwahl, Epochenwahl, Kategorienwahl, Regionenwahl } from '../../ui/Filterleiste.tsx';
import { Icon, KategorieIcon, Knopf, KnopfVerweis, Segmente, cx, uiStil, zeitStil } from '../../ui/index.tsx';
import { txt } from './texte.ts';
import s from './archiv.module.css';

type Modus = 'liste' | 'schubladen';

export function Bestand() {
  const t = txt.use();
  const { params } = useRoute();
  const filter = useMemo(() => filterAus(params), [params]);
  const [q, setQ] = useSuchwort(filter.q);
  const [, bereit] = useState(false);
  const modus: Modus = params.m === 'schubladen' ? 'schubladen' : 'liste';
  const gemerkt = useFeldbuch((z) => z.gemerkt);

  useEffect(() => {
    ladeSuchraum().then(
      () => bereit(true),
      () => undefined,
    );
  }, []);
  const setze = (f: Filter, m = modus): void =>
    navigate(href('archiv', undefined, { ...filterParams(f), m: m === 'liste' ? undefined : m }), {
      replace: true,
    });
  // Adresse folgt der Eingabe mit kleiner Verzögerung
  useEffect(() => {
    if (q === filter.q) return;
    const h = setTimeout(() => setze({ ...filter, q }), 250);
    return () => clearTimeout(h);
  });
  const wirksam = useDeferredValue({ ...filter, q });
  const treffer = filtere(wirksam);
  const sucht = !!wirksam.q.trim();
  const gruppen = sucht
    ? null
    : epochen()
        .map((e) => ({ e, l: treffer.filter((x) => x.epoche === e.id) }))
        .filter((g) => g.l.length);

  return (
    <div className={cx('kreide', s.bestand)}>
      <header className={s.kopf}>
        <h1>{t.titel}</h1>
        <p className="lese">{t.einleitung}</p>
      </header>
      <div className={cx('kreide', s.leiste)} role="search" data-ohne-druck>
        <label className={s.suchfeld}>
          <span className="nur-vorlesen">{t.suche}</span>
          <Icon name="suche" size={18} />
          <input
            className={uiStil.feld}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.suche}
          />
        </label>
        <Regionenwahl filter={filter} onFilter={setze} />
        <Artenwahl filter={filter} onFilter={setze} />
        <Epochenwahl filter={filter} onFilter={setze} className={s.epochenwahl} />
        <Kategorienwahl filter={filter} onFilter={setze} className={s.kategorienwahl} />
      </div>
      <div className={s.stand}>
        <p role="status">{t.ergebnis(treffer.length, alleTech().length)}</p>
        {!istLeer(wirksam) && (
          <>
            <Knopf
              klein
              art="still"
              icon="schliessen"
              onClick={() => {
                setQ('');
                setze(OHNE);
              }}
            >
              {t.zuruecksetzen}
            </Knopf>
            <KnopfVerweis klein art="still" icon="baum" href={href('baum', undefined, filterParams(filter))}>
              {t.imBaum}
            </KnopfVerweis>
          </>
        )}
        <Segmente
          label={t.ansicht}
          wert={modus}
          onWahl={(m) => setze(filter, m)}
          optionen={[
            { wert: 'liste', name: <Icon name="liste" title={t.liste} /> },
            { wert: 'schubladen', name: <Icon name="raster" title={t.schubladen} /> },
          ]}
        />
      </div>
      {treffer.length === 0 && (
        <div className={s.leer}>
          <h2>{t.leer}</h2>
          <p className="lese">{t.leerRat}</p>
        </div>
      )}
      {gruppen
        ? gruppen.map(({ e, l }) => (
            <section key={e.id} className={cx(s.gruppe, 'zeit')} style={zeitStil(e.id)}>
              <h2>
                <a href={href('reise', e.id)}>{e.name}</a>
                <span>{e.zeitraum}</span>
              </h2>
              <Eintraege l={l} modus={modus} gemerkt={gemerkt} />
            </section>
          ))
        : treffer.length > 0 && (
            <section className={s.gruppe}>
              <Eintraege l={treffer} modus={modus} gemerkt={gemerkt} />
            </section>
          )}
    </div>
  );
}

function Eintraege({ l, modus, gemerkt }: { l: TechCore[]; modus: Modus; gemerkt: string[] }) {
  if (modus === 'schubladen')
    return (
      <ul className={cx('flint', s.schubladen)}>
        {l.map((x) => (
          <li key={x.id}>
            <a href={href('archiv', x.id)}>
              <Bild id={x.id} />
              <strong>{trennbar(x.name)}</strong>
              <span>{datierung(x)}</span>
            </a>
          </li>
        ))}
      </ul>
    );
  return (
    <ul className={s.liste}>
      {l.map((x) => (
        <li key={x.id} className="zeit" style={zeitStil(x.epoche)}>
          <a href={href('archiv', x.id)}>
            <Bild id={x.id} />
            <span className={s.haupt}>
              <strong>
                {trennbar(x.name)}
                {gemerkt.includes(x.id) && <Icon name="merken" voll size={16} />}
              </strong>
              <span>{x.kurz}</span>
            </span>
            <span className={s.zeit}>{datierung(x)}</span>
            <span className={s.region}>
              {x.regionen.slice(0, 2).map(regionName).join(', ')}
              {x.regionen.length > 2 && ` +${x.regionen.length - 2}`}
            </span>
            <span className={s.kategorie} title={kategorieName(x.kategorie)}>
              <KategorieIcon id={x.kategorie} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Bild({ id }: { id: string }) {
  const b = bildVon(id);
  return (
    <span className={cx('flint', s.bild)}>
      {b ? (
        <img src={b} alt="" loading="lazy" decoding="async" width={256} height={208} />
      ) : (
        <KategorieIcon id={tech(id)!.kategorie} size={34} />
      )}
    </span>
  );
}
