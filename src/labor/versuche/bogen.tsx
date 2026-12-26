import { useMemo, useRef, useState } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme } from '../../core/zahlen.ts';
import { Knopf, Regler, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, flaeche, schreib, strich, type Male, type Zeiger } from '../flaeche.tsx';
import { Kurve } from '../kurven.tsx';
import {
  AUSZUG,
  SCHEIBE,
  anteil,
  arbeit,
  dauer,
  flug,
  hoeheBei,
  hoeheVon,
  tempo,
  trifft,
  zugkraft,
  type Flug,
  type Geraet,
  type Schuss,
  type Werfer,
} from '../modelle/wurf.ts';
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
import { zeichneWerfer, zeichneWiese, type Ansicht, type Bahn } from './bogen.bild.ts';

export const text: VersuchsText = {
  aufgaben: {
    hand: 'Triff die Scheibe auf mindestens 15 Metern mit einem Speer aus der Hand.',
    hebel: 'Wirf denselben Speer einmal mit der Hand und einmal mit der Schleuder. Was ändert sich?',
    weit: 'Triff die Scheibe auf mindestens 80 Metern.',
    flach: 'Triff auf mindestens 30 Metern, ohne höher als 5 Grad zu zielen.',
    pfeil:
      'Schieß einen Pfeil, dem der Bogen drei Viertel seiner Arbeit mitgibt. Ist er auch der schnellste?',
  },
  erklaerung: [
    'Beim Werfen beschleunigst du nicht nur den Speer, sondern auch Hand und Unterarm. Rund 650 Gramm Mensch müssen jedes Mal mit auf Tempo kommen. Deshalb hilft es wenig, etwas Leichteres zu nehmen: Bei Messungen flog ein Gegenstand mit einem Sechzigstel der Masse nicht einmal zweieinhalbmal so schnell.',
    'Die Speerschleuder verlängert den Arm. Ihr Haken legt in derselben Zeit mehr Weg zurück als die Hand, und der Ballast zählt nur noch etwa halb so viel. In einem Versuch mit 108 Ungeübten flog ein leichter Speer aus der Schleuder 65 Prozent schneller als ein schwerer aus der Hand. Der Abstand zwischen Frauen und Männern, beim Handwurf groß, verschwand fast.',
    'Der Bogen geht einen anderen Weg. Er sammelt die Arbeit der Muskeln in aller Ruhe und gibt sie in zwei Hundertstelsekunden wieder ab. Dabei müssen nur Sehne und Bogenenden mit, zusammen kaum mehr als der Pfeil selbst. Viel Arbeit steckt nicht im Bogen, aber sie landet dort, wo sie gebraucht wird.',
    'Schneller heißt nicht in jeder Hinsicht besser. Der schwere Speer trägt viermal so viel Energie wie der Pfeil und braucht dafür Nähe und Mut. In Australien blieben Speer und Schleuder bis in die Neuzeit das Gerät der Wahl, anderswo gab es alle drei nebeneinander.',
  ],
  vereinfacht:
    'Arm, Schleuder und Bogen haben hier je eine feste mitbewegte Masse: 650, 330 und 20 Gramm. Sie ist so gewählt, dass die Tempi zu veröffentlichten Messungen passen. In Wirklichkeit hängt sie von Technik, Körpergröße und Holz ab. Wind, Zittern der Hand und das Schwingen des Schafts fehlen, deshalb triffst du hier zuverlässiger als auf der Jagd.',
  quellen: ['cross-2004', 'milks-2019', 'bebber-2023', 'whittaker-2017', 'klopsteg-1943', 'kooi-1983'],
};

