import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { zufall } from '../../core/zufall.ts';
import { daempfe } from '../../three/buehne.ts';
import {
  Bau,
  GRAD,
  blatt,
  dreh,
  extr,
  huelse,
  kasten,
  ring,
  rohr,
  rundum,
  zyl,
  type P2,
} from '../../three/kit.ts';
import { stab } from '../../three/landschaft.ts';
import { flamme, glut } from '../../three/natur.ts';
import { neuerStoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Schalter, Segmente } from '../../ui/index.tsx';
import {
  kohle,
  druck,
  laufe,
  neu,
  umlauf,
  wirkungsgrad,
  type Art,
  type Lage,
} from '../modelle/dampfmaschine.ts';
import { Kurve } from '../kurven.tsx';
import {
  Befund,
  Griffe,
  Gruppe,
  Leinwand,
  Messwert,
  Messwerte,
  Reihe,
  Steuerung,
  Tisch,
  useLabor,
  useProgramm,
} from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';

export const text: VersuchsText = {
  aufgaben: {
    hand: 'Bediene beide Hähne von Hand und lass den Kolben dreimal arbeiten.',
    steuerung: 'Hänge die Steuerstange ein und lass die Maschine acht Hübe allein machen.',
    watt: 'Baue Watts Kondensator ein und senke den Kohleverbrauch auf weniger als die Hälfte.',
  },
  erklaerung: [
    'Der Dampf drückt den Kolben kaum. Er füllt nur den Zylinder, während das Gewicht der Pumpenstange auf der anderen Seite den Kolben hochzieht. Die Arbeit macht danach die Luft.',
    'Kaltes Wasser lässt den Dampf zu ein paar Tropfen zusammenfallen. Im Zylinder bleibt fast nichts übrig, und von oben drückt die Atmosphäre mit zehn Tonnen auf jeden Quadratmeter Kolben. Er sinkt und hebt am anderen Ende des Balkens das Grubenwasser.',
    'Bei Newcomens Maschine kühlt das Wasser auch die Zylinderwand. Der nächste Dampf muss sie erst wieder erhitzen und schlägt sich dabei nieder. Achte beim Öffnen des Dampfhahns auf die Temperatur der Wand: So lange rührt sich der Kolben nicht.',
    'James Watt verlegte das Abkühlen 1765 in ein eigenes Gefäß. Der Zylinder bleibt immer heiß, der Kondensator immer kalt. Bezahlen ließ er sich mit einem Drittel der gesparten Kohle.',
    'Die Fläche in der Druckkurve ist die Arbeit eines Hubs. Watts Werkstatt zeichnete solche Bilder mit einem kleinen Gerät an der Maschine und hielt sie lange geheim.',
  ],
  vereinfacht:
    'Das Modell kennt nur Dampfmasse, Wandtemperatur und Kolbenweg. Es fehlen Lecks, die Luftpumpe, die der Kondensator braucht, und das Wasser, mit dem Newcomen den Kolben abdichtete. Der Zylinder ist aufgeschnitten gezeichnet.',
  quellen: ['hills-1989', 'dickinson-2022', 'rolt-1977'],
};

interface Bank extends Werkbank {
  lage: Lage;
  art(a: Art): void;
  melde: ((z: Lage) => void) | null;
}

