import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { viele, zahl } from '../../core/time.ts';
import { klemme } from '../../core/zahlen.ts';
import { Knopf, Regler, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, scheibe, schreib, strich, type Male, type Zeiger } from '../flaeche.tsx';
import { Kurve } from '../kurven.tsx';
import {
  antwort,
  ausLinie,
  beispiele,
  lerne,
  linie,
  netz,
  richtig,
  ruecke,
  treffer,
  type Beispiel,
  type Muster,
  type Netz,
} from '../modelle/neuron.ts';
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

export const text: VersuchsText = {
  aufgaben: {
    hand: 'Trenne die beiden Haufen von Hand, ohne ein einziges falsches Beispiel.',
    regel: 'Lass das Neuron vergessen und die Linie dann selbst finden.',
    kreuz: 'Lass ein einzelnes Neuron zweihundertmal am Kreuzmuster scheitern.',
    schicht: 'Löse das Kreuzmuster mit Zwischenneuronen.',
    sparsam: 'Umschließe den Ring mit so wenigen Zwischenneuronen wie möglich.',
  },
  erklaerung: [
    'Ein künstliches Neuron wägt ab. Es nimmt jede Eingabe mal ein Gewicht, zählt zusammen und vergleicht mit einer Schwelle. Bei zwei Eingaben ergibt das eine gerade Linie durch das Feld: auf der einen Seite sagt es Kreis, auf der anderen Quadrat.',
    'Frank Rosenblatt gab dem Neuron 1958 eine Lernregel. Liegt ein Beispiel auf der falschen Seite, rückt die Linie ein Stück. Gibt es eine trennende Linie, dann findet die Regel sie in endlich vielen Schritten. Das ist bewiesen.',
    'Beim Kreuzmuster gibt es keine solche Linie. Marvin Minsky und Seymour Papert rechneten 1969 vor, woran einfache Perceptrons grundsätzlich scheitern, und die Begeisterung kühlte für Jahre ab.',
    'Zwischenneuronen ziehen jeweils eine eigene Linie, und das letzte Neuron verrechnet sie. Schwer war nur, sie einzustellen: Wer ist schuld, wenn das Ergebnis falsch ist? Die Rückrechnung des Fehlers, seit 1986 weithin bekannt, verteilt die Schuld auf alle Gewichte.',
    'Große Netze tun dasselbe mit Milliarden Gewichten. Niemand schreibt ihnen die Grenze vor, deshalb kann auch niemand sie einfach ablesen.',
  ],
  vereinfacht:
    'Gelernt wird mit wenigen Dutzend Beispielen und zwei Eingaben. Ob das Gelernte auch für neue Beispiele taugt, wird hier nicht geprüft; bei großen Netzen ist gerade das die entscheidende Frage. Von einer Nervenzelle hat das künstliche Neuron nur das Zusammenzählen und Auslösen übernommen.',
  quellen: ['rosenblatt-1958', 'minsky-1969', 'rumelhart-1986', 'lecun-2015'],
};

const NAMEN: Record<Muster, string> = { haufen: 'Zwei Haufen', kreuz: 'Über Kreuz', ring: 'Ring' };
const FELD = 44,
  WORT = ['keine', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];
interface Stand {
  runde: number;
  gut: number;
  rucke: number;
  kurve: [number, number][];
}
interface Rahmen {
  x: number;
  y: number;
  s: number;
  eng: boolean;
}
const rahmen = (b: number, h: number): Rahmen => {
  const eng = b < 560,
    rand = eng ? 10 : 30,
    s = Math.min(h - rand * 2, b * (eng ? 0.62 : 0.56));
  return { x: rand, y: (h - s) / 2, s, eng };
};

