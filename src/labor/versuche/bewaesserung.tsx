import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { zufall } from '../../core/zufall.ts';
import { daempfe, klemme } from '../../three/buehne.ts';
import { figur } from '../../three/figuren.ts';
import { Bau, kasten, kugel, zyl, type V3 } from '../../three/kit.ts';
import { gras, palme } from '../../three/landschaft.ts';
import { neuerStoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Kurve } from '../kurven.tsx';
import {
  FELDER,
  LANGSAM,
  MONATE,
  SCHNELL,
  boden,
  gesamt,
  leererPlan,
  rechneJahr,
  tempo,
  type Boden,
  type Jahr,
  type Korn,
  type Plan,
  type Wahl,
} from '../modelle/bewaesserung.ts';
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
import s from './bewaesserung.module.css';

export const text: VersuchsText = {
  aufgaben: {
    plan: 'Verteile das Wasser so, dass jedes der sechs Felder mindestens drei Viertel trägt.',
    gefaelle: 'Lass den Kanal einmal brechen. Finde dann das steilste Gefälle, das noch hält.',
    salz: 'Halte die Felder dreißig Jahre lang fruchtbar.',
  },
  erklaerung: [
    'Euphrat und Tigris führen im Frühjahr Hochwasser, wenn das Korn schon reift, und wenig im Herbst, wenn gesät wird. Wer hier ernten will, muss Wasser zur richtigen Zeit an die richtige Stelle bringen.',
    'Das Feld am Anfang des Kanals nimmt sich zuerst. Stehen alle Schleusen offen, bleibt für die Letzten nichts. Erst eine Reihenfolge macht alle satt. Solche Absprachen gehören zu den ältesten Regeln, die Menschen aufgeschrieben haben.',
    'Ein Kanal muss sanft fallen. Fließt er zu langsam, sinkt der Schlamm ab und verstopft ihn. Fließt er zu schnell, reißt er seine Ufer fort.',
    'Mit dem Wasser kommt Salz. Die Pflanzen trinken, die Sonne verdunstet den Rest, das Salz bleibt. Steigt das Grundwasser, zieht es noch mehr nach oben. Heraus kommt es nur, wenn man es ausspült und das Wasser ablaufen kann, oder wenn das Feld ruht und tief austrocknet. Gerste erträgt mehr Salz als Weizen.',
  ],
  vereinfacht:
    'Sechs gleiche Felder, sieben Monate, runde Zahlen. Das Salz sammelt sich hier in Jahrzehnten, in Mesopotamien dauerte es wohl Jahrhunderte. Wie stark Versalzung dort zum Niedergang beitrug, ist umstritten: Jacobsen und Adams hielten sie für entscheidend, Powell widersprach.',
  quellen: ['oates-1972', 'jacobsen-1958', 'artzy-1988', 'powell-1985', 'maas-1977'],
};

interface Bank extends Werkbank {
  spiele(j: Jahr, w: Wahl, schnell: boolean): void;
  stelle(w: Wahl, b: Boden): void;
  melde: ((m: number | null) => void) | null;
}
const START: Plan = leererPlan(true);
const vergleiche = (a: number): string =>
  a > 0.9 ? 'voll' : a > 0.74 ? 'gut' : a > 0.4 ? 'mager' : a > 0.05 ? 'kümmerlich' : 'nichts';

