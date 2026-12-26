import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { epochen, epochenIndex, ladeExtra, ladePunkte, tech, useLaden } from '../../content/data.ts';
import { EPOCHS, type EpochId } from '../../content/vocab.ts';
import type { Comparison, Epoch, MapPoint } from '../../content/types.ts';
import { trennbar } from '../../content/trennung.ts';
import { FLACH, GESTAPELT, useMedien, useRuhe, useTaste } from '../../app/umwelt.ts';
import { standbildVon } from '../../bilder/index.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href, navigate, useRoute } from '../../core/router.ts';
import { datierung, jahrText, tageszeit, uhrzeit } from '../../core/time.ts';
import { Weltkarte, kartenStil } from '../../karte/Weltkarte.tsx';
import { punkt } from '../../karte/projektion.ts';
import { labor } from '../../labor/verzeichnis.ts';
import { ladeVor } from '../../reise/szenen/index.ts';
import { Welt } from '../../reise/welt.ts';
import { Buehne } from '../../three/buehne.ts';
import {
  Aufbau,
  Icon,
  KnopfVerweis,
  Segmente,
  SymbolKnopf,
  Zeitmarke,
  cx,
  zeitStil,
} from '../../ui/index.tsx';
import { Bild } from '../archiv/Bestand.tsx';
import { Bohrkern } from './Bohrkern.tsx';
import { txt } from './texte.ts';
import s from './reise.module.css';

type Blatt = 'erzaehlung' | 'zeitgleich' | 'vergleich';

export default function Reise() {
  const t = txt.use();
  const { id } = useRoute();
  const i = id && (EPOCHS as readonly string[]).includes(id) ? epochenIndex(id as EpochId) : 0;
  const e = epochen()[i]!;
  const [blatt, setBlatt] = useState<Blatt>('erzaehlung');
  const [offen, setOffen] = useState<string | null>(null);
  const besuche = useFeldbuch((z) => z.besuche);
  const tafel = useRef<HTMLDivElement>(null);
  const gestapelt = useMedien(GESTAPELT);
  const ruhe = useRuhe();
  /** Hochkant steht der Schauplatz über dem Text: Wer dort ein Fundstück antippt, soll es auch sehen */
  const zeige = (id: string | null): void => {
    setOffen(id);
    if (id && gestapelt) window.scrollTo({ top: 0, behavior: ruhe ? 'instant' : 'smooth' });
  };

  useEffect(() => {
    setOffen(null);
    setBlatt('erzaehlung');
    tafel.current?.scrollTo({ top: 0 });
    document.title = `${e.titel} – From Stone to Silicon`;
    const h = setTimeout(() => besuche(e.id), 1500);
    return () => clearTimeout(h);
  }, [e, besuche]);
  const gehe = (n: number): void => {
    if (n >= 0 && n < 17) navigate(href('reise', EPOCHS[n]));
  };
  useTaste((ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const z = ev.target as HTMLElement;
    if (z.closest('input,textarea,select,[role=radiogroup],dialog')) return;
    if (ev.key === 'ArrowRight' || ev.key === 'PageDown') gehe(i + 1);
    else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') gehe(i - 1);
    else if (ev.key === 'Escape') setOffen(null);
  });

  return (
    <div className={s.reise}>
      <Buehnenbild i={i} e={e} offen={offen} onOffen={setOffen} onSchritt={(d) => gehe(i + d)} />
      <div ref={tafel} className={cx('kreide', s.tafel)} tabIndex={-1}>
        <div
          className={cx('zeit', s.inhalt)}
          style={{ ...zeitStil(e.id), '--schaerfe': 100 - (i / 16) * 100 } as CSSProperties}
        >
          <header>
            <p className={s.epoche}>
              <Zeitmarke epoche={e.id} /> {e.zeitraum}
            </p>
            <h1>{trennbar(e.titel)}</h1>
            <p className={s.ort}>{e.ort}</p>
          </header>
          <Segmente
            label={t.ansicht}
            className={s.blaetter}
            wert={blatt}
            onWahl={setBlatt}
            optionen={[
              { wert: 'erzaehlung', name: t.erzaehlung },
              { wert: 'zeitgleich', name: t.zeitgleich },
              ...(e.vergleich ? [{ wert: 'vergleich' as const, name: t.vergleich }] : []),
            ]}
          />
          {blatt === 'erzaehlung' && <Erzaehlung e={e} onOffen={zeige} offen={offen} />}
          {blatt === 'zeitgleich' && <Zeitgleich e={e} />}
          {blatt === 'vergleich' && e.vergleich && <Vergleich id={e.vergleich} />}
          {i === 16 && <p className="lese">{t.ende}</p>}
          <nav className={s.blaettern}>
            {i > 0 ? (
              <a href={href('reise', EPOCHS[i - 1])} rel="prev">
                <span>
                  <Icon name="zurueck" size={18} /> {t.zurueck}
                </span>
                <strong>{trennbar(epochen()[i - 1]!.titel)}</strong>
              </a>
            ) : (
              <span />
            )}
            {i < 16 ? (
              <a href={href('reise', EPOCHS[i + 1])} rel="next">
                <span>
                  {t.weiter} <Icon name="vor" size={18} />
                </span>
                <strong>{trennbar(epochen()[i + 1]!.titel)}</strong>
              </a>
            ) : (
              <a href={href('baum', 'smartphone', { zug: 'vor' })}>
                <span>
                  {t.weiter} <Icon name="vor" size={18} />
                </span>
                <strong>{t.zurueckverfolgen}</strong>
              </a>
            )}
          </nav>
        </div>
      </div>
      <div className={s.zeit}>
        <Bohrkern aktiv={i} />
      </div>
    </div>
  );
}

