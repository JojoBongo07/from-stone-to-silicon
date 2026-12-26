import { useCallback, useEffect, useRef, useState } from 'react';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import {
  ORTE,
  PENDEL0,
  WAAG0,
  gOrt,
  pendelschlag,
  tag,
  waagschlag,
  type OrtId,
  type Pendel,
  type Waag,
} from '../modelle/uhr.ts';
import {
  Befund,
  Griffe,
  Gruppe,
  Leinwand,
  Messwert,
  Messwerte,
  Steuerung,
  Tisch,
  useLabor,
  useProgramm,
} from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import { baue, type Uhrenbank, type Welche } from './uhr.bild.ts';
import s from './uhr.module.css';

export const text: VersuchsText = {
  aufgaben: {
    waag: 'Gib der Uhr mit der Waag das doppelte Antriebsgewicht und warte einen Tag.',
    masse: 'Mach beim Pendel Antrieb und Linse doppelt so schwer. Wie viel ändert das?',
    sekunde: 'Stelle das Pendel in Paris so ein, dass die Uhr am Tag höchstens zehn Sekunden falsch geht.',
    cayenne: 'Bring die gestellte Pendeluhr nach Cayenne in Südamerika und richte sie dort neu ein.',
  },
  erklaerung: [
    'Jede mechanische Uhr zählt etwas, das sich wiederholt. Ein Gewicht treibt die Räder, und die Hemmung lässt sie nur Zahn für Zahn weiterrücken. Wie gut die Uhr geht, hängt davon ab, was den Takt vorgibt.',
    'Die ersten Räderuhren Europas hatten eine Waag, einen Balken, den das Steigrad hin und her stößt. Sie hat keinen eigenen Takt. Mehr Antrieb macht sie schneller, zähes Öl langsamer. Eine Viertelstunde Fehler am Tag war üblich.',
    'Ein Pendel bringt seinen Takt mit. Bei kleinem Ausschlag hängt die Dauer einer Schwingung nur von der Länge und von der Schwerkraft ab, nicht vom Gewicht. Christiaan Huygens baute 1656 ein Pendel in eine Uhr. Aus Minuten Fehler am Tag wurden Sekunden.',
    'Ein Tag hat 86 400 Sekunden. Ist jeder Schlag nur um ein Tausendstel zu lang, fehlt am nächsten Tag schon fast anderthalb Minuten. Darum lässt sich eine Uhr nur prüfen, indem man wartet. Uhrmacher verglichen sie mit dem Lauf der Sterne.',
    'So fiel Jean Richer 1672 in Cayenne auf, dass seine Pariser Uhr täglich rund zweieinhalb Minuten nachging. Er musste das Pendel um fast drei Millimeter kürzen. Isaac Newton las daraus, dass die Schwere am Äquator geringer und die Erde an den Polen abgeplattet ist.',
  ],
  vereinfacht:
    'Die Räderwerke sind größer gebaut als in Wirklichkeit, das Pendel hat seine wahre Länge. Wie stark die Waaguhr von Tag zu Tag schwankt, ist gewürfelt, in der Größe, die für frühe Räderuhren überliefert ist. Wärme und Luftwiderstand bleiben außen vor. Für Cayenne ergibt die Rechnung gut zwei Minuten, Richer maß etwas mehr.',
  quellen: ['landes-1983', 'dohrn-1996', 'miles-1989', 'denny-2010', 'olmsted-1942', 'moritz-2000'],
};

const ORT: Record<OrtId, string> = { paris: 'Paris', cayenne: 'Cayenne', pello: 'Lappland' };
interface Eintrag {
  tag: number;
  aufbau: string;
  fehler: number;
}
interface Stand {
  ort: OrtId;
  l: number;
  schwer: boolean;
}
/** Dauer in Worten; über einer Stunde ohne Sekunden, bei der Waag ohnehin nur Minuten */
function dauer(x: number, grob: boolean): string {
  const a = Math.round(Math.abs(x)),
    h = Math.floor(a / 3600),
    m = Math.floor((a % 3600) / 60);
  if (h) return `${h} h ${m} min`;
  if (grob) return `${Math.round(a / 60)} min`;
  return m ? `${m} min ${a % 60} s` : `${a} s`;
}
const gehtText = (x: number, grob: boolean): string =>
  Math.abs(x) < (grob ? 30 : 0.5) ? 'genau' : `${dauer(x, grob)} ${x > 0 ? 'vor' : 'nach'}`;
const mm = (l: number): string => `${zahl(l * 1000, 1)} mm`;

