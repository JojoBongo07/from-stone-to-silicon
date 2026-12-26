import { useCallback, useEffect, useRef, useState } from 'react';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme } from '../../core/zahlen.ts';
import { epochenfarbe } from '../../content/data.ts';
import { ladeLand } from '../../karte/projektion.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, scheibe, schreib, strich, type Male } from '../flaeche.tsx';
import { BERG, ERDE, Flug, STARTMASSE, tempovorrat, verlauf, wirf, type Wurf } from '../modelle/rakete.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import { aufBild, fasse, globus, lagekreis, ort, rakete, welt, type Blick } from './rakete.bild.ts';

export const text: VersuchsText = {
  aufgaben: {
    kugel: 'Schieße die Kugel so ab, dass sie die Erde umrundet und zur Kanone zurückkehrt.',
    raum: 'Bring eine Rakete mit nur einer Stufe über 100 Kilometer Höhe.',
    sputnik: 'Bring Sputnik in eine Umlaufbahn.',
    wostok: 'Trage auch Gagarins Kapsel hinauf, die gut 56-mal so schwer ist.',
  },
  erklaerung: [
    'Eine Umlaufbahn ist ein Fall, der den Boden verfehlt. Newton dachte sich dazu eine Kanone auf einem sehr hohen Berg. Fliegt die Kugel schnell genug, krümmt sich die Erde so rasch unter ihr weg, wie sie fällt.',
    'Hoch hinauf zu kommen ist der leichtere Teil. Wer oben nicht mit fast acht Kilometern pro Sekunde seitwärts fliegt, fällt zurück. Deshalb kippt eine Rakete bald nach dem Start zur Seite.',
    'Eine Rakete stößt Gas nach hinten aus und wird dadurch nach vorn gedrückt, auch im leeren Raum. Wie schnell sie am Ende ist, hängt am Tempo des Strahls und daran, welcher Teil ihrer Masse Treibstoff war. Der Lehrer Konstantin Ziolkowski veröffentlichte die Formel 1903.',
    'Am Schluss schiebt das Triebwerk fast nur noch leere Tanks. Eine einzige Stufe scheitert genau daran. Wirft man die leeren Tanks unterwegs ab, bringt derselbe Treibstoff die Last in den Umlauf.',
    'Sputnik wog 84 Kilogramm, die Rakete darunter das Dreitausendfache. Für Gagarins Kapsel setzte man ihr 1961 eine weitere Stufe auf.',
  ],
  vereinfacht:
    'Geflogen wird in einer Ebene um eine Erde, die sich nicht dreht. In Wirklichkeit schenkt die Drehung beim Start nach Osten einige hundert Meter pro Sekunde. Masse, Tankgewicht und Strahltempo folgen ungefähr der sowjetischen R-7. Ihre erste Stufe bestand aus vier Blöcken rund um den Kern, hier sitzen die Stufen übereinander. Newtons Berg ist 500 Kilometer hoch, damit keine Luft die Kugel bremst.',
  quellen: [
    'virginia-newtons-berg',
    'goddard-1919',
    'siddiqi-2010',
    'fas-r7',
    'nasa-sputnik',
    'krebs-wostok',
  ],
};

type Art = 'kanone' | 'rakete';
const LASTEN = [
  { id: 'sputnik', name: 'Sputnik, 84 kg', t: 0.084 },
  { id: 'wostok', name: 'Gagarins Kapsel, 4,7 t', t: 4.73 },
] as const;
interface Schuss {
  w: Wurf;
  winkel: number;
  /** geflogene Strecke entlang des Wegs, 0 bis 1 */
  r: number;
  vr: number;
  vt: number;
  zeit: number;
  fertig: boolean;
}
const uhr = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const stunden = (s: number): string =>
  s < 5400 ? `${zahl(Math.round(s / 60))} Minuten` : `${zahl(s / 3600, 1)} Stunden`;

