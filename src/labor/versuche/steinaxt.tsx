import { useCallback, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { klang } from '../../core/klang.ts';
import { viele, zahl } from '../../core/time.ts';
import { zufall } from '../../core/zufall.ts';
import { daempfe, klemme, sanft } from '../../three/buehne.ts';
import { Bau, kasten, rohr, strang, tex, zyl, type Geo, type V3 } from '../../three/kit.ts';
import { gras } from '../../three/landschaft.ts';
import { neuerStoff, stoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Flaeche, TISCH, pfeil, schreib, strich, flaeche as fuelle } from '../flaeche.tsx';
import {
  KLINGEN,
  NT,
  NY,
  Versuch,
  bruchgefahr,
  grenzwinkel,
  keilkraft,
  schwung,
  spannung,
  tragkraft,
  type Beil,
  type Klingenstoff,
  type Schlagbild,
  type Stamm,
} from '../modelle/steinaxt.ts';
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
import s from './steinaxt.module.css';

export const text: VersuchsText = {
  aufgaben: {
    stiel:
      'Verdreifache mit einem Stiel die Wucht der bloßen Hand und triff trotzdem in neun von zehn Schlägen.',
    schneide:
      'Schleife eine Steinklinge so schlank wie möglich. Sie muss fünfzig Schläge ohne Ausbruch überstehen.',
    vergleich: 'Fälle einen Stamm mit Stein und einen gleich dicken mit Bronze oder Stahl.',
  },
  erklaerung: [
    'Der Stiel ist ein Hebel. Der Arm dreht sich nicht schneller als zuvor, doch die Klinge sitzt weiter außen und legt in derselben Zeit mehr Weg zurück. Ihre Wucht wächst mit dem Quadrat der Geschwindigkeit. Wird der Stiel zu lang, geht mancher Schlag daneben. Das Beil des Mannes aus dem Eis hat einen Stiel von rund 60 Zentimetern.',
    'Die Schneide ist ein Keil. Sie lenkt den Schlag zur Seite und drängt die Fasern auseinander. Ein schlanker Keil dringt tiefer ein, hat an der Spitze aber wenig Stoff. Stein erträgt Druck gut und Biegung schlecht. Deshalb bleibt eine Steinschneide stumpfer als eine aus Metall.',
    'Beim Zuschlagen bleiben feine Risse im Stein, an denen der nächste Bruch beginnt. Schleifen nimmt sie weg. Eine geschliffene Kante darf schlanker sein als eine geschlagene und hält länger.',
    'Mit dem stumpfen Keil muss man anders arbeiten: rundum, mit weiter Kerbe und dünnen Spänen. In einem Versuch von 1971 brauchte das Steinbeil über sechsmal so lange wie eine Stahlaxt und mehr als fünfmal so viel Kraft. Bronze fällte Bäume in einem anderen Versuch ebenso gut wie Stahl.',
    'Zu zweit geht es leichter. Zieht jemand einen jungen Baum zur Seite, stehen seine Fasern unter Spannung und reißen früher. Damit sank die Zahl der Schläge 2023 in einem Versuch um fast drei Viertel.',
  ],
  vereinfacht:
    'Der Stamm ist überall gleich hart, der Arm immer gleich stark, und die Köpfe wiegen, was für ihren Stoff üblich ist. Wie viele Schläge ein echter Baum braucht, schwankt mit Holzart, Feuchte und Übung um ein Vielfaches.',
  quellen: [
    'mathieu-1997',
    'penn-faellen',
    'saraydar-1971',
    'putz-2023',
    'hiscock-2016',
    'iceman-ausruestung',
  ],
};

interface Bank extends Werkbank {
  neu(v: Versuch, sofort: boolean): void;
  /** Ein sichtbarer Schwung; am Treffpunkt ruft er `treffe` */
  hole(schnell: boolean): void;
  beil(b: Beil, kaputt: boolean): void;
  treffe: (() => Schlagbild[]) | null;
  fertig: (() => void) | null;
}
interface Eintrag {
  id: number;
  beil: Beil;
  d: number;
  schlaege: number;
  minuten: number;
  geschliffen: number;
}
const START: Beil = { stoff: 'basalt', geschliffen: true, winkel: 70, stiel: 0.3, futter: true };
const dauer = (min: number): string =>
  min < 1
    ? 'weniger als eine Minute'
    : min < 1.5
      ? 'eine Minute'
      : min < 90
        ? `${zahl(Math.round(min))} Minuten`
        : `${zahl(min / 60, 1)} Stunden`;
const winkelVon = (b: Klingenstoff): number => (KLINGEN[b].stein ? 66 : b === 'kupfer' ? 34 : 28);

export default function Steinaxt() {
  const { loese, geloest } = useLabor();
  const r = useProgramm<Bank>(baue);
  const [beil, setBeil] = useState<Beil>(START);
  const [d, setD] = useState(15);
  const [runde, setRunde] = useState(1);
  const v = useMemo(() => new Versuch(beil, d / 100, zufall(runde * 97 + 11)), [beil, d, runde]);
  const [, zeichne] = useState(0);
  const [dauernd, setDauernd] = useState(false);
  const [schwingt, setSchwingt] = useState(false);
  const [log, setLog] = useState<Eintrag[]>([]);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Vor dir steht ein junger Baum. Schlag zu und sieh, wie viel Holz sich löst. Änderst du das Beil, beginnst du an einem frischen Stamm.',
  });
  const k = KLINGEN[beil.stoff],
    sw = schwung(beil.stiel, k.masse),
    hand = schwung(0, k.masse).energie;

  useEffect(() => {
    r.p.current?.neu(v, v.stamm.schlaege === 0 && runde === 1);
    r.p.current?.beil(v.beil, v.kaputt);
    setDauernd(false);
  }, [v, runde, r.da, r.p]);

  const aendere = (x: Partial<Beil>): void => {
    setBeil((b) => ({ ...b, ...x }));
    setBefund({ text: 'Frischer Stamm, geändertes Beil.' });
  };
  /** Rechnet einen oder mehrere Schläge und meldet, was dabei auffällt */
  const treffe = useCallback((): Schlagbild[] => {
    const aus: Schlagbild[] = [],
      n = dauernd ? (v.beil.stiel < 0.1 ? 6 : 3) : 1;
    for (let i = 0; i < n && !v.kaputt && !v.stamm.gefallen; i++) aus.push(v.schlag());
    const letzter = aus.at(-1);
    if (!letzter) return aus;
    const b = v.beil,
      K = KLINGEN[b.stoff],
      e = v.schwung.energie;
    if (v.stamm.schlaege >= 10 && e >= 3 * schwung(0, K.masse).energie && v.schwung.treffer >= 0.9)
      loese('stiel');
    if (K.stein && v.heil >= 50 && b.winkel <= grenzwinkel(b) + 8) loese('schneide');
    if (v.kaputt) {
      setDauernd(false);
      klang('bruch');
      r.p.current?.beil(b, true);
      setBefund({
        text: K.stein
          ? `${v.heil ? `Nach ${viele(v.heil, 'einem Schlag', 'Schlägen')}` : 'Gleich beim ersten Schlag'} ist die Schneide ausgebrochen. Mit ${b.winkel}° war der Keil an der Spitze zu dünn für ${K.name}.${b.geschliffen ? '' : ' Dazu kommen die feinen Risse, die vom Zuschlagen geblieben sind.'}`
          : `Die Schneide hat sich verbogen. ${K.name} bricht nicht, gibt aber nach. Hämmern und Schleifen richtet sie in Minuten wieder her.`,
        art: 'schlecht',
      });
    } else if (v.stamm.gefallen) {
      setDauernd(false);
      klang('gelungen');
      const neu: Eintrag = {
        id: runde * 1000 + v.stamm.schlaege,
        beil: b,
        d,
        schlaege: v.stamm.schlaege,
        minuten: v.minuten,
        geschliffen: v.geschliffen,
      };
      const gegen = log.find(
        (q) => q.d === d && KLINGEN[q.beil.stoff].stein !== K.stein && q.beil.stoff !== 'kupfer',
      );
      setLog((l) => [neu, ...l].slice(0, 6));
      if (gegen && b.stoff !== 'kupfer') {
        loese('vergleich');
        const [st, me] = K.stein ? [neu, gegen] : [gegen, neu];
        setBefund({
          text: `Der Baum fällt nach ${zahl(neu.schlaege)} Schlägen. Mit ${KLINGEN[st.beil.stoff].name} waren es ${zahl(st.schlaege / me.schlaege, 1)}-mal so viele wie mit ${KLINGEN[me.beil.stoff].name}. Der stumpfe Keil löst dünnere Späne und braucht eine viel weitere Kerbe.`,
          art: 'gut',
        });
      } else
        setBefund({
          text: `Der Baum fällt nach ${zahl(neu.schlaege)} Schlägen. Das hat ${dauer(neu.minuten)} gedauert. ${K.stein ? 'Rundum benagt wie vom Biber: So sieht ein Stumpf aus, wenn der Keil stumpf ist.' : 'Zwei schmale Kerben haben genügt.'}`,
          art: 'gut',
        });
    } else if (!dauernd || v.stamm.schlaege % 9 === 0) {
      const mm = letzter.mm;
      if (letzter.daneben)
        setBefund({
          text: 'Daneben. Je länger der Stiel, desto weiter wandert die Klinge bei der kleinsten Unruhe der Hand.',
          art: 'schlecht',
        });
      else if (b.stiel < 0.1)
        setBefund({
          text: `Die Klinge dringt ${zahl(mm, 1)} Millimeter ein. Das Holz federt fast ganz zurück. Ohne Stiel ist der Schlag zu langsam.`,
          art: null,
        });
      else
        setBefund({
          text: `Die Schneide trifft mit ${zahl(v.schwung.v, 0)} Metern je Sekunde und dringt ${zahl(mm, 1)} Millimeter tief ein. ${v.stumpf ? 'Sie ist stumpf geworden, schleife sie nach.' : letzter.cm3 > 0 ? `Der Span ist ${zahl(Math.max(1, Math.round(letzter.cm3)))} Kubikzentimeter groß.` : ''}`,
          art: null,
        });
    }
    zeichne((x) => x + 1);
    return aus;
  }, [v, d, dauernd, log, runde, loese, r.p]);
  useEffect(() => {
    const p = r.p.current;
    if (!p) return;
    p.treffe = treffe;
    p.fertig = () => setSchwingt(false);
  }, [treffe, r.da, r.p]);
  useEffect(() => {
    if (!dauernd || schwingt || v.kaputt || v.stamm.gefallen) return;
    setSchwingt(true);
    r.p.current?.hole(true);
  }, [dauernd, schwingt, v, r.p]);

  const schlage = (): void => {
    if (schwingt || v.kaputt || v.stamm.gefallen) return;
    if (!r.p.current) return void treffe();
    setSchwingt(true);
    r.p.current.hole(false);
  };
  const schleife = (): void => {
    v.schleife();
    r.p.current?.beil(v.beil, false);
    klang('zisch');
    setBefund({ text: `Nachgeschliffen. Das kostet ${dauer(k.schleifen)}.` });
    zeichne((x) => x + 1);
  };
  const st = v.stamm,
    steht = !st.gefallen;
  const g = grenzwinkel(beil);
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Ein Baumstamm von ${d} Zentimetern und ein Beil mit ${k.name}klinge. Kerbe zu ${Math.round(st.fortschritt * 100)} Prozent geschlagen.`}
        />
      </Tisch>
      <Griffe>
        {v.kaputt ? (
          <Knopf art="haupt" onClick={schleife}>
            Nachschleifen
          </Knopf>
        ) : steht ? (
          <>
            <Knopf art="haupt" disabled={dauernd || schwingt} onClick={schlage}>
              Zuschlagen
            </Knopf>
            <Knopf onClick={() => setDauernd(!dauernd)}>{dauernd ? 'Innehalten' : 'Weiterschlagen'}</Knopf>
          </>
        ) : (
          <Knopf art="haupt" onClick={() => setRunde(runde + 1)}>
            Neuer Stamm
          </Knopf>
        )}
        <Regler
          label="Schneidenwinkel"
          wert={beil.winkel}
          min={14}
          max={90}
          schritt={2}
          text={`${beil.winkel}°`}
          enden={['schlank', 'stumpf']}
          onWert={(winkel) => aendere({ winkel })}
        />
        <Regler
          label="Stiel"
          wert={Math.round(beil.stiel * 100)}
          min={0}
          max={100}
          schritt={5}
          text={beil.stiel ? `${zahl(Math.round(beil.stiel * 100))} cm` : 'in der Hand'}
          onWert={(x) => aendere({ stiel: x / 100 })}
        />
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Klinge">
          <Segmente
            label="Stoff"
            wert={beil.stoff}
            optionen={(Object.keys(KLINGEN) as Klingenstoff[]).map((w) => ({
              wert: w,
              name: KLINGEN[w].name,
            }))}
            onWahl={(w) =>
              aendere({ stoff: w, winkel: KLINGEN[w].stein === k.stein ? beil.winkel : winkelVon(w) })
            }
          />
          {k.stein && (
            <>
              <Schalter an={beil.geschliffen} onWechsel={(geschliffen) => aendere({ geschliffen })}>
                Schneide geschliffen
              </Schalter>
              <Schalter an={beil.futter} onWechsel={(futter) => aendere({ futter })}>
                Zwischenstück aus Geweih, das den Stoß dämpft
              </Schalter>
            </>
          )}
        </Gruppe>
        <Gruppe titel="Schnitt durch die Kerbe">
          <Keilbild beil={beil} mm={v.mm} kaputt={v.kaputt} grenze={g} />
        </Gruppe>
        <Messwerte>
          <Messwert name="Tempo der Klinge" wert={zahl(sw.v, 1)} einheit="m/s" />
          <Messwert
            name="Wucht"
            wert={zahl(sw.energie, 0)}
            einheit={`J, ${zahl(sw.energie / hand, 1)}-mal die Hand`}
            anteil={sw.energie / 70}
          />
          <Messwert
            name="Treffer"
            wert={zahl(Math.round(sw.treffer * 100))}
            einheit="von 100"
            anteil={sw.treffer}
            warnung={sw.treffer < 0.8}
          />
          <Messwert
            name="Kerbe"
            wert={zahl(Math.round(st.fortschritt * 100))}
            einheit="%"
            anteil={st.fortschritt}
          />
          <Messwert name="Schläge" wert={zahl(st.schlaege)} />
          <Messwert name="Arbeitszeit" wert={st.schlaege ? dauer(v.minuten) : '–'} />
        </Messwerte>
        <Gruppe titel="Stamm">
          <Segmente
            label="Durchmesser"
            wert={String(d)}
            optionen={['10', '15', '20'].map((w) => ({ wert: w, name: `${w} cm` }))}
            onWahl={(w) => {
              setD(Number(w));
              setBefund({ text: `Ein Stamm von ${w} Zentimetern.` });
            }}
          />
          {st.schlaege > 0 && steht && (
            <Knopf icon="neustart" onClick={() => setRunde(runde + 1)}>
              Frischer Stamm
            </Knopf>
          )}
        </Gruppe>
        {log.length > 0 && (
          <Gruppe titel="Gefällt">
            <table className={s.log}>
              <thead>
                <tr>
                  <th scope="col">Beil</th>
                  <th scope="col">Stamm</th>
                  <th scope="col">Schläge</th>
                  <th scope="col">Arbeit</th>
                </tr>
              </thead>
              <tbody>
                {log.map((q) => (
                  <tr key={q.id}>
                    <th scope="row">
                      {KLINGEN[q.beil.stoff].name}
                      <small>
                        {q.beil.winkel}°,{' '}
                        {q.beil.stiel ? `Stiel ${Math.round(q.beil.stiel * 100)} cm` : 'ohne Stiel'}
                      </small>
                    </th>
                    <td>{q.d} cm</td>
                    <td>{zahl(q.schlaege)}</td>
                    <td>
                      {q.minuten < 90
                        ? `${zahl(Math.max(1, Math.round(q.minuten)))} min`
                        : `${zahl(q.minuten / 60, 1)} h`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Gruppe>
        )}
        {geloest.has('schneide') && KLINGEN[beil.stoff].stein && (
          <p className="lese">
            Bei {k.name} {beil.geschliffen ? 'mit geschliffener' : 'mit geschlagener'} Kante liegt die Grenze
            bei etwa {Math.round(g)}°.
          </p>
        )}
      </Steuerung>
    </>
  );
}

// ---------------------------------------------------------------- Keil im Holz

function Keilbild({ beil, mm, kaputt, grenze }: { beil: Beil; mm: number; kaputt: boolean; grenze: number }) {
  const gefahr = bruchgefahr(beil, schwung(beil.stiel, KLINGEN[beil.stoff].masse).energie);
  const last = spannung(beil.winkel) / tragkraft(beil);
  return (
    <div className={s.keil}>
      <div className={s.bild}>
        <Flaeche
          label={`Keil mit ${beil.winkel} Grad dringt ${zahl(mm, 1)} Millimeter ein. ${gefahr > 0.01 ? 'Die Spitze ist überlastet.' : 'Die Spitze hält.'}`}
          male={(c, b, h) => {
            const m = h / 26,
              cy = h * 0.5,
              x0 = b * 0.56,
              tief = mm * m * 1.55,
              a = (beil.winkel / 2) * (Math.PI / 180);
            const spitze = x0 + tief;
            // Holz: senkrechte Fasern, die der Keil auseinanderbiegt
            c.fillStyle = '#6f4d2c';
            c.fillRect(x0, 0, b - x0, h);
            c.lineWidth = Math.max(1, m * 0.34);
            for (let i = 0; i < 34; i++) {
              const x = x0 + 2 + i * m * 0.95;
              c.strokeStyle = i % 3 ? '#8d6840' : '#a47c50';
              c.beginPath();
              for (const q of [-1, 1]) {
                const halb = x < spitze ? Math.tan(a) * (spitze - x) : 0;
                c.moveTo(x + (halb ? m * 1.1 : 0), cy + q * Math.max(1.5, halb));
                const beule = Math.max(0, 1 - (x - spitze) / (m * 7)) * (x > spitze ? 0.6 : 1) * m * 0.9;
                c.bezierCurveTo(
                  x + beule,
                  cy + q * (halb + m * 2),
                  x,
                  cy + q * (halb + m * 5),
                  x,
                  cy + q * h,
                );
              }
              c.stroke();
            }
            strich(
              c,
              [
                [x0, 0],
                [x0, cy - Math.tan(a) * tief],
              ],
              '#3a2817',
              3,
            );
            strich(
              c,
              [
                [x0, cy + Math.tan(a) * tief],
                [x0, h],
              ],
              '#3a2817',
              3,
            );
            // Keil
            const L = b * 0.3,
              halb = Math.min(h * 0.4, Math.tan(a) * (tief + L)),
              knick = halb / Math.tan(a);
            const stumpf = kaputt ? m * 1.6 : 0;
            const form: [number, number][] = kaputt
              ? [
                  [spitze - stumpf, cy - Math.tan(a) * stumpf],
                  [spitze - stumpf * 1.8, cy + m * 0.3],
                  [spitze - stumpf * 0.9, cy + Math.tan(a) * stumpf * 0.9],
                ]
              : [[spitze, cy]];
            const rueck = spitze - Math.max(knick, tief + L);
            const poly: [number, number][] = [
              ...form,
              [spitze - knick, cy + halb],
              [rueck, cy + halb],
              [rueck, cy - halb],
              [spitze - knick, cy - halb],
            ];
            const farbe = {
              feuerstein: '#55565a',
              basalt: '#4c5257',
              jadeit: '#5d7d62',
              kupfer: '#b8693f',
              bronze: '#b08a4a',
              stahl: '#9aa4ab',
            }[beil.stoff];
            fuelle(c, poly, farbe);
            strich(c, poly, TISCH.kreide, 1.2, undefined, true);
            // Belastung an der Spitze: helle Schraffur nahe der Kante
            const glut = klemme((last - 0.55) / 0.7);
            if (!kaputt && glut > 0) {
              c.save();
              c.beginPath();
              poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
              c.clip();
              const gr = c.createRadialGradient(spitze, cy, 0, spitze, cy, m * (3 + 3 * glut));
              gr.addColorStop(0, `rgba(255,236,190,${0.95 * glut})`);
              gr.addColorStop(1, 'rgba(255,236,190,0)');
              c.fillStyle = gr;
              c.fillRect(0, 0, b, h);
              c.restore();
            }
            // Kräfte
            pfeil(c, Math.max(8, rueck - b * 0.16), cy, rueck - 5, cy, TISCH.weiss, 3);
            const n = keilkraft(beil.winkel) * h * 0.3,
              mx = spitze - tief * 0.5,
              my = Math.tan(a) * tief * 0.5;
            for (const q of [-1, 1])
              pfeil(
                c,
                mx,
                cy + q * my,
                mx + Math.sin(a) * n * 0.9,
                cy + q * (my + Math.cos(a) * n),
                TISCH.weiss,
                3,
              );
            schreib(c, 'Schlag', Math.max(8, rueck - b * 0.16), cy - 10, { farbe: TISCH.kreide, g: 13 });
            schreib(
              c,
              'Seitendruck',
              Math.min(b - 82, mx + Math.sin(a) * n + 8),
              Math.max(16, cy - my - Math.cos(a) * n + 2),
              { farbe: TISCH.weiss, g: 13, fett: 600 },
            );
          }}
        />
      </div>
      <p>
        {kaputt
          ? 'Die Spitze ist weg.'
          : gefahr > 0.05
            ? `Zu schlank für ${KLINGEN[beil.stoff].name}: Die Spitze gibt bald nach.`
            : gefahr > 0.004
              ? 'An der Grenze. Hundert Schläge hält das kaum.'
              : beil.winkel > grenze + 14
                ? 'Die Schneide hält sicher. Sie könnte schlanker sein.'
                : 'Die Schneide hält und dringt gut ein.'}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- Bühne

/** Einheiten je Meter */
const F = 4;
/** Richtung, aus der man den Stamm trifft, von der Kamera nach rechts gedreht */
const FRONT = 0.62;
const UNTEN = -0.5,
  OBEN = 1.35,
  ARM = 0.62;
const S1 = NT + 1;

/** Netz der halben Stammlänge; `holz` zeigt die frische Fläche, sonst Rinde */
function halbstamm(oben: boolean): { geo: Geo; reihen: { y: number; j: number }[] } {
  const reihen: { y: number; j: number }[] = [];
  const m = Math.floor(NY / 2);
  if (!oben) for (let q = 0; q < 10; q++) reihen.push({ y: q / 10, j: -1 });
  for (let j = oben ? m : 0; j <= (oben ? NY - 1 : m); j++) reihen.push({ y: 0, j });
  if (oben) for (let q = 1; q <= 12; q++) reihen.push({ y: q / 12, j: -1 });
  const n = reihen.length,
    geo = new THREE.BufferGeometry(),
    idx: number[] = [];
  for (let k = 0; k < n - 1; k++)
    for (let i = 0; i < NT; i++) {
      const a = k * S1 + i,
        b = a + 1,
        c = a + S1 + 1,
        d = a + S1;
      idx.push(a, b, c, a, c, d);
    }
  const deckel = n * S1,
    rand = (oben ? 0 : n - 1) * S1;
  for (let i = 0; i < NT; i++)
    idx.push(deckel, ...(oben ? [rand + i + 1, rand + i] : [rand + i, rand + i + 1]));
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n * S1 + 1) * 3), 3));
  geo.setAttribute('aTex', new THREE.BufferAttribute(new Float32Array((n * S1 + 1) * 4), 4));
  return { geo, reihen };
}

function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [0.1, 0.34, 1],
    ziel: [0.42, 0.02, 0.3],
    rahmen: [2.7, 2.05],
    boden: UNTEN * F - 0.16,
    neigung: [0.5, 1.5],
    licht: [-1.6, 3.4, 3.2],
    belichtung: 1.2,
  }) as Bank;
  const z = zufall(77);
  // Waldboden
  const f = new Bau();
  f.nimm(
    zyl(3.05, 3.2, 0.2, 64, 0.06),
    neuerStoff('erde', { farbe: '#6d5a40', farbe2: '#43372a', skala: 1.6 }),
    [0, UNTEN * F - 0.1, 0],
  );
  for (let i = 0; i < 90; i++) {
    const a = z() * 6.283,
      q = 0.55 + z() * 2.35;
    f.nimm(
      kasten(0.1 + z() * 0.09, 0.008, 0.06 + z() * 0.04, 0.003),
      stoff('glatt', { farbe: ['#8a6a3c', '#6b4d2c', '#9c8148', '#5a4a30'][i % 4]!, rau: 0.9 }),
      [Math.cos(a) * q, UNTEN * F + 0.012, Math.sin(a) * q],
      [z() * 16 - 8, z() * 360, z() * 16 - 8],
    );
  }
  b.gruppe.add(f.fertig());
  const halme: V3[] = Array.from({ length: 150 }, () => {
    const a = z() * 6.283,
      q = 1.0 + z() * 1.9;
    return [Math.cos(a) * q, UNTEN * F - 0.01, Math.sin(a) * q];
  });
  b.gruppe.add(gras(halme, 0.3, '#40542a', '#8a9a4c', { halme: 6, breite: 0.035, seed: 9 }));

  // Stamm: Rinde und Holz als zwei Netze mit derselben Form, je eine untere und obere Hälfte
  const rinde = neuerStoff('rinde', { skala: 0.8 }),
    holz = neuerStoff('holz', { farbe: '#dcb887', farbe2: '#b68a57', skala: 0.7, rau: 0.72 });
  rinde.side = THREE.DoubleSide;
  holz.flatShading = true;
  const fuss = new THREE.Group(),
    halter = new THREE.Group(),
    kopf = new THREE.Group();
  halter.add(kopf);
  b.gruppe.add(fuss, halter);
  const teile = [false, true].map((oben) => {
    const r = halbstamm(oben),
      h = halbstamm(oben);
    const mr = new THREE.Mesh(r.geo, rinde),
      mh = new THREE.Mesh(h.geo, holz);
    for (const m of [mr, mh]) {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      (oben ? kopf : fuss).add(m);
    }
    return { oben, r, h };
  });
  let v: Versuch | null = null,
    st: Stamm | null = null;
  const furchen = Array.from(
    { length: NT },
    (_, i) => 0.5 + 0.5 * Math.sin(i * 1.9 + Math.sin(i * 0.7) * 2.2),
  );
  const forme = (alles: boolean): void => {
    if (!st) return;
    const R = st.R;
    for (const { oben, r, h } of teile) {
      for (const [q, istHolz] of [
        [r, false],
        [h, true],
      ] as const) {
        const p = q.geo.getAttribute('position') as THREE.BufferAttribute,
          t = q.geo.getAttribute('aTex') as THREE.BufferAttribute;
        q.reihen.forEach((zeile, k) => {
          if (!alles && zeile.j < 0) return;
          const y =
            zeile.j >= 0
              ? st!.hoehe(zeile.j)
              : oben
                ? st!.H + (OBEN - st!.H) * zeile.y
                : UNTEN + (-st!.H - UNTEN) * zeile.y;
          const weit = zeile.j < 0 && !oben ? 1 + 0.42 * (1 - zeile.y) ** 4 : 1;
          for (let i = 0; i <= NT; i++) {
            const c = i % NT,
              a = (c / NT) * Math.PI * 2,
              tief = zeile.j >= 0 ? st!.r[zeile.j * NT + c]! : R,
              frisch = tief < R - 0.0012;
            const rr = istHolz
              ? frisch
                ? tief
                : R * weit - 0.006
              : frisch
                ? tief - 0.004
                : R * weit + furchen[c]! * 0.0022 + Math.sin(y * 34 + c * 0.8) * 0.0007;
            const o = k * S1 + i;
            p.setXYZ(o, Math.sin(a) * rr * F, y * F, Math.cos(a) * rr * F);
            t.setXYZW(o, Math.sin(a) * rr * F, y * F, Math.cos(a) * rr * F, 0);
          }
        });
        const mitte = q.reihen.length * S1;
        p.setXYZ(mitte, 0, oben ? 0.02 : 0.05, 0);
        t.setXYZW(mitte, 0, 0, 0, 0);
        p.needsUpdate = t.needsUpdate = true;
        q.geo.computeVertexNormals();
      }
    }
  };

  // Späne
  const N = 260,
    spanGeo = tex(new THREE.BoxGeometry(0.16, 0.022, 0.1, 3, 1, 1).toNonIndexed(), 'x');
  {
    const p = spanGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - p.getX(i) ** 2 * 3.2);
    spanGeo.computeVertexNormals();
  }
  const spaene = new THREE.InstancedMesh(spanGeo, holz, N);
  spaene.castShadow = true;
  spaene.receiveShadow = true;
  spaene.frustumCulled = false;
  const sp = Array.from({ length: N }, () => ({
    p: new THREE.Vector3(0, -99, 0),
    v: new THREE.Vector3(),
    q: new THREE.Euler(),
    w: new THREE.Vector3(),
    g: 0,
    liegt: true,
  }));
  let naechster = 0;
  const o = new THREE.Object3D();
  const legeSpan = (i: number): void => {
    const q = sp[i]!;
    o.position.copy(q.p);
    o.rotation.copy(q.q);
    o.scale.setScalar(q.g || 0.0001);
    o.updateMatrix();
    spaene.setMatrixAt(i, o.matrix);
  };
  for (let i = 0; i < N; i++) legeSpan(i);
  b.gruppe.add(spaene);

  // Beil: X läuft vom Drehpunkt zum Kopf, Y zeigt zur Schneide
  const axt = new THREE.Group();
  b.gruppe.add(axt);
  let kante = 0.09,
    reichweite = ARM + 0.3;
  let zuletzt = '';
  b.beil = (x, kaputt) => {
    const key = JSON.stringify([x, kaputt]);
    if (key === zuletzt) return;
    zuletzt = key;
    axt.traverse((m) => (m as THREE.Mesh).geometry?.dispose());
    axt.clear();
    const { gruppe, e } = beilNetz(x, kaputt);
    kante = e;
    reichweite = ARM + x.stiel;
    axt.add(gruppe);
    u.anstoss();
  };

  let dreh = FRONT,
    soll = FRONT,
    phase = -1,
    schnell = false,
    getroffen = false,
    faellt = 0,
    tempo = 0,
    alpha = FRONT,
    hoch = 0.02,
    neig = 0.5,
    radius = 0.075,
    wackeln = 0;
  const X = new THREE.Vector3(),
    Y = new THREE.Vector3(),
    Z = new THREE.Vector3(),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    P = new THREE.Vector3(),
    ACHSE = new THREE.Vector3(0, 0, 1);
  /** `auf`: 1 = Ruhelage, in der man das Beil von der Seite sieht */
  const stelleAxt = (phi: number, ab: number, auf: number): void => {
    const kipp = neig + (1.02 - neig) * auf;
    const er = P.set(Math.sin(alpha), 0, Math.cos(alpha));
    X.set(-Math.cos(alpha), 0, Math.sin(alpha));
    Y.set(-er.x, 0, -er.z)
      .multiplyScalar(Math.cos(kipp))
      .add(Z.set(0, -Math.sin(kipp), 0))
      .normalize();
    Z.crossVectors(X, Y);
    M.makeBasis(X, Y, Z);
    axt.quaternion.setFromRotationMatrix(M).multiply(Q.setFromAxisAngle(ACHSE, -phi));
    axt.position
      .set(er.x * (radius + ab) * F, hoch * F, er.z * (radius + ab) * F)
      .addScaledVector(X, -reichweite * F)
      .addScaledVector(Y, -kante * F);
  };
  b.neu = (x, sofort) => {
    v = x;
    st = x.stamm;
    soll = dreh = FRONT;
    faellt = 0;
    tempo = 0;
    halter.position.set(0, 0, 0);
    halter.rotation.set(0, 0, 0);
    radius = st.R;
    hoch = 0.012;
    if (!sofort)
      for (let i = 0; i < N; i++) {
        if (z() > 0.45) continue;
        sp[i]!.g = 0;
        legeSpan(i);
      }
    spaene.instanceMatrix.needsUpdate = true;
    phase = -1;
    forme(true);
    b.fertig?.();
    u.anstoss();
  };
  b.hole = (sch) => {
    phase = 0;
    schnell = sch;
    getroffen = false;
    u.anstoss();
  };
  const wirf = (t: Schlagbild): void => {
    const er = new THREE.Vector3(Math.sin(alpha), 0, Math.cos(alpha)),
      n = t.cm3 > 0.3 ? 2 + (t.cm3 > 12 ? 1 : 0) : 0;
    for (let i = 0; i < n; i++) {
      const q = sp[(naechster = (naechster + 1) % N)]!;
      q.p.set(er.x * t.r * F, t.y * F, er.z * t.r * F);
      const quer = (z() - 0.5) * 2.2;
      q.v.set(
        er.x * (1.3 + z() * 2) + Math.cos(alpha) * quer,
        1 + z() * 3.4,
        er.z * (1.3 + z() * 2) - Math.sin(alpha) * quer,
      );
      q.q.set(z() * 6, z() * 6, z() * 6);
      q.w.set(z() * 14 - 7, z() * 14 - 7, z() * 14 - 7);
      q.g = Math.cbrt(Math.max(0.6, t.cm3) / n) * (0.42 + z() * 0.3);
      q.liegt = false;
    }
  };
  b.bewege = (dt) => {
    let wach = false;
    if (v) soll = FRONT - v.front;
    dreh = daempfe(dreh, soll, 4, dt);
    if (Math.abs(dreh - soll) > 0.002) wach = true;
    fuss.rotation.y = kopf.rotation.y = dreh;
    // Schwung: ausholen, zuschlagen, stecken, zurück
    const T = schnell ? 0.34 : u.ruhig ? 0.5 : 1.05;
    let phi = 0.36,
      ab = 0.05,
      auf = 1;
    if (phase >= 0) {
      wach = true;
      phase += dt / T;
      const p = phase;
      if (p < 0.5) phi = 0.36 + sanft(p / 0.5) * (schnell ? 0.55 : 1.05);
      else if (p < 0.66) phi = (schnell ? 0.91 : 1.41) * (1 - ((p - 0.5) / 0.16) ** 2);
      else phi = p < 0.8 ? 0 : 0.36 * sanft((p - 0.8) / 0.2);
      ab = p < 0.5 ? 0.05 * (1 - p) : p < 0.8 ? -0.004 : 0.05 * sanft((p - 0.8) / 0.2);
      auf = p < 0.4 ? 1 - sanft(p / 0.4) : p < 0.84 ? 0 : sanft((p - 0.84) / 0.16);
      if (schnell) auf *= 0.4;
      if (p >= 0.66 && !getroffen) {
        getroffen = true;
        const t = b.treffe?.() ?? [],
          l = t.at(-1);
        if (l) {
          radius = l.daneben ? st!.R : l.r;
          hoch = klemme(l.y, -st!.H, st!.H);
          alpha = FRONT + klemme(((l.t + dreh - FRONT + Math.PI * 9) % (Math.PI * 2)) - Math.PI, -0.5, 0.5);
          neig = l.y > 0.004 ? 0.72 : 0.2;
          klang('dumpf');
          wackeln = 1;
          t.forEach(wirf);
          forme(false);
        }
      }
      if (phase >= 1) {
        phase = -1;
        b.fertig?.();
      }
    }
    stelleAxt(phi, ab, auf);
    axt.visible = !faellt;
    wackeln = daempfe(wackeln, 0, 9, dt);
    if (wackeln > 0.02) wach = true;
    // Fallen
    if (st?.gefallen && !faellt) faellt = 0.012;
    if (faellt && faellt < 1.6) {
      tempo += Math.sin(faellt + 0.05) * 5.2 * dt;
      faellt = Math.min(1.6, faellt + tempo * dt);
      if (faellt >= 1.6) klang('dumpf');
      wach = true;
    }
    const ab2 = sanft(klemme((faellt - 0.9) / 0.7));
    halter.rotation.z = faellt + wackeln * 0.006;
    halter.position.set(-ab2 * 0.5, ab2 * (UNTEN + (st?.R ?? 0.07)) * F, 0);
    // Späne fliegen
    for (let i = 0; i < N; i++) {
      const q = sp[i]!;
      if (q.liegt) continue;
      wach = true;
      q.v.y -= 9.8 * F * 0.42 * dt;
      q.p.addScaledVector(q.v, dt);
      q.q.x += q.w.x * dt;
      q.q.y += q.w.y * dt;
      q.q.z += q.w.z * dt;
      const grund = UNTEN * F + 0.03 + (i % 5) * 0.012;
      if (q.p.y < grund) {
        q.p.y = grund;
        q.q.set((z() - 0.5) * 0.5, q.q.y, (z() - 0.5) * 0.5);
        q.liegt = true;
      }
      legeSpan(i);
      spaene.instanceMatrix.needsUpdate = true;
    }
    return wach;
  };
  return b;
}

/** Klinge als Körper: Umriss in X, Keil in Z, Schneide bei y = laenge */
function klingenform(w: Beil, kaputt: boolean): Geo {
  const st = KLINGEN[w.stoff].stein,
    a = Math.tan((w.winkel / 2) * (Math.PI / 180));
  const [L, dick, vorn, hinten] = {
    feuerstein: [0.15, 0.015, 0.029, 0.017],
    basalt: [0.145, 0.018, 0.028, 0.016],
    jadeit: [0.16, 0.012, 0.03, 0.01],
    kupfer: [0.1, 0.005, 0.029, 0.018],
    bronze: [0.14, 0.0085, 0.032, 0.013],
    stahl: [0.13, 0.014, 0.036, 0.026],
  }[w.stoff] as [number, number, number, number];
  const M = 30,
    U = 36,
    pos: number[] = [],
    idx: number[] = [];
  const rau = (x: number, y: number): number =>
    Math.sin(x * 310 + y * 190) * Math.sin(y * 260 - x * 120 + 1.3);
  for (let j = 0; j <= M; j++) {
    const t = j / M,
      y = L * (t - 1),
      abst = L * (1 - t);
    const breit = hinten + (vorn - hinten) * (st ? t ** 0.8 : t ** 1.6);
    const zu = st ? Math.min(1, 0.35 + 5 * t) : 1;
    let halb = Math.min(dick * zu, a * abst + 0.0004);
    halb = Math.min(halb, dick * zu * (1 - Math.exp(-abst / 0.004)) + 0.0004);
    for (let i = 0; i < U; i++) {
      const q = (i / U) * Math.PI * 2,
        cx = Math.cos(q),
        sx = Math.sin(q);
      const x = breit * Math.sign(cx) * Math.abs(cx) ** (st ? 0.85 : 0.55);
      const n = Math.min(1, abst / 0.03);
      let zz = halb * Math.sign(sx) * Math.abs(sx) ** (st ? 0.9 : 0.4 + 0.3 * (1 - n));
      let yy = y - (x / vorn) ** 2 * (w.stoff === 'kupfer' || w.stoff === 'bronze' ? 0.012 : 0.006) * t;
      if (st && !w.geschliffen) {
        zz *= 1 + 0.2 * rau(x, y) + 0.12 * rau(y * 0.6, x * 1.9);
        yy += abst < 0.01 ? 0.0022 * Math.sin(x * 520) : 0;
      }
      if (kaputt) {
        const g = Math.exp(-(((x - 0.008) / 0.011) ** 2)) * (st ? 0.017 : 0.004);
        if (abst < 0.03) yy -= g * (1 - abst / 0.03);
        if (!st && abst < 0.012) zz += Math.exp(-(((x - 0.008) / 0.012) ** 2)) * 0.006 * (1 - abst / 0.012);
      }
      pos.push(x * F, yy * F, zz * F);
    }
  }
  for (let j = 0; j < M; j++)
    for (let i = 0; i < U; i++) {
      const p = j * U + i,
        q = j * U + ((i + 1) % U);
      idx.push(p, p + U, q, q, p + U, q + U);
    }
  const m = pos.length / 3;
  pos.push(0, -L * F, 0);
  for (let i = 0; i < U; i++) idx.push(m, i, (i + 1) % U);
  let g: Geo = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (st && !w.geschliffen) g = g.toNonIndexed();
  g.computeVertexNormals();
  return tex(g, 'y');
}

function beilNetz(w: Beil, kaputt: boolean): { gruppe: THREE.Group; e: number } {
  const g = new THREE.Group(),
    f = new Bau(),
    h = ARM + w.stiel,
    st = KLINGEN[w.stoff].stein,
    ohne = w.stiel < 0.05;
  const material = {
    feuerstein: () => stoff('glatt', { farbe: '#7a6a55', rau: w.geschliffen ? 0.32 : 0.42, skala: 1 }),
    basalt: () =>
      stoff('stein', {
        farbe: '#4b5155',
        farbe2: '#61686b',
        rau: w.geschliffen ? 0.42 : 0.8,
        skala: 2.2,
        relief: w.geschliffen ? 0.1 : 0.6,
      }),
    jadeit: () => stoff('stein', { farbe: '#5f8468', farbe2: '#41634d', rau: 0.2, skala: 1.4, relief: 0 }),
    kupfer: () => 'kupfer' as const,
    bronze: () => 'bronzeNeu' as const,
    stahl: () => 'stahl' as const,
  }[w.stoff]();
  const e = ohne ? 0.07 : st ? (w.futter ? 0.118 : 0.088) : w.stoff === 'stahl' ? 0.098 : 0.158;
  f.nimm(klingenform(w, kaputt), material, [h * F, e * F, 0]);
  if (ohne) {
    // Griffwicklung aus Leder um den Nacken
    f.nimm(
      rohr(
        [
          [h * F, (e - 0.125) * F, 0],
          [h * F, (e - 0.07) * F, 0],
        ],
        () => 0.022 * F,
        { seg: 18 },
      ),
      'leder',
    );
  } else {
    const a = ARM * F,
      z = h * F;
    if (st || w.stoff === 'stahl') {
      const keule = st ? 0.031 : 0.017;
      f.nimm(
        rohr(
          [
            [a, 0, 0],
            [a + (z - a) * 0.5, 0.012 * F * (st ? 1 : -1), 0],
            [z - 0.05 * F, 0, 0],
            [z, 0, 0],
            [z + (st ? 0.055 : 0.02) * F, 0, 0],
          ],
          (t) =>
            (0.0145 +
              (t > 0.62 ? sanft((t - 0.62) / 0.24) : 0) * (keule - 0.0145) -
              (t > 0.93 && st ? (t - 0.93) * 0.12 : 0) +
              (t < 0.05 ? 0.004 * (1 - t / 0.05) : 0)) *
            F,
          { seg: 20, stuecke: 40 },
        ),
        stoff('holz', { farbe: '#a97c4e', farbe2: '#6f4b2a' }),
      );
      if (st) {
        if (w.futter)
          f.nimm(
            rohr(
              [
                [z, -0.012 * F, 0],
                [z, 0.03 * F, 0],
                [z, 0.064 * F, 0],
              ],
              (t) => (0.0265 - 0.003 * t) * F,
              { seg: 22 },
            ),
            'horn',
          );
        for (const q of [-1, 1])
          for (let i = 0; i < 4; i++)
            f.nimm(
              strang(
                Array.from(
                  { length: 18 },
                  (_, k) =>
                    [
                      z + q * (0.038 + i * 0.0052) * F,
                      Math.sin((k / 18) * 6.283) * 0.0315 * F,
                      Math.cos((k / 18) * 6.283) * 0.0315 * F,
                    ] as V3,
                ),
                0.0026 * F,
                { zu: true, gang: 0.07 },
              ),
              'seil',
            );
      } else {
        f.nimm(kasten(0.055 * F, 0.05 * F, 0.03 * F, 0.02), 'stahl', [z, 0, 0]);
      }
    } else {
      // Knieholz: Der Ast trägt die flache Klinge in einem Schlitz
      const eibe = stoff('holz', { farbe: '#9c5f35', farbe2: '#6d3d20' });
      f.nimm(
        rohr(
          [
            [a, 0, 0],
            [a + (z - a) * 0.5, -0.008 * F, 0],
            [z - 0.03 * F, 0, 0],
            [z + 0.012 * F, 0.004 * F, 0],
          ],
          (t) => (0.0135 + 0.006 * t) * F,
          { seg: 18, stuecke: 30 },
        ),
        eibe,
      );
      f.nimm(
        rohr(
          [
            [z - 0.012 * F, -0.012 * F, 0],
            [z, 0.03 * F, 0],
            [z, 0.075 * F, 0],
            [z, 0.108 * F, 0],
          ],
          (t) => (0.022 - 0.004 * t) * F,
          { seg: 18 },
        ),
        eibe,
      );
      for (let i = 0; i < 7; i++)
        f.nimm(
          strang(
            Array.from(
              { length: 18 },
              (_, k) =>
                [
                  z + Math.cos((k / 18) * 6.283) * 0.0205 * F,
                  (0.066 + i * 0.0058) * F,
                  Math.sin((k / 18) * 6.283) * 0.0205 * F,
                ] as V3,
            ),
            0.0027 * F,
            { zu: true, gang: 0.08 },
          ),
          'leder',
        );
    }
  }
  g.add(f.fertig());
  return { gruppe: g, e };
}
