import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme } from '../../core/zahlen.ts';
import { Knopf, Schalter, Segmente } from '../../ui/index.tsx';
import { Flaeche, type Male, type Zeiger } from '../flaeche.tsx';
import {
  GRENZE,
  MOTIVE,
  abbinden,
  aufGroesse,
  aus,
  bindung,
  laengste,
  leer,
  lose,
  schaefte,
  setze,
  steigt,
  umgekehrt,
  wechsel,
  zuLang,
  type Bindung,
  type Motiv,
  type Muster,
} from '../modelle/weben.ts';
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
import { rahmen, stelle, zeichne, type Webstand } from './weben.bild.ts';

export const text: VersuchsText = {
  aufgaben: {
    leinwand: 'Webe Leinwand: Jeder Faden geht abwechselnd über und unter den nächsten.',
    koeper: 'Webe einen Köper wie bei Jeans: Jede Karte wiederholt die vorige, um einen Faden versetzt.',
    atlas:
      'Webe einen Atlas: Auf jeder Karte fehlt genau ein Loch, und die Lücken berühren sich nirgends, auch nicht über Eck.',
    bild: 'Webe ein Bild aus sechzehn Karten, das die Zugprobe besteht.',
  },
  erklaerung: [
    'Weben ist eine Folge von Ja und Nein. Bevor der Schussfaden hindurchgeht, ist jeder Kettfaden entweder gehoben oder nicht. Mehr Möglichkeiten gibt es an keiner Kreuzung, und daraus entsteht jedes Muster.',
    'Wie oft die Fäden wechseln, entscheidet über den Stoff. Leinwand wechselt an jeder Kreuzung: fest, steif und matt. Köper wechselt seltener und fällt weicher. Beim Atlas liegen die Fäden lang obenauf, deshalb glänzt er, und deshalb ist er empfindlich.',
    'Ein einfacher Webstuhl hebt ganze Fadengruppen mit Schäften. Leinwand braucht zwei, ein Bild fast für jeden Faden einen eigenen. Schon im 2. Jahrhundert v. Chr. speicherten chinesische Webstühle Muster in einer langen Reihe von Schäften. Vier Modelle solcher Stühle lagen in einem Grab bei Chengdu.',
    'Jacquards Aufsatz von 1804 gab jedem Faden einen eigenen Haken. Die Karte bestimmt, welcher steigt. Wer ein anderes Muster wollte, tauschte die Karten und ließ die Maschine, wie sie war. Charles Babbage plante so seine Rechenmaschine, Herman Hollerith zählte so 1890 die Bevölkerung der USA.',
    'Nicht jedes Muster ergibt einen Stoff. Überspringt ein Faden zu viele andere, bleibt er überall hängen. Und manche Muster zerfallen in zwei Lagen, die nichts verbindet. Ob das geschieht, lässt sich ausrechnen, bevor der erste Faden liegt.',
  ],
  vereinfacht:
    'Sechzehn Haken statt mehrerer Hundert, und alle Garne sind gleich glatt und gleich gespannt. Dass ein Faden höchstens sieben andere überspringen darf, ist eine Faustregel. Wie viele es wirklich sein dürfen, hängt von Garn und Dichte ab.',
  quellen: [
    'essinger-2004',
    'jacquard-emho',
    'zhao-2017',
    'barber-1991',
    'harlizius-2017',
    'gruenbaum-1980',
    'clapham-1980',
  ],
};

const RAPPORT = [2, 4, 5, 8, 16];
const MOTIVNAME: Record<Motiv, string> = { vogel: 'Vogel', rosette: 'Rosette', silizium: 'Silizium' };
const LOB: Record<Bindung, string> = {
  leinwand: 'Das ist Leinwand. Die Fäden wechseln an jeder Kreuzung, fester lässt sich nicht weben.',
  koeper: 'Ein Köper. Die versetzten Karten ergeben schräge Grate, wie du sie von Jeans kennst.',
  atlas:
    'Ein Atlas. Die Fäden liegen lang obenauf und werfen das Licht zurück. Mit weniger als fünf Fäden geht das nicht: Irgendwo würden sich zwei Lücken berühren.',
};
const START: Muster = aus(4, (x, y) => x < 2 === y < 2);
const ganz = (m: Muster): { z: number; n: number }[] =>
  Array.from({ length: 80 }, (_, k) => ({ n: m.n, z: m.z[k % m.n]! }));

