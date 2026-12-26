import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { halteton, klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, strich, type Male, type Zeiger } from '../flaeche.tsx';
import { Kurve } from '../kurven.tsx';
import {
  KABEL,
  LEITUNG,
  VERKEHRT,
  ZEICHEN,
  buchstaben,
  gelesen,
  kommtAn,
  lesen,
  rc,
  sauber,
  strom,
  taktzeit,
  tasten,
  type Empfaenger,
} from '../modelle/telegraf.ts';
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
import {
  GRENZE,
  halbzeit,
  zeichneBand,
  zeichneBaum,
  zeichneEmpfang,
  zeichneLeitung,
  zeichneMeer,
  type Marke,
} from './telegraf.bild.ts';
import st from './telegraf.module.css';

export const text: VersuchsText = {
  aufgaben: {
    taste: 'Gib mit der Taste das Wort TEE.',
    lesen: 'Lass dir von drüben ein Wort schicken und lies es vom Streifen ab.',
    weit: 'Bring einen Buchstaben bei Regen 600 Kilometer weit, mit höchstens 60 Zellen je Station.',
    spiegel: 'Schick ein Wort mit mindestens fünf Wörtern je Minute durch das ganze Atlantikkabel.',
    quadrat:
      'Finde durch das ganze und durch das halbe Kabel ein hohes Tempo. Wie viel mehr schafft das halbe?',
  },
  erklaerung: [
    'Das Alphabet des Telegrafen ist nach Häufigkeit sortiert. Je größer ein Kreis im Bild, desto öfter kommt der Buchstabe in den Artikeln dieses Museums vor. Die großen stehen links, denn sie brauchen die wenigsten Takte. Im Schnitt kostet ein Buchstabe so fünfeinhalb Takte. Wären die Zeichen umgekehrt verteilt, wären es fast elf. Hundert Jahre später machte Claude Shannon aus diesem Gedanken eine Theorie, und jede gepackte Datei nutzt ihn.',
    'Ein langer Draht frisst den Strom. Bei Regen fließt zusätzlich an jedem Mast etwas in die Erde, und stärkere Batterien füttern dann vor allem diese Verluste. Das Relais löst das Problem anders. Der schwache Strom muss nur noch einen kleinen Schalter bewegen, der einen frischen Stromkreis schließt. Ob ein Zeichen zehn oder tausend Kilometer hinter sich hat, sieht man ihm danach nicht mehr an. Auf diesem Prinzip beruhen auch Computer.',
    'Im Meer half das nicht, denn auf dem Grund steht keine Station. Das Kabel ist mit Guttapercha umhüllt und liegt in leitendem Salzwasser. So lädt es sich auf wie ein langer Kondensator, und aus einem scharfen Zeichen wird eine flache Welle. William Thomson berechnete das 1855: Halb so lange Kabel sind viermal so schnell, denn mit der Länge wachsen Widerstand und Ladung zugleich.',
    'Mehr Spannung half nicht. 1858 jagte der Elektriker Wildman Whitehouse Stöße von Tausenden Volt in das erste Atlantikkabel, das schon beschädigt war, und machte es damit wohl nur schlimmer. Thomson las lieber genauer. Sein Spiegelgalvanometer warf einen Lichtfleck an die Wand, und geübte Augen erkannten schon am Zucken, ob drüben die Taste unten war.',
  ],
  vereinfacht: `Die Landleitung ist ein vier Millimeter dicker Eisendraht mit Batterien zu ${zahl(LEITUNG.volt, 2)} Volt je Zelle, das Relais braucht ${LEITUNG.noetig} Milliampere. Das Seekabel rechnet Thomsons Gleichung mit den Maßen von 1866. Gesendet wird überall mit einfachem Strom. In Wirklichkeit gab man im Seekabel Punkt und Strich als Strom in entgegengesetzter Richtung, das ging schneller.`,
  quellen: [
    'thomson-1855',
    'hunt-2021',
    'russell-1865',
    'eb-1911-telegraph',
    'shannon-1948',
    'bowers-2001',
    'standage-1998',
  ],
};

/** Sekunden je Takt beim Geben von Hand, und wie lange eine Pause den Buchstaben beendet */
const U = 0.16,
  PAUSE = 0.85;
