import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme } from '../../core/zahlen.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import {
  Flaeche,
  TISCH,
  flaeche,
  pfeil,
  scheibe,
  schreib,
  strich,
  type Male,
  type Zeiger,
} from '../flaeche.tsx';
import { Kurve } from '../kurven.tsx';
import {
  ABRISS,
  GERAETE,
  abgeloest,
  auftriebsbeiwert,
  druck,
  kraefte,
  mindesttempo,
  stromlinien,
  teilung,
  umriss,
  wettlauf,
  type Fluggeraet,
  type Punkt,
  type Stromlinie,
} from '../modelle/fluegel.ts';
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
import { silhouette } from './fluegel.bild.ts';

export const text: VersuchsText = {
  aufgaben: {
    tragen: 'Bring den Flyer der Brüder Wright bei höchstens 48 km/h in die Luft.',
    abriss: 'Stelle den Flügel so steil, dass die Strömung abreißt.',
    wettlauf: 'Lass zwei Luftpakete um den Flügel laufen. Kommen sie gleichzeitig an?',
    brett: 'Fliege mit einem völlig flachen Brett als Flügel.',
    langsam: 'Finde das langsamste Tempo, bei dem Lilienthals Gleiter noch trägt.',
  },
  erklaerung: [
    'Ein Flügel trägt, weil er Luft nach unten lenkt. Den Stoß, den er ihr nach unten gibt, bekommt er als Kraft nach oben zurück. Achte auf die Rauchfäden: Hinter dem Flügel laufen sie tiefer als davor.',
    'Oft heißt es, die Luft müsse oben einen längeren Weg nehmen und sei deshalb schneller, um an der Hinterkante ihre alten Nachbarn wiederzutreffen. Sie trifft sie nie wieder. Die obere Luft ist längst vorbei, wenn die untere ankommt. Auch ein flaches Brett mit zwei gleich langen Seiten fliegt.',
    'Wo die Luft schneller strömt, sinkt ihr Druck. Schalte die Druckpfeile ein: Der Sog auf der Oberseite trägt mehr als der Druck von unten.',
    'Doppeltes Tempo ergibt vierfachen Auftrieb. Deshalb trägt ein Verkehrsflugzeug je Quadratmeter Flügel rund 75-mal so viel wie Lilienthals Gleiter. Bezahlt wird das mit einer langen Startbahn: Langsam fliegen kann es nicht.',
    'Zu steil gestellt, folgt die Luft der Oberseite nicht mehr. Der Auftrieb bricht ein, gerade wenn man ihn am nötigsten braucht. Lilienthal stürzte 1896 ab, nachdem eine Böe seinen Gleiter aufgerichtet hatte. Die Wrights zogen daraus den Schluss, dass Steuern wichtiger ist als Kraft.',
  ],
  vereinfacht:
    'Die Strömung ist im Querschnitt und ohne Reibung gerechnet. Dass sie an der Hinterkante glatt abfließt und bei 14 Grad abreißt, ist als Regel eingebaut; je nach Profil geschieht das zwischen etwa 10 und 18 Grad. Das Totwasser dahinter ist gezeichnet, nicht gerechnet. Verluste an den Flügelspitzen stecken im Auftrieb. Die Werte des Verkehrsflugzeugs sind gerundet, und die Verdichtung der Luft bei seinem Tempo fehlt.',
  quellen: ['babinsky-2003', 'anderson-1997', 'jex-1985', 'culick-2003', 'raffel-2022', 'lilienthal-1889'],
};

const NAME: Record<Fluggeraet['id'], string> = {
  gleiter: 'Gleiter 1894',
  flyer: 'Flyer 1903',
  jet: 'Verkehrsflugzeug',
};
const HOEHEN = Array.from({ length: 19 }, (_, i) => -3.06 + i * 0.34);
/** Dauer zwischen zwei Rauchstößen und Tempo des Films */
const STOSS = 1.5,
  FILM = 1.7;

