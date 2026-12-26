import { useMemo, useRef, useState } from 'react';
import { alleTech, epoche, epochen, graph, ladeQuellen, tech, useLaden } from '../../content/data.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href } from '../../core/router.ts';
import { jahrAchse, jahrText } from '../../core/time.ts';
import type { EpochId } from '../../content/vocab.ts';
import { trennbar } from '../../content/trennung.ts';
import { Duennschliff, type SchliffGriff } from '../../duennschliff/Duennschliff.tsx';
import { gestauchteKanten } from '../../duennschliff/shader.ts';
import { useT } from '../../i18n/index.ts';
import { HOCHKANT, useMedien } from '../../app/umwelt.ts';
import { Icon, KnopfVerweis, Schild, cx, zeitStil } from '../../ui/index.tsx';
import { txt } from './texte.ts';
import s from './start.module.css';

const KANTEN = gestauchteKanten();
/** Marken der Zeitachse: nur dort, wo Schichtgrenzen echte Daten tragen */
const MARKEN: EpochId[] = ['schlag', 'feuer', 'gefuege', 'saat', 'antike', 'druck', 'dampf', 'rechnen'];

export function Start() {
  const t = txt.use();
  const tt = useT();
  const hochkant = useMedien(HOCHKANT);
  const besucht = useFeldbuch((z) => z.stationen);
  const quellen = useLaden('quellen', ladeQuellen).daten;
  const [aktiv, setAktiv] = useState<number | null>(null);
  const schliff = useRef<SchliffGriff>(null);
  const liste = epochen();

  const weiter = useMemo(() => {
    if (!besucht.length) return null;
    return liste.find((e) => !besucht.includes(e.id)) ?? null;
  }, [besucht, liste]);

  const lage = (i: number): React.CSSProperties =>
    hochkant
      ? { bottom: `${KANTEN[i]! * 100}%`, height: `${(KANTEN[i + 1]! - KANTEN[i]!) * 100}%` }
      : { left: `${KANTEN[i]! * 100}%`, width: `${(KANTEN[i + 1]! - KANTEN[i]!) * 100}%` };

  const gezeigt = aktiv === null ? null : liste[aktiv]!;
  return (
    <div className={s.start}>
      <section className={cx(s.traeger, hochkant && s.hochkant)}>
        <Schild className={s.etikett}>
          <h1>
            {t.titelZeilen.map((z) => (
              <span key={z}>{z} </span>
            ))}
          </h1>
          <p className={cx('lese', s.einleitung)}>{t.text}</p>
          <div className={s.wege}>
            <KnopfVerweis art="haupt" icon="reise" href={href('reise', weiter?.id)}>
              {weiter ? t.fortsetzen(weiter.titel) : t.beginnen}
            </KnopfVerweis>
            <KnopfVerweis href={href('baum')}>{t.baum}</KnopfVerweis>
            <KnopfVerweis href={href('werkstatt')}>{t.werkstatt}</KnopfVerweis>
            <KnopfVerweis href={href('tal')}>{t.tal}</KnopfVerweis>
          </div>
          <p className={s.bildtext}>{hochkant ? t.bildtextHochkant : t.bildtext}</p>
        </Schild>

        <nav
          className={s.schliff}
          aria-label={t.zeitachse}
          onPointerMove={(e) => {
            if (e.pointerType === 'touch') return;
            const r = e.currentTarget.getBoundingClientRect();
            schliff.current?.drehe(((e.clientX - r.left) / r.width - 0.5) * 0.5);
          }}
          onPointerLeave={() => {
            setAktiv(null);
            schliff.current?.drehe(0);
          }}
        >
          <Duennschliff
            griff={schliff}
            kanten={KANTEN}
            hochkant={hochkant}
            aktiv={aktiv}
            auftakt
            className={s.bild}
          />
          <ol className={s.schichten}>
            {liste.map((e, i) => (
              <li key={e.id} style={lage(i)}>
                <a
                  href={href('reise', e.id)}
                  onPointerEnter={(ev) => ev.pointerType !== 'touch' && setAktiv(i)}
                  onFocus={() => setAktiv(i)}
                  onBlur={() => setAktiv(null)}
                  aria-label={hochkant ? undefined : `${e.titel}, ${e.zeitraum}`}
                >
                  {hochkant && (
                    <span className={cx('kreide', s.schichtname)}>
                      <b>{e.titel}</b> {jahrText(e.von)}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ol>
          {!hochkant && gezeigt && (
            <div
              className={cx('kreide', s.fahne)}
              style={{
                left: `clamp(8.5rem, ${((KANTEN[aktiv!]! + KANTEN[aktiv! + 1]!) / 2) * 100}%, calc(100% - 8.5rem))`,
                ['--schaerfe' as string]: 100 - (aktiv! / 16) * 100,
              }}
            >
              <i className="zeit" style={zeitStil(gezeigt.id)} aria-hidden="true" />
              <strong>{trennbar(gezeigt.titel)}</strong>
              <span>{gezeigt.zeitraum}</span>
              <p>{gezeigt.kurz}</p>
            </div>
          )}
          {!hochkant && (
            <div className={s.achse} aria-hidden="true">
              {MARKEN.map((id) => {
                const i = liste.findIndex((e) => e.id === id);
                return (
                  <span key={id} style={{ left: `${KANTEN[i]! * 100}%` }}>
                    {jahrAchse(epoche(id).von)}
                  </span>
                );
              })}
            </div>
          )}
        </nav>
      </section>

      <section className={s.fragen} aria-labelledby="fragen">
        <h2 id="fragen">{t.fragenTitel}</h2>
        <ul>
          {t.fragen
            .filter((f) => tech(f.tech))
            .map((f) => (
              <li key={f.text} className="zeit" style={zeitStil(tech(f.tech)!.epoche)}>
                <a href={href(f.ziel.view, f.ziel.id, f.ziel.params)}>
                  <span className={s.frage}>{f.text}</span>
                  <span className={s.ort}>
                    <Icon name={f.ziel.view} size={18} />
                    {f.ort}
                  </span>
                </a>
              </li>
            ))}
        </ul>
        <p className={cx('lese', s.bestand)}>
          {t.bestand(alleTech().length, graph().edges.length, quellen?.length ?? 0)} {t.massstab}
        </p>
      </section>

      <footer className={s.fusszeile}>
        <span>{t.fuss}</span>
        <nav aria-label={tt.nav.weitere}>
          {(['karte', 'feldbuch', 'quellen', 'ueber'] as const).map((v) => (
            <a key={v} href={href(v)}>
              {tt.nav[v]}
            </a>
          ))}
        </nav>
      </footer>
    </div>
  );
}
