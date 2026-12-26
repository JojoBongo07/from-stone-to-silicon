import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { zufall } from '../../core/zufall.ts';
import { daempfe, klemme, sanft } from '../../three/buehne.ts';
import { Bau, kasten, rohr, tex, verbinde, zyl, type Geo, type V3 } from '../../three/kit.ts';
import { flamme, glut } from '../../three/natur.ts';
import { neuerStoff, stoff, type StoffArt, type StoffWahl } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler, Segmente } from '../../ui/index.tsx';
import { Kurve } from '../kurven.tsx';
import {
  AUFTRAEGE,
  REIHE,
  STOFFE,
  biege,
  feuerFuer,
  grenzlast,
  imFeuer,
  lastVon,
  mohs,
  pruefe,
  ritzt,
  verlauf,
  type Biegung,
  type Hitzelage,
  type StoffId,
} from '../modelle/material.ts';
import { Befund, Griffe, Gruppe, Leinwand, Steuerung, Tisch, useLabor, useProgramm } from '../rahmen.tsx';
import type { VersuchsText } from '../typen.ts';
import s from './materialvergleich.module.css';

export const text: VersuchsText = {
  aufgaben: {
    ritzen: 'Finde drei Stoffe, die Fensterglas ritzen.',
    biegen: 'Belaste einen Stoff, bis er bricht, und einen, bis er krumm bleibt.',
    schmelzen: 'Wähle ein Feuer, in dem Bronze schmilzt und Kupfer fest bleibt.',
    auftrag: 'Finde für alle fünf Werkstücke den besten Stoff.',
  },
  erklaerung: [
    'Hart, fest und zäh sind drei verschiedene Dinge. Hart ist, was sich nicht ritzen lässt. Fest ist, was viel trägt. Zäh ist, was sich verbiegt, bevor es reißt. Feuerstein ist härter als Stahl und bricht trotzdem wie Glas.',
    'In Metallen gleiten Schichten von Atomen aneinander vorbei. Deshalb geben sie nach, statt zu springen. In Stein und Glas geht das nicht. Dort läuft ein Riss, einmal begonnen, in einem Zug hindurch.',
    'Holz und Knochen bestehen aus Fasern in einer weicheren Masse. Ein Riss muss an jeder Faser neu beginnen. So sind sie bei wenig Gewicht zäh und federn weit. Kohlefaser folgt demselben Bauplan.',
    'Wann ein Metall in Gebrauch kam, hängt auch am Feuer. Ein Töpferofen schmilzt Bronze und Kupfer. Eisen blieb darin fest. Es wurde glühend geschmiedet, über zweitausend Jahre bevor Hochöfen es verflüssigten.',
    'Gut gehämmerte Bronze ist härter als weiches Schmiedeeisen. Erst mit etwas Kohlenstoff und dem Abschrecken im Wasser wurde aus Eisen Stahl, der alles davor übertraf.',
  ],
  vereinfacht:
    'Die Werte sind gerundet und gelten für typische Proben: Metalle gehämmert, Bronze mit zwölf Prozent Zinn, Holz entlang der Faser. Echte Stücke streuen stark, Steine und Keramik je nach Rissen um das Doppelte.',
  quellen: ['ashby-2011', 'broz-2006', 'domanski-1994', 'tylecote-1976'],
};

type Probe = 'ritzen' | 'biegen' | 'erhitzen';
interface Bank extends Werkbank {
  zeige(probe: Probe): void;
  stoffe(a: StoffId, c: StoffId): void;
  ritze(ergebnis: 1 | 0 | -1, dann: () => void): void;
  biege(q: [Biegung, Biegung], kg: number): void;
  heize(grad: number, lagen: [Hitzelage, Hitzelage]): void;
}
interface Protokoll {
  mohs?: boolean;
  last?: boolean;
  hitze?: string;
}
const PROBEN: { wert: Probe; name: string }[] = [
  { wert: 'ritzen', name: 'Ritzen' },
  { wert: 'biegen', name: 'Biegen' },
  { wert: 'erhitzen', name: 'Erhitzen' },
];
const ersterGrad = (id: StoffId): number =>
  STOFFE[id].hitze.find(([, l]) => l !== 'weich')?.[0] ?? STOFFE[id].hitze[0]![0];