const WOERTER = [
  'GOLD',
  'POST',
  'ZUG',
  'EIS',
  'UHR',
  'RAD',
  'OFEN',
  'GLAS',
  'STAHL',
  'DRAHT',
  'NEBEL',
  'HAFEN',
];
/** Das Tempo steigt am Regler in gleichen Verhältnissen von 0,5 bis 60 Wörtern je Minute */
const vonStufe = (i: number): number => {
  const w = 0.5 * 120 ** (i / 100);
  return w < 10 ? Math.round(w * 10) / 10 : Math.round(w);
};
const zuStufe = (w: number): number => (100 * Math.log(w / 0.5)) / Math.log(120);

interface Sendung {
  wort: string;
  takte: boolean[];
  T: number;
  k: number;
  km: number;
  tempo: number;
  wer: Empfaenger;
  gelesen: boolean[];
  versatz: number;
  ende: number;
  worte: { bei: number; b: string; gut: boolean }[];
  gut: boolean;
}
function sendung(wort: string, tempo: number, km: number, wer: Empfaenger): Sendung {
  const takte = tasten(wort),
    T = taktzeit(tempo),
    k = rc(km),
    g = gelesen(takte, T, k, wer),
    soll = buchstaben(takte);
  const worte = buchstaben(g.takte).map((q) => ({
    bei: ((q.von + q.bis) / 2) * T,
    b: q.b,
    gut: soll.some((r) => r.b === q.b && Math.abs(r.von - q.von) < 2),
  }));
  return {
    wort: lesen(takte),
    takte,
    T,
    k,
    km,
    tempo,
    wer,
    gelesen: g.takte,
    versatz: g.versatz,
    ende: takte.length * T + Math.max(g.versatz, 0.3 * k) + T,
    worte,
    gut: g.fehler === 0,
  };
}

