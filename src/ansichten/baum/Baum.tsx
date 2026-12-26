import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { alleTech, epochen, graph, ladeExtra, tech, useLaden, vokabular } from '../../content/data.ts';
import type { Edge, Path } from '../../content/types.ts';
import { GESTAPELT, useMedien, useRuhe } from '../../app/umwelt.ts';
import { OHNE, filterAus, filterParams, filtere, istLeer, type Filter } from '../../core/filter.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href, navigate, useRoute } from '../../core/router.ts';
import { ladeSuchraum } from '../../core/suchraum.ts';
import { datierung } from '../../core/time.ts';
import { LINK_TYPES } from '../../content/vocab.ts';
import { Artenwahl, Epochenwahl, Kategorienwahl, Regionenwahl } from '../../ui/Filterleiste.tsx';
import { TechWahl } from '../../ui/TechWahl.tsx';
import { Icon, Knopf, KnopfVerweis, SymbolKnopf, Zeitmarke, cx, zeitStil } from '../../ui/index.tsx';
import { Bild } from '../archiv/Bestand.tsx';
import { ordne } from './anordnung.ts';
import { BAHNNAME, Baumbild, RAND_OBEN } from './zeichnung.ts';
import { txt } from './texte.ts';
import { Kantenbild } from './Kantenbild.tsx';
import s from './baum.module.css';

type Tafel = 'filter' | 'pfade' | 'weg' | null;
type Zug = 'vor' | 'nach' | null;

const BEISPIELE: [string, string][] = [
  ['feuernutzung', 'gps'],
  ['weben', 'computer'],
  ['webstuhl', 'computer'],
  ['faustkeil', 'smartphone'],
  ['ackerbau', 'container'],
];