export default function Materialvergleich() {
  const { loese, geloest } = useLabor();
  const r = useProgramm<Bank>(baue);
  const [probe, setProbe] = useState<Probe>('ritzen');
  const [a, setA] = useState<StoffId>('feuerstein');
  const [c, setC] = useState<StoffId>('stahl');
  const [regler, setRegler] = useState(0);
  const [spitze, setSpitze] = useState(0);
  const [grad, setGrad] = useState(20);
  const [ritzend, setRitzend] = useState(false);
  const [prot, setProt] = useState<Partial<Record<StoffId, Protokoll>>>({});
  const [glasritzer, setGlasritzer] = useState<StoffId[]>([]);
  const [arten, setArten] = useState<string[]>([]);
  const [wahl, setWahl] = useState<Partial<Record<string, StoffId>>>({});
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Vergleiche immer zwei Stoffe: Zieh die Spitze des einen über die Platte des anderen.',
  });
  const kg = lastVon(regler),
    hoch = lastVon(spitze);
  const biegung = useMemo<[Biegung, Biegung]>(() => {
    // Was einmal verbogen oder gebrochen ist, bleibt es, auch wenn die Last sinkt
    const f = (id: StoffId): Biegung => {
      const m = biege(id, hoch);
      if (m.lage === 'gebrochen') return m;
      if (m.lage === 'verbogen') return { ...m, mm: m.bleibt + (m.mm - m.bleibt) * (hoch ? kg / hoch : 0) };
      return biege(id, kg);
    };
    return [f(a), f(c)];
  }, [a, c, kg, hoch]);

  useEffect(() => r.p.current?.zeige(probe), [probe, r.da, r.p]);
  useEffect(() => r.p.current?.stoffe(a, c), [a, c, r.da, r.p]);
  useEffect(() => r.p.current?.biege(biegung, kg), [biegung, kg, r.da, r.p]);
  useEffect(
    () => r.p.current?.heize(grad, [imFeuer(a, grad).lage, imFeuer(c, grad).lage]),
    [grad, a, c, r.da, r.p],
  );

  const merke = (id: StoffId, x: Protokoll): void => setProt((p) => ({ ...p, [id]: { ...p[id], ...x } }));
  const waehle = (seite: 'a' | 'c', id: StoffId): void => {
    if (seite === 'a') {
      if (id === c) setC(a);
      setA(id);
    } else {
      if (id === a) setA(c);
      setC(id);
    }
    setRegler(0);
    setSpitze(0);
    if (probe === 'erhitzen')
      pruefeHitze(grad, seite === 'a' ? id : id === a ? c : a, seite === 'c' ? id : id === c ? a : c);
    else
      setBefund({
        text:
          probe === 'ritzen'
            ? 'Neue Paarung. Wer ritzt wen?'
            : 'Frische Streifen liegen auf. Häng Gewicht an.',
      });
  };
  const ritze = (): void => {
    if (ritzend) return;
    const e = ritzt(a, c),
      A = STOFFE[a].name,
      C = STOFFE[c].name;
    const ende = (): void => {
      setRitzend(false);
      merke(a, { mohs: true });
      merke(c, { mohs: true });
      setBefund({
        text:
          e === 1
            ? `${A} ritzt ${C}. Zurück bleibt eine Rille.`
            : e === -1
              ? `${A} hinterlässt auf ${C} nur einen Strich aus eigenem Abrieb. ${C} ist härter.`
              : `${A} und ${C} sind fast gleich hart. Beide bekommen feine Spuren.`,
        art: e === 1 ? 'gut' : null,
      });
      const ritzer = c === 'glas' && e === 1 ? a : a === 'glas' && e === -1 ? c : null;
      if (ritzer && !glasritzer.includes(ritzer)) {
        const l = [...glasritzer, ritzer];
        setGlasritzer(l);
        if (l.length >= 3) loese('ritzen');
      }
    };
    setRitzend(true);
    if (r.p.current) r.p.current.ritze(e, ende);
    else ende();
  };
  const belaste = (x: number): void => {
    setRegler(x);
    if (x <= spitze) return;
    setSpitze(x);
    const vor = lastVon(spitze),
      jetzt = lastVon(x),
      neu: string[] = [],
      sorten = new Set(arten);
    for (const id of [a, c]) {
      const g = grenzlast(id);
      if (vor < g && jetzt >= g) {
        const q = biege(id, jetzt).lage;
        neu.push(
          q === 'gebrochen'
            ? `${STOFFE[id].name} bricht bei ${zahl(g, g < 10 ? 1 : 0)} Kilogramm.`
            : `${STOFFE[id].name} gibt bei ${zahl(g, g < 10 ? 1 : 0)} Kilogramm nach und bleibt krumm.`,
        );
        sorten.add(q);
        merke(id, { last: true });
        klang(q === 'gebrochen' ? 'bruch' : 'dumpf');
      }
    }
    if (neu.length) {
      setArten([...sorten]);
      if (sorten.has('gebrochen') && sorten.has('verbogen')) loese('biegen');
      setBefund({ text: neu.join(' '), art: null });
    }
  };
  function pruefeHitze(g: number, x = a, y = c): void {
    const p = imFeuer(x, g),
      q = imFeuer(y, g);
    for (const [id, l] of [
      [x, p],
      [y, q],
    ] as const)
      if (l.lage !== 'fest' && l.lage !== 'weich') merke(id, { hitze: `${zahl(ersterGrad(id))} °C` });
    setBefund({
      text: `${feuerFuer(g).name}, ${zahl(g)} Grad: ${STOFFE[x].name} ${p.text}. ${STOFFE[y].name} ${q.text}.`,
    });
    const paar = [x, y];
    if (
      paar.includes('bronze') &&
      paar.includes('kupfer') &&
      imFeuer('bronze', g).lage === 'fluessig' &&
      imFeuer('kupfer', g).lage === 'fest'
    )
      loese('schmelzen');
  }
  const richtig = AUFTRAEGE.filter((x) => wahl[x.id] && pruefe(x, wahl[x.id]!).gut).length;
  const entscheide = (id: string, w: StoffId): void => {
    const n = { ...wahl, [id]: w };
    setWahl(n);
    if (AUFTRAEGE.every((x) => n[x.id] && pruefe(x, n[x.id]!).gut)) {
      loese('auftrag');
      klang('gelungen');
    }
  };
  const kurven = useMemo(() => {
    const getestet = REIHE.filter((id) => prot[id]?.last && id !== a && id !== c);
    return [
      ...getestet.map((id) => ({
        id,
        p: verlauf(id, grenzlast(id) * (STOFFE[id].art === 'zaeh' ? 1.35 : 1.02)),
        dick: 1.2,
        gestrichelt: true,
      })),
      ...[a, c].map((id) => ({ id, p: verlauf(id, hoch), dick: 2.6, gestrichelt: false })),
    ];
  }, [prot, a, c, hoch]);
  const maxKg = Math.max(12, ...kurven.map((k) => k.p.at(-1)?.[1] ?? 0)) * 1.15;
  // Namen am Ende der Kurven, von oben nach unten auseinandergerückt
  const namen = kurven
    .filter((k) => k.p.at(-1)![1] >= maxKg * 0.03)
    .map((k) => ({
      k,
      x: 46 + (k.p.at(-1)![0] / 62) * 342,
      y: Math.max(24, 230 - 41 - (k.p.at(-1)![1] / maxKg) * (230 - 48)),
    }))
    .sort((p, q) => q.y - p.y);
  for (let i = 1; i < namen.length; i++)
    if (Math.abs(namen[i]!.x - namen[i - 1]!.x) < 90)
      namen[i]!.y = Math.min(namen[i]!.y, namen[i - 1]!.y - 13);
  const wechsle = (p: Probe): void => {
    setProbe(p);
    if (p === 'erhitzen') pruefeHitze(grad);
    else
      setBefund({
        text:
          p === 'ritzen'
            ? 'Zieh die Spitze des ersten Stoffs über die Platte des zweiten.'
            : 'Zwei gleiche Streifen, zwei Haken. Häng an beide dasselbe Gewicht.',
      });
  };
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Prüfstand. ${STOFFE[a].name} links und ${STOFFE[c].name} rechts, Probe: ${PROBEN.find((p) => p.wert === probe)!.name}.`}
        />
      </Tisch>
      <Griffe>
        <Segmente label="Probe" wert={probe} optionen={PROBEN} onWahl={wechsle} />
        {probe === 'ritzen' && (
          <>
            <Knopf art="haupt" disabled={ritzend} onClick={ritze}>
              Spitze ziehen
            </Knopf>
            <Knopf
              disabled={ritzend}
              onClick={() => {
                setA(c);
                setC(a);
                setBefund({ text: 'Getauscht: Die Platte ist jetzt die Spitze.' });
              }}
            >
              Tauschen
            </Knopf>
          </>
        )}
        {probe === 'biegen' && (
          <>
            <Regler
              label="Gewicht am Haken"
              wert={regler}
              min={0}
              max={100}
              text={`${zahl(kg, kg < 10 ? 1 : 0)} kg`}
              onWert={belaste}
            />
            <Knopf
              disabled={!spitze}
              onClick={() => {
                setRegler(0);
                setSpitze(0);
              }}
            >
              Neue Streifen
            </Knopf>
          </>
        )}
        {probe === 'erhitzen' && (
          <Regler
            label={feuerFuer(grad).name}
            wert={grad}
            min={20}
            max={1700}
            schritt={10}
            text={`${zahl(grad)} °C`}
            onWert={(g) => {
              setGrad(g);
              pruefeHitze(g);
            }}
          />
        )}
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Stoffe und Messungen">
          <div className={s.rolle}>
            <table className={s.tafel}>
              <thead>
                <tr>
                  <th scope="col">Stoff</th>
                  <th scope="col">{probe === 'ritzen' ? 'Spitze' : 'links'}</th>
                  <th scope="col">{probe === 'ritzen' ? 'Platte' : 'rechts'}</th>
                  <th scope="col">Härte</th>
                  <th scope="col">trägt</th>
                  <th scope="col">Hitze</th>
                </tr>
              </thead>
              <tbody>
                {REIHE.map((id) => {
                  const p = prot[id],
                    S = STOFFE[id];
                  return (
                    <tr key={id} data-an={id === a || id === c || undefined}>
                      <th scope="row">{S.name}</th>
                      {(['a', 'c'] as const).map((seite) => (
                        <td key={seite}>
                          <button
                            type="button"
                            role="radio"
                            aria-checked={(seite === 'a' ? a : c) === id}
                            aria-label={`${S.name} ${seite === 'a' ? 'als ersten' : 'als zweiten'} Stoff wählen`}
                            disabled={ritzend}
                            onClick={() => waehle(seite, id)}
                          />
                        </td>
                      ))}
                      <td>{p?.mohs ? zahl(mohs(S.hv), 1) : ''}</td>
                      <td>{p?.last ? `${zahl(grenzlast(id), grenzlast(id) < 10 ? 1 : 0)} kg` : ''}</td>
                      <td>{p?.hitze ?? ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className={s.fuss}>
            Was du misst, trägt sich hier ein. Härte nach Mohs, von 1 wie Talk bis 10 wie Diamant.
          </p>
        </Gruppe>
        {probe === 'biegen' && (
          <Kurve
            label="Durchbiegung und Last der geprüften Stoffe"
            reihen={kurven}
            x={[0, 62]}
            y={[0, maxKg]}
            xName="Durchbiegung in Millimetern"
            yName="Last in Kilogramm"
            xMarken={[
              [0, '0'],
              [20, '20'],
              [40, '40'],
              [60, '60'],
            ]}
            yMarken={[0, 0.5, 1].map(
              (q) => [Math.round(maxKg * 0.87 * q), String(Math.round(maxKg * 0.87 * q))] as const,
            )}
            hoehe={230}
          >
            {namen.map(({ k, x, y }) => {
              return (
                <text
                  key={k.id}
                  x={Math.min(x + 5, 384)}
                  y={y}
                  textAnchor={x > 270 ? 'end' : 'start'}
                  fontSize={12}
                  fontWeight={k.gestrichelt ? 420 : 640}
                  fill={k.gestrichelt ? 'var(--fg-2)' : 'var(--fg)'}
                >
                  {STOFFE[k.id].name}
                </text>
              );
            })}
          </Kurve>
        )}
        <Gruppe titel="Welcher Stoff wofür?">
          <ul className={s.auftrag}>
            {AUFTRAEGE.map((x) => {
              const w = wahl[x.id],
                q = w ? pruefe(x, w) : null;
              return (
                <li key={x.id}>
                  <label htmlFor={`auftrag-${x.id}`}>{x.was}</label>
                  <select
                    id={`auftrag-${x.id}`}
                    value={w ?? ''}
                    onChange={(e) => entscheide(x.id, e.target.value as StoffId)}
                  >
                    <option value="" disabled>
                      Stoff wählen
                    </option>
                    {REIHE.map((id) => (
                      <option key={id} value={id}>
                        {STOFFE[id].name}
                      </option>
                    ))}
                  </select>
                  {q && (
                    <p role="status" data-gut={q.gut || undefined}>
                      {q.text}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <p className={s.fuss}>
            {geloest.has('auftrag') ? 'Alle fünf gefunden.' : `${richtig} von ${AUFTRAEGE.length} gefunden.`}
          </p>
        </Gruppe>
      </Steuerung>
    </>
  );
}

// ---------------------------------------------------------------- Prüfstand

const AUSSEHEN: Record<StoffId, [StoffArt, StoffWahl]> = {
  holz: ['holz', { farbe: '#cba878', farbe2: '#9a7143', skala: 1.6 }],
  knochen: ['knochen', { farbe: '#e6d9bd', farbe2: '#c2ad86', skala: 1.6 }],
  feuerstein: ['glatt', { farbe: '#58534c', rau: 0.34 }],
  obsidian: ['glatt', { farbe: '#121316', rau: 0.06 }],
  keramik: ['ton', { farbe: '#b5683f', farbe2: '#8f4d2c', skala: 1.6 }],
  kupfer: ['metall', { farbe: '#d07a4a', rau: 0.4, metall: 0.8 }],
  bronze: ['metall', { farbe: '#c69a4c', rau: 0.4, metall: 0.8 }],
  eisen: ['metall', { farbe: '#7b8186', rau: 0.62, metall: 0.6 }],
  stahl: ['metall', { farbe: '#c3cad0', rau: 0.44, metall: 0.72 }],
  glas: ['glatt', { farbe: '#a9cfc2', rau: 0.05, deckkraft: 0.45 }],
  aluminium: ['metall', { farbe: '#dfe3e5', rau: 0.5, metall: 0.6 }],
  nylon: ['kunststoff', { farbe: '#e9e6da', rau: 0.45 }],
};
const probenstoff = (id: StoffId): THREE.MeshStandardMaterial => neuerStoff(...AUSSEHEN[id]);
/** Farbe eines glühenden Körpers; unter 525 Grad sieht man nichts */
function gluehfarbe(grad: number, c: THREE.Color): number {
  const x = klemme((grad - 525) / 1000);
  if (x <= 0) return 0;
  c.setRGB(1, 0.06 + 0.72 * x ** 1.25, 0.01 + 0.5 * x ** 2.4);
  return 0.3 + 2.1 * x ** 1.3;
}
const ORT: Record<Probe, [V3, [number, number], V3]> = {
  ritzen: [
    [-9, 0.62, 0],
    [2.05, 1.25],
    [0.25, 0.62, 1],
  ],
  biegen: [
    [0, 1.22, 0],
    [2.9, 1.75],
    [0.35, 0.28, 1],
  ],
  erhitzen: [
    [9, 0.9, 0.1],
    [2.3, 1.45],
    [0.15, 0.5, 1],
  ],
};
const SPANN = 2,
  HOCH = 2.45,
  STREIFEN = 0.115;

/** Streifen als Netz, dessen Mittellinie gebogen wird */
function streifen(): { geo: Geo; form: (mm: number, plastisch: number, bruch: number) => void } {
  // Zwei Hälften, die erst beim Bruch auseinanderfallen
  const teile = [-1, 1].map((s) =>
    new THREE.BoxGeometry(2.3, STREIFEN, 0.36, 24, 1, 1).translate(s * 1.15, 0, 0),
  );
  const geo = verbinde(teile.map((g) => tex(g, 'x'))),
    p = geo.getAttribute('position') as THREE.BufferAttribute;
  const basis = Float32Array.from(p.array as Float32Array),
    haelfte = p.count / 2;
  return {
    geo,
    form: (mm, plastisch, bruch) => {
      const d = mm / 50;
      for (let i = 0; i < p.count; i++) {
        const x = basis[i * 3]!,
          y = basis[i * 3 + 1]!,
          q = Math.min(1, Math.abs(x) / SPANN);
        // elastische Linie oben, geknickte Linie nach dem Fließen
        const xi = (1 - q) / 2,
          el = 1 - (3 * xi - 4 * xi ** 3),
          knick = q;
        const w =
          Math.abs(x) <= SPANN
            ? el * (1 - plastisch) + knick * plastisch
            : 1 + ((Math.abs(x) - SPANN) / SPANN) * (1.5 * (1 - plastisch) + plastisch);
        let yy = y - d * (1 - w),
          xx = x;
        const steil =
          (d / SPANN) *
          (Math.abs(x) <= SPANN
            ? 1.5 * (1 - (1 - q) ** 2) * (1 - plastisch) + plastisch
            : 1.5 * (1 - plastisch) + plastisch) *
          Math.sign(x);
        xx -= y * steil * 0.8 + Math.sign(x) * d * d * 0.06 * q;
        if (bruch > 0) {
          // zwei Hälften kippen um ihre Auflage und rutschen ab
          const s = i < haelfte ? -1 : 1,
            a = s * bruch * 0.62,
            dx = x - s * SPANN;
          xx = s * SPANN + dx * Math.cos(a) - y * Math.sin(a) + s * bruch * 0.1;
          yy = y * Math.cos(a) + dx * Math.sin(a);
          if (Math.abs(x) < 0.01) xx -= s * (0.03 + 0.03 * Math.sin(i * 7.3));
        }
        p.setXYZ(i, xx, yy, basis[i * 3 + 2]!);
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const [z0, , v0] = ORT.ritzen;
  const b = werkbank(u, {
    blick: v0,
    ziel: z0,
    rahmen: [5.4, 1.8],
    boden: null,
    neigung: [0.5, 1.45],
    licht: [-1.8, 3.6, 2.6],
    belichtung: 1.2,
  }) as Bank;
  b.licht.target.position.set(0, 0, 0);
  const f = new Bau();
  const platte = stoff('holz', { farbe: '#6d4b30', farbe2: '#482f1d', skala: 0.7 });
  for (let i = 0; i < 4; i++) f.nimm(kasten(30, 0.24, 1.18, 0.03, 'x'), platte, [0, -0.12, -1.8 + i * 1.2]);
  // Biegestand: zwei Böcke mit Schneiden aus Stahl
  for (const x of [-SPANN, SPANN]) {
    f.nimm(kasten(0.34, HOCH - 0.2, 0.2, 0.03, 'y'), 'guss', [x, (HOCH - 0.2) / 2, 0]);
    f.nimm(kasten(0.5, 0.1, 2.3, 0.03), 'guss', [x, 0.05, 0]);
    f.nimm(kasten(0.3, 0.14, 2.1, 0.03), 'guss', [x, HOCH - 0.26, 0]);
    f.nimm(
      rohr(
        [
          [x, HOCH - 0.1, -1.02],
          [x, HOCH - 0.1, 1.02],
        ],
        () => 0.085,
        { seg: 14 },
      ),
      'stahl',
    );
  }
  // Maßstab hinter den Streifen: ein Strich je Zentimeter Durchbiegung
  f.nimm(kasten(0.62, 1.74, 0.03, 0.01, 'y'), stoff('glatt', { farbe: '#c9c6b8', rau: 0.7 }), [
    0.75,
    HOCH - 0.72,
    -1.2,
  ]);
  f.nimm(kasten(0.08, HOCH - 1.4, 0.05, 0.01, 'y'), 'guss', [0.75, (HOCH - 1.4) / 2, -1.24]);
  f.nimm(kasten(0.7, 0.06, 0.5, 0.02), 'guss', [0.75, 0.03, -1.24]);
  for (let i = 0; i <= 7; i++)
    f.nimm(kasten(i % 5 ? 0.22 : 0.44, 0.018, 0.01, 0.002), 'schwarz', [
      0.55 + (i % 5 ? 0 : 0.11),
      HOCH - i * 0.2,
      -1.18,
    ]);
  // Herd
  const O = ORT.erhitzen[0][0],
    stein = stoff('mauer', { farbe: '#6f5244', farbe2: '#54392e', farbe3: '#8d8272', skala: 1.1 });
  f.nimm(kasten(4.1, 0.42, 2.5, 0.04, 'y'), stein, [O, 0.21, 0]);
  f.nimm(kasten(4.1, 1.9, 0.4, 0.04, 'y'), stein, [O, 1.35, -1.05]);
  for (const x of [-1, 1]) f.nimm(kasten(0.4, 1.5, 1.75, 0.04, 'y'), stein, [O + x * 1.85, 1.15, 0]);
  for (let i = 0; i < 70; i++) {
    const q = zufall(i + 3),
      x = (q() - 0.5) * 3.1,
      zz = (q() - 0.5) * 1.5;
    f.nimm(
      kasten(0.2 + q() * 0.16, 0.14, 0.14 + q() * 0.1, 0.03),
      i % 3 ? glut(1.7) : stoff('glatt', { farbe: '#1b1816', rau: 0.95 }),
      [O + x, 0.48 + q() * 0.06, zz],
      [q() * 60, q() * 180, q() * 60],
    );
  }
  b.gruppe.add(f.fertig());

  // ---------- Ritzen
  const RX = ORT.ritzen[0][0];
  const tafel = new THREE.Mesh(tex(kasten(3, 0.2, 1.7, 0.03), 'x'), probenstoff('stahl'));
  tafel.position.set(RX, 0.12, 0);
  const stift = new THREE.Group(),
    stiftnetz = new THREE.Mesh(tex(zyl(0.13, 0.13, 1.25, 26, 0.01), 'y'), probenstoff('feuerstein')),
    stiftspitze = new THREE.Mesh(tex(zyl(0.014, 0.13, 0.36, 26, 0.002), 'y'), stiftnetz.material);
  stiftnetz.position.y = 0.36 + 0.625;
  stiftspitze.position.y = 0.18;
  const zange = new Bau();
  zange.nimm(zyl(0.2, 0.2, 0.42, 30, 0.03), 'stahl', [0, 1.15, 0]);
  zange.nimm(
    rohr(
      [
        [0, 1.3, 0],
        [0.1, 1.72, 0.05],
        [0.42, 2.15, 0.12],
        [1.3, 2.7, 0.3],
      ],
      () => 0.11,
      { seg: 16 },
    ),
    'holz',
  );
  stift.add(stiftnetz, stiftspitze, zange.fertig());
  stift.rotation.z = -0.2;
  b.gruppe.add(tafel, stift);
  const spurBild = document.createElement('canvas');
  spurBild.width = 1024;
  spurBild.height = 64;
  const spurTex = new THREE.CanvasTexture(spurBild);
  spurTex.colorSpace = THREE.SRGBColorSpace;
  const spur = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.15).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: spurTex, transparent: true, roughness: 0.9, depthWrite: false }),
  );
  spur.position.set(RX, 0.2235, 0.1);
  spur.visible = false;
  b.gruppe.add(spur);
  let ritz = { an: false, uhr: 0, e: 0 as 1 | 0 | -1, dann: null as (() => void) | null };
  const maleSpur = (bis: number, e: 1 | 0 | -1): void => {
    const c = spurBild.getContext('2d')!,
      q = zufall(5);
    c.clearRect(0, 0, 1024, 64);
    const farbe = AUSSEHEN[A][1].farbe!;
    for (let x = 0; x < 1024 * bis; x += 3) {
      const y = 32 + Math.sin(x * 0.013) * 3;
      if (e >= 0) {
        c.fillStyle = 'rgba(0,0,0,.72)';
        c.fillRect(x, y - 4, 4, 8);
        c.fillStyle = 'rgba(255,255,255,.75)';
        c.fillRect(x, y - 8 - q() * 5, 3, 4);
        c.fillRect(x, y + 5 + q() * 5, 3, 3);
      }
      if (e <= 0 && q() < 0.75) {
        c.globalAlpha = 0.5 + q() * 0.5;
        c.fillStyle = farbe;
        for (let k = 0; k < 4; k++) c.fillRect(x + q() * 5, y - 12 + q() * 24, 2 + q() * 5, 1 + q() * 3);
        c.globalAlpha = 1;
      }
    }
    spurTex.needsUpdate = true;
  };

  // ---------- Biegen
  const paar = [0.62, -0.62].map((zz) => {
    const st = streifen(),
      m = new THREE.Mesh(st.geo, probenstoff('holz')),
      g = new THREE.Group();
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    g.position.set(0, HOCH, zz);
    g.add(m);
    const hb = new Bau();
    hb.nimm(
      rohr(
        [
          [0, 0.12, 0.24],
          [0, 0.12, -0.24],
        ],
        () => 0.035,
        { seg: 10 },
      ),
      'stahl',
    );
    for (const q of [-1, 1])
      hb.nimm(
        rohr(
          [
            [0, 0.12, q * 0.24],
            [0, -0.18, q * 0.24],
            [0, -0.42, 0],
          ],
          () => 0.028,
          { seg: 10 },
        ),
        'stahl',
      );
    hb.nimm(
      rohr(
        [
          [0, -0.4, 0],
          [0, -0.66, 0],
        ],
        () => 0.035,
        { seg: 10 },
      ),
      'stahl',
    );
    hb.nimm(zyl(0.3, 0.3, 0.05, 36, 0.01), 'stahl', [0, -0.66, 0]);
    const haken = hb.fertig(),
      scheiben = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const s2 = new THREE.Mesh(
        tex(zyl(0.17 + i * 0.012, 0.17 + i * 0.012, 0.075, 34, 0.012), 'y'),
        stoff('guss', { farbe: '#3a4046' }),
      );
      s2.position.y = -0.6 + i * 0.079;
      s2.castShadow = true;
      scheiben.add(s2);
    }
    haken.add(scheiben);
    g.add(haken);
    b.gruppe.add(g);
    return {
      ...st,
      m,
      g,
      haken,
      scheiben,
      mm: 0,
      soll: { mm: 0, bleibt: 0, lage: 'haelt' } as Biegung,
      bruch: 0,
      pl: 0,
    };
  });

  // ---------- Erhitzen
  const tiegel = [-0.85, 0.85].map((x) => {
    const g = new THREE.Group(),
      tb = new Bau();
    g.position.set(O + x, 0.62, 0.15);
    tb.nimm(kasten(1.15, 0.09, 1.0, 0.03), stoff('ton', { farbe: '#6d5a4c', farbe2: '#4e4038' }), [0, 0, 0]);
    for (const [bx, bz, w, t] of [
      [0, 0.46, 1.15, 0.08],
      [0, -0.46, 1.15, 0.08],
      [0.54, 0, 0.08, 1],
      [-0.54, 0, 0.08, 1],
    ] as [number, number, number, number][])
      tb.nimm(kasten(w, 0.17, t, 0.02), stoff('ton', { farbe: '#6d5a4c', farbe2: '#4e4038' }), [
        bx,
        0.08,
        bz,
      ]);
    g.add(tb.fertig());
    const block = new THREE.Mesh(tex(kasten(0.5, 0.5, 0.5, 0.035), 'y'), probenstoff('kupfer'));
    block.geometry.translate(0, 0.25, 0);
    block.position.y = 0.05;
    block.castShadow = true;
    const lache = new THREE.Mesh(tex(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 40), 'y'), block.material);
    lache.scale.set(1.12, 1, 0.98);
    lache.position.y = 0.09;
    lache.visible = false;
    const scherben = new THREE.Group(),
      q = zufall(8);
    for (let i = 0; i < 9; i++) {
      const s2 = new THREE.Mesh(
        tex(new THREE.TetrahedronGeometry(0.11 + q() * 0.13).toNonIndexed(), 'y'),
        block.material,
      );
      s2.position.set((q() - 0.5) * 0.7, 0.13, (q() - 0.5) * 0.55);
      s2.rotation.set(q() * 6, q() * 6, q() * 6);
      s2.castShadow = true;
      scherben.add(s2);
    }
    scherben.visible = false;
    const brand = flamme(0.75, 0.26, 4, 7);
    brand.position.y = 0.4;
    brand.visible = false;
    g.add(block, lache, scherben, brand);
    b.gruppe.add(g);
    return {
      g,
      block,
      lache,
      scherben,
      brand,
      lage: 'fest' as Hitzelage,
      t: 0,
      farbe: new THREE.Color(),
      rau: 0.4,
    };
  });
  const feuer = [-1.35, 0, 1.35].map((x, i) => {
    const m = flamme(1.15, 0.42, 5, 11 + i);
    m.position.set(O + x, 0.45, -0.5);
    b.gruppe.add(m);
    return m;
  });
  const schein = new THREE.PointLight('#ff9a4a', 0, 9, 1.6);
  schein.position.set(O, 1.3, 0.5);
  b.gruppe.add(schein);

  let A: StoffId = 'feuerstein',
    C: StoffId = 'stahl',
    probe: Probe = 'ritzen',
    grad = 20,
    gradZeig = 20;
  const blick = new THREE.Vector3(...z0);
  b.zeige = (p) => {
    probe = p;
    const [ziel, rahmen, richtung] = ORT[p];
    b.fasse(ziel, rahmen, richtung);
    blick.set(...ziel);
    b.licht.target.position.copy(blick);
    b.licht.position.set(blick.x - 5, 9, 7.5);
    beschrifte();
    u.anstoss();
  };
  const beschrifte = (): void => {
    const zeigt = (id: string, t: string | null, ort: V3): void => b.schild(id, t, ort);
    zeigt('r1', probe === 'ritzen' ? STOFFE[C].name : null, [RX - 1.15, 0.1, 1.05]);
    zeigt('b1', probe === 'biegen' ? STOFFE[A].name : null, [-2.1, HOCH + 0.34, 0.62]);
    zeigt('b2', probe === 'biegen' ? STOFFE[C].name : null, [2.1, HOCH + 0.38, -0.62]);
    zeigt('e1', probe === 'erhitzen' ? STOFFE[A].name : null, [O - 0.85, 0.42, 1.25]);
    zeigt('e2', probe === 'erhitzen' ? STOFFE[C].name : null, [O + 0.85, 0.42, 1.25]);
  };
  const setzeStoff = (m: THREE.Mesh, id: StoffId): void => {
    (m.material as THREE.Material).dispose();
    m.material = probenstoff(id);
  };
  b.stoffe = (x, y) => {
    A = x;
    C = y;
    setzeStoff(tafel, y);
    setzeStoff(stiftnetz, x);
    stiftspitze.material = stiftnetz.material;
    spur.visible = false;
    paar.forEach((q, i) => {
      setzeStoff(q.m, i ? y : x);
      q.bruch = q.mm = q.pl = 0;
    });
    tiegel.forEach((q, i) => {
      setzeStoff(q.block, i ? y : x);
      const m = q.block.material as THREE.MeshStandardMaterial;
      q.lache.material = m;
      q.scherben.children.forEach((k) => ((k as THREE.Mesh).material = m));
      q.farbe.copy(m.color);
      q.rau = m.roughness;
      q.t = 0;
    });
    beschrifte();
    u.anstoss();
  };
  b.ritze = (e, dann) => {
    ritz = { an: true, uhr: 0, e, dann };
    spur.visible = true;
    maleSpur(0, e);
    u.anstoss();
  };
  b.biege = (q, kg) => {
    const n = kg <= 0 ? 0 : klemme(Math.round(1 + Math.log(1 + kg) * 1.75), 1, 9);
    paar.forEach((p, i) => {
      p.soll = q[i]!;
      p.scheiben.children.forEach((c, k) => (c.visible = k < n && q[i]!.lage !== 'gebrochen'));
      p.haken.visible = q[i]!.lage !== 'gebrochen';
    });
    u.anstoss();
  };
  b.heize = (g, lagen) => {
    grad = g;
    tiegel.forEach((t, i) => (t.lage = lagen[i]!));
    u.anstoss();
  };
  const kohle = new THREE.Color('#0d0c0b'),
    asche = new THREE.Color('#b9b5ac'),
    kalk = new THREE.Color('#f4f1e8'),
    gl = new THREE.Color();
  b.bewege = (dt) => {
    let wach = false;
    // Ritzen
    if (ritz.an) {
      ritz.uhr += dt / (u.ruhig ? 0.5 : 1.5);
      const t = klemme((ritz.uhr - 0.15) / 0.7),
        zit = ritz.e > 0 ? Math.sin(ritz.uhr * 90) * 0.006 : 0;
      stift.position.set(
        RX - 1.2 + 2.4 * t,
        0.222 -
          (ritz.e > 0 ? 0.03 : 0) +
          (ritz.uhr < 0.15 ? (0.15 - ritz.uhr) * 2 : 0) +
          (ritz.uhr > 0.88 ? (ritz.uhr - 0.88) * 2.4 : 0) +
          zit,
        0.1,
      );
      maleSpur(t, ritz.e);
      if (ritz.uhr >= 1) {
        ritz.an = false;
        klang(ritz.e > 0 ? 'abschlag' : 'dumpf');
        ritz.dann?.();
      }
      wach = true;
    } else {
      const x = daempfe(stift.position.x || RX - 1.2, RX - 1.2, 4, dt);
      stift.position.set(x, daempfe(stift.position.y, 0.52, 6, dt), 0.1);
      if (Math.abs(x - RX + 1.2) > 0.004) wach = true;
    }
    // Biegen
    for (const p of paar) {
      const mm = daempfe(p.mm, p.soll.mm, p.soll.lage === 'gebrochen' ? 30 : 9, dt),
        br = daempfe(p.bruch, p.soll.lage === 'gebrochen' ? 1 : 0, 5, dt),
        pl = p.soll.mm > 0.1 ? klemme(p.soll.bleibt / p.soll.mm) : 0;
      if (Math.abs(mm - p.mm) > 0.004 || Math.abs(br - p.bruch) > 0.001) wach = true;
      p.mm = mm;
      p.bruch = br < 0.004 ? 0 : br;
      p.pl = daempfe(p.pl, pl, 8, dt);
      p.form(p.mm, p.pl, p.bruch);
      p.haken.position.y = -p.mm / 50;
    }
    // Erhitzen
    gradZeig = daempfe(gradZeig, grad, 3, dt);
    if (Math.abs(gradZeig - grad) > 1) wach = true;
    const hitze = klemme(gradZeig / 1700);
    feuer.forEach((m, i) => {
      m.visible = gradZeig > 90;
      m.scale.set(0.5 + hitze * 0.6, 0.2 + hitze * 1.15, 0.5 + hitze * 0.5);
      m.position.x = O + (i - 1) * 1.35;
    });
    schein.intensity = hitze ** 1.4 * 15;
    const an = probe === 'erhitzen';
    for (const t of tiegel) {
      const m = t.block.material as THREE.MeshStandardMaterial;
      t.t = daempfe(t.t, t.lage === 'fest' ? 0 : 1, 2.6, dt);
      if (t.t > 0.004 && t.t < 0.996) wach = true;
      const L = t.lage,
        w = t.t;
      m.emissive.copy(gl);
      m.emissiveIntensity = gluehfarbe(gradZeig, m.emissive) * (L === 'asche' || L === 'kalk' ? 0.35 : 1);
      m.color.copy(t.farbe).multiplyScalar(1 - 0.75 * klemme((gradZeig - 560) / 500));
      if (L === 'kohle') m.color.lerp(kohle, w);
      if (L === 'asche') m.color.lerp(asche, w);
      if (L === 'kalk') m.color.lerp(kalk, w);
      m.roughness =
        L === 'fluessig' ? t.rau + (0.08 - t.rau) * w : L === 'kohle' || L === 'asche' ? 0.95 : t.rau;
      const flach = sanft(w);
      t.block.visible = !(L === 'fluessig' && w > 0.9) && !(L === 'risse' && w > 0.3);
      t.block.scale.set(1, 1, 1);
      if (L === 'fluessig') t.block.scale.set(1 + flach * 0.5, 1 - flach * 0.86, 1 + flach * 0.4);
      if (L === 'weich') t.block.scale.set(1 + flach * 0.22, 1 - flach * 0.34, 1 + flach * 0.2);
      if (L === 'kohle') t.block.scale.set(1 - flach * 0.16, 1 - flach * 0.12, 1 - flach * 0.16);
      if (L === 'asche') t.block.scale.set(1.1, 1 - flach * 0.8, 1.1);
      if (L === 'schaum') t.block.scale.set(1 + flach * 0.5, 1 + flach * 0.3, 1 + flach * 0.5);
      t.lache.visible = L === 'fluessig' && w > 0.35;
      t.lache.scale.set(1.12 * sanft(klemme((w - 0.3) / 0.6)), 1, 0.98 * sanft(klemme((w - 0.3) / 0.6)));
      t.scherben.visible = L === 'risse' && w > 0.3;
      t.brand.visible = L === 'kohle' && gradZeig > 240;
    }
    if (an && gradZeig > 60) wach = true;
    return wach;
  };
  b.zeige('ritzen');
  return b;
}
