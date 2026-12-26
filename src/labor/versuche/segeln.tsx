import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { useRuhe } from '../../app/umwelt.ts';
import { Flaeche, type Male, type Zeiger } from '../flaeche.tsx';
import {
  BOOTE,
  WIND,
  besteStellung,
  kraefte,
  polare,
  schnellster,
  schritt,
  weg,
  type BootId,
  type Lage,
} from '../modelle/segeln.ts';
import { Befund, Griffe, Gruppe, Messwert, Messwerte, Steuerung, Tisch, useLabor } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import { START, ZIEL, imWasser, karte, ort, ufer, zeichne, type Ort } from './segeln.bild.ts';
import css from './segeln.module.css';

export const text: VersuchsText = {
  aufgaben: {
    schnell: 'Finde mit dem Kauffahrer den schnellsten Kurs.',
    hafen: 'Bring den Kauffahrer gegen den Wind in den Hafen.',
    drift: 'Versuch dasselbe mit dem Nilschiff, bis du siehst, woran es scheitert.',
    hand: 'Stell das Segel des Kauffahrers selbst und erreiche mindestens sechs Knoten.',
    vergleich: 'Bring auch den Lateiner in den Hafen und vergleiche die Zeiten.',
  },
  erklaerung: [
    'Vor dem Wind schiebt die Luft das Segel vor sich her. Je schneller das Boot dabei wird, desto weniger Wind kommt noch an. Quer zum Wind geht es besser: Die Luft strömt am gewölbten Tuch entlang, wird umgelenkt und zieht es schräg nach vorn. Dieser Zug bleibt auch in voller Fahrt erhalten.',
    'Hoch am Wind zeigt der größte Teil der Kraft zur Seite. Erst der Rumpf macht daraus Fahrt. Längs gleitet er leicht, quer kaum, und so schlüpft das Boot nach vorn wie ein nasser Kirschkern zwischen zwei Fingern. Dem flachen Nilschiff fehlt dieser Halt. Es zeigt zwar nach vorn, rutscht aber zur Seite.',
    'Genau gegen den Wind fährt kein Segelschiff, es kreuzt im Zickzack. Zwölf Nachbauten alter Schiffe mit Rahsegel lagen dabei 60 bis 70 Grad am Wind. Polynesische Doppelkanus schaffen auf langen Fahrten etwa 75 Grad, gemessen am wirklichen Weg. So ließen sich Inseln finden, die gegen den Passat lagen, und ein Rückweg blieb immer offen.',
    'Lange hieß es, das dreieckige Lateinersegel habe im Mittelmeer das Rahsegel verdrängt, weil es besser gegen den Wind ging. Überlieferte Reisen zeigen kaum einen Unterschied: im Schnitt 1,8 Knoten gegen den Wind mit Rahsegel und 1,4 mit Lateinersegel. Der Schiffsarchäologe Julian Whitewright erklärt den Wechsel darum mit dem Wandel von Handel und Schiffbau am Ende der Antike.',
  ],
  vereinfacht: `Der Wind weht gleichmäßig mit ${WIND} Knoten, es gibt weder Wellen noch Strömung, und das Boot legt sich nicht auf die Seite. Rümpfe und Segel sind Modelle, eingestellt auf Kurs und Fahrt von Nachbauten. Boote sind vergrößert gezeichnet.`,
  quellen: [
    'whitewright-2011',
    'palmer-2009',
    'davey-2015',
    'ward-2012',
    'finney-1977',
    'irwin-2022',
    'dipiazza-2014',
  ],
};

