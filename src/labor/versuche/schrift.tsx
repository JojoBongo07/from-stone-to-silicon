import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme, weich } from '../../core/zahlen.ts';
import { zufall } from '../../core/zufall.ts';
import { Knopf, Regler, Segmente, cx } from '../../ui/index.tsx';
import { Flaeche, type Male, type Zeiger } from '../flaeche.tsx';
import {
  HOECHSTE,
  SYSTEME,
  kern60,
  raetsel,
  stellen,
  system,
  zeichen,
  type Stelle,
  type SystemId,
} from '../modelle/zahlschrift.ts';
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
import { zeichneZahl, type Kasten } from './schrift.bild.ts';
import st from './schrift.module.css';

export const text: VersuchsText = {
  aufgaben: {
    kurz: 'Finde eine Zahl, für die man in Ägypten nur ein Zeichen brauchte und wir vier.',
    gleich: 'Stell in Keilschrift eine Zahl ein, die genauso aussieht wie die 1.',
    knuepfen: 'Knüpfe 304 in die Schnur. Wie zeigt ein Quipu, dass es keine Zehner gibt?',
    schieben: 'Nimm eine Zahl so mal, dass alle Zeichen gleich bleiben und nur eine Stelle weiterrücken.',
    lesen: 'Lies drei Zahlen richtig, jede in einer anderen Schrift.',
  },
  erklaerung: [
    'Wer Zahlen aufschreibt, muss sich entscheiden: Wenige Zeichen lernen und lange Zahlen schreiben, oder viele lernen und kurz schreiben. Die Schriften hier haben darauf sehr verschiedene Antworten gefunden. Ägypten wiederholt Bilder, Babylon kommt mit zwei Abdrücken eines Griffels aus, wir merken uns zehn Ziffern.',
    'Der entscheidende Einfall heißt Stellenwert: Dasselbe Zeichen zählt mehr, je weiter links oder oben es steht. Darauf kamen Menschen mehrmals und an weit entfernten Orten, in Mesopotamien, China, Indien, Mittelamerika und den Anden. Wie viel eine Stelle bündelt, ist Gewohnheit: sechzig, zwanzig, zehn oder zwei.',
    'Mit den Stellen kam ein neues Problem. Was schreibt man, wenn eine leer ist? In Babylon blieb lange nur eine Lücke, erst in den letzten Jahrhunderten vor Christus setzten Schreiber dort regelmäßig ein Trennzeichen. Die Maya malten eine Muschel. In Indien wurde aus dem Platzhalter eine Zahl, mit der man rechnen kann. Brahmagupta beschrieb 628, was dabei herauskommt.',
    'Stellen machen das Rechnen leicht. Mal zehn heißt bei uns: eine Null anhängen. In Keilschrift geht das genauso mit sechzig und im Computer mit zwei. Unsere Uhr zählt bis heute babylonisch, sechzig Sekunden und sechzig Minuten.',
  ],
  vereinfacht:
    'Die Zeichen sind nachgezeichnet und keine Kopien einzelner Funde. In den erhaltenen Texten der Maya stehen Stellen meist für Tage, und dort zählt die dritte Stelle 360 statt 400, fast ein Jahr. Hier zählt sie glatt 20 mal 20. Ägyptische Schreiber benutzten im Alltag eine schnellere Schrift, die für jede Zahl von 1 bis 9 ein eigenes Zeichen hatte. Rechenstäbchen lagen ursprünglich lose auf dem Tisch, die Felder dienen nur der Übersicht.',
  quellen: [
    'chrisomalis-2010',
    'robson-2009',
    'imhausen-2016',
    'lam-2016',
    'closs-1996',
    'locke-1912',
    'plofker-2008',
  ],
};