interface Rennen {
  oben: Stromlinie;
  unten: Stromlinie;
  zeitOben: number;
  zeitUnten: number;
  uhr: number;
  fertig: boolean;
}
const kraftText = (n: number): string =>
  n >= 1e5
    ? `${zahl(n / 1000, 0)} kN`
    : n >= 1e4
      ? `${zahl(n / 1000, 1)} kN`
      : `${zahl(Math.round(n / 10) * 10, 0)} N`;

export default function Fluegel() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const farbe = epochenfarbe('band').flint;
  const [geraet, setGeraet] = useState<Fluggeraet>(GERAETE[1]!);
  const [winkel, setWinkel] = useState(0);
  const [tempo, setTempo] = useState(geraet.tempo[2]);
  const [woelbung, setWoelbung] = useState(geraet.woelbung);
  const [pfeile, setPfeile] = useState(false);
  const rennen = useRef<Rennen | null>(null);
  const [lauf, setLauf] = useState<{ oben: number; unten: number } | 'laeuft' | null>(null);
  const flug = useRef({ hoehe: 0, v: 0, weg: 0 });
  const griff = useRef<{ y: number; w: number } | null>(null);

  const profil = useMemo(() => ({ woelbung, dicke: geraet.dicke }), [geraet, woelbung]);
  const k = kraefte(geraet, tempo, winkel, woelbung),
    riss = abgeloest(winkel);
  const bild = useMemo(() => {
    const t = teilung(profil, winkel);
    // Kein Faden soll genau auf die Vorderkante laufen, dort bliebe er stehen
    const h = HOEHEN.map((y) => (Math.abs(y - t) < 0.06 ? t + (y < t ? -0.06 : 0.06) : y));
    return {
      linien: stromlinien(profil, winkel, h),
      umriss: umriss(profil, winkel),
      druck: druck(profil, winkel),
    };
  }, [profil, winkel]);

  useEffect(() => {
    if (riss > 0.6) loese('abriss');
    if (k.verhaeltnis < 1 || riss > 0.05) return;
    if (geraet.id === 'flyer' && tempo <= 48) loese('tragen');
    if (woelbung === 0) loese('brett');
    if (geraet.id === 'gleiter' && tempo <= Math.ceil(mindesttempo(geraet, woelbung)) + 1) loese('langsam');
  }, [geraet, k.verhaeltnis, loese, riss, tempo, woelbung]);

  const waehle = (id: Fluggeraet['id']): void => {
    const g = GERAETE.find((x) => x.id === id)!;
    klang('klick');
    setGeraet(g);
    setTempo(g.tempo[2]);
    setWinkel(0);
    setWoelbung(g.woelbung);
    flug.current = { hoehe: id === 'jet' ? 0.5 : 0, v: 0, weg: 0 };
    rennen.current = null;
    setLauf(null);
  };
  /** Jede Änderung am Flügel macht das alte Rennen ungültig */
  const stelle = (w: number): void => {
    setWinkel(klemme(Math.round(w * 2) / 2, -4, 22));
    rennen.current = null;
    setLauf(null);
  };
  const starte = (): void => {
    const w = wettlauf(profil, winkel);
    rennen.current = { ...w, uhr: 0, fertig: false };
    klang('klick');
    setLauf('laeuft');
  };
  const ziel = useCallback(
    (r: Rennen): void => {
      setLauf({ oben: r.zeitOben, unten: r.zeitUnten });
      loese('wettlauf');
      klang('gelungen');
    },
    [loese],
  );

  const hinterkante = bild.umriss[0]![0];
  const male = useCallback<Male>(
    (c, b, h, dt, t) => {
      const r = rennen.current,
        f = flug.current;
      if (r && !r.fertig) {
        r.uhr += ruhe ? 99 : dt * 1.5;
        if (r.uhr > Math.max(ankunft(r.oben, hinterkante), ankunft(r.unten, hinterkante)) - beginn(r) + 0.3) {
          r.fertig = true;
          queueMicrotask(() => ziel(r));
        }
      }
      // Das Fluggerät folgt den Kräften, gedämpft, damit man es verfolgen kann
      // Abgerissen bremst der Flügel so stark, dass kein Motor das Tempo hält: Es fällt
      const zug = klemme(k.verhaeltnis - 1, -1, 0.7) * (1 - riss) - 0.75 * riss;
      f.v = klemme(f.v + (zug * 0.9 - f.v * 1.4) * dt, -0.9, 0.5);
      f.hoehe = klemme(f.hoehe + f.v * dt, 0, 1);
      if (f.hoehe === 0 || f.hoehe === 1) f.v = 0;
      if (ruhe) f.hoehe = k.verhaeltnis >= 1 && riss < 0.5 ? 0.6 : 0.02;
      f.weg += dt * (tempo / geraet.tempo[1]);
      zeichne(c, b, h, t, { geraet, winkel, riss, bild, k, pfeile, farbe, rennen: r, flug: f });
    },
    [bild, farbe, geraet, hinterkante, k, pfeile, riss, ruhe, tempo, winkel, ziel],
  );
  const zeiger = (z: Zeiger): void => {
    if (z.art === 'ab') griff.current = { y: z.y, w: winkel };
    if (z.art === 'auf' || z.art === 'raus') griff.current = null;
    if (z.art === 'zug' && griff.current) stelle(griff.current.w + (z.y - griff.current.y) * 0.12);
  };

  const vmin = mindesttempo(geraet, woelbung);
  const sage = (): { text: string; art: 'gut' | 'schlecht' | null } => {
    if (lauf === 'laeuft')
      return {
        text: 'Zwei Luftpakete starten nebeneinander und trennen sich an der Vorderkante.',
        art: null,
      };
    if (lauf) {
      const p = Math.round((1 - lauf.oben / lauf.unten) * 100);
      if (Math.abs(p) < 4)
        return {
          text: 'Beide kommen zusammen an. So ist es nur, wenn der Flügel keinen Auftrieb liefert.',
          art: null,
        };
      return p > 0
        ? {
            text: `Das obere Paket ist nach ${p} Prozent weniger Zeit an der Hinterkante. Das untere holt es nie mehr ein.`,
            art: 'gut',
          }
        : { text: 'Hier ist das untere Paket schneller. Dann zieht es den Flügel nach unten.', art: null };
    }
    if (riss > 0.3)
      return {
        text: 'Abgerissen. Der Flügel steht so steil, dass die Luft oben nicht mehr folgt. Der Auftrieb bricht ein, und der Flügel bremst nun so stark, dass kein Motor das Tempo hält.',
        art: 'schlecht',
      };
    if (k.auftrieb <= 0)
      return { text: 'So lenkt der Flügel keine Luft nach unten. Stelle ihn vorn etwas höher.', art: null };
    if (k.verhaeltnis < 1)
      return {
        text: `Der Auftrieb trägt erst ${zahl(Math.floor(k.verhaeltnis * 100), 0)} Prozent des Gewichts. Schneller oder steiler hilft.${tempo < vmin ? ` Unter ${zahl(Math.ceil(vmin), 0)} km/h reicht aber kein Winkel mehr.` : ''}`,
        art: null,
      };
    if (woelbung === 0)
      return {
        text: 'Ein flaches Brett fliegt. Oben und unten ist der Weg gleich lang, und doch strömt die Luft oben schneller.',
        art: 'gut',
      };
    if (k.verhaeltnis > 1.25)
      return {
        text: `Der Auftrieb ist ${zahl(k.verhaeltnis, 1)}-mal so groß wie das Gewicht. ${NAME[geraet.id]} steigt.`,
        art: 'gut',
      };
    return {
      text:
        geraet.id === 'flyer'
          ? 'Es trägt. Am 17. Dezember 1903 blies der Wind so stark, dass der Flyer über dem Boden kaum schneller als ein Läufer war.'
          : 'Es trägt. Auftrieb und Gewicht halten sich die Waage.',
      art: 'gut',
    };
  };
  const befund = sage();
  const kurve = useMemo(
    () =>
      Array.from({ length: 53 }, (_, i): [number, number] => [
        -4 + i / 2,
        auftriebsbeiwert(-4 + i / 2, woelbung, geraet.streckung),
      ]),
    [geraet, woelbung],
  );
  return (
    <>
      <Tisch>
        <Flaeche
          label={`Windkanal mit dem Querschnitt eines Flügels, ${zahl(winkel, 1)} Grad angestellt. ${befund.text}`}
          male={male}
          laeuft={!ruhe}
          onZeiger={zeiger}
          ziehen
          cursor="ns-resize"
        />
      </Tisch>
      <Griffe>
        <Regler
          label="Anstellwinkel"
          wert={winkel}
          min={-4}
          max={22}
          schritt={0.5}
          text={`${zahl(winkel, 1)}°`}
          onWert={stelle}
        />
        <Regler
          label="Tempo gegen die Luft"
          wert={tempo}
          min={geraet.tempo[0]}
          max={geraet.tempo[1]}
          schritt={geraet.id === 'jet' ? 10 : 1}
          text={`${tempo} km/h`}
          onWert={setTempo}
        />
      </Griffe>
      <Steuerung>
        <Segmente
          label="Fluggerät"
          wert={geraet.id}
          optionen={GERAETE.map((g) => ({ wert: g.id, name: NAME[g.id] }))}
          onWahl={waehle}
        />
        <Befund art={befund.art}>{befund.text}</Befund>
        <Reihe>
          <Knopf art="haupt" disabled={lauf === 'laeuft' || riss > 0.05} onClick={starte}>
            Zwei Luftpakete starten
          </Knopf>
        </Reihe>
        <Gruppe titel="Flügel">
          <Regler
            label="Wölbung"
            wert={woelbung}
            min={0}
            max={0.1}
            schritt={0.005}
            text={woelbung ? `${zahl(woelbung * 100, 1)} Prozent der Tiefe` : 'flach'}
            onWert={(w) => {
              setWoelbung(w);
              rennen.current = null;
              setLauf(null);
            }}
          />
          <Schalter an={pfeile} onWechsel={setPfeile}>
            Druck auf der Oberfläche
          </Schalter>
        </Gruppe>
        <Messwerte>
          <Messwert name="Auftrieb" wert={kraftText(Math.max(0, k.auftrieb))} anteil={k.verhaeltnis / 1.5} />
          <Messwert name="Gewicht" wert={kraftText(k.gewicht)} anteil={1 / 1.5} />
          <Messwert
            name="Weit gleiten je Meter Höhe"
            wert={k.auftrieb > 0 ? zahl(k.auftrieb / k.widerstand, 1) : '0'}
            einheit="m"
          />
          <Messwert
            name="Fläche und Masse"
            wert={`${zahl(geraet.flaeche, 0)} m²`}
            einheit={`für ${geraet.masse >= 1000 ? `${zahl(geraet.masse / 1000, 0)} t` : `${geraet.masse} kg`}`}
          />
        </Messwerte>
        <Gruppe titel="Auftrieb und Winkel">
          <Kurve
            label={`Der Auftrieb wächst mit dem Winkel und bricht bei ${ABRISS} Grad ein.`}
            reihen={[{ p: kurve }]}
            x={[-4, 22]}
            y={[-0.2, 2.4]}
            xName="Anstellwinkel"
            yName="Auftriebsbeiwert"
            xMarken={[0, 5, 10, 15, 20].map((v) => [v, `${v}°`] as const)}
            yMarken={[0, 1, 2].map((v) => [v, String(v)] as const)}
            punkt={[winkel, k.beiwert]}
          />
        </Gruppe>
      </Steuerung>
    </>
  );
}