export default function Rakete() {
  const { loese } = useLabor();
  const farbe = epochenfarbe('orbit').flint;
  const [art, setArt] = useState<Art>('kanone');
  const [v, setV] = useState(5);
  const [schuesse, setSchuesse] = useState<Schuss[]>([]);
  const [treffer, setTreffer] = useState<Wurf | null>(null);
  const [stufen, setStufen] = useState<1 | 2 | 3>(1);
  const [last, setLast] = useState<'sputnik' | 'wostok'>('sputnik');
  const [auto, setAuto] = useState(false);
  const [neigung, setNeigung] = useState(0);
  const [phase, setPhase] = useState<'bereit' | 'flug' | 'umlauf' | 'boden'>('bereit');
  const [mess, setMess] = useState({
    h: 0,
    vt: 0,
    zeit: 0,
    sprit: 1,
    hoch: 0,
    tief: -ERDE,
    ap: 0,
    umlauf: 0,
  });
  const [globen, setGloben] = useState<{ kanone: HTMLCanvasElement; rakete: HTMLCanvasElement } | null>(null);
  const flug = useRef<Flug | null>(null);
  const blick = useRef<Blick | null>(null);
  const takt = useRef({ melde: 0, stufe: 0, runde: 0, ende: 0 });
  const t = LASTEN.find((l) => l.id === last)!.t;

  useEffect(() => {
    let da = true;
    void ladeLand().then(
      (land) => da && setGloben({ kanone: globus(land, -4, 54, 80), rakete: globus(land, 63.3, 45.9, 35) }),
    );
    return () => {
      da = false;
    };
  }, []);
  const ruecksetzen = (s = stufen, l = last): void => {
    flug.current = new Flug(s, LASTEN.find((x) => x.id === l)!.t);
    takt.current = { melde: 0, stufe: 0, runde: 0, ende: 0 };
    setPhase('bereit');
    setNeigung(0);
    setMess({ h: 0, vt: 0, zeit: 0, sprit: 1, hoch: 0, tief: -ERDE, ap: 0, umlauf: 0 });
  };
  const feuer = (): void => {
    klang('dumpf');
    const w = wirf(v);
    setTreffer(null);
    setSchuesse((a) => [
      ...a.slice(-5),
      { w, winkel: 0, r: ERDE + BERG, vr: 0, vt: v, zeit: 0, fertig: false },
    ]);
  };
  const start = (): void => {
    ruecksetzen();
    klang('zisch');
    setPhase('flug');
  };

  const fliegt = art === 'kanone' ? schuesse.some((s) => !s.fertig) : phase === 'flug' || phase === 'umlauf';
  const kanone = useCallback(
    (c: CanvasRenderingContext2D, b: number, h: number, dt: number): void => {
      const eng = b < 560,
        g = eng ? 11 : 13,
        neu = schuesse[schuesse.length - 1];
      if (neu && !neu.fertig) {
        // Die Uhr läuft so, dass jeder Flug einige Sekunden dauert
        const tempo =
          neu.w.ende === 'boden'
            ? 330
            : neu.w.ende === 'umlauf'
              ? klemme(neu.w.bahn.umlauf / 9, 500, 2600)
              : 1500;
        for (let r = dt * tempo; r > 0; r -= 4) {
          const d = Math.min(r, 4),
            mu = 398600.44;
          neu.vr += (-mu / neu.r ** 2 + neu.vt ** 2 / neu.r) * d;
          neu.vt += (-(neu.vr * neu.vt) / neu.r) * d;
          neu.r += neu.vr * d;
          neu.winkel += (neu.vt / neu.r) * d;
          neu.zeit += d;
          if (neu.r <= ERDE || neu.winkel >= Math.PI * 2 || neu.r > ERDE * 9) {
            neu.fertig = true;
            queueMicrotask(() => {
              setTreffer(neu.w);
              setSchuesse((a) => [...a]);
              if (neu.w.ende === 'umlauf') loese('kugel');
              else klang(neu.w.ende === 'boden' ? 'dumpf' : 'klick');
            });
            break;
          }
        }
      }
      // Ausschnitt: die Erde und so viel vom Weg, wie Platz hat
      const weit = Math.max(1.32, ...(neu ? neu.w.weg.map(([, r]) => Math.min(r / ERDE, 4.2)) : [])),
        R = Math.min(b, h) * 0.46,
        ziel: Blick = {
          x: 0,
          y: neu && neu.w.ende !== 'boden' && weit > 1.7 ? (-(weit - 1.15) / 2) * ERDE : 0,
          k: R / ERDE / (weit > 1.7 ? (weit + 1.15) / 2 : weit),
        };
      blick.current = naehere(blick.current, ziel, dt, 2.4);
      const z = blick.current,
        S = aufBild(z, b, h);
      welt(c, b, h, z, globen?.kanone ?? null, g, false);
      const [bx, by] = S(0, ERDE + BERG),
        f = Math.max(BERG * z.k, 8);
      c.beginPath();
      c.moveTo(bx - f * 0.95, by + f * 1.2);
      c.quadraticCurveTo(bx - f * 0.28, by + f * 0.45, bx - f * 0.12, by);
      c.lineTo(bx + f * 0.12, by);
      c.quadraticCurveTo(bx + f * 0.3, by + f * 0.5, bx + f * 0.95, by + f * 1.2);
      c.fillStyle = '#8b9791';
      c.fill();
      strich(
        c,
        [
          [bx - 6, by - 2],
          [bx + 9, by - 3.5],
        ],
        TISCH.kreide,
        5,
      );
      schuesse.forEach((s, i) => {
        const jung = i === schuesse.length - 1,
          p = s.w.weg.filter(([w]) => s.fertig || w <= s.winkel).map(([w, r]) => S(...ort(w, r)));
        if (!s.fertig) p.push(S(...ort(s.winkel, s.r)));
        if (p.length > 1) strich(c, p, jung ? farbe : TISCH.hell, jung ? 2.5 : 1.5);
        if (s.w.ende === 'boden' && s.fertig) {
          const [x, y] = p[p.length - 1]!;
          scheibe(c, x, y, jung ? 4 : 2.5, jung ? farbe : TISCH.hell);
        }
        if (jung && !s.fertig) {
          const [x, y] = S(...ort(s.winkel, s.r));
          scheibe(c, x, y, 6, TISCH.kreide);
        }
      });
      const l = schuesse.filter((s) => s.fertig && s.w.ende === 'boden').slice(-3);
      l.forEach((s) => {
        const [w] = s.w.weg[s.w.weg.length - 1]!,
          [x, y] = S(...ort(w, ERDE - (g * 1.5) / z.k));
        schreib(c, `${zahl(s.w.v, 1)} km/s`, x, y, {
          g,
          mitte: Math.abs(Math.sin(w)) < 0.75,
          rechts: Math.sin(w) >= 0.75,
          farbe: s === neu ? TISCH.kreide : TISCH.leise,
        });
      });
    },
    [farbe, globen, loese, schuesse],
  );
  const raketenflug = useCallback(
    (c: CanvasRenderingContext2D, b: number, h: number, dt: number, zt: number): void => {
      const f = (flug.current ??= new Flug(stufen, t)),
        k = takt.current,
        eng = b < 560,
        g = eng ? 11 : 13,
        laeuft = phase === 'flug' || phase === 'umlauf';
      if (laeuft) {
        const br = f.an
            ? f.zeit < 110
              ? 8
              : 13
            : f.stand === 'umlauf'
              ? 560
              : klemme(40 + (f.hoehe - 60) * 0.6, 40, 2400),
          fein = f.an || f.hoehe < 140 ? 0.2 : 3;
        for (let r = dt * br; r > 0 && f.stand !== 'boden'; r -= fein) {
          const d = Math.min(r, fein),
            soll = auto ? f.empfehlung() : neigung;
          if (f.an) f.neigung += klemme(soll - f.neigung, -9 * d, 9 * d);
          f.schritt(d);
        }
        if (f.stufe > k.stufe) {
          k.stufe = f.stufe;
          klang('abschlag');
        }
        if (f.hoechste > 100 && f.stufen.length === 1) loese('raum');
        k.melde += dt;
        if (f.stand === 'umlauf') k.runde += dt;
        if (k.melde > 0.15 || f.stand !== phase) {
          k.melde = 0;
          const bahn = f.bahn,
            m = {
              h: f.hoehe,
              vt: f.vt,
              zeit: f.zeit,
              sprit: f.treibstoff / f.stufen.reduce((a, s) => a + s.voll, 0),
              hoch: f.hoechste,
              tief: bahn.tief,
              ap: bahn.hoch,
              umlauf: bahn.umlauf,
            },
            stand = f.stand,
            w = f.neigung;
          queueMicrotask(() => {
            if (stand !== 'umlauf' || phase !== 'umlauf') setMess(m);
            if (auto) setNeigung(Math.round(w));
            if (stand === 'umlauf' && phase === 'flug') {
              setPhase('umlauf');
              loese(last === 'sputnik' ? 'sputnik' : 'wostok');
            }
            if (stand === 'boden') {
              setPhase('boden');
              klang('dumpf');
            }
          });
        }
        if (f.stand === 'umlauf' && k.runde > 26) queueMicrotask(() => setPhase('boden'));
      }
      // Voraussichtliche Bahn, wenn das Triebwerk jetzt ausginge
      const vor =
          phase === 'bereit' || f.stand === 'boden'
            ? []
            : verlauf(f.r, f.vr, Math.max(f.vt, 1e-4), 14 * ERDE),
        punkte = [
          ort(0, ERDE),
          ort(f.winkel, f.r),
          ...(f.an && laeuft ? [ort(f.winkel + (f.vt * 14) / f.r, f.r + f.vr * 14)] : []),
          ...vor
            .filter((_, i) => i % 6 === 0 || i === vor.length - 1)
            .map(([w, r]) => ort(f.winkel + w, Math.min(r, ERDE * 3.2))),
          ...f.spur.filter((_, i) => i % 24 === 0).map(([w, r]) => ort(w, Math.min(r, ERDE * 3.2))),
        ];
      const ziel = fasse(
        punkte,
        b,
        h,
        eng ? { l: 126, r: 26, o: 30, u: 30 } : { l: 260, r: 90, o: 70, u: 60 },
        0.5,
      );
      blick.current =
        laeuft || phase === 'bereit'
          ? naehere(blick.current, ziel, phase === 'bereit' ? 1 : dt, 2.6)
          : (blick.current ?? ziel);
      const z = blick.current,
        S = aufBild(z, b, h);
      welt(c, b, h, z, globen?.rakete ?? null, g, true);
      const lang = Math.max(eng ? 24 : 32, 0.03 * z.k),
        [px, py] = S(...ort(0, ERDE));
      if (z.k > 40) {
        const m = 0.001 * z.k;
        strich(
          c,
          [
            [px - 11 * m - 4, py],
            [px - 11 * m - 4, py - 34 * m],
          ],
          TISCH.leise,
          2,
        );
        strich(
          c,
          [
            [px - 11 * m - 4, py - 26 * m],
            [px - 3 * m, py - 26 * m],
          ],
          TISCH.leise,
          1.5,
        );
        strich(
          c,
          [
            [px - 22 * m - 6, py],
            [px + 14 * m + 6, py],
          ],
          TISCH.leise,
          3,
        );
      }
      if (vor.length > 1)
        strich(
          c,
          vor.map(([w, r]) => S(...ort(f.winkel + w, r))),
          TISCH.leise,
          1.5,
          [4, 6],
        );
      if (f.spur.length > 1)
        strich(c, [...f.spur.map(([w, r]) => S(...ort(w, r))), S(...ort(f.winkel, f.r))], farbe, 2.5);
      for (const q of f.huellen) {
        if (q.r <= ERDE + 0.05) continue;
        const [x, y] = S(...ort(q.winkel, q.r));
        c.save();
        c.translate(x, y);
        c.rotate(zt * 2.2);
        c.fillStyle = TISCH.leise;
        c.fillRect(-2, -5, 4, 10);
        c.restore();
      }
      const [x, y] = S(...ort(f.winkel, f.r)),
        w = f.winkel + f.neigung * (Math.PI / 180);
      if (f.stand !== 'boden' || phase === 'umlauf')
        rakete(c, x + Math.sin(w) * lang * 0.5, y - Math.cos(w) * lang * 0.5, lang, w, f, farbe, zt, false);
      else scheibe(c, x, y, 5, farbe);
      const R = eng ? 46 : 84;
      lagekreis(
        c,
        eng ? 62 : 118,
        eng ? 74 : 138,
        R,
        f,
        farbe,
        zt,
        phase === 'flug' && f.an && !auto ? f.empfehlung() : null,
        g,
      );
      if (phase !== 'bereit') {
        const X = b - (eng ? 12 : 26);
        schreib(c, `T + ${uhr(f.zeit)}`, X, eng ? 18 : 34, { g: g + 2, rechts: true });
        schreib(c, `${zahl(f.hoehe, f.hoehe < 10 ? 1 : 0)} km hoch`, X, (eng ? 18 : 34) + g * 1.7, {
          g,
          rechts: true,
          farbe: TISCH.leise,
        });
        schreib(c, `${zahl(f.vt, 1)} km/s seitwärts`, X, (eng ? 18 : 34) + g * 3.2, {
          g,
          rechts: true,
          farbe: TISCH.leise,
        });
      }
    },
    [auto, farbe, globen, last, loese, neigung, phase, stufen, t],
  );
  const male = useCallback<Male>(
    (c, b, h, dt, zt) => {
      c.fillStyle = TISCH.schatten;
      c.fillRect(0, 0, b, h);
      if (art === 'kanone') kanone(c, b, h, dt);
      else raketenflug(c, b, h, dt, zt);
    },
    [art, kanone, raketenflug],
  );

  const vorrat = tempovorrat(new Flug(stufen, t).stufen, t);
  const sage = (): { text: string; art: 'gut' | 'schlecht' | null } => {
    if (art === 'kanone') {
      if (!treffer)
        return {
          text: fliegt
            ? 'Die Kugel fliegt. Nichts bremst sie, nur die Erde zieht.'
            : 'Die Kanone steht auf einem Berg weit über der Luft. Wähle ein Tempo und feuere.',
          art: null,
        };
      if (treffer.ende === 'boden')
        return {
          text: `Nach ${zahl(Math.round(treffer.weite / 10) * 10)} Kilometern schlägt sie auf. ${treffer.v > 6.5 ? 'Es fehlt nicht mehr viel.' : 'Versuche es schneller.'}`,
          art: null,
        };
      if (treffer.ende === 'fort')
        return { text: 'Zu schnell. Diese Kugel holt die Erde nie wieder ein.', art: null };
      return {
        text: `Sie fällt die ganze Zeit und trifft den Boden nicht. Nach ${stunden(treffer.bahn.umlauf)} kommt sie von hinten wieder an.`,
        art: 'gut',
      };
    }
    const f = mess,
      einzeln = stufen === 1;
    if (phase === 'bereit')
      return {
        text: `${STARTMASSE} Tonnen stehen bereit, 92 Prozent davon sind Treibstoff. Steuere mit der Neigung; die farbige Marke am Lagekreis ist ein Vorschlag.`,
        art: null,
      };
    if (f.tief >= 120)
      return {
        text: `Im Umlauf, ${zahl(Math.round(f.tief))} bis ${zahl(f.ap > 1000 ? Math.round(f.ap / 100) * 100 : Math.round(f.ap))} Kilometer hoch. Eine Runde dauert ${stunden(f.umlauf)}.${f.tief < 165 ? ' Reste der Luft werden sie dort bald herunterholen.' : ''}`,
        art: 'gut',
      };
    if (phase === 'flug') {
      if (f.sprit <= 0)
        return {
          text: `Der Treibstoff ist verbraucht. Seitwärts fehlen noch ${zahl(Math.max(0, 7.8 - f.vt), 1)} Kilometer pro Sekunde.`,
          art: null,
        };
      if (f.h < 1) return { text: 'Erst senkrecht durch die dichte Luft.', art: null };
      if (f.vt < 1.2)
        return { text: 'Jetzt langsam kippen. Oben bleibt nur, wer schnell zur Seite fliegt.', art: null };
      if (f.vt < 6)
        return {
          text: 'Die gestrichelte Linie zeigt, wohin die Rakete ohne Schub fiele. Sie muss an der Erde vorbeiführen.',
          art: null,
        };
      return { text: 'Die Bahn reicht schon weit um die Erde. Noch ein wenig schneller.', art: null };
    }
    if (f.hoch < 60)
      return {
        text: `Zu flach geflogen. Bei ${zahl(Math.round(f.hoch))} Kilometern Höhe war Schluss.`,
        art: 'schlecht',
      };
    if (einzeln)
      return {
        text: `${zahl(Math.round(f.hoch))} Kilometer hoch und doch wieder unten. Eine Stufe schleppt ihre leeren Tanks bis zuletzt mit und wird nie schnell genug.`,
        art: null,
      };
    return {
      text: `${zahl(Math.round(f.hoch))} Kilometer hoch, aber zu langsam zur Seite. ${last === 'wostok' && stufen === 2 ? 'Für diese Last braucht es eine Stufe mehr.' : 'Kippe früher, dann bleibt mehr Schub für das Seitwärtstempo.'}`,
      art: null,
    };
  };
  const befund = sage();
  return (
    <>
      <Tisch>
        <Flaeche
          label={`${art === 'kanone' ? 'Die Erde mit Newtons Kanone auf einem hohen Berg.' : 'Flugbahn der Rakete über der Erde.'} ${befund.text}`}
          male={male}
          laeuft={fliegt}
        />
      </Tisch>
      <Griffe>
        {art === 'kanone' ? (
          <>
            <Regler
              label="Abschusstempo"
              wert={v}
              min={1}
              max={12}
              schritt={0.1}
              text={`${zahl(v, 1)} km/s`}
              disabled={fliegt}
              onWert={setV}
            />
            <Knopf art="haupt" disabled={fliegt} onClick={feuer}>
              Feuern
            </Knopf>
          </>
        ) : (
          <>
            <Regler
              label="Neigung der Rakete"
              wert={neigung}
              min={0}
              max={110}
              text={`${neigung}°`}
              enden={['hinauf', 'seitwärts']}
              disabled={auto}
              onWert={setNeigung}
            />
            <Knopf art="haupt" onClick={phase === 'flug' ? () => ruecksetzen() : start}>
              {phase === 'flug' ? 'Abbrechen' : phase === 'bereit' ? 'Starten' : 'Neu starten'}
            </Knopf>
          </>
        )}
      </Griffe>
      <Steuerung>
        <Segmente
          label="Versuch"
          wert={art}
          optionen={[
            { wert: 'kanone', name: 'Newtons Kanone' },
            { wert: 'rakete', name: 'Rakete' },
          ]}
          onWahl={(a) => {
            klang('klick');
            blick.current = null;
            if (a === 'rakete') ruecksetzen();
            setArt(a);
          }}
        />
        <Befund art={befund.art}>{befund.text}</Befund>
        {art === 'rakete' && (
          <>
            <Gruppe titel="Rakete">
              <Segmente
                label="Stufen"
                wert={String(stufen)}
                optionen={[
                  { wert: '1', name: 'Eine Stufe' },
                  { wert: '2', name: 'Zwei' },
                  { wert: '3', name: 'Drei' },
                ]}
                onWahl={(s) => {
                  const n = Number(s) as 1 | 2 | 3;
                  setStufen(n);
                  ruecksetzen(n, last);
                }}
              />
              <Segmente
                label="Nutzlast"
                wert={last}
                optionen={LASTEN.map((l) => ({ wert: l.id, name: l.name }))}
                onWahl={(l) => {
                  setLast(l);
                  ruecksetzen(stufen, l);
                }}
              />
              <Schalter an={auto} onWechsel={setAuto}>
                Automatisch steuern
              </Schalter>
            </Gruppe>
            <Messwerte>
              <Messwert name="Höhe" wert={zahl(mess.h, mess.h < 10 ? 1 : 0)} einheit="km" />
              <Messwert
                name="Seitwärts, nötig sind 7,8"
                wert={zahl(mess.vt, 1)}
                einheit="km/s"
                anteil={klemme(mess.vt / 7.8, 0, 1)}
              />
              <Messwert
                name="Treibstoff"
                wert={zahl(Math.round(mess.sprit * 100))}
                einheit="%"
                anteil={mess.sprit}
              />
              <Messwert
                name="Tempovorrat, nötig sind gut 9"
                wert={zahl(vorrat, 1)}
                einheit="km/s"
                anteil={klemme(vorrat / 12, 0, 1)}
              />
            </Messwerte>
          </>
        )}
        {art === 'kanone' && schuesse.length > 0 && (
          <Knopf
            klein
            disabled={fliegt}
            onClick={() => {
              setSchuesse([]);
              setTreffer(null);
            }}
          >
            Bahnen löschen
          </Knopf>
        )}
      </Steuerung>
    </>
  );
}

/** Sanfter Wechsel des Ausschnitts; der Maßstab wandert im Logarithmus */
function naehere(a: Blick | null, z: Blick, dt: number, rate: number): Blick {
  if (!a || dt >= 1) return z;
  const q = 1 - Math.exp(-dt * rate),
    k = Math.exp(Math.log(a.k) + (Math.log(z.k) - Math.log(a.k)) * q);
  return { k, x: a.x + (z.x - a.x) * q, y: a.y + (z.y - a.y) * q };
}
