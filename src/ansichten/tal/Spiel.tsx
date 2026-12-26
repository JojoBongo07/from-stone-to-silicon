import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { KNAPP, useMedien } from '../../app/umwelt.ts';
import { tech } from '../../content/data.ts';
import { speichereDatei } from '../../core/datei.ts';
import { href } from '../../core/router.ts';
import { zahl } from '../../core/time.ts';
import { archivId, juengste } from '../../tal/auskunft.ts';
import { talTexte } from '../../tal/texte/index.ts';
import { vorratsraum } from '../../tal/maschine.ts';
import { Dialog, Knopf, KnopfVerweis, Segmente, SymbolKnopf, cx, melde, zeitStil } from '../../ui/index.tsx';
import { Arbeit, Hinweis, Zeitlauf } from './Arbeit.tsx';
import { Chronik, Saetze } from './Chronik.tsx';
import { Ereignis, Quellenzeile } from './Ereignis.tsx';
import { HandVorlagen } from './Hand.tsx';
import { Balken, Ideen } from './Ideen.tsx';
import { Kern } from './Kern.tsx';
import { Koennen } from './Koennen.tsx';
import { Land } from './Land.tsx';
import { Rueckblick } from './Rueckblick.tsx';
import { Schauplatz } from './Schauplatz.tsx';
import { useSpiel, type Spiel as Partie } from './spielstand.ts';
import s from './tal.module.css';

type Blatt = 'arbeit' | 'ideen' | 'koennen' | 'land' | 'chronik';

export function Spiel({ id }: { id: string }) {
  const sp = useSpiel(id),
    t = talTexte.use();
  if (!sp)
    return (
      <div className={cx('kreide', s.fehlt404)}>
        <h1>{t.ui.nichtDa}</h1>
        <p className="lese">{t.ui.nichtDaText}</p>
        <KnopfVerweis href={href('tal')} art="haupt">
          {t.ui.zurAuswahl}
        </KnopfVerweis>
      </div>
    );
  return <Tafel sp={sp} />;
}

function Tafel({ sp }: { sp: Partie }) {
  const t = talTexte.use(),
    { ui } = t,
    { z, a } = sp;
  const schmal = useMedien(KNAPP);
  const [blatt, setBlatt] = useState<Blatt>(schmal ? 'arbeit' : 'ideen');
  const [ziel, setZiel] = useState<number | null>(null);
  const [rueck, setRueck] = useState(false);
  const [modell, setModell] = useState(false);
  const [klein, setKlein] = useState(false);
  const karte = useRef<HTMLElement>(null);
  const wahl: Blatt = !schmal && blatt === 'arbeit' ? 'ideen' : blatt;
  const inhalt = useRef<HTMLDivElement>(null);
  const farbe = zeitStil(tech(archivId(z.welt, juengste(z).id))!.epoche);

  // Der Chip ist da oder das Tal erloschen: einmal von selbst zurückblicken
  const fertig = z.bauten.includes('reinraum'),
    gezeigt = useRef(fertig || !!z.zuEnde);
  useEffect(() => {
    if (gezeigt.current || (!fertig && !z.zuEnde)) return;
    gezeigt.current = true;
    const h = setTimeout(() => setRueck(true), 1800);
    return () => clearTimeout(h);
  }, [fertig, z.zuEnde]);
  useEffect(() => {
    document.title = `${t.welt[z.welt].n}, ${ui.generation} ${z.runde} – From Stone to Silicon`;
  }, [z.welt, z.runde, t, ui]);

  const oeffne = (b: Blatt): void => {
    setBlatt(b);
    setZiel(null);
    inhalt.current?.scrollTo({ top: 0 });
  };
  /** Auf kleinen Schirmen liegt die Karte über den Blättern. Wandert der Tastaturfokus darunter, klappt sie ein */
  const folge = (e: FocusEvent): void => {
    const x = e.target;
    requestAnimationFrame(() => {
      if (x !== document.activeElement || !x.matches(':focus-visible')) return;
      const r = x.getBoundingClientRect(),
        oben = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      if (karte.current?.contains(oben) && !karte.current.contains(x)) setKlein(true);
    });
  };
  const sichern = (): void => {
    void speichereDatei(`tal-${z.welt}-generation-${z.runde}.json`, JSON.stringify(sp.stand)).then((ja) =>
      ja ? melde(ui.gesichert, 'sichern') : melde(ui.nichtGesichert, 'warnung'),
    );
  };
  const reifeIdeen = Object.keys(z.ideen).length;
  const blaetter: { wert: Blatt; name: string }[] = [
    ...(schmal ? [{ wert: 'arbeit' as const, name: ui.arbeit }] : []),
    { wert: 'ideen', name: reifeIdeen ? `${ui.ideen} ${reifeIdeen}` : ui.ideen },
    { wert: 'koennen', name: ui.koennen },
    { wert: 'land', name: ui.land },
    { wert: 'chronik', name: ui.chronik },
  ];
  // Das Folgenreiche zuerst; was nicht mehr passt, steht in der Chronik
  const rang = { schlecht: 0, gut: 1 } as Record<string, number>;
  const liste =
    z.runde > 1
      ? sp.neues
          .map((e) => ({ e, r: rang[t.satz(z.welt, e).ton ?? ''] ?? 2 }))
          .sort((x, y) => x.r - y.r)
          .map((x) => x.e)
      : [];
  const neues = liste.length > 0 && (
    <>
      <Saetze liste={liste.slice(0, 4)} z={z} />
      {liste.length > 2 && wahl !== 'chronik' && (
        <Knopf art="still" klein onClick={() => oeffne('chronik')}>
          {ui.inChronik}
        </Knopf>
      )}
    </>
  );

  return (
    <div className={cx('zeit', s.spiel)} style={farbe} onFocus={folge}>
      <HandVorlagen />
      {!schmal && (
        <div className={cx('kreide', s.links)}>
          <div className={s.rollt}>
            <Hinweis sp={sp} />
            <Arbeit sp={sp} />
          </div>
          <Zeitlauf sp={sp} />
        </div>
      )}
      <div className={cx('flint bildgrund', s.mitte)}>
        <Schauplatz z={z} />
        <header className={s.kopfleiste} data-kopf>
          <div>
            <h1>{t.welt[z.welt].n}</h1>
            <p className="zahl">
              {ui.generation} {zahl(z.runde)}
            </p>
          </div>
          <Stand sp={sp} />
          <nav className={s.werkzeuge} aria-label={ui.menue}>
            <a href={href('tal')} className={s.alle}>
              {ui.zurAuswahl}
            </a>
            <SymbolKnopf name="info" label={ui.ueberModell} onClick={() => setModell(true)} />
            <SymbolKnopf name="sichern" label={ui.sichern} onClick={sichern} />
          </nav>
        </header>
        <Ereignis sp={sp} karte={karte} klein={klein} onKlein={setKlein} />
        {!schmal && (
          <div className={s.neues} aria-live="polite" data-weg={!!z.ereignis || !!sp.nachklang || undefined}>
            {neues}
          </div>
        )}
        <Kern z={z} onWahl={(g) => (setBlatt('chronik'), setZiel(g))} />
      </div>
      <div className={cx('kreide', s.rechts)}>
        <Segmente label={ui.ansicht} className={s.blaetter} wert={wahl} optionen={blaetter} onWahl={oeffne} />
        <div ref={inhalt} className={s.rollt}>
          {schmal && (
            <>
              {neues && (
                <div className={s.neuesSchmal} aria-live="polite">
                  {neues}
                </div>
              )}
              <Hinweis sp={sp} />
            </>
          )}
          {wahl === 'arbeit' && <Arbeit sp={sp} />}
          {wahl === 'ideen' && <Ideen sp={sp} />}
          {wahl === 'koennen' && <Koennen sp={sp} />}
          {wahl === 'land' && <Land sp={sp} />}
          {wahl === 'chronik' && <Chronik z={z} ziel={ziel} onRueckblick={() => setRueck(true)} />}
        </div>
        {schmal && <Zeitlauf sp={sp} />}
      </div>
      <Rueckblick z={z} offen={rueck} fertig={fertig} onZu={() => setRueck(false)} />
      <Modell offen={modell} onZu={() => setModell(false)} />
      <p className="sr" role="status">
        {a.hungern > 0 ? ui.hunger(a.hungern, a.ausVorrat) : ''}
      </p>
    </div>
  );
}

