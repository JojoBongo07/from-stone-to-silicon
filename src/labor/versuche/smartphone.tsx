import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { epochen, epochenfarbe, tech } from '../../content/data.ts';
import { klang, type Klang } from '../../core/klang.ts';
import { href } from '../../core/router.ts';
import { HEUTE, datumKurz, jahrAchse } from '../../core/time.ts';
import { zufall } from '../../core/zufall.ts';
import { daempfe, sanft } from '../../three/buehne.ts';
import {
  Bau,
  blatt,
  extr,
  huelse,
  kasten,
  rechteck,
  rundeck,
  zahnrad,
  zyl,
  type P2,
  type V3,
} from '../../three/kit.ts';
import { neuerStoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { TEIL, TEILE, WERKZEUGNAMEN, versuche, type TeilId, type Werkzeug } from '../modelle/smartphone.ts';
import { Befund, Griffe, Gruppe, Leinwand, Steuerung, Tisch, useLabor, useProgramm } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './smartphone.module.css';

export const text: VersuchsText = {
  aufgaben: {
    akku: 'Nimm den Akku heraus, ohne etwas zu beschädigen.',
    chip: 'Lege den Prozessor frei.',
    wurzel: 'Finde das Bauteil mit den ältesten Wurzeln.',
  },
  erklaerung: [
    'Fast nichts in diesem Gehäuse wurde für das Smartphone erfunden. Glas, Kupferdraht, Linsen, Batterie, Elektromagnet, Funk: Jedes Teil bringt seine eigene, oft jahrhundertealte Geschichte mit. Neu war, dass alles in eine Hand passte.',
    'Möglich wurde das, weil Bauteile schrumpften. Rechenwerk, Speicher, Kamera und Lagesensor entstehen heute mit denselben Verfahren auf Scheiben aus Silizium.',
    'Die Reihenfolge beim Zerlegen folgt der Gefahr. Der Akku speichert so viel Energie, dass ein Kurzschluss ihn in Brand setzen kann. Deshalb wird er zuerst getrennt und nie mit Metall gehebelt.',
    'Kleber macht Geräte dünn und dicht, aber schwer zu reparieren. Wie lange ein Telefon hält, entscheidet sich schon bei der Konstruktion.',
  ],
  vereinfacht:
    'Ein erfundenes, vereinfachtes Gerät. Echte Telefone haben mehrere Platinen, Antennen, mehr Kameras und Dutzende Schrauben. Der Prozessor ist hier ohne seine schwarze Kunststoffhülle zu sehen. Zerlege kein echtes Telefon ohne Anleitung.',
  quellen: ['merchant-2017', 'agar-2003', 'bookhagen-2020'],
};

/** Erst sichtbar, wenn dieses Teil abgenommen ist */
const VERDECKT: Partial<Record<TeilId, TeilId>> = Object.fromEntries([
  ...[
    'akkustecker',
    'displaykabel',
    'akku',
    'kamera',
    'lautsprecher',
    'motor',
    'buchse',
    'platine',
    'haube',
  ].map((t) => [t, 'display']),
  ...['prozessor', 'speicher', 'funk', 'sensor'].map((t) => [t, 'haube']),
]);
const sichtbar = (id: TeilId, fertig: ReadonlySet<TeilId>): boolean =>
  !VERDECKT[id] || fertig.has(VERDECKT[id]!);
const KLANG: Record<Werkzeug, Klang> = {
  finger: 'klick',
  dreher: 'tick',
  waerme: 'zisch',
  spatel: 'klick',
  pinzette: 'klick',
};
const aelteste = (id: TeilId): number => Math.min(...TEIL[id].tech.map((t) => tech(t)?.jahr ?? HEUTE), HEUTE);

interface Bank extends Werkbank {
  zustand(fertig: ReadonlySet<TeilId>, wahl: TeilId | null, zieh: number | null): void;
  schaden(art: 'glas' | 'brand' | 'kurzschluss' | null): void;
  tippe: ((id: TeilId) => void) | null;
}

export default function Smartphone() {
  const { loese } = useLabor();
  const r = useProgramm<Bank>(baue);
  const [werkzeug, setWerkzeug] = useState<Werkzeug>('finger');
  const [fertig, setFertig] = useState<ReadonlySet<TeilId>>(new Set());
  const [wahl, setWahl] = useState<TeilId | null>(null);
  const [zieh, setZieh] = useState<number | null>(null);
  const [schaeden, setSchaeden] = useState(0);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Wähle ein Werkzeug und tippe dann auf ein Teil. Als Erstes: ausschalten, die Taste sitzt rechts am Rand.',
  });
  const lage = useRef({ werkzeug, fertig, schaeden });
  lage.current = { werkzeug, fertig, schaeden };

  const tippe = (id: TeilId): void => {
    const l = lage.current;
    if (l.fertig.has(id)) {
      setWahl(id);
      setBefund({ text: `${TEIL[id].name}: ${TEIL[id].tut}` });
      return;
    }
    const a = versuche(id, l.werkzeug, l.fertig);
    if (a.ok) {
      const neu = new Set(l.fertig).add(id);
      klang(KLANG[l.werkzeug]);
      setFertig(neu);
      setWahl(id);
      setBefund({ text: `${TEIL[id].name}: ${a.text}`, art: 'gut' });
      if (id === 'akku' && !l.schaeden) loese('akku');
      if (id === 'prozessor') loese('chip');
      return;
    }
    setBefund({ text: a.text, art: 'schlecht' });
    klang(a.schaden ? (a.schaden === 'glas' ? 'bruch' : 'zisch') : 'dumpf');
    if (a.schaden) {
      setSchaeden((n) => n + 1);
      r.p.current?.schaden(a.schaden);
    }
  };
  useEffect(() => {
    const p = r.p.current;
    if (p) p.tippe = tippe;
  });
  useEffect(() => r.p.current?.zustand(fertig, wahl, zieh), [fertig, wahl, zieh, r.da, r.p]);

  const da = TEILE.filter((t) => sichtbar(t.id, fertig) && t.id !== 'gehaeuse');
  const T = wahl ? TEIL[wahl] : null;
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Smartphone auf einer Arbeitsmatte, ${fertig.size} von ${TEILE.length} Handgriffen erledigt.`}
        />
      </Tisch>
      <Griffe>
        <Segmente
          label="Werkzeug"
          wert={werkzeug}
          optionen={(Object.keys(WERKZEUGNAMEN) as Werkzeug[]).map((w) => ({
            wert: w,
            name: WERKZEUGNAMEN[w],
          }))}
          onWahl={setWerkzeug}
        />
        <Schalter an={zieh !== null} onWechsel={(an) => setZieh(an ? 1 : null)}>
          Explosionsansicht
        </Schalter>
        {zieh !== null && (
          <Regler
            label="Auseinanderziehen"
            wert={zieh}
            min={0}
            max={1}
            schritt={0.02}
            text={`${Math.round(zieh * 100)} %`}
            onWert={setZieh}
          />
        )}
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Teile">
          <ul className={s.teile}>
            {da.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => tippe(t.id)}
                  aria-pressed={wahl === t.id}
                  data-fertig={fertig.has(t.id) || undefined}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        </Gruppe>
        {T && T.tech.length > 0 && (
          <Gruppe titel={`Vorfahren: ${T.name}`}>
            <ul className={s.wurzeln}>
              {[...T.tech]
                .map((id) => tech(id)!)
                .filter(Boolean)
                .sort((a, b) => a.jahr - b.jahr)
                .map((t) => (
                  <li key={t.id} style={{ '--punkt': epochenfarbe(t.epoche).kreide } as React.CSSProperties}>
                    <a href={href('archiv', t.id)}>{t.name}</a> <small>{datumKurz(t.jahr)}</small>
                  </li>
                ))}
            </ul>
            <Knopf
              klein
              onClick={() => {
                const alt = Math.min(...TEILE.map((x) => aelteste(x.id)));
                if (aelteste(T.id) === alt) {
                  loese('wurzel');
                  setBefund({
                    text: `Stimmt. Kupfer haben Menschen schon vor mehr als zehntausend Jahren gehämmert. Heute leitet es auf der Platine jedes Signal.`,
                    art: 'gut',
                  });
                } else setBefund({ text: 'Es gibt ein Teil mit noch älteren Wurzeln.', art: 'schlecht' });
              }}
            >
              Dieses Teil hat die ältesten Wurzeln
            </Knopf>
          </Gruppe>
        )}
        <Gruppe titel="Wie alt ist ein Smartphone?">
          <Zeitstreifen aktiv={T?.tech ?? []} />
        </Gruppe>
        <Knopf
          icon="neustart"
          onClick={() => {
            setFertig(new Set());
            setWahl(null);
            setZieh(null);
            setSchaeden(0);
            r.p.current?.schaden(null);
            setBefund({ text: 'Ein neues Gerät liegt auf der Matte.' });
          }}
        >
          Neues Telefon
        </Knopf>
      </Steuerung>
    </>
  );
}

/** Alle beteiligten Techniken nach Alter; Farbe steht wie überall für die Epoche */
function Zeitstreifen({ aktiv }: { aktiv: string[] }) {
  const alle = useMemo(
    () =>
      [...new Set(TEILE.flatMap((t) => t.tech))]
        .map((id) => tech(id)!)
        .filter(Boolean)
        .sort((a, b) => a.jahr - b.jahr),
    [],
  );
  const x = (jahr: number): number =>
    12 + (1 - (Math.log10(HEUTE - jahr + 6) - 0.9) / (Math.log10(11500) - 0.9)) * 316;
  const reihen: number[] = [];
  return (
    <figure className={s.streifen}>
      <svg
        viewBox="0 0 340 124"
        role="img"
        aria-label={`${alle.length} Techniken aus ${epochen().length} Epochen, von ${datumKurz(alle[0]!.jahr)} bis ${datumKurz(alle.at(-1)!.jahr)}`}
      >
        {[-8000, 500, 1500, 1900, 2000].map((j) => (
          <g key={j}>
            <line x1={x(j)} x2={x(j)} y1={8} y2={102} />
            <text x={j === -8000 ? 0 : x(j)} y={118} textAnchor={j === -8000 ? 'start' : 'middle'}>
              {jahrAchse(j)}
            </text>
          </g>
        ))}
        {alle.map((t) => {
          const px = x(t.jahr);
          let k = 0;
          while (reihen[k] !== undefined && px - reihen[k]! < 13) k++;
          reihen[k] = px;
          const an = aktiv.includes(t.id);
          return (
            <circle
              key={t.id}
              cx={px}
              cy={94 - k * 13}
              r={an ? 6 : 4}
              fill={epochenfarbe(t.epoche).kreide}
              opacity={aktiv.length && !an ? 0.3 : 1}
            >
              <title>{`${t.name}, ${datumKurz(t.jahr)}`}</title>
            </circle>
          );
        })}
      </svg>
      <figcaption className="lese">
        Jeder Punkt ist eine Technik, ohne die es dieses Telefon nicht gäbe. Der Abstand wächst nach links
        stark an: Vier Fünftel des Streifens zeigen die letzten 2000 Jahre.
      </figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------- Modell

const TX = -0.72;
/** Lage im Telefon (relativ zur Platine für alles, was darauf sitzt) und Ablageplatz auf der Matte */
const PX = 0.17,
  PZ = -0.18;
const ORT: Record<TeilId, { heim: V3; ziel: V3; schicht: number }> = {
  strom: { heim: [TX + 0.735, 0.1, -0.5], ziel: [TX + 0.725, 0.1, -0.5], schicht: 0 },
  schrauben: { heim: [TX, 0.1, 1.5], ziel: [2.62, 0.05, -1.42], schicht: 0.5 },
  display: { heim: [TX, 0.2, 0], ziel: [-2.4, 0.03, 0], schicht: 7 },
  akkustecker: {
    heim: [TX + PX - 0.02, 0.105, PZ + 0.3],
    ziel: [TX + PX - 0.02, 0.16, PZ + 0.34],
    schicht: 3,
  },
  displaykabel: {
    heim: [TX + PX + 0.33, 0.105, PZ + 0.72],
    ziel: [TX + PX + 0.33, 0.17, PZ + 0.8],
    schicht: 3,
  },
  akku: { heim: [TX - 0.19, 0.092, 0.34], ziel: [1.86, 0.05, 0.72], schicht: 1.6 },
  kamera: { heim: [TX - 0.38, 0.115, -1.12], ziel: [1.72, 0.09, -1.18], schicht: 3.4 },
  lautsprecher: { heim: [TX + 0.4, 0.085, 1.22], ziel: [2.78, 0.05, 0.28], schicht: 1.4 },
  motor: { heim: [TX - 0.42, 0.085, 1.22], ziel: [2.78, 0.05, 0.74], schicht: 1.4 },
  buchse: { heim: [TX, 0.085, 1.31], ziel: [2.78, 0.05, 1.22], schicht: 1.4 },
  platine: { heim: [TX + PX, 0.07, PZ], ziel: [0.82, 0.03, 0], schicht: 2.6 },
  haube: { heim: [0.0, 0.045, -0.62], ziel: [2.55, 0.035, -1.02], schicht: 5.4 },
  prozessor: { heim: [0.17, 0.032, -0.62], ziel: [1.72, 0.03, -0.42], schicht: 4.2 },
  speicher: { heim: [-0.19, 0.032, -0.62], ziel: [2.2, 0.03, -0.42], schicht: 4.2 },
  funk: { heim: [0.33, 0.032, -0.95], ziel: [2.62, 0.03, -0.42], schicht: 4.2 },
  sensor: { heim: [-0.02, 0.032, -0.94], ziel: [2.98, 0.03, -0.42], schicht: 4.2 },
  gehaeuse: { heim: [TX, 0, 0], ziel: [TX, 0, 0], schicht: 0 },
};
/** Schilder der Explosionsansicht */
const NAMENSORT: Partial<Record<TeilId, V3>> = {
  display: [1.0, 0.05, 0.1],
  haube: [0.85, 0, 0.1],
  prozessor: [0.95, 0, 0.1],
  kamera: [-0.62, -0.24, 0.3],
  platine: [0.95, 0, 0.1],
  akku: [-0.95, 0, 0.1],
  gehaeuse: [1.15, 0, 0.1],
};
const ALLE_NAMEN = Object.keys(NAMENSORT) as TeilId[];
const AUF_PLATINE: TeilId[] = ['haube', 'prozessor', 'speicher', 'funk', 'sensor'];
const flach = (form: P2[], h: number, fase = 0.006, loecher: P2[][] = []) => extr(form, h, { fase, loecher });
const L: V3 = [-90, 0, 0];

function platinenbild(c: CanvasRenderingContext2D, w: number, h: number, saat: number): void {
  const z = zufall(saat);
  c.strokeStyle = '#1f5548';
  c.lineWidth = w * 0.006;
  for (let i = 0; i < 90; i++) {
    let x = z() * w,
      y = z() * h;
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      const r = Math.floor(z() * 4) * 90,
        l = w * (0.05 + z() * 0.2);
      x += Math.cos((r * Math.PI) / 180) * l;
      y += Math.sin((r * Math.PI) / 180) * l;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  c.fillStyle = '#c8a45c';
  for (let i = 0; i < 150; i++) c.fillRect(z() * w, z() * h, w * 0.009, w * 0.009);
  for (let i = 0; i < 120; i++) {
    const quer = z() > 0.5,
      a = w * (0.014 + z() * 0.014),
      x = z() * w,
      y = z() * h;
    const bb = quer ? a * 1.9 : a,
      hh = quer ? a : a * 1.9;
    c.fillStyle = '#b9bdb9';
    c.fillRect(x - a * 0.25, y - a * 0.25, bb + a * 0.5, hh + a * 0.5);
    c.fillStyle = z() > 0.4 ? '#2a2622' : '#8a6c48';
    c.fillRect(x, y, bb, hh);
  }
}
function schirmbild(c: CanvasRenderingContext2D, w: number, h: number): void {
  // Farbbänder wie im Dünnschliff eines Feuersteins: eine Farbe je Epoche, darüber ein Nachthimmel
  const E = epochen();
  c.fillStyle = '#1b2025';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < E.length; i++) {
    c.fillStyle = epochenfarbe(E[i]!.id).flint;
    c.beginPath();
    const y0 = h * (0.3 + (i / E.length) * 0.78);
    c.moveTo(0, h);
    c.lineTo(0, y0);
    for (let x = 0; x <= w; x += w / 40)
      c.lineTo(x, y0 + Math.sin((x / w) * 5 + i * 0.55) * h * 0.022 - (x / w) * h * 0.1);
    c.lineTo(w, h);
    c.fill();
  }
  c.fillStyle = '#f3f5f1';
  c.textAlign = 'center';
  c.font = `300 ${w * 0.2}px 'Geologica Variable', sans-serif`;
  c.fillText('23:59:59', w / 2, h * 0.17, w * 0.86);
  c.font = `500 ${w * 0.05}px 'Geologica Variable', sans-serif`;
  c.fillText('Tag der Menschheit', w / 2, h * 0.215);
}

function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [0.05, 1, 0.5],
    ziel: [TX, 0, 0],
    rahmen: [1.75, 1.62],
    neigung: [0.12, 1.42],
    licht: [-2.2, 3.6, 1.2],
    belichtung: 1.16,
  }) as Bank;
  const teile = {} as Record<TeilId, THREE.Group>;
  const alu = neuerStoff('metall', { farbe: '#aeb6bb', farbe2: '#9aa3a9', p: [0.03, 0, 0, 0], rau: 0.36 });
  const nimm = (id: TeilId, f: (b: Bau) => void): THREE.Group => {
    const x = new Bau();
    f(x);
    const g = x.fertig();
    g.traverse((o) => (o.userData.teil = id));
    b.gruppe.add(g);
    return (teile[id] = g);
  };

  // Matte mit den Umrissen der Ablageplätze
  const matte = blatt(
    6.5,
    3.7,
    1300,
    (c, w, h) => {
      const k = w / 6.5;
      c.strokeStyle = 'rgba(214,222,216,.13)';
      c.lineWidth = 1.5;
      for (let i = 1; i < 26; i++) c.strokeRect((i * w) / 26, 0, 0, h);
      for (let i = 1; i < 15; i++) c.strokeRect(0, (i * h) / 14.8, w, 0);
      c.strokeStyle = 'rgba(224,230,224,.5)';
      c.lineWidth = 3;
      const rahmen = (x: number, z: number, bb: number, hh: number): void => {
        c.beginPath();
        c.roundRect(w / 2 + (x - bb / 2) * k, h / 2 + (z - hh / 2) * k, bb * k, hh * k, 10);
        c.stroke();
      };
      rahmen(-2.4, 0, 1.52, 3.08);
      rahmen(0.82, 0, 1.0, 2.35);
      rahmen(1.86, 0.72, 0.94, 1.5);
      rahmen(1.72, -1.18, 0.72, 0.62);
      rahmen(2.55, -1.02, 0.86, 0.72);
      for (const z of [0.28, 0.74, 1.22]) rahmen(2.78, z, 0.66, 0.38);
      rahmen(1.72, -0.42, 0.44, 0.44);
      rahmen(2.2, -0.42, 0.38, 0.44);
      rahmen(2.62, -0.42, 0.34, 0.34);
      rahmen(2.98, -0.42, 0.2, 0.2);
    },
    { farbe: '#2f3a3d', rau: 0.95 },
  );
  matte.rotation.x = -Math.PI / 2;
  matte.position.y = 0.012;
  matte.castShadow = false;
  b.gruppe.add(matte);
  const mk = new Bau();
  mk.nimm(flach(rundeck(6.56, 3.76, 0.1), 0.02, 0.004), 'gummi', [0, 0, 0], L);
  b.gruppe.add(mk.fertig());

  nimm('gehaeuse', (x) => {
    x.nimm(flach(rundeck(1.46, 3.02, 0.22), 0.17, 0.02, [rundeck(1.36, 2.92, 0.17)]), alu, [0, 0.105, 0], L);
    x.nimm(flach(rundeck(1.44, 3.0, 0.21), 0.035, 0.01), alu, [0, 0.038, 0], L);
    x.nimm(flach(rundeck(1.35, 2.9, 0.16), 0.006, 0), 'schwarz', [0, 0.059, 0], L);
    for (const [px, pz] of [
      [-0.6, 1.0],
      [0.6, 1.0],
      [-0.06, -1.32],
      [0.6, -1.36],
      [-0.62, -0.62],
      [0.62, 0.98],
    ] as P2[])
      x.nimm(huelse(0.032, 0.016, 0.04, 18), alu, [px, 0.08, pz]);
    // Ladeschlitz und Schallöffnungen
    x.nimm(kasten(0.26, 0.05, 0.02, 0.008), 'schwarz', [0, 0.1, 1.505]);
    for (let i = 0; i < 6; i++)
      x.nimm(zyl(0.014, 0.014, 0.012, 12), 'schwarz', [0.3 + i * 0.05, 0.1, 1.508], [90, 0, 0]);
  });
  nimm('strom', (x) => x.nimm(kasten(0.03, 0.05, 0.34, 0.012), alu));
  nimm('schrauben', (x) => {
    for (const s of [-1, 1]) {
      x.nimm(zyl(0.022, 0.022, 0.022, 20), 'stahl', [s * 0.21, 0, 0.0], [90, 0, 0]);
      x.nimm(extr(zahnrad(5, 0.012, 0.006, 0.5), 0.006), 'schwarz', [s * 0.21, 0, 0.012]);
      x.nimm(zyl(0.011, 0.011, 0.09, 14), 'stahl', [s * 0.21, 0, -0.05], [90, 0, 0]);
    }
  });
  let schirm!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  const risse = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: '#dfe8ea', transparent: true, opacity: 0.6 }),
  );
  nimm('display', (x) => {
    x.nimm(
      flach(rundeck(1.42, 2.98, 0.2), 0.045, 0.014),
      neuerStoff('kunststoff', { farbe: '#0b0d0f', rau: 0.07 }),
      [0, 0, 0],
      L,
    );
    x.nimm(
      flach(rundeck(1.3, 2.86, 0.15), 0.012, 0),
      neuerStoff('metall', { farbe: '#8f979b', farbe2: '#7c8488', p: [0.05, 0, 0, 0], rau: 0.5 }),
      [0, -0.026, 0],
      L,
    );
    schirm = blatt(1.33, 2.88, 620, schirmbild, { rau: 0.1, leuchtend: 0.95 }) as typeof schirm;
    schirm.material.color.set('#0a0c0e');
    schirm.rotation.x = -Math.PI / 2;
    schirm.position.y = 0.0236;
    schirm.castShadow = false;
    x.dazu(schirm);
    const z = zufall(9),
      p: number[] = [];
    for (let i = 0; i < 9; i++) {
      let a = 0.62,
        c = 1.3,
        w = Math.PI + (i / 8) * 1.5 + z() * 0.12;
      for (let k = 0; k < 9; k++) {
        const l = 0.08 + z() * 0.2,
          na = Math.max(-0.68, Math.min(0.68, a + Math.cos(w) * l)),
          nc = Math.max(-1.45, Math.min(1.45, c + Math.sin(w) * l));
        p.push(a, 0.026, c, na, 0.026, nc);
        if (k > 0 && z() > 0.5) p.push(na, 0.026, nc, na + (z() - 0.5) * 0.2, 0.026, nc + (z() - 0.5) * 0.2);
        a = na;
        c = nc;
        w += (z() - 0.5) * 0.7;
      }
    }
    risse.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    risse.visible = false;
    x.dazu(risse);
  });
  nimm('akku', (x) => {
    x.nimm(
      flach(rundeck(0.84, 1.42, 0.05), 0.08, 0.02),
      neuerStoff('metall', { farbe: '#3b4043', farbe2: '#33383b', p: [0.02, 0, 0, 0], rau: 0.55 }),
      [0, 0, 0],
      L,
    );
    const e = blatt(
      0.7,
      1.24,
      420,
      (c, w, h) => {
        c.fillStyle = '#e8ebe6';
        c.font = `640 ${w * 0.1}px 'Geologica Variable', sans-serif`;
        c.fillText('Li-Ion 3,85 V', w * 0.08, h * 0.12);
        c.font = `400 ${w * 0.064}px 'Geologica Variable', sans-serif`;
        ['4000 mAh, 15,4 Wh', 'Nicht anstechen,', 'nicht biegen,', 'nicht über 60 °C'].forEach((t, i) =>
          c.fillText(t, w * 0.08, h * (0.2 + i * 0.055)),
        );
        c.lineWidth = w * 0.01;
        c.strokeStyle = '#e8ebe6';
        c.strokeRect(w * 0.08, h * 0.8, w * 0.84, h * 0.12);
        for (let i = 0; i < 34; i++)
          c.fillRect(w * (0.11 + i * 0.0235), h * 0.815, w * (i % 3 ? 0.006 : 0.013), h * 0.09);
      },
      { farbe: '#202427', rau: 0.6 },
    );
    e.rotation.x = -Math.PI / 2;
    e.position.y = 0.0415;
    x.dazu(e);
    x.nimm(kasten(0.12, 0.012, 0.16, 0.003), 'kupfer', [0.24, 0.0, -0.76]);
  });
  // Platine: breiter Kopf mit den Chips, schmaler Arm neben dem Akku
  nimm('platine', (x) => {
    const form: P2[] = [
      [-0.42, 1.14],
      [0.46, 1.14],
      [0.46, -1.12],
      [0.24, -1.12],
      [0.24, 0.08],
      [-0.42, 0.08],
    ];
    x.nimm(flach(form, 0.03, 0.004), neuerStoff('kunststoff', { farbe: '#12352f', rau: 0.5 }), [0, 0, 0], L);
    const kopf = blatt(0.86, 1.04, 700, (c, w, h) => platinenbild(c, w, h, 4), {
      farbe: '#123a33',
      rau: 0.48,
    });
    kopf.rotation.x = -Math.PI / 2;
    kopf.position.set(0.02, 0.0156, -0.61);
    const arm = blatt(0.2, 1.18, 240, (c, w, h) => platinenbild(c, w, h, 11), {
      farbe: '#123a33',
      rau: 0.48,
    });
    arm.rotation.x = -Math.PI / 2;
    arm.position.set(0.35, 0.0156, 0.52);
    x.dazu(kopf).dazu(arm);
    x.nimm(kasten(0.13, 0.02, 0.07, 0.004), 'schwarz', [-0.02, 0.022, 0.0 - 0.1 + 0.02]);
  });
  nimm('akkustecker', (x) => {
    x.nimm(kasten(0.15, 0.022, 0.075, 0.005), 'schwarz', [0, 0, -0.38]);
    x.nimm(kasten(0.1, 0.008, 0.02, 0.002), 'gold', [0, 0.013, -0.38]);
    x.nimm(kasten(0.1, 0.006, 0.3, 0.002), 'kupfer', [-0.0, -0.004, -0.22]);
  });
  nimm('displaykabel', (x) => {
    x.nimm(kasten(0.17, 0.022, 0.08, 0.005), 'schwarz');
    x.nimm(kasten(0.13, 0.006, 0.02, 0.002), 'gold', [0, 0.013, 0]);
    x.nimm(kasten(0.13, 0.006, 0.2, 0.002), 'kupfer', [0, -0.002, 0.13]);
  });
  nimm('kamera', (x) => {
    x.nimm(flach(rundeck(0.62, 0.5, 0.09), 0.06, 0.012), 'schwarz', [0, -0.01, 0], L);
    const linse = neuerStoff('glas', { deckkraft: 0.35, farbe: '#4d5f86' });
    for (const [px, r] of [
      [-0.15, 0.115],
      [0.155, 0.095],
    ] as P2[]) {
      x.nimm(huelse(r, r * 0.72, 0.07, 44), 'stahl', [px, 0.03, 0]);
      for (let i = 0; i < 3; i++)
        x.nimm(huelse(r * (0.72 - i * 0.14), r * (0.6 - i * 0.14), 0.05 - i * 0.012, 36), 'schwarz', [
          px,
          0.025,
          0,
        ]);
      x.nimm(zyl(r * 0.3, r * 0.3, 0.02, 30), neuerStoff('chip'), [px, 0.008, 0]);
      x.nimm(zyl(r * 0.7, r * 0.7, 0.01, 40), linse, [px, 0.052, 0]);
    }
  });
  nimm('lautsprecher', (x) => {
    x.nimm(flach(rundeck(0.46, 0.28, 0.05), 0.08, 0.012), 'schwarz', [0, 0, 0], L);
    x.nimm(
      flach(rundeck(0.34, 0.18, 0.05), 0.01, 0.002),
      neuerStoff('gewebe', { farbe: '#23262a', farbe2: '#34393d', skala: 9 }),
      [0, 0.042, 0],
      L,
    );
    x.nimm(flach(rundeck(0.2, 0.09, 0.03), 0.012, 0.002), 'stahl', [0, 0.045, 0], L);
  });
  nimm('motor', (x) => {
    x.nimm(flach(rundeck(0.42, 0.24, 0.04), 0.075, 0.01), 'stahl', [0, 0, 0], L);
    x.nimm(kasten(0.12, 0.004, 0.12, 0.001), 'kupferNeu', [0.12, 0.039, 0]);
  });
  nimm('buchse', (x) => {
    x.nimm(kasten(0.26, 0.075, 0.24, 0.02), 'stahl', [0, 0, 0.03]);
    x.nimm(kasten(0.2, 0.034, 0.05, 0.01), 'schwarz', [0, 0, 0.135]);
    x.nimm(kasten(0.15, 0.008, 0.06, 0.002), 'gold', [0, 0, 0.14]);
    x.nimm(kasten(0.16, 0.008, 0.16, 0.002), 'kupfer', [0, -0.02, -0.16]);
  });
  nimm('haube', (x) => {
    x.nimm(flach(rundeck(0.8, 0.98, 0.04), 0.012, 0.003), 'stahl', [0.02, 0.022, 0], L);
    x.nimm(flach(rundeck(0.8, 0.98, 0.04), 0.045, 0.002, [rechteck(0.77, 0.95)]), 'stahl', [0.02, 0, 0], L);
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 6; k++)
        x.nimm(zyl(0.012, 0.012, 0.003, 12), 'schwarz', [-0.26 + i * 0.14, 0.0285, -0.35 + k * 0.14]);
  });
  const chip =
    (bb: number, tt: number, zeilen: string[]) =>
    (x: Bau): void => {
      x.nimm(
        flach(rundeck(bb, tt, 0.012), 0.032, 0.004),
        neuerStoff('kunststoff', { farbe: '#1b1d20', rau: 0.42 }),
        [0, 0, 0],
        L,
      );
      const e = blatt(
        bb * 0.9,
        tt * 0.9,
        200,
        (c, w, h) => {
          c.fillStyle = '#9ba19d';
          c.font = `500 ${w * 0.13}px 'Geologica Variable', sans-serif`;
          zeilen.forEach((t, i) => c.fillText(t, w * 0.1, h * (0.32 + i * 0.2)));
          c.beginPath();
          c.arc(w * 0.12, h * 0.9, w * 0.035, 0, 7);
          c.fill();
        },
        { farbe: '#1b1d20', rau: 0.5 },
      );
      e.rotation.x = -Math.PI / 2;
      e.position.y = 0.0166;
      e.castShadow = false;
      x.dazu(e);
    };
  nimm('prozessor', (x) => {
    x.nimm(
      flach(rundeck(0.36, 0.36, 0.012), 0.022, 0.004),
      neuerStoff('kunststoff', { farbe: '#15463c', rau: 0.5 }),
      [0, -0.004, 0],
      L,
    );
    x.nimm(flach(rechteck(0.28, 0.28), 0.014, 0.002), neuerStoff('chip'), [0, 0.013, 0], L);
  });
  nimm('speicher', chip(0.28, 0.36, ['512 GB', 'Flash']));
  nimm('funk', chip(0.22, 0.22, ['5G', 'GNSS']));
  nimm('sensor', chip(0.11, 0.11, ['xyz']));

  let fertig: ReadonlySet<TeilId> = new Set(),
    wahl: TeilId | null = null,
    zieh: number | null = null,
    ueber: TeilId | null = null;
  const t = Object.fromEntries(TEILE.map((x) => [x.id, 0])) as Record<TeilId, number>;
  const e = Object.fromEntries(TEILE.map((x) => [x.id, 0])) as Record<TeilId, number>;
  const hub = Object.fromEntries(TEILE.map((x) => [x.id, 0])) as Record<TeilId, number>;
  let licht = 1,
    glut = 0,
    blaeh = 0,
    ziehJetzt = 0;
  const feuer = new THREE.PointLight('#ff8a3c', 0, 3, 1.6);
  feuer.position.set(TX - 0.2, 0.4, 0.4);
  b.gruppe.add(feuer);

  const ansicht = (): void => {
    if (zieh !== null) b.fasse([TX + 0.1, 1.12, 0], [1.9, 1.95], [0.62, 0.62, 1]);
    else if (
      fertig.has('haube') &&
      !fertig.has('gehaeuse') &&
      ['prozessor', 'speicher', 'funk', 'sensor'].some((x) => !fertig.has(x as TeilId))
    )
      b.fasse([1.15, 0, -0.45], [1.35, 0.95], [0.04, 1, 0.5]);
    else if (fertig.has('display')) b.fasse([0.02, 0, 0], [3.2, 1.78], [0.03, 1, 0.42]);
    else b.fasse([TX, 0, 0], [1.75, 1.62], [0.05, 1, 0.5]);
  };
  b.zustand = (f, w, z) => {
    const wechsel = f !== fertig || (z === null) !== (zieh === null);
    fertig = f;
    wahl = w;
    zieh = z;
    if (wechsel) ansicht();
    u.anstoss();
  };
  b.schaden = (art) => {
    if (art === 'glas' || art === null) risse.visible = art === 'glas';
    glut = art === 'brand' ? 1 : art === 'kurzschluss' ? 0.4 : 0;
    blaeh = art === 'brand' ? 1 : art === null ? 0 : blaeh;
    u.anstoss();
  };

  const v = new THREE.Vector3(),
    w = new THREE.Vector3(),
    platte = new THREE.Vector3();
  const ortVon = (id: TeilId, ziel: THREE.Vector3): THREE.Vector3 => {
    const o = ORT[id];
    v.set(...o.heim);
    if (AUF_PLATINE.includes(id)) v.add(platte);
    const k = sanft(t[id]);
    ziel.copy(v).lerp(w.set(...o.ziel), k);
    ziel.y += Math.sin(k * Math.PI) * 0.7;
    if (e[id] > 0) {
      v.set(...o.heim);
      if (AUF_PLATINE.includes(id)) v.add(w.set(...ORT.platine.heim));
      v.y += o.schicht * 0.33 * ziehJetzt;
      ziel.lerp(v, sanft(e[id]));
    }
    ziel.y += hub[id] * 0.05;
    return ziel;
  };
  b.bewege = (dt) => {
    let lebt = false;
    ziehJetzt = daempfe(ziehJetzt, zieh ?? 0, 9, dt);
    if (Math.abs(ziehJetzt - (zieh ?? 0)) > 0.002) lebt = true;
    for (const { id } of TEILE) {
      const soll = fertig.has(id) ? 1 : 0,
        ex = zieh !== null ? 1 : 0;
      const nt = u.ruhig
        ? soll
        : t[id] + Math.sign(soll - t[id]) * Math.min(Math.abs(soll - t[id]), dt / 0.75);
      const ne = u.ruhig ? ex : e[id] + Math.sign(ex - e[id]) * Math.min(Math.abs(ex - e[id]), dt / 0.8);
      const nh = daempfe(hub[id], ueber === id ? 1 : 0, 14, dt);
      if (nt !== t[id] || ne !== e[id] || Math.abs(nh - hub[id]) > 0.003) lebt = true;
      t[id] = nt;
      e[id] = ne;
      hub[id] = nh;
    }
    ortVon('platine', teile.platine.position);
    platte.set(...ORT.platine.heim).lerp(w.set(...ORT.platine.ziel), sanft(t.platine));
    platte.y = teile.platine.position.y;
    for (const { id } of TEILE) if (id !== 'platine') ortVon(id, teile[id].position);
    for (const id of ['akkustecker', 'displaykabel'] as const)
      teile[id].visible = !(fertig.has('platine') && t.platine > 0.05) || e[id] > 0.5;
    const an = fertig.has('strom') && zieh === null ? 0 : 1;
    licht = daempfe(licht, an, 5, dt);
    schirm.material.emissiveIntensity = licht * 0.95;
    if (Math.abs(licht - an) > 0.01) lebt = true;
    if (glut > 0) {
      glut = Math.max(0, glut - dt * 0.55);
      feuer.intensity = glut * (5 + Math.random() * 4);
      lebt = true;
    } else feuer.intensity = 0;
    const bl = daempfe(teile.akku.scale.y, 1 + blaeh * 1.5, 4, dt);
    if (Math.abs(bl - teile.akku.scale.y) > 0.002) lebt = true;
    teile.akku.scale.y = bl;
    const zeige = ueber ?? wahl;
    const breit = u.canvas.clientWidth > 620;
    for (const id of ALLE_NAMEN)
      b.schild(
        `n-${id}`,
        breit && zieh !== null && ziehJetzt > 0.5 && id !== zeige ? TEIL[id].name : null,
        w.copy(teile[id].position).add(v.set(...NAMENSORT[id]!)),
      );
    b.schild(
      'teil',
      zeige && zeige !== 'gehaeuse' && (sichtbar(zeige, fertig) || zieh !== null) ? TEIL[zeige].name : null,
      zeige
        ? w
            .copy(teile[zeige].position)
            .add(
              v.set(zeige === 'display' ? 0 : 0, 0.12, zeige === 'schrauben' || zeige === 'strom' ? 0 : -0.0),
            )
        : undefined,
      true,
    );
    return lebt;
  };

  const liste = TEILE.map((x) => teile[x.id]);
  const treffer = (ev: PointerEvent | MouseEvent): TeilId | null => {
    const q = u.canvas.getBoundingClientRect();
    for (const h of b.strahl(ev.clientX - q.left, ev.clientY - q.top).intersectObjects(liste, true)) {
      let o: THREE.Object3D | null = h.object;
      while (o && !o.userData.teil) o = o.parent;
      const id = o?.userData.teil as TeilId | undefined;
      if (id && id !== 'gehaeuse' && (sichtbar(id, fertig) || zieh !== null)) return id;
      if (id) return id === 'gehaeuse' && fertig.has('gehaeuse') ? id : null;
    }
    return null;
  };
  let ab: [number, number] = [0, 0];
  const runter = (ev: PointerEvent): void => void (ab = [ev.clientX, ev.clientY]);
  const wandert = (ev: PointerEvent): void => {
    if (ev.pointerType === 'touch') return;
    const id = treffer(ev);
    if (id === ueber) return;
    ueber = id;
    u.canvas.style.cursor = id ? 'pointer' : '';
    u.anstoss();
  };
  const tippt = (ev: MouseEvent): void => {
    if (Math.hypot(ev.clientX - ab[0], ev.clientY - ab[1]) > 8) return;
    const id = treffer(ev);
    if (id) b.tippe?.(id);
  };
  const raus = (): void => {
    ueber = null;
    u.anstoss();
  };
  u.canvas.addEventListener('pointerdown', runter);
  u.canvas.addEventListener('pointermove', wandert);
  u.canvas.addEventListener('pointerleave', raus);
  u.canvas.addEventListener('click', tippt);
  const alt = b.entsorge?.bind(b);
  b.entsorge = () => {
    u.canvas.removeEventListener('pointerdown', runter);
    u.canvas.removeEventListener('pointermove', wandert);
    u.canvas.removeEventListener('pointerleave', raus);
    u.canvas.removeEventListener('click', tippt);
    alt?.();
  };
  return b;
}
