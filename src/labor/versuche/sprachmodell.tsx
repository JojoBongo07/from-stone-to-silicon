import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { alleTech, epochen, epochenfarbe, ladeArtikelpaket, useLaden } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { Knopf, Regler, cx } from '../../ui/index.tsx';
import {
  abschriften,
  eindeutig,
  fortsetzungen,
  istWort,
  lies,
  luft,
  satzende,
  schleife,
  verteile,
  zerlege,
  ziehe,
  type Korpus,
} from '../modelle/sprache.ts';
import {
  Befund,
  Griffe,
  Gruppe,
  Messwert,
  Messwerte,
  Reihe,
  Steuerung,
  Tisch,
  useLabor,
} from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './sprachmodell.module.css';

export const text: VersuchsText = {
  aufgaben: {
    salat: 'Lass das Modell ganz ohne Gedächtnis zwanzig Wörter schreiben.',
    schleife: 'Stelle den Wagemut auf null, bis sich das Modell im Kreis dreht.',
    abschrift: 'Bring es dazu, fünfzehn Wörter am Stück wörtlich abzuschreiben.',
    satz: 'Erzeuge einen Satz mit mindestens acht Wörtern, der so in keinem Eintrag steht.',
  },
  erklaerung: [
    'Ein Sprachmodell beantwortet immer dieselbe Frage: Welches Wort kommt als nächstes? Dieses hier hat nur die Einträge dieses Museums gelesen. Es zählt nach, was dort auf die letzten Wörter folgte, und würfelt.',
    'Claude Shannon spielte das 1948 von Hand. Er schlug ein Buch auf, las bis zu einem bestimmten Wort, schrieb das nächste ab, schlug eine andere Seite auf und suchte dort nach dem neuen Wort. Heraus kamen Sätze, die fast nach Englisch klangen und nichts bedeuteten.',
    'Ohne Gedächtnis entsteht Wortsalat, mit langem Gedächtnis schreibt das Modell ab. Dazwischen liegt wenig Platz, denn die meisten Folgen von drei Wörtern kommen in den Texten nur ein einziges Mal vor. Dann gibt es nichts mehr zu würfeln.',
    'Heutige Modelle zählen deshalb nicht. Sie übersetzen Wörter in Reihen von Zahlen, in denen Ähnliches nah beieinander liegt, und berechnen die Vorhersage aus Tausenden Wörtern davor. So setzen sie auch Folgen fort, die sie nie gelesen haben.',
    'Eines bleibt gleich: Gewählt wird, was wahrscheinlich klingt. Ob es stimmt, prüft niemand. Lies deine neuen Sätze noch einmal und zähle, wie viele davon wahr sind.',
  ],
  vereinfacht:
    'Das Modell zählt ganze Wörter und schaut höchstens vier zurück. Große Sprachmodelle arbeiten mit Wortteilen, lernen Milliarden Gewichte statt Zählungen und werden danach mit menschlichen Bewertungen nachgeschult. Der Regler Wagemut heißt dort Temperatur und wirkt genauso.',
  quellen: ['shannon-1948', 'shannon-1951', 'vaswani-2017', 'bender-2021'],
};

const FELDER = ['problem', 'funktion', 'herstellung', 'wirkung', 'besonders', 'debatte'] as const;
/** Einmal gelesen, gemerkt: Das Modell ändert sich nicht mehr */
let gelesen: Promise<Korpus> | null = null;
const lerne = (): Promise<Korpus> =>
  (gelesen ??= Promise.all(epochen().map((e) => ladeArtikelpaket(e.id))).then((pakete) => {
    const alle = Object.assign({}, ...pakete) as Record<
      string,
      Partial<Record<(typeof FELDER)[number], string>>
    >;
    return lies(
      alleTech().map((t) => ({
        titel: t.name,
        absaetze: [t.kurz, ...FELDER.map((f) => alle[t.id]?.[f])].filter((a): a is string => !!a),
      })),
    );
  }));