export default function Telegraf() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const farbe = epochenfarbe('strom').flint;
  const [ort, setOrt] = useState<'land' | 'meer'>('land');
  // Über Land
  const [km, setKm] = useState(60);
  const [zellen, setZellen] = useState(20);
  const [relais, setRelais] = useState(0);
  const [nass, setNass] = useState(false);
  const [an, setAn] = useState('');
  const [aktiv, setAktiv] = useState(false);
  const [unten, setUnten] = useState(false);
  const [stumm, setStumm] = useState(false);
  const [fremd, setFremd] = useState<{ wort: string; nr: number; da: boolean } | null>(null);
  const [eingabe, setEingabe] = useState('');
  const [urteil, setUrteil] = useState<'richtig' | 'falsch' | null>(null);
  // Durchs Meer
  const [wort, setWort] = useState('TEE');
  const [tempo, setTempo] = useState(5);
  const [kabel, setKabel] = useState<number>(KABEL.lang);
  const [wer, setWer] = useState<Empfaenger>('relais');
  const [fahrt, setFahrt] = useState<Sendung | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [beste, setBeste] = useState<Partial<Record<Empfaenger, number>>>({});

  const q = useRef({
    druck: null as number | null,
    still: 0,
    zeichen: '',
    fertig: null as string | null,
    marken: [] as Marke[],
    worte: [] as { bei: number; b: string }[],
    kopf: 0,
    text: '',
    warte: [] as { an: boolean; takte: number }[],
    lauf: 0,
    ton: () => undefined as void,
    fremd: false,
    da: true,
    t: 0,
  });
  useEffect(() => {
    const z = q.current;
    return () => z.ton();
  }, []);
  const I = strom(zellen, km / (relais + 1), nass),
    da = kommtAn(zellen, km, relais, nass);

  const druecke = (): void => {
    const z = q.current;
    if (z.druck !== null) return;
    z.druck = 0;
    z.still = 0;
    z.fertig = null;
    z.da = da;
    z.ton();
    z.ton = halteton();
    if (da) {
      z.marken.push({ an: z.kopf, lang: 0 });
      if (z.marken.length > 60) z.marken.shift();
    }
    setUnten(true);
    setAktiv(true);
    if (!z.fremd) setStumm(!da);
  };
  const lasse = (): void => {
    const z = q.current;
    if (z.druck === null) return;
    const lang = z.druck / U < GRENZE ? 1 : 3,
      m = z.marken.at(-1);
    z.druck = null;
    z.still = 0;
    z.ton();
    z.ton = () => undefined;
    setUnten(false);
    if (!z.da) return;
    if (m) {
      m.lang = lang;
      z.kopf = m.an + lang + 1;
    }
    if (!z.fremd) z.zeichen += lang === 1 ? '.' : '-';
  };
  const buchstabe = (): void => {
    const z = q.current,
      b = ZEICHEN[z.zeichen] ?? '?',
      laenge = [...z.zeichen].length,
      vorn = z.marken.at(-laenge)?.an ?? z.kopf;
    z.fertig = z.zeichen;
    z.zeichen = '';
    z.worte.push({ bei: (vorn + z.kopf - 1) / 2, b: b === 'CH' ? 'Ch' : b });
    if (z.worte.length > 30) z.worte.shift();
    z.kopf += 2;
    z.text = (z.text + b).slice(-24);
    setAn(z.text);
    if (z.text.endsWith('TEE')) loese('taste');
    if (b !== '?' && km >= 600 && nass && zellen <= 60) loese('weit');
  };
  const leere = (): void => {
    const z = q.current;
    lasse();
    Object.assign(z, {
      zeichen: '',
      fertig: null,
      marken: [],
      worte: [],
      kopf: 0,
      text: '',
      warte: [],
      lauf: 0,
      fremd: false,
    });
    setAn('');
    setStumm(false);
    setFremd(null);
    setUrteil(null);
    setEingabe('');
  };
  /** Punkt oder Strich auf Knopfdruck, für alle, die nicht halten können oder wollen */
  const tippe = (takte: number): void => {
    const z = q.current;
    if (fremd) leere();
    z.warte.push({ an: true, takte }, { an: false, takte: 1 });
    setAktiv(true);
  };
  const hole = (): void => {
    const nr = fremd ? fremd.nr + 1 : Math.floor(Math.random() * WOERTER.length),
      w = WOERTER[nr % WOERTER.length]!,
      z = q.current;
    leere();
    z.fremd = true;
    let i = 0;
    const takte = tasten(w);
    while (i < takte.length) {
      let n = i;
      while (n < takte.length && takte[n] === takte[i]) n++;
      z.warte.push({ an: takte[i]!, takte: n - i });
      i = n;
    }
    z.warte.push({ an: false, takte: 1 });
    setFremd({ wort: w, nr, da });
    setAktiv(true);
  };
  const pruefe = (e: FormEvent): void => {
    e.preventDefault();
    if (!fremd || !eingabe.trim()) return;
    const ok = sauber(eingabe).trim() === fremd.wort;
    setUrteil(ok ? 'richtig' : 'falsch');
    klang(ok ? 'klick' : 'dumpf');
    if (ok) loese('lesen');
  };

  const sende = (): void => {
    const s = sendung(wort || 'TEE', tempo, kabel, wer),
      z = q.current;
    z.t = ruhe ? s.ende : 0;
    setFahrt(s);
    if (ruhe) ankommen(s);
    else setLaeuft(true);
    klang('schalter');
  };
  function ankommen(s: Sendung): void {
    setLaeuft(false);
    klang(s.gut ? 'klick' : 'dumpf');
    if (!s.gut || s.wort.length < 2) return;
    if (s.km >= 3400) {
      setBeste((b) => ({ ...b, [s.wer]: Math.max(b[s.wer] ?? 0, s.tempo) }));
      if (s.tempo >= 5) loese('spiegel');
    } else if (s.km <= KABEL.lang / 2 + 10 && s.tempo >= 3.5 * (beste[s.wer] ?? Infinity)) loese('quadrat');
  }
  const anders = (): void => {
    if (!laeuft) {
      setFahrt(null);
      q.current.t = 0;
    }
  };
  const raffung = fahrt ? Math.max(1, fahrt.ende / 9) : 1;

  const land: Male = (c, b, h, dt, t) => {
    const z = q.current,
      eng = b < 560,
      rand = eng ? 12 : 34;
    // Selbstläufer: Knöpfe Punkt und Strich oder eine Nachricht von drüben
    if (z.warte.length) {
      const s = z.warte[0]!;
      if (s.an && z.druck === null) druecke();
      z.lauf += dt;
      if (z.lauf >= s.takte * U) {
        if (s.an) lasse();
        else if (z.fremd) z.kopf += s.takte - 1;
        z.warte.shift();
        z.lauf = 0;
        z.still = 0;
      }
    }
    if (z.druck !== null) {
      z.druck += dt;
      const m = z.marken.at(-1);
      if (m && z.da) {
        m.lang = Math.min(3, z.druck / U);
        z.kopf = m.an + m.lang;
      }
    } else if (aktiv && !z.warte.length) {
      z.still += dt;
      if (z.zeichen && (z.still > PAUSE || z.zeichen.length > 4)) buchstabe();
      if (z.still > 2.2) setAktiv(false);
    }
    // Auf einem flachen Tisch geben Leitung und Streifen dem Zeichenbaum Platz ab
    const flach = !eng && h < 540,
      h1 = h * (eng ? 0.32 : flach ? 0.25 : 0.29),
      h2 = eng ? 34 : flach ? 42 : 62;
    zeichneLeitung(
      c,
      { x: rand, y: 0, b: b - 2 * rand, h: h1 },
      { km, relais, zellen, nass, druck: z.druck !== null, farbe, eng, t },
    );
    zeichneBand(
      c,
      { x: rand, y: h1 + (eng ? 10 : 16), b: b - 2 * rand, h: h2 },
      { marken: z.marken, kopf: z.kopf, worte: z.worte, eng, leer: 'Papierstreifen am anderen Ende' },
    );
    const y = h1 + h2 + (eng ? 20 : flach ? 30 : 40);
    zeichneBaum(
      c,
      { x: rand, y, b: b - 2 * rand, h: h - y - (eng ? 4 : 14) },
      {
        zeichen: z.zeichen,
        druck: z.druck !== null && !z.fremd ? z.druck / U : null,
        fertig: z.fertig,
        farbe,
        eng,
      },
    );
  };
  const meer: Male = (c, b, h, dt) => {
    const z = q.current,
      eng = b < 560,
      rand = eng ? 12 : 34,
      s = fahrt ?? sendung(wort || 'TEE', tempo, kabel, wer);
    if (laeuft && fahrt) {
      z.t += dt * raffung;
      if (z.t >= fahrt.ende) {
        z.t = fahrt.ende;
        ankommen(fahrt);
      }
    }
    const h1 = h * (eng ? 0.5 : 0.52),
      w = { takte: s.takte, T: s.T, k: s.k, t: fahrt ? z.t : -1, wer: s.wer, farbe, eng };
    zeichneMeer(c, { x: 0, y: 0, b, h: h1 }, { ...w, km: s.km, ganz: s.km > 3300 });
    strich(
      c,
      [
        [0, h1],
        [b, h1],
      ],
      TISCH.linie,
      1,
    );
    zeichneEmpfang(
      c,
      { x: rand, y: h1 + (eng ? 10 : 26), b: b - 2 * rand, h: h - h1 - (eng ? 14 : 44) },
      { ...w, gelesen: s.gelesen, versatz: s.versatz, ende: s.ende, worte: s.worte },
    );
  };
  const zeiger = (e: Zeiger): void => {
    if (ort !== 'land') return;
    if (e.art === 'ab') {
      if (fremd) leere();
      druecke();
    } else if (e.art === 'auf') lasse();
  };
  const taste =
    (ab: boolean) =>
    (e: KeyboardEvent): void => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (e.repeat) return;
      if (!ab) return lasse();
      if (fremd) leere();
      druecke();
    };

  const befund = (): { text: string; art: 'gut' | 'schlecht' | null } => {
    if (ort === 'meer') {
      if (!fahrt || laeuft)
        return {
          text: laeuft
            ? 'Oben zerfließt die Welle im Kabel, unten schreibt der Empfänger mit.'
            : 'Schick das Wort ab und sieh zu, wie der Strom unterwegs zerfließt.',
          art: null,
        };
      const vorher = beste[fahrt.wer],
        mal =
          vorher && fahrt.km < 3400 && fahrt.gut
            ? ` Das ist ${zahl(fahrt.tempo / vorher, 1)}-mal so viel wie durch das ganze Kabel.`
            : '';
      if (fahrt.gut)
        return {
          text: `${fahrt.wort} ist drüben richtig angekommen, mit ${zahl(fahrt.tempo, fahrt.tempo < 10 ? 1 : 0)} Wörtern je Minute.${mal}`,
          art: 'gut',
        };
      const was = lesen(fahrt.gelesen);
      return {
        text: `Gesendet ${fahrt.wort}, gelesen ${was || 'gar nichts'}. ${fahrt.wer === 'relais' ? 'Der Strom steigt und fällt zu langsam für das Relais. Gib langsamer oder lies mit dem Spiegel.' : 'So schnell verschwimmen die Zeichen auch für geübte Augen.'}`,
        art: 'schlecht',
      };
    }
    if (urteil === 'richtig') return { text: `${fremd!.wort} ist richtig gelesen.`, art: 'gut' };
    if (urteil === 'falsch')
      return {
        text: 'Das steht nicht auf dem Streifen. Lauf im Bild vom linken Rand los: Punkt nach oben, Strich nach unten.',
        art: 'schlecht',
      };
    if (fremd)
      return {
        text: fremd.da
          ? 'Lies vom Streifen: kurz ist ein Punkt, lang ein Strich, eine breite Lücke trennt die Buchstaben.'
          : 'Auch von drüben kommt so nichts an. Die Leitung ist zu schwach.',
        art: fremd.da ? null : 'schlecht',
      };
    if (stumm)
      return {
        text: `Drüben rührt sich nichts. Am Ende ${relais ? 'jeder Teilstrecke' : 'der Leitung'} kommen ${zahl(I, I < 10 ? 1 : 0)} Milliampere an, das Relais braucht ${LEITUNG.noetig}.${nass ? ' An jedem nassen Mast geht Strom verloren.' : ''}`,
        art: 'schlecht',
      };
    if (an) {
      const s = an
          .replaceAll('CH', 'H')
          .replaceAll('?', '')
          .replaceAll('Ä', 'A')
          .replaceAll('Ö', 'O')
          .replaceAll('Ü', 'U'),
        n = tasten(s).length,
        m = tasten(s, VERKEHRT).length;
      return {
        text: `Drüben steht ${an}.${s.length > 1 ? ` Das sind ${n} Takte. Wären die Zeichen umgekehrt verteilt, wären es ${m}.` : ''}`,
        art: 'gut',
      };
    }
    return {
      text: 'Halte die Taste: kurz für einen Punkt, lang für einen Strich. Lass kurz los, und der Buchstabe gilt.',
      art: null,
    };
  };
  const lage = befund(),
    kurven = useMemo(
      () =>
        [2.6, 7].map((voll) =>
          Array.from({ length: 41 }, (_, i): [number, number] => {
            const kurz = KABEL.lang * Math.sqrt(voll / 44),
              L = kurz + ((3500 - kurz) * i) / 40;
            return [L, voll * (KABEL.lang / L) ** 2];
          }),
        ),
      [],
    );

  return (
    <>
      <Tisch>
        <Flaeche
          key={ort}
          label={
            ort === 'land'
              ? 'Telegrafenleitung zwischen zwei Stationen, darunter der Papierstreifen des Empfängers und alle Buchstaben des Morsealphabets, geordnet nach der Dauer ihrer Zeichen. Häufige Buchstaben sind größer gezeichnet und stehen weiter links.'
              : `Schnitt durch den Atlantik mit einem ${kabel} Kilometer langen Kabel, darunter der gesendete und der empfangene Strom über der Zeit.`
          }
          male={ort === 'land' ? land : meer}
          laeuft={ort === 'land' ? aktiv || (nass && !ruhe) : laeuft}
          onZeiger={zeiger}
          ziehen={ort === 'land'}
          cursor={ort === 'land' ? 'pointer' : 'default'}
        />
      </Tisch>
      <Griffe>
        {ort === 'land' ? (
          <>
            <Knopf
              art="haupt"
              className={st.taste}
              data-unten={unten}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                if (fremd) leere();
                druecke();
              }}
              onPointerUp={lasse}
              onPointerCancel={lasse}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={taste(true)}
              onKeyUp={taste(false)}
              onBlur={lasse}
            >
              Taste halten
            </Knopf>
            <Knopf onClick={() => tippe(1)}>Punkt</Knopf>
            <Knopf onClick={() => tippe(3)}>Strich</Knopf>
            <Knopf art="still" onClick={leere}>
              Neuer Streifen
            </Knopf>
          </>
        ) : (
          <>
            <Knopf art="haupt" disabled={laeuft} onClick={sende}>
              Senden
            </Knopf>
            <Regler
              label="Tempo"
              wert={zuStufe(tempo)}
              min={0}
              max={100}
              schritt={0.5}
              text={`${zahl(tempo, tempo < 10 ? 1 : 0)} Wörter/min`}
              disabled={laeuft}
              onWert={(x) => (anders(), setTempo(vonStufe(x)))}
            />
            <Regler
              label="Kabel"
              wert={kabel}
              min={500}
              max={KABEL.lang}
              schritt={5}
              text={`${zahl(kabel)} km`}
              disabled={laeuft}
              onWert={(x) => (anders(), setKabel(x))}
            />
          </>
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Wo die Leitung liegt"
          wert={ort}
          optionen={[
            { wert: 'land', name: 'Über Land' },
            { wert: 'meer', name: 'Durchs Meer' },
          ]}
          onWahl={(x) => (leere(), setLaeuft(false), setFahrt(null), setOrt(x))}
        />
        <Befund art={lage.art}>{lage.text}</Befund>
        {ort === 'land' ? (
          <>
            <Gruppe>
              <Regler
                label="Entfernung"
                wert={km}
                min={10}
                max={1500}
                schritt={10}
                text={`${zahl(km)} km`}
                onWert={setKm}
              />
              <Regler
                label="Zellen je Station"
                wert={zellen}
                min={1}
                max={100}
                text={String(zellen)}
                onWert={setZellen}
              />
              <Regler
                label="Relais unterwegs"
                wert={relais}
                min={0}
                max={6}
                text={String(relais)}
                onWert={setRelais}
              />
              <Schalter an={nass} onWechsel={setNass}>
                Regen
              </Schalter>
            </Gruppe>
            <Messwerte>
              <Messwert
                name={relais ? 'Strom am Ende jeder Strecke' : 'Strom am Ende'}
                wert={zahl(I, I < 10 ? 1 : 0)}
                einheit="mA"
                anteil={Math.min(1, I / 20)}
                warnung={!da}
              />
              <Messwert name="Spannung je Station" wert={zahl(zellen * LEITUNG.volt)} einheit="V" />
            </Messwerte>
            <Gruppe titel="Nachricht von drüben">
              <form className={st.frage} onSubmit={pruefe}>
                <Knopf onClick={hole} disabled={aktiv && !!fremd}>
                  {fremd ? 'Anderes Wort' : 'Wort empfangen'}
                </Knopf>
                {fremd?.da && (
                  <>
                    <label>
                      Was steht auf dem Streifen?
                      <input
                        value={eingabe}
                        maxLength={10}
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        onChange={(e) => (setUrteil(null), setEingabe(sauber(e.target.value)))}
                      />
                    </label>
                    <Knopf type="submit" disabled={!eingabe.trim()}>
                      Prüfen
                    </Knopf>
                  </>
                )}
              </form>
            </Gruppe>
          </>
        ) : (
          <>
            <Gruppe>
              <Segmente
                label="Womit gelesen wird"
                wert={wer}
                optionen={[
                  { wert: 'relais', name: 'Relais' },
                  { wert: 'spiegel', name: 'Lichtfleck am Spiegel' },
                ]}
                onWahl={(x) => (anders(), setWer(x))}
              />
              <div className={st.frage}>
                <label>
                  Nachricht
                  <input
                    value={wort}
                    maxLength={10}
                    disabled={laeuft}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    onChange={(e) => (anders(), setWort(sauber(e.target.value)))}
                  />
                </label>
              </div>
              <Reihe>
                {(
                  [
                    ['Ganzes Kabel', KABEL.lang],
                    ['Halbes Kabel', KABEL.lang / 2],
                  ] as const
                ).map(([n, x]) => (
                  <Knopf
                    key={n}
                    klein
                    aria-pressed={kabel === x}
                    disabled={laeuft}
                    onClick={() => (anders(), setKabel(x))}
                  >
                    {n}
                  </Knopf>
                ))}
              </Reihe>
            </Gruppe>
            <Messwerte>
              <Messwert name="Ein Punkt dauert" wert={zahl(taktzeit(tempo), 2)} einheit="s" />
              <Messwert name="Halber Strom drüben nach" wert={zahl(halbzeit(rc(kabel)), 2)} einheit="s" />
            </Messwerte>
            <Gruppe titel="Höchstes Tempo je nach Länge des Kabels">
              <Kurve
                label="Höchstes Tempo in Wörtern je Minute über der Kabellänge. Halb so lange Kabel erlauben das vierfache Tempo."
                reihen={kurven.map((p, i) => ({ p, dick: (i ? 'spiegel' : 'relais') === wer ? 3 : 1.6 }))}
                x={[500, 3500]}
                y={[0, 52]}
                xName="Länge"
                yName="Wörter je Minute"
                xMarken={[
                  [1000, '1000 km'],
                  [2000, '2000'],
                  [3000, '3000'],
                ]}
                yMarken={[
                  [0, '0'],
                  [20, '20'],
                  [40, '40'],
                ]}
                punkt={[kabel, Math.min(50, tempo)]}
              >
                <text x={213} y={88} fontSize={12} fill="var(--fg)">
                  Spiegel
                </text>
                <text x={128} y={118} fontSize={12} textAnchor="end" fill="var(--fg)">
                  Relais
                </text>
              </Kurve>
            </Gruppe>
          </>
        )}
      </Steuerung>
    </>
  );
}