const NAME: Record<SystemId, string> = {
  aegypten: 'Ägypten',
  keil: 'Keilschrift',
  staebchen: 'Stäbchen',
  maya: 'Maya',
  ziffern: 'Ziffern',
  quipu: 'Quipu',
  binaer: 'Binär',
};
const HERKUNFT: Record<SystemId, string> = {
  aegypten: 'Hieroglyphen, seit etwa 3200 v. Chr.',
  keil: 'Mesopotamien, seit etwa 2000 v. Chr.',
  staebchen: 'China, seit dem 5. bis 3. Jahrhundert v. Chr.',
  maya: 'Mittelamerika, seit dem 1. Jahrhundert v. Chr.',
  ziffern: 'Indien, seit der Mitte des 1. Jahrtausends',
  quipu: 'Anden, vor allem im Inkareich des 15. Jahrhunderts',
  binaer: 'Leibniz 1703, heute in jedem Computer',
};
const WIE: Record<SystemId, string> = {
  aegypten:
    'Ein Strich zählt eins, ein Bügel zehn, eine Seilrolle hundert, eine Lotuspflanze tausend. Jedes Bild steht so oft da, wie man es braucht. Die Reihenfolge ändert den Wert nicht, und eine Null braucht niemand.',
  keil: 'Der schmale Keil zählt eins, der Winkel zehn. Bis 59 wird einfach gezählt, dann beginnt links eine neue Stelle. Jeder Keil dort ist sechzigmal so viel wert.',
  staebchen:
    'Ein Stäbchen zählt eins, ein quer gelegtes darüber fünf. Einer stehen, Zehner liegen, Hunderter stehen wieder. So bleibt auf dem Tisch erkennbar, wo eine Stelle aufhört. Eine leere Stelle bleibt frei.',
  maya: 'Ein Punkt zählt eins, ein Balken fünf, die Muschel null. Die Stellen wachsen nach oben, jede ist zwanzigmal so viel wert wie die darunter.',
  ziffern:
    'Zehn Zeichen, jedes für eine ganze Menge auf einmal. Deshalb bleiben Zahlen kurz. Von Indien kamen sie über Bagdad nach Europa.',
  quipu:
    'Zahlen zum Anfassen. Einzelne Knoten stehen für Tausender, Hunderter und Zehner. Ganz unten sitzt für die Einer ein langer Knoten, dessen Windungen man zählt, und für die 1 ein Achterknoten. Fehlt eine Stelle, bleibt die Schnur glatt.',
  binaer:
    'Nur an und aus. Jede Stelle zählt doppelt so viel wie die rechts daneben. Die Zahlen werden lang, aber ein Schalter genügt, um ein Zeichen zu speichern.',
};
const FORMEN: Record<SystemId, string> = {
  aegypten: '4 bis 9 999',
  keil: '2',
  staebchen: '1',
  maya: '3',
  ziffern: '10',
  quipu: '3',
  binaer: '2',
};
const FAKTOREN = [2, 10, 20, 60];

/** Stellen für die große Ansicht; `offen` heißt, vorn ist noch eine unbenutzte Stelle angeboten */
function ansicht(id: SystemId, n: number, lesen: boolean): { st: Stelle[]; offen: boolean } {
  if (lesen) return { st: stellen(id, n), offen: false };
  if (id === 'aegypten' || id === 'staebchen' || id === 'quipu')
    return { st: stellen(id, n, 4), offen: false };
  const s = stellen(id, n),
    wert = s[0]!.wert * system(id).basis,
    offen = n > 0 && wert <= HOECHSTE;
  return { st: offen ? [{ wert, ziffer: 0 }, ...s] : s, offen };
}
const summe = (id: SystemId, n: number): string =>
  stellen(id, n)
    .filter((s) => s.ziffer)
    .map((s) =>
      s.wert === 1 ? zahl(s.ziffer) : id === 'binaer' ? zahl(s.wert) : `${zahl(s.ziffer)} × ${zahl(s.wert)}`,
    )
    .join(' + ');