function Buehnenbild({
  i,
  e,
  offen,
  onOffen,
  onSchritt,
}: {
  i: number;
  e: Epoch;
  offen: string | null;
  onOffen: (t: string | null) => void;
  onSchritt: (d: number) => void;
}) {
  const t = txt.use();
  const canvas = useRef<HTMLCanvasElement>(null);
  const halter = useRef<HTMLDivElement>(null);
  const marken = useRef(new Map<string, HTMLElement>());
  const welt = useRef<Welt | null>(null);
  const [ohne, setOhne] = useState(false);
  const [bereit, setBereit] = useState(false);
  const daneben = useMedien(`${GESTAPELT}, ${FLACH}`);

  const [da, setDa] = useState(false);
  useEffect(() => {
    const weg = Buehne.bald(canvas.current!, (b) => {
      if (!b) return setOhne(true);
      const w = new Welt(b.umfeld);
      welt.current = w;
      w.onAnkunft = (n) => {
        setBereit(true);
        ladeVor(EPOCHS[n + 1]);
      };
      w.nachBild = (lage) => {
        const breite = canvas.current?.clientWidth ?? Infinity;
        for (const [id, el] of marken.current) {
          const p = lage(id);
          el.dataset.da = p?.da ? '1' : '0';
          // Am rechten Rand klappt der Name nach links, sonst schneidet ihn die Tafel ab
          if (p) el.toggleAttribute('data-links', p.x + el.offsetWidth > breite);
          if (p) el.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;
        }
      };
      b.setze(w);
      setDa(true);
    });
    return () => {
      welt.current = null;
      weg();
    };
  }, []);
  useEffect(() => welt.current?.gehe(i), [i, da]);
  useEffect(() => {
    // Auf breiten Schirmen liegt die Tafel über der Szene
    const m = (): void => welt.current?.verdeckt(daneben ? 0 : Math.min(448, window.innerWidth * 0.42), 0);
    m();
    window.addEventListener('resize', m);
    return () => window.removeEventListener('resize', m);
  }, [daneben, da]);

  // Ziehen dreht die Szene, das Mausrad reist weiter; senkrechtes Wischen rollt die Seite
  const schritt = useRef(onSchritt);
  schritt.current = onSchritt;
  useEffect(() => {
    const h = halter.current!;
    let alt: { id: number; x: number; y: number; w: number } | null = null;
    let summe = 0,
      sperre = 0;
    const runter = (ev: PointerEvent): void => {
      if ((ev.target as HTMLElement).closest('button,a')) return;
      alt = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, w: 0 };
    };
    const zieh = (ev: PointerEvent): void => {
      if (!alt || alt.id !== ev.pointerId) return;
      const dx = ev.clientX - alt.x,
        dy = ev.clientY - alt.y;
      alt.w += Math.hypot(dx, dy);
      if (alt.w > 4) {
        if (!h.hasPointerCapture(ev.pointerId)) h.setPointerCapture(ev.pointerId);
        welt.current?.drehe(dx, dy);
      }
      alt.x = ev.clientX;
      alt.y = ev.clientY;
    };
    const hoch = (): void => void (alt = null);
    const rad = (ev: WheelEvent): void => {
      ev.preventDefault();
      if (ev.ctrlKey) return welt.current?.naeher(Math.exp(ev.deltaY * 0.004));
      const j = performance.now();
      if (j < sperre) return;
      summe += Math.abs(ev.deltaY) > Math.abs(ev.deltaX) ? ev.deltaY * (ev.deltaMode ? 30 : 1) : ev.deltaX;
      if (Math.abs(summe) > 90) {
        schritt.current(Math.sign(summe));
        summe = 0;
        sperre = j + 1400;
      }
    };
    h.addEventListener('pointerdown', runter);
    h.addEventListener('pointermove', zieh);
    h.addEventListener('pointerup', hoch);
    h.addEventListener('pointercancel', hoch);
    h.addEventListener('wheel', rad, { passive: false });
    return () => {
      h.removeEventListener('pointerdown', runter);
      h.removeEventListener('pointermove', zieh);
      h.removeEventListener('pointerup', hoch);
      h.removeEventListener('pointercancel', hoch);
      h.removeEventListener('wheel', rad);
    };
  }, []);

  const taste = (ev: KeyboardEvent): void => {
    const d: Record<string, [number, number]> = { a: [30, 0], d: [-30, 0], w: [0, 24], s: [0, -24] };
    const r = d[ev.key];
    if (r) welt.current?.drehe(...r);
  };
  const stueck = e.fundstuecke.find((f) => f.tech === offen);
  // Das Standbild gehört zum ersten Schauplatz; danach bleibt der alte stehen, bis der nächste fertig ist
  const erstes = useRef(e.id);
  if (!bereit) erstes.current = e.id;
  return (
    <div ref={halter} className={cx('flint bildgrund', s.buehne)} onKeyDown={taste} style={zeitStil(e.id)}>
      <img
        className={s.standbild}
        src={standbildVon(erstes.current)}
        alt={ohne ? t.szene(e.titel) : ''}
        data-weg={bereit || undefined}
      />
      <canvas
        ref={canvas}
        role="img"
        aria-label={t.szene(e.titel)}
        aria-hidden={ohne || undefined}
        data-bereit={bereit || undefined}
      />
      {!bereit && !ohne && <Aufbau text={t.laedtSzene} />}
      {ohne && <p className={s.ohne}>{t.ohne3d}</p>}
      {!ohne &&
        e.fundstuecke
          .filter((f) => tech(f.tech))
          .map((f) => (
            <button
              key={e.id + f.tech}
              ref={(el) => {
                if (el) marken.current.set(f.tech, el);
                else marken.current.delete(f.tech);
              }}
              type="button"
              data-da="0"
              className={s.marke}
              aria-expanded={offen === f.tech}
              onClick={() => onOffen(offen === f.tech ? null : f.tech)}
            >
              <i aria-hidden="true" />
              <span>{tech(f.tech)!.name}</span>
            </button>
          ))}
      {stueck && tech(stueck.tech) && (
        <aside className={cx('kreide', s.fund)} aria-label={tech(stueck.tech)!.name}>
          <Bild id={stueck.tech} />
          <div>
            <h2>{trennbar(tech(stueck.tech)!.name)}</h2>
            <p className={s.fundzeit}>{datierung(tech(stueck.tech)!)}</p>
            <p className="lese">{stueck.text}</p>
            <p className={s.fundlinks}>
              <a href={href('archiv', stueck.tech)}>{t.eintrag}</a>
              <a href={href('baum', stueck.tech)}>{t.imBaum}</a>
            </p>
          </div>
          <SymbolKnopf klein name="schliessen" label={t.schliessen} onClick={() => onOffen(null)} />
        </aside>
      )}
    </div>
  );
}

