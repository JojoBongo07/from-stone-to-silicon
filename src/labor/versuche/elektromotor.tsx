import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useTaste } from '../../app/umwelt.ts';
import { epochenfarbe } from '../../content/data.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { daempfe } from '../../three/buehne.ts';
import {
  Bau,
  GRAD,
  blatt,
  dreh,
  extr,
  kasten,
  ring,
  rohr,
  rundum,
  zyl,
  type P2,
  type V3,
} from '../../three/kit.ts';
import { Pfeil } from '../../three/pfeil.ts';
import { neuerStoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler, Schalter } from '../../ui/index.tsx';
import { dauerstrom, laufeMotor, moment, motor, type Motor } from '../modelle/elektrisch.ts';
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

export const text: VersuchsText = {
  aufgaben: {
    hand: 'Halte den Läufer durch Umpolen von Hand drei volle Drehungen lang in Gang.',
    wender: 'Setze den Stromwender ein und bring den Motor auf vier Drehungen in der Sekunde.',
    last: 'Bremse den laufenden Motor, bis er mindestens doppelt so viel Strom zieht wie im Leerlauf.',
  },
  erklaerung: [
    'Auf einen Leiter, durch den Strom fließt, wirkt im Magnetfeld eine Kraft, quer zum Strom und quer zum Feld. In der Spule fließt der Strom links nach hinten und rechts nach vorn. Deshalb zeigt die Kraft auf der einen Seite nach oben und auf der anderen nach unten: Die Spule dreht sich.',
    'Steht die Spule senkrecht, ziehen beide Kräfte nur noch auseinander. Ohne Hilfe bleibt sie dort stehen. Kehrt man den Strom genau in diesem Moment um, kehren sich auch die Kräfte um, und es geht weiter.',
    'Der Stromwender erledigt das von selbst. Er besteht aus zwei Halbringen, die mit der Spule laufen und an festen Bürsten schleifen. Nach jeder halben Drehung liegt der andere Halbring an.',
    'Der drehende Motor ist zugleich ein Generator. Seine Gegenspannung hält den Strom klein, solange er frei läuft. Unter Last wird er langsamer, die Gegenspannung sinkt, und er nimmt sich mehr Strom. Blockiert man ihn, wird er heiß.',
  ],
  vereinfacht:
    'Gerechnet wird mit einer einzigen Spule. Echte Motoren haben viele, damit die Kraft nie aussetzt. Handbetrieb und Zeitlupe laufen achtmal langsamer als in Wirklichkeit.',
  quellen: ['laithwaite-1987', 'hughes-1983', 'faraday-1832'],
};

const LANGSAM = 8;
interface Bank extends Werkbank {
  m: Motor;
  lupe: boolean;
  melde: ((m: Motor) => void) | null;
}