const ANFAENGE = ['Das Rad', 'Die Menschen', 'Um 1900'];
const nummern = (k: Korpus, t: string): number[] | string => {
  const l: number[] = [];
  for (const w of zerlege(t)) {
    const n = k.nummer.get(w);
    if (n === undefined) return w;
    l.push(n);
  }
  return l;
};
const ZEICHEN: Record<string, string> = {
  '¶': 'neuer Absatz',
  '.': 'Punkt',
  ',': 'Komma',
  ':': 'Doppelpunkt',
  ';': 'Semikolon',
  '?': 'Fragezeichen',
  '!': 'Ausrufezeichen',
  '(': 'Klammer auf',
  ')': 'Klammer zu',
  '„': 'Anführung',
  '“': 'Ende der Anführung',
  '–': 'Gedankenstrich',
};
const nenne = (w: string): string => ZEICHEN[w] ?? w;
const pro = (p: number): string =>
  p >= 0.1 ? `${zahl(p * 100, 0)} %` : p >= 0.01 ? `${zahl(p * 100, 1)} %` : 'unter 1 %';

export default function Sprachmodell() {
  const { daten: k, fehler, nochmal } = useLaden('sprachmodell', lerne);
  if (k) return <Modell k={k} />;
  return (
    <Tisch>
      <div className={s.tisch}>
        <p className={cx('lese', s.lesend)} role="status">
          {fehler
            ? 'Die Texte ließen sich nicht laden.'
            : `Das Modell liest die ${zahl(alleTech().length)} Einträge dieses Museums.`}
        </p>
        {fehler && (
          <Knopf
            onClick={() => {
              gelesen = null;
              nochmal();
            }}
          >
            Noch einmal versuchen
          </Knopf>
        )}
      </div>
    </Tisch>
  );
}

