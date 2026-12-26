import { useMemo, useRef, useState } from 'react';
import { alleTech, epochen, graph, ladeExtra, tech, useLaden } from '../../content/data.ts';
import { speichereDatei } from '../../core/datei.ts';
import { useKonto } from '../../core/konto.ts';
import { useFeldbuch } from '../../core/feldbuch.ts';
import { dauerhaft } from '../../core/persist.ts';
import { href } from '../../core/router.ts';
import { leere, liesSicherung, packe, spieleEin, type Sicherung } from '../../core/sicherung.ts';
import { datierung } from '../../core/time.ts';
import { vorschlaege } from '../../core/vorschlag.ts';
import { SCHMAL, useMedien } from '../../app/umwelt.ts';
import { Einstellungen } from '../../app/EinstellungenDialog.tsx';
import { LABORE } from '../../labor/verzeichnis.ts';
import { liesDatei, sichere, taeler } from '../../tal/speicher.ts';
import { talTexte } from '../../tal/texte/index.ts';
import {
  Dialog,
  Icon,
  KategorieIcon,
  Knopf,
  KnopfVerweis,
  SymbolKnopf,
  Zeitmarke,
  cx,
  melde,
  uiStil,
  zeitStil,
} from '../../ui/index.tsx';
import { Mosaik } from './Mosaik.tsx';
import { txt } from './texte.ts';
import s from './feldbuch.module.css';

export default function Feldbuch() {
  const t = txt.use();
  const { gelesen, gemerkt, notizen, labore, stationen } = useFeldbuch();
  const schmal = useMedien(SCHMAL);
  const g = alleTech().filter((x) => gelesen[x.id]).length,
    aufgaben = LABORE.reduce((n, l) => n + l.aufgaben.filter((a) => labore[l.id]?.includes(a)).length, 0);
  const nichts = g + stationen.length + aufgaben + gemerkt.length === 0;
  return (
    <div className={s.feldbuch}>
      <section className={cx('flint', s.oben)}>
        <header>
          <h1>{t.titel}</h1>
          <p className="lese">
            {nichts ? t.leer : t.stand(g, alleTech().length, stationen.length, epochen().length, aufgaben)}
          </p>
        </header>
        <Mosaik hochkant={schmal} />
      </section>
      <div className={cx('kreide', s.unten)}>
        <div>
          <Weiter />
          <Gemerkt ids={gemerkt.filter((id) => tech(id))} />
          <Notizen ids={Object.keys(notizen).filter((id) => tech(id))} />
          <Pfade />
        </div>
        <div>
          <Werkstatt />
          <Reise />
          <Tal />
          <Sichern />
          <section data-ohne-druck>
            <h2>{t.einstellungen}</h2>
            <Einstellungen />
          </section>
        </div>
      </div>
    </div>
  );
}

