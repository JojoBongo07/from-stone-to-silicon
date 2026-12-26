import { useCallback, useMemo, useRef, useState } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, scheibe, schreib, strich, type Male } from '../flaeche.tsx';
import { Kurve } from '../kurven.tsx';
import {
  KRANKHEITEN,
  L,
  LEUTE,
  RING,
  SPALTEN,
  Siedlung,
  ZEILEN,
  endgroesse,
  schwelle,
  type Krankheit,
} from '../modelle/impfung.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';

export const text: VersuchsText = {
  aufgaben: {
    welle: 'Lass eine Krankheit ohne jede Impfung bis zum Ende laufen.',
    schwelle:
      'Stoppe die Pocken mit höchstens 85 Prozent Geimpften. Vier von fünf Ungeimpften sollen gesund bleiben.',
    masern: 'Stoppe auch die Masern. Wie viele Geimpfte braucht es dafür?',
    ring: 'Stoppe die Pocken mit weniger als einem Drittel Geimpfter. Impfe dazu nur rund um jeden Fall.',
  },
  erklaerung: [
    'Eine Seuche lebt vom Weitergeben. Steckt jeder Kranke mehr als einen anderen an, wächst sie, sonst erlischt sie. In einer ungeschützten Bevölkerung waren es bei Pocken etwa vier bis sechs, bei Masern zwölf bis achtzehn.',
    'Geimpfte sind Sackgassen. Stehen genug davon im Weg, trifft ein Kranker im Mittel weniger als einen Ungeschützten, und die Kette reißt. Das schützt auch Neugeborene und Kranke, die man nicht impfen kann. Je ansteckender die Krankheit, desto mehr Geimpfte braucht es dafür.',
    'William Kermack und Anderson McKendrick teilten 1927 eine Bevölkerung in Empfängliche, Kranke und Genesene und rechneten. Ihr Ergebnis überraschte: Eine Welle endet nicht erst, wenn alle krank waren. Sie endet, wenn zu wenige Empfängliche übrig sind, um sie weiterzutragen.',
    'In Westafrika reichte der Impfstoff Ende der 1960er Jahre nicht für alle. Ein Team um William Foege suchte deshalb nach jedem einzelnen Fall und impfte nur die Menschen ringsum. Bei Pocken geht das gut: Der Ausschlag verrät jeden Kranken, die Krankheit braucht zwölf Tage bis zum Ausbruch, und die Impfung wirkt noch kurz nach der Ansteckung.',
    'Der letzte natürliche Pockenfall trat 1977 in Somalia auf. Seit 1980 gelten die Pocken als ausgerottet, als bisher einzige Krankheit des Menschen.',
  ],
  vereinfacht:
    'Neunhundert Menschen, ein Tag als Takt. Geimpfte sind hier vollständig geschützt, Genesene bleiben es. Echte Impfstoffe schützen nicht jeden, Menschen ändern in einer Welle ihr Verhalten, und oft geben wenige die Krankheit an viele weiter. Die Ansteckungszahlen sind Mittelwerte; in Studien schwanken sie stark.',
  quellen: [
    'kermack-1927',
    'gani-2001',
    'guerra-2017',
    'biggerstaff-2014',
    'fine-1993',
    'foege-1971',
    'who-smallpox',
  ],
};

const NAME: Record<Krankheit['id'], string> = {
  grippe: 'Grippe von 1918',
  pocken: 'Pocken',
  masern: 'Masern',
};
interface Lauf {
  krankheit: Krankheit['id'];
  geimpft: number;
  krank: number;
}