export default function Neuron() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const farbe = epochenfarbe('rechnen').flint;
  const [muster, setMuster] = useState<Muster>('haufen');
  const [punkte, setPunkte] = useState<Beispiel[]>(() => beispiele('haufen'));
  const [eigene, setEigene] = useState(false);
  const [mitte, setMitte] = useState(0);
  const [laeuft, setLaeuft] = useState(false);
  const [art, setArt] = useState<'kreis' | 'quadrat'>('kreis');
  const [zeiger, setZeiger] = useState<[number, number] | null>(null);
  const n = useRef<Netz>(ausLinie(20, -0.5));
  const saat = useRef(3);
  const lauf = useRef({
    rest: 0,
    i: 0,
    rucke: 0,
    ruhig: 0,
    aktuell: -1,
    kurve: [] as [number, number][],
    uhr: 0,
  });
  const [stand, setStand] = useState<Stand>(() => ({
    runde: 0,
    gut: treffer(n.current, punkte),
    rucke: 0,
    kurve: [],
  }));
  const [hand, setHand] = useState(() => linie(n.current));
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Im Feld liegen vierzig Beispiele, Kreise und Quadrate. Drehe und verschiebe die Linie, bis alle Kreise auf der hellen Seite liegen.',
  });
  const puffer = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = FELD;
    return c;
  }, []);

  const melde = useCallback((): void => {
    const l = lauf.current;
    setStand({
      runde: n.current.runde,
      gut: treffer(n.current, punkte),
      rucke: l.rucke,
      kurve: [...l.kurve],
    });
  }, [punkte]);
  const frisch = useCallback((m: number, l: readonly Beispiel[]): void => {
    n.current = m ? netz(m, ++saat.current * 7) : netz(0, ++saat.current * 7);
    lauf.current = { rest: 0, i: 0, rucke: 0, ruhig: 0, aktuell: -1, kurve: [], uhr: 0 };
    setHand(linie(n.current));
    setLaeuft(false);
    setStand({ runde: 0, gut: treffer(n.current, l), rucke: 0, kurve: [] });
  }, []);

  const stelle = (grad: number, weg: number): void => {
    n.current = ausLinie(grad, weg);
    lauf.current = { rest: 0, i: 0, rucke: 0, ruhig: 0, aktuell: -1, kurve: [], uhr: 0 };
    setHand({ grad, weg });
    const g = treffer(n.current, punkte),
      falsch = punkte.length - g;
    setStand({ runde: 0, gut: g, rucke: 0, kurve: [] });
    if (!falsch && !eigene && muster === 'haufen') loese('hand');
    setBefund(
      falsch
        ? {
            text: `${falsch === 1 ? 'Ein Beispiel liegt' : `${falsch} Beispiele liegen`} auf der falschen Seite.`,
          }
        : {
            text: 'Alle Beispiele liegen richtig. Du hast getan, was sonst die Lernregel tut: Gewichte und Schwelle eingestellt.',
            art: 'gut',
          },
    );
  };
  const fertig = useCallback(
    (grund: 'alles' | 'endlos' | 'haengt'): void => {
      setLaeuft(false);
      melde();
      const k = lauf.current,
        r = n.current.runde;
      if (grund === 'alles') {
        klang('gelungen');
        if (!eigene) {
          if (!mitte && muster === 'haufen') loese('regel');
          if (mitte && muster === 'kreuz') loese('schicht');
          if (mitte === 3 && muster === 'ring') loese('sparsam');
        }
        return setBefund({
          text: mitte
            ? `Nach ${viele(r, 'einer Runde', 'Runden')} liegt jedes Beispiel richtig. Die ${mitte === 1 ? 'eine Linie' : `${WORT[mitte]} Linien`} der Zwischenneuronen hat das letzte Neuron zu einer Grenze verrechnet.${muster === 'ring' && mitte > 3 ? ' Es geht mit weniger.' : ''}`
            : `Nach ${viele(r, 'einem Beispiel', 'Beispielen')} und ${viele(k.rucke, 'einer Korrektur', 'Korrekturen')} liegt alles richtig. Niemand hat dem Neuron gesagt, wo die Linie hingehört.`,
          art: 'gut',
        });
      }
      klang('dumpf');
      if (grund === 'endlos') {
        if (muster === 'kreuz' && !eigene) loese('kreuz');
        return setBefund({
          text: `Zweihundert Beispiele, ${zahl(k.rucke)} Korrekturen, und die Linie findet keine Ruhe. Rückt sie für das eine Eck zurecht, liegt das andere falsch. Keine Gerade trennt dieses Muster.`,
          art: 'schlecht',
        });
      }
      setBefund({
        text:
          mitte < 3 && muster === 'ring'
            ? 'So geht es nicht: Zwei Linien umschließen keine Fläche.'
            : 'Hängen geblieben. Jede kleine Änderung macht es schlechter, obwohl eine bessere Lösung existiert. Lass das Netz vergessen und neu beginnen, oder gib ihm ein Neuron mehr.',
        art: 'schlecht',
      });
    },
    [eigene, loese, melde, mitte, muster],
  );

  /** Lernt um `dt` Sekunden weiter */
  const weiter = useCallback(
    (dt: number): void => {
      const l = lauf.current,
        N = n.current;
      l.rest += dt * (mitte ? 45 : Math.min(60, 9 + N.runde * 0.35));
      let ende: 'alles' | 'endlos' | 'haengt' | null = null;
      while (l.rest >= 1 && !ende) {
        l.rest -= 1;
        if (mitte) {
          lerne(N, punkte);
          const falsch = punkte.length - treffer(N, punkte);
          if (N.runde % 4 === 0 || !falsch) l.kurve.push([N.runde, falsch]);
          if (!falsch) ende = 'alles';
          else if (N.runde >= 700) ende = 'haengt';
        } else {
          l.aktuell = l.i++ % punkte.length;
          if (ruecke(N, punkte[l.aktuell]!)) {
            l.rucke++;
            l.ruhig = 0;
          } else l.ruhig++;
          if (l.ruhig >= punkte.length) ende = 'alles';
          else if (N.runde >= 200 && l.ruhig < 4) ende = 'endlos';
        }
      }
      if (ende) {
        l.aktuell = -1;
        setHand(linie(N));
        const e = ende;
        queueMicrotask(() => fertig(e));
      }
    },
    [fertig, mitte, punkte],
  );
  const los = (): void => {
    if (laeuft) {
      setLaeuft(false);
      return melde();
    }
    lauf.current.ruhig = 0;
    // Am Ende eines Versuchs beginnt die Zählung neu, das Gelernte bleibt
    if (n.current.runde >= (mitte ? 700 : 200)) n.current.runde = 0;
    klang('klick');
    setBefund({
      text: mitte
        ? 'Das Netz misst den Fehler über alle Beispiele und verteilt ihn rückwärts auf seine Gewichte. Die gestrichelten Linien gehören den Zwischenneuronen.'
        : 'Ein Beispiel nach dem anderen. Liegt es falsch, rückt die Linie ein Stück.',
    });
    if (ruhe) for (let i = 0; i < 60; i++) weiter(0.5);
    else setLaeuft(true);
  };

  const male = useCallback<Male>(
    (c, b, h, dt) => {
      const l = lauf.current;
      if (laeuft) {
        weiter(dt);
        l.uhr += dt;
        if (l.uhr > 0.2) {
          l.uhr = 0;
          queueMicrotask(melde);
        }
      }
      zeichne(c, b, h, n.current, punkte, l.aktuell, farbe, puffer, zeiger);
    },
    [farbe, laeuft, melde, puffer, punkte, weiter, zeiger],
  );
  const setze = (x: number, y: number): void => {
    const da = punkte.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 0.07);
    const neu =
      da >= 0
        ? punkte.filter((_, i) => i !== da)
        : [...punkte, { x, y, art: art === 'kreis' ? 1 : 0 } as Beispiel];
    if (neu.length < 2) return;
    klang(da >= 0 ? 'tropfen' : 'klick');
    setEigene(true);
    setPunkte(neu);
    setStand((s) => ({ ...s, gut: treffer(n.current, neu) }));
    lauf.current.ruhig = 0;
    setBefund({
      text:
        da >= 0
          ? 'Beispiel entfernt.'
          : `Ein ${art === 'kreis' ? 'Kreis' : 'Quadrat'} mehr. Lass weiterlernen und sieh, ob die Grenze nachgibt.`,
    });
  };
  const ausOrt = (x: number, y: number, b: number, h: number): [number, number] | null => {
    const r = rahmen(b, h),
      u = ((x - r.x) / r.s) * 2 - 1,
      v = 1 - ((y - r.y) / r.s) * 2;
    return Math.abs(u) <= 1 && Math.abs(v) <= 1 ? [u, v] : null;
  };
  const tippe = (z: Zeiger, b: number, h: number): void => {
    if (z.art !== 'ab') return;
    const p = ausOrt(z.x, z.y, b, h);
    if (p) setze(...p);
  };
  const taste = (e: KeyboardEvent): void => {
    const s = e.shiftKey ? 0.02 : 0.1,
      [x, y] = zeiger ?? [0, 0];
    const weg: Record<string, [number, number]> = {
      ArrowLeft: [-s, 0],
      ArrowRight: [s, 0],
      ArrowUp: [0, s],
      ArrowDown: [0, -s],
    };
    const w = weg[e.key];
    if (w) setZeiger([klemme(x + w[0], -1, 1), klemme(y + w[1], -1, 1)]);
    else if (e.key === 'Enter' || e.key === ' ') setze(x, y);
    else return;
    e.preventDefault();
  };
  const waehle = (m: Muster): void => {
    const l = beispiele(m);
    setMuster(m);
    setPunkte(l);
    setEigene(false);
    frisch(mitte, l);
    setBefund({
      text: {
        haufen: 'Zwei Haufen, gut getrennt. Eine Linie genügt.',
        kreuz:
          'Kreise links oben und rechts unten, Quadrate in den anderen Ecken. Versuch es mit einer einzigen Linie.',
        ring: 'Kreise in der Mitte, Quadrate ringsum. Wie viele gerade Linien braucht man, um etwas einzuschließen?',
      }[m],
    });
  };
  useEffect(() => () => void (lauf.current.rest = 0), []);

  const falsch = punkte.length - stand.gut,
    kurveX = Math.max(60, ...stand.kurve.map((p) => p[0]));
  return (
    <>
      <Tisch>
        <Flaeche
          label={`Feld mit ${punkte.length} Beispielen und die Grenze des Netzes, ${falsch === 1 ? 'eines liegt' : `${falsch} liegen`} falsch. Daneben der Aufbau: zwei Eingaben, ${mitte} Zwischenneuronen, eine Antwort. Pfeiltasten bewegen das Kreuz, die Eingabetaste setzt ein Beispiel.`}
          male={male}
          laeuft={laeuft}
          onZeiger={tippe}
          cursor="crosshair"
          tabIndex={0}
          onKeyDown={taste}
        />
      </Tisch>
      <Griffe>
        <Reihe>
          <Knopf art="haupt" onClick={los} disabled={!laeuft && !falsch && stand.runde > 0}>
            {laeuft ? 'Anhalten' : 'Lernen'}
          </Knopf>
          <Knopf
            icon="neustart"
            onClick={() => (
              frisch(mitte, punkte),
              setBefund({ text: 'Vergessen. Die Gewichte sind neu ausgewürfelt.' })
            )}
          >
            Vergessen
          </Knopf>
        </Reihe>
        {!mitte && (
          <>
            <Regler
              label="Drehen"
              wert={Math.round(hand.grad)}
              min={0}
              max={360}
              schritt={5}
              text={`${Math.round(hand.grad)}°`}
              disabled={laeuft}
              onWert={(g) => stelle(g, hand.weg)}
            />
            <Regler
              label="Verschieben"
              wert={klemme(Math.round(hand.weg * 20) / 20, -1, 1)}
              min={-1}
              max={1}
              schritt={0.05}
              text={zahl(hand.weg, 2)}
              disabled={laeuft}
              onWert={(w) => stelle(hand.grad, w)}
            />
          </>
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Muster"
          wert={muster}
          optionen={(Object.keys(NAMEN) as Muster[]).map((m) => ({ wert: m, name: NAMEN[m] }))}
          onWahl={waehle}
        />
        <Befund art={befund.art}>{befund.text}</Befund>
        <Gruppe titel="Aufbau">
          <Regler
            label="Zwischenneuronen"
            wert={mitte}
            min={0}
            max={8}
            text={mitte ? String(mitte) : 'keine, nur ein Neuron'}
            onWert={(m) => {
              setMitte(m);
              frisch(m, punkte);
              setBefund({
                text: m
                  ? `${m === 1 ? 'Ein Zwischenneuron zieht seine Linie' : `${WORT[m]![0]!.toUpperCase()}${WORT[m]!.slice(1)} Zwischenneuronen ziehen je eine Linie`}, das letzte Neuron verrechnet ${m === 1 ? 'sie' : 'sie miteinander'}. Von Hand wäre das mühsam, lass es lernen.`
                  : 'Ein einzelnes Neuron, also eine einzige Linie.',
              });
            }}
          />
        </Gruppe>
        <Messwerte>
          <Messwert
            name="Falsch zugeordnet"
            wert={zahl(falsch)}
            einheit={`von ${punkte.length}`}
            anteil={falsch / punkte.length}
          />
          <Messwert
            name={mitte ? 'Runden über alle Beispiele' : 'Angesehene Beispiele'}
            wert={zahl(stand.runde)}
          />
          <Messwert name="Einstellbare Zahlen" wert={mitte ? mitte * 4 + 1 : 3} />
          {!mitte && <Messwert name="Korrekturen" wert={zahl(stand.rucke)} />}
        </Messwerte>
        {mitte > 0 && stand.kurve.length > 1 && (
          <Kurve
            label="Falsch zugeordnete Beispiele im Lauf der Runden"
            reihen={[{ p: stand.kurve }]}
            x={[0, kurveX]}
            y={[0, 1.18 * Math.max(20, ...stand.kurve.map((p) => p[1]))]}
            xName="Runden"
            yName="falsch zugeordnet"
            xMarken={[
              [0, '0'],
              [Math.round(kurveX / 2), zahl(Math.round(kurveX / 2))],
            ]}
            yMarken={[
              [0, '0'],
              [10, '10'],
              [20, '20'],
            ]}
            punkt={stand.kurve[stand.kurve.length - 1]}
          />
        )}
        <Gruppe titel="Eigene Beispiele">
          <Segmente
            label="Neues Beispiel"
            wert={art}
            optionen={[
              { wert: 'kreis', name: 'Kreis' },
              { wert: 'quadrat', name: 'Quadrat' },
            ]}
            onWahl={setArt}
          />
          <p>Tippe ins Feld, um eins zu setzen. Tippst du auf ein vorhandenes, verschwindet es.</p>
        </Gruppe>
      </Steuerung>
    </>
  );
}

// ---------------------------------------------------------------- Bild

const mische = (
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (h: string): [number, number, number] =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

function zeichne(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  n: Netz,
  punkte: readonly Beispiel[],
  aktuell: number,
  farbe: string,
  puffer: HTMLCanvasElement,
  zeiger: [number, number] | null,
): void {
  const R = rahmen(b, h),
    X = (x: number): number => R.x + ((x + 1) / 2) * R.s,
    Y = (y: number): number => R.y + ((1 - y) / 2) * R.s;
  c.fillStyle = TISCH.grund;
  c.fillRect(0, 0, b, h);
  // Antwort des Netzes für jeden Ort im Feld
  const pc = puffer.getContext('2d')!,
    bild = pc.createImageData(FELD, FELD),
    dunkel = rgb(TISCH.schatten),
    hell = mische(rgb(TISCH.grund), rgb(farbe), 0.62);
  for (let j = 0; j < FELD; j++)
    for (let i = 0; i < FELD; i++) {
      const a = antwort(n, ((i + 0.5) / FELD) * 2 - 1, 1 - ((j + 0.5) / FELD) * 2),
        q = mische(dunkel, hell, a),
        k = (j * FELD + i) * 4;
      [bild.data[k], bild.data[k + 1], bild.data[k + 2], bild.data[k + 3]] = [...q, 255];
    }
  pc.putImageData(bild, 0, 0);
  c.save();
  c.beginPath();
  c.rect(R.x, R.y, R.s, R.s);
  c.clip();
  c.imageSmoothingEnabled = n.mitte > 0;
  if (n.mitte) c.drawImage(puffer, R.x, R.y, R.s, R.s);
  else {
    // Ein einzelnes Neuron schneidet scharf
    c.fillStyle = TISCH.schatten;
    c.fillRect(R.x, R.y, R.s, R.s);
    const { grad, weg } = linie(n),
      a = (grad * Math.PI) / 180,
      nx = Math.cos(a),
      ny = Math.sin(a);
    c.fillStyle = `rgb(${hell.map(Math.round).join()})`;
    c.beginPath();
    for (const [i, [q, t]] of (
      [
        [weg, -4],
        [weg, 4],
        [weg + 6, 4],
        [weg + 6, -4],
      ] as const
    ).entries())
      c[i ? 'lineTo' : 'moveTo'](X(nx * q - ny * t), Y(ny * q + nx * t));
    c.fill();
    strich(
      c,
      [
        [X(nx * weg + ny * 4), Y(ny * weg - nx * 4)],
        [X(nx * weg - ny * 4), Y(ny * weg + nx * 4)],
      ],
      TISCH.kreide,
      2,
    );
  }
  for (let i = 0; i < n.mitte; i++) {
    const [p, q, s] = [n.w[i * 3]!, n.w[i * 3 + 1]!, n.w[i * 3 + 2]!],
      l = Math.hypot(p, q) || 1,
      nx = p / l,
      ny = q / l,
      weg = -s / l;
    strich(
      c,
      [
        [X(nx * weg + ny * 4), Y(ny * weg - nx * 4)],
        [X(nx * weg - ny * 4), Y(ny * weg + nx * 4)],
      ],
      'rgba(228,232,229,.55)',
      1.4,
      [6, 6],
    );
  }
  c.restore();
  strich(
    c,
    [
      [R.x, R.y],
      [R.x + R.s, R.y],
      [R.x + R.s, R.y + R.s],
      [R.x, R.y + R.s],
    ],
    TISCH.hell,
    1,
    [],
    true,
  );
  const g = R.eng ? 4.6 : 7;
  punkte.forEach((p, i) => {
    const x = X(p.x),
      y = Y(p.y),
      gut = richtig(n, p);
    if (p.art) scheibe(c, x, y, g, TISCH.weiss, '#0f1215', 1.5);
    else {
      c.fillStyle = '#0f1215';
      c.fillRect(x - g, y - g, g * 2, g * 2);
      c.strokeStyle = TISCH.weiss;
      c.lineWidth = R.eng ? 1.6 : 2;
      c.strokeRect(x - g, y - g, g * 2, g * 2);
    }
    if (i === aktuell) scheibe(c, x, y, g * 2.3, null, TISCH.weiss, 2.5);
    else if (!gut) {
      c.setLineDash([3, 3]);
      scheibe(c, x, y, g * 1.95, null, TISCH.kreide, 1.5);
      c.setLineDash([]);
    }
  });
  if (zeiger)
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ] as const)
      strich(
        c,
        [
          [X(zeiger[0]) - dx * 14, Y(zeiger[1]) - dy * 14],
          [X(zeiger[0]) + dx * 14, Y(zeiger[1]) + dy * 14],
        ],
        TISCH.weiss,
        2,
      );
  aufbau(c, b, h, n, R, puffer, hell);
}
/** Rechts neben dem Feld: Eingaben, Zwischenneuronen, Antwort. Dicke Linien sind starke Gewichte */
function aufbau(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  n: Netz,
  R: Rahmen,
  puffer: HTMLCanvasElement,
  hell: [number, number, number],
): void {
  const l = R.x + R.s + (R.eng ? 20 : 74),
    r = b - (R.eng ? 24 : 70),
    m = h / 2,
    g = R.eng ? 10 : 13,
    rad = R.eng ? 9 : 17;
  const ein: [number, number][] = [
      [l, m - R.s * 0.2],
      [l, m + R.s * 0.2],
    ],
    aus: [number, number] = [r, m];
  const mitte = Array.from({ length: n.mitte }, (_, i): [number, number] => [
    (l + r) / 2,
    m + (i - (n.mitte - 1) / 2) * Math.min(R.s / 4.4, R.s / n.mitte),
  ]);
  const faden = (a: [number, number], z: [number, number], w: number): void =>
    strich(
      c,
      [a, z],
      w > 0 ? TISCH.kreide : TISCH.leise,
      klemme(Math.abs(w) * (R.eng ? 0.7 : 1.1), 0.5, R.eng ? 4 : 7),
      w > 0 ? [] : [5, 5],
    );
  if (!n.mitte) {
    const s = 3 / Math.max(0.3, Math.hypot(n.w[0]!, n.w[1]!));
    ein.forEach((e, i) => faden(e, aus, n.w[i]! * s));
  }
  mitte.forEach((z, i) => {
    ein.forEach((e, k) => faden(e, z, n.w[i * 3 + k]!));
    faden(z, aus, n.v[i]!);
  });
  ein.forEach(([x, y], i) => {
    scheibe(c, x, y, rad * 0.8, TISCH.feld2, TISCH.kreide, 1.5);
    schreib(c, i ? '↕' : '↔', x, y + 1, { g: g + 1, mitte: true, fett: 600 });
  });
  // Jedes Zwischenneuron zeigt, auf welcher Seite seiner Linie es anspringt
  mitte.forEach(([x, y], i) => {
    const w = Math.atan2(-n.w[i * 3 + 1]!, n.w[i * 3]!),
      q = klemme(-n.w[i * 3 + 2]! / (Math.hypot(n.w[i * 3]!, n.w[i * 3 + 1]!) || 1), -0.95, 0.95),
      o = Math.acos(q);
    scheibe(c, x, y, rad, TISCH.schatten);
    c.fillStyle = `rgb(${hell.map(Math.round).join()})`;
    c.beginPath();
    c.arc(x, y, rad, w - o, w + o);
    c.closePath();
    c.fill();
    scheibe(c, x, y, rad, null, TISCH.kreide, 1.5);
  });
  const s = R.eng ? 26 : 46;
  c.imageSmoothingEnabled = true;
  c.drawImage(puffer, aus[0] - s / 2, aus[1] - s / 2, s, s);
  c.strokeStyle = TISCH.kreide;
  c.lineWidth = 1.5;
  c.strokeRect(aus[0] - s / 2, aus[1] - s / 2, s, s);
  if (R.eng) return;
  schreib(c, 'Eingaben', l, m + R.s * 0.2 + 38, { g, mitte: true, farbe: TISCH.leise });
  schreib(c, n.mitte ? 'Antwort' : 'ein Neuron', aus[0], aus[1] + s / 2 + 18, {
    g,
    mitte: true,
    farbe: TISCH.leise,
    grund: TISCH.grund,
  });
  schreib(c, 'durchgezogen: spricht für Kreis', l - 18, h - 46, { g, farbe: TISCH.leise });
  schreib(c, 'gestrichelt: spricht dagegen', l - 18, h - 26, { g, farbe: TISCH.leise });
}