export default function Baum() {
  const t = txt.use();
  const { id: roh, params } = useRoute();
  const aktiv = roh && tech(roh) ? roh : null;
  const filter = useMemo(() => filterAus(params), [params]);
  const zug: Zug = params.zug === 'vor' || params.zug === 'nach' ? params.zug : null;
  const pfadId = params.pfad;
  const von = params.von && tech(params.von) ? params.von : null;
  const bis = params.bis && tech(params.bis) ? params.bis : null;
  const wegAn = 'von' in params || 'bis' in params;
  const [tafel, setTafel] = useState<Tafel>(null);
  const [legende, setLegende] = useState(false);
  const [kante, setKante] = useState<Edge | null>(null);
  const [, woerterDa] = useState(false);
  const { daten: extra } = useLaden('extra', ladeExtra);
  const gestapelt = useMedien(GESTAPELT);
  const ruhig = useRuhe();
  const gelesen = useFeldbuch((z) => z.gelesen);

  const leinwand = useRef<HTMLCanvasElement>(null);
  const halter = useRef<HTMLDivElement>(null);
  const leiste = useRef<HTMLDivElement>(null);
  const uebersicht = useRef<HTMLCanvasElement>(null);
  const zettel = useRef<HTMLDivElement>(null);
  const bild = useRef<Baumbild | null>(null);
  const g = graph();
  const lage = useMemo(
    () =>
      ordne(
        alleTech(),
        g.edges,
        epochen().map((e) => e.id),
      ),
    [g],
  );

  const pfad: Path | null = pfadId ? (extra?.pfade.find((p) => p.id === pfadId) ?? null) : null;
  const weg = useMemo(() => (von && bis ? g.connect(von, bis) : null), [g, von, bis]);

  useEffect(() => {
    ladeSuchraum().then(
      () => woerterDa(true),
      () => undefined,
    );
  }, []);

  /** Welche Knoten und Kanten in voller Stärke erscheinen */
  const auswahl = useMemo(() => {
    if (pfad) {
      const ids = pfad.schritte.map((x) => x.tech).filter((x) => tech(x));
      return { menge: new Set(ids), kanten: null, pfad: ids };
    }
    if (weg)
      return {
        menge: new Set([weg.schritte[0]!.von, ...weg.schritte.map((x) => x.nach)]),
        kanten: new Set(weg.schritte.map((x) => x.kante)),
        pfad: null,
      };
    let menge: Set<string> | null = istLeer(filter) ? null : new Set(filtere(filter).map((x) => x.id));
    if (aktiv && zug) {
      const linie = new Set([aktiv, ...(zug === 'vor' ? g.ancestors(aktiv) : g.descendants(aktiv)).keys()]);
      menge = menge ? new Set([...linie].filter((x) => menge!.has(x) || x === aktiv)) : linie;
      return { menge, kanten: new Set(g.edgesWithin(menge)), pfad: null };
    }
    return { menge, kanten: null, pfad: null };
  }, [pfad, weg, filter, aktiv, zug, g]);

  /* ---- Adresse ---- */
  const gehe = useCallback(
    (id: string | null, mehr: Record<string, string | undefined> = {}, ersetze = false) => {
      setKante(null);
      navigate(href('baum', id ?? undefined, { ...filterParams(filter), ...mehr }), { replace: ersetze });
    },
    [filter],
  );
  const setzeFilter = (f: Filter): void =>
    navigate(href('baum', aktiv ?? undefined, filterParams(f)), { replace: true });

  /* ---- Platz, den Tafeln verdecken ---- */
  const offen = !!(aktiv || pfadId || wegAn || tafel);
  const seite = offen && !gestapelt ? Math.min(400, Math.round(window.innerWidth * 0.48)) : 0;
  const unten = offen && gestapelt ? Math.round(window.innerHeight * 0.42) : 0;

  /* ---- Leinwand ---- */
  useEffect(() => {
    const c = leinwand.current!;
    const b = new Baumbild(c);
    bild.current = b;
    b.setze(lage, alleTech(), g.edges);
    // Das Element festhalten: Beim Verlassen der Ansicht kann der Beobachter noch einmal melden
    const h = halter.current!,
      l = leiste.current!;
    const mass = (): void => {
      const r = h.getBoundingClientRect();
      b.leisteUnten = l.getBoundingClientRect().bottom - r.top;
      if (r.width && r.height) b.groesse(r.width, r.height);
    };
    mass();
    // Anfang: hochkant füllt der Baum die Höhe unter der Werkzeugleiste, quer die ganze Breite
    if (b.b < 700) {
      const oben = 58,
        k = (b.h - RAND_OBEN - oben) / lage.hoehe;
      b.setzeSicht({ k, x: -(BAHNNAME - 24) / k, y: -oben / k });
    } else b.zeigeAlles(0, 0, true);
    const ro = new ResizeObserver(mass);
    ro.observe(h);
    ro.observe(l);
    return () => {
      ro.disconnect();
      b.gibFrei();
      bild.current = null;
    };
  }, [lage, g]);

  const erst = useRef(true);
  useEffect(() => {
    const b = bild.current;
    if (!b) return;
    b.hebe({ aktiv, ...auswahl, gelesen });
    const sofort = ruhig || erst.current;
    if (aktiv && !zug) {
      const p = b.bildschirm(aktiv)!;
      const naheSicht = b.sicht.k >= 0.6;
      const frei =
        p.x > 30 && p.y > RAND_OBEN + 20 && p.x + p.b < b.b - seite - 30 && p.y + p.h < b.h - unten - 30;
      if (!frei || !naheSicht) {
        const n = b.sicht.k >= 0.6 ? b.sicht.k : 0.85;
        const k = lage.nach.get(aktiv)!;
        b.fliege(
          { k: n, x: k.x + 98 - (b.b - seite) / 2 / n, y: k.y + 27 - (b.h - RAND_OBEN - unten) / 2 / n },
          sofort,
        );
      }
    } else if (auswahl.menge && (zug || pfad || weg)) b.fliege(b.rahmen(auswahl.menge, seite, unten), sofort);
    else if (b.ganz) b.zeigeAlles(seite, unten, sofort);
    else if (auswahl.menge?.size) {
      // Gefilterte Einträge außerhalb des Bildes: zum ersten schwenken, ohne den Maßstab zu ändern
      const orte = [...auswahl.menge].map((id) => b.bildschirm(id)!),
        k = b.sicht.k;
      if (
        !orte.some(
          (p) => p.x > BAHNNAME && p.x + p.b < b.b - seite && p.y > RAND_OBEN && p.y + p.h < b.h - unten,
        )
      ) {
        const p = orte.reduce((a, q) => (q.x < a.x ? q : a)),
          frei = b.h - RAND_OBEN - unten;
        b.fliege(
          {
            k,
            x: b.sicht.x + (p.x - Math.max(BAHNNAME + 12, (b.b - seite) * 0.42)) / k,
            y: lage.hoehe * k <= frei + 1 ? b.sicht.y : b.sicht.y + (p.y - RAND_OBEN - frei / 2) / k,
          },
          sofort,
        );
      }
    }
    erst.current = false;
    // `gelesen` ändert nur die Zeichnung
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktiv, auswahl, lage, seite, unten, ruhig]);

  // Übersicht: alle Knoten als Punkte und der Rahmen der Sicht
  useEffect(() => {
    const b = bild.current,
      c = uebersicht.current;
    if (!b || !c) return;
    const x = c.getContext('2d')!;
    const mx = c.width / lage.breite,
      my = c.height / lage.hoehe;
    const grund = document.createElement('canvas');
    grund.width = c.width;
    grund.height = c.height;
    const gx = grund.getContext('2d')!;
    const farbe = getComputedStyle(document.documentElement).getPropertyValue('--rinde') || '#9aa6a3';
    for (const n of lage.knoten) {
      gx.globalAlpha = !auswahl.menge ? 0.8 : auswahl.menge.has(n.id) ? 1 : 0.18;
      gx.fillStyle = farbe;
      const d = n.gewicht + 1;
      gx.fillRect(n.x * mx, n.y * my, d * 1.6, d);
    }
    const male = (): void => {
      x.clearRect(0, 0, c.width, c.height);
      x.drawImage(grund, 0, 0);
      x.strokeStyle = '#ffffff';
      x.lineWidth = 2;
      const w = b.b / b.sicht.k,
        h = (b.h - RAND_OBEN) / b.sicht.k,
        luft = 100;
      x.strokeRect(b.sicht.x * mx, b.sicht.y * my, w * mx, h * my);
      // Steht der ganze Baum im Bild, sagt die kleine Karte nichts Neues und verdeckt nur Namen
      c.toggleAttribute(
        'data-ganz',
        b.sicht.x < luft &&
          b.sicht.y < luft &&
          b.sicht.x + w > lage.breite - luft &&
          b.sicht.y + h > lage.hoehe - luft,
      );
      if (zettel.current && kanteRef.current) {
        const p = b.kantenmitte(kanteRef.current);
        if (p)
          zettel.current.style.translate = `${Math.max(12, Math.min(b.b - 320, p[0] - 150))}px ${Math.max(RAND_OBEN + 8, Math.min(b.h - 160, p[1] + 14))}px`;
      }
    };
    b.nachBild = male;
    male();
    return () => {
      b.nachBild = null;
    };
  }, [lage, auswahl]);
  const kanteRef = useRef<Edge | null>(null);
  kanteRef.current = kante;
  useEffect(() => bild.current?.anstoss(), [kante]);

  useZeiger(leinwand, bild, {
    knoten: (id) => gehe(id),
    kante: (e) => setKante(e),
    leer: () => {
      setKante(null);
      if (aktiv) gehe(null, {}, false);
    },
  });

  /* ---- Tastatur ---- */
  const taste = (e: KeyboardEvent): void => {
    const b = bild.current;
    if (!b) return;
    const s1 = b.sicht;
    const schieb = (dx: number, dy: number): void =>
      b.setzeSicht({ ...s1, x: s1.x + (dx * b.b) / 6 / s1.k, y: s1.y + (dy * b.h) / 6 / s1.k });
    const richtung = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (richtung) {
      e.preventDefault();
      if (!aktiv || e.shiftKey) return schieb(richtung[0]!, richtung[1]!);
      gehe(nachbar(aktiv, e.key));
    } else if (e.key === '+' || e.key === '=') b.zoome(1.3);
    else if (e.key === '-') b.zoome(1 / 1.3);
    else if (e.key === '0') b.zeigeAlles(seite, unten, ruhig);
    else if (e.key === 'Enter' && aktiv) navigate(href('archiv', aktiv));
    else if (e.key === 'Escape') {
      if (kante) setKante(null);
      else if (aktiv || pfadId || wegAn) gehe(null);
    }
  };
  /** links: jüngste Voraussetzung, rechts: nächste Folge, auf/ab: Nachbar in der Bahn */
  const nachbar = (id: string, k: string): string => {
    const zeit = (x: string): number => tech(x)!.jahr;
    if (k === 'ArrowLeft')
      return [...g.incoming(id)].map((e) => e.a).sort((a, b) => zeit(b) - zeit(a))[0] ?? id;
    if (k === 'ArrowRight')
      return [...g.outgoing(id)].map((e) => e.b).sort((a, b) => zeit(a) - zeit(b))[0] ?? id;
    const n = lage.nach.get(id)!;
    const l = lage.knoten.filter((q) => (k === 'ArrowUp' ? q.y < n.y : q.y > n.y));
    return (
      l.sort((a, b) => Math.hypot(a.x - n.x, (a.y - n.y) * 1.6) - Math.hypot(b.x - n.x, (b.y - n.y) * 1.6))[0]
        ?.id ?? id
    );
  };

  const zoom = (f: number) => (): void => {
    const b = bild.current!;
    const m = b.sicht;
    const n = m.k * f,
      bx = (b.b - seite) / 2,
      by = (b.h - RAND_OBEN - unten) / 2;
    b.fliege({ k: n, x: m.x + bx / m.k - bx / n, y: m.y + by / m.k - by / n }, ruhig);
  };
  const oeffne = (x: Tafel): void => {
    if (x === 'weg') {
      setTafel(null);
      gehe(null, { von: aktiv ?? '', bis: '' });
    } else {
      if (wegAn || pfadId) gehe(null);
      setTafel(tafel === x ? null : x);
    }
  };
  const vt = vokabular();
  const zahlAuswahl = auswahl.menge?.size ?? 0;

  return (
    <div className={cx('flint', s.baum)}>
      <h1 className="nur-vorlesen">{t.titel}</h1>
      <div ref={halter} className={s.flaeche}>
        <canvas
          ref={leinwand}
          tabIndex={0}
          role="application"
          aria-label={`${t.titel}. ${t.beschreibung(alleTech().length, g.edges.length)}`}
          aria-describedby="baum-tasten"
          onKeyDown={taste}
        />
        <p id="baum-tasten" className="nur-vorlesen">
          {t.tasten}
        </p>
        <p className="nur-vorlesen" role="status">
          {aktiv &&
            t.aktivAnsage(
              tech(aktiv)!.name,
              datierung(tech(aktiv)!),
              g.incoming(aktiv).length,
              g.outgoing(aktiv).length,
            )}
        </p>
        {kante && (
          <div
            ref={zettel}
            className={cx('kreide', s.zettel)}
            role="dialog"
            aria-label={vt.beziehungen[kante.typ].name}
          >
            <p className={s.zettelKopf}>
              <button type="button" onClick={() => gehe(kante.a)}>
                {tech(kante.a)!.name}
              </button>
              <Kantenbild typ={kante.typ} farbe={kante.a} />
              <button type="button" onClick={() => gehe(kante.b)}>
                {tech(kante.b)!.name}
              </button>
              <SymbolKnopf klein name="schliessen" label={t.schliessen} onClick={() => setKante(null)} />
            </p>
            <p className="lese">{kante.text}</p>
            <small>{vt.beziehungen[kante.typ].name}</small>
          </div>
        )}
      </div>

      <div ref={leiste} className={s.leiste}>
        <TechWahl
          label={t.sucheLabel}
          platzhalter={t.suche}
          leeren
          onWahl={(id) => id && gehe(id)}
          className={s.suche}
        />
        <Knopf
          klein
          icon="filter"
          aria-expanded={tafel === 'filter'}
          aria-label={t.filter}
          onClick={() => oeffne('filter')}
        >
          <span>{t.filter}</span>
        </Knopf>
        <Knopf
          klein
          icon="reise"
          aria-expanded={tafel === 'pfade' || !!pfadId}
          aria-label={t.pfade}
          onClick={() => oeffne('pfade')}
        >
          <span>{t.pfade}</span>
        </Knopf>
        <Knopf klein icon="verbindung" aria-expanded={wegAn} aria-label={t.weg} onClick={() => oeffne('weg')}>
          <span>{t.weg}</span>
        </Knopf>
        {!istLeer(filter) && !tafel && !aktiv && !pfadId && !wegAn && (
          <p className={cx('kreide', s.filterstand)}>
            <span role="status">{zahlAuswahl ? t.treffer(zahlAuswahl) : t.keinTreffer}</span>
            <SymbolKnopf klein name="schliessen" label={t.aufheben} onClick={() => setzeFilter(OHNE)} />
          </p>
        )}
      </div>

      <div className={s.steuerung} data-verdeckt={unten > 0 || undefined}>
        <canvas
          ref={uebersicht}
          className={s.uebersicht}
          width={440}
          height={150}
          aria-hidden="true"
          onPointerDown={(e) => {
            const b = bild.current!;
            const r = e.currentTarget.getBoundingClientRect();
            const setze = (x: number, y: number): void =>
              b.setzeSicht({
                ...b.sicht,
                x: ((x - r.left) / r.width) * lage.breite - b.b / 2 / b.sicht.k,
                y: ((y - r.top) / r.height) * lage.hoehe - b.h / 2 / b.sicht.k,
              });
            setze(e.clientX, e.clientY);
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.onpointermove = (m) => setze(m.clientX, m.clientY);
            e.currentTarget.onpointerup = (m) =>
              ((m.currentTarget as HTMLCanvasElement).onpointermove = null);
          }}
        />
        <div className={s.knoepfe}>
          <SymbolKnopf name="minus" label={t.ferner} onClick={zoom(1 / 1.6)} />
          <SymbolKnopf name="plus" label={t.naeher} onClick={zoom(1.6)} />
          <SymbolKnopf
            name="einpassen"
            label={t.alles}
            onClick={() => bild.current!.zeigeAlles(seite, unten, ruhig)}
          />
          <SymbolKnopf
            name="info"
            label={t.legende}
            aria-expanded={legende}
            onClick={() => setLegende(!legende)}
          />
        </div>
        {legende && (
          <dl className={cx('kreide', s.legende)}>
            {LINK_TYPES.map((k) => (
              <div key={k}>
                <dt>
                  <Kantenbild typ={k} /> {vt.beziehungen[k].name}
                </dt>
                <dd>{vt.beziehungen[k].text}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {tafel === 'filter' && !aktiv && !pfadId && !wegAn && (
        <Tafelrahmen titel={t.filter} onZu={() => setTafel(null)}>
          <p role="status">
            {istLeer(filter)
              ? t.beschreibung(alleTech().length, g.edges.length)
              : zahlAuswahl
                ? t.treffer(zahlAuswahl)
                : t.keinTreffer}
          </p>
          <Epochenwahl filter={filter} onFilter={setzeFilter} />
          <Kategorienwahl filter={filter} onFilter={setzeFilter} beschriftet />
          <div className={s.paar}>
            <Regionenwahl filter={filter} onFilter={setzeFilter} />
            <Artenwahl filter={filter} onFilter={setzeFilter} />
          </div>
          {!istLeer(filter) && (
            <div>
              <Knopf klein icon="schliessen" onClick={() => setzeFilter(OHNE)}>
                {t.aufheben}
              </Knopf>
            </div>
          )}
        </Tafelrahmen>
      )}
      {tafel === 'pfade' && !aktiv && !pfadId && !wegAn && (
        <Tafelrahmen titel={t.pfadTitel} onZu={() => setTafel(null)}>
          <p className="lese">{t.pfadHinweis}</p>
          <ul className={s.pfade}>
            {extra?.pfade.map((p) => (
              <li key={p.id}>
                <a href={href('baum', undefined, { pfad: p.id })}>
                  <strong>{p.titel}</strong>
                  <span>{p.frage}</span>
                  <Pfadband pfad={p} />
                </a>
              </li>
            ))}
          </ul>
        </Tafelrahmen>
      )}
      {pfad && (
        <Pfadtafel
          pfad={pfad}
          aktiv={params.s}
          bild={bild}
          seite={seite}
          unten={unten}
          ruhig={ruhig}
          onZu={() => gehe(null)}
        />
      )}
      {wegAn && (
        <Tafelrahmen titel={t.wegTitel} onZu={() => gehe(null)}>
          <p className="lese">{t.wegHinweis}</p>
          <div className={s.wegwahl}>
            <TechWahl
              label={t.von}
              platzhalter={t.von}
              wert={von}
              onWahl={(x) => gehe(null, { von: x ?? '', bis: bis ?? '' }, true)}
              autoFocus={!von}
            />
            <SymbolKnopf
              name="neustart"
              label={t.tauschen}
              disabled={!von || !bis}
              onClick={() => gehe(null, { von: bis!, bis: von! }, true)}
            />
            <TechWahl
              label={t.bis}
              platzhalter={t.bis}
              wert={bis}
              onWahl={(x) => gehe(null, { von: von ?? '', bis: x ?? '' }, true)}
            />
          </div>
          {!von && !bis && (
            <div className={s.beispiele}>
              <p>{t.wegBeispiele}</p>
              <ul>
                {BEISPIELE.filter(([a, b]) => tech(a) && tech(b)).map(([a, b]) => (
                  <li key={a + b}>
                    <a href={href('baum', undefined, { von: a, bis: b })}>
                      {tech(a)!.name} – {tech(b)!.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {von && bis && von !== bis && !weg && <p>{t.keinWeg}</p>}
          {weg && (
            <>
              <p role="status">
                {weg.gerichtet ? t.wegGerichtet(weg.schritte.length) : t.wegGemischt(weg.schritte.length)}
              </p>
              <ol className={s.weg}>
                <Wegpunkt id={weg.schritte[0]!.von} />
                {weg.schritte.map((x) => (
                  <Wegpunkt key={x.nach} id={x.nach} kante={x.kante} rueckwaerts={!x.vorwaerts} />
                ))}
              </ol>
            </>
          )}
        </Tafelrahmen>
      )}
      {aktiv && !pfadId && !wegAn && (
        <Knotentafel
          id={aktiv}
          zug={zug}
          onZug={(z) => gehe(aktiv, { zug: z ?? undefined }, true)}
          onZu={() => gehe(null)}
          onGehe={(x) => gehe(x)}
        />
      )}
    </div>
  );
}

function Tafelrahmen({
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
    <section className={cx('kreide', s.tafel)} aria-label={titel}>
      <header>
        {kopf ?? <h2>{titel}</h2>}
        <SymbolKnopf name="schliessen" label={t.schliessen} onClick={onZu} />
      </header>
      <div className={s.inhalt}>{children}</div>
    </section>
  );
}

function Knotentafel({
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
                  <strong>{tech(o)!.name}</strong>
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
            <h2>{e.name}</h2>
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

function Pfadband({ pfad }: { pfad: Path }) {
  return (
    <span className={s.pfadband} aria-hidden="true">
      {pfad.schritte.map(
        (x) => tech(x.tech) && <i key={x.tech} className="zeit" style={zeitStil(tech(x.tech)!.epoche)} />,
      )}
    </span>
  );
}

function Pfadtafel({
  pfad,
  aktiv,
  bild,
  seite,
  unten,
  ruhig,
  onZu,
}: {
  pfad: Path;
  aktiv?: string;
  bild: { current: Baumbild | null };
  seite: number;
  unten: number;
  ruhig: boolean;
  onZu: () => void;
}) {
  const t = txt.use();
  const schritte = pfad.schritte.filter((x) => tech(x.tech));
  const i = aktiv === undefined ? -1 : Math.max(-1, Math.min(schritte.length - 1, Number(aktiv)));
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
              <strong>{tech(x.tech)!.name}</strong>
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
        <KnopfVerweis klein art="still" icon="zurueck" href="#/baum">
          {t.zurueckPfade}
        </KnopfVerweis>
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

function Wegpunkt({ id, kante, rueckwaerts }: { id: string; kante?: Edge; rueckwaerts?: boolean }) {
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
        <strong>{tech(id)!.name}</strong> <small>{datierung(tech(id)!)}</small>
      </a>
    </li>
  );
}

/** Ziehen, Zoomen und Antippen auf der Leinwand */
function useZeiger(
  ref: { current: HTMLCanvasElement | null },
  bild: { current: Baumbild | null },
  ziel: { knoten: (id: string) => void; kante: (e: Edge) => void; leer: () => void },
): void {
  const z = useRef(ziel);
  z.current = ziel;
  useEffect(() => {
    const c = ref.current!;
    const finger = new Map<number, [number, number]>();
    let weg = 0,
      vx = 0,
      vy = 0,
      zuletzt = 0,
      raf = 0;
    const ort = (e: PointerEvent | WheelEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const runter = (e: PointerEvent): void => {
      if (e.pointerType === 'mouse' && e.button > 1) return;
      cancelAnimationFrame(raf);
      c.setPointerCapture(e.pointerId);
      if (!finger.size) weg = 0;
      finger.set(e.pointerId, ort(e));
      vx = vy = 0;
      zuletzt = e.timeStamp;
    };
    const zieh = (e: PointerEvent): void => {
      const b = bild.current;
      if (!b) return;
      const p = ort(e);
      const alt = finger.get(e.pointerId);
      if (!alt) {
        if (e.pointerType !== 'mouse') return;
        const k = b.knotenBei(...p);
        const q = k ? null : b.sicht.k > 0.13 ? b.kanteBei(...p) : null;
        b.schwebe(k, q);
        c.style.cursor = k || q ? 'pointer' : 'grab';
        return;
      }
      const dx = p[0] - alt[0],
        dy = p[1] - alt[1];
      weg += Math.hypot(dx, dy);
      if (finger.size === 2) {
        const [o] = [...finger].filter(([i]) => i !== e.pointerId).map(([, q]) => q);
        const d0 = Math.hypot(alt[0] - o![0], alt[1] - o![1]),
          d1 = Math.hypot(p[0] - o![0], p[1] - o![1]);
        const mx = (p[0] + o![0]) / 2,
          my = (p[1] + o![1]) / 2;
        finger.set(e.pointerId, p);
        if (d0 > 8) b.zoome(d1 / d0, mx, my);
        b.setzeSicht({ ...b.sicht, x: b.sicht.x - dx / 2 / b.sicht.k, y: b.sicht.y - dy / 2 / b.sicht.k });
        return;
      }
      finger.set(e.pointerId, p);
      if (weg < 5) return;
      c.style.cursor = 'grabbing';
      const dt = Math.max(1, e.timeStamp - zuletzt);
      zuletzt = e.timeStamp;
      vx = vx * 0.6 + (dx / dt) * 0.4;
      vy = vy * 0.6 + (dy / dt) * 0.4;
      b.setzeSicht({ ...b.sicht, x: b.sicht.x - dx / b.sicht.k, y: b.sicht.y - dy / b.sicht.k });
    };
    const hoch = (e: PointerEvent): void => {
      const b = bild.current;
      const da = finger.delete(e.pointerId);
      if (!b || !da || finger.size) return;
      c.style.cursor = '';
      if (e.type === 'pointercancel') return;
      if (weg < 6) {
        const p = ort(e);
        const k = b.knotenBei(...p);
        if (k) return z.current.knoten(k);
        const q = b.kanteBei(...p);
        return q ? z.current.kante(q) : z.current.leer();
      }
      // Ausrollen
      if (e.timeStamp - zuletzt < 60 && Math.hypot(vx, vy) > 0.15) {
        let t0 = performance.now();
        const roll = (t: number): void => {
          const dt = Math.min(40, t - t0);
          t0 = t;
          vx *= Math.exp(-dt / 220);
          vy *= Math.exp(-dt / 220);
          b.setzeSicht({
            ...b.sicht,
            x: b.sicht.x - (vx * dt) / b.sicht.k,
            y: b.sicht.y - (vy * dt) / b.sicht.k,
          });
          if (Math.hypot(vx, vy) > 0.02) raf = requestAnimationFrame(roll);
        };
        raf = requestAnimationFrame(roll);
      }
    };
    const rad = (e: WheelEvent): void => {
      const b = bild.current;
      if (!b) return;
      e.preventDefault();
      cancelAnimationFrame(raf);
      const stufig = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 60);
      if (e.ctrlKey || stufig) {
        const d = e.deltaMode ? e.deltaY * 30 : e.deltaY;
        b.zoome(Math.exp(-d * (e.ctrlKey && !stufig ? 0.012 : 0.0017)), ...ort(e));
      } else
        b.setzeSicht({
          ...b.sicht,
          x: b.sicht.x + e.deltaX / b.sicht.k,
          y: b.sicht.y + e.deltaY / b.sicht.k,
        });
    };
    const doppelt = (e: MouseEvent): void => bild.current?.zoome(1.8, ...ort(e as unknown as WheelEvent));
    const raus = (): void => void bild.current?.schwebe(null, null);
    c.addEventListener('pointerdown', runter);
    c.addEventListener('pointermove', zieh);
    c.addEventListener('pointerup', hoch);
    c.addEventListener('pointercancel', hoch);
    c.addEventListener('pointerleave', raus);
    c.addEventListener('wheel', rad, { passive: false });
    c.addEventListener('dblclick', doppelt);
    return () => {
      cancelAnimationFrame(raf);
      c.removeEventListener('pointerdown', runter);
      c.removeEventListener('pointermove', zieh);
      c.removeEventListener('pointerup', hoch);
      c.removeEventListener('pointercancel', hoch);
      c.removeEventListener('pointerleave', raus);
      c.removeEventListener('wheel', rad);
      c.removeEventListener('dblclick', doppelt);
    };
  }, [ref, bild]);
}