// ---------------------------------------------------------------- Bild

interface Lage {
  geraet: Fluggeraet;
  winkel: number;
  riss: number;
  bild: { linien: Stromlinie[]; umriss: Punkt[]; druck: { ort: Punkt; aussen: Punkt; cp: number }[] };
  k: ReturnType<typeof kraefte>;
  pfeile: boolean;
  farbe: string;
  rennen: Rennen | null;
  flug: { hoehe: number; v: number; weg: number };
}
/** Zeitpunkt, zu dem beide Pakete kurz vor dem Flügel stehen */
const beginn = (r: Rennen): number => r.oben.t[r.oben.p.findIndex((q) => q[0] > -3.4)]!;
/** Zeitpunkt, zu dem ein Paket knapp hinter der Hinterkante ankommt */
const ankunft = (l: Stromlinie, hinten: number): number => l.t[l.p.findIndex((q) => q[0] >= hinten + 0.12)]!;
const amOrt = (l: Stromlinie, t: number): Punkt => {
  const i = klemme(t / (l.t[1]! - l.t[0]!), 0, l.p.length - 1.001),
    a = l.p[Math.floor(i)]!,
    b = l.p[Math.floor(i) + 1]!,
    q = i % 1;
  return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
};

function zeichne(c: CanvasRenderingContext2D, b: number, h: number, t: number, l: Lage): void {
  const eng = b < 560,
    g = eng ? 11 : 13,
    boden = h * (eng ? 0.72 : 0.7);
  const s = Math.min(b / (eng ? 8 : 10.4), boden / 6.1),
    cx = b * (eng ? 0.47 : 0.45),
    cy = boden * 0.5;
  const X = (p: Punkt): number => cx + p[0] * s,
    Y = (p: Punkt): number => cy - p[1] * s;
  c.fillStyle = TISCH.grund;
  c.fillRect(0, 0, b, h);
  c.save();
  c.beginPath();
  c.rect(0, 0, b, boden);
  c.clip();
  // Rauchfäden
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(151,162,159,.42)';
  c.lineWidth = 1.2;
  for (const f of l.bild.linien) {
    c.beginPath();
    f.p.forEach((p, i) => (i ? c.lineTo(X(p), Y(p)) : c.moveTo(X(p), Y(p))));
    c.stroke();
  }
  // Rauchstöße: gemeinsam gestartet, also zeigen sie, wo die Luft schneller ist
  const phase = (t * FILM) % STOSS;
  for (let k = 0; k < 11; k++) {
    const z = phase + k * STOSS;
    for (const oben of [true, false]) {
      const reihe = l.bild.linien.filter((f) => f.oben === oben && z < f.t[f.t.length - 1]!);
      c.strokeStyle = 'rgba(228,232,229,.2)';
      c.lineWidth = 1;
      c.beginPath();
      reihe.forEach((f, i) => {
        const p = amOrt(f, z);
        if (i) c.lineTo(X(p), Y(p));
        else c.moveTo(X(p), Y(p));
      });
      if (l.riss < 0.3 || !oben) c.stroke();
      c.strokeStyle = TISCH.kreide;
      c.lineWidth = eng ? 2 : 2.6;
      for (const f of reihe) {
        c.beginPath();
        for (let q = 0; q <= 5; q++) {
          const p = amOrt(f, Math.max(0, z - 0.22 + (q / 5) * 0.22));
          if (q) c.lineTo(X(p), Y(p));
          else c.moveTo(X(p), Y(p));
        }
        c.stroke();
      }
    }
  }
  // Totwasser
  if (l.riss > 0.02) wirbel(c, l, t, X, Y, s);
  // Flügel
  const u = l.bild.umriss.map((p): Punkt => [X(p), Y(p)]);
  flaeche(c, u, l.geraet.id === 'jet' ? '#c3cacb' : '#dccfae');
  strich(c, u, '#0f1215', 1.5, [], true);
  if (l.geraet.id !== 'jet')
    for (const x of [0.06, 0.3, 0.62]) {
      // Holme im Querschnitt
      const i = Math.round((u.length / 2) * (1 - x)),
        a = u[i]!,
        d = u[u.length - 1 - i]!;
      scheibe(c, (a[0] + d[0]) / 2, (a[1] + d[1]) / 2, Math.max(2, s * 0.06), '#7a5a35');
    }
  if (l.pfeile && l.riss < 0.3)
    for (const d of l.bild.druck) {
      const lang = Math.min(1.25, Math.abs(d.cp) * 0.42) * s;
      if (lang < 5) continue;
      const x = X(d.ort),
        y = Y(d.ort),
        nx = d.aussen[0],
        ny = -d.aussen[1],
        weg = 3;
      if (d.cp < 0)
        pfeil(
          c,
          x + nx * weg,
          y + ny * weg,
          x + nx * (lang + weg),
          y + ny * (lang + weg),
          l.farbe,
          eng ? 1.4 : 2,
        );
      else
        pfeil(
          c,
          x + nx * (lang + weg),
          y + ny * (lang + weg),
          x + nx * weg,
          y + ny * weg,
          TISCH.leise,
          eng ? 1.4 : 2,
        );
    }
  // Kräfte greifen im vorderen Viertel an
  if (!l.pfeile) {
    const W = Math.min(boden * 0.2, 96),
      a = l.winkel * (Math.PI / 180),
      px = cx - Math.cos(a) * s,
      py = cy - Math.sin(a) * s;
    const auf = klemme(l.k.verhaeltnis, -0.6, 1.9) * W;
    pfeil(c, px, py, px, py + W, TISCH.leise, eng ? 3 : 4);
    if (Math.abs(auf) > 4) pfeil(c, px, py, px, py - auf, l.farbe, eng ? 4 : 5);
    scheibe(c, px, py, eng ? 3.5 : 5, TISCH.kreide);
    schreib(
      c,
      `Auftrieb ${kraftText(Math.max(0, l.k.auftrieb))}`,
      px + (eng ? 8 : 12),
      py - Math.max(auf, 24) + 4,
      { g, fett: 560, grund: 'rgba(27,32,37,.78)' },
    );
    schreib(c, `Gewicht ${kraftText(l.k.gewicht)}`, px + (eng ? 8 : 12), py + W - 2, {
      g,
      farbe: TISCH.leise,
      grund: 'rgba(27,32,37,.78)',
    });
  }
  // Zwei Luftpakete
  const r = l.rennen;
  if (r) {
    const z = beginn(r) + r.uhr,
      hinten = l.bild.umriss[0]![0];
    for (const [f, n] of [
      [r.oben, 'oben'],
      [r.unten, 'unten'],
    ] as const) {
      // Am Ziel stehen bleiben: Wer zuerst da ist, wartet
      const halt = ankunft(f, hinten),
        p = amOrt(f, Math.min(z, halt));
      const y = Y(p) + (n === 'oben' ? -7 : 7);
      scheibe(c, X(p), y, eng ? 6 : 8, n === 'oben' ? l.farbe : TISCH.kreide, TISCH.grund, 2);
      if (z >= halt)
        schreib(
          c,
          n === 'oben' ? 'oben am Ziel' : 'unten erst jetzt',
          X(p) + 14,
          y + (n === 'oben' ? -3 : 5),
          { g, grund: 'rgba(27,32,37,.85)', fett: 560 },
        );
    }
  }
  const wx = eng ? 10 : 20,
    wy = eng ? 14 : 22,
    wb = schreib(c, 'Wind', wx, wy, { g, farbe: TISCH.leise, grund: TISCH.grund });
  pfeil(c, wx + wb + 8, wy, wx + wb + (eng ? 34 : 46), wy, TISCH.leise, 2);
  c.restore();
  flugbild(c, b, h, boden, l, eng, g);
}
/** Drehende Fetzen im Totwasser; sie sind Zeichnung, nicht Rechnung */
function wirbel(
  c: CanvasRenderingContext2D,
  l: Lage,
  t: number,
  X: (p: Punkt) => number,
  Y: (p: Punkt) => number,
  s: number,
): void {
  const u = l.bild.umriss,
    nase = u.reduce((m, p) => (p[0] < m[0] ? p : m)),
    heck = u[0]!;
  c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const q = (t * 0.17 + i / 9) % 1,
      x = nase[0] + 0.7 + q * 7.2,
      grund = x < heck[0] ? nase[1] + ((heck[1] - nase[1]) * (x - nase[0])) / (heck[0] - nase[0]) : heck[1];
    const hoch = Math.max(0.12, (nase[1] + 0.2 - grund) * (0.42 + 0.3 * Math.sin(i * 2.4))),
      r = Math.min(0.5, 0.16 + q * 0.4) * (0.6 + 0.4 * Math.abs(Math.sin(i * 1.7))),
      dreh = (i % 2 ? 1 : -1) * t * 3.4 + i;
    c.strokeStyle = `rgba(228,232,229,${(0.62 * l.riss * Math.min(1, q * 6) * Math.min(1, (1 - q) * 4)).toFixed(3)})`;
    c.lineWidth = 1.8;
    c.beginPath();
    for (let k = 0; k <= 26; k++) {
      const w = dreh + (k / 26) * 7.2,
        rr = r * (0.16 + (k / 26) * 0.84);
      const px = X([x, 0]) + Math.cos(w) * rr * s,
        py = Y([0, grund + hoch]) + Math.sin(w) * rr * s * 0.82;
      if (k) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
  }
}
/** Unten: das ganze Fluggerät von der Seite, es steigt oder bleibt am Boden */
function flugbild(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  oben: number,
  l: Lage,
  eng: boolean,
  g: number,
): void {
  const H = h - oben,
    grund = h - H * 0.17;
  c.fillStyle = TISCH.schatten;
  c.fillRect(0, oben, b, H);
  strich(
    c,
    [
      [0, oben],
      [b, oben],
    ],
    TISCH.linie,
    1,
  );
  // Der Wind kommt von links: Unten ziehen Bodenmarken vorbei, in der Reisehöhe des Verkehrsflugzeugs Wolkenfetzen
  const hoch = l.geraet.id === 'jet',
    weite = eng ? 46 : 74,
    weg = l.flug.weg * 260;
  if (hoch)
    for (let i = 0; i < 9; i++) {
      const x = ((weg * (0.5 + (i % 3) * 0.2) + i * 217) % (b + 160)) - 80,
        y = oben + H * (0.2 + ((i * 0.37) % 0.7));
      strich(
        c,
        [
          [x, y],
          [x + 34 + (i % 4) * 16, y],
        ],
        TISCH.linie,
        2,
      );
    }
  else {
    strich(
      c,
      [
        [0, grund],
        [b, grund],
      ],
      TISCH.hell,
      1.5,
    );
    for (let x = (weg % weite) - weite; x < b; x += weite)
      strich(
        c,
        [
          [x, grund + 5],
          [x + weite * 0.28, grund + 5],
        ],
        TISCH.linie,
        2,
      );
  }
  const y = grund - l.flug.hoehe * H * 0.5,
    neig = (l.flug.hoehe > 0.01 ? klemme(l.winkel * 0.6, -4, 14) + l.flug.v * 6 : 0) * (Math.PI / 180);
  silhouette(
    c,
    l.geraet.id,
    b * 0.45,
    y,
    H * (l.geraet.id === 'jet' ? 0.0064 : 0.0082),
    neig,
    TISCH.kreide,
    TISCH.leise,
  );
  const lage = Math.abs(l.flug.v) < 0.02 ? 'hält die Höhe' : l.flug.v > 0 ? 'steigt' : 'sinkt';
  schreib(
    c,
    hoch ? `11\u202f000 Meter hoch, ${lage}` : l.flug.hoehe > 0.02 ? 'fliegt' : 'am Boden',
    b - (eng ? 10 : 20),
    oben + (eng ? 14 : 20),
    { g, rechts: true, farbe: TISCH.leise },
  );
}
