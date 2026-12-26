import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useRuhe } from '../../app/umwelt.ts';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { daempfe, klemme } from '../../three/buehne.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  huelse,
  kasten,
  kreis,
  ring,
  rohr,
  zahnrad,
  zyl,
  type P2,
} from '../../three/kit.ts';
import { Pfeil } from '../../three/pfeil.ts';
import { neuerStoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Regler, Schalter } from '../../ui/index.tsx';
import { Kurve } from '../kurven.tsx';
import {
  HUBRAUM,
  TAKTE,
  besteZuendung,
  takt,
  totraum,
  umlauf,
  ventil,
  volumen,
  type Umlauf,
} from '../modelle/verbrennungsmotor.ts';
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
    takte: 'Drehe die Kurbel von Hand durch alle vier Takte.',
    zuendung: 'Finde den Zündzeitpunkt, bei dem ein Umlauf die meiste Arbeit leistet.',
    klopfen: 'Erhöhe die Verdichtung, bis es klopft. Beseitige das Klopfen, ohne die Verdichtung zu senken.',
  },
  erklaerung: [
    'Zwei Umdrehungen der Kurbel ergeben einen Umlauf, und nur in einem der vier Takte leistet das Gas Arbeit. In den drei anderen lebt der Motor vom Schwung der Scheibe, die hinten auf der Welle sitzt.',
    'Das Gemisch explodiert nicht. Eine Flamme läuft von der Zündkerze durch den Raum und braucht dafür ein paar Tausendstelsekunden. Deshalb muss der Funke kommen, bevor der Kolben oben ist, und bei hoher Drehzahl noch früher.',
    'Je stärker man das Gemisch vorher zusammendrückt, desto weiter kann es sich danach ausdehnen, desto mehr Arbeit gibt es ab. Die Grenze setzt das Klopfen: Das letzte unverbrannte Gemisch wird so heiß, dass es von selbst zündet, schlagartig und überall zugleich. Das zerstört auf Dauer den Kolben.',
    'Selbst ein guter Ottomotor macht aus dem Benzin nur etwa ein Drittel Arbeit. Der Rest geht als Wärme in Kühlwasser und Auspuff. Rudolf Diesel verdichtete reine Luft so stark, dass sich eingespritztes Öl von selbst entzündet. Klopfen kann sein Motor deshalb nicht.',
  ],
  vereinfacht:
    'Gerechnet wird mit Vollgas, Superbenzin (95 Oktan) und einem Gas, das überall im Zylinder gleich warm ist. Reibung in Lagern und Kolbenringen fehlt, echte Motoren geben also etwas weniger ab. Das Bild läuft in starker Zeitlupe.',
  quellen: ['douaud-1978', 'cummins-1976', 'smil-2005'],
};

interface Bank extends Werkbank {
  grad: number;
  laeuft: boolean;
  tempo: number;
  u1: Umlauf;
  eps: number;
  zuendung: number;
  melde: ((g: number) => void) | null;
  beiKlopf: (() => void) | null;
}
const ERZAEHLT = [
  'Ansaugen: Der Kolben geht hinab, das linke Ventil steht offen. Luft und Benzin strömen ein.',
  'Verdichten: Beide Ventile sind zu. Das Schwungrad drückt den Kolben hinauf.',
  'Arbeiten: Der Funke hat gezündet, das heiße Gas treibt den Kolben hinab. Nur jetzt gewinnt der Motor Kraft.',
  'Ausstoßen: Das rechte Ventil öffnet, der Kolben schiebt das verbrannte Gas hinaus.',
];