export default function Weben() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const farbe = epochenfarbe('dampf').flint;
  const [muster, setMuster] = useState<Muster>(START);
  const [laeuft, setLaeuft] = useState(false);
  const [zieht, setZieht] = useState(false);
  const [wenden, setWenden] = useState(false);
  const [bereit, setBereit] = useState(true);
  const [marke, setMarke] = useState<[number, number] | null>(null);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Vier Karten, die sich endlos wiederholen. Ein Loch hebt den Kettfaden, ohne Loch bleibt er unten. Tippe auf die Karten, um sie zu ändern, und webe weiter.',
  });
  const w = useRef<
    Webstand & { rest: number; frisch: number; sichtbar: number; malt: boolean | null; letzte: string }
  >(null as never);
  w.current ??= {
    muster: START,
    reihen: ganz(START),
    karte: 0,
    q: 0,
    hin: true,
    wenden: false,
    zug: null,
    marke: null,
    rest: 0,
    frisch: 80,
    sichtbar: 50,
    malt: null,
    letzte: '',
  };

  const aendere = useCallback((m: Muster): void => {
    const s = w.current;
    if (m.n !== s.muster.n) Object.assign(s, { karte: 0, q: 0 });
    s.muster = m;
    s.zug = null;
    s.frisch = 0;
    setMuster(m);
    setBereit(false);
    setZieht(false);
  }, []);
  const schuss = (): void => {
    const s = w.current,
      { n } = s.muster;
    s.reihen.unshift({ n, z: s.muster.z[n - 1 - (s.karte % n)]! });
    s.reihen.length = Math.min(s.reihen.length, 90);
    s.karte = (s.karte + 1) % (n * 16);
    s.hin = !s.hin;
    s.frisch++;
  };
  const gewebt = useCallback((): void => {
    setLaeuft(false);
    setBereit(true);
    const { muster: m } = w.current,
      art = bindung(m);
    setBefund({
      text: art
        ? `${LOB[art].split('. ')[0]}. Zieh daran: Hält er?`
        : m.z.every((z) => !z)
          ? 'Kein einziges Loch, also hob sich kein Faden. Der Schuss liegt nur obenauf. Zieh einmal daran.'
          : 'Gewebt. Ob daraus ein Stoff geworden ist, zeigt die Zugprobe.',
    });
  }, []);
  const gezogen = useCallback((): void => {
    setZieht(false);
    const { muster: m } = w.current,
      frei = lose(m),
      art = bindung(m);
    if (frei) {
      klang('dumpf');
      const zaehl = (z: number): number =>
          Array.from({ length: m.n }, (_, i) => (z >> i) & 1).reduce((a, b) => a + b, 0),
        s = zaehl(frei.schuss),
        k = zaehl(frei.kette);
      return setBefund({
        text:
          s && k
            ? 'Zerfallen, und zwar in zwei Lagen, die nichts miteinander verbindet. Weber nutzen das mit Absicht: So entstehen Schläuche und Säcke ohne Naht.'
            : `Zerfallen. ${s ? (s === m.n ? 'Kein Schussfaden ist' : `Von je ${m.n} Schussfäden ${s === 1 ? 'ist einer' : `sind ${s}`} nicht`) : k === m.n ? 'Kein Kettfaden ist' : `Von je ${m.n} Kettfäden ${k === 1 ? 'ist einer' : `sind ${k}`} nicht`} eingebunden, ${s + k === 1 ? 'er liegt' : 'sie liegen'} nur obenauf.`,
        art: 'schlecht',
      });
    }
    const lang = zuLang(m);
    if (lang.length) {
      klang('dumpf');
      return setBefund({
        text: `Der Stoff hält zusammen, taugt aber wenig: Ein Faden überspringt ${zahl(laengste(m))} andere und lässt sich als Schlaufe herausziehen${lang.some((l) => l.vorn) ? '' : ', hier auf der Rückseite'}. ${m.n === 16 ? 'Setze Bindungspunkte, die solche Fäden unterwegs festhalten.' : ''}`,
        art: 'schlecht',
      });
    }
    klang('gelungen');
    if (art) loese(art);
    else if (m.n === 16 && schaefte(m) >= 10) loese('bild');
    setBefund({
      text: `Der Stoff hält. ${art ? LOB[art] : m.n === 16 && schaefte(m) >= 10 ? `Ein Webstuhl mit Schäften bräuchte für dieses Bild ${schaefte(m)} davon. Dir genügten sechzehn Karten.` : wechsel(m) < 0.5 ? 'Weich ist er, denn die Fäden wechseln selten die Seite.' : 'Keine der drei Grundbindungen, aber ein brauchbares Gewebe.'}`,
      art: 'gut',
    });
  }, [loese]);

  const weben = (): void => {
    if (laeuft) return setLaeuft(false);
    const s = w.current;
    s.zug = null;
    setZieht(false);
    klang('presse');
    if (s.frisch >= Math.max(2 * s.muster.n, s.sichtbar)) s.frisch = 0;
    if (ruhe) {
      while (s.frisch < Math.max(2 * s.muster.n, s.sichtbar)) schuss();
      return gewebt();
    }
    setLaeuft(true);
  };
  const ziehe = (): void => {
    w.current.zug = 0;
    klang('schalter');
    if (ruhe) {
      w.current.zug = 1;
      return gezogen();
    }
    setZieht(true);
  };
  const male = useCallback<Male>(
    (c, b, h, dt) => {
      const s = w.current;
      s.sichtbar = rahmen(b, h, s.muster.n).reihen;
      s.wenden = wenden;
      s.marke = marke;
      if (laeuft) {
        const tempo = Math.min(7, 1.4 + s.frisch * 0.28);
        s.q += dt * tempo;
        while (s.q >= 1) {
          s.q -= 1;
          schuss();
          if (s.frisch % 2) klang('tick');
          if (s.frisch >= Math.max(2 * s.muster.n, s.sichtbar)) {
            s.q = 0;
            queueMicrotask(gewebt);
            break;
          }
        }
      }
      if (zieht && s.zug !== null) {
        s.zug += dt / 1.3;
        if (s.zug >= 1) {
          s.zug = 1;
          queueMicrotask(gezogen);
        }
      }
      zeichne(c, b, h, s, farbe);
    },
    [farbe, gewebt, gezogen, laeuft, marke, wenden, zieht],
  );
  const loche = (x: number, y: number, an: boolean): void => {
    const m = w.current.muster;
    if (steigt(m, x, y) === an) return;
    klang('klick');
    aendere(setze(m, x, y, an));
  };
  const tippe = (z: Zeiger, b: number, h: number): void => {
    const s = w.current,
      p = stelle(rahmen(b, h, s.muster.n), z.x, z.y);
    if (z.art === 'auf' || z.art === 'raus') return void (s.malt = null);
    if (!p) return;
    if (z.art === 'ab') {
      setMarke(null);
      s.malt = !steigt(s.muster, ...p);
      loche(...p, s.malt);
    } else if (z.art === 'zug' && s.malt !== null) loche(...p, s.malt);
  };
  const taste = (e: KeyboardEvent): void => {
    const [x, y] = marke ?? [0, 0],
      n = muster.n,
      wege: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      },
      v = wege[e.key];
    if (v) setMarke(marke ? [klemme(x + v[0], 0, n - 1), klemme(y + v[1], 0, n - 1)] : [0, 0]);
    else if (e.key === 'Enter' || e.key === ' ') {
      if (!marke) setMarke([0, 0]);
      loche(x, y, !steigt(muster, x, y));
    } else return;
    e.preventDefault();
  };
  useEffect(() => void (marke && marke.some((v) => v >= muster.n) && setMarke(null)), [marke, muster.n]);

  const lang = laengste(muster),
    geht = !lose(muster),
    ort = marke
      ? ` Karte ${marke[1] + 1}, Faden ${marke[0] + 1}: ${steigt(muster, ...marke) ? 'Loch' : 'kein Loch'}.`
      : '';
  return (
    <>
      <Tisch>
        <Flaeche
          label={`Links ${muster.n} Lochkarten zu je ${muster.n} Stellen, rechts der Stoff, der daraus entsteht.${ort} Pfeiltasten wählen eine Stelle, die Eingabetaste locht sie oder verschließt sie wieder.`}
          male={male}
          laeuft={laeuft || zieht}
          onZeiger={tippe}
          ziehen
          cursor="pointer"
          tabIndex={0}
          onKeyDown={taste}
        />
      </Tisch>
      <Griffe>
        <Reihe>
          <Knopf art="haupt" onClick={weben} disabled={zieht}>
            {laeuft ? 'Anhalten' : 'Weben'}
          </Knopf>
          <Knopf onClick={ziehe} disabled={laeuft || zieht || !bereit}>
            Am Stoff ziehen
          </Knopf>
        </Reihe>
        <Schalter an={wenden} onWechsel={setWenden}>
          Rückseite
        </Schalter>
      </Griffe>
      <Steuerung>
        <Segmente
          label="Karten bis zur Wiederholung"
          wert={String(muster.n)}
          optionen={RAPPORT.map((n) => ({ wert: String(n), name: String(n) }))}
          onWahl={(n) => {
            klang('klick');
            aendere(aufGroesse(muster, Number(n)));
            setBefund({
              text:
                Number(n) === 16
                  ? 'Sechzehn Karten, genug für ein Bild. Zeichne selbst, oder nimm eine der Vorlagen.'
                  : `Nach ${n} Karten und ${n} Fäden beginnt das Muster von vorn. Der weiße Rahmen zeigt, was du bestimmst.`,
            });
          }}
        />
        <Befund art={befund.art}>{befund.text}</Befund>
        <Reihe>
          <Knopf klein onClick={() => (klang('klick'), aendere(leer(muster.n)))}>
            Leeren
          </Knopf>
          <Knopf klein onClick={() => (klang('klick'), aendere(umgekehrt(muster)))}>
            Umkehren
          </Knopf>
          {muster.n === 16 && (
            <Knopf
              klein
              disabled={!zuLang(muster).length}
              onClick={() => {
                klang('klick');
                aendere(abbinden(muster));
                setBefund({
                  text: `Bindungspunkte gesetzt. Kein Faden überspringt jetzt mehr als ${GRENZE} andere. Das Bild bleibt erkennbar, weil die Punkte verstreut liegen.`,
                });
              }}
            >
              Lange Fäden abbinden
            </Knopf>
          )}
        </Reihe>
        {muster.n === 16 && (
          <Gruppe titel="Vorlagen">
            <Reihe>
              {(Object.keys(MOTIVE) as Motiv[]).map((k) => (
                <Knopf
                  key={k}
                  klein
                  onClick={() => {
                    klang('klick');
                    aendere(MOTIVE[k]);
                    setBefund({
                      text: 'So sieht die Zeichnung aus, bevor ein Weber sie gesehen hat. Webe sie und zieh daran.',
                    });
                  }}
                >
                  {MOTIVNAME[k]}
                </Knopf>
              ))}
            </Reihe>
          </Gruppe>
        )}
        <Messwerte>
          <Messwert
            name="Wechsel zwischen oben und unten"
            wert={`${zahl(wechsel(muster) * 100, 0)} %`}
            einheit="der Kreuzungen"
            anteil={wechsel(muster)}
          />
          <Messwert
            name="Längster freier Faden"
            wert={lang === Infinity ? 'ohne Ende' : lang === 1 ? 'keiner' : `über ${lang} andere`}
            warnung={lang > GRENZE || !geht}
          />
          <Messwert name="Nötige Schäfte ohne Karten" wert={zahl(schaefte(muster))} />
          <Messwert name="Mögliche Karten" wert={zahl(2 ** muster.n)} einheit={`bei ${muster.n} Stellen`} />
        </Messwerte>
      </Steuerung>
    </>
  );
}