interface Lage {
  text: string;
  art: 'gut' | 'schlecht' | null;
}
function befund(id: SystemId, n: number, mal: number | null): Lage {
  const y = system(id),
    s = stellen(id, n),
    z = zeichen(id, n),
    innen = s.slice(0, -1).some((q) => !q.ziffer);
  if (mal !== null) {
    if (id === 'aegypten' && mal === 10)
      return {
        text: 'Jedes Bild wird gegen das nächsthöhere getauscht: aus Strichen werden Bügel, aus Bügeln Seilrollen. Stellen gibt es hier nicht, also kann auch nichts rücken.',
        art: null,
      };
    if (y.stellenwert && mal === y.basis)
      return {
        text: `Kein Zeichen hat sich geändert, alle sind nur eine Stelle weitergerückt. In dieser Schrift ist mal ${mal} so leicht wie bei uns eine angehängte Null.`,
        art: 'gut',
      };
    return {
      text: y.stellenwert
        ? `Mal ${mal} wirft hier alles durcheinander. Eine Stelle bündelt in dieser Schrift ${y.basis}.`
        : `Mal ${mal} heißt hier: alles neu abzählen und bündeln.`,
      art: null,
    };
  }
  if (!n)
    return {
      text: y.null
        ? id === 'maya'
          ? 'Eine Muschel, ganz allein. Sie steht für nichts und ist trotzdem ein Zeichen.'
          : id === 'binaer'
            ? 'Aus. Auch das ist eine Nachricht.'
            : 'Eine Null, ganz allein. Ein Zeichen für nichts.'
        : 'Es steht nichts da. Für null hat diese Schrift kein Zeichen.',
      art: null,
    };
  if (id === 'keil' && n % 60 === 0) {
    const k = kern60(n);
    return {
      text: `Das kann ${zahl(k)} heißen, ${zahl(k * 60)} oder ${zahl(k * 3600)}. Für die leere Stelle am Ende gibt es kein Zeichen, sie ist einfach nicht da. Was gemeint ist, verrät nur der Zusammenhang.`,
      art: 'gut',
    };
  }
  if (id === 'keil' && innen)
    return {
      text: `Zwischen den Stellen bleibt eine Lücke. Wer eng schreibt, macht aus ${zahl(n)} schnell ${zahl(s.filter((q) => q.ziffer).reduce((a, q) => a * 60 + q.ziffer, 0))}.`,
      art: null,
    };
  if (id === 'aegypten' && z === 1 && n >= 1000)
    return {
      text: 'Eine Lotuspflanze, fertig. Wir schreiben dafür vier Ziffern, drei davon nur, um Plätze frei zu halten.',
      art: 'gut',
    };
  if (id === 'aegypten' && z > 18)
    return {
      text: `${z} Zeichen für eine einzige Zahl. Zum Lesen genügt ein Blick auf die Gruppen, zum Schreiben braucht es Geduld.`,
      art: null,
    };
  if (id === 'quipu' && innen)
    return {
      text: `Die Schnur bleibt an einer Stelle glatt. Weil jede Stelle ihre feste Höhe hat, liest eine kundige Hand daraus sofort: ${summe(id, n)}.`,
      art: n === 304 ? 'gut' : null,
    };
  if (id === 'staebchen' && innen)
    return {
      text: 'Ein Feld bleibt leer. Auf dem Tisch ist das kein Problem, auf Papier schon. Später schrieb man dort einen Kreis.',
      art: null,
    };
  if (id === 'maya' && s.some((q) => !q.ziffer))
    return {
      text: `Eine Muschel hält den Platz frei. So bleibt ${zahl(n)} eindeutig: ${summe(id, n)}.`,
      art: null,
    };
  return {
    text:
      s.filter((q) => q.ziffer).length > 1
        ? `${summe(id, n)} ergibt ${zahl(n)}.`
        : `${zahl(n)}, geschrieben mit ${z === 1 ? 'einem einzigen Zeichen' : `${z} Zeichen`}.`,
    art: null,
  };
}

