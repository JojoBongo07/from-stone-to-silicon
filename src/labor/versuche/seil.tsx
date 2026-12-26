import { useEffect, useRef, useState } from 'react';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { epochenfarbe } from '../../content/data.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Kurve } from '../kurven.tsx';
import {
  FASERN,
  MEISTE,
  besteDrehung,
  gegenmoment,
  guete,
  kilo,
  rutscht,
  seilLaenge,
  type Faser,
  type Seil,
} from '../modelle/seil.ts';
import {
  Befund,
  Griffe,
  Gruppe,
  Leinwand,
  Messwert,
  Messwerte,
  Steuerung,
  Tisch,
  useLabor,
  useProgramm,
} from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import { baue, type Seilbank } from './seil.bild.ts';
import css from './seil.module.css';

export const text: VersuchsText = {
  aufgaben: {
    lose: 'Zieh an Baumwolle, ohne sie vorher zu drehen.',
    beste: 'Finde die Drehung, bei der ein einzelner Strang Baumwolle am meisten trägt.',
    halbe: 'Finde die Faser, der eine halbe Drehung genügt.',
    auf: 'Dreh einen einzelnen Strang und gib dann sein Ende frei.',
    seil: 'Leg aus Baumwolle ein Seil, das mit freiem Ende mehr als eine halbe Tonne trägt.',
  },
  erklaerung: [
    'Eine Baumwollfaser ist nur ein paar Zentimeter lang. Wer an einem losen Bündel zieht, zieht die Fasern aneinander vorbei. Verdreht liegen sie als Schrauben umeinander. Unter Zug wollen sich diese Schrauben strecken und drücken dabei nach innen. So hält die Reibung jede Faser fest, und sie hält umso fester, je stärker man zieht.',
    'Zu viel Drehung schadet. Dann laufen die Fasern so schräg, dass nur ein Teil ihrer Kraft längs wirkt. Dazwischen liegt ein Bestwert. Kurze Fasern brauchen mehr Drehung als lange, darum hält Flachs schon fast ungedreht.',
    'Ein gedrehter Strang ist gespannt wie eine Feder. Lässt man ihn los, dreht er sich auf. Liegen mehrere solche Stränge zusammen, können sie sich nur gemeinsam aufdrehen, und dabei wickeln sie sich in Gegenrichtung umeinander. Das Seil schließt sich von selbst, bis beide Drehungen einander die Waage halten.',
    'Genau so ist das älteste erhaltene Stück Schnur gebaut, 41\u202f000 bis 52\u202f000 Jahre alt und aus einer Fundschicht der Neandertaler: drei Stränge in die eine Richtung gedreht, gemeinsam in die andere verzwirnt.',
  ],
  vereinfacht:
    'Die Fasern sind stark vergrößert, in einem echten Strang dieser Dicke liegen Zehntausende. Die Tragkraft folgt der Näherung von Hearle, die Reibung ist geschätzt. Wo ein Seil zur Ruhe kommt, hängt in Wirklichkeit auch von Faser, Dicke und Feuchte ab. Hier ist es immer bei zwei Dritteln der Strangdrehung.',
  quellen: ['hearle-1965', 'morton-2008', 'pan-1993', 'bohr-2011', 'hardy-2020'],
};

const NAMEN = ['', 'ein Strang', 'zwei', 'drei'];
interface Probe extends Seil {
  kg: number;
  rutscht: boolean;
}