function Erzaehlung({
  e,
  offen,
  onOffen,
}: {
  e: Epoch;
  offen: string | null;
  onOffen: (t: string | null) => void;
}) {
  const t = txt.use();
  const l = e.labor ? labor(e.labor) : undefined;
  return (
    <>
      {e.erzaehlung.map((p, n) => (
        <p key={n} className="lese">
          {p}
        </p>
      ))}
      <section>
        <h2>{t.fundstuecke}</h2>
        <ul className={s.stuecke}>
          {e.fundstuecke
            .filter((f) => tech(f.tech))
            .map((f) => (
              <li key={f.tech}>
                <button
                  type="button"
                  aria-pressed={offen === f.tech}
                  onClick={() => onOffen(offen === f.tech ? null : f.tech)}
                >
                  <Bild id={f.tech} />
                  <span>
                    <strong>{trennbar(tech(f.tech)!.name)}</strong>
                    <span className="lese">{f.text}</span>
                  </span>
                </button>
              </li>
            ))}
        </ul>
      </section>
      {l && (
        <KnopfVerweis art="haupt" icon="werkstatt" href={href('werkstatt', l.id)} className={s.versuch}>
          {l.titel}
        </KnopfVerweis>
      )}
      <section className={s.einwand}>
        <h2>{t.einwand}</h2>
        <p className="lese">{e.einwand}</p>
      </section>
      <section className={s.uhr}>
        <h2>{t.uhrTitel}</h2>
        <p className="lese">{t.uhr(uhrzeit(tageszeit(e.von)))}</p>
      </section>
      <p className={s.modell}>
        <strong>{t.modell}.</strong> {t.modellText}
      </p>
    </>
  );
}