export default function Impfung() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const farbe = epochenfarbe('dampf').flint;
  const [krankheit, setKrankheit] = useState<Krankheit>(KRANKHEITEN[1]!);
  const [geimpft, setGeimpft] = useState(0);
  const [ring, setRing] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const [laeufe, setLaeufe] = useState<Lauf[]>([]);
  const saat = useRef(2);
  const w = useRef<Siedlung>(null as unknown as Siedlung);
  w.current ??= new Siedlung(krankheit, 0, false, 2);
  const uhr = useRef({ rest: 0, zeig: 0 });
  const [stand, setStand] = useState({ tag: 0, krank: 3, je: 3, impfungen: 0 });
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Neunhundert Menschen, drei davon bringen die Pocken mit. Niemand ist geimpft.',
  });

  const melde = useCallback((): void => {
    const s = w.current;
    setStand({ tag: s.tag, krank: s.jetzt.krank, je: s.jetzt.je, impfungen: s.impfungen });
  }, []);
  const neu = useCallback((k: Krankheit, anteil: number, r: boolean): void => {
    w.current = new Siedlung(k, anteil, r, ++saat.current * 97);
    uhr.current = { rest: 0, zeig: 0 };
    setLaeuft(false);
    setStand({
      tag: 0,
      krank: w.current.jetzt.krank,
      je: w.current.jetzt.je,
      impfungen: w.current.impfungen,
    });
  }, []);
  const ende = useCallback((): void => {
    const s = w.current,
      je = s.jetzt.je,
      anteil = s.impfungen / LEUTE,
      offen = LEUTE - Math.round(geimpft * LEUTE),
      getroffen = je / Math.max(1, offen);
    setLaeuft(false);
    melde();
    if (!s.ring) setLaeufe((l) => [...l.slice(-30), { krankheit: s.k.id, geimpft, krank: je / LEUTE }]);
    klang(je / LEUTE > 0.1 ? 'dumpf' : 'gelungen');
    if (!s.ring && geimpft === 0) loese('welle');
    const stopp = getroffen <= 0.2;
    if (!s.ring && stopp && s.k.id === 'pocken' && geimpft > 0 && geimpft <= 0.85) loese('schwelle');
    if (!s.ring && stopp && s.k.id === 'masern' && geimpft > 0) loese('masern');
    if (s.ring && s.k.id === 'pocken' && anteil < 1 / 3 && je / LEUTE < 0.05) loese('ring');
    const kern = `Nach ${zahl(s.tag)} Tagen ist es vorbei. ${je / LEUTE > 0.995 ? 'Fast alle' : `${zahl(je)} von ${zahl(LEUTE)} Menschen`} waren krank.`;
    if (s.ring)
      return setBefund({
        text: `${kern} Dafür ${s.impfungen === 1 ? 'war eine Impfung' : `waren ${zahl(s.impfungen)} Impfungen`} nötig, also ${zahl(anteil * 100, 0)} Prozent.${je / LEUTE < 0.05 ? (anteil < 1 / 3 ? ' Die Ketten sind an den Rändern der Ringe gerissen.' : ' Einige Fälle sprangen über die Ringe hinaus. Ein neuer Ausbruch kann glimpflicher laufen.') : ''}`,
        art: je / LEUTE < 0.05 ? 'gut' : 'schlecht',
      });
    if (geimpft === 0)
      return setBefund({
        text: `${kern} ${je / LEUTE < 0.98 ? 'Die Übrigen blieben verschont, weil am Ende zu wenige Empfängliche da waren, um die Krankheit weiterzutragen.' : 'So ansteckend ist diese Krankheit, wenn niemand geschützt ist.'}`,
        art: 'schlecht',
      });
    if (stopp)
      return setBefund({
        text: `${kern} Von ${zahl(offen)} Ungeimpften blieben ${zahl(Math.max(0, offen - je))} gesund, geschützt allein durch die Geimpften um sie herum.`,
        art: 'gut',
      });
    setBefund({
      text: `${kern} Von ${zahl(offen)} Ungeimpften traf es ${zahl(getroffen * 100, 0)} Prozent. Die Lücken zwischen den Geimpften reichten der Krankheit noch.`,
      art: 'schlecht',
    });
  }, [geimpft, loese, melde]);

  const los = (): void => {
    if (laeuft) return setLaeuft(false);
    if (w.current.tag > 0 && w.current.vorbei) neu(krankheit, geimpft, ring);
    klang('klick');
    setBefund({
      text: ring
        ? 'Zwei Tage nach dem Ausbruch ist ein Kranker gefunden. Dann werden alle ringsum geimpft.'
        : 'Die Fäden zeigen, wer wen angesteckt hat. Die meisten treffen Nachbarn, manche reisen weit.',
    });
    if (ruhe) {
      while (!w.current.vorbei && w.current.tag < 1200) w.current.schritt();
      return ende();
    }
    setLaeuft(true);
  };
  const male = useCallback<Male>(
    (c, b, h, dt) => {
      const u = uhr.current,
        s = w.current;
      if (laeuft) {
        u.rest += dt * 9;
        while (u.rest >= 1 && !s.vorbei) {
          u.rest -= 1;
          s.schritt();
        }
        u.zeig += dt;
        if (s.vorbei) queueMicrotask(ende);
        else if (u.zeig > 0.25) {
          u.zeig = 0;
          queueMicrotask(melde);
        }
      }
      zeichne(c, b, h, s, farbe);
    },
    [ende, farbe, laeuft, melde],
  );
  const waehle = (id: Krankheit['id']): void => {
    const k = KRANKHEITEN.find((x) => x.id === id)!;
    klang('klick');
    setKrankheit(k);
    neu(k, geimpft, ring);
    setBefund({
      text: `${NAME[id]}: Ein Kranker steckt in einer ungeschützten Bevölkerung im Mittel ${zahl(k.r0, k.r0 % 1 ? 1 : 0)} andere an.`,
    });
  };
  const kurve = useMemo(
    () =>
      Array.from({ length: 101 }, (_, i): [number, number] => [i, endgroesse(krankheit.r0, i / 100) * 100]),
    [krankheit],
  );
  const eigene = laeufe
    .filter((l) => l.krankheit === krankheit.id)
    .map((l): [number, number] => [l.geimpft * 100, l.krank * 100]);
  const grenze = schwelle(krankheit.r0);
  return (
    <>
      <Tisch>
        <Flaeche
          label={`Siedlung mit ${LEUTE} Menschen, darunter der Verlauf der Welle. Tag ${stand.tag}, ${stand.krank} krank, ${stand.impfungen} geimpft.`}
          male={male}
          laeuft={laeuft}
        />
      </Tisch>
      <Griffe>
        <Knopf art="haupt" onClick={los}>
          {laeuft ? 'Anhalten' : stand.tag > 0 && !w.current.vorbei ? 'Weiter' : 'Ausbruch'}
        </Knopf>
        <Regler
          label="Vorher geimpft"
          wert={Math.round(geimpft * 100)}
          min={0}
          max={98}
          text={`${Math.round(geimpft * 100)} %`}
          onWert={(v) => {
            setGeimpft(v / 100);
            neu(krankheit, v / 100, ring);
          }}
        />
      </Griffe>
      <Steuerung>
        <Segmente
          label="Krankheit"
          wert={krankheit.id}
          optionen={KRANKHEITEN.map((k) => ({ wert: k.id, name: NAME[k.id] }))}
          onWahl={waehle}
        />
        <Befund art={befund.art}>{befund.text}</Befund>
        <Schalter
          an={ring}
          onWechsel={(r) => {
            setRing(r);
            neu(krankheit, geimpft, r);
          }}
        >
          Rund um jeden Fall impfen
        </Schalter>
        <Messwerte>
          <Messwert
            name="Bisher krank"
            wert={zahl(stand.je)}
            einheit={`von ${LEUTE}`}
            anteil={stand.je / LEUTE}
          />
          <Messwert
            name="Geimpft"
            wert={zahl(stand.impfungen)}
            einheit={`von ${LEUTE}`}
            anteil={stand.impfungen / LEUTE}
          />
          <Messwert
            name="Ein Kranker steckt an"
            wert={zahl(krankheit.r0, krankheit.r0 % 1 ? 1 : 0)}
            einheit="ohne Schutz"
          />
          <Messwert name="Bei dieser Impfquote noch" wert={zahl(krankheit.r0 * (1 - geimpft), 1)} />
        </Messwerte>
        <Gruppe titel="Wer krank wird, je nach Impfquote">
          <Kurve
            label={`Rechnung nach Kermack und McKendrick: Ab ${Math.round(grenze * 100)} Prozent Geimpften kommt keine Welle mehr zustande. Kreuze zeigen deine Ausbrüche.`}
            reihen={[{ p: kurve, gestrichelt: true }]}
            x={[0, 100]}
            y={[0, 116]}
            xName="vorher geimpft"
            yName="krank geworden"
            xMarken={[0, 25, 50, 75].map((v) => [v, `${v} %`] as const)}
            yMarken={[0, 50, 100].map((v) => [v, `${v} %`] as const)}
            punkte={eigene}
          />
          <p>
            Die gestrichelte Linie ist die Rechnung von 1927, jedes Kreuz einer deiner Ausbrüche ohne Ringe.
          </p>
        </Gruppe>
      </Steuerung>
    </>
  );
}

