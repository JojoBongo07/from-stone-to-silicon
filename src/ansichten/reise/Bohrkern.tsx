import { useEffect, useMemo, useRef, useState } from 'react';
import { epochen } from '../../content/data.ts';
import { HEUTE, TAG_BEGINN } from '../../core/time.ts';
import { href } from '../../core/router.ts';
import { KNAPP, useMedien } from '../../app/umwelt.ts';
import { Duennschliff } from '../../duennschliff/Duennschliff.tsx';
import { Segmente, cx, zeitStil } from '../../ui/index.tsx';
import { txt } from './texte.ts';
import s from './bohrkern.module.css';

/** Zeitleiste als Bohrkern. Gestaucht hat jede Station gleich viel Platz, maßstäblich fast keine. */
export function Bohrkern({ aktiv }: { aktiv: number }) {
  const t = txt.use();
  const l = epochen();
  const [wahr, setWahr] = useState(false);
  const knapp = useMedien(KNAPP);
  const ref = useRef<HTMLOListElement>(null);
  const [breite, setBreite] = useState(1000);
  useEffect(() => {
    const o = new ResizeObserver(() => ref.current && setBreite(ref.current.clientWidth));
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  const kanten = useMemo(() => {
    const k = new Float32Array(18);
    if (wahr) {
      const spanne = HEUTE - TAG_BEGINN;
      l.forEach((e, i) => (k[i] = (Math.max(TAG_BEGINN, e.von) - TAG_BEGINN) / spanne));
      k[0] = 0;
    } else l.forEach((_, i) => (k[i] = i / 17));
    k[17] = 1;
    return k;
  }, [wahr, l]);
  const saat = l.findIndex((e) => e.id === 'saat');
  const rest = (1 - kanten[saat]!) * breite;

  return (
    <nav className={cx('flint', s.leiste)} aria-label={t.zeitleiste}>
      <div className={s.kern}>
        <Duennschliff kanten={kanten} aktiv={aktiv} skala={0.42} wellen={0.35} className={s.bild} />
        <ol ref={ref}>
          {l.map((e, i) => (
            <li
              key={e.id}
              style={{ left: `${kanten[i]! * 100}%`, width: `${(kanten[i + 1]! - kanten[i]!) * 100}%` }}
              data-aktiv={i === aktiv || undefined}
            >
              <a
                href={href('reise', e.id)}
                aria-current={i === aktiv ? 'step' : undefined}
                aria-label={`${e.titel}, ${e.zeitraum}`}
                title={`${e.titel}, ${e.zeitraum}`}
                className="zeit"
                style={zeitStil(e.id)}
              />
            </li>
          ))}
        </ol>
        <i
          className={s.zeiger}
          style={{ left: `${((kanten[aktiv]! + kanten[aktiv + 1]!) / 2) * 100}%` }}
          aria-hidden="true"
        />
      </div>
      {!knapp && (
        <div className={s.fuss}>
          {wahr ? (
            <p>
              <span>{t.jahreMio(3.3)}</span>
              <strong>{t.wahrText(t.pixel(rest), l[saat]!.titel)}</strong>
              <span>{t.heute}</span>
            </p>
          ) : (
            <p className={s.namen}>
              <span>{l[0]!.zeitraum.replace(/ bis.*/, ' Mio. Jahren')}</span>
              <strong>
                {l[aktiv]!.name}, {l[aktiv]!.zeitraum}
              </strong>
              <span>{t.heute}</span>
            </p>
          )}
          <Segmente
            label={t.massstab}
            className={s.wahl}
            wert={wahr ? 'wahr' : 'gestaucht'}
            onWahl={(v) => setWahr(v === 'wahr')}
            optionen={[
              { wert: 'gestaucht', name: t.gestaucht },
              { wert: 'wahr', name: t.wahr },
            ]}
          />
        </div>
      )}
    </nav>
  );
}
