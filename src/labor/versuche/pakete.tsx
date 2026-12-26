import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme } from '../../three/buehne.ts';
import { Knopf, Regler, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, flaeche as fuelle, schreib, strich, type Male, type Zeiger } from '../flaeche.tsx';
import { Kurve } from '../kurven.tsx';
import {
  KNOTEN,
  LEITUNGEN,
  Netz,
  RATE,
  ankunft,
  laufzeit,
  messe,
  wege,
  type Gespraech,
  type Nachricht,
  type Paket,
} from '../modelle/pakete.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './pakete.module.css';

export const text: VersuchsText = {
  aufgaben: {
    wege: 'Zerlege die Nachricht so, dass ihre Pakete mindestens vier verschiedene Wege nehmen.',
    ausfall:
      'Kappe zwei Leitungen, auf denen gerade Pakete laufen. Die Nachricht soll trotzdem vollständig ankommen.',
    gespraech: 'Baue dieselbe Verbindung wie beim Telefon auf und kappe sie mitten im Satz.',
    groesse:
      'Lass die Leitungen rauschen. Finde durch Messen die Paketgröße, mit der die Nachricht am schnellsten ankommt.',
  },
  erklaerung: [
    'Ein Telefongespräch belegt den ganzen Weg, solange es dauert, auch in den Pausen. Pakete belegen eine Leitung nur für den Augenblick, in dem sie darüber laufen. So teilen sich viele Absender dasselbe Netz.',
    'Kein Knoten kennt die Karte. Jeder fragt seine Nachbarn, wie weit es von ihnen aus ist, und zählt eins dazu. Reißt eine Leitung, verbreitet sich das wie ein Gerücht: Die Zahlen in den Kreisen steigen, bis alle einen neuen Weg kennen.',
    'Auf jedem Paket stehen Absender, Ziel, Nummer und eine Prüfsumme. Deshalb darf die Reihenfolge durcheinandergeraten. Jeder Abschnitt wird bestätigt. Bleibt die Bestätigung aus, schickt der letzte Knoten seine Kopie noch einmal.',
    'Große Pakete sparen Anschriften, aber ein einziges gestörtes Zeichen verdirbt das ganze Paket. Kleine Pakete kommen meist heil an, bestehen aber vor allem aus Anschrift. Die beste Größe liegt dazwischen, und je stärker es rauscht, desto kleiner ist sie.',
    'Das Verfahren der Nachbarn hatte Tücken: Pakete liefen zeitweise im Kreis. 1980 beschrieben McQuillan, Richer und Rosen seinen Nachfolger, bei dem jeder Knoten doch die ganze Karte besitzt und sie laufend mit den anderen abgleicht.',
  ],
  vereinfacht:
    'Die Karte zeigt das ARPANET im Dezember 1970, die dichten Gruppen an beiden Küsten sind auseinandergezogen. Alles läuft stark verlangsamt, es gibt nur eine Nachricht zur selben Zeit, und die Störungen sind gleichmäßig verteilt. Ein Paket trägt hier vier Zeichen Anschrift.',
  quellen: ['heart-1978', 'mcquillan-1980', 'abbate-1999', 'cerf-1974', 'leiner-2009'],
};

type Weise = 'pakete' | 'leitung';
const START = 'Kommt an, auch wenn unterwegs etwas ausfällt.';
const VON = KNOTEN.findIndex((k) => k.id === 'ucla'),
  NACH = KNOTEN.findIndex((k) => k.id === 'mit');