function Stand({ sp }: { sp: Partie }) {
  const t = talTexte.use(),
    { ui } = t,
    { z, a, davor } = sp;
  const d = davor ? z.menschen - davor.menschen : 0;
  const werte = (['halt', 'gesund', 'wald', 'vorrat'] as const).filter(
    (k) => k !== 'vorrat' || vorratsraum(a.q) > 0,
  );
  const [offen, setOffen] = useState<(typeof werte)[number] | null>(null);
  return (
    <>
      <dl className={s.stand} onKeyDown={(e) => e.key === 'Escape' && setOffen(null)}>
        <div className={s.leute}>
          <dt>{ui.menschen}</dt>
          <dd className="zahl">
            {zahl(z.menschen)}
            {d !== 0 && (
              <small data-ton={d > 0 ? 'gut' : 'schlecht'}>
                {d > 0 ? '+' : '−'}
                {zahl(Math.abs(d))}
              </small>
            )}
          </dd>
        </div>
        {werte.map((k) => {
          const v = z[k],
            e = davor ? v - davor[k] : 0;
          return (
            <div key={k} data-schlecht={(k !== 'vorrat' && v < 0.35) || undefined} title={ui.werte[k]![1]}>
              <dt>
                <button
                  type="button"
                  aria-expanded={offen === k}
                  aria-controls="tal-wert"
                  onClick={() => setOffen(offen === k ? null : k)}
                >
                  {ui.werte[k]![0]}
                </button>
              </dt>
              <dd>
                <Balken anteil={v} />
                <span className="zahl">{Math.round(v * 100)}</span>
                <small aria-hidden="true">{Math.abs(e) < 0.01 ? '' : e > 0 ? '▴' : '▾'}</small>
              </dd>
            </div>
          );
        })}
      </dl>
      <p id="tal-wert" className={s.wertnotiz} role="status" hidden={!offen}>
        {offen && (
          <>
            <strong>{ui.wertVon(ui.werte[offen]![0], Math.round(z[offen] * 100))}</strong>{' '}
            {ui.werte[offen]![1]}
          </>
        )}
      </p>
    </>
  );
}

export function Modell({ offen, onZu }: { offen: boolean; onZu: () => void }) {
  const { ui } = talTexte.use();
  return (
    <Dialog offen={offen} onZu={onZu} titel={ui.ueberModell}>
      {ui.modell.map((x) => (
        <p key={x} className="lese">
          {x}
        </p>
      ))}
      <Quellenzeile ids={ui.modellQuellen} />
    </Dialog>
  );
}
