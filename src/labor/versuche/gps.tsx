import { geoCircle, geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useRuhe } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme } from '../../core/zahlen.ts';
import { zufall } from '../../core/zufall.ts';
import { ladeLand } from '../../karte/projektion.ts';
import { Knopf, Regler, Schalter } from '../../ui/index.tsx';
import { Flaeche, TISCH, scheibe, schreib, strich, type Male, type Zeiger } from '../flaeche.tsx';
import {
  ERDE,
  LICHT,
  ORTE,
  STREUUNG,
  genauigkeit,
  himmel,
  kreis,
  passung,
  richtung,
  type Ort,
  type Satellit,
} from '../modelle/gps.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import st from './gps.module.css';

export const text: VersuchsText = {
  aufgaben: {
    zwei: 'Schalte genau zwei Satelliten ein und verstelle die Uhr. Woran merkst du, ob sie stimmt?',
    finden: 'Finde heraus, wo du bist. Nimm so viele Satelliten dazu, wie du brauchst.',
    guete: 'Bestimme den Ort mit nur drei Satelliten auf zehn Meter genau.',
    schlucht: 'Stell dich zwischen hohe Häuser und bestimme den Ort noch einmal.',
  },
  erklaerung: [
    'Jeder Satellit funkt ohne Pause, wo er ist und wie spät es ist. Dein Gerät vergleicht die Uhrzeit im Signal mit der eigenen. Die Verspätung mal die Lichtgeschwindigkeit ergibt die Entfernung, und damit einen Kreis auf der Erde.',
    'In den Satelliten fliegen Atomuhren, in deinem Telefon steckt nur ein Schwingquarz. Geht er eine Tausendstelsekunde falsch, liegt jede Entfernung um 300 Kilometer daneben. Alle Kreise sind dann um dasselbe Stück zu groß oder zu klein.',
    'Genau das verrät den Fehler. Zwei Kreise schneiden sich fast immer irgendwo. Drei treffen sich nur in einem Punkt, wenn die Uhr stimmt. Der Empfänger rechnet also so lange an seiner Uhr, bis alles zusammenpasst, und kennt danach Ort und Zeit. In Wirklichkeit braucht er vier Satelliten, weil auch die Höhe unbekannt ist.',
    'Auch Einstein fliegt mit. Oben ist die Schwerkraft schwächer, und die Uhren gehen am Tag 45 Millionstel Sekunden vor. Ihr Tempo macht sie 7 Millionstel langsamer. Die restlichen 38 entsprechen elf Kilometern Lichtweg, deshalb stellt man die Uhren vor dem Start absichtlich etwas langsamer.',
    'Wie genau der Ort wird, hängt auch vom Himmel ab. Stehen die Satelliten dicht beieinander, schneiden sich ihre Kreise schleifend, und ein kleiner Messfehler verschiebt den Schnittpunkt weit.',
  ],
  vereinfacht: `Die Erde ist hier eine Kugel, und du stehst auf Meereshöhe. Die Satelliten sind viel zu nah gezeichnet, in Wirklichkeit fliegen sie in rund 20 200 Kilometern Höhe. Für die Genauigkeit sind ${STREUUNG} Meter Messfehler je Satellit angenommen. Umwege durch gespiegelte Signale, die zwischen Häusern oft das größere Übel sind, fehlen.`,
  quellen: ['ashby-2003', 'easton-2013', 'ceruzzi-2018'],
};

interface Lage {
  nr: number;
  ort: Ort;
  himmel: Satellit[];
  /** So viele Millisekunden geht die Empfängeruhr vor */
  fehler: number;
  start: Ort;
}
function lage(nr: number): Lage {
  const ort = ORTE[nr % ORTE.length]!.ort,
    z = zufall(nr * 53 + 11),
    f = 1.4 + z() * 2.6,
    seite = z() < 0.5 ? -1 : 1;
  return {
    nr,
    ort,
    himmel: himmel(ort, nr * 17 + 5),
    fehler: Math.round(f * seite * 100) / 100,
    start: [
      ort[0] + (z() < 0.5 ? -1 : 1) * (14 + z() * 14),
      klemme(ort[1] * 0.6 + (z() - 0.5) * 16, -50, 50),
    ],
  };
}
const ENG = 0.1;