const TEMPO = 0.75;
interface Rahmen {
  X: (x: number) => number;
  Y: (y: number) => number;
  /** Oberkante der Fußzeile, Breite und Höhe eines Buchstabenfelds, Felder je Reihe */
  fuss: number;
  feld: number;
  hoch: number;
  jeReihe: number;
}
const rahmen = (b: number, h: number, zeichen: number): Rahmen => {
  const eng = b < 560,
    seite = eng ? 26 : 64,
    oben = eng ? 26 : 44,
    rand = eng ? 12 : 24;
  const feld = eng ? 12 : klemme((b - rand * 2) / zeichen, 13, 20),
    jeReihe = Math.floor((b - rand * 2) / feld),
    hoch = feld * (eng ? 1.6 : 1.55);
  const fuss = h - (eng ? 24 : 34) - Math.ceil(zeichen / jeReihe) * (hoch + 3) - (eng ? 6 : 14);
  return {
    X: (x) => seite + (x / 100) * (b - seite * 2),
    Y: (y) => oben + (y / 72) * (fuss - oben - (eng ? 14 : 22)),
    fuss,
    feld,
    hoch,
    jeReihe,
  };
};
/** Text der Fußzeile: die laufende oder zuletzt gesendete Nachricht, sonst der Entwurf */
const inhalt = (w: Netz, satz: string): string => w.nachricht?.text ?? (satz.trim() || START);
const abstand = (x: number, y: number, a: [number, number], b: [number, number]): number => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = klemme(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
};
const kante = (i: number): string => `${KNOTEN[LEITUNGEN[i]![0]]!.name}–${KNOTEN[LEITUNGEN[i]![1]]!.name}`;

