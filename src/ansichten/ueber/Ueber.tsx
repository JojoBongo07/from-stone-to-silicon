import { useEffect, useRef, type ReactNode } from 'react';
import {
  alleTech,
  artName,
  epochen,
  graph,
  ladeQuellen,
  tech,
  useLaden,
  vokabular,
} from '../../content/data.ts';
import { KINDS, LINK_TYPES } from '../../content/vocab.ts';
import { HOCHKANT, useMedien } from '../../app/umwelt.ts';
import { href } from '../../core/router.ts';
import { datierung, zahl } from '../../core/time.ts';
import { interferenzLinear } from '../../design/interferenz.ts';
import { Artzeichen } from '../../karte/Zeichen.tsx';
import { KnopfVerweis, KategorieIcon, cx, zeitStil } from '../../ui/index.tsx';
import { Kantenbild } from '../baum/Kantenbild.tsx';
import { txt } from './texte.ts';
import s from './ueber.module.css';

const BEISPIEL = 'dampfmaschine';
/** Doppelbrechung von Quarz: Gangunterschied = Dicke · 0,009 */
const QUARZ = 0.009,
  BIS = 1200;

export default function Ueber() {
  const t = txt.use(),
    v = vokabular();
  const quellen = useLaden('quellen', ladeQuellen).daten;
  return (
    <div className={cx('kreide', s.ueber)}>
      <header className={s.kopf}>
        <h1>{t.titel}</h1>
        <p className="lese">{t.einleitung(alleTech().length)}</p>
      </header>

      <Abschnitt titel={t.farbe.titel}>
        {t.farbe.text.map((x) => (
          <p key={x} className="lese">
            {x}
          </p>
        ))}
      </Abschnitt>
      <Quarzkeil />

      <Abschnitt titel={t.linien.titel}>
        <p className="lese">{t.linien.text}</p>
        <Linien />
        <KnopfVerweis klein href={href('baum', BEISPIEL)}>
          {t.linien.baum}
        </KnopfVerweis>
      </Abschnitt>

      <Abschnitt titel={t.formen.titel}>
        <p className="lese">{t.formen.text}</p>
        <dl className={s.formen}>
          {KINDS.map((k) => (
            <div key={k}>
              <dt>
                <Artzeichen art={k} size={20} />
                {artName(k)}
              </dt>
              <dd>{v.arten[k].text}</dd>
            </div>
          ))}
        </dl>
      </Abschnitt>

      <Abschnitt titel={t.jahre.titel}>
        <p className="lese">{t.jahre.text}</p>
        <dl className={s.jahre}>
          {(
            [
              ['transistor', t.jahre.genau],
              ['papier', t.jahre.etwa],
              ['chronometer', t.jahre.spanne],
              ['kleidung', t.jahre.umstritten],
            ] as const
          ).map(([id, text]) => (
            <div key={id} className="zeit" style={zeitStil(tech(id)!.epoche)}>
              <dt>
                <span className="zahl">{datierung(tech(id)!)}</span>
                <a href={href('archiv', id)}>{tech(id)!.name}</a>
              </dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </Abschnitt>

      <Abschnitt titel={t.entstehung.titel}>
        {t.entstehung.text(zahl(quellen?.length ?? 0)).map((x) => (
          <p key={x} className="lese">
            {x}
          </p>
        ))}
        <KnopfVerweis klein icon="buch" href={href('quellen')}>
          {t.entstehung.quellen}
        </KnopfVerweis>
      </Abschnitt>

      <Abschnitt titel={t.vereinfacht.titel}>
        <ul className={cx('lese', s.punkte)}>
          {t.vereinfacht.punkte.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Abschnitt>

      <Abschnitt titel={t.fehlt.titel}>
        {t.fehlt.text.map((x) => (
          <p key={x} className="lese">
            {x}
          </p>
        ))}
      </Abschnitt>

      <Abschnitt titel={t.daten.titel}>
        <p className="lese">{t.daten.text}</p>
        <KnopfVerweis klein icon="feldbuch" href={href('feldbuch')}>
          {t.daten.feldbuch}
        </KnopfVerweis>
      </Abschnitt>

      <Abschnitt titel={t.bedienung.titel}>
        <dl className={s.tasten}>
          {t.bedienung.tasten.map(([k, x]) => (
            <div key={k}>
              <dt>
                {k!.split(' ').map((y) => (
                  <kbd key={y}>{y}</kbd>
                ))}
              </dt>
              <dd>{x}</dd>
            </div>
          ))}
        </dl>
        <p className="lese">{t.bedienung.einstellungen}</p>
      </Abschnitt>

      <Abschnitt titel={t.bausteine.titel}>
        <dl className={s.bausteine}>
          {t.bausteine.punkte.map(([k, x]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{x}</dd>
            </div>
          ))}
        </dl>
      </Abschnitt>
    </div>
  );
}

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className={s.abschnitt}>
      <h2>{titel}</h2>
      <div>{children}</div>
    </section>
  );
}

/** Die Farbfolge selbst, berechnet; Führungslinien zeigen, wo jede Epoche ihre Farbe herhat. */
function Quarzkeil() {
  const t = txt.use().farbe,
    hoch = useMedien(HOCHKANT),
    c = useRef<HTMLCanvasElement>(null),
    l = epochen(),
    n = l.length;
  useEffect(() => {
    const x = c.current!.getContext('2d');
    if (!x) return;
    const N = 600,
      b = x.createImageData(hoch ? 1 : N, hoch ? N : 1),
      kode = (k: number): number => 255 * (k <= 0.0031308 ? 12.92 * k : 1.055 * k ** (1 / 2.4) - 0.055);
    for (let i = 0; i < N; i++) {
      const rgb = interferenzLinear((i / (N - 1)) * BIS);
      b.data.set([...rgb.map(kode), 255], i * 4);
    }
    x.putImageData(b, 0, 0);
  }, [hoch]);
  const dicke = zahl(BIS / QUARZ / 1e6, 2);
  return (
    <figure className={cx('flint', s.keil)} data-hoch={hoch || undefined}>
      <canvas ref={c} width={hoch ? 1 : 600} height={hoch ? 600 : 1} aria-hidden="true" />
      <svg viewBox={hoch ? `0 0 40 ${BIS}` : `0 0 ${BIS} 40`} preserveAspectRatio="none" aria-hidden="true">
        {l.map((e, i) => {
          const a = e.gamma,
            z = ((i + 0.5) / n) * BIS;
          return (
            <path
              key={e.id}
              d={hoch ? `M0 ${a}H8L32 ${z}H40` : `M${a} 0V8L${z} 32V40`}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
      <ol aria-label={t.bild}>
        {l.map((e) => (
          <li key={e.id} className="zeit" style={zeitStil(e.id)}>
            <a href={href('reise', e.id)}>{e.kuerzel}</a>
          </li>
        ))}
      </ol>
      <p aria-hidden="true">
        <span>{t.duenn}</span>
        <span>{t.dick(dicke)}</span>
      </p>
    </figure>
  );
}

/** Die vier Arten von Verbindungen an einem Eintrag, der alle vier hat; Texte stammen aus dem Bestand. */
function Linien() {
  const v = vokabular(),
    g = graph(),
    e = tech(BEISPIEL)!;
  const zeilen = LINK_TYPES.map((typ) => ({
    typ,
    k: g.incoming(BEISPIEL).find((x) => x.typ === typ) ?? g.parallels(BEISPIEL)[0],
  })).filter((x) => x.k);
  return (
    <figure className={s.linien}>
      <ol>
        {zeilen.map(({ typ, k }) => {
          const von = tech(k!.a === BEISPIEL ? k!.b : k!.a)!;
          return (
            <li key={typ}>
              <p className={cx('zeit', s.von)} style={zeitStil(von.epoche)}>
                <KategorieIcon id={von.kategorie} size={18} />
                <a href={href('archiv', von.id)}>{von.name}</a>
              </p>
              <Kantenbild typ={typ} farbe={von.id} voll />
              <p>
                <strong>{v.beziehungen[typ].name}</strong> {v.beziehungen[typ].text}
                <span>{k!.text}</span>
              </p>
            </li>
          );
        })}
      </ol>
      <p className={cx('zeit', s.nach)} style={zeitStil(e.epoche)}>
        <KategorieIcon id={e.kategorie} size={22} />
        <strong>{e.name}</strong>
        <span className="zahl">{datierung(e)}</span>
      </p>
    </figure>
  );
}