export default function Elektromotor() {
  const { loese } = useLabor();
  const r = useProgramm<Bank>(baue);
  const [m, setM] = useState<Motor>(motor);
  const [lupe, setLupe] = useState(false);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Die Spule dreht sich bis zur Senkrechten und bleibt hängen. Pole sie kurz danach um, damit sie weiterläuft.',
  });
  const merk = useRef({ start: 0.4, ansage: 0 });

  const setze = (w: Partial<Motor>): void => {
    const p = r.p.current;
    if (!p) return;
    Object.assign(p.m, w);
    setM({ ...p.m });
    p.u.anstoss();
  };
  useEffect(() => {
    if (r.p.current) r.p.current.lupe = lupe;
  }, [lupe, r.da, r.p]);
  useEffect(() => {
    const p = r.p.current;
    if (!p) return;
    p.melde = (l) => {
      setM({ ...l });
      const k = merk.current;
      const dreh_ = (l.winkel - k.start) / (2 * Math.PI);
      if (!l.wender) {
        const n = Math.floor(Math.abs(dreh_));
        if (n > k.ansage) {
          k.ansage = n;
          setBefund({
            text:
              n >= 3
                ? 'Drei Drehungen am Stück. Genau diese Arbeit übernimmt ein Stromwender.'
                : `${n === 1 ? 'Eine Drehung' : `${n} Drehungen`}. Weiter im Takt.`,
            art: 'gut',
          });
          if (n >= 3) loese('hand');
        }
      } else {
        const hz = Math.abs(l.w) / (2 * Math.PI);
        if (hz >= 4) loese('wender');
        const leer = dauerstrom(l.spannung),
          last = l.last ? dauerstrom(l.spannung, l.last) : 0;
        // Beim Anlaufen fließt immer viel Strom; es zählt, was die Bremse auf Dauer verlangt
        if (last >= leer * 2 && l.mittel >= leer * 2 && hz > 0.3) {
          loese('last');
          setBefund({
            text: `Unter Last fließen ${zahl(last, 1)} Ampere statt ${zahl(leer, 1)}. Der Motor dreht langsamer und holt sich, was er für die Arbeit braucht.`,
            art: 'gut',
          });
        }
        if (l.last > 0 && Math.abs(l.w) < 0.05 && l.mittel > 1)
          setBefund({
            text: 'Blockiert. Jetzt bremst keine Gegenspannung den Strom, die ganze Leistung heizt nur den Draht. Echte Motoren brennen so durch.',
            art: 'schlecht',
          });
      }
    };
    return () => void (p.melde = null);
  }, [r.da, r.p, loese]);

  const polUm = (): void => {
    if (m.wender) return;
    klang('schalter');
    setze({ pol: -(r.p.current?.m.pol ?? m.pol) as 1 | -1 });
  };
  const anschub = (): void => {
    merk.current.start = 0.4;
    merk.current.ansage = 0;
    setze({ winkel: 0.4, w: 0, pol: 1 });
    setBefund({ text: 'Zurück auf Anfang.' });
  };
  useTaste((e) => {
    if (e.key !== ' ' || (e.target as HTMLElement).closest('input,button,a,select,[role=radiogroup]')) return;
    e.preventDefault();
    polUm();
  });
  const hz = Math.abs(m.w) / (2 * Math.PI);
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Elektromotor mit einer Spule zwischen zwei Magneten. ${zahl(hz, 1)} Drehungen in der Sekunde.`}
        />
      </Tisch>
      <Griffe>
        {m.wender ? (
          <Regler
            label="Bremse"
            wert={m.last}
            min={0}
            max={0.24}
            schritt={0.01}
            text={m.last ? `${zahl(m.last * 100, 0)} N·cm` : 'frei'}
            onWert={(last) => setze({ last })}
          />
        ) : (
          <>
            <Knopf art="haupt" onClick={polUm} style={{ minWidth: '9rem', justifyContent: 'center' }}>
              Umpolen
            </Knopf>
            <Knopf icon="neustart" onClick={anschub}>
              Von vorn
            </Knopf>
          </>
        )}
        <Schalter
          an={m.wender}
          onWechsel={(v) => {
            klang('klick');
            merk.current.start = r.p.current?.m.winkel ?? 0;
            merk.current.ansage = 0;
            setze({ wender: v, last: 0, ...(v ? {} : { winkel: 0.4, w: 0, pol: 1 as const }) });
            if (!v) merk.current.start = 0.4;
            setBefund({
              text: v
                ? 'Zwei Halbringe polen jetzt im richtigen Moment um. Erhöhe die Spannung, dann bremse.'
                : 'Ohne Stromwender musst du wieder selbst umpolen.',
            });
          }}
        >
          Stromwender
        </Schalter>
      </Griffe>
      <Steuerung>
        <Messwerte>
          <Messwert name="Drehzahl" wert={zahl(hz, 1)} einheit="je Sekunde" />
          <Messwert
            name="Strom"
            wert={zahl(m.wender ? m.mittel : Math.abs(m.strom), 2)}
            einheit="A"
            anteil={(m.wender ? m.mittel : Math.abs(m.strom)) / 3}
            warnung={m.wender && m.mittel > 1.9}
          />
          {m.wender && <Messwert name="Im Leerlauf" wert={zahl(dauerstrom(m.spannung), 2)} einheit="A" />}
        </Messwerte>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Aufbau">
          <Regler
            label="Spannung"
            wert={m.spannung}
            min={1.5}
            max={6}
            schritt={1.5}
            text={`${zahl(m.spannung, 1)} V, ${Math.round(m.spannung / 1.5)} ${m.spannung > 1.5 ? 'Zellen' : 'Zelle'}`}
            onWert={(spannung) => setze({ spannung })}
          />
          {m.wender && (
            <Schalter an={lupe} onWechsel={setLupe}>
              Zeitlupe
            </Schalter>
          )}
          <p style={{ fontSize: 'var(--g-1)', color: 'var(--fg-2)' }}>
            Weiße Pfeile zeigen die Kraft auf den Draht, farbige die Richtung des Stroms.
          </p>
        </Gruppe>
      </Steuerung>
    </>
  );
}

const R = 0.62,
  L = 1.0;
function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [0.36, 0.36, 1],
    ziel: [0, 0.98, 0.1],
    rahmen: [1.95, 1.3],
    neigung: [0.6, 1.5],
    licht: [-2.2, 3.4, 3],
  }) as Bank;
  b.m = motor();
  b.lupe = false;
  const f = new Bau();
  f.nimm(kasten(3.7, 0.14, 2.5, 0.03), 'holz', [0, 0.07, 0.1]);
  const hell = neuerStoff('metall', { farbe: '#dfe3e0', farbe2: '#c4cac6', p: [0.05, 0, 0, 0], rau: 0.42 }),
    dunkel = neuerStoff('metall', { farbe: '#3c454c', farbe2: '#2a3137', p: [0.05, 0, 0, 0], rau: 0.42 });
  const AY = 1.06,
    RI = 0.74;
  for (const [s, st] of [
    [-1, hell],
    [1, dunkel],
  ] as const) {
    const p: P2[] = [];
    for (let i = 0; i <= 24; i++) {
      const w = (-52 + (i / 24) * 104) * GRAD;
      p.push([s * RI * Math.cos(w), RI * Math.sin(w)]);
    }
    p.push([s * 1.42, 0.64], [s * 1.42, -0.92], [s * RI * Math.cos(52 * GRAD), -0.92]);
    f.nimm(extr(s < 0 ? p.reverse() : p, L * 0.98, { fase: 0.015 }), st, [0, AY, 0]);
  }
  // Lagerböcke
  for (const z of [-0.86, 1.02]) {
    f.nimm(
      extr(
        [
          [-0.2, 0],
          [0.2, 0],
          [0.07, AY - 0.1],
          [0.07, AY - 0.02],
          [-0.07, AY - 0.02],
          [-0.07, AY - 0.1],
        ],
        0.07,
        { fase: 0.01 },
      ),
      'messing',
      [0, 0.14, z],
    );
    f.nimm(zyl(0.085, 0.085, 0.1, 28), 'messing', [0, AY, z], [90, 0, 0]);
  }
  // Bürsten mit Haltern
  for (const s of [-1, 1]) {
    f.nimm(kasten(0.06, AY - 0.12, 0.08, 0.01, 'y'), 'schwarz', [s * 0.42, 0.14 + (AY - 0.12) / 2, 0.78]);
    f.nimm(
      rohr(
        [
          [s * 0.42, AY - 0.02, 0.78],
          [s * 0.3, AY + 0.01, 0.78],
          [s * 0.178, AY, 0.78],
        ],
        0.024,
        { flach: 1.6 },
      ),
      'kupferNeu',
    );
  }
  const kabel = neuerStoff('gewebe', { farbe: '#7a3b30', farbe2: '#5e2b23', skala: 5, relief: 0.4 });
  f.nimm(
    rohr(
      [
        [-0.42, 0.24, 0.84],
        [-0.52, 0.17, 1.02],
        [-0.62, 0.17, 1.12],
        [-0.72, 0.2, 1.12],
      ],
      0.018,
    ),
    kabel,
  );
  f.nimm(
    rohr(
      [
        [0.42, 0.24, 0.84],
        [0.5, 0.17, 1.02],
        [0.3, 0.17, 1.22],
        [0.12, 0.2, 1.12],
      ],
      0.018,
    ),
    kabel,
  );
  b.gruppe.add(f.fertig());
  for (const [t, x, ff, gg] of [
    ['N', -1.18, '#1a1f24', '#dfe3e0'],
    ['S', 1.18, '#e4e8e5', '#3c454c'],
  ] as const) {
    const m = blatt(
      0.3,
      0.3,
      128,
      (c, w) => {
        c.fillStyle = ff;
        c.font = `700 ${w * 0.86}px 'Geologica Variable', sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(t, w / 2, w * 0.54);
      },
      { farbe: gg, rau: 0.5 },
    );
    m.position.set(x, AY + 0.26, L * 0.49 + 0.004);
    m.castShadow = false;
    b.gruppe.add(m);
  }
  // Batterie: Zellen nach Spannung
  const zellen: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const q = new Bau();
    q.nimm(zyl(0.1, 0.1, 0.36, 32), 'kunststoff', [0, 0.18, 0]);
    q.nimm(zyl(0.102, 0.102, 0.1, 32), 'kupferNeu', [0, 0.3, 0]);
    q.nimm(zyl(0.032, 0.032, 0.03, 20), 'stahl', [0, 0.375, 0]);
    const g = q.fertig();
    g.position.set(-0.72 + i * 0.225, 0.14, 1.14);
    b.gruppe.add(g);
    zellen.push(g);
  }
  // Umpolschalter
  const wipp = new THREE.Group();
  const wb = new Bau();
  wb.nimm(kasten(0.3, 0.05, 0.12, 0.015), 'weiss', [0, 0.05, 0]);
  wipp.add(wb.fertig());
  wipp.position.set(0.72, 0.17, 1.14);
  const sockel = new Bau();
  sockel.nimm(kasten(0.4, 0.07, 0.22, 0.015), 'schwarz', [0.72, 0.17, 1.14]);
  b.gruppe.add(wipp, sockel.fertig());

  // Läufer: Welle, Holzkern, Spule aus acht Drähten, Stromwender
  const lf = new THREE.Group();
  const q = new Bau();
  q.nimm(zyl(0.034, 0.034, 2.2, 20), 'stahl', [0, 0, 0.02], [90, 0, 0]);
  q.nimm(kasten(R * 1.9, 0.12, 0.16, 0.02, 'x'), 'holzHell', [0, 0, -L * 0.3]);
  q.nimm(kasten(R * 1.9, 0.12, 0.16, 0.02, 'x'), 'holzHell', [0, 0, L * 0.3]);
  for (let i = 0; i < 7; i++) {
    const d = (i - 3) * 0.021,
      e = Math.abs(i - 3) * 0.004;
    const x = R - e,
      z = L / 2 + 0.05 - e,
      r = 0.07;
    const p: V3[] = [];
    for (const [cx, cz, w0] of [
      [x - r, z - r, 0],
      [-x + r, z - r, 90],
      [-x + r, -z + r, 180],
      [x - r, -z + r, 270],
    ] as const)
      for (let k = 0; k <= 4; k++)
        p.push([cx + r * Math.cos((w0 + k * 22.5) * GRAD), d, cz + r * Math.sin((w0 + k * 22.5) * GRAD)]);
    q.nimm(rohr(p, 0.0125, { zu: true, stuecke: 130, seg: 8, spannung: 0.1 }), 'kupferNeu');
  }
  const halb = (von: number): P2[] => {
    const l: P2[] = [];
    for (let i = 0; i <= 20; i++)
      l.push([
        0.15 * Math.cos((von + 7 + (i / 20) * 166) * GRAD),
        0.15 * Math.sin((von + 7 + (i / 20) * 166) * GRAD),
      ]);
    for (let i = 20; i >= 0; i--)
      l.push([
        0.105 * Math.cos((von + 7 + (i / 20) * 166) * GRAD),
        0.105 * Math.sin((von + 7 + (i / 20) * 166) * GRAD),
      ]);
    return l;
  };
  q.nimm(zyl(0.103, 0.103, 0.24, 28), 'schwarz', [0, 0, 0.78], [90, 0, 0]);
  // Der Schlitz steht quer zur Spule: Er erreicht die Bürsten, wenn sie senkrecht steht
  const wender = new Bau();
  wender.nimm(extr(halb(-90), 0.2), 'kupferNeu', [0, 0, 0.78]);
  wender.nimm(extr(halb(90), 0.2), 'kupferNeu', [0, 0, 0.78]);
  const ringe = new Bau();
  for (const z of [0.72, 0.84])
    ringe.nimm(
      dreh(
        [
          [0.105, -0.035],
          [0.15, -0.035],
          [0.15, 0.035],
          [0.105, 0.035],
        ],
        44,
      ),
      'kupferNeu',
      [0, 0, z],
      [90, 0, 0],
    );
  const wg = wender.fertig(),
    rg = ringe.fertig();
  // Bremsscheibe hinten
  q.nimm(zyl(0.3, 0.3, 0.07, 48), 'holzDunkel', [0, 0, -1.02], [90, 0, 0]);
  q.nimm(ring(0.3, 0.018, 60, 8), 'eisen', [0, 0, -1.02]);
  rundum(4, (w) =>
    q.nimm(
      zyl(0.03, 0.03, 0.08, 14),
      'schwarz',
      [Math.cos(w * GRAD) * 0.2, Math.sin(w * GRAD) * 0.2, -1.02],
      [90, 0, 0],
    ),
  );
  lf.add(q.fertig(), wg, rg);
  lf.position.y = AY;
  b.gruppe.add(lf);
  const schuh = new THREE.Group();
  const sb = new Bau();
  sb.nimm(kasten(0.2, 0.12, 0.12, 0.02), 'leder', [0, 0, 0]);
  sb.nimm(kasten(0.07, 0.62, 0.07, 0.01, 'y'), 'holz', [0, 0.36, 0]);
  schuh.add(sb.fertig());
  schuh.position.set(0, AY + 0.5, -1.02);
  b.gruppe.add(schuh);

  const farbe = epochenfarbe('strom').flint;
  const kraft = [new Pfeil('#ffffff', 0.024), new Pfeil('#ffffff', 0.024)],
    stromP = [new Pfeil(farbe, 0.017), new Pfeil(farbe, 0.017)];
  b.gruppe.add(...kraft, ...stromP);
  const v = new THREE.Vector3();
  let kipp = 0,
    bremse = 0,
    seit = 0;
  b.bewege = (dt) => {
    const m = b.m;
    laufeMotor(m, m.wender && !b.lupe ? dt : dt / LANGSAM);
    lf.rotation.z = m.winkel;
    wg.visible = m.wender;
    rg.visible = !m.wender;
    zellen.forEach((z, i) => (z.visible = i < Math.round(m.spannung / 1.5)));
    kipp = daempfe(kipp, m.wender ? 0 : m.pol * 0.24, 18, dt);
    wipp.rotation.z = kipp;
    wipp.visible = !m.wender;
    bremse = daempfe(bremse, m.last > 0 ? 0 : 1, 10, dt);
    schuh.position.y = AY + 0.385 + bremse * 0.24;
    schuh.visible = m.wender;
    const F = moment(m) / Math.max(0.15, Math.abs(Math.cos(m.winkel)));
    const i = m.strom;
    const schnell = m.wender && !b.lupe && Math.abs(m.w) > 9;
    for (const s of [0, 1]) {
      const e = s ? -1 : 1;
      v.set(Math.cos(m.winkel) * R * e, AY + Math.sin(m.winkel) * R * e, 0);
      kraft[s]!.setze(
        v,
        [0, 1, 0],
        schnell ? 0 : Math.max(-0.75, Math.min(0.75, F * 3.2 * e * Math.sign(Math.cos(m.winkel) || 1))),
      );
      v.z = i * e > 0 ? L * 0.34 : -L * 0.34;
      v.y += Math.cos(m.winkel) * 0.1;
      v.x -= Math.sin(m.winkel) * 0.1;
      stromP[s]!.setze(v, [0, 0, -1], schnell ? 0 : Math.max(-0.68, Math.min(0.68, i * 0.36 * e)));
    }
    seit += dt;
    if (seit > 0.07) {
      seit = 0;
      b.melde?.(m);
    }
    return true;
  };
  return b;
}