function Modell({ k }: { k: Korpus }) {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const [satz, setSatz] = useState<number[]>(() => nummern(k, ANFAENGE[0]!) as number[]);
  const [gedaechtnis, setGedaechtnis] = useState(1);
  const [wagemut, setWagemut] = useState(1);
  /** So viele Wörter sollen noch kommen, und wie viele kamen davon ohne Gedächtnis */
  const [rest, setRest] = useState(0);
  const blind = useRef(0);
  const [eingabe, setEingabe] = useState('');
  const [meldung, setMeldung] = useState<{ text: string; art?: 'gut' | 'schlecht' | null } | null>(null);
  const ende = useRef<HTMLSpanElement>(null);

  const f = useMemo(() => fortsetzungen(k, satz, gedaechtnis), [gedaechtnis, k, satz]);
  const p = useMemo(() => verteile(f.wahl, wagemut), [f, wagemut]);
  const kopien = useMemo(() => abschriften(k, satz), [k, satz]);
  const laengste = kopien.reduce((m, a) => (a.laenge > m.laenge ? a : m), {
    laenge: 0,
    aus: 0,
    von: 0,
    bis: 0,
  });
  const fest = useMemo(() => [0, 1, 2, 3, 4].map((n) => eindeutig(k, n)), [k]);

  const pruefe = useCallback(
    (t: number[]): void => {
      const runde = schleife(t);
      if (wagemut === 0 && runde) {
        loese('schleife');
        setRest(0);
        klang('dumpf');
        return setMeldung({
          text: `Es dreht sich im Kreis: Alle ${runde} Zeichen beginnt dieselbe Runde. Wer immer das häufigste Wort nimmt, kommt aus ihr nie mehr heraus.`,
          art: 'schlecht',
        });
      }
      const w = k.worte[t[t.length - 1]!]!;
      if (abschriften(k, t).some((a) => a.laenge >= 15)) loese('abschrift');
      if (satzende(w) && gedaechtnis > 0) {
        let von = t.length - 2;
        while (von >= 0 && t[von] && !satzende(k.worte[t[von]!]!)) von--;
        const teil = t.slice(von + 1),
          n = teil.filter((x) => istWort(k.worte[x]!)).length,
          kopie = abschriften(k, teil, 1);
        if (n >= 8 && !kopie.some((a) => a.laenge >= n)) {
          loese('satz');
          setMeldung({
            text: `Ein neuer Satz aus ${n} Wörtern. So steht er in keinem Eintrag. Ob er auch stimmt, weiß das Modell nicht.`,
            art: 'gut',
          });
        }
      }
    },
    [gedaechtnis, k, loese, wagemut],
  );
  const haenge = useCallback(
    (w: number): void => {
      setMeldung(null);
      const t = [...satz, w];
      setSatz(t);
      pruefe(t);
    },
    [pruefe, satz],
  );
  // Schreibt Wort für Wort, damit man zusehen kann, wie die Auswahl jedes Mal neu entsteht
  useEffect(() => {
    if (!rest || !f.wahl.length) return;
    const t = setTimeout(
      () => {
        if (gedaechtnis === 0) blind.current++;
        else blind.current = 0;
        if (blind.current >= 20) loese('salat');
        klang('tick');
        setRest((r) => Math.max(0, r - 1));
        haenge(f.wahl[ziehe(p, Math.random())]!.wort);
      },
      ruhe ? 0 : 170,
    );
    return () => clearTimeout(t);
  }, [f, gedaechtnis, haenge, loese, p, rest, ruhe]);
  useEffect(() => {
    const e = ende.current?.parentElement;
    if (e) e.scrollTop = e.scrollHeight;
  }, [satz]);

  const beginne = (t: string): void => {
    const n = nummern(k, t);
    if (typeof n === 'string') {
      klang('dumpf');
      return setMeldung({
        text: `„${n}“ kommt in den Texten nicht vor. Das Modell kennt nur, was es gelesen hat, auch die Großschreibung zählt.`,
        art: 'schlecht',
      });
    }
    if (!n.length) return;
    klang('klick');
    blind.current = 0;
    setRest(0);
    setSatz(n);
    setMeldung(null);
  };
  const absenden = (e: FormEvent): void => {
    e.preventDefault();
    beginne(eingabe);
  };

  const kontext = satz.length - f.tiefe,
    zeile = (von: number, bis: number): string =>
      satz
        .slice(von, bis)
        .map((w, i) => (luft(k.worte[satz[von + i - 1]!], k.worte[w]!) && i ? ' ' : '') + k.worte[w]!)
        .join('');
  const letzte = zeile(kontext, satz.length).replace('¶', 'Absatz');
  const standard = !f.tiefe
    ? {
        text: `Ohne Gedächtnis ist jedes der ${zahl(k.worte.length - 1)} verschiedenen Wörter möglich, egal was davor steht. Häufige kommen öfter.`,
        art: null,
      }
    : f.wahl.length === 1
      ? {
          text: `Nach „${letzte}“ kam in den Texten immer nur ${k.worte[f.wahl[0]!.wort]! in ZEICHEN ? nenne(k.worte[f.wahl[0]!.wort]!) : `„${k.worte[f.wahl[0]!.wort]!}“`}. Es gibt nichts zu würfeln.`,
          art: null,
        }
      : {
          text: `„${letzte}“ steht ${zahl(f.summe)}-mal in den Texten. Danach kamen ${zahl(f.wahl.length)} verschiedene Wörter.${f.tiefe < gedaechtnis ? ' Die längere Folge davor hat das Modell nie gelesen, es schaut nur noch so weit zurück.' : ''}`,
          art: null,
        };
  const b = meldung ?? standard;
  const spitze = Math.max(...p.slice(0, 8), 0.01);
  return (
    <>
      <Tisch>
        <div className={s.tisch} style={{ '--punkt': epochenfarbe('silizium').flint } as CSSProperties}>
          <div className={cx('lese', s.blatt)} tabIndex={0} role="region" aria-label="Geschriebener Text">
            {satz.map((w, i) => {
              const wort = k.worte[w]!,
                kopie = kopien.find((a) => i >= a.von && i <= a.bis);
              if (!w) return <br key={i} />;
              return (
                <span
                  key={i}
                  className={cx(kopie && s.kopie, i >= kontext && s.kontext)}
                  title={kopie ? `wörtlich aus „${k.titel[kopie.aus]}“` : undefined}
                >
                  {luft(k.worte[satz[i - 1]!], wort) ? ' ' : ''}
                  {wort}
                </span>
              );
            })}
            <span ref={ende} className={s.zeiger} aria-hidden="true" />
          </div>
          <div>
            <p className={s.frage} id="naechstes">
              Nächstes Wort
            </p>
            <ol className={s.wahl} aria-labelledby="naechstes">
              {f.wahl.slice(0, 8).map((w, i) => (
                <li key={w.wort}>
                  <button
                    type="button"
                    disabled={rest > 0}
                    onClick={() => (klang('klick'), haenge(w.wort))}
                    aria-label={`${nenne(k.worte[w.wort]!)}, ${pro(p[i]!)}`}
                  >
                    <span className={k.worte[w.wort]! in ZEICHEN ? s.zeichen : undefined}>
                      {nenne(k.worte[w.wort]!)}
                    </span>
                    <i style={{ '--anteil': p[i]! / spitze } as CSSProperties} />
                    <em>{p[i]! > 0 ? pro(p[i]!) : 'nie'}</em>
                  </button>
                </li>
              ))}
            </ol>
            <p className={s.weitere}>{f.wahl.length > 8 ? `und ${zahl(f.wahl.length - 8)} weitere` : ' '}</p>
          </div>
        </div>
      </Tisch>
      <Griffe>
        <Reihe>
          <Knopf art="haupt" onClick={() => (setMeldung(null), rest ? setRest(0) : setRest(20))}>
            {rest ? 'Anhalten' : 'Zwanzig Wörter'}
          </Knopf>
          <Knopf disabled={rest > 0} onClick={() => setRest(1)}>
            Ein Wort
          </Knopf>
        </Reihe>
        <Regler
          label="Gedächtnis"
          wert={gedaechtnis}
          min={0}
          max={4}
          text={gedaechtnis === 0 ? 'keins' : gedaechtnis === 1 ? 'ein Wort' : `${gedaechtnis} Wörter`}
          onWert={(w) => (setGedaechtnis(w), setMeldung(null))}
        />
        <Regler
          label="Wagemut"
          wert={wagemut}
          min={0}
          max={2}
          schritt={0.1}
          text={wagemut === 0 ? 'null' : zahl(wagemut, 1)}
          onWert={(w) => (setWagemut(w), setMeldung(null))}
        />
      </Griffe>
      <Steuerung>
        <Befund art={b.art}>{b.text}</Befund>
        <Gruppe titel="Neu beginnen mit">
          <Reihe>
            {ANFAENGE.map((a) => (
              <Knopf key={a} klein onClick={() => beginne(a)}>
                {a}
              </Knopf>
            ))}
          </Reihe>
          <form className={s.eigen} onSubmit={absenden}>
            <label htmlFor="anfang">Eigener Anfang</label>
            <input
              id="anfang"
              value={eingabe}
              onChange={(e) => setEingabe(e.target.value)}
              placeholder="Der Stein"
              autoComplete="off"
              maxLength={80}
            />
            <Knopf klein disabled={!eingabe.trim()} onClick={() => beginne(eingabe)}>
              Nehmen
            </Knopf>
          </form>
        </Gruppe>
        <Messwerte>
          <Messwert name="Gelesen" wert={zahl(k.umfang)} einheit="Wörter" />
          <Messwert name="Davon verschieden" wert={zahl(k.worte.length - 1)} />
          <Messwert
            name="Textstellen, an denen nur ein Wort möglich ist"
            wert={zahl(fest[gedaechtnis]! * 100, 0)}
            einheit="%"
            anteil={fest[gedaechtnis]!}
          />
          <Messwert
            name="Am Stück abgeschrieben"
            wert={laengste.laenge ? zahl(laengste.laenge) : 'nichts'}
            einheit={laengste.laenge ? 'Wörter' : undefined}
            anteil={laengste.laenge / 30}
          />
        </Messwerte>
        {laengste.laenge > 0 && (
          <p className={s.herkunft}>
            Unterstrichenes steht wörtlich in einem Eintrag, die längste Stelle in „{k.titel[laengste.aus]}“.
          </p>
        )}
      </Steuerung>
    </>
  );
}
