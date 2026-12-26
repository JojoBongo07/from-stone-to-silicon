import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  artName,
  epochen,
  epochenfarbe,
  kategorieName,
  ladePunkte,
  tech,
  useLaden,
  vokabular,
} from '../../content/data.ts';
import type { CategoryId, KindId } from '../../content/vocab.ts';
import { trennbar } from '../../content/trennung.ts';
import { href, navigate, useRoute, zahlAus } from '../../core/router.ts';
import { HEUTE, jahrText } from '../../core/time.ts';
import { rundeJahr, zeitskala } from '../../core/zeitskala.ts';
import { ruhe } from '../../app/umwelt.ts';
import { Artzeichen } from '../../karte/Zeichen.tsx';
import { Icon, Knopf, KnopfVerweis, Laedt, Segmente, SymbolKnopf, cx, zeitStil } from '../../ui/index.tsx';
import { TechWahl } from '../../ui/TechWahl.tsx';
import {
  Kartenbild,
  NACHLEUCHTEN,
  baueStationen,
  baueWeg,
  type Ansicht,
  type Station,
} from './kartenbild.ts';
import { Regionen } from './Regionen.tsx';
import { Zeitstreifen } from './Zeitstreifen.tsx';
import { txt } from './texte.ts';
import s from './karte.module.css';

const ARTEN: readonly KindId[] = [
  'erfindung',
  'entdeckung',
  'weiterentwicklung',
  'verbreitung',
  'skalierung',
];
const GEREIST = ['papier', 'zahl-null', 'ackerbau', 'kompass', 'buchdruck', 'eisen'];
/** Sekunden für die ganze Skala */
const DAUER = 80;