// ---------------------------------------------------------------- Bild

function zeichne(c: CanvasRenderingContext2D, b: number, h: number, w: Siedlung, farbe: string): void {
  const eng = b < 560,
    g = eng ? 11 : 13,
    rand = eng ? 10 : 24,
    unten = h * (eng ? 0.2 : 0.2);
  c.fillStyle = TISCH.grund;
  c.fillRect(0, 0, b, h);
  const z = Math.min((b - rand * 2) / SPALTEN, (h - unten - rand * 1.5) / ZEILEN),
    x0 = (b - z * SPALTEN) / 2,
    y0 = rand * 0.75;
  const X = (i: number): number => x0 + ((i % SPALTEN) + 0.5) * z,
    Y = (i: number): number => y0 + (Math.floor(i / SPALTEN) + 0.5) * z;
  // Wer wen angesteckt hat, verblassend
  for (let i = 0; i < LEUTE; i++) {
    const v = w.von[i]!,
      alt = w.tag - w.seit[i]!;
    if (v < 0 || w.lage[i] === L.geimpft || w.lage[i] === L.genesen) continue;
    const a = w.lage[i] === L.stumm ? Math.max(0.12, 0.7 - alt * 0.07) : 0.1;
    // Über den Rand hinaus keine Fäden quer durchs Bild
    if (Math.abs(X(i) - X(v)) > (b * 2) / 3 || Math.abs(Y(i) - Y(v)) > z * ZEILEN * 0.66) continue;
    c.globalAlpha = a;
    strich(
      c,
      [
        [X(v), Y(v)],
        [X(i), Y(i)],
      ],
      farbe,
      eng ? 1 : 1.5,
    );
  }
  c.globalAlpha = 1;
  if (w.ring)
    for (let i = 0; i < LEUTE; i++) {
      const alt = w.tag - w.seit[i]! - 2;
      if (w.lage[i] !== L.krank || alt < 0) continue;
      c.globalAlpha = Math.max(0.15, 0.9 - alt * 0.13);
      c.strokeStyle = TISCH.kreide;
      c.lineWidth = eng ? 1.2 : 2;
      c.strokeRect(X(i) - z * (RING + 0.5), Y(i) - z * (RING + 0.5), z * (RING * 2 + 1), z * (RING * 2 + 1));
    }
  c.globalAlpha = 1;
  for (let i = 0; i < LEUTE; i++) {
    const l = w.lage[i]!,
      x = X(i),
      y = Y(i);
    if (l === L.frei) scheibe(c, x, y, z * 0.27, TISCH.leise);
    else if (l === L.geimpft) scheibe(c, x, y, z * 0.27, null, TISCH.kreide, eng ? 1.1 : 1.8);
    else if (l === L.stumm) scheibe(c, x, y, z * 0.3, TISCH.grund, farbe, eng ? 1.6 : 2.6);
    else if (l === L.krank) scheibe(c, x, y, z * 0.46, farbe);
    else scheibe(c, x, y, z * 0.15, TISCH.hell);
  }
  // Verlauf
  const oben = h - unten + (eng ? 14 : 18),
    fuss = h - (eng ? 8 : 12),
    breit = Math.max(60, w.tag),
    hoch = Math.max(40, ...w.verlauf.map((t) => t.krank)),
    l = rand,
    r = b - rand;
  const px = (t: number): number => l + (t / breit) * (r - l),
    py = (n: number): number => fuss - (n / hoch) * (fuss - oben);
  c.fillStyle = farbe;
  c.beginPath();
  c.moveTo(l, fuss);
  w.verlauf.forEach((t, i) => c.lineTo(px(i), py(t.krank)));
  c.lineTo(px(w.verlauf.length - 1), fuss);
  c.fill();
  strich(
    c,
    [
      [l, fuss],
      [r, fuss],
    ],
    TISCH.hell,
    1,
  );
  schreib(c, `Tag ${w.tag}`, l, h - unten + 4, { g, fett: 560 });
  schreib(c, `${zahl(w.jetzt.krank)} krank`, l + (eng ? 52 : 70), h - unten + 4, { g, farbe: TISCH.leise });
  // Zeichenerklärung
  const x1 = eng ? b - 196 : b - rand - 420,
    yL = h - unten + 4;
  if (!eng) {
    let x = x1;
    for (const [art, name] of [
      ['frei', 'ungeschützt'],
      ['geimpft', 'geimpft'],
      ['stumm', 'angesteckt'],
      ['krank', 'krank'],
      ['genesen', 'genesen'],
    ] as const) {
      if (art === 'frei') scheibe(c, x, yL, 3.6, TISCH.leise);
      else if (art === 'geimpft') scheibe(c, x, yL, 3.8, null, TISCH.kreide, 1.6);
      else if (art === 'stumm') scheibe(c, x, yL, 4, null, farbe, 2.4);
      else if (art === 'krank') scheibe(c, x, yL, 5.6, farbe);
      else scheibe(c, x, yL, 2.4, TISCH.hell);
      x += schreib(c, name, x + 10, yL, { g: 12, farbe: TISCH.leise }) + 28;
    }
  }
}