export default function SeilVersuch() {
  const { loese, geloest } = useLabor();
  const farbe = epochenfarbe('gefuege').flint;
  const [faser, setFaser] = useState<Faser>('baumwolle');
  const [n, setN] = useState(1);
  const [kurbel, setKurbel] = useState(0);
  const [frei, setFrei] = useState(false);
  const [ende, setEnde] = useState({ nr: 0, steht: true });
  const [zieht, setZieht] = useState(false);
  const [probe, setProbe] = useState<Probe | null>(null);
  const [punkte, setPunkte] = useState<Record<Faser, [number, number][]>>({
    baumwolle: [],
    wolle: [],
    flachs: [],
  });
  const gespannt = useRef(0);
  const r = useProgramm<Seilbank>(baue);

  useEffect(() => {
    const b = r.p.current;
    if (b)
      b.onEnde = (nr, steht) =>
        setEnde((e) => (e.steht === steht && Math.abs(e.nr - nr) < 0.01 ? e : { nr, steht }));
    b?.stelle({ faser, straenge: n, kurbel, frei });
  }, [faser, n, kurbel, frei, r.da, r.p]);

  const s: Seil = { faser, straenge: n, ns: kurbel, nr: ende.nr };
  const rest = kurbel - ende.nr;
  // Einen gedrehten Strang loslassen und zusehen, bis nichts mehr übrig ist
  useEffect(() => {
    if (n === 1 && frei && ende.steht && gespannt.current >= 1 && Math.abs(rest) < 0.1) loese('auf');
    if (!frei) gespannt.current = n === 1 ? Math.abs(rest) : 0;
  }, [n, frei, ende.steht, rest, loese]);

  const aendere =
    <T,>(f: (v: T) => void) =>
    (v: T): void => {
      setProbe(null);
      setZieht(false);
      f(v);
    };
  const ziehe = (): void => {
    const jetzt: Probe = { ...s, kg: kilo(s), rutscht: rutscht(s) };
    setZieht(true);
    setProbe(null);
    klang('schalter');
    r.p.current?.zieh(() => {
      setZieht(false);
      setProbe(jetzt);
      klang(jetzt.rutscht ? 'zisch' : 'bruch');
      const g = guete(jetzt).anteil,
        voll = guete({ faser, straenge: 1, ns: besteDrehung(faser), nr: 0 }).anteil;
      if (n === 1)
        setPunkte((p) => ({
          ...p,
          [faser]: [...p[faser].filter(([x]) => Math.abs(x - rest) > 0.02), [Math.abs(rest), jetzt.kg]],
        }));
      if (faser === 'baumwolle' && Math.abs(rest) < 0.05 && ende.nr === 0) loese('lose');
      if (faser === 'baumwolle' && n === 1 && g > 0.985 * voll) loese('beste');
      if (n === 1 && Math.abs(rest) <= 0.55 && g > 0.95 * voll) loese('halbe');
      if (faser === 'baumwolle' && n > 1 && frei && jetzt.kg > 500) loese('seil');
    });
  };
  const befund = ((): { t: string; art: 'gut' | 'schlecht' | null } => {
    if (zieht) return { t: 'Der Schlitten zieht …', art: null };
    if (probe) {
      const g = guete(probe),
        kg = zahl(probe.kg, probe.kg < 20 ? 1 : 0);
      if (probe.rutscht)
        return {
          t:
            Math.abs(rest) < 0.05 && ende.nr === 0
              ? `Schon bei ${kg} kg gleiten die Fasern auseinander. Keine einzige ist gerissen.`
              : `Bei ${kg} kg gleiten die Fasern auseinander. Die Drehung presst sie noch nicht fest genug zusammen.`,
          art: 'schlecht',
        };
      if (n > 1)
        return {
          t: frei
            ? `Das Seil reißt bei ${kg} kg, obwohl niemand sein Ende festhält.`
            : `Bei ${kg} kg reißt es. Hält es auch, wenn du das Ende freigibst?`,
          art: frei ? 'gut' : null,
        };
      const best = besteDrehung(faser);
      if (g.anteil > 0.985 * guete({ faser, straenge: 1, ns: best, nr: 0 }).anteil)
        return { t: `Bei ${kg} kg reißen die Fasern. Mehr trägt dieser Strang nicht.`, art: 'gut' };
      if (Math.abs(rest) < best)
        return {
          t: `Bei ${kg} kg gibt er nach. Einige Fasern reißen, andere gleiten noch heraus.`,
          art: null,
        };
      return {
        t: `Bei ${kg} kg reißen die Fasern. Sie laufen so schräg, dass nur ${Math.round(g.schraege * 100)} Prozent ihrer Kraft längs wirken.`,
        art: null,
      };
    }
    if (frei && !ende.steht)
      return {
        t:
          n === 1
            ? 'Nichts hält dagegen, der Strang dreht sich auf.'
            : 'Die Stränge wollen sich aufdrehen und wickeln sich dabei umeinander.',
        art: null,
      };
    if (frei && n === 1)
      return {
        t:
          kurbel > 0.05
            ? 'Das Ende dreht sich einfach mit. Im Strang bleibt keine Drehung, und die Fasern liegen lose.'
            : 'Das Ende ist frei. Dreh an der Kurbel.',
        art: null,
      };
    if (frei)
      return {
        t:
          kurbel > 0.3
            ? 'Gleichstand: Die Stränge wollen auf, das Seil will auch auf, nur andersherum. Keiner kann nachgeben.'
            : 'Das Ende ist frei. Dreh jetzt die Stränge.',
        art: kurbel > 0.3 ? 'gut' : null,
      };
    if (kurbel < 0.05 && Math.abs(ende.nr) < 0.05)
      return {
        t:
          n === 1
            ? 'Ein Bündel loser Fasern. Zieh daran, oder dreh zuerst.'
            : 'Lose Bündel nebeneinander. Dreh sie, und gib dann das Ende frei.',
        art: null,
      };
    if (n > 1 && Math.abs(ende.nr) < 0.05)
      return { t: 'Jeder Strang ist für sich gedreht und gespannt. Gib das Ende frei.', art: null };
    return { t: 'Der dunkle Faden zeigt, wie steil die Fasern laufen.', art: null };
  })();
  const max = kilo({ faser, straenge: 1, ns: besteDrehung(faser), nr: 0 });
  const kurveDa = geloest.has('beste') || punkte[faser].length > 5;
  const oben = max > 400 ? 600 : max > 200 ? 200 : 100;

  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Seilerbank mit ${NAMEN[n]} aus ${FASERN[faser].name}. ${zahl(Math.abs(rest), 1)} Drehungen je Strang, ${zahl(Math.abs(ende.nr), 1)} Drehungen im Seil.`}
        />
        <Endblick n={n} strang={rest} seil={gegenmoment(n, ende.nr)} farbe={farbe} />
      </Tisch>
      <Griffe>
        <Regler
          label="Kurbel"
          wert={kurbel}
          min={0}
          max={MEISTE}
          schritt={0.05}
          text={`${zahl(kurbel, 2)} Drehungen`}
          onWert={aendere(setKurbel)}
        />
        <Schalter
          an={frei}
          onWechsel={aendere((v: boolean) => {
            setFrei(v);
            if (v) setEnde((e) => ({ ...e, steht: false }));
            else if (n === 1) {
              setKurbel(Math.max(0, Math.round(rest * 20) / 20));
              setEnde({ nr: 0, steht: true });
            }
          })}
        >
          Ende frei
        </Schalter>
        <Knopf art="haupt" onClick={ziehe} disabled={zieht || (frei && !ende.steht)}>
          Ziehen, bis es nachgibt
        </Knopf>
      </Griffe>
      <Steuerung>
        <Messwerte>
          <Messwert
            name="Drehung je Strang"
            wert={zahl(Math.abs(rest), 2)}
            anteil={Math.abs(rest) / MEISTE}
          />
          <Messwert
            name="Drehung im Seil"
            wert={n > 1 ? zahl(Math.abs(ende.nr), 2) : '–'}
            anteil={n > 1 ? Math.abs(ende.nr) / MEISTE : 0}
          />
          <Messwert name="Länge" wert={zahl(seilLaenge(n, kurbel, ende.nr), 1)} einheit="cm" />
        </Messwerte>
        <Befund art={befund.art}>{befund.t}</Befund>
        <Gruppe titel="Faser">
          <Segmente
            label="Faser"
            wert={faser}
            optionen={(Object.keys(FASERN) as Faser[]).map((f) => ({ wert: f, name: FASERN[f].name }))}
            onWahl={aendere((f: Faser) => {
              setFaser(f);
              setEnde({ nr: 0, steht: !frei });
            })}
          />
          <p className={css.notiz}>
            Eine Faser ist etwa {FASERN[faser].lang} Zentimeter lang, das Stück auf der Bank {zahl(10)}.
          </p>
          <Segmente
            label="Stränge"
            wert={String(n)}
            optionen={[
              { wert: '1', name: 'Ein Strang' },
              { wert: '2', name: 'Zwei' },
              { wert: '3', name: 'Drei' },
            ]}
            onWahl={aendere((v: string) => {
              setN(Number(v));
              setEnde({ nr: 0, steht: !frei });
            })}
          />
        </Gruppe>
        <Gruppe titel="Zugproben am einzelnen Strang">
          <Kurve
            label={`Tragkraft eines Strangs aus ${FASERN[faser].name} über der Drehung. ${punkte[faser].map(([x, y]) => `${zahl(x, 2)} Drehungen: ${zahl(y, 0)} Kilogramm`).join('; ')}`}
            reihen={
              kurveDa
                ? [
                    {
                      p: Array.from(
                        { length: 91 },
                        (_, i) => [i * 0.05, kilo({ faser, straenge: 1, ns: i * 0.05, nr: 0 })] as const,
                      ),
                    },
                  ]
                : []
            }
            punkte={punkte[faser]}
            x={[0, MEISTE]}
            y={[0, max * 1.25]}
            xName="Drehungen"
            yName="Tragkraft in Kilogramm"
            xMarken={[0, 1, 2, 3, 4].map((v) => [v, String(v)] as const)}
            yMarken={[
              [oben / 2, `${zahl(oben / 2)}`],
              [oben, `${zahl(oben)}`],
            ]}
          />
          {punkte[faser].length === 0 && (
            <p className={css.notiz}>Jede Probe mit einem Strang setzt hier einen Punkt.</p>
          )}
        </Gruppe>
      </Steuerung>
    </>
  );
}

/** Blick auf das Ende: zwei Kräfte, die in entgegengesetzte Richtung drehen */
function Endblick({ n, strang, seil, farbe }: { n: number; strang: number; seil: number; farbe: string }) {
  const R = n === 1 ? 24 : n === 2 ? 17 : 15.5,
    A = n === 1 ? 0 : n === 2 ? 17 : 18;
  const bogen = (x: number, y: number, r: number, wert: number, sinn: 1 | -1): string | null => {
    const w = Math.min(1, Math.abs(wert) / 2.2) * 4.6;
    if (w < 0.12) return null;
    const von = -Math.PI / 2 - (sinn * w) / 2,
      bis = von + sinn * w,
      k = (a: number, q = r): string =>
        `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`;
    const v = bis - sinn * Math.min(0.34 * (15 / r), w * 0.6),
      d = Math.min(4.4, r * 0.3);
    return `M${k(von)}A${r} ${r} 0 ${w > Math.PI ? 1 : 0} ${sinn > 0 ? 1 : 0} ${k(bis)}M${k(v, r - d)}L${k(bis)}L${k(v, r + d)}`;
  };
  const aussen = bogen(0, 0, A + R + 9, seil, -1);
  return (
    <figure className={css.ende} aria-hidden="true">
      <svg viewBox="-48 -48 96 96">
        {Array.from({ length: n }, (_, i) => {
          const w = (i * Math.PI * 2) / n - Math.PI / 2,
            x = Math.cos(w) * A,
            y = Math.sin(w) * A,
            d = bogen(x, y, R * 0.6, strang, 1);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={R} className={css.strang} />
              {d && <path d={d} className={css.pfeil} />}
            </g>
          );
        })}
        {aussen && <path d={aussen} className={css.pfeil} style={{ stroke: farbe }} />}
      </svg>
      <figcaption>
        {Math.abs(strang) > 0.06 && <span>{n === 1 ? 'Der Strang will auf' : 'Die Stränge wollen auf'}</span>}
        {n > 1 && Math.abs(seil) > 0.06 && <span style={{ color: farbe }}>Das Seil will auf</span>}
      </figcaption>
    </figure>
  );
}