export default function Pakete() {
  const { loese } = useLabor();
  const netz = useRef<Netz | null>(null);
  netz.current ??= new Netz(11);
  const [satz, setSatz] = useState(START);
  const [weise, setWeise] = useState<Weise>('pakete');
  const [groesse, setGroesse] = useState(12);
  const [rauschen, setRauschen] = useState(0);
  const [kaputt, setKaputt] = useState<ReadonlySet<number>>(new Set());
  const [laeuft, setLaeuft] = useState(false);
  const [unruhe, setUnruhe] = useState(0);
  const [ziel, setZiel] = useState<number | null>(null);
  const [messung, setMessung] = useState<{ rauschen: number; satz: string; p: [number, number][] }>({
    rauschen: 0,
    satz: '',
    p: [],
  });
  const [ergebnis, setErgebnis] = useState<{ dauer: number; wege: number; verluste: number } | null>(null);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Von Los Angeles soll eine Nachricht ans MIT bei Boston. Die Zahl in jedem Kreis ist die Entfernung bis dorthin, wie dieser Knoten sie einschätzt: Abschnitte und Wartezeit.',
  });
  const farbe = epochenfarbe('netz').flint;

  useEffect(() => {
    netz.current!.rauschen = rauschen / 100;
  }, [rauschen]);
  // Nach jeder Änderung an den Leitungen läuft das Bild weiter, bis sich die Zahlen beruhigt haben
  useEffect(() => {
    if (!unruhe) return;
    const t = setTimeout(() => setUnruhe(0), 9000);
    return () => clearTimeout(t);
  }, [unruhe]);

  const schalte = useCallback((i: number): void => {
    const w = netz.current!,
      neu = !w.kaputt.has(i);
    if (neu) w.kappe(i);
    else w.flicke(i);
    klang(neu ? 'bruch' : 'klick');
    setKaputt(new Set(w.kaputt));
    setUnruhe((u) => u + 1);
  }, []);

  const fertig = useCallback(
    (m: Nachricht | Gespraech): void => {
      setLaeuft(false);
      setUnruhe((u) => u + 1);
      const dauer = (m.ende ?? netz.current!.uhr) - m.start;
      if (m.art === 'leitung') {
        setErgebnis({ dauer, wege: 1, verluste: 0 });
        if (m.stand === 'getrennt') {
          if (m.da.length > 0) loese('gespraech');
          klang('bruch');
          return setBefund({
            text: m.da.length
              ? `Die Verbindung ist getrennt. Angekommen sind ${zahl(m.da.length)} von ${zahl(m.text.length)} Zeichen. Es gibt andere Wege, doch das Gespräch muss von vorn beginnen.`
              : 'Die Verbindung ist getrennt, bevor ein Buchstabe am Ziel war. Warte beim nächsten Mal, bis unten die ersten Zeichen stehen.',
            art: 'schlecht',
          });
        }
        return setBefund(
          m.falsch
            ? {
                text: `Alles ist gesagt, aber ${m.falsch === 1 ? 'ein Zeichen ist' : `${zahl(m.falsch)} Zeichen sind`} falsch angekommen. Niemand hat es bemerkt, denn hier prüft keiner nach.`,
                art: 'schlecht',
              }
            : { text: 'Alles ist gesagt. Der ganze Weg war dafür die gesamte Zeit belegt.', art: 'gut' },
        );
      }
      const w = wege(m),
        r = ankunft(m),
        geordnet = r.every((x, i) => !i || x > r[i - 1]!);
      setErgebnis({ dauer, wege: w.length, verluste: m.verluste });
      klang('gelungen');
      if (w.length >= 4) loese('wege');
      if (m.kappungen.size >= 2) loese('ausfall');
      const saetze = [
        `${m.pakete.length === 1 ? 'Ein einziges Paket kam' : `${zahl(m.pakete.length)} Pakete kamen`} auf ${w.length === 1 ? 'einem Weg' : `${zahl(w.length)} Wegen`} an${geordnet ? '.' : `, in der Reihenfolge ${r.join(', ')}. Am Ziel stehen sie wieder richtig.`}`,
        m.kappungen.size ? 'Die Knoten haben die Lücke selbst umgangen.' : '',
        m.verluste
          ? `${m.verluste === 1 ? 'Ein Paket ging' : `${zahl(m.verluste)}-mal ging ein Paket`} unterwegs verloren und wurde neu geschickt.`
          : '',
      ];
      setBefund({ text: saetze.filter(Boolean).join(' '), art: 'gut' });
    },
    [loese],
  );

  /** Vierzig Sendungen im Hintergrund; ein einzelner Lauf hängt zu sehr vom Zufall ab */
  const misst = (): void => {
    const t = satz.trim() || START,
      q = rauschen / 100,
      d = messe(t, groesse, q);
    const p = (
      messung.rauschen === rauschen && messung.satz === t ? messung.p.filter(([g]) => g !== groesse) : []
    )
      .concat([[groesse, d]])
      .sort((a, b) => a[0] - b[0]);
    setMessung({ rauschen, satz: t, p });
    klang('tick');
    const kern = `Mit ${groesse === 1 ? 'einem Zeichen' : `${zahl(groesse)} Zeichen`} je Paket dauert es im Mittel ${zahl(d, 1)} Sekunden.`;
    const bestes = Math.min(...[2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((g) => messe(t, g, q, 24)));
    if (d > bestes * 1.06) return setBefund({ text: `${kern} Eine andere Größe wäre schneller.` });
    if (rauschen < 2)
      return setBefund({
        text: `${kern} Viel schneller geht es bei so ruhigen Leitungen nicht. Lass es stärker rauschen.`,
      });
    if (!p.some(([g]) => g < groesse) || !p.some(([g]) => g > groesse))
      return setBefund({
        text: `${kern} Das ist schnell. Miss noch eine kleinere und eine größere Größe, dann weißt du, ob es die beste ist.`,
      });
    loese('groesse');
    klang('gelungen');
    setBefund({
      text: `${kern} Kleinere Pakete bestehen fast nur aus Anschrift, größere gehen zu oft kaputt. Du bist am Minimum.`,
      art: 'gut',
    });
  };

  const entwurf = (t: string): void => {
    netz.current!.nachricht = null;
    setErgebnis(null);
    setSatz(t);
  };
  const los = (): void => {
    const w = netz.current!,
      t = satz.trim() || START;
    if (!satz.trim()) setSatz(START);
    setErgebnis(null);
    if (weise === 'leitung') {
      const g = w.rufe(t, VON, NACH);
      if (g.stand === 'besetzt') {
        klang('dumpf');
        return setBefund({
          text: 'Kein Weg ist frei. Das Gespräch kommt gar nicht erst zustande.',
          art: 'schlecht',
        });
      }
      setBefund({
        text: `Der Weg ${g.weg.map((k) => KNOTEN[k]!.name).join(', ')} ist jetzt ganz für dieses Gespräch belegt.`,
      });
    } else {
      w.sende(t, groesse, VON, NACH);
      setBefund({
        text: 'Die Pakete stehen in Los Angeles an. Jedes nimmt die Leitung mit der kürzesten Schlange. Eine Leitung kappst du, indem du sie antippst.',
      });
    }
    klang('klick');
    setLaeuft(true);
  };

  const male = useCallback<Male>(
    (c, b, h, dt, t) => {
      const w = netz.current!,
        m = w.nachricht;
      for (let r = dt * TEMPO; r > 0; r -= 0.04) w.schritt(Math.min(r, 0.04));
      zeichne(c, b, h, t, w, farbe, ziel, satz, groesse, weise);
      if (laeuft && m && m.ende !== null) queueMicrotask(() => fertig(m));
    },
    [farbe, fertig, groesse, laeuft, satz, weise, ziel],
  );
  const suche = (z: Zeiger, b: number, h: number): number | null => {
    const { X, Y } = rahmen(b, h, inhalt(netz.current!, satz).length);
    let best: number | null = null,
      d = z.maus ? 13 : 22;
    LEITUNGEN.forEach(([p, q], i) => {
      const A = KNOTEN[p]!,
        B = KNOTEN[q]!,
        a = abstand(z.x, z.y, [X(A.x), Y(A.y)], [X(B.x), Y(B.y)]);
      if (a < d) {
        d = a;
        best = i;
      }
    });
    return best;
  };
  const zeiger = (z: Zeiger, b: number, h: number): void => {
    if (z.art === 'raus') return setZiel(null);
    const i = suche(z, b, h);
    if (z.art === 'ab' && i !== null) schalte(i);
    setZiel(z.maus ? i : null);
  };
  const kurve = messung.p,
    oben = useMemo(() => Math.max(20, ...kurve.map(([, y]) => y * 1.15)), [kurve]);
  return (
    <>
      <Tisch>
        <Flaeche
          label={`Karte des Netzes: 13 Rechner, 17 Leitungen, davon ${kaputt.size} gekappt. ${laeuft ? 'Eine Nachricht ist unterwegs.' : ''}`}
          male={male}
          laeuft={laeuft || unruhe > 0}
          onZeiger={zeiger}
          cursor={ziel !== null ? 'pointer' : 'default'}
        />
      </Tisch>
      <Griffe>
        <Knopf art="haupt" disabled={laeuft} onClick={los}>
          {weise === 'pakete' ? 'Senden' : 'Anrufen'}
        </Knopf>
        <Regler
          label="Paketgröße"
          wert={groesse}
          min={1}
          max={24}
          text={`${groesse} Zeichen`}
          disabled={laeuft || weise === 'leitung'}
          onWert={(v) => {
            entwurf(satz);
            setGroesse(v);
          }}
        />
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Nachricht">
          <input
            className={s.satz}
            aria-label="Nachricht"
            value={satz}
            maxLength={60}
            disabled={laeuft}
            onChange={(e) => entwurf(e.target.value)}
          />
          <Segmente
            label="Verfahren"
            wert={weise}
            optionen={[
              { wert: 'pakete', name: 'In Paketen' },
              { wert: 'leitung', name: 'Feste Leitung' },
            ]}
            onWahl={(v) => {
              if (laeuft) return;
              entwurf(satz);
              setWeise(v);
            }}
          />
          <Regler
            label="Rauschen"
            wert={rauschen}
            min={0}
            max={8}
            text={rauschen ? `${rauschen} von 100 Zeichen gestört` : 'keins'}
            disabled={laeuft}
            onWert={setRauschen}
          />
          <Knopf disabled={laeuft || weise === 'leitung'} onClick={misst}>
            Vierzig Sendungen messen
          </Knopf>
        </Gruppe>
        <Messwerte>
          <Messwert
            name="Dauer"
            wert={ergebnis ? zahl(ergebnis.dauer, 1) : '–'}
            einheit={ergebnis ? 's' : undefined}
          />
          <Messwert name="Verschiedene Wege" wert={ergebnis ? zahl(ergebnis.wege) : '–'} />
          <Messwert name="Neu geschickt" wert={ergebnis ? zahl(ergebnis.verluste) : '–'} />
        </Messwerte>
        {kurve.length > 0 && (
          <Kurve
            label="Mittlere Dauer je Paketgröße"
            reihen={[{ p: kurve }]}
            x={[0, 25]}
            y={[0, oben]}
            xName="Zeichen je Paket"
            yName={`Sekunden im Mittel, ${messung.rauschen ? `${messung.rauschen} % der Zeichen gestört` : 'ohne Rauschen'}`}
            xMarken={[
              [1, '1'],
              [5, '5'],
              [10, '10'],
              [15, '15'],
              [20, '20'],
            ]}
            yMarken={[[10, '10'], [20, '20'], ...(oben > 34 ? [[30, '30'] as const] : [])]}
            punkt={kurve.find(([g]) => g === groesse) ?? null}
          />
        )}
        <Gruppe titel="Leitungen">
          <div className={s.leitungen}>
            {LEITUNGEN.map((_, i) => (
              <button key={i} type="button" aria-pressed={kaputt.has(i)} onClick={() => schalte(i)}>
                {kante(i)}
                <small>{kaputt.has(i) ? 'gekappt' : 'heil'}</small>
              </button>
            ))}
          </div>
        </Gruppe>
      </Steuerung>
    </>
  );
}