export default function Uhr() {
  const { loese } = useLabor();
  const farbe = epochenfarbe('mass').flint;
  const [uhr, setUhr] = useState<Welche>('waag');
  const [nah, setNah] = useState(false);
  const [waag, setWaag] = useState<Waag>(WAAG0);
  const [pendel, setPendel] = useState<Pendel>(PENDEL0);
  const [ort, setOrt] = useState<OrtId>('paris');
  const [wartet, setWartet] = useState(false);
  const [buch, setBuch] = useState<Record<Welche, Eintrag[]>>({ waag: [], pendel: [] });
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Links stößt ein Rad einen Balken hin und her, rechts schwingt ein Pendel. Beide Uhren sind auf die Sonne gestellt. Lass einen Tag vergehen.',
  });
  const tage = useRef(0);
  const vorher = useRef<Stand | null>(null);
  const r = useProgramm<Uhrenbank>(useCallback((u) => baue(u, farbe), [farbe]));
  const g = gOrt(ort);

  useEffect(() => r.p.current?.stelle(waag, pendel), [waag, pendel, r.da, r.p]);
  useEffect(
    () => r.p.current?.schlaege(waagschlag(waag), pendelschlag(pendel, g)),
    [waag, pendel, g, r.da, r.p],
  );
  useEffect(() => r.p.current?.zeige(uhr, nah), [uhr, nah, r.da, r.p]);
  useEffect(() => {
    const p = r.p.current;
    if (p) p.onSchlag = (w) => void (w === uhr && klang('tick'));
  }, [uhr, r.da, r.p]);

  const urteile = (f: Record<Welche, number>, w: Waag, p: Pendel, o: OrtId): void => {
    setWartet(false);
    const n = ++tage.current;
    setBuch((b) => ({
      waag: [
        { tag: n, aufbau: `${zahl(w.antrieb, 1)} kg, Arm ${zahl(w.arm * 100, 0)} cm`, fehler: f.waag },
        ...b.waag,
      ].slice(0, 6),
      pendel: [{ tag: n, aufbau: `${ORT[o]}, ${mm(p.l)}`, fehler: f.pendel }, ...b.pendel].slice(0, 6),
    }));
    const doppelt = w.antrieb >= 2 * WAAG0.antrieb,
      schwer = p.antrieb >= 2 * PENDEL0.antrieb && p.linse >= 2 * PENDEL0.linse,
      gut = Math.abs(f.pendel) <= 10;
    const alt = vorher.current,
      gleich = !!alt && alt.ort === o && alt.l === p.l;
    vorher.current = { ort: o, l: p.l, schwer };
    if (doppelt) loese('waag');
    if (schwer) loese('masse');
    if (gut && o === 'paris') loese('sekunde');
    if (gut && o === 'cayenne') loese('cayenne');
    klang(uhr === 'pendel' && gut ? 'gelungen' : 'schalter');
    if (uhr === 'waag') {
      if (Math.abs(f.waag) > 2400)
        return setBefund({
          text: `Die Waaguhr geht ${gehtText(f.waag, true)}. ${doppelt ? 'Doppelter Antrieb, und das Rad stößt den Balken um vierzig Prozent schneller hin und her.' : 'Wie schnell sie schlägt, folgt nur aus Trägheit und Antrieb.'} Einen eigenen Takt hat sie nicht.`,
          art: 'schlecht',
        });
      return setBefund({
        text: `Die Waaguhr geht ${gehtText(f.waag, true)}. Morgen kann es ganz anders sein, auch ohne dass du etwas verstellst: Reibung, Öl und Wetter reden mit.`,
      });
    }
    const k = `Die Pendeluhr geht ${Math.abs(f.pendel) < 0.5 ? 'auf die Sekunde genau' : gehtText(f.pendel, false)}. `;
    if (gut)
      return setBefund({
        text:
          k +
          (o === 'paris'
            ? `${mm(p.l)} sind die Länge des Sekundenpendels in Paris.`
            : `${mm(p.l)} braucht das Sekundenpendel hier, in Paris sind es 993,8 mm.`) +
          (schwer && !alt?.schwer ? ' Auch die doppelte Last ändert daran fast nichts.' : ''),
        art: 'gut',
      });
    if (schwer && !alt?.schwer && gleich)
      return setBefund({
        text: `${k}Das ist fast derselbe Wert wie zuvor. Schwerere Körper werden stärker angezogen, sind aber auch träger, beides hebt sich auf. Der stärkere Antrieb macht nur den Ausschlag größer.`,
      });
    if (o !== 'paris' && Math.abs(p.l - 0.9938) < 0.0006)
      return setBefund({
        text: `${k}In Paris ging sie mit derselben Pendellänge richtig. ${o === 'cayenne' ? 'Nahe am Äquator ist die Schwere etwas geringer, und das Pendel fällt langsamer zurück.' : 'Hier im Norden ist die Schwere etwas größer, und das Pendel fällt schneller zurück.'}`,
        art: 'schlecht',
      });
    setBefund({
      text: `${k}${f.pendel < 0 ? 'Jeder Schlag dauert einen Hauch zu lang. Ein kürzeres Pendel schwingt schneller.' : 'Jeder Schlag ist einen Hauch zu kurz. Ein längeres Pendel schwingt langsamer.'} ${Math.abs(f.pendel) > 20 ? 'Ein Zehntelmillimeter macht rund vier Sekunden am Tag aus.' : ''}`,
      art: 'schlecht',
    });
  };
  const warte = (): void => {
    const f = tag(pendel, waag, g, (tage.current + 1) * 131 + 7),
      p = r.p.current;
    klang('klick');
    if (!p) return urteile(f, waag, pendel, ort);
    setWartet(true);
    p.tag(f, () => urteile(f, waag, pendel, ort));
  };
  const letzter = buch[uhr][0];
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Zwei offene Räderuhren an einer Wand. Links die Uhr mit der Waag, rechts die Uhr mit dem Pendel, ${mm(pendel.l)} lang. Aufgestellt in ${ORT[ort]}.`}
        />
      </Tisch>
      <Griffe>
        <Knopf art="haupt" onClick={warte} disabled={wartet}>
          Einen Tag warten
        </Knopf>
        {uhr === 'waag' ? (
          <Regler
            label="Antriebsgewicht"
            wert={waag.antrieb}
            min={2}
            max={10}
            schritt={0.5}
            text={`${zahl(waag.antrieb, 1)} kg`}
            disabled={wartet}
            onWert={(antrieb) => setWaag((w) => ({ ...w, antrieb }))}
          />
        ) : (
          <Regler
            label="Pendellänge"
            wert={Math.round(pendel.l * 10000) / 10}
            min={980}
            max={1010}
            schritt={0.1}
            text={mm(pendel.l)}
            disabled={wartet}
            onWert={(l) => setPendel((p) => ({ ...p, l: l / 1000 }))}
          />
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Uhr"
          wert={uhr}
          optionen={[
            { wert: 'waag', name: 'Waag, ab etwa 1300' },
            { wert: 'pendel', name: 'Pendel, ab 1656' },
          ]}
          onWahl={(w) => {
            setUhr(w);
            setBefund({
              text:
                w === 'waag'
                  ? 'Das Kronrad stößt zwei Lappen an der senkrechten Spindel, einmal oben, einmal unten. Bei jedem Stoß kehrt der Balken um und drückt das Rad erst ein Stück zurück.'
                  : 'Der Anker lässt bei jedem Schlag einen halben Zahn durch. Das Rad hat dreißig Zähne und dreht sich in einer Minute einmal, deshalb sitzt der Sekundenzeiger direkt auf seiner Welle.',
            });
          }}
        />
        <Befund art={befund.art}>{befund.text}</Befund>
        <Schalter an={nah} onWechsel={setNah}>
          Hemmung aus der Nähe
        </Schalter>
        {uhr === 'waag' ? (
          <Gruppe titel="Waag">
            <Regler
              label="Abstand der Reiter von der Mitte"
              wert={Math.round(waag.arm * 100)}
              min={11}
              max={25}
              text={`${zahl(waag.arm * 100, 0)} cm`}
              disabled={wartet}
              onWert={(a) => setWaag((w) => ({ ...w, arm: a / 100 }))}
            />
          </Gruppe>
        ) : (
          <Gruppe titel="Pendel">
            <Regler
              label="Antriebsgewicht"
              wert={pendel.antrieb}
              min={1.5}
              max={9}
              schritt={0.5}
              text={`${zahl(pendel.antrieb, 1)} kg`}
              disabled={wartet}
              onWert={(antrieb) => setPendel((p) => ({ ...p, antrieb }))}
            />
            <Regler
              label="Linse am Pendel"
              wert={pendel.linse}
              min={1}
              max={8}
              schritt={0.5}
              text={`${zahl(pendel.linse, 1)} kg`}
              disabled={wartet}
              onWert={(linse) => setPendel((p) => ({ ...p, linse }))}
            />
            <Segmente
              label="Aufstellungsort"
              wert={ort}
              optionen={ORTE.map((o) => ({ wert: o.id, name: ORT[o.id] }))}
              onWahl={(o) => {
                if (wartet) return;
                setOrt(o);
                klang('klick');
                setBefund({ text: `Die Uhren hängen jetzt in ${ORT[o]}. Warte einen Tag und vergleiche.` });
              }}
            />
          </Gruppe>
        )}
        <Messwerte>
          <Messwert
            name="Ein Schlag"
            wert={zahl(uhr === 'waag' ? waagschlag(waag) : pendelschlag(pendel, g), 2)}
            einheit="s"
          />
          <Messwert
            name="Letzter Tag"
            wert={letzter ? gehtText(letzter.fehler, uhr === 'waag') : 'noch keiner'}
          />
        </Messwerte>
        <Gruppe titel="Gangbuch">
          {buch[uhr].length ? (
            <table className={s.gang}>
              <thead>
                <tr>
                  <th scope="col">Tag</th>
                  <th scope="col">Einstellung</th>
                  <th scope="col">Die Uhr geht</th>
                </tr>
              </thead>
              <tbody>
                {buch[uhr].map((e) => (
                  <tr key={e.tag}>
                    <td>{e.tag}</td>
                    <td>{e.aufbau}</td>
                    <td>{gehtText(e.fehler, uhr === 'waag')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={s.leer}>Nach dem ersten Tag steht hier, wie weit die Uhr falsch ging.</p>
          )}
        </Gruppe>
      </Steuerung>
    </>
  );
}