const NAME: Record<Geraet, string> = { hand: 'Hand', schleuder: 'Schleuder', bogen: 'Bogen' };
const REST: Record<Geraet, string> = {
  hand: 'bleiben im Arm',
  schleuder: 'bleiben im Arm',
  bogen: 'bleiben im Bogen',
};
const LUPE: Record<Geraet, number> = { hand: 8, schleuder: 8, bogen: 25 };
const VORLAGEN: [string, number][] = [
  ['Speer', 0.8],
  ['Wurfpfeil', 0.2],
  ['Pfeil', 0.025],
];
/** Der Gewichtsregler läuft in gleichen Verhältnissen von 20 bis 1000 Gramm */
const vonStufe = (i: number): number => {
  const q = 20 * 50 ** (i / 100),
    r = q < 50 ? 1 : q < 200 ? 5 : 10;
  return (Math.round(q / r) * r) / 1000;
};
const zuStufe = (m: number): number => (100 * Math.log(m / 0.02)) / Math.log(50);
const dingwort = (m: number): string => (m >= 0.4 ? 'Speer' : m >= 0.08 ? 'Wurfpfeil' : 'Pfeil');

interface Ergebnis {
  s: Schuss;
  winkel: number;
  ziel: number;
  f: Flug;
  v: number;
  treffer: boolean;
}
type Lauf = 'ruhe' | 'wurf' | 'flug';

function befund(
  e: Ergebnis,
  letzte: Partial<Record<Geraet, Ergebnis>>,
): { text: string; art: 'gut' | 'schlecht' | null } {
  const { s, f, v, ziel } = e,
    was = dingwort(s.m),
    a = letzte.hand,
    b = letzte.schleuder;
  const gleich =
    a && b && s.geraet !== 'bogen' && a.s.m === b.s.m && a.s.werfer === b.s.werfer
      ? ` Derselbe Arm, derselbe Speer: aus der Hand ${zahl(a.v, 1)} m/s, mit der Schleuder ${zahl(b.v, 1)} m/s.`
      : '';
  if (e.treffer) {
    const kommt =
      s.geraet === 'bogen'
        ? `Der ${was} braucht dafür ${zahl(f.p.find((q) => q[0] >= ziel)?.[2] ?? f.dauer, 1)} Sekunden.`
        : `Er schlägt mit ${zahl(0.5 * s.m * v * v)} Joule ein.`;
    return { text: `Getroffen, auf ${ziel} Meter. ${kommt}${gleich}`, art: 'gut' };
  }
  const h = hoeheBei(f, ziel);
  if (h !== null && h > SCHEIBE.hoehe)
    return {
      text: `${zahl(h - SCHEIBE.hoehe - SCHEIBE.r, 1)} Meter über die Scheibe hinweg. Ziel flacher.${gleich}`,
      art: 'schlecht',
    };
  if (h !== null)
    return {
      text: `Zu tief, der ${was} rutscht unter der Scheibe durch. Ziel höher.${gleich}`,
      art: 'schlecht',
    };
  let beste = 0;
  for (let w = 0; w <= 50; w += 2) beste = Math.max(beste, flug(v, w, s.m, hoeheVon(s.geraet)).weite);
  const schwer =
    s.geraet === 'bogen' && s.m > 0.3
      ? ' Für etwas so Schweres hat der Bogen zu wenig Arbeit gespeichert.'
      : '';
  return {
    text: `Nach ${zahl(f.weite)} Metern steckt der ${was} im Boden.${beste < ziel ? ` Mehr als ${zahl(beste)} Meter sind so nicht zu schaffen, bei keinem Winkel.` : ' Ziel höher.'}${schwer}${gleich}`,
    art: 'schlecht',
  };
}