export default function Dampfmaschine() {
  const { loese, geloest } = useLabor();
  const r = useProgramm<Bank>(baue);
  const [z, setZ] = useState<Lage>(() => neu('newcomen'));
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Der Kolben steht unten, der Kessel ist unter Dampf. Öffne den Dampfhahn.',
  });
  const handhuebe = useRef(0),
    autohuebe = useRef(0),
    vergleich = useRef<Partial<Record<Art, number>>>({});
  const gesehen = useRef({
    huebe: 0,
    kohle: { newcomen: null as number | null, watt: null as number | null },
  });

  const lage = (): Lage | undefined => r.p.current?.lage;
  useEffect(() => {
    const p = r.p.current;
    if (!p) return;
    p.melde = (l) => {
      const g = gesehen.current;
      if (l.huebe > g.huebe) {
        g.huebe = l.huebe;
        if (l.auto) autohuebe.current++;
        else handhuebe.current++;
        klang('dumpf');
        if (handhuebe.current >= 3) loese('hand');
        if (autohuebe.current >= 8) loese('steuerung');
        const k = kohle(l);
        if (k && l.huebe >= 3) {
          g.kohle[l.art] = k;
          vergleich.current[l.art] = k;
          const { newcomen, watt } = vergleich.current;
          if (newcomen && watt && watt < newcomen / 2) loese('watt');
        }
        if (!l.auto)
          setBefund({
            text:
              l.huebe === 1
                ? 'Ein Hub. Der Luftdruck hat den Kolben hinabgedrückt und drüben Wasser gehoben. Schließe das Wasser, dann von vorn.'
                : `${l.huebe} Hübe von Hand. So arbeiteten anfangs Jungen an den Hähnen, zwölfmal in der Minute, den ganzen Tag.`,
            art: 'gut',
          });
      }
      setZ({ ...l });
    };
    return () => void (p.melde = null);
  }, [r.da, r.p, loese]);

  const hahn = (w: 'dampf' | 'kalt'): void => {
    const l = lage();
    if (!l) return;
    l.auto = false;
    l[w] = !l[w];
    klang(l[w] ? 'zisch' : 'klick');
    r.p.current!.u.anstoss();
    if (l.dampf && l.kalt)
      setBefund({
        text: 'Beide Hähne offen: Der Dampf strömt ein und fällt sofort zusammen. Das kostet nur Kohle.',
        art: 'schlecht',
      });
    else if (w === 'dampf' && l.dampf)
      setBefund({
        text:
          l.wand < 90
            ? `Dampf strömt ein. Die Wand hat erst ${Math.round(l.wand)} °C, deshalb schlägt sich viel davon nieder.`
            : 'Dampf strömt ein. Die Wand ist heiß, der Kolben steigt sofort.',
      });
    else if (w === 'kalt' && l.kalt)
      setBefund({
        text:
          l.x > 0.5
            ? 'Der Dampf fällt zusammen. Jetzt drückt die Luft von oben.'
            : 'Kaltes Wasser, aber der Kolben ist noch nicht oben. Lass ihn erst steigen.',
      });
    setZ({ ...l });
  };
  const setzeArt = (a: Art): void => {
    r.p.current?.art(a);
    gesehen.current.huebe = 0;
    autohuebe.current = handhuebe.current = 0;
    setBefund({
      text:
        a === 'watt'
          ? 'Der Dampf entweicht jetzt in das kalte Gefäß nebenan. Der Zylinder selbst wird nicht mehr nass.'
          : 'Zurück zur Maschine von 1712: Das kalte Wasser spritzt direkt in den Zylinder.',
    });
    if (r.p.current) setZ({ ...r.p.current.lage });
  };
  const p = druck(z) / 1e5,
    k = kohle(z),
    w = wirkungsgrad(z);
  const bahn = umlauf(z);
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Aufgeschnittene Balkenmaschine. Kolben bei ${Math.round(z.x * 100)} Prozent, Druck ${zahl(p, 1)} Bar.`}
        />
      </Tisch>
      <Griffe>
        <Reihe>
          <Knopf art={z.dampf ? 'haupt' : 'neben'} aria-pressed={z.dampf} onClick={() => hahn('dampf')}>
            Dampf {z.dampf ? 'schließen' : 'öffnen'}
          </Knopf>
          <Knopf art={z.kalt ? 'haupt' : 'neben'} aria-pressed={z.kalt} onClick={() => hahn('kalt')}>
            {z.art === 'watt' ? 'Kondensator' : 'Kaltwasser'} {z.kalt ? 'schließen' : 'öffnen'}
          </Knopf>
        </Reihe>
        <Schalter
          an={z.auto}
          onWechsel={(v) => {
            const l = lage();
            if (!l) return;
            l.auto = v;
            if (!v) l.dampf = l.kalt = false;
            klang('schalter');
            r.p.current!.u.anstoss();
            setBefund({
              text: v
                ? 'Eine Stange am Balken schlägt die Hähne jetzt im richtigen Moment um.'
                : 'Die Steuerstange ist ausgehängt. Du bist wieder dran.',
            });
            setZ({ ...l });
          }}
        >
          Steuerstange
        </Schalter>
      </Griffe>
      <Steuerung>
        <Segmente
          label="Bauart"
          wert={z.art}
          optionen={[
            { wert: 'newcomen', name: 'Newcomen 1712' },
            { wert: 'watt', name: 'Watt 1776' },
          ]}
          onWahl={setzeArt}
        />
        <Messwerte>
          <Messwert name="Druck im Zylinder" wert={zahl(p, 2)} einheit="bar" anteil={p / 1.2} />
          <Messwert name="Zylinderwand" wert={Math.round(z.wand)} einheit="°C" anteil={z.wand / 100} />
          <Messwert name="Hübe" wert={z.huebe} />
          <Messwert name="Kohle je Tonne, 10 m hoch" wert={k ? zahl(Math.round(k * 10)) : '–'} einheit="g" />
        </Messwerte>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Druck während eines Hubs">
          <Kurve
            label="Druck im Zylinder über dem Weg des Kolbens. Die umschlossene Fläche ist die Arbeit."
            reihen={[{ p: bahn }]}
            x={[0, 1]}
            y={[0, 1.3]}
            xName="Kolben, unten bis oben"
            yName="bar"
            yMarken={[
              [0, '0'],
              [0.5, '0,5'],
              [1.013, 'Luft'],
            ]}
            punkt={[z.x, p]}
          />
          {w && (
            <p style={{ fontSize: 'var(--g-1)', color: 'var(--fg-2)' }}>
              Von 1000 Schaufeln Kohle heben {zahl(w * 1000, 0)} das Wasser.{' '}
              {geloest.has('watt') || z.art === 'watt'
                ? 'Den Rest nehmen Schornstein, Kühlwasser und Reibung mit.'
                : 'Der Rest wärmt vor allem Eisen und Wasser.'}
            </p>
          )}
        </Gruppe>
      </Steuerung>
    </>
  );
}

const Y0 = 2.18,
  WEG = 1.36,
  BX = 1.72,
  BY = 4.86,
  ARM = 1.72;
function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [-0.12, 0.13, 1],
    ziel: [1.38, 2.98, 0],
    rahmen: [2.75, 3.24],
    neigung: [1.1, 1.52],
    licht: [-1.6, 2.4, 3.2],
  }) as Bank;
  b.lage = neu('newcomen');
  const ziegel = neuerStoff('mauer', { farbe: '#8d5140', farbe2: '#6f3d30', farbe3: '#b7a896', skala: 1.6 });
  const fest = new Bau();
  // Kesselmauer mit Feuerung
  fest.nimmPlan(kasten(1.9, 0.86, 0.5, 0.01), ziegel, [0, 0.43, -0.55]);
  for (const s of [-1, 1]) fest.nimmPlan(kasten(0.55, 0.86, 1.1, 0.01, 'x'), ziegel, [s * 0.675, 0.43, 0.24]);
  fest.nimmPlan(kasten(0.86, 0.24, 1.1, 0.01, 'x'), ziegel, [0, 0.74, 0.24]);
  fest.nimm(kasten(0.86, 0.05, 1.0, 0.01), 'guss', [0, 0.14, 0.25]);
  for (let i = 0; i < 9; i++)
    fest.nimm(
      kasten(0.14, 0.09, 0.12, 0.03),
      glut(2.4),
      [-0.3 + (i % 5) * 0.15, 0.2, 0.12 + Math.floor(i / 5) * 0.2],
      [i * 21, i * 47, 0],
    );
  const haube: P2[] = [
    [0.84, 0.86],
    [0.86, 1.05],
    [0.8, 1.32],
    [0.6, 1.56],
    [0.32, 1.68],
    [0.12, 1.71],
    [0, 1.715],
  ];
  fest.nimm(dreh(haube, 64), 'kupfer');
  rundum(26, (w) =>
    fest.nimm(
      zyl(0.018, 0.014, 0.02, 8),
      'kupfer',
      [Math.cos(w * GRAD) * 0.865, 1.02, Math.sin(w * GRAD) * 0.865],
      [0, -w, 90],
    ),
  );
  // Dampfrohr und Hahn
  fest.nimm(
    rohr(
      [
        [0, 1.66, 0],
        [0, 2.02, 0],
      ],
      0.085,
    ),
    'guss',
  );
  fest.nimm(huelse(0.13, 0.05, 0.05), 'guss', [0, 1.8, 0]);
  // Aufgeschnittener Zylinder: vorn offen
  const auf = 62 * GRAD,
    von = Math.PI / 2 + auf,
    bis = Math.PI * 2.5 - auf;
  const ri = 0.4,
    ra = 0.46,
    yu = 2.04,
    yo = 3.96;
  fest.nimm(
    dreh(
      [
        [ri, yu],
        [ra, yu],
        [ra, yo - 0.05],
        [ra + 0.06, yo - 0.05],
        [ra + 0.06, yo],
        [ri, yo],
        [ri, yu],
      ],
      60,
      { von, bis },
    ),
    'guss',
  );
  fest.nimm(
    dreh(
      [
        [0, yu],
        [ra + 0.07, yu],
        [ra + 0.07, yu + 0.06],
        [0, yu + 0.06],
      ],
      56,
    ),
    'guss',
  );
  for (const w of [von, bis]) {
    // Schnittflächen
    const m = (ri + ra) / 2;
    fest.nimm(
      kasten(ra - ri, yo - yu, 0.012, 0, 'y'),
      neuerStoff('metall', { farbe: '#c9c6bd', farbe2: '#a7a49b', p: [0, 0, 0, 0], rau: 0.5 }),
      [Math.cos(w) * m, (yu + yo) / 2, Math.sin(w) * m],
      [0, -w / GRAD, 0],
    );
  }
  // Balkenwand mit Lager
  fest.nimmPlan(kasten(0.62, 4.5, 0.9, 0.012, 'y'), ziegel, [BX, 2.25, -0.75]);
  for (const z of [-0.36, 0.36])
    fest.nimm(kasten(0.36, 0.3, 0.14, 0.02), 'holzDunkel', [BX, BY - 0.13, z * 0.86]);
  fest.nimm(kasten(0.3, 0.26, 1.0, 0.02, 'z'), 'holzDunkel', [BX, BY - 0.42, -0.2]);
  // Pumpe: aufgeschnittenes Steigrohr mit Ablauf
  const PX = BX + ARM;
  fest.nimm(
    dreh(
      [
        [0.21, 0],
        [0.27, 0],
        [0.27, 2.5],
        [0.21, 2.5],
        [0.21, 0],
      ],
      44,
      { von, bis },
    ),
    'holz',
    [PX, 0, 0],
  );
  for (const y of [0.3, 1.2, 2.2])
    fest.nimm(
      dreh(
        [
          [0.27, y - 0.03],
          [0.29, y - 0.03],
          [0.29, y + 0.03],
          [0.27, y + 0.03],
        ],
        44,
        { von, bis },
      ),
      'eisen',
      [PX, 0, 0],
    );
  fest.nimm(kasten(0.9, 0.05, 0.42, 0.01), 'holz', [PX + 0.62, 2.0, 0]);
  for (const z of [-0.2, 0.2]) fest.nimm(kasten(0.9, 0.2, 0.035, 0.008), 'holz', [PX + 0.62, 2.09, z]);
  fest.nimm(stab([PX + 0.9, 0, 0], [PX + 0.9, 1.98, 0], 0.045), 'holzDunkel');
  b.gruppe.add(fest.fertig());
  const feuer = flamme(0.5, 0.26, 5, 7);
  feuer.position.set(0, 0.2, 0.3);
  b.gruppe.add(feuer);
  const schein = new THREE.PointLight('#ff9a4a', 5, 2.6, 2);
  schein.position.set(0, 0.45, 0.95);
  b.gruppe.add(schein);

  // Balken mit Bogenköpfen
  const balken = new Bau();
  balken.nimm(kasten(ARM * 2 - 0.3, 0.32, 0.28, 0.03, 'x'), 'holz');
  for (const s of [-1, 1]) {
    const bogen: P2[] = [];
    for (let i = 0; i <= 14; i++) {
      const w = (-28 + (i / 14) * 56) * GRAD;
      bogen.push([s * Math.cos(w) * ARM, Math.sin(w) * ARM]);
    }
    for (let i = 14; i >= 0; i--) {
      const w = (-24 + (i / 14) * 48) * GRAD;
      bogen.push([s * Math.cos(w) * (ARM - 0.24), Math.sin(w) * (ARM - 0.24)]);
    }
    balken.nimm(extr(s < 0 ? bogen.reverse() : bogen, 0.24, { fase: 0.012 }), 'holzDunkel');
    for (const q of [-1, 1])
      balken.nimm(stab([s * 0.7, q * 0.14, 0], [s * (ARM - 0.2), q * 0.55, 0], 0.035), 'eisen');
    balken.nimm(kasten(0.05, 0.38, 0.32, 0.01), 'eisen', [s * 0.75, 0, 0]);
  }
  balken.nimm(zyl(0.07, 0.07, 0.86, 24), 'eisen', [0, 0, 0], [90, 0, 0]);
  const wippe = balken.fertig();
  wippe.position.set(BX, BY, 0);
  b.gruppe.add(wippe);

  // Kolben mit Stange
  const k = new Bau();
  k.nimm(zyl(ri - 0.012, ri - 0.012, 0.14, 56), 'eisen');
  k.nimm(ring(ri - 0.02, 0.022, 56, 10), 'seil', [0, 0.055, 0], [90, 0, 0]);
  k.nimm(zyl(0.038, 0.038, 1.12, 20), 'stahl', [0, 0.62, 0]);
  k.nimm(kasten(0.12, 0.1, 0.1, 0.02), 'eisen', [0, 1.17, 0]);
  const kolben = k.fertig();
  b.gruppe.add(kolben);
  // Pumpenstange mit Gewicht und Eimerkolben
  const p = new Bau();
  p.nimm(zyl(0.19, 0.19, 0.12, 36), 'leder', [0, 0, 0]);
  p.nimm(zyl(0.032, 0.032, 2.55, 16), 'holz', [0, 1.3, 0]);
  p.nimm(kasten(0.42, 0.34, 0.34, 0.03), 'guss', [0, 2.35, 0]);
  const pumpe = p.fertig();
  b.gruppe.add(pumpe);
  const kette = (): THREE.Mesh => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 1, 8),
      neuerStoff('metall', { farbe: '#6d6e70', farbe2: '#4c4d50', p: [0.2, 0, 0, 0], rau: 0.5 }),
    );
    m.castShadow = true;
    b.gruppe.add(m);
    return m;
  };
  const kl = kette(),
    kr = kette();

  // Dampf und Wasser
  const dampfstoff = new THREE.MeshStandardMaterial({
    color: '#eef2f4',
    transparent: true,
    opacity: 0.5,
    roughness: 1,
    depthWrite: false,
    emissive: '#8d979c',
    emissiveIntensity: 0.35,
  });
  const dampf = new THREE.Mesh(new THREE.CylinderGeometry(ri - 0.01, ri - 0.01, 1, 44), dampfstoff);
  dampf.renderOrder = 3;
  b.gruppe.add(dampf);
  const wasserstoff = (): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({
      color: '#4c6b75',
      roughness: 0.12,
      metalness: 0,
      transparent: true,
      opacity: 0.86,
    });
  const saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 1, 32), wasserstoff());
  b.gruppe.add(saeule);
  const lauf = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.36), wasserstoff());
  lauf.position.set(PX + 0.62, 2.06, 0);
  b.gruppe.add(lauf);
  const strahlN = 70,
    z = zufall(5);
  const spritzer = new Float32Array(strahlN * 3),
    phase = Array.from({ length: strahlN }, () => [z(), z() * 6.28, z()] as const);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(spritzer, 3));
  const spray = new THREE.Points(
    sg,
    new THREE.PointsMaterial({ color: '#cfe6ee', size: 0.035, transparent: true, opacity: 0.9 }),
  );
  spray.frustumCulled = false;
  b.gruppe.add(spray);

  // Zwei Ausbaustufen
  const nBau = new Bau();
  nBau.nimm(huelse(0.34, 0.3, 0.5), 'holz', [-1.05, 4.35, -0.15]);
  nBau.nimm(zyl(0.31, 0.31, 0.03, 36), 'holz', [-1.05, 4.13, -0.15]);
  for (const y of [4.22, 4.48]) nBau.nimm(ring(0.345, 0.014, 44, 8), 'eisen', [-1.05, y, -0.15], [90, 0, 0]);
  for (const x of [-1.3, -0.8]) nBau.nimm(stab([x, 0, -0.4], [x, 4.12, -0.3], 0.05), 'holzDunkel');
  nBau.nimm(
    rohr(
      [
        [-1.05, 4.12, -0.15],
        [-1.05, 2.4, -0.12],
        [-1.0, 2.14, -0.05],
        [-0.7, 2.13, 0],
        [-0.4, 2.13, 0],
      ],
      0.04,
      { spannung: 0.3 },
    ),
    'kupfer',
  );
  const newcomen = nBau.fertig();
  const wBau = new Bau();
  wBau.nimm(huelse(0.44, 0.4, 0.72), 'holz', [-1.35, 0.98, 0.2]);
  wBau.nimm(zyl(0.41, 0.41, 0.04, 40), 'holz', [-1.35, 0.64, 0.2]);
  for (const y of [0.76, 1.22]) wBau.nimm(ring(0.445, 0.014, 44, 8), 'eisen', [-1.35, y, 0.2], [90, 0, 0]);
  for (const [x, zz] of [
    [-1.6, 0],
    [-1.1, 0],
    [-1.6, 0.42],
    [-1.1, 0.42],
  ])
    wBau.nimm(kasten(0.1, 0.62, 0.1, 0.01), 'holzDunkel', [x!, 0.31, zz!]);
  wBau.nimm(zyl(0.17, 0.17, 0.62, 36), 'kupferNeu', [-1.35, 1.08, 0.2]);
  wBau.nimm(
    rohr(
      [
        [-1.35, 1.36, 0.2],
        [-1.35, 1.9, 0.2],
        [-1.2, 2.13, 0.1],
        [-0.8, 2.13, 0],
        [-0.4, 2.13, 0],
      ],
      0.05,
      { spannung: 0.3 },
    ),
    'kupferNeu',
  );
  // Mantel, der den Zylinder warm hält
  wBau.nimm(
    dreh(
      [
        [ra + 0.01, yu + 0.1],
        [ra + 0.07, yu + 0.1],
        [ra + 0.07, yo - 0.1],
        [ra + 0.01, yo - 0.1],
      ],
      60,
      { von, bis },
    ),
    'holzHell',
  );
  const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.395, 0.395, 0.03, 40), wasserstoff());
  wt.position.set(-1.35, 1.24, 0.2);
  const watt = wBau.fertig();
  watt.add(wt);
  watt.visible = false;
  b.gruppe.add(newcomen, watt);

  // Hähne
  // Der Hebel schwingt nach rechts und unten, das Schild hängt deshalb links vom Hahn
  const hebel = (x: number, y: number, name: string, schild: [number, number, number]): THREE.Group => {
    const g = new THREE.Group();
    const h = new Bau();
    h.nimm(zyl(0.05, 0.05, 0.16, 20), 'messing', [0, 0, 0], [90, 0, 0]);
    h.nimm(
      rohr(
        [
          [0, 0, 0.09],
          [0.05, 0, 0.11],
          [0.4, 0, 0.11],
        ],
        0.022,
      ),
      'eisen',
    );
    h.nimm(zyl(0.036, 0.036, 0.16, 16), 'holz', [0.44, 0, 0.11], [0, 0, 90]);
    g.add(h.fertig());
    g.position.set(x, y, 0.1);
    const s = blatt(0.5, 0.18, 320, (c, w, hh) => {
      c.fillStyle = '#1a1f24';
      c.font = `600 ${hh * 0.68}px 'Geologica Variable', sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(name, w / 2, hh / 2);
    });
    s.position.set(...schild);
    b.gruppe.add(g, s);
    return g;
  };
  const hd = hebel(0.16, 1.86, 'Dampf', [-0.14, 1.72, 0.46]),
    hk = hebel(-0.66, 2.13, 'Wasser', [-0.99, 1.94, 0.16]);
  let winkelD = -70 * GRAD,
    winkelK = -70 * GRAD,
    lauft = 0;

  let zuletztGemeldet = 0;
  b.art = (a) => {
    b.lage = neu(a);
    newcomen.visible = a === 'newcomen';
    watt.visible = a === 'watt';
    u.anstoss();
  };
  b.bewege = (dt, t) => {
    const l = b.lage;
    laufe(l, dt);
    const y = Y0 + 0.07 + l.x * WEG;
    kolben.position.y = y;
    const wi = ((l.x - 0.5) * WEG) / ARM;
    wippe.rotation.z = -wi;
    const kopf = y + 1.2;
    kl.position.set(0, (kopf + BY) / 2, 0);
    kl.scale.y = Math.max(0.01, BY - kopf);
    const py = 0.36 + (1 - l.x) * WEG;
    pumpe.position.set(PX, py, 0);
    kr.position.set(PX, (py + 2.55 + BY) / 2, 0);
    kr.scale.y = Math.max(0.01, BY - py - 2.55);
    const h = y - 0.07 - (yu + 0.06);
    dampf.position.y = yu + 0.06 + h / 2;
    dampf.scale.y = Math.max(0.001, h);
    const dichte = druck(l) / 1e5;
    dampfstoff.opacity = daempfe(dampfstoff.opacity, Math.min(0.62, dichte * 0.5), 9, dt);
    // Wasser über dem Pumpenkolben steigt mit ihm; es läuft nur beim Heben über
    const steigt = l.v < -0.02;
    lauft = daempfe(lauft, steigt ? 1 : 0, steigt ? 6 : 1.6, dt);
    const ho = 2.08 - (py + 0.06);
    saeule.position.set(PX, py + 0.06 + ho / 2, 0);
    saeule.scale.y = Math.max(0.001, ho);
    lauf.scale.y = 0.05 + lauft;
    lauf.position.y = 2.03 + lauft * 0.04;
    spray.visible = l.kalt && l.art === 'newcomen';
    if (spray.visible) {
      phase.forEach(([a, w, c], i) => {
        const q = (t * (1.1 + c * 0.5) + a) % 1;
        const rr = 0.05 + q * 0.28 * (0.4 + c);
        spritzer.set(
          [
            Math.cos(w) * rr,
            yu + 0.1 + Math.max(0.02, h * 0.9) * (1 - (2 * q - 1) ** 2) * (0.4 + c * 0.6),
            Math.sin(w) * rr,
          ],
          i * 3,
        );
      });
      sg.getAttribute('position').needsUpdate = true;
    }
    winkelD = daempfe(winkelD, l.dampf ? 0 : -70 * GRAD, 16, dt);
    winkelK = daempfe(winkelK, l.kalt ? 0 : -70 * GRAD, 16, dt);
    hd.rotation.z = winkelD;
    hk.rotation.z = winkelK;
    // links neben dem Zylinder, damit der Kolben frei bleibt
    b.schild('druck', `innen ${zahl(dichte, 1)} bar`, [-0.46, yu + 0.32, 0.45], dichte < 0.5, true);
    b.schild('luft', 'Luft drückt, 1 bar', [-0.46, y + 0.42, 0.45], false, true);
    schein.intensity = 4.4 + Math.sin(t * 9) * 0.5 + Math.sin(t * 23) * 0.4;
    if (t - zuletztGemeldet > 0.08 || t < zuletztGemeldet) {
      zuletztGemeldet = t;
      b.melde?.(l);
    }
    return true;
  };
  return b;
}