// ---------------------------------------------------------------- Bild

function karte(
  c: CanvasRenderingContext2D,
  p: { nr: number; text: string },
  x: number,
  y: number,
  g: number,
  farbe: string,
  blass = 1,
): number {
  c.globalAlpha = blass;
  c.font = `500 ${g}px 'Geologica Variable', sans-serif`;
  const t = p.text.length > 11 ? `${p.text.slice(0, 10)}…` : p.text,
    tb = c.measureText(t.replace(/ /g, '\u00a0')).width,
    kopf = g * 1.5,
    hh = g * 1.5,
    bb = kopf + tb + g * 0.8;
  c.fillStyle = TISCH.kreide;
  c.fillRect(x - bb / 2, y - hh / 2, bb, hh);
  c.fillStyle = farbe;
  c.fillRect(x - bb / 2, y - hh / 2, kopf, hh);
  schreib(c, String(p.nr), x - bb / 2 + kopf / 2, y + 0.5, {
    g: g * 0.92,
    farbe: TISCH.schatten,
    mitte: true,
    fett: 700,
  });
  schreib(c, t.replace(/ /g, '\u00a0'), x - bb / 2 + kopf + g * 0.4, y + 0.5, {
    g,
    farbe: '#14181b',
    fett: 520,
  });
  c.globalAlpha = 1;
  return bb;
}