/** Funde und Erfindungen, deren Datierung in den Zeitraum der Station fällt, möglichst weit gestreut */
export function gleichzeitig(l: readonly MapPoint[], von: number, bis: number, max = 14): MapPoint[] {
  const im = l.filter((p) => p.jahr >= von && p.jahr <= bis && tech(p.tech));
  const wert = (p: MapPoint): number =>
    tech(p.tech)!.gewicht * 2 + (p.art === 'erfindung' || p.art === 'entdeckung' ? 1 : 0);
  const wahl: MapPoint[] = [];
  const rest = [...im].sort((a, b) => wert(b) - wert(a));
  while (wahl.length < max && rest.length) {
    let best = 0,
      guete = -Infinity;
    rest.forEach((p, i) => {
      const [x, y] = punkt(p.lon, p.lat);
      const nah = Math.min(
        400,
        ...wahl.map((w) =>
          Math.hypot(...([punkt(w.lon, w.lat)[0] - x, punkt(w.lon, w.lat)[1] - y] as [number, number])),
        ),
      );
      const g = wert(p) * 14 + nah - (wahl.some((w) => w.tech === p.tech) ? 160 : 0);
      if (g > guete && nah > 13) {
        guete = g;
        best = i;
      }
    });
    if (guete === -Infinity) break;
    wahl.push(rest.splice(best, 1)[0]!);
  }
  return wahl.sort((a, b) => a.jahr - b.jahr);
}

