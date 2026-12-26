import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { alleTech, epochen, graph, ladeExtra, tech, useLaden, vokabular } from '../../content/data.ts';
import type { Edge, Path } from '../../content/types.ts';
import { GESTAPELT, useMedien, useRuhe } from '../../app/umwelt.ts';
import { OHNE, filterAus, filterParams, filtere, istLeer, type Filter } from '../../core/filter.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { href, navigate, useRoute } from '../../core/router.ts';
import { ladeSuchraum } from '../../core/suchraum.ts';
import { datierung } from '../../core/time.ts';
import { LINK_TYPES } from '../../content/vocab.ts';
import { trennbar } from '../../content/trennung.ts';
import { Artenwahl, Epochenwahl, Kategorienwahl, Regionenwahl } from '../../ui/Filterleiste.tsx';
import { TechWahl } from '../../ui/TechWahl.tsx';
import { Knopf, SymbolKnopf, cx } from '../../ui/index.tsx';
import { ordne } from './anordnung.ts';
import { BAHNNAME, Baumbild, RAND_OBEN } from './zeichnung.ts';
import { txt } from './texte.ts';
import { Kantenbild } from './Kantenbild.tsx';
import { Knotentafel, Pfadband, Pfadtafel, Tafelrahmen, Wegpunkt, type Zug } from './Tafeln.tsx';
import { useZeiger } from './zeiger.ts';
import s from './baum.module.css';