/** Stunden auf See je Sekunde am Bildschirm */
const RAFFER = 0.13;
const G = Math.PI / 180;
interface Fahrt {
  ort: Ort;
  /** Kurs des Bugs und Kurs, den er ansteuert */
  kurs: number;
  soll: number;
  lage: Lage;
  std: number;
  meilen: number;
  wenden: number;
  spur: Ort[];
  an: 'hafen' | 'fahrt' | 'land' | 'ziel';
  zeig: Ort | null;
  /** Meilen hoch am Wind und Gewinn dabei, für das Nilschiff */
  hoch: number;
  gewinn: number;
}
interface Eintrag {
  boot: BootId;
  std: number;
  meilen: number;
  wenden: number;
  spur: Ort[];
}
const neu = (): Fahrt => ({
  ort: START,
  kurs: 0,
  soll: 0,
  lage: { v: 0, u: 0 },
  std: 0,
  meilen: 0,
  wenden: 0,
  spur: [START],
  an: 'hafen',
  zeig: null,
  hoch: 0,
  gewinn: 0,
});
const uhr = (std: number): string => {
  const m = Math.round(std * 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};
const kreis = (w: number): number => ((((w + 180) % 360) + 360) % 360) - 180;

export default function Segeln() {
  const { loese } = useLabor();
  const ruhe = useRuhe(),
    farbe = epochenfarbe('erz').flint;
  const [id, setId] = useState<BootId>('kauf');
  const [hand, setHand] = useState(false);
  const [stellung, setStellung] = useState(60);
  const [log, setLog] = useState<Eintrag[]>([]);
  const f = useRef<Fahrt>(neu());
  const [z, setZ] = useState({
    soll: 0,
    v: 0,
    winkel: 0,
    luv: 0,
    std: 0,
    an: 'hafen' as Fahrt['an'],
    anstellung: 0,
    meilen: 0,
    ort: START,
  });
  const zuletzt = useRef(0);
  const boot = BOOTE[id];

  const melde = useCallback((anst: number): void => {
    const s = f.current,
      w = weg(s.kurs, s.lage);
    setZ({
      soll: s.soll,
      v: w.fahrt,
      winkel: w.winkel,
      luv: w.luv,
      std: s.std,
      an: s.an,
      anstellung: anst,
      meilen: s.meilen,
      ort: s.ort,
    });
  }, []);
  const male = useCallback<Male>(
    (c, b, h, dt, t) => {
      const s = f.current,
        st = hand ? stellung : null;
      if (s.an === 'fahrt' || s.an === 'land') {
        const d = kreis(s.soll - s.kurs),
          vor = s.kurs;
        s.kurs = kreis(s.kurs + Math.sign(d) * Math.min(Math.abs(d), dt * 150));
        if (Math.abs(d) > 0.5 && vor * s.kurs < 0 && Math.abs(vor) < 90) s.wenden++;
        // Im Zeitraffer dauerte eine Wende Minuten. Solange das Boot dreht, läuft die Seeuhr darum langsamer
        const raffer = Math.abs(d) > 3 ? RAFFER * 0.2 : RAFFER;
        s.lage = schritt(boot, s.kurs, s.lage, st, dt * (Math.abs(d) > 3 ? 1.4 : 3.2));
        const w = s.kurs * G,
          lee = s.kurs < 0 ? -1 : 1,
          std = dt * raffer,
          dx = (Math.sin(w) * s.lage.v + Math.cos(w) * lee * s.lage.u) * std,
          dy = (Math.cos(w) * s.lage.v - Math.sin(w) * lee * s.lage.u) * std;
        const n: Ort = [s.ort[0] + dx, s.ort[1] + dy],
          frei = imWasser(n);
        s.std += std;
        if (frei) {
          s.meilen += Math.hypot(dx, dy);
          if (Math.abs(s.kurs) < 80 && s.lage.v > 1.5) {
            s.hoch += Math.hypot(dx, dy);
            s.gewinn += dy;
          }
          s.ort = n;
          const l = s.spur.at(-1)!;
          if (Math.hypot(n[0] - l[0], n[1] - l[1]) > 0.02) s.spur.push(n);
          s.an = 'fahrt';
        } else {
          if (s.an !== 'land') klang('dumpf');
          s.an = 'land';
          s.lage = { v: s.lage.v * 0.6, u: 0 };
        }
        if (Math.hypot(n[0] - ZIEL[0], n[1] - ZIEL[1]) < 0.14) {
          s.an = 'ziel';
          s.lage = { v: 0, u: 0 };
          const e: Eintrag = { boot: id, std: s.std, meilen: s.meilen, wenden: s.wenden, spur: s.spur };
          queueMicrotask(() => {
            klang('klick');
            setLog((x) => [...x.slice(-5), e]);
            melde(0);
            if (id === 'kauf') loese('hafen');
          });
        }
      }
      const kr = kraefte(boot, s.kurs, s.lage, st);
      zeichne(
        c,
        b,
        h,
        ruhe ? 1 : t,
        {
          id,
          boot,
          ort: s.ort,
          kurs: s.kurs,
          lage: s.lage,
          kraft: s.an === 'fahrt' || s.an === 'land' ? kr : { ...kr, vor: 0, seite: 0 },
          spur: s.spur,
          alte: log.slice(-3).map((x) => x.spur),
          ziel: s.zeig,
          land: s.an === 'land',
        },
        farbe,
      );
      if (s.an === 'fahrt' && t - zuletzt.current > 0.12) {
        zuletzt.current = t;
        const fest = Math.abs(kreis(s.soll - s.kurs)) < 1;
        queueMicrotask(() => {
          melde(kr.anstellung);
          if (
            id === 'kauf' &&
            fest &&
            s.lage.v > 0.985 * schnellster('kauf').fahrt * Math.cos(Math.atan2(s.lage.u, s.lage.v))
          )
            loese('schnell');
          if (id === 'kauf' && hand && fest && s.lage.v >= 6) loese('hand');
          if (id === 'fluss' && s.hoch > 1.1 && s.gewinn < 0.08) loese('drift');
        });
      }
    },
    [boot, farbe, hand, id, log, loese, melde, ruhe, stellung],
  );
  const lenke = (k: number): void => {
    const s = f.current;
    if (s.an === 'ziel') return;
    s.soll = Math.round(kreis(k));
    if (s.an === 'hafen') {
      s.kurs = s.soll;
      s.an = 'fahrt';
      klang('schalter');
    }
    setZ((x) => ({ ...x, soll: s.soll, an: s.an }));
  };
  const zurueck = (naechstes = id): void => {
    f.current = neu();
    zuletzt.current = 0;
    if (naechstes !== id) setId(naechstes);
    setZ({ soll: 0, v: 0, winkel: 0, luv: 0, std: 0, an: 'hafen', anstellung: 0, meilen: 0, ort: START });
  };
  const zeiger = (p: Zeiger, b: number, h: number): void => {
    const s = f.current;
    if (p.art === 'ab' || p.art === 'zug') {
      const o = ort(karte(b, h), b, h, p.x, p.y);
      s.zeig = o;
      if (Math.hypot(o[0] - s.ort[0], o[1] - s.ort[1]) > 0.06)
        lenke(Math.atan2(o[0] - s.ort[0], o[1] - s.ort[1]) / G);
    } else if (p.art !== 'schwebt') s.zeig = null;
  };
  const taste = (e: KeyboardEvent): void => {
    const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key];
    if (d) lenke(f.current.soll + d);
    else if (e.key === ' ' || e.key === 'Enter') lenke(-f.current.soll);
    else return;
    e.preventDefault();
  };
  const beide = log.some((x) => x.boot === 'kauf') && log.some((x) => x.boot === 'latein');
  if (beide) queueMicrotask(() => loese('vergleich'));

  const w = Math.round(z.winkel),
    hoch = Math.abs(z.soll) < 90;
  // Abstand der eigenen Segelstellung von der besten: positiv = zu weit offen
  const gestellt = Math.max(boot.eng, stellung),
    fehlt = hand ? gestellt - besteStellung(boot, z.anstellung + gestellt) : 0;
  const befund = ((): { t: string; art: 'gut' | 'schlecht' | null } => {
    if (z.an === 'ziel')
      return {
        t: `Im Hafen nach ${uhr(z.std)}. Gesegelt: ${zahl(z.meilen, 1)} Seemeilen für einen Weg von ${zahl(Math.hypot(ZIEL[0] - START[0], ZIEL[1] - START[1]), 1)}.`,
        art: 'gut',
      };
    if (z.an === 'hafen')
      return {
        t: 'Der Hafen liegt genau dort, woher der Wind kommt. Tipp aufs Wasser oder stell den Kurs, dann legt das Boot ab.',
        art: null,
      };
    if (z.an === 'land')
      return { t: 'Das Boot liegt am Ufer fest. Wende oder nimm einen anderen Kurs.', art: 'schlecht' };
    if (z.anstellung <= 1)
      return {
        t: hand
          ? 'Das Segel flattert. Hol es dichter an die Schiffsmitte.'
          : 'Zu nah am Wind: Das Segel flattert und das Boot verliert Fahrt.',
        art: 'schlecht',
      };
    if (fehlt > 9)
      return {
        t: 'Das Segel ist zu weit offen. Der Wind streift nur daran entlang. Hol es dichter an die Schiffsmitte.',
        art: 'schlecht',
      };
    if (fehlt < -9)
      return {
        t: 'Das Segel steht zu quer im Wind. Es fängt ihn wie ein Sack, statt ihn umzulenken. Öffne es weiter.',
        art: 'schlecht',
      };
    if (hoch && z.luv > 0.25)
      return {
        t: `Hoch am Wind. Der Bug zeigt ${Math.abs(z.soll)} Grad, der wirkliche Weg ${w} Grad vom Wind weg. Je Stunde kommt das Boot ${zahl(z.luv, 1)} Seemeilen gegen den Wind voran.`,
        art: 'gut',
      };
    if (hoch && Math.abs(z.soll) < 82)
      return {
        t: `Der Bug zeigt ${Math.abs(z.soll)} Grad vom Wind weg, doch das Boot rutscht zur Seite. Sein Weg führt ${w} Grad weg: Es verliert Höhe.`,
        art: 'schlecht',
      };
    if (Math.abs(z.soll) > 155)
      return { t: 'Vor dem Wind. Die Luft schiebt nur noch, und das Boot läuft ihr davon.', art: null };
    return { t: `Quer zum Wind zieht das Segel am kräftigsten. ${zahl(z.v, 1)} Knoten.`, art: null };
  })();
  const fern = Math.hypot(ZIEL[0] - z.ort[0], ZIEL[1] - z.ort[1]),
    peil = Math.round(Math.atan2(ZIEL[0] - z.ort[0], ZIEL[1] - z.ort[1]) / G);
  const grad = (k: number): string =>
    k === 0 ? 'gegen den Wind' : `${Math.abs(k)}° ${k > 0 ? 'nach rechts' : 'nach links'}`;
  const seite = grad(z.soll);

  return (
    <>
      <Tisch>
        <Flaeche
          label={`Bucht von oben. ${boot.name}, Kurs ${seite}, ${zahl(z.v, 1)} Knoten. Hafen ${zahl(fern, 1)} Seemeilen entfernt, Richtung ${grad(peil)}. Ufer links ${zahl(z.ort[0] - ufer(z.ort[1], -1), 1)}, rechts ${zahl(ufer(z.ort[1], 1) - z.ort[0], 1)} Seemeilen. Pfeiltasten ändern den Kurs, Leertaste wendet.`}
          male={male}
          laeuft={z.an === 'fahrt' || z.an === 'land' || !ruhe}
          onZeiger={zeiger}
          ziehen
          cursor="crosshair"
          tabIndex={0}
          onKeyDown={taste}
        />
      </Tisch>
      <Griffe>
        <Regler
          label="Kurs"
          wert={z.soll}
          min={-180}
          max={180}
          text={seite}
          disabled={z.an === 'ziel'}
          onWert={lenke}
        />
        {hand && (
          <Regler
            label="Segel"
            wert={stellung}
            min={0}
            max={90}
            text={`${Math.max(boot.eng, stellung)}° offen`}
            onWert={setStellung}
          />
        )}
        {z.an === 'ziel' ? (
          <Knopf art="haupt" onClick={() => zurueck()}>
            Noch einmal
          </Knopf>
        ) : (
          <Knopf
            art="haupt"
            onClick={() => lenke(-f.current.soll)}
            disabled={z.an === 'hafen' || z.soll === 0}
          >
            Wenden
          </Knopf>
        )}
        {z.an !== 'ziel' && (
          <Knopf onClick={() => zurueck()} disabled={z.an === 'hafen'}>
            Zum Start
          </Knopf>
        )}
      </Griffe>
      <Steuerung>
        <Messwerte>
          <Messwert name="Fahrt" wert={zahl(z.v, 1)} einheit="kn" anteil={z.v / 9} />
          <Messwert
            name="Gegen den Wind"
            wert={zahl(z.luv, 1)}
            einheit="kn"
            anteil={Math.max(0, z.luv) / 5}
            warnung={z.an === 'fahrt' && hoch && z.luv < 0}
          />
          <Messwert name="Bis zum Hafen" wert={zahl(z.an === 'ziel' ? 0 : fern, 1)} einheit="sm" />
          <Messwert name="Auf See" wert={uhr(z.std)} />
        </Messwerte>
        <Befund art={befund.art}>{befund.t}</Befund>
        <Gruppe titel="Boot">
          <Segmente
            label="Boot"
            wert={id}
            optionen={(Object.keys(BOOTE) as BootId[]).map((x) => ({ wert: x, name: BOOTE[x].name }))}
            onWahl={zurueck}
          />
          <p className={css.notiz}>{NOTIZ[id]}</p>
          <Schalter an={hand} onWechsel={setHand}>
            Segel selbst stellen
          </Schalter>
        </Gruppe>
        <Gruppe titel="So weit kommst du in einer Stunde">
          <Rose id={id} farbe={farbe} kurs={z.soll} winkel={z.winkel} v={z.v} />
        </Gruppe>
        {log.length > 0 && (
          <Gruppe titel="Fahrtenbuch">
            <table className={css.log}>
              <thead>
                <tr>
                  <th scope="col">Boot</th>
                  <th scope="col">Zeit</th>
                  <th scope="col">Seemeilen</th>
                  <th scope="col">Wenden</th>
                </tr>
              </thead>
              <tbody>
                {log.map((x, i) => (
                  <tr key={i}>
                    <td>{BOOTE[x.boot].name}</td>
                    <td>{uhr(x.std)}</td>
                    <td>{zahl(x.meilen, 1)}</td>
                    <td>{x.wenden}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Gruppe>
        )}
      </Steuerung>
    </>
  );
}
const NOTIZ: Record<BootId, string> = {
  kauf: 'Rundes Frachtschiff mit Rahsegel und Kiel, angelehnt an den Nachbau des Wracks von Kyrenia aus dem 4. Jahrhundert v. Chr.',
  latein:
    'Ein ähnlicher Rumpf, dazu ein dreieckiges Segel an schräger Rah, wie es im Mittelmeer seit der Spätantike belegt ist.',
  kanu: 'Zwei schlanke Rümpfe und ein Krebsscherensegel, angelehnt an die Nachbauten polynesischer Reisekanus.',
  fluss:
    'Langer, flacher Rumpf fast ohne Kiel. Der Nachbau eines ägyptischen Seeschiffs kam 2008 bis quer zum Wind, näher heran rutschte er zur Seite. Auf dem Nil genügt das: Der Wind weht stromauf, zurück trägt die Strömung.',
  yacht: 'Hohes Dreieckssegel, tiefer Kiel. Zum Vergleich mit der Gegenwart.',
};

/** Alle Orte, die ein Boot in einer Stunde auf geradem Kurs erreicht */
function Rose({
  id,
  farbe,
  kurs,
  winkel,
  v,
}: {
  id: BootId;
  farbe: string;
  kurs: number;
  winkel: number;
  v: number;
}) {
  const S = 19,
    X = 200,
    Y = 124;
  const p = (w: number, r: number, s: number): string =>
    `${(X + Math.sin(w * G) * r * S * s).toFixed(1)},${(Y - Math.cos(w * G) * r * S).toFixed(1)}`;
  const form = (b: BootId): string => {
    // nur Kurse, auf denen das Boot wirklich Fahrt voraus macht; darunter treibt es rückwärts
    const q = polare(b).filter((x) => x.fahrt * Math.cos((x.winkel - x.kurs) * G) > 0.4);
    return [
      `${X},${Y}`,
      ...q.map((x) => p(x.winkel, x.fahrt, 1)),
      ...[...q].reverse().map((x) => p(x.winkel, x.fahrt, -1)),
    ].join(' ');
  };
  const [px, py] = p(winkel, v, kurs < 0 ? -1 : 1)
    .split(',')
    .map(Number) as [number, number];
  return (
    <svg
      viewBox="0 0 400 262"
      role="img"
      aria-label={`Reichweite in einer Stunde, ${BOOTE[id].name}: gegen den Wind höchstens ${zahl(Math.max(0, ...polare(id).map((x) => x.luv)), 1)} Seemeilen, quer zum Wind ${zahl(schnellster(id).fahrt, 1)}.`}
      className={css.rose}
    >
      {[2, 4, 6].map((r) => (
        <g key={r}>
          <circle cx={X} cy={Y} r={r * S} className={css.ring} />
          <text x={X + r * S * 0.31} y={Y - r * S * 0.95 + 4} className={css.klein}>
            {r}
            {r === 6 ? ' Seemeilen' : ''}
          </text>
        </g>
      ))}
      <path d={`M${X} 14v30m-5 -8l5 8l5 -8`} className={css.wind} />
      <text x={X - 10} y={32} textAnchor="end" className={css.klein}>
        Wind
      </text>
      {id !== 'kauf' && <polygon points={form('kauf')} className={css.andere} />}
      <polygon points={form(id)} className={css.form} />
      <circle cx={X} cy={Y} r={3} className={css.start} />
      {v > 0.2 && <circle cx={px} cy={py} r={6.5} fill={farbe} className={css.punkt} />}
      {id !== 'kauf' && (
        <text x={390} y={252} textAnchor="end" className={css.klein}>
          gestrichelt: Kauffahrer
        </text>
      )}
    </svg>
  );
}