export default function Gps() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const farbe = epochenfarbe('orbit').flint;
  const [l, setL] = useState<Lage>(() => lage(0));
  const [uhr, setUhr] = useState(0);
  const [an, setAn] = useState<number[]>([]);
  const [schlucht, setSchlucht] = useState(false);
  const [gefunden, setGefunden] = useState(false);
  const [land, setLand] = useState<GeoPermissibleObjects | null>(null);
  const [, bild] = useState(0);
  const ref = useRef({
    blick: l.start,
    ziel: null as Ort | null,
    wuchs: new Map<number, number>(),
    griff: null as null | { x: number; y: number; weit: number },
    weg: 0,
  });
  const offen = useMemo(() => {
    const hoch = l.himmel.filter((x) => x.hoch > 40);
    return !schlucht
      ? l.himmel
      : hoch.length > 2
        ? hoch
        : [...l.himmel].sort((a, b) => b.hoch - a.hoch).slice(0, 3);
  }, [l, schlucht]);
  const aktiv = offen.filter((x) => an.includes(x.id)),
    daneben = l.fehler + uhr;
  const mess = aktiv.map((x) => ({ id: x.id, ort: x.ort, km: x.km + daneben * LICHT })),
    p = passung(mess);
  const name = ORTE[l.nr % ORTE.length]!.name,
    meter = genauigkeit(l.ort, aktiv);
  useEffect(() => {
    let da = true;
    void ladeLand().then((x) => da && setLand(x));
    return () => void (da = false);
  }, []);

  const pruefe = (liste: number[], v: number, eng_: boolean, frei: readonly Satellit[]): void => {
    const s = frei.filter((x) => liste.includes(x.id)),
      d = l.fehler + v,
      q = passung(s.map((x) => ({ ort: x.ort, km: x.km + d * LICHT })));
    if (s.length < 3 || !q || q.rest > 40) return setGefunden(false);
    if (Math.abs(d) > ENG) return setGefunden(false);
    if (d) setUhr(-l.fehler);
    if (!gefunden) klang('gelungen');
    setGefunden(true);
    loese('finden');
    const m = genauigkeit(l.ort, s);
    if (s.length === 3 && m <= 10) loese('guete');
    if (eng_) loese('schlucht');
    ref.current.ziel = l.ort;
  };
  const schalte = (id: number): void => {
    const neu = an.includes(id) ? an.filter((x) => x !== id) : [...an, id];
    klang(an.includes(id) ? 'schalter' : 'tick');
    if (!an.includes(id)) ref.current.wuchs.set(id, ruhe ? 1 : 0);
    ref.current.weg = 0;
    setAn(neu);
    pruefe(neu, uhr, schlucht, offen);
  };
  const stelle = (v: number): void => {
    ref.current.weg += Math.abs(v - uhr);
    if (aktiv.length === 2 && ref.current.weg > 2) loese('zwei');
    setUhr(v);
    pruefe(an, v, schlucht, offen);
  };

  const R = (b: number, h: number): number => Math.min(b, h) * (b < 560 ? 0.355 : 0.36);
  const orte = (b: number, h: number, blick: Ort): { s: Satellit; x: number; y: number; vorn: boolean }[] => {
    const r = R(b, h) * 1.24,
      g = Math.PI / 180,
      lo = blick[0] * g,
      la = blick[1] * g;
    return offen.map((s) => {
      const v = richtung(s.ort),
        a = v[0] * Math.cos(lo) + v[1] * Math.sin(lo),
        o = v[1] * Math.cos(lo) - v[0] * Math.sin(lo);
      return {
        s,
        x: b / 2 + r * o,
        y: h / 2 - r * (v[2] * Math.cos(la) - a * Math.sin(la)),
        vorn: a * Math.cos(la) + v[2] * Math.sin(la) > 0,
      };
    });
  };
  const male = useCallback<Male>(
    (c, b, h, dt) => {
      const z = ref.current,
        r = R(b, h),
        eng = b < 560;
      for (const [id, w] of z.wuchs) z.wuchs.set(id, Math.min(1, w + dt * 1.7));
      if (z.ziel) {
        const f = ruhe ? 1 : 1 - Math.exp(-dt * 4),
          d = ((z.ziel[0] - z.blick[0] + 540) % 360) - 180;
        z.blick = [z.blick[0] + d * f, z.blick[1] + (z.ziel[1] - z.blick[1]) * f];
        if (Math.abs(d) + Math.abs(z.ziel[1] - z.blick[1]) < 0.3) z.ziel = null;
      }
      if (dt && (z.ziel || [...z.wuchs.values()].some((w) => w < 1)))
        queueMicrotask(() => bild((n) => n + 1));
      const proj = geoOrthographic()
          .rotate([-z.blick[0], -z.blick[1]])
          .translate([b / 2, h / 2])
          .scale(r)
          .clipAngle(90)
          .precision(0.4),
        pfad = geoPath(proj, c);
      c.fillStyle = TISCH.grund;
      c.fillRect(0, 0, b, h);
      const sat = orte(b, h, z.blick),
        zeig = (o: Ort): [number, number] | null =>
          richtung(o).reduce((s, v, i) => s + v * richtung(z.blick)[i]!, 0) > 0 ? proj([o[0], o[1]]) : null;
      for (const q of sat.filter((x) => !x.vorn))
        satellit(c, q.x, q.y, an.includes(q.s.id), q.s.id, farbe, eng, 0.35);
      scheibe(c, b / 2, h / 2, r, TISCH.feld);
      c.strokeStyle = TISCH.linie;
      c.lineWidth = 1;
      c.beginPath();
      pfad(geoGraticule10());
      c.stroke();
      if (land) {
        c.fillStyle = TISCH.hell;
        c.beginPath();
        pfad(land);
        c.fill();
      }
      for (const m of mess) {
        const w = z.wuchs.get(m.id) ?? 1,
          grad = kreis(m.km) * (1 - (1 - w) ** 3);
        c.strokeStyle = farbe;
        c.lineWidth = eng ? 2 : 3;
        c.beginPath();
        pfad(geoCircle().center([m.ort[0], m.ort[1]]).radius(Math.max(0.01, grad)).precision(3)());
        c.stroke();
      }
      const fuss = (q: (typeof sat)[number]): void => {
        const f = zeig(q.s.ort);
        if (!f) return;
        strich(c, [f, [q.x, q.y]], an.includes(q.s.id) ? farbe : TISCH.leise, 1, [3, 4]);
        scheibe(c, f[0], f[1], eng ? 2 : 3, an.includes(q.s.id) ? farbe : TISCH.leise);
      };
      sat.filter((x) => x.vorn).forEach(fuss);
      if (p && aktiv.length > 2 && [...z.wuchs.values()].every((w) => w === 1)) {
        const f = zeig(p.ort);
        if (f && gefunden) {
          scheibe(c, f[0], f[1], eng ? 6 : 8, TISCH.weiss, TISCH.grund, 2.5);
          schreib(c, name, f[0], f[1] + (eng ? 20 : 26), {
            g: eng ? 14 : 17,
            fett: 640,
            mitte: true,
            grund: 'rgba(27,32,37,.82)',
          });
        } else if (f) {
          c.setLineDash([4, 4]);
          scheibe(c, f[0], f[1], Math.max(6, (p.rest / ERDE) * r * 1.5), null, TISCH.weiss, 1.8);
          c.setLineDash([]);
        }
      }
      for (const q of sat.filter((x) => x.vorn))
        satellit(c, q.x, q.y, an.includes(q.s.id), q.s.id, farbe, eng, 1);
    },
    // Alles, was gezeichnet wird, folgt aus diesen Werten
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [an, farbe, gefunden, land, offen, ruhe, uhr, l],
  );
  const drehe = (dlon: number, dlat: number): void => {
    const z = ref.current;
    z.ziel = null;
    z.blick = [z.blick[0] + dlon, klemme(z.blick[1] + dlat, -80, 80)];
    bild((n) => n + 1);
  };
  const tippe = (z: Zeiger, b: number, h: number): void => {
    const g = ref.current.griff;
    if (z.art === 'ab') ref.current.griff = { x: z.x, y: z.y, weit: 0 };
    else if (z.art === 'zug' && g) {
      const f = 57.3 / R(b, h);
      drehe(-(z.x - g.x) * f, (z.y - g.y) * f);
      ref.current.griff = { x: z.x, y: z.y, weit: g.weit + Math.hypot(z.x - g.x, z.y - g.y) };
    } else if (z.art === 'auf') {
      ref.current.griff = null;
      if (!g || g.weit > 6) return;
      const q = orte(b, h, ref.current.blick)
        .map((o) => ({ ...o, d: Math.hypot(o.x - z.x, o.y - z.y) }))
        .sort((a, o) => a.d - o.d)[0];
      if (q && q.d < (z.maus ? 24 : 32)) schalte(q.s.id);
    }
  };
  const taste = (e: KeyboardEvent): void => {
    const w: Record<string, [number, number]> = {
        ArrowLeft: [-10, 0],
        ArrowRight: [10, 0],
        ArrowUp: [0, 10],
        ArrowDown: [0, -10],
      },
      d = w[e.key];
    if (!d) return;
    drehe(...d);
    e.preventDefault();
  };
  const reise = (): void => {
    const n = lage(l.nr + 1);
    klang('klick');
    setL(n);
    setUhr(0);
    setAn([]);
    setGefunden(false);
    setSchlucht(false);
    Object.assign(ref.current, { ziel: n.start, wuchs: new Map(), weg: 0 });
    bild((x) => x + 1);
  };

  const n = aktiv.length;
  const befund: { text: string; art?: 'gut' | 'schlecht' | null } = gefunden
    ? {
        text: `Alle Kreise treffen sich in ${name}. Deine Uhr ging ${zahl(Math.abs(l.fehler), 2)} Tausendstelsekunden ${l.fehler > 0 ? 'vor' : 'nach'}. Für das Licht sind das ${zahl(Math.round(Math.abs(l.fehler) * LICHT))} Kilometer.${schlucht ? ` Zwischen den Häusern bleiben nur die Satelliten hoch über dir. Mit dem ganzen Himmel wären es ± ${zahl(genauigkeit(l.ort, l.himmel), 1)} Meter, so sind es ± ${zahl(meter, meter < 20 ? 1 : 0)}.` : ''}`,
        art: 'gut',
      }
    : n === 0
      ? {
          text: `Du bist irgendwo auf der Erde, dein Gerät hört ${offen.length} Satelliten. Schalte einen ein.`,
        }
      : n === 1
        ? {
            text: `Ein Satellit, eine Entfernung: Du bist irgendwo auf diesem Kreis. Er ist ${zahl(Math.round((2 * Math.PI * ERDE * Math.sin((kreis(mess[0]!.km) * Math.PI) / 180)) / 100) * 100)} Kilometer lang.`,
          }
        : n === 2
          ? {
              text: 'Zwei Kreise, zwei Schnittpunkte. Verstell die Uhr: Sie schneiden sich immer noch, nur woanders. Ob die Uhr stimmt, verraten zwei Satelliten nicht.',
            }
          : p && p.rest < 12
            ? {
                text: 'Hier passen die Kreise zufällig zusammen. Schalte einen weiteren Satelliten ein, er wird widersprechen.',
                art: 'schlecht',
              }
            : {
                text: `${n === 3 ? 'Drei' : n === 4 ? 'Vier' : zahl(n)} Kreise und kein gemeinsamer Punkt. Deine Uhr geht falsch, deshalb sind alle Entfernungen um dasselbe Stück verkehrt. Verstell sie, bis sich die Kreise treffen.`,
              };
  return (
    <>
      <Tisch>
        <Flaeche
          label={`Erdkugel mit ${offen.length} Satelliten, ${n} davon eingeschaltet. ${gefunden ? `Gefunden: ${name}.` : 'Der eigene Ort ist noch unbekannt.'} Pfeiltasten drehen die Kugel.`}
          male={male}
          laeuft={!!ref.current.ziel || [...ref.current.wuchs.values()].some((w) => w < 1)}
          onZeiger={tippe}
          cursor="grab"
          tabIndex={0}
          onKeyDown={taste}
        />
      </Tisch>
      <Griffe>
        <Regler
          label="Empfängeruhr"
          wert={uhr}
          min={-6}
          max={6}
          schritt={0.02}
          text={`${uhr > 0 ? '+' : ''}${zahl(uhr, 2)} ms`}
          onWert={stelle}
        />
        <Knopf onClick={reise}>Anderer Ort</Knopf>
      </Griffe>
      <Steuerung>
        <Befund art={befund.art}>{befund.text}</Befund>
        <Gruppe titel="Satelliten am Himmel">
          <ul className={st.liste}>
            {offen.map((x) => (
              <li key={x.id}>
                <button type="button" aria-pressed={an.includes(x.id)} onClick={() => schalte(x.id)}>
                  <i aria-hidden="true" />
                  <span>
                    Satellit {x.id} <small>{zahl(x.hoch, 0)}° über dem Horizont</small>
                  </span>
                  <b>{an.includes(x.id) ? `${zahl(x.km / LICHT + daneben, 2)} ms` : ''}</b>
                </button>
              </li>
            ))}
          </ul>
        </Gruppe>
        <Schalter
          an={schlucht}
          onWechsel={(v) => {
            setSchlucht(v);
            const hoch = l.himmel.filter((x) => x.hoch > 40),
              frei = !v
                ? l.himmel
                : hoch.length > 2
                  ? hoch
                  : [...l.himmel].sort((a, b) => b.hoch - a.hoch).slice(0, 3);
            pruefe(an, uhr, v, frei);
          }}
        >
          Zwischen hohen Häusern
        </Schalter>
        <Messwerte>
          <Messwert
            name="Die Kreise verfehlen sich um"
            wert={n < 3 || !p ? '–' : gefunden ? '0' : zahl(Math.max(1, Math.round(p.rest)))}
            einheit={n < 3 ? '' : 'km'}
          />
          <Messwert
            name="Genauigkeit des Orts"
            wert={gefunden ? (meter > 999 ? 'über 1 km' : `± ${zahl(meter, meter < 20 ? 1 : 0)}`) : '–'}
            einheit={gefunden && meter <= 999 ? 'm' : ''}
            warnung={gefunden && meter > 30}
          />
        </Messwerte>
      </Steuerung>
    </>
  );
}