/** Kleines Vorschaubild einer Zahl */
function Bildchen({
  id,
  n,
  b,
  h,
  className,
}: {
  id: SystemId;
  n: number;
  b: number;
  h: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!,
      c = cv.getContext('2d')!,
      dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = b * dpr;
    cv.height = h * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, b, h);
    zeichneZahl(c, id, stellen(id, n), { x: 0, y: 0, b, h }, { mini: true });
  }, [id, n, b, h]);
  return <canvas ref={ref} className={className} style={{ aspectRatio: `${b} / ${h}` }} aria-hidden="true" />;
}

export default function Schrift() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const [modus, setModus] = useState<'schreiben' | 'lesen'>('schreiben');
  const [id, setId] = useState<SystemId>('keil');
  const [n, setN] = useState(205);
  const [mal, setMal] = useState<number | null>(null);
  const [platz, setPlatz] = useState<number | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  // Lesen
  const [frage, setFrage] = useState(0);
  const [eingabe, setEingabe] = useState('');
  const [antwort, setAntwort] = useState<number | null>(null);
  const [hilfe, setHilfe] = useState(false);
  const [gelesen, setGelesen] = useState<SystemId[]>([]);
  const wuerfel = useRef(zufall(Date.now() % 100000)),
    felder = useRef<Kasten[]>([]),
    zug = useRef<{ alt: Kasten[]; t: number } | null>(null);
  const lesen = modus === 'lesen',
    wert = lesen ? frage : n,
    richtig = lesen && antwort === frage;
  const { st: reihe, offen } = ansicht(id, wert, lesen);
  /** Position von links im Bild für eine Stelle, die von rechts gezählt wird */
  const vonLinks = (p: number): number => reihe.length - 1 - p;

  const setze = (v: number, faktor: number | null = null): void => {
    const neu = klemme(Math.round(v), 0, HOECHSTE);
    setN(neu);
    setMal(faktor);
    if (id === 'aegypten' && neu === 1000) loese('kurz');
    if (id === 'keil' && neu && kern60(neu) === 1 && neu > 1) loese('gleich');
    if (id === 'quipu' && neu === 304) loese('knuepfen');
  };
  const male_ = (k: number): void => {
    const passt = system(id).stellenwert && system(id).basis === k;
    klang(passt ? 'schalter' : 'tick');
    if (passt) {
      loese('schieben');
      if (!ruhe) {
        zug.current = { alt: [...felder.current].reverse(), t: 0 };
        setLaeuft(true);
      }
    }
    setze(n * k, k);
  };
  const dreh = (p: number, um: number): void => {
    const q = reihe[vonLinks(p)];
    if (!q) return;
    const { basis } = system(id);
    let neu = (q.ziffer + um + basis) % basis;
    if (n + (neu - q.ziffer) * q.wert > HOECHSTE)
      neu = um > 0 ? 0 : Math.floor((HOECHSTE - (n - q.ziffer * q.wert)) / q.wert);
    klang('tick');
    setze(n + (neu - q.ziffer) * q.wert);
  };
  const neueFrage = (y: SystemId): void => {
    setFrage(raetsel(y, wuerfel.current));
    setEingabe('');
    setAntwort(null);
    setHilfe(false);
  };
  const waehle = (y: SystemId): void => {
    klang('schalter');
    setId(y);
    setMal(null);
    setPlatz(null);
    if (lesen) neueFrage(y);
    // Die Aufgaben gelten auch, wenn erst die Zahl und dann die Schrift gewählt wird
    else {
      if (y === 'aegypten' && n === 1000) loese('kurz');
      if (y === 'keil' && n > 1 && kern60(n) === 1) loese('gleich');
      if (y === 'quipu' && n === 304) loese('knuepfen');
    }
  };
  const wechsle = (m: 'schreiben' | 'lesen'): void => {
    setModus(m);
    setPlatz(null);
    if (m === 'lesen') {
      const y = id === 'ziffern' ? 'keil' : id;
      setId(y);
      neueFrage(y);
    }
  };
  const pruefe = (e: FormEvent): void => {
    e.preventDefault();
    const v = Number(eingabe.replace(/\D/g, ''));
    if (!eingabe.trim() || !Number.isFinite(v)) return;
    setAntwort(v);
    if (v !== frage) return klang('dumpf');
    klang('gelungen');
    if (gelesen.includes(id)) return;
    const neu = [...gelesen, id];
    setGelesen(neu);
    if (neu.length >= 3) loese('lesen');
  };

  const male: Male = (c, b, h, dt) => {
    const eng = b < 560,
      unten = eng ? 58 : 128,
      rand = eng ? 14 : Math.max(40, b * 0.09),
      oben = eng ? 12 : 44;
    const hoch = h - oben - unten - (eng ? 4 : 18),
      k = { x: rand, y: oben, b: b - 2 * rand, h: hoch };
    // Breite Schriftträger sollen auf großen Flächen nicht riesig werden
    if (id !== 'quipu' && id !== 'maya' && !eng) {
      const soll = Math.min(hoch, (b - 2 * rand) * 0.56);
      k.y += (hoch - soll) / 2;
      k.h = soll;
    }
    const z = zug.current;
    if (z) {
      z.t += dt / 0.55;
      if (z.t >= 1) {
        zug.current = null;
        setLaeuft(false);
      }
    }
    const rest = z ? 1 - weich(klemme(z.t, 0, 1)) : 0;
    felder.current = zeichneZahl(c, id, reihe, k, {
      werte: !lesen || richtig || hilfe,
      offen,
      gewaehlt: platz === null || lesen ? null : vonLinks(platz),
      ...(z && {
        rueck: (i: number, f: Kasten) => {
          const a = z.alt[reihe.length - 2 - i];
          return a
            ? ([(a.x + a.b / 2 - f.x - f.b / 2) * rest, (a.y + a.h / 2 - f.y - f.h / 2) * rest] as const)
            : ([0, 0] as const);
        },
      }),
    });
  };
  const treffer = (x: number, y: number): number | null => {
    const i = felder.current.findIndex((f) => x >= f.x && x <= f.x + f.b && y >= f.y && y <= f.y + f.h);
    return i < 0 ? null : reihe.length - 1 - i;
  };
  const ab = useRef<{ p: number; x: number; y: number } | null>(null);
  const zeiger = (z: Zeiger): void => {
    if (lesen) return;
    const p = z.art === 'raus' ? null : treffer(z.x, z.y);
    if (z.art === 'ab') ab.current = p === null ? null : { p, x: z.x, y: z.y };
    else if (z.art === 'auf') {
      const a = ab.current;
      ab.current = null;
      if (a && a.p === p && Math.hypot(a.x - z.x, a.y - z.y) < 12) dreh(p, 1);
      if (!z.maus) return setPlatz(null);
    }
    if (z.maus || z.art === 'ab') setPlatz(p);
  };
  const taste = (e: KeyboardEvent): void => {
    if (lesen) return;
    const max = reihe.length - 1,
      p = platz ?? 0;
    if (e.key === 'ArrowLeft') setPlatz(Math.min(max, platz === null ? 0 : p + 1));
    else if (e.key === 'ArrowRight') setPlatz(Math.max(0, p - 1));
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      setPlatz(p);
      dreh(p, e.key === 'ArrowUp' ? 1 : -1);
    } else return;
    e.preventDefault();
  };

  const lage: Lage = !lesen
    ? befund(id, n, mal)
    : richtig
      ? {
          text: `Richtig gelesen: ${summe(id, frage)} ergibt ${zahl(frage)}. ${gelesen.length < 3 ? `Noch ${gelesen.length === 1 ? 'zwei andere Schriften' : 'eine andere Schrift'}.` : ''}`,
          art: 'gut',
        }
      : antwort !== null
        ? {
            text: `Das ist nicht ${zahl(antwort)}. Unten siehst du, wie ${zahl(antwort)} hier aussieht. Vergleich die beiden.`,
            art: 'schlecht',
          }
        : { text: 'Welche Zahl steht hier? Wie die Schrift funktioniert, liest du weiter unten.', art: null };
  const farbe = epochenfarbe('erz').flint,
    y = system(id);

  return (
    <>
      <Tisch>
        <Flaeche
          label={
            lesen
              ? `Eine unbekannte Zahl, geschrieben in: ${NAME[id]}`
              : `${zahl(n)}, geschrieben in: ${NAME[id]}. ${n ? summe(id, n) : 'nichts'}. Pfeiltasten links und rechts wählen eine Stelle, hoch und runter ändern sie.`
          }
          male={male}
          laeuft={laeuft}
          onZeiger={(z) => zeiger(z)}
          cursor={!lesen && platz !== null ? 'pointer' : 'default'}
          tabIndex={lesen ? undefined : 0}
          onKeyDown={taste}
        />
        <div
          className={st.leiste}
          role="group"
          aria-label="Zahlschrift"
          style={{ '--marke': farbe } as React.CSSProperties}
        >
          {SYSTEME.filter((q) => !lesen || q.id !== 'ziffern').map((q) => (
            <button
              key={q.id}
              type="button"
              aria-pressed={q.id === id}
              onClick={() => waehle(q.id)}
              aria-label={NAME[q.id]}
            >
              <Bildchen id={q.id} n={lesen ? 23 : n} b={112} h={66} />
              <span aria-hidden="true">{NAME[q.id]}</span>
            </button>
          ))}
        </div>
      </Tisch>
      <Griffe>
        {lesen ? (
          <form className={st.frage} onSubmit={pruefe}>
            <label htmlFor="gelesen">Welche Zahl ist das?</label>
            <input
              id="gelesen"
              inputMode="numeric"
              autoComplete="off"
              value={eingabe}
              maxLength={5}
              disabled={richtig}
              onChange={(e) => setEingabe(e.target.value.replace(/[^\d\s]/g, ''))}
            />
            {richtig ? (
              <Knopf art="haupt" onClick={() => neueFrage(id)}>
                Nächste Zahl
              </Knopf>
            ) : (
              <Knopf art="haupt" type="submit">
                Prüfen
              </Knopf>
            )}
            {!richtig && antwort !== null && !hilfe && (
              <Knopf art="still" onClick={() => setHilfe(true)}>
                Stellen zeigen
              </Knopf>
            )}
          </form>
        ) : (
          <>
            <Regler label="Zahl" wert={n} min={0} max={HOECHSTE} text={zahl(n)} onWert={(v) => setze(v)} />
            <Reihe>
              {FAKTOREN.map((k) => (
                <Knopf key={k} klein disabled={!n || n * k > HOECHSTE} onClick={() => male_(k)}>
                  mal {k}
                </Knopf>
              ))}
            </Reihe>
          </>
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Aufgabe"
          wert={modus}
          optionen={[
            { wert: 'schreiben', name: 'Schreiben' },
            { wert: 'lesen', name: 'Lesen' },
          ]}
          onWahl={wechsle}
        />
        <Befund art={lage.art}>{lage.text}</Befund>
        {lesen && antwort !== null && !richtig && (
          <figure className={cx(st.vergleich)}>
            <Bildchen id={id} n={antwort} b={240} h={140} />
            <figcaption>So sieht {zahl(antwort)} aus.</figcaption>
          </figure>
        )}
        <Gruppe titel={NAME[id]}>
          <p className={cx('lese', st.wie)}>
            {HERKUNFT[id].replace(/\.?$/, '.')} {WIE[id]}
          </p>
          <Messwerte>
            <Messwert name="Eine Stelle bündelt" wert={y.stellenwert ? y.basis : 'keine Stellen'} />
            <Messwert name="Zeichen zum Lernen" wert={FORMEN[id]} />
            {!lesen && <Messwert name="Zeichen in dieser Zahl" wert={zeichen(id, n)} />}
          </Messwerte>
          {!lesen && <p className={st.tipp}>Tipp auf eine Stelle im Bild, um sie hochzuzählen.</p>}
        </Gruppe>
      </Steuerung>
    </>
  );
}