function Zeitgleich({ e }: { e: Epoch }) {
  const t = txt.use();
  const { daten } = useLaden('punkte', ladePunkte);
  const l = useMemo(() => (daten ? gleichzeitig(daten, e.von, e.bis) : []), [daten, e]);
  const [wahl, setWahl] = useState<number | null>(null);
  const hier = punkt(e.lon, e.lat);
  const p = wahl === null ? null : l[wahl];
  return (
    <>
      <p className="lese">{e.zeitgleich}</p>
      <Weltkarte label={t.weltkarte}>
        <path
          d={`M${hier[0] - 13} ${hier[1]}h26M${hier[0]} ${hier[1] - 13}v26`}
          stroke="var(--fg)"
          strokeWidth={2}
        />
        {l.map((o, n) => {
          const [x, y] = punkt(o.lon, o.lat);
          return (
            <g
              key={n}
              className={cx(kartenStil.ort, s.punkt)}
              data-wahl={wahl === n || undefined}
              onClick={() => setWahl(n)}
            >
              <circle cx={x} cy={y} r={20} style={{ fill: 'transparent', stroke: 'none' }} />
              <circle cx={x} cy={y} r={wahl === n ? 11 : 8} />
            </g>
          );
        })}
      </Weltkarte>
      <div className={s.punkttext} role="status">
        {p ? (
          <>
            <strong>
              <a href={href('archiv', p.tech)}>{tech(p.tech)!.name}</a>
            </strong>{' '}
            {p.ort}, {jahrText(p.jahr)}
            <p className="lese">{p.text}</p>
          </>
        ) : (
          <p>{t.weltkarteHinweis}</p>
        )}
      </div>
      <ul className={s.punktliste}>
        {l.map((o, n) => (
          <li key={n}>
            <button type="button" aria-pressed={wahl === n} onClick={() => setWahl(wahl === n ? null : n)}>
              <strong>{tech(o.tech)!.name}</strong> <span>{o.ort}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Vergleich({ id }: { id: string }) {
  const { daten } = useLaden('extra', ladeExtra);
  const v = daten?.vergleiche.find((x) => x.id === id);
  return v ? <Vergleichstafel v={v} /> : null;
}
export function Vergleichstafel({ v }: { v: Comparison }) {
  const t = txt.use();
  return (
    <section className={s.vergleich}>
      <h2>{v.titel}</h2>
      <p className="lese">{v.frage}</p>
      <div className={s.paar}>
        {[v.a, v.b].map((x, n) => (
          <a
            key={n}
            href={href('archiv', x.tech)}
            className={tech(x.tech) ? 'zeit' : undefined}
            style={tech(x.tech) ? zeitStil(tech(x.tech)!.epoche) : undefined}
          >
            <Bild id={x.tech} />
            <strong>{trennbar(x.name)}</strong>
          </a>
        ))}
      </div>
      <dl>
        {v.zeilen.map((z) => (
          <div key={z.merkmal}>
            <dt>
              {z.merkmal}
              {z.skala === 'log' && <small> ({t.skala})</small>}
            </dt>
            {(['a', 'b'] as const).map((k) => (
              <dd key={k}>
                <span>{z[k]}</span>
                {z.wertA !== undefined && z.wertB !== undefined && (
                  <i style={{ width: `${balken(z.wertA, z.wertB, z.skala, k) * 100}%` }} aria-hidden="true" />
                )}
              </dd>
            ))}
          </div>
        ))}
      </dl>
      <p className="lese">{v.fazit}</p>
    </section>
  );
}
/** Balkenlänge 0…1; logarithmisch ab einer Zehnerpotenz unter dem kleineren Wert */
export function balken(a: number, b: number, skala: 'linear' | 'log' | undefined, k: 'a' | 'b'): number {
  const x = k === 'a' ? a : b,
    max = Math.max(a, b);
  if (max <= 0) return 0;
  if (skala !== 'log') return Math.max(0.004, x / max);
  const lo = Math.log10(Math.max(1e-12, Math.min(a, b))) - 1;
  return (Math.log10(Math.max(1e-12, x)) - lo) / (Math.log10(max) - lo);
}