export default function Bogen() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const farbe = epochenfarbe('gefuege').flint;
  const [g, setG] = useState<Geraet>('hand');
  const [werfer, setWerfer] = useState<Werfer>('geuebt');
  const [m, setM] = useState(0.8);
  const [winkel, setWinkel] = useState(12);
  const [zug, setZug] = useState(200);
  const [u, setU] = useState(1);
  const [ziel, setZiel] = useState(20);
  const [lauf, setLauf] = useState<Lauf>('ruhe');
  const [zoomt, setZoomt] = useState(false);
  const [letzte, setLetzte] = useState<Partial<Record<Geraet, Ergebnis>>>({});
  const [erg, setErg] = useState<Ergebnis | null>(null);
  /** p und los steuern die Bewegung, t den Flug über die Wiese */
  const z = useRef({
    p: 0,
    los: null as number | null,
    t: 0,
    weit: 30,
    neu: null as Ergebnis | null,
    greift: false,
    v: null as Ansicht | null,
  });

  const s: Schuss = useMemo(() => ({ geraet: g, werfer, m, zug, u }), [g, werfer, m, zug, u]);
  const v = tempo(s),
    W = arbeit(s),
    a = anteil(g, m),
    T = dauer(s),
    was = dingwort(m);

  /** Neue Einstellung: zurück in die Ausgangshaltung */
  const bereit = (): void => {
    const q = z.current;
    q.p = 0;
    q.los = null;
    q.neu = null;
    setErg(null);
    setLauf('ruhe');
  };
  const fertig = (): void => {
    const e = z.current.neu;
    setLauf('ruhe');
    if (!e) return;
    const neu = { ...letzte, [e.s.geraet]: e };
    setLetzte(neu);
    setErg(e);
    klang('dumpf');
    if (e.treffer && e.ziel >= 15 && e.s.geraet === 'hand') loese('hand');
    if (e.treffer && e.ziel >= 80) loese('weit');
    if (e.treffer && e.ziel >= 30 && e.winkel <= 5) loese('flach');
    if (e.s.geraet === 'bogen' && anteil('bogen', e.s.m) >= 0.75) loese('pfeil');
    if (
      neu.hand &&
      neu.schleuder &&
      neu.hand.s.m === neu.schleuder.s.m &&
      neu.hand.s.werfer === neu.schleuder.s.werfer
    )
      loese('hebel');
  };
  const wirf = (auszug = u): void => {
    const x: Schuss = { ...s, u: auszug },
      tx = tempo(x),
      f = flug(tx, winkel, m, hoeheVon(g)),
      q = z.current;
    q.neu = { s: x, winkel, ziel, f, v: tx, treffer: trifft(f, ziel) };
    q.p = 0;
    q.los = g === 'bogen' ? 0 : null;
    q.t = 0;
    setErg(null);
    setZoomt(true);
    if (ruhe) {
      q.p = 1.6;
      q.los = g === 'bogen' ? 4 : null;
      q.t = f.dauer;
      fertig();
    } else setLauf('wurf');
  };

  const male: Male = (c, b, h, dt) => {
    const q = z.current,
      eng = b < 560,
      hoch = h * (eng ? 0.57 : 0.65),
      sk = Math.min(hoch / (eng ? 2.62 : 2.76), b / 5),
      n: Ansicht = { x0: Math.max(1.75 * sk, eng ? 0 : b * 0.25), y0: hoch - (eng ? 4 : 10), s: sk };
    q.v = n;
    // Bewegung in Zeitlupe, der Flug über die Wiese in echter Zeit oder gerafft
    if (lauf !== 'ruhe' && q.neu) {
      const schritt = dt / (dauer(q.neu.s) * LUPE[g]);
      let los: boolean;
      if (g === 'bogen') {
        q.los = (q.los ?? 0) + schritt;
        los = q.los >= 1;
      } else {
        q.p += schritt * (q.p < 1 ? 1 : 1.3);
        los = q.p >= 1;
      }
      if (los) {
        q.t += dt * Math.max(1, q.neu.f.dauer / 2.6);
        if (lauf === 'wurf') {
          setLauf('flug');
          klang('schalter');
        }
        const ende = q.neu.treffer
          ? (q.neu.f.p.find((r) => r[0] >= q.neu!.ziel)?.[2] ?? q.neu.f.dauer)
          : q.neu.f.dauer;
        if (q.t >= ende && (g === 'bogen' ? (q.los ?? 0) > 3 : q.p > 1.6)) fertig();
      }
    }
    // Maßstab der Wiese gleitet nach
    const alle = [...Object.values(letzte), ...(q.neu ? [q.neu] : [])],
      soll = klemme(Math.max(ziel * 1.2, ...alle.map((e) => e.f.weite * 1.09), 24), 24, 260);
    q.weit = ruhe ? soll : q.weit + (soll - q.weit) * Math.min(1, dt * 4);
    if (Math.abs(q.weit - soll) < 0.1) {
      q.weit = soll;
      if (zoomt) setZoomt(false);
    } else if (!zoomt) setZoomt(true);

    strich(
      c,
      [
        [0, n.y0 + 1],
        [b, n.y0 + 1],
      ],
      TISCH.linie,
      2,
    );
    zeichneWerfer(c, n, {
      g,
      grad: winkel,
      m,
      p: q.p,
      u: q.neu && q.los !== null ? q.neu.s.u : u,
      los: q.los,
      farbe,
      spur: q.p,
    });
    const rand = eng ? 14 : 40,
      g0 = eng ? 11 : 13;
    schreib(c, `${LUPE[g]}-mal langsamer als in Wirklichkeit`, rand, eng ? 14 : 30, {
      g: g0,
      farbe: TISCH.leise,
    });

    // Wohin die Arbeit geht; alle Balken im selben Maßstab
    const x0 = n.x0 + (eng ? 1.02 : 1.2) * sk,
      voll = Math.min(b - rand - x0, 420),
      y0 = n.y0 - (eng ? 50 : 88),
      hb = eng ? 11 : 16,
      lang = (voll * W) / 215;
    flaeche(
      c,
      [
        [x0, y0],
        [x0 + lang * a, y0],
        [x0 + lang * a, y0 + hb],
        [x0, y0 + hb],
      ],
      farbe,
    );
    flaeche(
      c,
      [
        [x0 + lang * a + 2, y0],
        [x0 + lang, y0],
        [x0 + lang, y0 + hb],
        [x0 + lang * a + 2, y0 + hb],
      ],
      TISCH.hell,
    );
    const z1 = y0 + hb + (eng ? 10 : 18),
      z2 = z1 + (eng ? 14 : 21);
    schreib(c, `${zahl(W * a)} Joule im ${was}`, x0, z1, { g: g0 + 0.5, fett: 640 });
    schreib(c, `${zahl(W * (1 - a))} Joule ${REST[g]}`, x0, z2, { g: g0 + 0.5, farbe: TISCH.leise });

    if (g === 'bogen') {
      // Zugkraft über Auszug: Die Fläche ist die Arbeit
      const B = eng ? 104 : 190,
        H = eng ? 52 : 104,
        X = b - rand - B,
        Y = eng ? 74 : 150,
        zieht = q.los === null ? u : (q.neu?.s.u ?? u),
        kurve = (bis: number): [number, number][] =>
          Array.from({ length: 21 }, (_, i) => [
            X + (B * bis * i) / 20,
            Y - (H * zugkraft(zug, (bis * i) / 20)) / 360,
          ]);
      flaeche(c, [[X, Y], ...kurve(zieht), [X + B * zieht, Y]], farbe);
      strich(c, kurve(1), TISCH.hell, 1.5);
      strich(
        c,
        [
          [X, Y - H],
          [X, Y],
          [X + B, Y],
        ],
        TISCH.hell,
        1.5,
      );
      schreib(c, 'Zugkraft', X + 6, Y - H + 3, { g: g0 - 0.5, farbe: TISCH.leise });
      schreib(c, 'Auszug', X + B, Y + (eng ? 9 : 14), { g: g0 - 0.5, farbe: TISCH.leise, rechts: true });
    }

    const jetzt: Bahn | null = q.neu && { g: q.neu.s.geraet, f: q.neu.f, name: NAME[q.neu.s.geraet] };
    const alt: Bahn[] = Object.values(letzte)
      .filter((e) => e.s.geraet !== q.neu?.s.geraet)
      .map((e) => ({ g: e.s.geraet, f: e.f, name: NAME[e.s.geraet] }));
    zeichneWiese(
      c,
      { x: rand, y: hoch + (eng ? 8 : 22), b: b - 2 * rand, h: h - hoch - (eng ? 8 : 22) },
      {
        weit: q.weit,
        ziel,
        alt,
        jetzt: jetzt && q.t > 0 ? jetzt : null,
        t: q.t,
        farbe,
        treffer: !!q.neu?.treffer,
        eng,
      },
    );
  };

  const zeiger = (e: Zeiger): void => {
    const q = z.current,
      n = q.v;
    if (g !== 'bogen' || !n || lauf !== 'ruhe') return;
    // Lage des Zeigers entlang der Pfeilrichtung, gemessen vom Griff
    const w = (winkel * Math.PI) / 180,
      x = (e.x - n.x0) / n.s - 0.09 - 0.62 * Math.cos(w),
      y = (n.y0 - e.y) / n.s - 1.4 - 0.62 * Math.sin(w),
      l = x * Math.cos(w) + y * Math.sin(w),
      quer = Math.abs(-x * Math.sin(w) + y * Math.cos(w)),
      wert = klemme((-l - 0.17) / AUSZUG, 0, 1);
    if (e.art === 'ab' && quer < 0.4 && l < 0.1 && l > -1.2) {
      bereit();
      q.greift = true;
      setU(Math.round(wert * 55) / 55);
    } else if (e.art === 'zug' && q.greift) setU(Math.round(wert * 55) / 55);
    else if (e.art === 'auf' && q.greift) {
      q.greift = false;
      if (wert > 0.12) wirf(Math.round(wert * 55) / 55);
    }
  };
  const nimm = (x: Geraet): void => {
    klang('schalter');
    bereit();
    setG(x);
  };
  const gewicht = (x: number): void => {
    bereit();
    setM(x);
  };
  const lage = erg
    ? befund(erg, letzte)
    : lauf !== 'ruhe'
      ? null
      : {
          text:
            g === 'bogen'
              ? 'Zieh die Sehne im Bild nach hinten und lass sie los, oder nimm den Knopf.'
              : g === 'schleuder'
                ? 'Der Haken am Ende der Schleuder greift ins Ende des Speers. Wirf und achte auf die Punkte: Je weiter sie auseinanderliegen, desto schneller.'
                : 'Stell den Winkel ein und wirf. Die Punkte zeigen die Hand in gleichen Zeitabständen.',
          art: null,
        };
  const xx = (kg: number): number => Math.log10(kg * 1000),
    kurven = useMemo(
      () =>
        (['hand', 'schleuder', 'bogen'] as const).map((q) => ({
          q,
          p: Array.from({ length: 41 }, (_, i): [number, number] => [
            1.3 + (1.7 * i) / 40,
            tempo({ geraet: q, werfer, zug, u: 1, m: 10 ** (1.3 + (1.7 * i) / 40) / 1000 }),
          ]),
        })),
      [werfer, zug],
    );

  return (
    <>
      <Tisch>
        <Flaeche
          label={`${g === 'bogen' ? 'Eine Schützin mit Bogen' : g === 'hand' ? 'Jemand holt zum Speerwurf aus' : 'Jemand wirft mit der Speerschleuder'}. Darunter die Wiese mit einer Strohscheibe in ${ziel} Metern Entfernung.`}
          male={male}
          laeuft={lauf !== 'ruhe' || zoomt}
          onZeiger={zeiger}
          ziehen={g === 'bogen'}
          cursor={g === 'bogen' ? 'grab' : 'default'}
        />
      </Tisch>
      <Griffe>
        <Knopf art="haupt" disabled={lauf !== 'ruhe'} onClick={() => wirf(g === 'bogen' && u < 0.12 ? 1 : u)}>
          {g === 'bogen' ? 'Schießen' : 'Werfen'}
        </Knopf>
        <Regler
          label="Winkel"
          wert={winkel}
          min={0}
          max={50}
          schritt={0.5}
          text={`${zahl(winkel, 1)}°`}
          disabled={lauf !== 'ruhe'}
          onWert={(x) => (bereit(), setWinkel(x))}
        />
        <Regler
          label="Gewicht"
          wert={zuStufe(m)}
          min={0}
          max={100}
          schritt={0.5}
          text={`${zahl(m * 1000)} g`}
          disabled={lauf !== 'ruhe'}
          onWert={(x) => gewicht(vonStufe(x))}
        />
      </Griffe>
      <Steuerung>
        <Segmente
          label="Womit"
          wert={g}
          optionen={[
            { wert: 'hand', name: 'Hand' },
            { wert: 'schleuder', name: 'Schleuder' },
            { wert: 'bogen', name: 'Bogen' },
          ]}
          onWahl={nimm}
        />
        <Befund art={lage?.art ?? null}>
          {lage?.text ??
            (g === 'bogen'
              ? 'Der Bogen gibt alles auf einmal ab.'
              : 'Hand und Speer werden gemeinsam schneller, bis die Finger loslassen.')}
        </Befund>
        <Gruppe>
          <Regler
            label="Entfernung der Scheibe"
            wert={ziel}
            min={5}
            max={150}
            schritt={5}
            text={`${ziel} m`}
            disabled={lauf !== 'ruhe'}
            onWert={(x) => (bereit(), setZoomt(true), setZiel(x))}
          />
          {g === 'bogen' ? (
            <>
              <Regler
                label="Stärke des Bogens"
                wert={zug}
                min={80}
                max={350}
                schritt={10}
                text={`${zug} N`}
                disabled={lauf !== 'ruhe'}
                onWert={(x) => (bereit(), setZug(x))}
              />
              <Regler
                label="Auszug der Sehne"
                wert={Math.round(u * 55)}
                min={5}
                max={55}
                text={`${Math.round(u * 55)} cm`}
                disabled={lauf !== 'ruhe'}
                onWert={(x) => (bereit(), setU(x / 55))}
              />
            </>
          ) : (
            <Segmente
              label="Wer wirft"
              wert={werfer}
              optionen={[
                { wert: 'geuebt', name: 'Geübt' },
                { wert: 'neu', name: 'Zum ersten Mal' },
              ]}
              onWahl={(x) => (bereit(), setWerfer(x))}
            />
          )}
          <Reihe>
            {VORLAGEN.map(([n, x]) => (
              <Knopf
                key={n}
                klein
                aria-pressed={m === x}
                disabled={lauf !== 'ruhe'}
                onClick={() => gewicht(x)}
              >
                {n}, {zahl(x * 1000)} g
              </Knopf>
            ))}
          </Reihe>
        </Gruppe>
        <Messwerte>
          <Messwert name="Beim Loslassen" wert={zahl(v, 1)} einheit="m/s" />
          <Messwert name="Beschleunigt in" wert={zahl(T * 1000)} einheit="ms" />
          <Messwert name={`Arbeit, die im ${was} landet`} wert={zahl(a * 100)} einheit="%" anteil={a} />
          <Messwert
            name="Leistung"
            wert={W / T >= 1000 ? zahl(W / T / 1000, 1) : zahl(W / T)}
            einheit={W / T >= 1000 ? 'kW' : 'W'}
          />
        </Messwerte>
        <Gruppe titel="Welches Gerät passt zu welchem Gewicht?">
          <Kurve
            label="Tempo beim Loslassen über dem Gewicht des Geschosses. Bei leichten Geschossen ist der Bogen am schnellsten, bei schweren die Hand und die Schleuder."
            reihen={kurven.map(({ q, p }) => ({ p, dick: q === g ? 3 : 1.6 }))}
            x={[1.3, 3]}
            y={[0, 62]}
            xName="Gewicht"
            yName="m/s"
            xMarken={[
              [xx(0.025), '25 g'],
              [xx(0.1), '100 g'],
              [xx(0.3), '300 g'],
              [xx(0.8), '800 g'],
            ]}
            yMarken={[
              [0, '0'],
              [20, '20'],
              [40, '40'],
            ]}
            punkt={[xx(m), v]}
          >
            {kurven.map(({ q, p }) => (
              <text
                key={q}
                x={56}
                y={156 - (p[0]![1] / 62) * 142 + (q === 'bogen' ? -7 : 15)}
                fontSize={12}
                fill="var(--fg)"
                fontWeight={q === g ? 640 : 440}
              >
                {NAME[q]}
              </text>
            ))}
          </Kurve>
        </Gruppe>
      </Steuerung>
    </>
  );
}