export default function Verbrennungsmotor() {
  const { loese } = useLabor();
  const ruhe = useRuhe();
  const r = useProgramm<Bank>(baue);
  const [eps, setEps] = useState(8);
  const [zuendung, setZuendung] = useState(-5);
  const [n, setN] = useState(2000);
  const [laeuft, setLaeuft] = useState(false);
  const [grad, setGrad] = useState(20);
  const u = useMemo(() => umlauf({ eps, zuendung, n }), [eps, zuendung, n]);
  const beste = useMemo(() => besteZuendung(eps, n), [eps, n]);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Drehe die Kurbel mit dem Regler unter dem Motor.',
  });
  const merk = useRef({ gesehen: new Set<number>(), geklopft: 0, seit: 0 });

  useEffect(() => {
    const p = r.p.current;
    if (!p) return;
    Object.assign(p, { u1: u, eps, zuendung });
    p.tempo = 150 * (n / 2000) ** 0.6;
    p.u.anstoss();
  }, [u, eps, zuendung, n, r.da, r.p]);
  useEffect(() => {
    const p = r.p.current;
    if (!p) return;
    p.laeuft = laeuft;
    p.melde = (g) => setGrad(g);
    p.beiKlopf = () => klang('abschlag');
    p.u.anstoss();
    return () => void (p.melde = null);
  }, [laeuft, r.da, r.p]);

  const kurbel = (g: number): void => {
    setLaeuft(false);
    setGrad(g);
    const p = r.p.current;
    if (p) {
      p.grad = g;
      p.u.anstoss();
    }
    const t = takt(g);
    merk.current.gesehen.add(t);
    if (t !== takt(grad)) klang('klick');
    if (merk.current.gesehen.size === 4) loese('takte');
    setBefund({ text: ERZAEHLT[t]!, art: t === 2 ? 'gut' : undefined });
  };
  const beurteile = (e: number, z: number, d: number): void => {
    const v = umlauf({ eps: e, zuendung: z, n: d }),
      b = besteZuendung(e, d);
    if (v.klopft !== null) {
      merk.current.geklopft = Math.max(merk.current.geklopft, e);
      setBefund({
        text: `Es klopft. ${zahl(Math.round(v.rest * 100))} Prozent des Gemischs waren noch nicht verbrannt und haben sich von selbst entzündet.`,
        art: 'schlecht',
      });
    } else if (merk.current.geklopft && e >= merk.current.geklopft - 0.01) {
      loese('klopfen');
      setBefund({
        text: `Ruhe. Mit späterer Zündung bleibt der Druck niedriger, dafür gibt der Umlauf nur ${zahl(Math.round(v.arbeit))} Joule. Heutige Motoren regeln genau so: Ein Sensor hört auf das Klopfen.`,
        art: 'gut',
      });
    } else if (Math.abs(z - b) <= 2) {
      loese('zuendung');
      setBefund({
        text: `Das ist das Beste: ${zahl(Math.round(v.arbeit))} Joule je Umlauf. Der höchste Druck fällt jetzt kurz hinter den oberen Totpunkt.`,
        art: 'gut',
      });
    } else if (z < b)
      setBefund({ text: 'Zu früh. Der Druck steigt, während der Kolben noch hinaufmuss, und bremst ihn.' });
    else
      setBefund({
        text: 'Zu spät. Der Kolben läuft dem Druck davon, das Gas verlässt den Zylinder noch heiß.',
      });
  };
  const pv = useMemo(
    (): [number, number][] =>
      Array.from({ length: 361 }, (_, i): [number, number] => [volumen(i * 2, eps) * 1e6, u.p[i * 2]! / 1e5]),
    [u, eps],
  );
  const gg = Math.round(grad) % 720,
    t = takt(gg);
  return (
    <>
      <Tisch>
        <Leinwand r={r} label={`Aufgeschnittener Viertaktmotor. Kurbel bei ${gg} Grad, Takt: ${TAKTE[t]}.`} />
      </Tisch>
      <Griffe>
        <Regler
          label="Kurbel"
          wert={gg}
          min={0}
          max={719}
          schritt={1}
          text={`${TAKTE[t]}, ${gg}°`}
          onWert={kurbel}
        />
        <Schalter
          an={laeuft}
          onWechsel={(v) => {
            klang('schalter');
            setLaeuft(v);
          }}
        >
          {ruhe ? 'Motor laufen lassen' : 'Motor läuft'}
        </Schalter>
      </Griffe>
      <Steuerung>
        <Messwerte>
          <Messwert name="Arbeit je Umlauf" wert={zahl(Math.round(u.arbeit))} einheit="J" />
          <Messwert name="Aus dem Benzin" wert={zahl(u.wirkungsgrad * 100, 1)} einheit="%" />
          <Messwert name="Höchster Druck" wert={zahl(Math.round(u.spitze / 1e5))} einheit="bar" />
          <Messwert name="Leistung" wert={zahl(u.leistung / 1000, 1)} einheit="kW" />
        </Messwerte>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Einstellung">
          <Regler
            label="Zündung"
            wert={zuendung}
            min={-50}
            max={10}
            text={
              zuendung === 0
                ? 'im oberen Totpunkt'
                : `${Math.abs(zuendung)}° ${zuendung < 0 ? 'vorher' : 'nachher'}`
            }
            onWert={(v) => {
              setZuendung(v);
              beurteile(eps, v, n);
            }}
          />
          <Regler
            label="Verdichtung"
            wert={eps}
            min={7}
            max={13}
            schritt={0.5}
            text={`${zahl(eps, eps % 1 ? 1 : 0)} zu 1`}
            onWert={(v) => {
              setEps(v);
              beurteile(v, zuendung, n);
            }}
          />
          <Regler
            label="Drehzahl"
            wert={n}
            min={1000}
            max={6000}
            schritt={500}
            text={`${zahl(n)} U/min`}
            onWert={(v) => {
              setN(v);
              beurteile(eps, zuendung, v);
            }}
          />
        </Gruppe>
        <Gruppe titel="Druck und Rauminhalt">
          <Kurve
            label="Druck im Zylinder über dem Rauminhalt. Die obere Schleife ist die gewonnene Arbeit."
            reihen={[{ p: pv }]}
            x={[0, (HUBRAUM + totraum(7)) * 1e6]}
            y={[0, 90]}
            xName="Kubikzentimeter"
            yName="bar"
            xMarken={[
              [100, '100'],
              [200, '200'],
              [300, '300'],
              [400, '400'],
            ]}
            yMarken={[
              [20, '20'],
              [40, '40'],
              [60, '60'],
              [80, '80'],
            ]}
            punkt={[volumen(gg, eps) * 1e6, u.p[gg]! / 1e5]}
          />
          <p style={{ fontSize: 'var(--g-1)', color: 'var(--fg-2)' }}>
            Bei dieser Einstellung läge die beste Zündung{' '}
            {Math.abs(beste - zuendung) <= 2 ? 'genau hier' : beste < zuendung ? 'früher' : 'später'}.
          </p>
        </Gruppe>
      </Steuerung>
    </>
  );
}