type Tafel = 'filter' | 'pfade' | 'weg';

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
  const { daten: extra } = useLaden('extra', ladeExtra);
  const pfad: Path | null = extra?.pfade.find((p) => p.id === params.pfad) ?? null;
  // Ein unbekannter Pfad in der Adresse zählt nicht; ob er unbekannt ist, steht erst fest, wenn die Pfade geladen sind
  const pfadId = pfad || !extra ? params.pfad : undefined;
  const von = params.von && tech(params.von) ? params.von : null;
  const bis = params.bis && tech(params.bis) ? params.bis : null;
  const [tafel, setTafel] = useState<Tafel | null>(null);
  const wegAn = 'von' in params || 'bis' in params || (tafel === 'weg' && !aktiv && !pfadId);
  /** Was in der Tafel steht: immer nur eines. Eintrag und Pfad verdecken, was vorher dort stand */
  const zeigt = pfadId ? 'pfad' : wegAn ? 'weg' : aktiv ? 'eintrag' : tafel;
  const [legende, setLegende] = useState(false);
  const [kante, setKante] = useState<Edge | null>(null);
  const [, woerterDa] = useState(false);
  const gestapelt = useMedien(GESTAPELT);
  const ruhig = useRuhe();
  const gelesen = useFeldbuch((z) => z.gelesen);

  const rahmen = useRef<HTMLDivElement>(null);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const halter = useRef<HTMLDivElement>(null);
  const leiste = useRef<HTMLDivElement>(null);
  const uebersicht = useRef<HTMLCanvasElement>(null);
  const steuerung = useRef<HTMLDivElement>(null);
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
      return { menge: new Set(ids), kanten: null, pfad: ids, linie: true };
    }
    if (weg)
      return {
        menge: new Set([weg.schritte[0]!.von, ...weg.schritte.map((x) => x.nach)]),
        kanten: new Set(weg.schritte.map((x) => x.kante)),
        pfad: null,
        linie: true,
      };
    let menge: Set<string> | null = istLeer(filter) ? null : new Set(filtere(filter).map((x) => x.id));
    if (aktiv && zug) {
      const linie = new Set([aktiv, ...(zug === 'vor' ? g.ancestors(aktiv) : g.descendants(aktiv)).keys()]);
      menge = menge ? new Set([...linie].filter((x) => menge!.has(x) || x === aktiv)) : linie;
      return { menge, kanten: new Set(g.edgesWithin(menge)), pfad: null, linie: true };
    }
    return { menge, kanten: null, pfad: null, linie: false };
  }, [pfad, weg, filter, aktiv, zug, g]);

  /* ---- Adresse ---- */
  const gehe = useCallback(
    (id: string | null, mehr: Record<string, string | undefined> = {}, ersetze = false) => {
      setKante(null);
      if (id) setTafel((x) => (x === 'weg' ? null : x));
      navigate(href('baum', id ?? undefined, { ...filterParams(filter), ...mehr }), { replace: ersetze });
    },
    [filter],
  );
  /** Zwei Einträge verbinden. Die Tafel bleibt offen, auch solange noch einer oder beide fehlen */
  const verbinde = (a: string | null, b: string | null, ersetze = true): void => {
    setTafel('weg');
    gehe(null, { von: a ?? undefined, bis: b ?? undefined }, ersetze);
  };
  const setzeFilter = (f: Filter): void =>
    navigate(href('baum', aktiv ?? undefined, filterParams(f)), { replace: true });

  /* ---- Platz, den Tafeln verdecken ---- */
  const seite = zeigt && !gestapelt ? Math.min(400, Math.round(window.innerWidth * 0.48)) : 0;
  const unten = zeigt && gestapelt ? Math.round(window.innerHeight * 0.42) : 0;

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
  /** Der Eintrag, um den es geht; beim Verbinden der erste, solange der zweite fehlt */
  const blick = aktiv ?? (wegAn && !weg ? (von ?? bis) : null);
  useEffect(() => {
    const b = bild.current;
    if (!b) return;
    b.verdeckt = { rechts: seite, unten };
    b.hebe({ aktiv: blick, ...auswahl, gelesen });
    const sofort = ruhig || erst.current;
    if (blick && !zug) {
      const p = b.bildschirm(blick)!;
      // Wer noch den zweiten Eintrag sucht, behält seinen Maßstab
      const naheSicht = !aktiv || b.sicht.k >= 0.6;
      const frei =
        p.x > 30 && p.y > RAND_OBEN + 20 && p.x + p.b < b.b - seite - 30 && p.y + p.h < b.h - unten - 30;
      if (!frei || !naheSicht) {
        const n = naheSicht ? b.sicht.k : 0.85;
        const k = lage.nach.get(blick)!;
        b.fliege(
          { k: n, x: k.x + 98 - (b.b - seite) / 2 / n, y: k.y + 27 - (b.h - RAND_OBEN - unten) / 2 / n },
          sofort,
        );
      }
    } else if (auswahl.menge && (zug || pfad || weg))
      // Unten links liegen Übersicht und Lupe über der Leinwand
      b.fliege(
        b.rahmen(
          auswahl.menge,
          seite,
          Math.max(unten, (steuerung.current?.offsetHeight ?? 0) + 12),
          0.95,
          60,
          b.b - seite < 700 ? 0 : BAHNNAME - 20,
        ),
        sofort,
      );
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
  }, [blick, auswahl, lage, seite, unten, ruhig]);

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
    knoten: (id) => {
      // Fehlt der Verbindung noch ein Ende, füllt der Klick das freie Feld
      if (zeigt !== 'weg' || (von && bis)) gehe(id);
      else if (id !== von && id !== bis) verbinde(von ?? id, von ? id : bis);
    },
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
    if (zeigt === x || (x === 'pfade' && zeigt === 'pfad')) return schliesse(true);
    if (x === 'weg') return verbinde(aktiv, null, false);
    setTafel(x);
    if (aktiv || pfadId || wegAn) gehe(null);
  };
  /** Unter Eintrag und Pfad kommt wieder hervor, was vorher dort stand, außer es soll alles zu sein */
  const schliesse = (alles = false): void => {
    if (alles || (zeigt !== 'eintrag' && zeigt !== 'pfad')) setTafel(null);
    if (aktiv || pfadId || wegAn) gehe(null);
  };
  // Verschwindet mit einer Tafel der Knopf, auf dem der Fokus lag, geht es in der neuen Tafel oder im Baum weiter
  const stand = [zeigt, aktiv, pfadId, von, bis].join(),
    voriger = useRef(stand);
  useEffect(() => {
    if (voriger.current !== stand && document.activeElement === document.body)
      (rahmen.current?.querySelector<HTMLElement>('[data-tafel]') ?? leinwand.current)?.focus({
        preventScroll: true,
      });
    voriger.current = stand;
  }, [stand]);
  const vt = vokabular();
  const zahlAuswahl = auswahl.menge?.size ?? 0;

  return (
    <div
      ref={rahmen}
      className={cx('flint', s.baum)}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        if (kante) setKante(null);
        else if (legende) setLegende(false);
        else if (zeigt) schliesse();
      }}
    >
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
                {trennbar(tech(kante.a)!.name)}
              </button>
              <Kantenbild typ={kante.typ} farbe={kante.a} />
              <button type="button" onClick={() => gehe(kante.b)}>
                {trennbar(tech(kante.b)!.name)}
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
          aria-expanded={zeigt === 'filter'}
          aria-label={t.filter}
          onClick={() => oeffne('filter')}
        >
          <span>{t.filter}</span>
        </Knopf>
        <Knopf
          klein
          icon="reise"
          aria-expanded={zeigt === 'pfade' || zeigt === 'pfad'}
          aria-label={t.pfade}
          onClick={() => oeffne('pfade')}
        >
          <span>{t.pfade}</span>
        </Knopf>
        <Knopf
          klein
          icon="verbindung"
          aria-expanded={zeigt === 'weg'}
          aria-label={t.weg}
          onClick={() => oeffne('weg')}
        >
          <span>{t.weg}</span>
        </Knopf>
        {!istLeer(filter) && !zeigt && (
          <p className={cx('kreide', s.filterstand)}>
            <span role="status">{zahlAuswahl ? t.treffer(zahlAuswahl) : t.keinTreffer}</span>
            <SymbolKnopf klein name="schliessen" label={t.aufheben} onClick={() => setzeFilter(OHNE)} />
          </p>
        )}
      </div>

      <div ref={steuerung} className={s.steuerung} data-verdeckt={unten > 0 || undefined}>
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

      {zeigt === 'filter' && (
        <Tafelrahmen titel={t.filter} onZu={schliesse}>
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
      {zeigt === 'pfade' && (
        <Tafelrahmen titel={t.pfadTitel} onZu={schliesse}>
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
          onZu={schliesse}
          onAlle={() => {
            setTafel('pfade');
            gehe(null);
          }}
        />
      )}
      {zeigt === 'weg' && (
        <Tafelrahmen titel={t.wegTitel} onZu={schliesse}>
          <p className="lese">{t.wegHinweis}</p>
          <div className={s.wegwahl}>
            <TechWahl
              label={t.von}
              platzhalter={t.von}
              wert={von}
              onWahl={(x) => verbinde(x, bis)}
              // Auf dem Telefon nähme die Bildschirmtastatur dem Baum den Platz
              autoFocus={!von && !gestapelt}
            />
            <SymbolKnopf
              name="tauschen"
              label={t.tauschen}
              disabled={!von || !bis}
              onClick={() => verbinde(bis, von)}
            />
            <TechWahl label={t.bis} platzhalter={t.bis} wert={bis} onWahl={(x) => verbinde(von, x)} />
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
          {von && bis && !weg && <p role="status">{von === bis ? t.wegGleich : t.keinWeg}</p>}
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
      {aktiv && zeigt === 'eintrag' && (
        <Knotentafel
          id={aktiv}
          zug={zug}
          onZug={(z) => gehe(aktiv, { zug: z ?? undefined }, true)}
          onZu={schliesse}
          onGehe={(x) => gehe(x)}
        />
      )}
    </div>
  );
}
