import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { daempfe, klemme } from '../../three/buehne.ts';
import {
  Bau,
  GRAD,
  blatt,
  dreh,
  extr,
  huelse,
  kasten,
  kreis,
  ring,
  rohr,
  rundum,
  zyl,
  type P2,
  type V3,
} from '../../three/kit.ts';
import { stab } from '../../three/landschaft.ts';
import { neuerStoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { Schreiber, Schreibspur } from '../flaeche.tsx';
import {
  LAMPE,
  UEBERSETZUNG,
  effektiv,
  generator,
  kurbelzahl,
  lampenleistung,
  laufeGenerator,
  type Generator,
} from '../modelle/elektrisch.ts';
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
    licht: 'Bring die Lampe zum vollen Leuchten, ohne sie durchzubrennen.',
    last: 'Öffne bei gleicher Kraft den Stromkreis und schließe ihn wieder. Beobachte die Drehzahl.',
    windungen: 'Erreiche volles Licht mit höchstens der halben Drehzahl.',
  },
  erklaerung: [
    'Ein ruhender Magnet bewirkt in der Spule nichts. Erst wenn er sich dreht und das Feld in der Spule wechselt, entsteht Spannung. Je schneller der Wechsel und je mehr Windungen, desto höher wird sie.',
    'Bei jeder halben Drehung kehrt sich das Feld um, und mit ihm die Spannung. So entsteht Wechselstrom, ganz von selbst. Im Stromnetz geschieht das fünfzigmal in der Sekunde.',
    'Schließt du den Stromkreis, wird das Kurbeln schwer. Der Strom in der Spule baut ein eigenes Magnetfeld auf, das den Magneten bremst. Jedes Watt Licht muss deine Hand zuerst leisten, dazu die Wärme im Draht.',
    'In Kraftwerken ist alles größer, das Prinzip bleibt. Dampf, Wasser oder Wind ersetzen die Hand. Nur Solarzellen kommen ohne drehende Magnete aus.',
  ],
  vereinfacht:
    'Der Magnet hat ein Polpaar und ein gleichmäßiges Feld. Dass sich die Spule selbst magnetisiert, bleibt außer Acht. Die Lampe hat hier immer denselben Widerstand, ein echter Glühfaden leitet kalt viel besser.',
  quellen: ['faraday-1832', 'hughes-1983', 'carlson-2013'],
};

interface Bank extends Werkbank {
  g: Generator;
  spur: Schreibspur;
  kaputt: boolean;
  wickle(n: number): void;
  melde: ((g: Generator, hell: number) => void) | null;
}