const KY = 0.98,
  KR = 0.4,
  PL = 1.3,
  BR = 0.4,
  KH = 0.36;
const OT = KY + KR + PL + KH;

const gasStoff = (): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uFrisch: { value: new THREE.Vector4(0.62, 0.78, 0.82, 0.2) },
      uBrand: { value: new THREE.Vector4(1, 0.6, 0.2, 0.9) },
      uR: { value: 0 },
      uKerze: { value: new THREE.Vector3() },
      uRest: { value: 0 },
    },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec4 uFrisch,uBrand; uniform float uR,uRest; uniform vec3 uKerze; varying vec3 vP,vN,vV;
      void main(){
        float d=distance(vP.xz*vec2(1.,.62),uKerze.xz*vec2(1.,.62));
        float f=1.-smoothstep(uR-.05,uR+.012,d);
        float rand=smoothstep(uR-.1,uR,d)*f;
        vec4 c=mix(uFrisch,uBrand,f);
        c.rgb+=vec3(.5,.42,.3)*rand*step(.02,uR);
        c=mix(c,vec4(1.,.97,.9,1.),uRest*(1.-f));
        gl_FragColor=c;
        #include <colorspace_fragment>
      }`,
  });

function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [0.22, 0.16, 1],
    ziel: [0, 2.12, 0],
    rahmen: [1.72, 2.24],
    neigung: [0.9, 1.54],
    licht: [-1.8, 2.6, 3.2],
  }) as Bank;
  b.grad = 20;
  b.laeuft = false;
  b.tempo = 150;
  b.eps = 8;
  b.zuendung = -5;
  b.u1 = umlauf({ eps: 8, zuendung: -5, n: 2000 });
  const alu = neuerStoff('metall', { farbe: '#aeb4b8', farbe2: '#8a9095', p: [0.04, 0, 0, 0], rau: 0.5 });
  const schnitt = neuerStoff('metall', { farbe: '#d8dbd9', farbe2: '#c3c7c5', p: [0, 0, 0, 0], rau: 0.62 });
  const T = 0.62;
  /** Teil mit hellem Schnitt an der Vorderseite: Tiefe nach hinten, vorn eine dünne Schnittplatte */
  const wand = (z: Bau, p: P2[], loecher: P2[][] = []): void => {
    z.nimm(extr(p, T, { loecher }), alu, [0, 0, -T / 2 - 0.012]);
    z.nimm(extr(p, 0.012, { loecher }), schnitt, [0, 0, -0.006]);
  };
  const f = new Bau();
  // Zylinderblock: Laufbuchsen, Wassermantel, Kurbelgehäuse
  for (const s of [-1, 1]) {
    const q = (l: P2[]): P2[] => (s < 0 ? l.map(([x, y]): P2 => [-x, y]).reverse() : l);
    wand(
      f,
      q([
        [BR + 0.012, 1.78],
        [BR + 0.075, 1.78],
        [BR + 0.075, OT + 0.02],
        [BR + 0.012, OT + 0.02],
      ]),
    );
    wand(
      f,
      q([
        [BR + 0.078, 1.78],
        [0.92, 1.5],
        [1.02, 1.5],
        [1.02, 1.62],
        [0.72, 1.86],
        [0.72, OT + 0.02],
        [BR + 0.078, OT + 0.02],
      ]),
      [
        q([
          [BR + 0.115, 2.02],
          [0.665, 2.02],
          [0.665, OT - 0.06],
          [BR + 0.115, OT - 0.06],
        ]),
      ],
    );
    wand(
      f,
      q([
        [0.92, 1.5],
        [1.02, 1.5],
        [1.02, 0.42],
        [0.86, 0.2],
        [0.86, 0.14],
        [0.98, 0.14],
        [0.98, 0.08],
        [0, 0.08],
        [0, 0.16],
        [0.78, 0.16],
        [0.92, 0.42],
      ]),
    );
    // Kühlwasser
    f.nimm(
      kasten(0.17, OT - 0.06 - 2.02, T * 0.96, 0.004),
      neuerStoff('wasser', { farbe: '#3f6b78', farbe2: '#2f5560', rau: 0.2, relief: 0.1 }),
      [s * (BR + 0.19), (OT - 0.06 + 2.02) / 2, -T / 2 - 0.02],
    );
    f.nimm(kasten(0.22, 0.05, T, 0.01), 'guss', [s * 1.12, 1.46, -T / 2]);
  }
  // Rückwand der Laufbuchse
  f.nimm(
    dreh(
      [
        [BR + 0.012, 1.78],
        [BR + 0.075, 1.78],
        [BR + 0.075, OT + 0.02],
        [BR + 0.012, OT + 0.02],
        [BR + 0.012, 1.78],
      ],
      48,
      { von: Math.PI, bis: 2 * Math.PI },
    ),
    'stahl',
  );
  // Ölwanne
  f.nimm(
    kasten(1.62, 0.14, T * 0.96, 0.004),
    neuerStoff('wasser', { farbe: '#7d5a1e', farbe2: '#5b3f12', rau: 0.16, relief: 0.05 }),
    [0, 0.23, -T / 2 - 0.02],
  );
  // Rückwand des Gehäuses und Hauptlager
  f.nimm(kasten(1.94, 1.36, 0.05, 0.01), 'guss', [0, 0.84, -T - 0.03]);
  f.nimm(huelse(0.2, 0.12, 0.1, 40), 'messing', [0, KY, -T + 0.03], [90, 0, 0]);
  f.nimm(kasten(1.9, 0.08, 1.3, 0.02), 'holzDunkel', [0, 0.04, -0.3]);
  b.gruppe.add(f.fertig());

  // Zylinderkopf: hebt und senkt sich mit der Verdichtung
  const kopf = new THREE.Group();
  const k = new Bau();
  const kanal = (s: number): P2[] => {
    const l: P2[] = [
      [s * 0.075, 0.03],
      [s * 0.325, 0.03],
      [s * 0.34, 0.16],
      [s * 0.46, 0.27],
      [s * 0.735, 0.31],
      [s * 0.735, 0.51],
      [s * 0.4, 0.47],
      [s * 0.18, 0.34],
      [s * 0.095, 0.18],
    ];
    return s < 0 ? l.reverse() : l;
  };
  wand(
    k,
    [
      [-0.72, 0],
      [-0.34, 0],
      [-0.34, 0.03],
      [-0.06, 0.03],
      [-0.06, 0],
      [0.06, 0],
      [0.06, 0.03],
      [0.34, 0.03],
      [0.34, 0],
      [0.72, 0],
      [0.72, 0.62],
      [-0.72, 0.62],
    ],
    [
      kanal(-1).map(([x, y]): P2 => [Math.max(-0.7, x), Math.max(0.045, y)]),
      kanal(1).map(([x, y]): P2 => [Math.min(0.7, x), Math.max(0.045, y)]),
    ],
  );
  for (const s of [-1, 1]) {
    k.nimm(huelse(0.16, 0.11, 0.62, 40), s < 0 ? alu : 'guss', [s * 1.03, 0.41, -0.3], [0, 0, 90]);
    k.nimm(huelse(0.21, 0.11, 0.05, 40), s < 0 ? alu : 'guss', [s * 0.75, 0.41, -0.3], [0, 0, 90]);
    // Ventilführung und Lagerbock der Nockenwelle
    k.nimm(huelse(0.045, 0.024, 0.24, 24), 'messing', [s * 0.2, 0.6, -0.02]);
    k.nimm(kasten(0.1, 0.62, 0.1, 0.012, 'y'), alu, [s * 0.2, 0.92, -0.42]);
  }
  // Zündkerze
  k.nimm(zyl(0.036, 0.036, 0.4, 24), 'stahl', [0, 0.22, 0]);
  k.nimm(zyl(0.05, 0.05, 0.1, 6), 'stahl', [0, 0.52, 0]);
  k.nimm(zyl(0.022, 0.036, 0.26, 24), 'weiss', [0, 0.7, 0]);
  k.nimm(zyl(0.018, 0.018, 0.07, 16), 'messing', [0, 0.86, 0]);
  k.nimm(
    rohr(
      [
        [0, 0.88, 0],
        [0, 1.05, 0],
        [0.05, 1.28, -0.1],
        [0.3, 1.45, -0.5],
      ],
      0.018,
    ),
    'gummi',
  );
  k.nimm(zyl(0.008, 0.008, 0.04, 10), 'stahl', [0, 0.005, 0]);
  k.nimm(
    rohr(
      [
        [0.03, 0.01, 0],
        [0.032, -0.022, 0],
        [0, -0.026, 0],
      ],
      0.006,
    ),
    'stahl',
  );
  kopf.add(k.fertig());
  b.gruppe.add(kopf);

  // Ventile und Nocken
  const ventile = [-1, 1].map((s) => {
    const v = new THREE.Group(),
      q = new Bau();
    q.nimm(
      dreh(
        [
          [0, -0.012],
          [0.128, -0.012],
          [0.14, 0.004],
          [0.138, 0.02],
          [0.07, 0.07],
          [0.028, 0.15],
          [0.02, 0.24],
          [0.02, 0.92],
          [0, 0.92],
        ],
        40,
      ),
      s < 0
        ? 'stahl'
        : neuerStoff('metall', { farbe: '#8d8178', farbe2: '#5d524b', p: [0.2, 0, 0, 0], rau: 0.42 }),
    );
    q.nimm(zyl(0.085, 0.07, 0.035, 32), 'stahl', [0, 0.87, 0]);
    v.add(q.fertig());
    v.position.x = s * 0.2;
    kopf.add(v);
    const feder = new THREE.Group(),
      fb = new Bau();
    const w: [number, number, number][] = [];
    for (let i = 0; i <= 110; i++)
      w.push([
        Math.cos((i / 110) * 5.5 * 2 * Math.PI) * 0.066,
        i / 110,
        Math.sin((i / 110) * 5.5 * 2 * Math.PI) * 0.066,
      ]);
    fb.nimm(rohr(w, 0.01, { stuecke: 220, seg: 8 }), 'stahl');
    feder.add(fb.fertig());
    feder.position.set(s * 0.2, 0.63, 0);
    kopf.add(feder);
    const n = new THREE.Group(),
      nb = new Bau();
    const p: P2[] = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * 360;
      // Nocken: Grundkreis plus Hubkurve; eine halbe Kurbeldrehung sind neunzig Grad Nockenwelle
      const d = ((a + 540) % 360) - 180;
      const h = Math.abs(d) < 59 ? Math.cos((d / 59) * (Math.PI / 2)) ** 2 * 0.1 : 0;
      p.push([Math.cos((a - 90) * GRAD) * (0.085 + h), Math.sin((a - 90) * GRAD) * (0.085 + h)]);
    }
    nb.nimm(extr(p, 0.13, { fase: 0.006 }), 'stahl');
    nb.nimm(zyl(0.042, 0.042, 0.72, 24), 'stahl', [0, 0, -0.32], [90, 0, 0]);
    nb.nimm(extr(zahnrad(26, 0.175, 0.022), 0.05), 'stahl', [0, 0, -0.62]);
    n.add(nb.fertig());
    n.position.set(s * 0.2, 0.888 + 0.085 + 0.004, 0);
    kopf.add(n);
    return { v, feder, n, s };
  });

  // Kolben
  const kolben = new THREE.Group();
  const kb = new Bau();
  kb.nimm(
    dreh(
      [
        [0.33, -0.2],
        [BR - 0.006, -0.2],
        [BR - 0.006, 0.12],
        [BR - 0.02, 0.12],
        [BR - 0.02, 0.15],
        [BR - 0.006, 0.15],
        [BR - 0.006, 0.19],
        [BR - 0.02, 0.19],
        [BR - 0.02, 0.22],
        [BR - 0.006, 0.22],
        [BR - 0.006, 0.26],
        [BR - 0.02, 0.26],
        [BR - 0.02, 0.29],
        [BR - 0.006, 0.29],
        [BR - 0.006, KH],
        [0, KH],
      ],
      64,
      { knick: 20 },
    ),
    'aluminium',
  );
  for (const y of [0.135, 0.205, 0.275])
    kb.nimm(ring(BR - 0.008, 0.012, 64, 8), 'guss', [0, y, 0], [90, 0, 0]);
  kb.nimm(zyl(0.1, 0.1, 0.05, 32), 'stahl', [0, 0, 0.37], [90, 0, 0]);
  kolben.add(kb.fertig());
  b.gruppe.add(kolben);
  const pleuel = new THREE.Group();
  const pb = new Bau();
  pb.nimm(
    extr([...kreis(0.15, 40, 0, 0)], 0.13, { fase: 0.012, loecher: [kreis(0.085, 32)] }),
    'schmiedeeisen',
  );
  pb.nimm(
    extr([...kreis(0.23, 48, 0, -PL)], 0.15, { fase: 0.012, loecher: [kreis(0.135, 40, 0, -PL)] }),
    'schmiedeeisen',
  );
  pb.nimm(
    extr(
      [
        [-0.075, -0.12],
        [0.075, -0.12],
        [0.115, -PL + 0.19],
        [-0.115, -PL + 0.19],
      ],
      0.075,
      { fase: 0.012 },
    ),
    'schmiedeeisen',
  );
  for (const s of [-1, 1]) pb.nimm(zyl(0.03, 0.03, 0.3, 12), 'stahl', [s * 0.2, -PL - 0.02, 0]);
  pleuel.add(pb.fertig());
  pleuel.position.z = 0.36;
  b.gruppe.add(pleuel);
  // Kurbelwelle: Wangen mit Gegengewicht, Zapfen, Schwungrad
  const welle = new THREE.Group();
  const wb = new Bau();
  const wange: P2[] = [];
  for (let i = 0; i <= 12; i++)
    wange.push([0.19 * Math.cos((i / 12) * Math.PI), KR + 0.19 * Math.sin((i / 12) * Math.PI)]);
  for (let i = 0; i <= 20; i++) {
    const a = (200 + (i / 20) * 140) * GRAD;
    wange.push([0.62 * Math.cos(a), 0.62 * Math.sin(a)]);
  }
  wb.nimm(extr(wange, 0.12, { fase: 0.014 }), 'guss', [0, 0, 0.2]);
  wb.nimm(zyl(0.13, 0.13, 0.26, 36), 'stahl', [0, KR, 0.36], [90, 0, 0]);
  wb.nimm(zyl(0.16, 0.16, 0.05, 36), 'stahl', [0, KR, 0.47], [90, 0, 0]);
  wb.nimm(zyl(0.115, 0.115, 1.0, 36), 'stahl', [0, 0, -0.36], [90, 0, 0]);
  welle.add(wb.fertig());
  welle.position.set(0, KY, 0);
  b.gruppe.add(welle);
  const rad = new THREE.Group(),
    rb = new Bau();
  rb.nimm(
    extr(kreis(0.82, 72), 0.14, {
      fase: 0.012,
      loecher: Array.from({ length: 5 }, (_, i) =>
        kreis(0.15, 28, 0.46 * Math.cos((i / 5) * 2 * Math.PI), 0.46 * Math.sin((i / 5) * 2 * Math.PI)),
      ),
    }),
    'guss',
  );
  rb.nimm(extr(zahnrad(84, 0.87, 0.03), 0.05, { loecher: [kreis(0.8, 60)] }), 'stahl', [0, 0, 0.02]);
  rad.add(rb.fertig());
  rad.position.set(0, KY, -0.86);
  b.gruppe.add(rad);

  // Gas
  const stoff = gasStoff();
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(BR - 0.004, BR - 0.004, 1, 48), stoff);
  gas.renderOrder = 4;
  b.gruppe.add(gas);
  const blitz = new THREE.PointLight('#ffb063', 0, 3, 1.6);
  b.gruppe.add(blitz);
  const funke = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#eaf4ff', toneMapped: false }),
  );
  b.gruppe.add(funke);
  const pK = new Pfeil('#ffffff', 0.032),
    pE = new Pfeil('#cfe0e4', 0.026),
    pA = new Pfeil('#b9a48c', 0.026);
  b.gruppe.add(pK, pE, pA);

  let kopfY = 0,
    seit = 0,
    hatGeklopft = false,
    wackel = 0;
  b.bewege = (dt, t) => {
    const vorher = b.grad;
    if (b.laeuft) {
      // Um die Zündung herum läuft das Bild langsamer, damit die Flamme zu sehen ist
      const nah = Math.abs(b.grad - 372) < 60 ? 0.45 : 1;
      b.grad += b.tempo * nah * dt;
      if (b.grad >= 720) b.grad -= 720;
    }
    const g = b.grad,
      w = g * GRAD,
      i = Math.min(720, Math.max(0, Math.floor(g))),
      e = b.u1;
    const kx = Math.sin(w) * KR,
      ky = KY + Math.cos(w) * KR;
    const py = ky + Math.sqrt(PL * PL - kx * kx);
    welle.rotation.z = -w;
    rad.rotation.z = -w;
    kolben.position.y = py;
    pleuel.position.set(0, py, 0.36);
    pleuel.rotation.z = Math.atan2(kx, py - ky);
    kopfY = daempfe(kopfY || OT + 0.8 / (b.eps - 1), OT + 0.8 / (b.eps - 1), 12, dt);
    kopf.position.y = kopfY;
    for (const v of ventile) {
      const h = ventil(g, v.s < 0 ? 'ein' : 'aus') * 0.1;
      v.v.position.y = -h + 0.004;
      v.feder.scale.y = 0.235 - h;
      const m = v.s < 0 ? 100 : 620;
      v.n.rotation.z = -((g - m) / 2) * GRAD;
    }
    const boden = py + KH,
      h = Math.max(0.004, kopfY - boden - 0.002);
    gas.position.y = boden + h / 2;
    gas.scale.y = h;
    const x = e.x[i]!,
      T1 = e.T[i]!,
      phase = takt(g);
    const un = stoff.uniforms as {
      uFrisch: { value: THREE.Vector4 };
      uBrand: { value: THREE.Vector4 };
      uR: { value: number };
      uRest: { value: number };
      uKerze: { value: THREE.Vector3 };
    };
    const dichte = klemme(volumen(180, b.eps) / volumen(g, b.eps), 1, 13);
    un.uFrisch.value.set(0.55, 0.74, 0.8, 0.12 + 0.045 * dichte);
    const hz = klemme((T1 - 700) / 2100, 0, 1);
    un.uBrand.value.set(
      0.3 + 0.95 * hz,
      0.24 + 0.32 * hz,
      0.2 - 0.14 * hz,
      phase === 3 ? 0.36 : 0.36 + 0.56 * hz,
    );
    un.uR.value = x <= 0 ? (phase === 0 && g < 40 ? 1 : 0) : 0.05 + 0.5 * Math.cbrt(x);
    if (phase === 3) un.uR.value = 1;
    const klopf = e.klopft !== null && g >= e.klopft && g < e.klopft + 26;
    un.uRest.value = klopf ? 0.9 : 0;
    if (klopf && !hatGeklopft && b.laeuft) b.beiKlopf?.();
    hatGeklopft = klopf;
    wackel = daempfe(wackel, klopf ? 1 : 0, 14, dt);
    b.gruppe.position.x = u.ruhig ? 0 : Math.sin(t * 95) * 0.006 * wackel;
    const zg = 360 + b.zuendung;
    funke.visible = g >= zg && g < zg + 9;
    funke.position.set(0, kopfY - 0.02, 0.03);
    blitz.position.set(0, boden + h / 2, 0.62);
    blitz.intensity = phase === 2 || x > 0.02 ? hz * hz * 5 * (phase === 3 ? 0 : 1) : 0;
    const bar = e.p[i]! / 1e5;
    pK.setze([0, boden + 0.03, 0.5], [0, -1, 0], bar > 2 && phase === 2 ? 0.2 + Math.sqrt(bar) * 0.075 : 0);
    const he = ventil(g, 'ein'),
      ha = ventil(g, 'aus');
    pE.setze([-1.62, kopfY + 0.41, -0.3], [1, 0, 0], phase === 0 && he > 0.05 ? 0.2 + he * 0.35 : 0);
    pA.setze([1.36, kopfY + 0.41, -0.3], [1, 0, 0], ha > 0.05 && phase !== 0 ? 0.2 + ha * 0.35 : 0);
    b.schild('druck', `${zahl(bar, bar < 10 ? 1 : 0)} bar`, [-0.02, boden - 0.25, 0.5], bar > 20);
    seit += dt;
    if (seit > 0.06 && vorher !== b.grad) {
      seit = 0;
      b.melde?.(b.grad);
    }
    return b.laeuft || wackel > 0.01 || Math.abs(kopfY - (OT + 0.8 / (b.eps - 1))) > 0.0005;
  };
  return b;
}
