import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { href, navigate } from '../../core/router.ts';
import { neu } from '../../tal/maschine.ts';
import { PLAETZE, liesDatei, neuesTal, taeler, vergiss } from '../../tal/speicher.ts';
import { talTexte } from '../../tal/texte/index.ts';
import type { WeltId, Zustand } from '../../tal/typen.ts';
import { WELTEN, WELT_REIHE } from '../../tal/welten.ts';
import { Dialog, Knopf, SymbolKnopf, cx, melde } from '../../ui/index.tsx';
import { Hand, HandVorlagen } from './Hand.tsx';
import { Schauplatz } from './Schauplatz.tsx';
import { Modell } from './Spiel.tsx';
import s from './tal.module.css';

/** Vorschau: das unberührte Tal mit allen Fundorten */
function vorschau(w: WeltId): Zustand {
  const z = neu(w, 7);
  return { ...z, orte: WELTEN[w].orte.map((o) => o.id) };
}

export function Auswahl() {
  const t = talTexte.use(),
    { ui } = t;
  const [welt, setWelt] = useState<WeltId>('aue');
  const [liste, setListe] = useState(taeler);
  const [weg, setWeg] = useState<string | null>(null);
  const [modell, setModell] = useState(false);
  const datei = useRef<HTMLInputElement>(null);
  const z = useMemo(() => vorschau(welt), [welt]);
  const voll = liste.length >= PLAETZE;
  const lies = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const st = f.size < 5e6 ? liesDatei(await f.text()) : null;
    if (!st) return melde(ui.ladefehler, 'warnung', 7000);
    melde(ui.geladen, 'haken');
    navigate(href('tal', st.id));
  };
  return (
    <div className={s.auswahl}>
      <HandVorlagen />
      <div className={cx('flint bildgrund', s.mitte)}>
        <Schauplatz z={z} probe />
      </div>
      <div className={cx('kreide', s.wahltafel)}>
        <header>
          <h1>{ui.titel}</h1>
          <p className="lese">{ui.vorspann}</p>
          <div className={s.wand} aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <Hand key={i} i={i} />
            ))}
          </div>
          <p>{ui.regel}</p>
          <Knopf art="still" klein icon="info" onClick={() => setModell(true)}>
            {ui.ueberModell}
          </Knopf>
        </header>
        {liste.length > 0 && (
          <section>
            <h2>{ui.weiterspielen}</h2>
            <ul className={s.staende}>
              {liste.map((x) => (
                <li key={x.id}>
                  <a href={href('tal', x.id)}>
                    <strong>{t.welt[x.welt].n}</strong>
                    <span>
                      {ui.stand(x.runde, x.menschen)}
                      {x.zuEnde && `, ${ui.geendet}`}
                    </span>
                  </a>
                  <SymbolKnopf
                    name="schliessen"
                    klein
                    label={`${ui.loeschen}: ${t.welt[x.welt].n}, ${ui.stand(x.runde, x.menschen)}`}
                    onClick={() => setWeg(x.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 id="welcher">{ui.welcher}</h2>
          <div role="radiogroup" aria-labelledby="welcher" className={s.welten}>
            {WELT_REIHE.map((w) => (
              <label key={w} data-an={w === welt || undefined}>
                <input type="radio" name="welt" value={w} checked={w === welt} onChange={() => setWelt(w)} />
                <strong>{t.welt[w].n}</strong>
                <small>{ui.vorbild(t.welt[w].vorbild)}</small>
                {w === welt && (
                  <>
                    <span>{t.welt[w].text}</span>
                    <span>
                      <b>{ui.hat}:</b> {t.welt[w].hat}. <b>{ui.fehlt}:</b> {t.welt[w].fehlt}.
                    </span>
                  </>
                )}
              </label>
            ))}
          </div>
        </section>
        <footer>
          {voll && <p>{ui.voll}</p>}
          <Knopf art="haupt" disabled={voll} onClick={() => navigate(href('tal', neuesTal(welt).id))}>
            {ui.beginnen}
          </Knopf>
          <Knopf art="still" icon="laden" onClick={() => datei.current?.click()}>
            {ui.laden}
          </Knopf>
          <input
            ref={datei}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => void lies(e)}
            aria-label={ui.laden}
          />
        </footer>
      </div>
      <Dialog offen={weg !== null} onZu={() => setWeg(null)} titel={ui.loeschen}>
        <p>
          {ui.loeschenFrage(
            weg
              ? `${t.welt[liste.find((x) => x.id === weg)?.welt ?? 'aue'].n}, ${ui.stand(liste.find((x) => x.id === weg)?.runde ?? 0, liste.find((x) => x.id === weg)?.menschen ?? 0)}`
              : '',
          )}
        </p>
        <div className={s.dialogfuss}>
          <Knopf
            art="haupt"
            onClick={() => {
              if (weg) vergiss(weg);
              setListe(taeler());
              setWeg(null);
            }}
          >
            {ui.ja}
          </Knopf>
          <Knopf onClick={() => setWeg(null)}>{ui.nein}</Knopf>
        </div>
      </Dialog>
      <Modell offen={modell} onZu={() => setModell(false)} />
    </div>
  );
}