export default function GeneratorVersuch() {
  const { loese } = useLabor();
  const spur = useMemo(() => new Schreibspur(260), []);
  const r = useProgramm<Bank>((u) => baue(u, spur));
  const [g, setG] = useState<Generator>(generator);
  const [kaputt, setKaputt] = useState(false);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Gib mit dem Regler Kraft auf die Kurbel.',
  });
  const merk = useRef({ hellSeit: 0, bestens: Infinity, offen: 0, vorOffen: 0, heiss: 0 });

  const setze = (w: Partial<Generator>): void => {
    const p = r.p.current;
    if (!p) return;
    Object.assign(p.g, w);
    if (w.windungen) p.wickle(w.windungen);
    setG({ ...p.g });
    p.u.anstoss();
  };
  useEffect(() => {
    const p = r.p.current;
    if (!p) return;
    p.melde = (l, dt) => {
      setG({ ...l });
      const m = merk.current,
        P = lampenleistung(l),
        n = kurbelzahl(l);
      if (l.zu && !p.kaputt && P >= LAMPE.watt * 0.9 && P < LAMPE.watt * 1.9) {
        m.hellSeit += dt;
        if (m.hellSeit > 1.2) {
          if (m.bestens === Infinity)
            setBefund({
              text: `Volles Licht bei ${zahl(Math.round(n))} Umdrehungen der Kurbel in der Minute.`,
              art: 'gut',
            });
          loese('licht');
          if (n <= m.bestens * 0.5) loese('windungen');
          m.bestens = Math.max(1, Math.max(m.bestens === Infinity ? 0 : m.bestens, n));
        }
      } else m.hellSeit = 0;
      m.heiss = P > LAMPE.watt * 2.3 ? m.heiss + dt : 0;
      if (m.heiss > 0.8 && !p.kaputt) {
        p.kaputt = true;
        l.zu = false;
        setKaputt(true);
        klang('bruch');
        setBefund({
          text: 'Durchgebrannt. Der Glühfaden hat mehr als das Doppelte seiner Leistung abbekommen. Setze eine neue Lampe ein und kurble sanfter.',
          art: 'schlecht',
        });
      }
      if (!l.zu && m.vorOffen > 5 && n > m.vorOffen * 1.35) m.offen = n;
    };
    return () => void (p.melde = null);
  }, [r.da, r.p, loese]);

  const schalte = (zu: boolean): void => {
    const m = merk.current;
    klang('schalter');
    if (!zu) {
      m.vorOffen = kurbelzahl(g);
      m.offen = 0;
      setBefund({
        text: 'Kein Strom, keine Bremse. Mit derselben Kraft dreht die Kurbel jetzt viel schneller. Schließe den Kreis wieder.',
      });
    } else if (m.offen) {
      loese('last');
      setBefund({
        text: `Von ${zahl(Math.round(m.offen))} fällt die Kurbel zurück auf etwa ${zahl(Math.round(m.vorOffen))} Umdrehungen. Diese Bremse ist der Preis für das Licht.`,
        art: 'gut',
      });
      m.offen = 0;
    }
    setze({ zu });
  };
  const P = lampenleistung(g),
    hand = g.hand * 0.15 * (g.w / UEBERSETZUNG);
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Handgenerator mit ${g.windungen} Windungen und ${g.lampen === 2 ? 'zwei Lampen' : 'einer Lampe'}. Die Kurbel macht ${Math.round(kurbelzahl(g))} Umdrehungen in der Minute.`}
        />
      </Tisch>
      <Griffe>
        <Regler
          label="Kraft an der Kurbel"
          wert={g.hand}
          min={0}
          max={16}
          schritt={0.5}
          text={`${zahl(g.hand, 1)} N`}
          onWert={(hand) => setze({ hand })}
        />
        {kaputt ? (
          <Knopf
            art="haupt"
            onClick={() => {
              r.p.current!.kaputt = false;
              merk.current.heiss = 0;
              setKaputt(false);
              setze({ zu: true, hand: 0 });
              setBefund({ text: 'Neue Lampe eingesetzt.' });
            }}
          >
            Neue Lampe einsetzen
          </Knopf>
        ) : (
          <Schalter an={g.zu} onWechsel={schalte}>
            Stromkreis geschlossen
          </Schalter>
        )}
      </Griffe>
      <Steuerung>
        <Schreiber spur={spur} max={30} einheit="V" label="Verlauf der Spannung an der Spule" />
        <Messwerte>
          <Messwert name="Spannung" wert={zahl(effektiv(g.volt), 1)} einheit="V" />
          <Messwert name="Strom" wert={zahl(effektiv(g.ampere), 2)} einheit="A" />
          <Messwert name="Deine Hand leistet" wert={zahl(hand, 1)} einheit="W" />
          <Messwert
            name="Je Lampe"
            wert={zahl(P, 1)}
            einheit="W"
            anteil={P / LAMPE.watt / 1.5}
            warnung={P > LAMPE.watt * 1.9}
          />
          <Messwert name="Kurbel" wert={zahl(Math.round(kurbelzahl(g)))} einheit="U/min" />
          <Messwert name="Magnet" wert={zahl(g.w / (2 * Math.PI), 1)} einheit="Hz" />
        </Messwerte>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Aufbau">
          <Regler
            label="Windungen"
            wert={g.windungen}
            min={100}
            max={600}
            schritt={100}
            onWert={(windungen) => setze({ windungen })}
          />
          <Segmente
            label="Lampen"
            wert={String(g.lampen)}
            optionen={[
              { wert: '1', name: 'Eine Lampe' },
              { wert: '2', name: 'Zwei Lampen' },
            ]}
            onWahl={(v) => setze({ lampen: Number(v) as 1 | 2 })}
          />
        </Gruppe>
      </Steuerung>
    </>
  );
}

const MX = 0.55,
  MY = 1.12;
/** Glühlampe mit Fassung; liefert den Fadenstoff zum Leuchten */
function lampe(): {
  g: THREE.Group;
  faden: THREE.MeshStandardMaterial;
  licht: THREE.PointLight;
  kolben: THREE.MeshStandardMaterial;
  schein: THREE.Sprite;
} {
  const b = new Bau();
  b.nimm(zyl(0.24, 0.24, 0.06, 40), 'holzDunkel', [0, 0.03, 0]);
  b.nimm(zyl(0.1, 0.095, 0.2, 32), 'messing', [0, 0.15, 0]);
  for (let i = 0; i < 4; i++) b.nimm(ring(0.1, 0.007, 36, 8), 'messing', [0, 0.1 + i * 0.035, 0], [90, 0, 0]);
  b.nimm(zyl(0.028, 0.028, 0.16, 14), 'glas', [0, 0.32, 0]);
  for (const s of [-1, 1]) b.nimm(stab([s * 0.012, 0.36, 0], [s * 0.075, 0.56, 0], 0.005, 6), 'eisen');
  const faden = new THREE.MeshStandardMaterial({
    color: '#4a4038',
    emissive: '#ffb45e',
    emissiveIntensity: 0,
    toneMapped: true,
  });
  const p: V3[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    p.push([
      -0.075 + t * 0.15,
      0.56 + Math.sin(t * Math.PI) * 0.03 + Math.sin(t * 58) * 0.012,
      Math.cos(t * 58) * 0.012,
    ]);
  }
  b.nimm(rohr(p, 0.0045, { seg: 6 }), faden);
  const kolben = neuerStoff('glas', { deckkraft: 0.14 });
  b.nimm(
    dreh(
      [
        [0.075, 0.24],
        [0.085, 0.33],
        [0.16, 0.45],
        [0.215, 0.58],
        [0.205, 0.71],
        [0.14, 0.81],
        [0.05, 0.85],
        [0, 0.853],
      ],
      44,
    ),
    kolben,
  );
  const g = b.fertig();
  const licht = new THREE.PointLight('#ffb870', 0, 7, 1.7);
  licht.position.set(0, 0.6, 0.05);
  g.add(licht);
  // Überstrahlung im Kolben, wie sie Auge und Kamera sehen
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d')!,
    v = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, 'rgba(255,236,200,1)');
  v.addColorStop(0.18, 'rgba(255,196,120,.55)');
  v.addColorStop(1, 'rgba(255,170,90,0)');
  c.fillStyle = v;
  c.fillRect(0, 0, 64, 64);
  const schein = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(cv),
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    }),
  );
  schein.position.set(0, 0.58, 0.02);
  schein.scale.setScalar(0.95);
  g.add(schein);
  return { g, faden, licht, kolben, schein };
}

function baue(u: Parameters<typeof werkbank>[0], spur: Schreibspur): Bank {
  const b = werkbank(u, {
    blick: [0.16, 0.34, 1],
    ziel: [0.18, 0.92, 0],
    rahmen: [2.62, 1.42],
    neigung: [0.7, 1.5],
    licht: [-2.4, 3.6, 3],
    belichtung: 1.12,
  }) as Bank;
  b.g = generator();
  b.spur = spur;
  b.kaputt = false;
  const f = new Bau();
  f.nimm(kasten(5.0, 0.14, 1.9, 0.03), 'holz', [0.15, 0.07, 0]);
  // Schwungrad-Bock
  const RX = -1.35,
    RY = 1.16,
    RZ = -0.42,
    RR = 0.86;
  for (const z of [RZ - 0.2, RZ + 0.2]) {
    f.nimm(
      extr(
        [
          [-0.36, 0],
          [0.36, 0],
          [0.1, 1.02],
          [0.1, 1.16],
          [-0.1, 1.16],
          [-0.1, 1.02],
        ],
        0.06,
        { fase: 0.01 },
      ),
      'holzDunkel',
      [RX, 0.14, z],
    );
    f.nimm(zyl(0.075, 0.075, 0.08, 24), 'messing', [RX, RY, z], [90, 0, 0]);
  }
  // Joch mit zwei Schenkeln und Polschuhen
  const poly: P2[] = [];
  const RL = 0.47;
  for (let i = -10; i <= 10; i++) poly.push([RL * Math.cos((i / 10) * 0.95), RL * Math.sin((i / 10) * 0.95)]);
  poly.push([0.66, 0.36], [0.66, -0.36]);
  for (const s of [-1, 1]) {
    f.nimm(
      extr(
        poly.map(([x, y]): P2 => [x * s, y]),
        0.56,
        { fase: 0.01 },
      ),
      'guss',
      [MX, MY, 0.22],
    );
    f.nimm(zyl(0.16, 0.16, 0.42, 32), 'guss', [MX + s * 0.86, MY, 0.22], [0, 0, 90]);
    f.nimm(kasten(0.16, 1.16, 0.44, 0.02, 'y'), 'guss', [MX + s * 1.14, 0.66, 0.22]);
    f.nimm(zyl(0.3, 0.3, 0.025, 40), 'holzDunkel', [MX + s * 0.69, MY, 0.22], [0, 0, 90]);
    f.nimm(zyl(0.3, 0.3, 0.025, 40), 'holzDunkel', [MX + s * 1.045, MY, 0.22], [0, 0, 90]);
  }
  f.nimm(kasten(2.44, 0.16, 0.44, 0.02), 'guss', [MX, 0.22, 0.22]);
  // Lagerböcke der Magnetwelle
  for (const z of [-0.24, 0.66]) {
    f.nimm(kasten(0.14, 0.92, 0.06, 0.01, 'y'), 'messing', [MX, 0.6, z]);
    f.nimm(zyl(0.09, 0.09, 0.08, 28), 'messing', [MX, MY, z], [90, 0, 0]);
  }
  // Riemen um beide Scheiben
  const rk = RR / UEBERSETZUNG + 0.012,
    dx = MX - RX,
    dy = MY - RY,
    ab = Math.hypot(dx, dy);
  const al = Math.acos((RR - rk) / ab),
    ba = Math.atan2(dy, dx);
  const riemen: V3[] = [];
  for (let i = 0; i <= 40; i++) {
    const w = ba + al + (i / 40) * (2 * Math.PI - 2 * al);
    riemen.push([RX + RR * Math.cos(w), RY + RR * Math.sin(w), RZ]);
  }
  for (let i = 0; i <= 12; i++) {
    const w = ba - al + (i / 12) * 2 * al;
    riemen.push([MX + rk * Math.cos(w), MY + rk * Math.sin(w), RZ]);
  }
  f.nimm(rohr(riemen, 0.02, { zu: true, stuecke: 220, seg: 8, spannung: 0.1 }), 'leder');
  // Leitungen
  const kabel = neuerStoff('gewebe', { farbe: '#7a3b30', farbe2: '#5e2b23', skala: 5, relief: 0.4 });
  f.nimm(
    rohr(
      [
        [MX + 1.05, 0.86, 0.5],
        [MX + 1.3, 0.5, 0.62],
        [1.72, 0.17, 0.72],
        [1.9, 0.17, 0.66],
      ],
      0.018,
    ),
    kabel,
  );
  f.nimm(
    rohr(
      [
        [MX - 1.05, 0.86, 0.5],
        [MX - 1.05, 0.35, 0.74],
        [MX - 0.6, 0.17, 0.84],
        [0.95, 0.17, 0.84],
        [1.22, 0.17, 0.8],
      ],
      0.018,
    ),
    kabel,
  );
  f.nimm(
    rohr(
      [
        [1.68, 0.17, 0.8],
        [2.0, 0.17, 0.84],
        [2.32, 0.17, 0.66],
      ],
      0.018,
    ),
    kabel,
  );
  f.nimm(
    rohr(
      [
        [1.95, 0.17, 0.5],
        [1.8, 0.17, 0.1],
        [1.93, 0.17, -0.3],
      ],
      0.016,
    ),
    kabel,
  );
  f.nimm(
    rohr(
      [
        [2.32, 0.17, 0.5],
        [2.5, 0.17, 0.1],
        [2.3, 0.17, -0.3],
      ],
      0.016,
    ),
    kabel,
  );
  // Messerschalter
  f.nimm(kasten(0.56, 0.05, 0.2, 0.01), 'schwarz', [1.45, 0.165, 0.8]);
  for (const x of [1.25, 1.65]) f.nimm(kasten(0.05, 0.12, 0.08, 0.008), 'kupferNeu', [x, 0.24, 0.8]);
  b.gruppe.add(f.fertig());

  const messer = new THREE.Group();
  const mb = new Bau();
  mb.nimm(kasten(0.4, 0.035, 0.03, 0.004), 'kupferNeu', [0.2, 0, 0]);
  mb.nimm(zyl(0.028, 0.034, 0.17, 18), 'schwarz', [0.44, 0.075, 0]);
  messer.add(mb.fertig());
  messer.position.set(1.25, 0.28, 0.8);
  b.gruppe.add(messer);

  // Schwungrad mit Kurbel
  const rad = new THREE.Group();
  const rb = new Bau();
  rb.nimm(huelse(RR - 0.005, RR - 0.12, 0.11, 72), 'holzDunkel', [0, 0, 0], [90, 0, 0]);
  rb.nimm(ring(RR - 0.005, 0.03, 90, 8), 'holzDunkel', [0, 0, 0.055]);
  rb.nimm(ring(RR - 0.005, 0.03, 90, 8), 'holzDunkel', [0, 0, -0.055]);
  rundum(6, (w) =>
    rb.nimm(
      stab([0, 0, 0], [Math.cos(w * GRAD) * (RR - 0.1), Math.sin(w * GRAD) * (RR - 0.1), 0], 0.034, 12),
      'holzHell',
    ),
  );
  rb.nimm(zyl(0.12, 0.12, 0.15, 32), 'holzDunkel', [0, 0, 0], [90, 0, 0]);
  rb.nimm(zyl(0.04, 0.04, 0.86, 20), 'stahl', [0, 0, 0.16], [90, 0, 0]);
  rb.nimm(kasten(0.6, 0.09, 0.05, 0.02), 'eisen', [0.26, 0, 0.58]);
  rb.nimm(zyl(0.045, 0.052, 0.3, 24), 'holzHell', [0.5, 0, 0.75], [90, 0, 0]);
  rad.add(rb.fertig());
  rad.position.set(RX, RY, RZ);
  b.gruppe.add(rad);

  // Magnet: heller Nordpol, dunkler Südpol
  const hell = neuerStoff('metall', { farbe: '#dfe3e0', farbe2: '#c4cac6', p: [0.05, 0, 0, 0], rau: 0.42 }),
    dunkel = neuerStoff('metall', { farbe: '#3c454c', farbe2: '#2a3137', p: [0.05, 0, 0, 0], rau: 0.42 });
  const mag = new THREE.Group();
  const mg = new Bau();
  const halb = (von: number): P2[] =>
    Array.from({ length: 33 }, (_, i): P2 => [
      0.42 * Math.cos(von + (i / 32) * Math.PI),
      0.42 * Math.sin(von + (i / 32) * Math.PI),
    ]);
  mg.nimm(extr(halb(-Math.PI / 2), 0.56, { fase: 0.012 }), hell);
  mg.nimm(extr(halb(Math.PI / 2), 0.56, { fase: 0.012 }), dunkel);
  mg.nimm(zyl(0.035, 0.035, 1.42, 20), 'stahl', [0, 0, -0.14], [90, 0, 0]);
  mg.nimm(extr(kreis(RR / UEBERSETZUNG, 40), 0.1, { fase: 0.008 }), 'holzDunkel', [0, 0, RZ - 0.22]);
  mag.add(mg.fertig());
  for (const [t, s, ff, gg] of [
    ['N', 1, '#1a1f24', '#dfe3e0'],
    ['S', -1, '#e4e8e5', '#3c454c'],
  ] as const) {
    const m = blatt(
      0.2,
      0.2,
      96,
      (c, w) => {
        c.fillStyle = ff;
        c.font = `700 ${w * 0.86}px 'Geologica Variable', sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(t, w / 2, w * 0.54);
      },
      { farbe: gg, rau: 0.5 },
    );
    m.position.set(s * 0.22, 0, 0.284);
    m.castShadow = false;
    mag.add(m);
  }
  mag.position.set(MX, MY, 0.22);
  b.gruppe.add(mag);

  // Spulen
  const spulen = new THREE.Group();
  b.gruppe.add(spulen);
  b.wickle = (n) => {
    for (const k of [...spulen.children]) {
      (k as THREE.Mesh).geometry?.dispose();
      k.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      spulen.remove(k);
    }
    const w = new Bau();
    const lagen = n / 100;
    for (const s of [-1, 1])
      for (let l = 0; l < lagen; l++) {
        // Außen sichtbare Lage fein, innere nur als Körper
        if (l < lagen - 1) continue;
        const r0 = 0.172 + l * 0.021;
        w.nimm(huelse(r0 - 0.004, 0.16, 0.325, 40), 'kupferNeu', [MX + s * 0.868, MY, 0.22], [0, 0, 90]);
        for (let i = 0; i < 15; i++)
          w.nimm(ring(r0, 0.0118, 44, 8), 'kupferNeu', [MX + s * (0.714 + i * 0.0222), MY, 0.22], [0, 90, 0]);
      }
    spulen.add(w.fertig());
    u.anstoss();
  };
  b.wickle(b.g.windungen);

  const l1 = lampe(),
    l2 = lampe();
  l1.g.position.set(2.12, 0.14, 0.56);
  l2.g.position.set(2.12, 0.14, -0.42);
  b.gruppe.add(l1.g, l2.g);

  let kipp = 0,
    seit = 0,
    glanz = 0;
  b.bewege = (dt) => {
    const g = b.g;
    // Kleine Schritte für eine glatte Kurve auf dem Schreiber
    for (let i = 0; i < 4; i++) {
      laufeGenerator(g, dt / 4);
      spur.schreibe(g.spannung);
    }
    mag.rotation.z = -g.winkel;
    rad.rotation.z = -g.winkel / UEBERSETZUNG;
    kipp = daempfe(kipp, g.zu ? 0 : 0.95, 12, dt);
    messer.rotation.z = kipp;
    const P = b.kaputt ? 0 : lampenleistung(g) / LAMPE.watt;
    glanz = daempfe(glanz, P, 9, dt);
    const hellig = Math.pow(klemme(glanz, 0, 2.6), 1.7);
    for (const [i, l] of [l1, l2].entries()) {
      const an = i < g.lampen;
      l.g.visible = an;
      l.faden.emissiveIntensity = an ? hellig * 9 : 0;
      l.faden.emissive.setHSL(0.045 + Math.min(0.07, glanz * 0.05), 1, 0.5 + Math.min(0.2, glanz * 0.12));
      l.licht.intensity = an ? hellig * 5 : 0;
      l.schein.material.opacity = an ? Math.min(1, hellig * 0.85) : 0;
      l.kolben.color.set(b.kaputt ? '#2c2622' : '#ffffff');
      l.kolben.opacity = b.kaputt ? 0.6 : 0.14;
    }
    b.schild('volt', `${zahl(effektiv(g.volt), 1)} V`, [MX, MY + 0.72, 0.22], effektiv(g.volt) > 5);
    seit += dt;
    if (seit > 0.09) {
      b.melde?.(g, seit);
      seit = 0;
    }
    return true;
  };
  return b;
}