export default function Bewaesserung() {
  const { loese } = useLabor();
  const r = useProgramm<Bank>(baue);
  const [plan, setPlan] = useState<Plan>(START);
  const [korn, setKorn] = useState<Korn>('weizen');
  const [gefaelle, setGefaelle] = useState(20);
  const [draenage, setDraenage] = useState(false);
  const [brache, setBrache] = useState(false);
  const [b, setB] = useState<Boden>(boden);
  const [letztes, setLetztes] = useState<Jahr | null>(null);
  const [ernten, setErnten] = useState<number[]>([]);
  const [monat, setMonat] = useState<number | null>(null);
  const [lauf, setLauf] = useState(0);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Jede Zeile ist ein Feld, jede Spalte ein Monat. Ein dunkles Kästchen heißt: Die Schleuse steht offen. Zu Beginn stehen alle offen. Lass ein Jahr laufen und sieh, wer leer ausgeht.',
  });
  const gebrochen = useRef(false);
  const wahl = useMemo<Wahl>(
    () => ({ plan, korn, gefaelle, draenage, brache }),
    [plan, korn, gefaelle, draenage, brache],
  );
  const beschaeftigt = monat !== null || lauf > 0;
  useEffect(() => r.p.current?.stelle(wahl, b), [wahl, b, r.da, r.p]);

  const werte = (j: Jahr): void => {
    const e = j.ertrag,
      schwach = e.map((x, i) => [x, i] as const).filter(([x, i]) => x < 0.75 && !j.ruht[i]);
    if (j.bruch) {
      gebrochen.current = true;
      klang('bruch');
      return setBefund({
        text: `Im Hochwasser ist der Kanal gebrochen. Das Wasser floss mit ${zahl(tempo(gefaelle), 2)} Metern je Sekunde und riss das Ufer fort. Das erste Feld steht unter Wasser, die anderen bekamen danach nichts mehr.`,
        art: 'schlecht',
      });
    }
    if (gebrochen.current && gefaelle >= 33) loese('gefaelle');
    if (!schwach.length && !brache) {
      loese('plan');
      klang('gelungen');
      return setBefund({
        text: 'Alle Felder tragen gut. Weil sie sich abwechseln, reicht dasselbe Wasser für jeden.',
        art: 'gut',
      });
    }
    const v = tempo(gefaelle);
    setBefund({
      text: `${schwach.length ? `Zu wenig auf Feld ${schwach.map(([, i]) => i + 1).join(', ')}. ` : ''}${v < LANGSAM ? 'Der Kanal fließt zu langsam und verschlammt.' : schwach.length ? 'Wasser fehlt vor allem im Herbst, wenn das Korn keimt, und im März, wenn es schießt. Schließe Schleusen, wo der Boden noch feucht ist.' + (gefaelle < 27 && schwach.length < 4 ? ' Mit etwas mehr Gefälle führt der Kanal auch mehr Wasser.' : '') : 'Die übrigen ruhen.'}`,
      art: schwach.length ? 'schlecht' : 'gut',
    });
  };
  const einJahr = (): void => {
    const j = rechneJahr(b, wahl),
      p = r.p.current;
    const ende = (): void => {
      setMonat(null);
      setLetztes(j);
      setB(j.boden);
      setErnten((e) => [...e, gesamt(j.ertrag)]);
      werte(j);
    };
    if (!p) return ende();
    setMonat(0);
    p.melde = (m) => (m === null ? ende() : setMonat(m));
    p.spiele(j, wahl, false);
  };
  useEffect(() => {
    if (!lauf) return;
    const t = setTimeout(() => {
      const j = rechneJahr(b, wahl);
      r.p.current?.spiele(j, wahl, true);
      setB(j.boden);
      setLetztes(j);
      const e = [...ernten, gesamt(j.ertrag)];
      setErnten(e);
      if (lauf > 1) return setLauf(lauf - 1);
      setLauf(0);
      const zuletzt = e.slice(-4).reduce((x, y) => x + y, 0) / 4,
        salzig = Math.max(...j.boden.salz);
      if (e.length >= 30 && zuletzt >= 0.6) {
        loese('salz');
        klang('gelungen');
      }
      setBefund(
        zuletzt >= 0.6
          ? {
              text: `Nach ${zahl(e.length)} Jahren tragen die Felder noch ${zahl(Math.round(zuletzt * 100))} Prozent. ${draenage ? 'Das Salz läuft mit dem Sickerwasser ab.' : ''}`,
              art: 'gut',
            }
          : {
              text: `Nach ${zahl(e.length)} Jahren sind es nur noch ${zahl(Math.round(zuletzt * 100))} Prozent. ${salzig > 8 ? 'Weiße Krusten liegen auf dem Boden. Es fehlt ein Weg, auf dem das Salz wieder hinausfindet.' : 'Prüfe Wasserplan und Gefälle.'}`,
              art: 'schlecht',
            },
      );
    }, 170);
    return () => clearTimeout(t);
  });
  const neu = (): void => {
    setB(boden());
    setErnten([]);
    setLetztes(null);
    setBefund({ text: 'Frisches Land, noch ohne Salz.' });
  };
  const schalte = (f: number, m: number): void =>
    setPlan(plan.map((z, i) => (i === f ? z.map((w, k) => (k === m ? !w : w)) : z)));
  const v = tempo(gefaelle);
  return (
    <>
      <Tisch>
        <Leinwand r={r} label={`Bewässerungsanlage: Fluss, Kanal und sechs Felder. Jahr ${b.jahr}.`} />
      </Tisch>
      <Griffe>
        <Knopf art="haupt" disabled={beschaeftigt} onClick={einJahr}>
          {monat !== null ? MONATE[monat] : 'Ein Jahr'}
        </Knopf>
        <Knopf disabled={beschaeftigt} onClick={() => setLauf(30)}>
          {lauf ? `Jahr ${b.jahr}` : 'Dreißig Jahre'}
        </Knopf>
        <Regler
          label="Gefälle des Kanals"
          wert={gefaelle}
          min={4}
          max={60}
          text={`${gefaelle} cm je km`}
          disabled={beschaeftigt}
          onWert={setGefaelle}
        />
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Wasserplan">
          <div className={s.rolle}>
            <table className={s.plan}>
              <thead>
                <tr>
                  <th scope="col">Feld</th>
                  {MONATE.map((m, i) => (
                    <th key={m} scope="col" data-jetzt={monat === i || undefined}>
                      {m}
                    </th>
                  ))}
                  <th scope="col">Ernte</th>
                </tr>
              </thead>
              <tbody>
                {plan.map((z, f) => (
                  <tr key={f}>
                    <th scope="row">{f + 1}</th>
                    {z.map((an, m) => (
                      <td key={m}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={an}
                          aria-label={`Feld ${f + 1}, ${MONATE[m]}`}
                          disabled={beschaeftigt}
                          onClick={() => schalte(f, m)}
                        />
                      </td>
                    ))}
                    <td className={s.ernte}>
                      {letztes ? (
                        letztes.ruht[f] ? (
                          'ruht'
                        ) : (
                          <>
                            <strong>{zahl(Math.round(letztes.ertrag[f]! * 100))}</strong> %
                          </>
                        )
                      ) : (
                        '–'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={s.knoepfe}>
            <Knopf klein disabled={beschaeftigt} onClick={() => setPlan(leererPlan(true))}>
              Alle öffnen
            </Knopf>
            <Knopf klein disabled={beschaeftigt} onClick={() => setPlan(leererPlan())}>
              Alle schließen
            </Knopf>
          </div>
        </Gruppe>
        <Gruppe titel="Bewirtschaftung">
          <Segmente
            label="Korn"
            wert={korn}
            optionen={[
              { wert: 'weizen', name: 'Weizen' },
              { wert: 'gerste', name: 'Gerste' },
            ]}
            onWahl={setKorn}
          />
          <Schalter an={draenage} onWechsel={setDraenage}>
            Entwässerungsgräben
          </Schalter>
          <Schalter an={brache} onWechsel={setBrache}>
            Jedes Feld ruht jedes zweite Jahr
          </Schalter>
        </Gruppe>
        <Messwerte>
          <Messwert
            name="Fließgeschwindigkeit"
            wert={zahl(v, 2)}
            einheit="m/s"
            warnung={v > SCHNELL || v < LANGSAM}
          />
          <Messwert
            name="Kanal verschlammt"
            wert={zahl(Math.round(b.schlamm * 100))}
            einheit="%"
            anteil={b.schlamm}
            warnung={b.schlamm > 0.2}
          />
          <Messwert
            name="Salz im Boden"
            wert={zahl(b.salz.reduce((a, x) => a + x, 0) / FELDER, 1)}
            einheit="dS/m"
            anteil={b.salz.reduce((a, x) => a + x, 0) / FELDER / 20}
            warnung={Math.max(...b.salz) > 6}
          />
          <Messwert name="Letzte Ernte" wert={ernten.length ? vergleiche(ernten.at(-1)!) : '–'} />
        </Messwerte>
        {ernten.length > 1 && (
          <Kurve
            label="Ernte über die Jahre"
            reihen={[{ p: ernten.map((e, i): [number, number] => [i + 1, e * 100]) }]}
            x={[1, Math.max(30, ernten.length)]}
            y={[0, 105]}
            xName="Jahr"
            yName="Ernte in Prozent"
            xMarken={[
              [1, '1'],
              [10, '10'],
              [20, '20'],
              [30, '30'],
            ]}
            yMarken={[
              [0, '0'],
              [50, '50'],
              [100, '100'],
            ]}
          />
        )}
        <Knopf icon="neustart" disabled={beschaeftigt} onClick={neu}>
          Frisches Land
        </Knopf>
      </Steuerung>
    </>
  );
}

// ---------------------------------------------------------------- Landschaft

const FB = 0.86,
  FT = 1.7,
  SCHRITT = 0.98,
  X0 = -2.05,
  FZ = 0.52,
  KZ = -0.72;
const fx = (i: number): number => X0 + i * SCHRITT;

function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [0.12, 0.72, 1],
    ziel: [0.12, -0.12, 0.16],
    rahmen: [3.55, 1.72],
    boden: -0.92,
    neigung: [0.35, 1.45],
    licht: [-2.6, 3.2, 1.8],
    belichtung: 1.2,
  }) as Bank;
  const f = new Bau();
  const lehm = neuerStoff('erde', { farbe: '#a58460', farbe2: '#86673f', skala: 1.1 }),
    tiefe = neuerStoff('erde', { farbe: '#7f6244', farbe2: '#5f472f', skala: 0.8 });
  const wasser = neuerStoff('wasser', {
    farbe: '#5f7f7a',
    farbe2: '#41605e',
    rau: 0.1,
    relief: 0.9,
    skala: 2.4,
  });
  // Geländeblock mit Schnitt an der Vorderseite
  f.nimm(kasten(5.96, 0.72, 0.56, 0.01), tiefe, [0.4, -0.42, -1.33]);
  f.nimm(kasten(5.96, 0.72, 2.26, 0.01), tiefe, [0.4, -0.42, 0.42]);
  f.nimm(kasten(5.96, 0.5, 0.36, 0.01), tiefe, [0.4, -0.53, KZ - 0.18]);
  f.nimm(kasten(5.96, 0.06, 0.56, 0.02), lehm, [0.4, -0.05, -1.33]);
  f.nimm(kasten(5.96, 0.06, 0.12, 0.02), lehm, [0.4, -0.05, -0.65]);
  f.nimm(kasten(5.96, 0.06, 0.14, 0.02), lehm, [0.4, -0.05, FZ + FT / 2 + 0.07]);
  for (let i = 0; i <= FELDER; i++)
    f.nimm(kasten(SCHRITT - FB, 0.075, FT, 0.02, 'z'), lehm, [fx(i) - SCHRITT / 2, -0.045, FZ]);
  f.nimm(kasten(0.12, 0.72, 3.16, 0.01), tiefe, [-3.52, -0.42, -0.03]);
  f.nimm(kasten(0.12, 0.06, 3.16, 0.02), lehm, [-3.52, -0.05, -0.03]);
  f.nimm(kasten(1.2, 0.36, 3.16, 0.01), tiefe, [-3.0, -0.6, -0.03]);
  // Siedlung hinter dem Kanal
  const putz = neuerStoff('lehm', { farbe: '#b89a72', farbe2: '#9c7f58' });
  const z = zufall(12);
  for (const [x, zz, bb, hh, tt] of [
    [0.5, -1.36, 0.42, 0.24, 0.3],
    [0.94, -1.4, 0.34, 0.34, 0.32],
    [1.32, -1.33, 0.36, 0.22, 0.28],
    [1.7, -1.42, 0.3, 0.27, 0.26],
    [2.05, -1.34, 0.26, 0.2, 0.28],
  ] as [number, number, number, number, number][]) {
    f.nimm(kasten(bb, hh, tt, 0.018, 'y'), putz, [x, hh / 2 - 0.02, zz]);
    f.nimm(kasten(bb + 0.02, 0.022, tt + 0.02, 0.006), 'lehm', [x, hh - 0.005, zz]);
    f.nimm(kasten(0.06, 0.12, 0.012, 0.002), 'schwarz', [x + (z() - 0.5) * bb * 0.4, 0.045, zz + tt / 2]);
    for (let k = 0; k < 4; k++)
      f.nimm(
        zyl(0.008, 0.008, 0.05, 6),
        'holzDunkel',
        [x - bb * 0.36 + k * bb * 0.24, hh - 0.04, zz + tt / 2],
        [90, 0, 0],
      );
  }
  f.nimm(kugel(0.07, [1, 0.9, 1], 14), 'tonHell', [2.32, 0.03, -1.24]);
  f.nimm(kugel(0.055, [1, 0.95, 1], 14), 'tonHell', [2.44, 0.02, -1.3]);
  for (const [x, zz, h] of [
    [-2.3, -1.4, 0.95],
    [-1.92, -1.22, 0.75],
    [-1.5, -1.44, 1.05],
    [-0.75, -1.3, 0.8],
    [-0.2, -1.42, 0.98],
    [2.75, -1.42, 0.9],
    [3.12, -1.2, 0.72],
  ] as V3[])
    palme(f, [x, -0.03, zz], h, Math.round(x * 7 + 40));
  // Schieber: Pfosten an jedem Abzweig
  const pfosten = (x: number): void => {
    for (const q of [-1, 1])
      f.nimm(kasten(0.028, 0.22, 0.05, 0.006, 'y'), 'holzDunkel', [x + q * 0.085, 0.05, -0.62]);
    f.nimm(kasten(0.2, 0.024, 0.04, 0.006), 'holzDunkel', [x, 0.16, -0.62]);
  };
  for (let i = 0; i < FELDER; i++) pfosten(fx(i));
  b.gruppe.add(f.fertig());
  // Menschen am Wasser
  const leute = new Bau();
  figur(leute, [0, 0, 0], 200, { haltung: 'stehen', gewand: 'schurz', gewandfarbe: '#cfc2a4' });
  figur(leute, [7.4, 0, 0.9], 150, { haltung: 'stehen', gewand: 'lang', gewandfarbe: '#8d5f48' });
  figur(leute, [18.6, 0, -3.6], 20, { haltung: 'stehen', gewand: 'schurz', gewandfarbe: '#b9a98a' });
  const lg = leute.fertig();
  lg.scale.setScalar(0.135);
  lg.position.set(-0.55, -0.02, -0.98);
  b.gruppe.add(lg);

  // Fluss und Kanal
  const fluss = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 3.16).rotateX(-Math.PI / 2), wasser);
  fluss.position.set(-2.96, -0.16, -0.03);
  const kanal = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 0.24).rotateX(-Math.PI / 2), wasser);
  kanal.position.set(0.35, -0.12, KZ - 0.18);
  for (const m of [fluss, kanal]) {
    m.receiveShadow = true;
    b.gruppe.add(m);
  }
  // Tropfen auf dem Kanal zeigen, wie schnell das Wasser läuft
  const blatt = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.02, 8).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#d9d2ac', roughness: 0.9 }),
    14,
  );
  b.gruppe.add(blatt);

  // Felder
  interface Feld {
    boden: THREE.MeshStandardMaterial;
    furchen: THREE.Mesh[];
    gruen: THREE.InstancedMesh;
    reif: THREE.InstancedMesh;
    kruste: THREE.MeshStandardMaterial;
    schieber: THREE.Object3D;
    grund: THREE.Mesh;
    wuchs: number;
    nass: number;
    reife: number;
    fluss: number;
    salz: number;
    gw: number;
  }
  const trocken = new THREE.Color('#a07c56'),
    nassF = new THREE.Color('#5e4530');
  const krustenbild = (() => {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 256;
    const c = cv.getContext('2d')!,
      q = zufall(31);
    for (let i = 0; i < 420; i++) {
      const x = q() * 128,
        y = q() * 256,
        rr = 4 + q() * 16,
        g = c.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, `rgba(246,244,236,${0.25 + q() * 0.4})`);
      g.addColorStop(1, 'rgba(246,244,236,0)');
      c.fillStyle = g;
      c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const felder: Feld[] = [];
  for (let i = 0; i < FELDER; i++) {
    const g = new THREE.Group();
    g.position.set(fx(i), 0, FZ);
    const bm = neuerStoff('erde', {
      farbe: '#ffffff',
      farbe2: '#e2d3bd',
      skala: 3.4,
    }) as THREE.MeshStandardMaterial;
    const eb = new Bau();
    eb.nimm(kasten(FB, 0.05, FT, 0.004), bm, [0, -0.075, 0]);
    for (let k = 0; k < 6; k++)
      eb.nimm(kasten(0.085, 0.035, FT - 0.08, 0.014, 'z'), bm, [-FB / 2 + 0.07 + k * 0.144, -0.045, 0.02]);
    g.add(eb.fertig());
    const furchen = Array.from({ length: 5 }, (_, k) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.062, FT - 0.1).rotateX(-Math.PI / 2).translate(0, 0, (FT - 0.1) / 2),
        wasser,
      );
      m.position.set(-FB / 2 + 0.142 + k * 0.144, -0.04, -FT / 2 + 0.05);
      m.scale.z = 0.001;
      g.add(m);
      return m;
    });
    const zuber = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.2).rotateX(-Math.PI / 2), wasser);
    zuber.position.set(0, -0.038, -FT / 2 - 0.02);
    g.add(zuber);
    furchen.push(zuber);
    const orte: V3[] = [],
      q = zufall(50 + i);
    for (let k = 0; k < 6; k++)
      for (let n = 0; n < 24; n++)
        orte.push([
          -FB / 2 + 0.07 + k * 0.144 + (q() - 0.5) * 0.05,
          -0.03,
          -FT / 2 + 0.08 + (n / 23.4) * (FT - 0.14) + (q() - 0.5) * 0.03,
        ]);
    const gruen = gras(orte, 0.34, '#4c6b2c', '#93ab4a', {
      halme: 6,
      breite: 0.05,
      seed: i + 1,
      neigung: 0.35,
    });
    const reif = gras(orte, 0.34, '#8a6a2a', '#e0b957', {
      halme: 6,
      breite: 0.06,
      seed: i + 1,
      neigung: 0.35,
    });
    gruen.castShadow = reif.castShadow = u.stufe === 'hoch';
    g.add(gruen, reif);
    const kruste = new THREE.MeshStandardMaterial({
      map: krustenbild,
      transparent: true,
      opacity: 0,
      roughness: 1,
      depthWrite: false,
    });
    const km = new THREE.Mesh(new THREE.PlaneGeometry(FB, FT).rotateX(-Math.PI / 2), kruste);
    km.position.y = -0.02;
    km.renderOrder = 3;
    g.add(km);
    const sb = new Bau();
    sb.nimm(kasten(0.145, 0.16, 0.016, 0.004, 'y'), 'holzHell');
    sb.nimm(kasten(0.02, 0.12, 0.02, 0.004, 'y'), 'holzHell', [0, 0.12, 0]);
    const schieber = sb.fertig();
    schieber.position.set(fx(i), -0.02, -0.62);
    b.gruppe.add(schieber);
    // Grundwasser im Schnitt
    const grund = new THREE.Mesh(
      new THREE.BoxGeometry(SCHRITT, 0.56, 0.012).translate(0, 0.28, 0),
      new THREE.MeshStandardMaterial({ color: '#4f7480', roughness: 0.35, transparent: true, opacity: 0.8 }),
    );
    grund.position.set(fx(i), -0.77, 1.555);
    b.gruppe.add(g, grund);
    felder.push({
      boden: bm,
      furchen,
      gruen,
      reif,
      kruste,
      schieber,
      grund,
      wuchs: 0,
      nass: 0.2,
      reife: 0,
      fluss: 0,
      salz: 1.5,
      gw: 0.1,
    });
  }
  // Abzugsgraben an der Vorderkante
  const ab = new Bau();
  ab.nimm(kasten(5.9, 0.03, 0.1, 0.004), wasser, [0.4, -0.012, FZ + FT / 2 + 0.08]);
  const graben = ab.fertig();
  graben.visible = false;
  b.gruppe.add(graben);
  const flut = new THREE.Mesh(new THREE.PlaneGeometry(SCHRITT + 0.1, FT + 0.5).rotateX(-Math.PI / 2), wasser);
  flut.position.set(fx(0), 0.02, FZ - 0.2);
  flut.visible = false;
  b.gruppe.add(flut);

  let w: Wahl | null = null,
    bo: Boden = boden(),
    jahr: Jahr | null = null,
    uhr = 0,
    monat = -1,
    fertig = true,
    stand = 0.6;
  const M = 0.95;
  b.stelle = (ww, bb) => {
    w = ww;
    bo = bb;
    graben.visible = ww.draenage;
    kanal.rotation.z = -Math.min(0.02, ww.gefaelle * 0.00032);
    u.anstoss();
  };
  b.spiele = (j, ww, schnell) => {
    jahr = j;
    w = ww;
    monat = -1;
    uhr = 0;
    fertig = schnell;
    flut.visible = false;
    if (schnell) uhr = MONATE.length * M;
    u.anstoss();
  };
  const o = new THREE.Object3D();
  b.bewege = (dt, t) => {
    let mb = jahr && !fertig ? jahr.bilder[Math.min(MONATE.length - 1, Math.floor(uhr / M))]! : null;
    if (jahr && !fertig) {
      uhr += dt;
      const m = Math.floor(uhr / M);
      if (m !== monat && m < MONATE.length) {
        monat = m;
        b.melde?.(m);
        mb = jahr.bilder[m]!;
        if (mb.bruch) flut.visible = true;
        if (mb.gabe.some((g) => g > 0)) klang('tropfen');
      }
      if (uhr > (MONATE.length + 0.9) * M) {
        fertig = true;
        b.melde?.(null);
      }
    }
    const spaet = jahr ? klemme((uhr / M - 5) / 1.8, 0, 1) : 0;
    const phase = (uhr / M) % 1,
      fliesst = mb && uhr < MONATE.length * M;
    stand = daempfe(stand, fliesst ? 0.35 + 0.65 * klemme(mb!.zufluss / 5, 0, 1) : 0.5, 4, dt);
    fluss.position.y = -0.2 + stand * 0.11;
    kanal.position.y = -0.17 + stand * 0.1 - (w ? 0 : 0);
    const v = w ? tempo(w.gefaelle) : 0.5;
    for (let i = 0; i < 14; i++) {
      const p = (((i / 14 + t * v * 0.16) % 1) + 1) % 1;
      o.position.set(
        -2.5 + p * 5.8,
        kanal.position.y + 0.004 - (p - 0.5) * (w ? Math.min(0.02, w.gefaelle * 0.00032) * 5.8 : 0),
        KZ - 0.18 + Math.sin(i * 2.3 + p * 9) * 0.06,
      );
      o.scale.setScalar(stand > 0.1 ? 0.6 + (i % 3) * 0.3 : 0.001);
      o.updateMatrix();
      blatt.setMatrixAt(i, o.matrix);
    }
    blatt.instanceMatrix.needsUpdate = true;
    felder.forEach((F, i) => {
      const g = fliesst ? mb!.gabe[i]! : 0;
      const zu = jahr ? (jahr.ruht[i] ? 0 : fertig || !mb ? jahr.ertrag[i]! : mb.wuchs[i]!) : 0.0;
      F.wuchs = daempfe(F.wuchs, zu, fertig ? 5 : 2.2, dt);
      F.reife = daempfe(F.reife, spaet, 5, dt);
      F.fluss = daempfe(F.fluss, g * (phase < 0.72 ? 1 : 0), 6, dt);
      F.nass = daempfe(F.nass, mb ? mb.feuchte[i]! / 170 : 0.12, 2.5, dt);
      F.salz = daempfe(F.salz, bo.salz[i]!, 4, dt);
      F.gw = daempfe(F.gw, bo.grund[i]!, 4, dt);
      F.furchen.forEach((x, k) => {
        x.visible = F.fluss > 0.04;
        if (k < 5) x.scale.z = Math.max(0.001, Math.min(1, F.fluss * 1.15));
      });
      F.boden.color.copy(trocken).lerp(nassF, klemme(F.nass * 1.25, 0, 1));
      const hoch = Math.max(0.001, F.wuchs);
      F.gruen.scale.y = hoch * (1 - F.reife * 0.999);
      F.reif.scale.y = hoch * Math.max(0.001, F.reife);
      F.gruen.visible = F.reife < 0.98 && hoch > 0.02;
      F.reif.visible = F.reife > 0.02 && hoch > 0.02;
      F.kruste.opacity = klemme((F.salz - 4) / 9, 0, 1) * 0.95;
      F.schieber.position.y = daempfe(
        F.schieber.position.y,
        fliesst && w?.plan[i]![mb!.m] && !jahr!.ruht[i] ? 0.1 : -0.02,
        9,
        dt,
      );
      F.grund.scale.y = 0.08 + F.gw * 0.9;
      b.schild(
        `f${i}`,
        jahr && fertig && !jahr.ruht[i] ? `${Math.round(jahr.ertrag[i]! * 100)} %` : `${i + 1}`,
        [fx(i), 0.0, FZ + FT / 2 + 0.16],
        !!jahr && fertig && jahr.ertrag[i]! >= 0.75,
      );
    });
    if (mb && flut.visible) flut.position.y = 0.02 + Math.sin(t * 2) * 0.004;
    return true;
  };
  return b;
}