function Weiter() {
  const t = txt.use(),
    gelesen = useFeldbuch((z) => z.gelesen);
  const l = useMemo(
    () => vorschlaege(alleTech(), graph().edges, new Set(Object.keys(gelesen)), 4),
    [gelesen],
  );
  return (
    <section>
      <h2>{t.weiter}</h2>
      {l.length === 0 && <p className="lese">{t.fertig}</p>}
      <ul className={s.weiter}>
        {l.map(({ id, wegen }) => {
          const x = tech(id)!;
          return (
            <li key={id} className="zeit" style={zeitStil(x.epoche)}>
              <a href={href('archiv', id)}>
                <KategorieIcon id={x.kategorie} size={28} />
                <strong>{x.name}</strong>
                <span className="lese">{x.kurz}</span>
                <small>{wegen.length ? t.anschluss(wegen.map((w) => tech(w)!.name)) : t.anfang}</small>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Gemerkt({ ids }: { ids: string[] }) {
  const t = txt.use(),
    merke = useFeldbuch((z) => z.merke);
  if (!ids.length) return null;
  return (
    <section>
      <h2>{t.gemerkt}</h2>
      <ul className={s.zeilen}>
        {ids.map((id) => {
          const x = tech(id)!;
          return (
            <li key={id}>
              <a href={href('archiv', id)}>
                <Zeitmarke epoche={x.epoche} />
                <strong>{x.name}</strong>
                <small className="zahl">{datierung(x)}</small>
              </a>
              <SymbolKnopf name="schliessen" klein label={t.entfernen(x.name)} onClick={() => merke(id)} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Notizen({ ids }: { ids: string[] }) {
  const t = txt.use(),
    notiere = useFeldbuch((z) => z.notiere);
  // Beim Leeren eines Feldes soll es nicht unter den Fingern verschwinden
  const [offen] = useState(() => new Map<string, string>());
  for (const id of ids) if (!offen.has(id)) offen.set(id, useFeldbuch.getState().notizen[id]!);
  if (!offen.size) return null;
  return (
    <section>
      <h2>{t.notizen}</h2>
      <ul className={s.notizen}>
        {[...offen].map(([id, text]) => (
          <li key={id}>
            <h3>
              <a href={href('archiv', id)}>{tech(id)!.name}</a>
            </h3>
            <textarea
              className={cx(uiStil.feld, 'lese')}
              aria-label={t.notizZu(tech(id)!.name)}
              defaultValue={text}
              onChange={(e) => notiere(id, e.target.value)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Pfade() {
  const t = txt.use(),
    fertig = useFeldbuch((z) => z.pfade);
  const { daten } = useLaden('extra', ladeExtra);
  if (!daten) return null;
  return (
    <section>
      <h2>{t.pfade}</h2>
      <ul className={s.zeilen}>
        {daten.pfade.map((p) => (
          <li key={p.id}>
            <a href={href('baum', undefined, { pfad: p.id })}>
              <Icon name={fertig.includes(p.id) ? 'haken' : 'nachfahren'} size={18} />
              <strong>{p.titel}</strong>
              {fertig.includes(p.id) && <small>{t.pfadFertig}</small>}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Werkstatt() {
  const t = txt.use(),
    labore = useFeldbuch((z) => z.labore);
  return (
    <section>
      <h2>{t.werkstatt}</h2>
      <ul className={cx(s.zeilen, s.versuche)}>
        {LABORE.map((l) => {
          const da = l.aufgaben.filter((a) => labore[l.id]?.includes(a)).length;
          return (
            <li key={l.id} className="zeit" style={zeitStil(l.epoche)}>
              <a href={href('werkstatt', l.id)}>
                <strong>{l.titel}</strong>
                <span role="img" aria-label={t.aufgaben(da, l.aufgaben.length)}>
                  {l.aufgaben.map((a) => (
                    <i key={a} data-an={labore[l.id]?.includes(a) || undefined} />
                  ))}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Reise() {
  const t = txt.use(),
    stationen = useFeldbuch((z) => z.stationen);
  return (
    <section>
      <h2>{t.reise}</h2>
      <ol className={s.reise}>
        {epochen().map((e) => {
          const an = stationen.includes(e.id);
          return (
            <li key={e.id} className="zeit" style={zeitStil(e.id)}>
              <a
                href={href('reise', e.id)}
                data-an={an || undefined}
                title={e.titel}
                aria-label={`${e.titel}, ${an ? t.besucht : t.offen}`}
              />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Tal() {
  const t = txt.use(),
    tt = talTexte.use(),
    l = taeler();
  useKonto((z) => z.nr);
  return (
    <section>
      <h2>{t.tal}</h2>
      {l.length === 0 && <p>{t.talLeer}</p>}
      <ul className={s.zeilen}>
        {l.map((x) => (
          <li key={x.id}>
            <a href={href('tal', x.id)}>
              <Icon name="tal" size={18} />
              <strong>{tt.welt[x.welt].n}</strong>
              <small className="zahl">{t.talZeile(x.runde, x.menschen)}</small>
            </a>
          </li>
        ))}
      </ul>
      <KnopfVerweis klein href={href('tal')} className={s.abstand}>
        {l.length ? t.talAlle : t.talNeu}
      </KnopfVerweis>
    </section>
  );
}

function Sichern() {
  const t = txt.use();
  const datei = useRef<HTMLInputElement>(null);
  const [neu, setNeu] = useState<Sicherung | null>(null);
  const [leeren, setLeeren] = useState(false);
  const [, zaehle] = useState(0);
  const verbunden = useKonto((z) => z.verbunden);
  const lies = async (f: File | undefined): Promise<void> => {
    if (!f) return;
    const text = await f.text().catch(() => ''),
      si = liesSicherung(text);
    if (si) setNeu(si);
    else {
      const tal = liesDatei(text);
      if (tal && sichere(tal)) {
        melde(t.talGelesen, 'tal', 7000);
        zaehle((n) => n + 1);
      } else melde(t.falsch, 'warnung', 7000);
    }
  };
  const uebernimm = (art: 'vereinen' | 'ersetzen'): void => {
    const { ohnePlatz } = spieleEin(neu!, art);
    setNeu(null);
    melde(
      ohnePlatz ? t.ohnePlatz(ohnePlatz) : t.eingelesen,
      ohnePlatz ? 'warnung' : 'haken',
      ohnePlatz ? 9000 : 4200,
    );
  };
  return (
    <section data-ohne-druck>
      <h2>{t.sicherung}</h2>
      <p>{verbunden ? t.imKonto : dauerhaft() ? t.sicherungText : t.fluechtig}</p>
      <div className={s.knoepfe}>
        <Knopf
          icon="sichern"
          onClick={() => {
            void speichereDatei(
              `feldbuch-${new Date().toISOString().slice(0, 10)}.json`,
              JSON.stringify(packe()),
            ).then((ja) => (ja ? melde(t.gesichert, 'sichern') : melde(t.nichtGesichert, 'warnung')));
          }}
        >
          {t.sichern}
        </Knopf>
        <Knopf icon="laden" art="still" onClick={() => datei.current?.click()}>
          {t.einlesen}
        </Knopf>
        <input
          ref={datei}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => (void lies(e.target.files?.[0]), (e.target.value = ''))}
        />
        <Knopf art="still" onClick={() => setLeeren(true)}>
          {t.leeren}
        </Knopf>
      </div>
      <Dialog offen={!!neu} onZu={() => setNeu(null)} titel={t.einspielen}>
        {neu && (
          <>
            <p className="lese">
              {t.inhalt(
                Object.keys(neu.feldbuch.gelesen).length,
                Object.keys(neu.feldbuch.notizen).length,
                neu.taeler.length,
                neu.zeit ? new Date(neu.zeit).toLocaleDateString('de-DE') : '',
              )}
            </p>
            <p className={s.abstand}>{t.vereinenText}</p>
            <div className={s.knoepfe}>
              <Knopf art="haupt" onClick={() => uebernimm('vereinen')}>
                {t.vereinen}
              </Knopf>
              <Knopf onClick={() => uebernimm('ersetzen')}>{t.ersetzen}</Knopf>
            </div>
          </>
        )}
      </Dialog>
      <Dialog offen={leeren} onZu={() => setLeeren(false)} titel={t.leeren}>
        <p className="lese">{t.leerenFrage}</p>
        <div className={s.knoepfe}>
          <Knopf
            art="haupt"
            onClick={() => {
              leere();
              setLeeren(false);
              melde(t.geleert, 'haken');
            }}
          >
            {t.leerenJa}
          </Knopf>
          <Knopf onClick={() => setLeeren(false)}>{t.behalten}</Knopf>
        </div>
      </Dialog>
    </section>
  );
}