export default function Karte() {
  const t = txt.use(),
    route = useRoute();
  const { daten, fehler, nochmal } = useLaden('punkte', ladePunkte);
  const skala = useMemo(() => zeitskala(epochen().map((e) => e.von)), []);
  const stationen = useMemo(
    () =>
      daten
        ? baueStationen(
            daten,
            skala.lage,
            tech,
            (jahr) => epochenfarbe(epochen()[skala.epoche(skala.lage(jahr))]!.id).flint,
          )
        : [],
    [daten, skala],
  );
  const id = route.id && tech(route.id) ? route.id : null;
  const weg = useMemo(() => (id && stationen.length ? baueWeg(stationen, id) : null), [id, stationen]);
  const [lage, setLage] = useState(() => {
    const jahr = zahlAus(route.params.j);
    return jahr !== null ? skala.lage(jahr) : id ? 1 : skala.lage(1300);
  });
  const [laeuft, setLaeuft] = useState(false);
  const [arten, setArten] = useState<ReadonlySet<string>>(() => new Set(ARTEN));
  const [kategorie, setKategorie] = useState<CategoryId | null>(null);
  const [wahl, setWahl] = useState<number[]>([]);
  const regionen = route.params.ansicht === 'regionen' && !id;
  const erste = wahl[0] ?? null;

  // Neue Technik gewählt: alles zeigen, Tafel von vorn
  const davor = useRef(id),
    tafel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (davor.current === id) return;
    davor.current = id;
    tafel.current?.scrollTo(0, 0);
    setWahl([]);
    setLaeuft(false);
    if (id) setLage(1);
  }, [id]);

  // Auf dem Telefon steht die Auswahl sonst oberhalb der sichtbaren Liste
  useEffect(() => {
    if (wahl.length)
      tafel.current
        ?.querySelector('[data-fund]')
        ?.scrollIntoView({ block: 'nearest', behavior: ruhe() ? 'auto' : 'smooth' });
  }, [wahl]);

  const jetzt = useRef(lage);
  jetzt.current = lage;
  const merke = useCallback(() => {
    navigate(
      href('karte', id ?? undefined, {
        j: String(rundeJahr(skala.jahr(jetzt.current))),
        ansicht: regionen ? 'regionen' : undefined,
      }),
      { replace: true },
    );
  }, [id, regionen, skala]);

  useEffect(() => {
    if (!laeuft) return;
    let raf = 0,
      letzte = performance.now(),
      rest = 0;
    const schritt = (n: number): void => {
      rest += Math.min(0.1, (n - letzte) / 1000);
      letzte = n;
      // Bei reduzierter Bewegung in ruhigen Sprüngen
      const takt = ruhe() ? 1.6 : 0;
      if (rest > takt) {
        const x = Math.min(1, jetzt.current + rest / DAUER);
        rest = 0;
        jetzt.current = x;
        setLage(x);
        if (x >= 1) {
          setLaeuft(false);
          return;
        }
      }
      raf = requestAnimationFrame(schritt);
    };
    raf = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(raf);
  }, [laeuft]);
  const lauf = (): void => {
    if (laeuft) {
      setLaeuft(false);
      merke();
      return;
    }
    const start = weg?.orte[0] ? Math.max(0, weg.orte[0].l - 0.01) : 0;
    if (lage > 0.995 || (weg && lage >= (weg.orte.at(-1)?.l ?? 1))) setLage(start);
    setWahl([]);
    setLaeuft(true);
  };

  const an = useMemo<Ansicht>(
    () => ({ lage, arten, kategorie, wahl: erste, weg }),
    [lage, arten, kategorie, erste, weg],
  );
  const zeigt = useCallback(
    (p: Station) => arten.has(p.art) && (!kategorie || p.kategorie === kategorie),
    [arten, kategorie],
  );
  const j = Math.min(HEUTE, rundeJahr(skala.jahr(lage))),
    e = epochen()[skala.epoche(lage)]!;
  const waehle = useCallback((l: number[]) => setWahl(l), []);

  return (
    <div className={s.ansicht} data-weg={id || undefined}>
      <div className={cx('flint bildgrund', s.buehne)}>
        {regionen ? (
          <Regionen
            stationen={stationen}
            zeigt={zeigt}
            lage={lage}
            wahl={erste}
            onWahl={(i) => waehle([i])}
          />
        ) : (
          <Welt stationen={stationen} an={an} onWahl={waehle} />
        )}
        <div className={s.jahr} aria-hidden="true">
          <strong className="zahl">{jahrText(j)}</strong>
          <span>{e.name}</span>
        </div>
        {!daten && !fehler && <Laedt />}
        {!id && (
          <div className={s.legende} role="group" aria-label={t.arten}>
            {ARTEN.map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={arten.has(a)}
                title={vokabular().arten[a].text}
                onClick={() => setArten((v) => umschalten(v, a))}
              >
                <Artzeichen art={a} />
                {artName(a)}
              </button>
            ))}
            <label>
              <span className="sr">{t.kategorie}</span>
              <select
                value={kategorie ?? ''}
                onChange={(x) => setKategorie((x.target.value || null) as CategoryId | null)}
              >
                <option value="">{t.alleKategorien}</option>
                {(Object.keys(vokabular().kategorien) as CategoryId[]).map((k) => (
                  <option key={k} value={k}>
                    {kategorieName(k)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        <Zeitstreifen
          skala={skala}
          lage={lage}
          onLage={(x) => (setLaeuft(false), setLage(x))}
          onFertig={merke}
          laeuft={laeuft}
          onLauf={lauf}
          stationen={weg?.orte ?? stationen}
        />
      </div>

      <aside ref={tafel} className={cx('kreide', s.tafel)}>
        {fehler ? (
          <p role="alert">
            {t.fehler}{' '}
            <Knopf klein onClick={nochmal}>
              {t.nochmal}
            </Knopf>
          </p>
        ) : id ? (
          <Wegtafel
            id={id}
            orte={weg?.orte ?? []}
            boegen={!!weg?.boegen.length}
            wahl={erste}
            onWahl={(i) => waehle(erste === i ? [] : [i])}
            lage={lage}
          />
        ) : (
          <>
            <header className={s.kopf}>
              <h1>{t.titel}</h1>
              <Segmente
                label={t.ansicht}
                wert={regionen ? 'regionen' : 'welt'}
                onWahl={(v) =>
                  navigate(
                    href('karte', undefined, {
                      j: String(j),
                      ansicht: v === 'regionen' ? 'regionen' : undefined,
                    }),
                    { replace: true },
                  )
                }
                optionen={[
                  { wert: 'welt', name: t.welt },
                  { wert: 'regionen', name: t.regionen },
                ]}
              />
              <p className="lese">{regionen ? t.regionenText : t.einleitung}</p>
            </header>
            {wahl.length > 0 && (
              <section className={s.fund} data-fund aria-live="polite">
                <SymbolKnopf name="schliessen" label={t.schliessen} klein onClick={() => setWahl([])} />
                {wahl.length > 1 && <h2>{t.hier(wahl.length)}</h2>}
                {wahl.map((i) => (
                  <Fund key={i} p={stationen[i]!} skala={skala} kurz={wahl.length > 1} />
                ))}
              </section>
            )}
            <Gerade
              stationen={stationen}
              zeigt={zeigt}
              lage={lage}
              skala={skala}
              wahl={erste}
              onWahl={(i) => waehle(erste === i ? [] : [i])}
            />
            <section className={s.wegwahl}>
              <h2>{t.wegFeld}</h2>
              <TechWahl
                label={t.wegFeld}
                platzhalter={t.wegPlatz}
                leeren
                onWahl={(x) => x && navigate(href('karte', x))}
              />
              <p>
                {t.weitGereist}:{' '}
                {GEREIST.filter((x) => tech(x)).map((x, n) => (
                  <span key={x}>
                    {n > 0 && ', '}
                    <a href={href('karte', x)}>{tech(x)!.name}</a>
                  </span>
                ))}
              </p>
            </section>
            <footer className={s.hinweis}>
              <p>{t.legende}</p>
              <p>{t.luecken}</p>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

const umschalten = (v: ReadonlySet<string>, a: string): ReadonlySet<string> => {
  const n = new Set(v);
  if (n.has(a)) n.delete(a);
  else n.add(a);
  // Alles aus heißt: wieder alles
  return n.size ? n : new Set(ARTEN);
};

/** Karte mit Ziehen, Mausrad, Zwei-Finger-Zoom und Tasten */
function Welt({
  stationen,
  an,
  onWahl,
}: {
  stationen: Station[];
  an: Ansicht;
  onWahl: (l: number[]) => void;
}) {
  const t = txt.use();
  const canvas = useRef<HTMLCanvasElement>(null),
    bild = useRef<Kartenbild | null>(null);
  const [gross, setGross] = useState(false);
  const finger = useRef(new Map<number, [number, number]>()),
    weit = useRef(0);
  useEffect(() => {
    const c = canvas.current!,
      b = new Kartenbild(c, ruhe);
    bild.current = b;
    b.beiSchau = () => setGross(b.vergroessert);
    const messen = (): void => {
      const e = c.parentElement!,
        r = e.getBoundingClientRect(),
        hoch = (q: string): number =>
          (e.parentElement!.querySelector(q) as HTMLElement | null)?.offsetHeight ?? 0;
      b.ecken = [...e.parentElement!.querySelectorAll<HTMLElement>(`.${s.jahr}, .${s.zoom}`)];
      if (r.width > 0 && r.height > 0)
        b.masse(r.width, r.height, {
          oben: hoch(`.${s.jahr}`) * 0.72,
          unten: hoch(`.${s.legende}`) + hoch(`.${s.streifen}`),
        });
    };
    const o = new ResizeObserver(messen);
    o.observe(c.parentElement!);
    messen();
    const rad = (e: WheelEvent): void => {
      e.preventDefault();
      const r = c.getBoundingClientRect();
      b.zoome(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX - r.left, e.clientY - r.top);
    };
    c.addEventListener('wheel', rad, { passive: false });
    return () => {
      o.disconnect();
      c.removeEventListener('wheel', rad);
      b.entsorge();
      bild.current = null;
    };
  }, []);
  useEffect(() => bild.current?.setze(stationen), [stationen]);
  useEffect(() => bild.current?.zeige(an), [an, stationen]);
  const wegId = an.weg?.orte[0]?.tech;
  useEffect(() => {
    if (wegId) bild.current?.umfasse(an.weg!.orte);
    else bild.current?.einpassen();
    // Nur beim Wechsel der Technik, nicht bei jedem Zeitschritt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wegId]);
  useEffect(() => {
    if (an.wahl !== null && stationen[an.wahl]) bild.current?.hole(stationen[an.wahl]!);
  }, [an.wahl, stationen]);

  const ort = (e: PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const ab = (e: PointerEvent): void => {
    canvas.current!.setPointerCapture(e.pointerId);
    finger.current.set(e.pointerId, ort(e));
    if (finger.current.size === 1) weit.current = 0;
  };
  const zieh = (e: PointerEvent): void => {
    const b = bild.current,
      f = finger.current,
      p = ort(e),
      alt = f.get(e.pointerId);
    if (!b) return;
    if (!alt) {
      if (e.pointerType === 'mouse') {
        const i = b.treffer(p[0], p[1], 14)[0] ?? null;
        b.schwebe(i);
        canvas.current!.style.cursor = i === null ? 'grab' : 'pointer';
      }
      return;
    }
    weit.current += Math.hypot(p[0] - alt[0], p[1] - alt[1]);
    if (f.size === 1) {
      if (weit.current > 4) b.schiebe(p[0] - alt[0], p[1] - alt[1]);
    } else {
      const o = [...f].find(([k]) => k !== e.pointerId)![1],
        d0 = Math.hypot(alt[0] - o[0], alt[1] - o[1]),
        d1 = Math.hypot(p[0] - o[0], p[1] - o[1]);
      b.schiebe((p[0] - alt[0]) / 2, (p[1] - alt[1]) / 2);
      if (d0 > 8) b.zoome(d1 / d0, (p[0] + o[0]) / 2, (p[1] + o[1]) / 2);
    }
    f.set(e.pointerId, p);
  };
  const auf = (e: PointerEvent): void => {
    const f = finger.current,
      war = f.delete(e.pointerId),
      b = bild.current;
    if (!war || f.size || weit.current > 6 || !b || e.type === 'pointercancel') return;
    const p = ort(e),
      fern = e.pointerType === 'mouse' ? 14 : 26,
      l = b.treffer(p[0], p[1], fern);
    // Dicht beieinander liegende Funde zusammen zeigen
    onWahl(
      an.weg
        ? l.slice(0, 1)
        : l.length
          ? [
              l[0]!,
              ...b
                .treffer(p[0], p[1], fern)
                .slice(1)
                .filter(
                  (i) =>
                    Math.hypot(stationen[i]!.x - stationen[l[0]!]!.x, stationen[i]!.y - stationen[l[0]!]!.y) <
                      0.8 && an.lage - stationen[i]!.l < NACHLEUCHTEN,
                ),
            ]
          : [],
    );
  };
  const taste = (e: KeyboardEvent): void => {
    const b = bild.current,
      d = 70;
    if (!b) return;
    if (e.key === 'ArrowLeft') b.schiebe(d, 0);
    else if (e.key === 'ArrowRight') b.schiebe(-d, 0);
    else if (e.key === 'ArrowUp') b.schiebe(0, d);
    else if (e.key === 'ArrowDown') b.schiebe(0, -d);
    else if (e.key === '+' || e.key === '=') b.zoome(1.5, undefined, undefined, false);
    else if (e.key === '-') b.zoome(1 / 1.5, undefined, undefined, false);
    else if (e.key === '0') b.einpassen();
    else return;
    e.preventDefault();
  };
  return (
    <div className={s.welt}>
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label={t.kartenname}
        onPointerDown={ab}
        onPointerMove={zieh}
        onPointerUp={auf}
        onPointerCancel={auf}
        onPointerLeave={() => bild.current?.schwebe(null)}
        onDoubleClick={(e) => {
          const r = canvas.current!.getBoundingClientRect();
          bild.current?.zoome(2, e.clientX - r.left, e.clientY - r.top, false);
        }}
        onKeyDown={taste}
      />
      <div className={s.zoom}>
        <SymbolKnopf
          name="plus"
          label={t.naeher}
          onClick={() => bild.current?.zoome(1.7, undefined, undefined, false)}
        />
        <SymbolKnopf
          name="minus"
          label={t.weiter}
          onClick={() => bild.current?.zoome(1 / 1.7, undefined, undefined, false)}
          disabled={!gross}
        />
        <SymbolKnopf
          name="einpassen"
          label={t.einpassen}
          onClick={() => bild.current?.einpassen()}
          disabled={!gross}
        />
      </div>
    </div>
  );
}

function Fund({ p, skala, kurz }: { p: Station; skala: ReturnType<typeof zeitskala>; kurz?: boolean }) {
  const t = txt.use();
  return (
    <article className="zeit" style={zeitStil(epochen()[skala.epoche(p.l)]!.id)}>
      <h3>
        <a href={href('archiv', p.tech)}>{p.name}</a>
      </h3>
      <p className={s.angabe}>
        <Artzeichen art={p.art} /> {artName(p.art)}, {p.ort}, {jahrText(p.jahr)}
      </p>
      <p className="lese">{p.text}</p>
      {p.umstritten && <p className={s.leise}>{t.umstritten}</p>}
      {!kurz && (
        <a className={s.mehr} href={href('karte', p.tech)}>
          {t.wegZeigen}
        </a>
      )}
    </article>
  );
}

/** Liste der Orte, die gerade leuchten; zugleich der Weg für Tastatur und Vorleseprogramme */
function Gerade({
  stationen,
  zeigt,
  lage,
  skala,
  wahl,
  onWahl,
}: {
  stationen: readonly Station[];
  zeigt: (p: Station) => boolean;
  lage: number;
  skala: ReturnType<typeof zeitskala>;
  wahl: number | null;
  onWahl: (i: number) => void;
}) {
  const t = txt.use(),
    ruhig = useDeferredValue(lage);
  const l = useMemo(
    () => stationen.filter((p) => p.l <= ruhig + 1e-9 && ruhig - p.l < NACHLEUCHTEN && zeigt(p)).reverse(),
    [stationen, ruhig, zeigt],
  );
  return (
    <section className={s.gerade}>
      <h2>{t.inDieserZeit(l.length)}</h2>
      <ol>
        {l.map((p) => (
          <li key={p.i} className="zeit" style={zeitStil(epochen()[skala.epoche(p.l)]!.id)}>
            <button type="button" aria-pressed={wahl === p.i} onClick={() => onWahl(p.i)}>
              <Artzeichen art={p.art} />
              <span>
                <strong>{p.name}</strong> {p.ort}
              </span>
              <small className="zahl">{jahrText(p.jahr)}</small>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Eine Technik und ihre Orte in zeitlicher Folge */
function Wegtafel({
  id,
  orte,
  boegen,
  wahl,
  onWahl,
  lage,
}: {
  id: string;
  orte: Station[];
  boegen: boolean;
  wahl: number | null;
  onWahl: (i: number) => void;
  lage: number;
}) {
  const t = txt.use(),
    e = tech(id)!;
  return (
    <>
      <header className={cx('zeit', s.kopf)} style={zeitStil(e.epoche)}>
        <a href={href('karte')} className={s.zurueck}>
          <Icon name="zurueck" size={18} /> {t.alleOrte}
        </a>
        <h1>{trennbar(e.name)}</h1>
        <p className="lese">{e.kurz}</p>
        <div className={s.knoepfe}>
          <KnopfVerweis href={href('archiv', id)} icon="archiv" klein>
            {t.eintrag}
          </KnopfVerweis>
          <KnopfVerweis href={href('baum', id)} icon="baum" art="still" klein>
            {t.imBaum}
          </KnopfVerweis>
        </div>
      </header>
      {orte.length === 0 ? (
        <p>{t.ohneOrt}</p>
      ) : (
        <section>
          <h2>{t.wegOrte(orte.length)}</h2>
          <ol className={s.stationen}>
            {orte.map((p, n) => (
              <li key={p.i} data-kommt={p.l > lage + 1e-9 || undefined}>
                <button
                  type="button"
                  aria-pressed={wahl === p.i}
                  onClick={() => onWahl(p.i)}
                  style={{ '--farbe': p.farbe } as never}
                >
                  <i className="zahl">{n + 1}</i>
                  <span>
                    <strong>{p.ort}</strong>
                    <small>
                      {jahrText(p.jahr)}, {artName(p.art)}
                    </small>
                  </span>
                </button>
                <p className="lese">{p.text}</p>
                {p.umstritten && <p className={s.leise}>{t.umstritten}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <footer className={s.hinweis}>
        {boegen ? <p>{t.boegen}</p> : orte.length > 1 && <p>{t.ohneBoegen}</p>}
      </footer>
    </>
  );
}