/** Satellit mit zwei Solarflügeln und Nummer */
function satellit(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  an: boolean,
  nr: number,
  farbe: string,
  eng: boolean,
  deck: number,
): void {
  const g = eng ? 7 : 10;
  c.save();
  c.globalAlpha = deck;
  c.translate(x, y);
  c.fillStyle = an ? farbe : TISCH.leise;
  for (const s of [-1, 1]) c.fillRect(s > 0 ? g * 1.25 : -g * 2.7, -g * 0.45, g * 1.45, g * 0.9);
  c.strokeStyle = TISCH.grund;
  c.lineWidth = 1;
  for (const s of [-1, 1])
    for (const k of [0.5, 1])
      strich(
        c,
        [
          [s * g * (1.25 + k * 0.72), -g * 0.45],
          [s * g * (1.25 + k * 0.72), g * 0.45],
        ],
        TISCH.grund,
        1,
      );
  strich(
    c,
    [
      [-g * 1.3, 0],
      [g * 1.3, 0],
    ],
    an ? farbe : TISCH.leise,
    2,
  );
  scheibe(c, 0, 0, g, an ? TISCH.weiss : TISCH.feld2, an ? farbe : TISCH.leise, 2);
  schreib(c, String(nr), 0, 0.5, {
    g: eng ? 10 : 12.5,
    mitte: true,
    fett: 640,
    farbe: an ? '#14181b' : TISCH.kreide,
  });
  c.restore();
}