function zeichne(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  t: number,
  w: Netz,
  farbe: string,
  ziel: number | null,
  satz: string,
  groesse: number,
  weise: Weise,
): void {
  const T = inhalt(w, satz),
    eng = b < 560,
    { X, Y, fuss, feld, hoch, jeReihe } = rahmen(b, h, T.length),
    g = eng ? 10 : 13,
    R = eng ? 10 : 15;
  const O = (k: number): [number, number] => [X(KNOTEN[k]!.x), Y(KNOTEN[k]!.y)];
  c.clearRect(0, 0, b, h);
  c.fillStyle = TISCH.grund;
  c.fillRect(0, 0, b, h);
  const m = w.nachricht,
    belegt = new Set(m?.art === 'leitung' && (m.stand === 'aufbau' || m.stand === 'offen') ? m.kanten : []);
  LEITUNGEN.forEach(([p, q], i) => {
    const A = O(p),
      B = O(q);
    if (w.kaputt.has(i)) {
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
        u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L] as const,
        l = Math.min(L * 0.34, L / 2 - 9);
      for (const [S, d] of [
        [A, 1],
        [B, -1],
      ] as const) {
        const e: [number, number] = [S[0] + u[0] * l * d, S[1] + u[1] * l * d];
        strich(c, [S, e], ziel === i ? TISCH.hell : TISCH.linie, 2);
        strich(
          c,
          [
            [e[0] - u[1] * 5, e[1] + u[0] * 5],
            [e[0] + u[1] * 5, e[1] - u[0] * 5],
          ],
          TISCH.leise,
          2,
        );
      }
      return;
    }
    strich(
      c,
      [A, B],
      belegt.has(i) ? TISCH.kreide : ziel === i ? TISCH.leise : TISCH.hell,
      belegt.has(i) ? 6 : ziel === i ? 4 : 2,
    );
  });
  // Jeder Knoten zeigt dorthin, wohin er ein Paket jetzt schicken würde
  if (weise === 'pakete')
    KNOTEN.forEach((_, k) => {
      const e = w.beste(k, NACH, null, false);
      if (e.i === null || k === NACH) return;
      const z = O(LEITUNGEN[e.i]![0] === k ? LEITUNGEN[e.i]![1] : LEITUNGEN[e.i]![0]),
        a = O(k),
        L = Math.hypot(z[0] - a[0], z[1] - a[1]),
        u = [(z[0] - a[0]) / L, (z[1] - a[1]) / L] as const,
        d = R + (eng ? 4 : 6),
        q = eng ? 5 : 7;
      fuelle(
        c,
        [
          [a[0] + u[0] * (d + q), a[1] + u[1] * (d + q)],
          [a[0] + u[0] * d - u[1] * q * 0.75, a[1] + u[1] * d + u[0] * q * 0.75],
          [a[0] + u[0] * d + u[1] * q * 0.75, a[1] + u[1] * d - u[0] * q * 0.75],
        ],
        farbe,
      );
    });
  KNOTEN.forEach((n, k) => {
    const [x, y] = O(k),
      ende = k === VON || k === NACH;
    c.beginPath();
    c.arc(x, y, R, 0, Math.PI * 2);
    c.fillStyle = ende ? TISCH.kreide : TISCH.feld;
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = TISCH.leise;
    c.stroke();
    if (weise === 'pakete') {
      const d = w.beste(k, NACH, null, false).d;
      schreib(c, d > 20 ? '?' : String(Math.round(d)), x, y + 0.5, {
        g: g + 0.5,
        mitte: true,
        fett: 640,
        farbe: ende ? TISCH.grund : TISCH.kreide,
      });
    }
    const unten = ['ucla', 'rand', 'sdc', 'harvard', 'carnegie', 'ucsb'].includes(n.id);
    schreib(c, n.name, x, y + (unten ? 1 : -1) * (R + g * 0.95), {
      g,
      mitte: true,
      farbe: ende ? TISCH.kreide : TISCH.leise,
      fett: ende ? 640 : 440,
      grund: 'rgba(27,32,37,.78)',
    });
  });
  if (ziel !== null) {
    const [A, B] = [O(LEITUNGEN[ziel]![0]), O(LEITUNGEN[ziel]![1])];
    schreib(c, w.kaputt.has(ziel) ? 'flicken' : 'kappen', (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, {
      g: 13,
      mitte: true,
      fett: 600,
      farbe: TISCH.grund,
      grund: TISCH.kreide,
    });
  }
  if (m?.art === 'pakete') {
    const pg = eng ? 9 : 12,
      stapel = new Map<number, Paket[]>();
    for (const p of m.pakete) {
      const o = p.ort;
      if (o.art === 'leitung') {
        const A = O(o.von),
          z = LEITUNGEN[o.i]!,
          B = O(z[0] === o.von ? z[1] : z[0]);
        karte(c, p, A[0] + (B[0] - A[0]) * o.s, A[1] + (B[1] - A[1]) * o.s, pg, farbe);
      } else if (o.art === 'knoten' || o.art === 'kopie') stapel.set(o.k, [...(stapel.get(o.k) ?? []), p]);
    }
    for (const [k, ps] of stapel) {
      const [x, y] = O(k),
        schritt = Math.min(pg * 1.7, (eng ? 58 : 130) / ps.length);
      ps.slice()
        .reverse()
        .forEach((p, i, a) =>
          karte(
            c,
            p,
            x,
            y - R - pg * 1.9 - (a.length - 1 - i) * schritt,
            pg,
            farbe,
            p.ort.art === 'kopie' ? 0.45 + 0.25 * Math.sin(t * 9) : 1,
          ),
        );
    }
  }
  if (m?.art === 'leitung' && m.stand !== 'besetzt') {
    const lauf = Netz.verzug(m),
      ort = (s2: number): [number, number] => {
        let r = s2;
        for (let j = 0; j < m.kanten.length; j++) {
          const l = laufzeit(m.kanten[j]!);
          if (r <= l || j === m.kanten.length - 1) {
            const A = O(m.weg[j]!),
              B = O(m.weg[j + 1]!),
              q = klemme(r / l, 0, 1);
            return [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q];
          }
          r -= l;
        }
        return O(m.nach);
      };
    if (m.stand === 'aufbau') {
      const q = w.uhr - m.start,
        p = ort(q < lauf + 0.3 ? q : Math.max(0, lauf * 2 + 0.6 - q));
      schreib(c, q < lauf + 0.3 ? 'frei?' : 'frei', p[0], p[1] - g * 1.5, {
        g,
        mitte: true,
        fett: 600,
        farbe: TISCH.grund,
        grund: TISCH.kreide,
      });
    } else if (m.stand === 'offen') {
      const n = (w.uhr - m.offen) * RATE;
      for (let i = m.da.length; i < Math.min(m.text.length, n); i++) {
        const p = ort((n - i) / RATE);
        schreib(c, m.text[i]!, p[0], p[1] - 0.5, {
          g: g + 1,
          mitte: true,
          fett: 700,
          farbe: TISCH.grund,
          grund: farbe,
        });
      }
    }
  }
  // Fußzeile: was am Ziel schon steht
  c.fillStyle = TISCH.schatten;
  c.fillRect(0, fuss, b, h - fuss);
  const x0 = eng ? 12 : 24,
    y0 = fuss + (eng ? 24 : 34);
  schreib(c, m ? 'Am MIT angekommen' : 'Noch in Los Angeles', x0, fuss + (eng ? 13 : 18), {
    g: eng ? 11 : 13,
    farbe: TISCH.leise,
  });
  for (let i = 0; i < T.length; i++) {
    const p = m?.art === 'pakete' ? m.pakete.find((q) => i >= q.ab && i < q.ab + q.text.length) : undefined;
    const da = !m || (m.art === 'pakete' ? p?.ort.art === 'ziel' : i < m.da.length),
      z = m?.art === 'leitung' && da ? m.da[i]! : T[i]!;
    const anfang = m ? p?.ab === i : weise === 'pakete' && i % groesse === 0,
      x = x0 + (i % jeReihe) * feld,
      y = y0 + Math.floor(i / jeReihe) * (hoch + 3);
    c.fillStyle = da && m ? TISCH.kreide : TISCH.feld;
    c.fillRect(x + (anfang ? 2 : 0), y, feld - (anfang ? 2 : -0.4), hoch);
    if (da)
      schreib(c, z, x + feld / 2 + (anfang ? 1 : 0), y + hoch / 2 + 0.5, {
        g: feld * (eng ? 1.02 : 0.9),
        mitte: true,
        fett: 560,
        farbe: m ? (z === T[i] ? '#14181b' : '#a3341f') : TISCH.kreide,
      });
  }
}
