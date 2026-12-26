import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { klang } from '../../core/klang.ts';
import { zahl } from '../../core/time.ts';
import { klemme } from '../../core/zahlen.ts';
import { zufall, zwischen } from '../../core/zufall.ts';
import { raeumeAb } from '../../three/buehne.ts';
import {
  Bau,
  GRAD,
  dreh,
  kasten,
  kugel,
  rohr,
  tex,
  unruhe,
  zyl,
  type Geo,
  type V3,
} from '../../three/kit.ts';
import { rauch, stab } from '../../three/landschaft.ts';
import { flamme } from '../../three/natur.ts';
import { neuerStoff, stoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler, Segmente } from '../../ui/index.tsx';
import {
  KUPFER_FLUESSIG,
  RAFFER,
  SCHLACKE_FLUESSIG,
  abErz,
  eisengrenze,
  grenze,
  nachlegen,
  neuerOfen,
  oeffne,
  schritt,
  type Ergebnis,
  type Erz,
  type Fund,
  type Ofen,
} from '../modelle/ofen.ts';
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
import s from './ofen.module.css';

export const text: VersuchsText = {
  aufgaben: {
    kupfer: 'Gewinne aus Malachit einen Kuchen aus geflossenem Kupfer.',
    wind: 'Bring den Ofen mit Eisenerz über 1200 Grad und erhalte trotzdem kein Eisen.',
    luppe: 'Gewinne eine Luppe, aus der die Schlacke abgelaufen ist.',
    guss: 'Baue den Schacht so um, dass das Eisen selbst fließt.',
  },
  erklaerung: [
    'Erz ist Metall, das Sauerstoff festhält. Hitze allein trennt die beiden nicht. Glühende Holzkohle macht aus knapper Luft Kohlenmonoxid, und dieses Gas nimmt dem Erz den Sauerstoff ab.',
    'Das Gebläse wirkt in zwei Richtungen. Mehr Wind macht den Ofen heißer, lässt dem Gas an der Glut aber weniger Zeit, zu Kohlenmonoxid zu werden. Ein volles, hohes Kohlebett gleicht das aus.',
    'Kupfer gibt seinen Sauerstoff schon an eine Spur dieses Gases ab. Eisen hält ihn fest: Bei 1200 Grad müssen drei Viertel des Kohlengases Kohlenmonoxid sein. Darum gelingt Kupfer fast auf der ganzen Karte und Eisen nur oben rechts.',
    'Im Rennofen wird das Eisen nicht flüssig. Flüssig wird das Gestein darum herum. Das kostet viel Metall, denn diese Schlacke läuft nur, wenn sie selbst reichlich Eisenoxid enthält.',
    'Im hohen Schacht bleibt das Eisen länger in Kohlenmonoxid und nimmt Kohlenstoff auf. Mit gut zwei Prozent schmilzt es Hunderte Grad früher als reines Eisen. So goss man in China Pflugscharen und Töpfe, lange bevor Europa Hochöfen kannte.',
  ],
  vereinfacht:
    'Ein einziger Wert für Hitze und Gas steht für den ganzen Schacht. In Wirklichkeit ist es vor der Düse am heißesten, und jede Schicht hat ihr eigenes Gas. Die Grenze zwischen Eisenerz und Eisen ist aus dem chemischen Gleichgewicht berechnet, Ausbeute und Dauer sind auf bekannte Eckwerte abgestimmt. Eine Sekunde steht für fünf Minuten.',
  quellen: ['craddock-1995', 'tylecote-1976', 'bogdandy-1971', 'killick-2016', 'wagner-1993', 'roberts-2009'],
};

const NAME: Record<Ergebnis, string> = {
  kalt: 'Kaltes Erz',
  geroestet: 'Geröstetes Erz',
  perlen: 'Kupferperlen',
  kuchen: 'Kupferkuchen',
  verbrannt: 'Verbranntes Kupfer',
  schlacke: 'Eisenschlacke',
  schwamm: 'Eisen in Schlacke',
  luppe: 'Luppe',
  stahlluppe: 'Harte Luppe',
  guss: 'Gusseisen',
};
function urteil(f: Fund): { text: string; art: 'gut' | 'schlecht' | null } {
  const p = `${zahl(Math.round(f.ausbeute * 100))} Prozent`,
    c = zahl(f.c, 1);
  switch (f.art) {
    case 'kalt':
      return { text: 'Der Ofen war noch kalt. Das Erz liegt unverändert darin.', art: null };
    case 'geroestet':
      return {
        text: 'Das Erz ist nur geröstet. Es hat Wasser und Kohlensäure verloren, den Sauerstoff aber behalten.',
        art: 'schlecht',
      };
    case 'perlen':
      return {
        text: `Kupfer ist entstanden, aber nicht geflossen. Es steckt in Körnern im Gestein. Man muss alles zerschlagen und die Perlen auslesen. Ausbeute ${p}.`,
        art: null,
      };
    case 'kuchen':
      return {
        text: `Am Grund liegt ein Kupferkuchen. Das Metall ist geschmolzen und unter der leichteren Schlacke zusammengelaufen. Ausbeute ${p}.`,
        art: 'gut',
      };
    case 'verbrannt':
      return {
        text: 'Das Kupfer war schon da und ist wieder verbrannt. Als die Kohle knapp wurde, kam der Sauerstoff zurück.',
        art: 'schlecht',
      };
    case 'schlacke':
      return {
        text: `Schwere schwarze Schlacke, kein Eisen. Mit ${zahl(Math.round(f.heissest))} Grad war es heiß genug, doch bei so viel Wind behielt das Eisen seinen Sauerstoff und löste sich in der Schlacke.`,
        art: 'schlecht',
      };
    case 'schwamm':
      return {
        text: `Eisen ist entstanden, aber es klebt in zäher Schlacke. Unter ${zahl(SCHLACKE_FLUESSIG)} Grad läuft sie nicht ab, und beim Schmieden zerfällt der Klumpen.`,
        art: null,
      };
    case 'luppe':
      return {
        text: `Eine Luppe aus weichem Eisen. Der Schmied hämmert die letzten Schlackenreste heraus. ${p} des Eisens sind gewonnen, der Rest steckt in der Schlacke.`,
        art: 'gut',
      };
    case 'stahlluppe':
      return {
        text: `Eine Luppe mit ${c} Prozent Kohlenstoff, hart wie Stahl. So etwas gelang auch in manchen afrikanischen Öfen. Ausbeute ${p}.`,
        art: 'gut',
      };
    case 'guss':
      return {
        text: `Das Eisen ist geflossen. Es enthält ${c} Prozent Kohlenstoff, füllt jede Form und springt unter dem Hammer. Ausbeute ${p}.`,
        art: 'gut',
      };
  }
}

interface Bank extends Werkbank {
  o: Ofen;
  neu(erz: Erz, hoehe: number): void;
  /** Kohle fällt sichtbar nach */
  fuelle(): void;
  zeige(f: Fund): void;
  melde: ((o: Ofen) => void) | null;
}

export default function OfenVersuch() {
  const { loese } = useLabor();
  const r = useProgramm<Bank>(baue);
  const [erz, setErz] = useState<Erz>('malachit');
  const [hoehe, setHoehe] = useState(1.3);
  const [luft, setLuft] = useState(0.35);
  const [o, setO] = useState<Ofen>(() => neuerOfen('malachit', 1.3));
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' | null }>({
    text: 'Der Schacht ist im Wechsel mit Holzkohle und Malachit gefüllt. Zünde ihn an und gib ihm Wind.',
  });
  const spur = useRef<[number, number][]>([]);
  const rat = useRef('');

  const auftragen = useCallback((a: Ofen): void => {
    setO({ ...a });
    if (!a.brennt) return;
    spur.current.push([a.T, a.co]);
    const [t, art] = lage(a);
    if (rat.current !== t) {
      rat.current = t;
      setBefund({ text: t, art });
    }
  }, []);
  useEffect(() => {
    const p = r.p.current;
    if (!p) return;
    p.melde = auftragen;
    return () => void (p.melde = null);
  }, [r.da, r.p, auftragen]);

  const stelle = (e: Erz, h: number): void => {
    setErz(e);
    setHoehe(h);
    spur.current = [];
    r.p.current?.neu(e, h);
    setO(neuerOfen(e, h));
    setBefund({
      text:
        e === 'malachit'
          ? 'Der Schacht ist im Wechsel mit Holzkohle und Malachit gefüllt. Zünde ihn an und gib ihm Wind.'
          : 'Der Schacht ist im Wechsel mit Holzkohle und Eisenerz gefüllt. Vergleiche auf der Karte, wo Eisen entsteht.',
    });
  };
  const haupt = (): void => {
    const p = r.p.current;
    if (!p) return;
    if (p.o.offen) {
      klang('klick');
      return stelle(erz, hoehe);
    }
    if (!p.o.brennt) {
      p.o.brennt = true;
      p.o.luft = luft;
      klang('zisch');
      p.u.anstoss();
      return setO({ ...p.o });
    }
    const f = oeffne(p.o);
    p.o.brennt = false;
    p.o.offen = true;
    p.zeige(f);
    klang('bruch');
    const u = urteil(f);
    setBefund(u);
    setO({ ...p.o });
    const gut =
      f.art === 'kuchen'
        ? 'kupfer'
        : f.art === 'schlacke' && f.heissest >= 1200
          ? 'wind'
          : f.art === 'luppe' || f.art === 'stahlluppe'
            ? 'luppe'
            : f.art === 'guss'
              ? 'guss'
              : null;
    if (gut) loese(gut);
  };
  const lege = (): void => {
    const p = r.p.current;
    if (!p) return;
    nachlegen(p.o);
    p.fuelle();
    klang('dumpf');
    setO({ ...p.o });
  };
  const blase = (v: number): void => {
    setLuft(v);
    if (r.p.current) r.p.current.o.luft = v;
    r.p.current?.u.anstoss();
  };
  const metall = o.fest + o.fluss;
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Aufgeschnittener Lehmofen, ${zahl(hoehe, 1)} Meter hoch, gefüllt mit Holzkohle und ${erz === 'malachit' ? 'Malachit' : 'Eisenerz'}. ${o.brennt ? `Er glüht bei ${Math.round(o.T)} Grad.` : 'Er brennt nicht.'}`}
        />
      </Tisch>
      <Griffe>
        <Knopf art="haupt" onClick={haupt}>
          {o.offen ? 'Neu füllen' : o.brennt ? 'Aufbrechen' : 'Anzünden'}
        </Knopf>
        <Knopf disabled={!o.brennt || o.bett > 0.92} onClick={lege}>
          Kohle nachlegen
        </Knopf>
        <Regler
          label="Gebläse"
          wert={Math.round(luft * 100)}
          min={0}
          max={100}
          text={`${Math.round(luft * 100)} %`}
          onWert={(v) => blase(v / 100)}
        />
      </Griffe>
      <Steuerung>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Ofenkarte">
          <Karte erz={erz} T={o.T} co={o.co} an={o.brennt} spur={spur.current} />
        </Gruppe>
        <Messwerte>
          <Messwert
            name="Hitze vor der Düse"
            wert={zahl(Math.round(o.T / 5) * 5)}
            einheit="°C"
            anteil={o.T / 1450}
          />
          <Messwert
            name="Kohle im Schacht"
            wert={Math.round(o.bett * 100)}
            einheit="%"
            anteil={o.bett}
            warnung={o.brennt && o.bett < 0.35}
          />
          <Messwert name="Erz noch unverändert" wert={Math.round(o.erz * 100)} einheit="%" anteil={o.erz} />
          <Messwert
            name={erz === 'malachit' ? 'Kupfer' : 'Eisen'}
            wert={Math.round(metall * 100)}
            einheit="%"
            anteil={metall}
          />
        </Messwerte>
        <Gruppe titel="Aufbau">
          <Segmente
            label="Erz"
            wert={erz}
            optionen={[
              { wert: 'malachit', name: 'Malachit' },
              { wert: 'eisenerz', name: 'Eisenerz' },
            ]}
            onWahl={(v) => !o.brennt && stelle(v, hoehe)}
          />
          <Regler
            label="Höhe des Schachts"
            wert={hoehe}
            min={0.5}
            max={3}
            schritt={0.1}
            text={`${zahl(hoehe, 1)} m`}
            disabled={o.brennt}
            onWert={(v) => stelle(erz, v)}
          />
        </Gruppe>
      </Steuerung>
    </>
  );
}

/** Was gerade im Ofen geschieht, in einem Satz */
function lage(o: Ofen): [string, 'gut' | 'schlecht' | null] {
  const kupfer = o.erzart === 'malachit',
    metall = o.fest + o.fluss;
  if (o.bett < 0.22)
    return ['Die Holzkohle ist fast verbrannt. Lege nach, sonst zieht Luft durch den Schacht.', 'schlecht'];
  if (o.erz < 0.05)
    return [
      metall > 0.1
        ? 'Alles Erz ist verwandelt. Jetzt lohnt es sich, den Ofen aufzubrechen.'
        : 'Vom Erz ist nichts mehr übrig. Brich den Ofen auf und sieh nach.',
      null,
    ];
  if (o.T < abErz[o.erzart])
    return ['Der Ofen heizt auf. Noch ist es zu kalt, das Erz gibt keinen Sauerstoff ab.', null];
  if (o.co < grenze(o.erzart, o.T))
    return [
      'Zu viel Wind für dieses Kohlebett. Das Gas ist zu arm an Kohlenmonoxid, das Eisenerz bleibt Oxid.',
      'schlecht',
    ];
  if (kupfer)
    return o.T < KUPFER_FLUESSIG
      ? ['Aus Malachit wird Kupfer. Es bleibt aber fest und in Körnern verteilt.', null]
      : ['Das Kupfer schmilzt und tropft durch die Kohle zum Grund.', 'gut'];
  if (o.fluss > 0.05)
    return ['Das Eisen hat so viel Kohlenstoff aufgenommen, dass es schmilzt und in den Herd rinnt.', 'gut'];
  if (o.T < SCHLACKE_FLUESSIG)
    return ['Eisen entsteht, aber die Schlacke bleibt zäh und hält es fest.', null];
  return ['Die Schlacke läuft ab. Das Eisen bleibt fest und backt vor der Düse zusammen.', 'gut'];
}

// ---------------------------------------------------------------- Ofenkarte

function Karte({
  erz,
  T,
  co,
  an,
  spur,
}: {
  erz: Erz;
  T: number;
  co: number;
  an: boolean;
  spur: [number, number][];
}) {
  const B = 400,
    H = 262,
    L = 46,
    R = 12,
    O = 12,
    U = 40,
    t0 = 500,
    t1 = 1450;
  const X = (t: number): number => L + ((klemme(t, t0, t1) - t0) / (t1 - t0)) * (B - L - R),
    unten = erz === 'malachit' ? 0 : 0.5,
    Y = (c: number): number => H - U - ((klemme(c, unten, 1) - unten) / (1 - unten)) * (H - U - O);
  const eisen: string[] = [];
  for (let t = abErz.eisenerz; t <= 1450; t += 10)
    eisen.push(`${X(t).toFixed(1)},${Y(eisengrenze(t)).toFixed(1)}`);
  const kupfer = erz === 'malachit';
  const eisenfeld = `${eisen.join(' ')} ${X(1450)},${Y(1)} ${X(abErz.eisenerz)},${Y(1)}`;
  const feld = (t: string, x: number, y: number, stark = false) => (
    <text x={x} y={y} fontSize={13} fontWeight={stark ? 640 : 460} fill={stark ? 'var(--fg)' : 'var(--fg-2)'}>
      {t}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${B} ${H}`}
      role="img"
      className={s.karte}
      aria-label={`Ofenkarte: Temperatur gegen Kohlenmonoxid. ${an ? `Der Ofen steht bei ${Math.round(T)} Grad und ${Math.round(co * 100)} Prozent.` : ''}`}
    >
      <rect x={L} y={O} width={B - L - R} height={H - U - O} fill="var(--feld)" />
      {kupfer ? (
        <>
          <rect
            x={X(abErz.malachit)}
            y={O}
            width={X(1450) - X(abErz.malachit)}
            height={Y(0.02) - O}
            className={s.metall}
          />
          <rect
            x={X(KUPFER_FLUESSIG)}
            y={O}
            width={X(1450) - X(KUPFER_FLUESSIG)}
            height={Y(0.02) - O}
            className={s.gut}
          />
          {feld('Kupfer entsteht', X(690), Y(0.32))}
          {feld('Kupfer fließt', X(1120), Y(0.32), true)}
          <polygon points={eisenfeld} className={s.fremd} />
          {feld('Eisen', X(900), Y(0.86))}
        </>
      ) : (
        <>
          <polygon points={eisenfeld} className={s.metall} />
          <clipPath id="ofen-rechts">
            <rect x={X(SCHLACKE_FLUESSIG)} y={O} width={B} height={H} />
          </clipPath>
          <polygon points={eisenfeld} className={s.gut} clipPath="url(#ofen-rechts)" />
          {feld('Eisen entsteht', X(860), Y(0.86))}
          {feld('Schlacke läuft', X(1205), Y(0.84), true)}
          {feld('Eisen fließt', X(1205), Y(0.95), true)}
          <line
            x1={X(SCHLACKE_FLUESSIG)}
            x2={X(1450)}
            y1={Y(0.925)}
            y2={Y(0.925)}
            stroke="var(--fg)"
            strokeDasharray="3 4"
          />
          {feld('Erz bleibt Oxid', X(1010), Y(0.6))}
        </>
      )}
      <line x1={L} x2={B - R} y1={H - U} y2={H - U} stroke="var(--fg-2)" />
      {[600, 800, 1000, 1200, 1400].map((t) => (
        <text key={t} x={X(t)} y={H - U + 16} fontSize={12} textAnchor="middle" fill="var(--fg-2)">
          {t === 1400 ? '1400 °C' : t}
        </text>
      ))}
      {(kupfer ? [0, 0.5, 1] : [0.5, 0.75, 1]).map((c) => (
        <text
          key={c}
          x={L - 6}
          y={Y(c) + (c === 1 ? 10 : 4)}
          fontSize={12}
          textAnchor="end"
          fill="var(--fg-2)"
        >
          {c * 100} %
        </text>
      ))}
      <text x={B - R} y={H - 6} fontSize={12} textAnchor="end" fill="var(--fg-2)">
        Senkrecht: Kohlenmonoxid am Kohlengas
      </text>
      {spur.length > 1 && (
        <polyline
          points={spur
            .filter(([t, c]) => t >= t0 && c >= unten)
            .map(([t, c]) => `${X(t).toFixed(1)},${Y(c).toFixed(1)}`)
            .join(' ')}
          fill="none"
          stroke="var(--fg)"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
      {an && <circle cx={X(T)} cy={Y(co)} r={7} fill="var(--fg)" stroke="var(--feld)" strokeWidth={2} />}
    </svg>
  );
}

// ---------------------------------------------------------------- Aufbau

const DUESE = 0.24;
const innen = (h: number): number => 0.17 + 0.045 * h;

function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [0.05, 0.24, 1],
    ziel: [0.02, 0.72, 0],
    rahmen: [1.55, 0.95],
    neigung: [0.9, 1.5],
    licht: [-1.4, 2.6, 2.6],
    belichtung: 1.12,
  }) as Bank;
  b.o = neuerOfen('malachit', 1.3);
  b.melde = null;
  const z = zufall(4);
  // Gemeinsame Glut: Jeder Ort leuchtet nach seiner Entfernung von der Düse
  const U = { uT: { value: 20 }, uLang: { value: 0.5 }, uZeitG: { value: 0 } };
  const heiss = <M extends THREE.MeshStandardMaterial>(m: M, staerke = 1): M => {
    const alt = m.onBeforeCompile.bind(m),
      schluessel = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (sh, re) => {
      alt(sh, re);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOrtG;')
        .replace(
          '#include <project_vertex>',
          'vec4 oG=vec4(transformed,1.);\n#ifdef USE_INSTANCING\noG=instanceMatrix*oG;\n#endif\nvOrtG=(modelMatrix*oG).xyz;\n#include <project_vertex>',
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vOrtG; uniform float uT,uLang,uZeitG;
          vec3 gluhe(vec3 q){ float d=q.y-${DUESE.toFixed(2)}; float t=uT*(d>0.?exp(-pow(d/uLang,1.25)*.9):1.+d*.55)-length(q.xz)*180.;
            t+=(sin(q.x*61.+uZeitG*1.7)+sin(q.y*53.-uZeitG*1.3)+sin(q.z*47.+uZeitG))*14.;
            float k=clamp((t-560.)/860.,0.,1.); return vec3(1.,.2+.5*k*k,.015+.2*k*k*k*k)*k*k*3.1; }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `outgoingLight+=gluhe(vOrtG)*${staerke.toFixed(2)};\n#include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => `${schluessel()}|glut${staerke}`;
    return m;
  };
  const kohleStoff = heiss(
    neuerStoff('stein', { farbe: '#242120', farbe2: '#151413', farbe3: '#3a3633', skala: 3, relief: 0.5 }),
  );
  const wandStoff = heiss(
    neuerStoff('lehm', { farbe: '#7a5a46', farbe2: '#4d392e', farbe3: '#93725a', skala: 1.6 }),
    0.42,
  );
  const aussen = neuerStoff('lehm', { farbe: '#8a6248', farbe2: '#644536', farbe3: '#a3805f', skala: 1.2 });
  const schnitt = neuerStoff('lehm', { farbe: '#a07c5e', farbe2: '#7f5f47', farbe3: '#b8977a', skala: 2 });
  const rohrton = neuerStoff('ton', { farbe: '#8d6046', farbe2: '#6c4735', skala: 1.4 });
  const erzStoff = heiss(neuerStoff('glatt', { farbe: '#ffffff', rau: 0.88 }));

  // Boden, Gebläse, Regal
  const fest = new Bau();
  fest.nimm(
    rohr(
      [
        [-0.98, 0.2, 0],
        [-0.6, DUESE, 0],
        [-0.24, DUESE, 0],
      ],
      (t) => 0.062 - 0.02 * t,
      { seg: 16 },
    ),
    rohrton,
  );
  for (const q of [-1, 1]) {
    fest.nimm(
      dreh(
        [
          [0, 0],
          [0.19, 0],
          [0.25, 0.1],
          [0.26, 0.17],
          [0.225, 0.17],
          [0.21, 0.08],
        ],
        40,
      ),
      'tonDunkel',
      [-1.24, 0, q * 0.29],
    );
    fest.nimm(
      rohr(
        [
          [-1.06, 0.14, q * 0.24],
          [-0.99, 0.18, q * 0.1],
          [-0.93, 0.205, 0],
        ],
        0.04,
        { seg: 12 },
      ),
      rohrton,
    );
  }
  fest.nimm(kasten(0.96, 0.05, 0.4, 0.012), 'holz', [1.08, 0.2, 0.3]);
  for (const x of [0.7, 1.46]) fest.nimm(kasten(0.08, 0.18, 0.34, 0.012), 'holzDunkel', [x, 0.09, 0.3]);
  b.gruppe.add(fest.fertig());
  const baelge = [-1, 1].map((q) => {
    const g = new THREE.Group(),
      haut = new Bau(),
      stange = new Bau();
    haut.nimm(
      dreh(
        [
          [0.24, 0],
          [0.2, 0.09],
          [0.06, 0.15],
          [0, 0.152],
        ],
        36,
      ),
      stoff('leder', { farbe: '#8a5f3c', farbe2: '#5b3a24', skala: 2 }),
    );
    stange.nimm(stab([0, 0, 0], [0, 0.62, 0], 0.014), 'holzHell');
    stange.nimm(zyl(0.05, 0.05, 0.015, 20), 'holz', [0, 0, 0]);
    const H = haut.fertig(),
      S = stange.fertig();
    g.position.set(-1.24, 0.17, q * 0.29);
    g.add(H, S);
    b.gruppe.add(g);
    return { H, S };
  });

  // Füllung
  const NK = 900,
    NE = 170;
  const klotz = kantig(0.34, 3, [1.35, 0.8, 0.85]),
    brocken = kantig(0.24, 8, [1.1, 0.85, 1]);
  const kohle = new THREE.InstancedMesh(klotz, kohleStoff, NK),
    erz = new THREE.InstancedMesh(brocken, erzStoff, NE);
  erz.setColorAt(0, new THREE.Color('#fff'));
  for (const m of [kohle, erz]) {
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    b.gruppe.add(m);
  }
  interface Stueck {
    x: number;
    y: number;
    z: number;
    g: number;
    dreh: THREE.Quaternion;
    fall: number;
  }
  let kohlen: Stueck[] = [],
    erze: Stueck[] = [],
    sink = 0,
    level = 1,
    H = 1.3;
  const o3 = new THREE.Object3D(),
    farbe = new THREE.Color();
  const drehung = (): THREE.Quaternion =>
    new THREE.Quaternion().setFromEuler(new THREE.Euler(z() * 6, z() * 6, z() * 6));

  let mantel: THREE.Group | null = null;
  const maurer = (h: number): void => {
    if (mantel) {
      b.gruppe.remove(mantel);
      mantel.traverse((x) => x instanceof THREE.Mesh && (x.geometry as THREE.BufferGeometry).dispose());
    }
    const ri = innen(h),
      von = Math.PI / 2 + 56 * GRAD,
      bis = Math.PI * 2.5 - 56 * GRAD,
      w = new Bau();
    const da = (y: number): number => ri + 0.17 - 0.07 * (y / h);
    w.nimm(
      unruhe(
        dreh(
          [
            [da(0) + 0.03, 0],
            [da(h * 0.3), h * 0.3],
            [da(h * 0.7), h * 0.7],
            [da(h), h - 0.02],
            [da(h) - 0.02, h],
          ],
          56,
          { von, bis },
        ),
        0.018,
        3,
        4,
      ),
      aussen,
    );
    w.nimm(
      dreh(
        [
          [ri + 0.02, h],
          [ri, h - 0.02],
          [ri, h * 0.5],
          [ri, 0.06],
          [0, 0.03],
        ],
        56,
        { von, bis },
      ),
      wandStoff,
    );
    w.nimm(
      dreh(
        [
          [da(h) - 0.02, h],
          [ri + 0.02, h],
        ],
        56,
        { von, bis },
      ),
      schnitt,
    );
    // Schnittflächen der Wand
    for (const a of [von, bis]) {
      const form = new THREE.Shape([
        new THREE.Vector2(ri, 0),
        new THREE.Vector2(da(0) + 0.03, 0),
        new THREE.Vector2(da(h * 0.3), h * 0.3),
        new THREE.Vector2(da(h * 0.7), h * 0.7),
        new THREE.Vector2(da(h) - 0.01, h - 0.005),
        new THREE.Vector2(ri + 0.01, h - 0.005),
      ]);
      const g = tex(new THREE.ShapeGeometry(form) as unknown as Geo);
      if (a === von) {
        // Vorderseite zeigt zum Betrachter, auch auf der gespiegelten Seite
        const idx = g.getIndex()!;
        for (let i = 0; i < idx.count; i += 3) {
          const k = idx.getX(i);
          idx.setX(i, idx.getX(i + 1));
          idx.setX(i + 1, k);
        }
        g.getAttribute('normal').array.fill(0);
        for (let i = 0; i < g.getAttribute('normal').count; i++) g.getAttribute('normal').setZ(i, -1);
      }
      w.nimm(g, schnitt, [0, 0, 0], [0, -a / GRAD, 0]);
    }
    w.nimm(
      dreh(
        [
          [0, 0.031],
          [da(0) + 0.02, 0.031],
        ],
        48,
      ),
      stoff('erde', { farbe: '#3c3029', farbe2: '#2a221e', skala: 2 }),
      [0, -0.02, 0],
    );
    mantel = w.fertig();
    b.gruppe.add(mantel);
  };
  const schichte = (h: number): void => {
    const ri = innen(h),
      k = 0.034 * (ri / 0.23),
      dy = k * 1.42,
      dx = k * 1.8;
    kohlen = [];
    erze = [];
    let reihe = 0;
    for (let y = 0.075; y < h - 0.03; y += dy, reihe++) {
      const lage = y > 0.42 && Math.floor(reihe / 2) % 4 === 1;
      for (let x = -ri; x <= ri; x += dx)
        for (let q = -ri; q <= 0.09; q += dx) {
          const px = x + (reihe % 2 ? dx / 2 : 0) + zwischen(z, -0.4, 0.4) * k,
            pz = q + (reihe % 2 ? dx / 2 : 0) + zwischen(z, -0.4, 0.4) * k;
          // Hinten verdeckte Stücke spart sich der Ofen
          if (
            Math.hypot(px, pz) > ri - k * 0.7 ||
            pz > 0.07 ||
            (pz < -0.03 - k * 2 && Math.hypot(px, pz) < ri * 0.72 && y < h - 0.2 - k * 5)
          )
            continue;
          const st: Stueck = {
            x: px,
            y: y + zwischen(z, -0.3, 0.3) * k,
            z: pz,
            g: k * zwischen(z, 0.85, 1.25),
            dreh: drehung(),
            fall: 0,
          };
          if (lage && z() < 0.8 && erze.length < NE) erze.push({ ...st, g: st.g * 0.82 });
          else if (kohlen.length < NK) kohlen.push(st);
        }
    }
    erze.sort((a, c) => a.y - c.y);
  };

  // Was im Herd zusammenläuft
  const klumpen = new THREE.Mesh(
    tex(unruhe(new THREE.IcosahedronGeometry(1, 3) as Geo, 0.3, 1.6, 3)),
    heiss(neuerStoff('rost', { farbe: '#5a5048', farbe2: '#3f3833', farbe3: '#7c6656', skala: 3 }), 1.15),
  );
  const sumpf = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 0.9, 1, 48),
    new THREE.MeshStandardMaterial({
      color: '#ff9a3c',
      roughness: 0.25,
      metalness: 0.4,
      emissive: '#ff6a12',
      emissiveIntensity: 2.4,
    }),
  );
  const rinnsal = new THREE.Mesh(
    tex(
      rohr(
        [
          [0.02, 0.09, 0.1],
          [0.05, 0.055, 0.26],
          [0.12, 0.03, 0.42],
          [0.2, 0.022, 0.56],
        ],
        (t) => 0.026 + 0.03 * t,
        { seg: 10, flach: 0.45 },
      ),
    ),
    neuerStoff('glut', { p: [1.1, 3, 0, 0], skala: 6 }),
  );
  const lache = new THREE.Mesh(
    tex(unruhe(kugel(0.17, [1.35, 0.14, 0.9], 24), 0.02, 5, 3)),
    neuerStoff('glut', { p: [0.95, 2.6, 0, 0], skala: 4 }),
  );
  lache.position.set(0.24, 0.012, 0.62);
  b.gruppe.add(klumpen, sumpf, rinnsal, lache);
  const tropfen = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.009, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#ffb45a' }),
    14,
  );
  tropfen.frustumCulled = false;
  b.gruppe.add(tropfen);

  const feuer = flamme(0.62, 0.2, 6, 5),
    dunst = rauch({ h: 1.0, r: 0.2, n: 30, farbe: '#b9b3aa', deck: 0.22, tempo: 0.16, wind: 0.25 });
  b.gruppe.add(feuer, dunst);
  const schein = new THREE.PointLight('#ff9d4e', 0, 2.2, 2);
  schein.position.set(0, 0.34, 0.5);
  b.gruppe.add(schein);

  // Regal mit den letzten Ergebnissen
  const plaetze: { g: THREE.Group; name: string }[] = [];
  const ordne = (): void => {
    for (let i = 0; i < 3; i++) {
      const p = plaetze[i];
      if (p) p.g.position.set(0.77 + i * 0.31, 0.225, 0.3);
      b.schild(`f${i}`, p ? p.name : null, [0.77 + i * 0.31, 0.08, 0.54]);
    }
  };
  b.zeige = (f) => {
    const g = stueck(f.art);
    b.gruppe.add(g);
    plaetze.push({ g, name: NAME[f.art] });
    if (plaetze.length > 3) {
      const alt = plaetze.shift()!;
      b.gruppe.remove(alt.g);
      raeumeAb(alt.g);
    }
    ordne();
    u.anstoss();
  };
  b.neu = (erzart, hoehe) => {
    const luft = b.o.luft;
    b.o = neuerOfen(erzart, hoehe);
    b.o.luft = luft;
    H = hoehe;
    U.uT.value = 20;
    sink = 0;
    level = 1;
    maurer(hoehe);
    schichte(hoehe);
    U.uLang.value = 0.34 + hoehe * 0.16;
    b.fasse([0, Math.max(0.55, hoehe * 0.5 + 0.12), 0], [1.5, Math.max(0.7, hoehe / 2 + 0.26)]);
    u.anstoss();
  };
  b.fuelle = () => {
    for (const k of kohlen) k.fall = 1;
    u.anstoss();
  };

  let uhr = 0,
    puls = 0;
  const GRUEN = new THREE.Color('#2f8f66'),
    ROT = new THREE.Color('#8c3f22'),
    GRAU = new THREE.Color('#5d5a57'),
    KUPFER = new THREE.Color('#b4633c');
  b.bewege = (dt, t) => {
    const o = b.o;
    for (let r = dt * RAFFER; r > 0; r -= 0.5) schritt(o, Math.min(r, 0.5));
    uhr += dt;
    if (uhr > 0.25 && (o.brennt || o.T > 60)) {
      uhr = 0;
      b.melde?.(o);
    }
    U.uT.value = o.offen ? Math.min(o.T, 1000) * 0.7 : o.T;
    U.uZeitG.value = t;
    // Füllung sinkt mit dem Abbrand
    if (o.brennt) sink += (dt * RAFFER * (0.0012 + 0.0062 * o.luft)) / Math.sqrt(o.hoehe / 1.3);
    level += (o.bett - level) * Math.min(1, dt * 6);
    const oben = 0.06 + level * (H - 0.09),
      weg = sink * (H - 0.09);
    for (let i = 0; i < NK; i++) {
      const k = kohlen[i];
      let g = 0;
      if (k) {
        const spanne = H - 0.12;
        let y = ((((k.y - 0.075 - weg) % spanne) + spanne) % spanne) + 0.075;
        g = k.g * klemme((oben - y) / 0.04, 0, 1);
        if (k.fall > 0) {
          k.fall = Math.max(0, k.fall - dt * 3.4);
          if (y > oben - 0.35 * H) y += k.fall * k.fall * 0.35;
        }
        o3.position.set(k.x, y, k.z);
        o3.quaternion.copy(k.dreh);
      }
      o3.scale.setScalar(Math.max(g, 1e-5));
      o3.updateMatrix();
      kohle.setMatrixAt(i, o3.matrix);
    }
    kohle.instanceMatrix.needsUpdate = true;
    const n = erze.length,
      fertig = (1 - o.erz) * (n + 6);
    for (let i = 0; i < NE; i++) {
      const e = erze[i];
      let g = 0;
      if (e) {
        const wandel = klemme((fertig - i) / 6, 0, 1),
          y = Math.max(DUESE + 0.05 + (i % 9) * 0.014, Math.min(e.y - weg, oben - 0.01));
        g = e.g * (wandel < 0.6 ? 1 : 1 - (wandel - 0.6) / 0.4);
        o3.position.set(e.x, y, e.z + 0.012);
        o3.quaternion.copy(e.dreh);
        farbe
          .copy(o.erzart === 'malachit' ? GRUEN : ROT)
          .lerp(o.erzart === 'malachit' ? KUPFER : GRAU, klemme(wandel * 1.7, 0, 1));
        erz.setColorAt(i, farbe);
      }
      o3.scale.setScalar(Math.max(g, 1e-5));
      o3.updateMatrix();
      erz.setMatrixAt(i, o3.matrix);
    }
    erz.instanceMatrix.needsUpdate = true;
    if (erz.instanceColor) erz.instanceColor.needsUpdate = true;
    // Herd
    const ri = innen(H),
      zeigt = !o.offen,
      eisen = o.erzart === 'eisenerz';
    klumpen.visible = zeigt && eisen && o.fest > 0.03;
    klumpen.scale.setScalar(0.03 + 0.1 * Math.cbrt(o.fest) * (ri / 0.23));
    klumpen.position.set(-0.04, 0.2, 0.09);
    sumpf.visible = zeigt && o.fluss > 0.02;
    sumpf.scale.set(ri * 0.92, 0.02 + o.fluss * 0.05, ri * 0.92);
    sumpf.position.y = 0.035 + sumpf.scale.y / 2;
    const lauf = zeigt || o.offen ? o.abgelaufen * klemme((1 - o.erz) * 3, 0, 1) : 0;
    rinnsal.visible = zeigt && lauf > 0.05 && o.T > SCHLACKE_FLUESSIG - 40;
    lache.visible = lauf > 0.05;
    lache.scale.setScalar(0.35 + 0.65 * lauf);
    (lache.material as ReturnType<typeof neuerStoff>).userData.u.uP.value.y =
      2.6 * klemme((o.T - 500) / 600, 0, 1);
    const tropft = zeigt && o.brennt && o.fluss > 0.01 && o.erz > 0.03;
    tropfen.visible = tropft;
    if (tropft) {
      for (let i = 0; i < 14; i++) {
        const f = (t * 0.9 + i * 0.37) % 1;
        o3.position.set(Math.sin(i * 12.9) * ri * 0.7, 0.42 - f * f * 0.34, 0.085 + 0.02 * Math.sin(i * 7));
        o3.scale.set(1, 1.5, 1);
        o3.quaternion.identity();
        o3.updateMatrix();
        tropfen.setMatrixAt(i, o3.matrix);
      }
      tropfen.instanceMatrix.needsUpdate = true;
    }
    // Gichtflamme: Oben verbrennt das übrige Kohlenmonoxid
    const lodert = o.brennt ? klemme((o.T - 380) / 400, 0, 1) * (0.3 + 0.9 * o.luft) * (0.4 + 0.7 * o.co) : 0;
    feuer.visible = lodert > 0.05;
    feuer.scale.set((ri / 0.23) * 0.62, 0.25 + lodert * 1.5, (ri / 0.23) * 0.62);
    feuer.position.y = oben - 0.02;
    dunst.visible = o.brennt && o.T < 720;
    dunst.position.y = oben;
    schein.intensity = klemme((U.uT.value - 500) / 900, 0, 1) * 2.1 * (1 + 0.06 * Math.sin(t * 13));
    // Bälge im Wechsel
    puls += dt * (o.brennt ? o.luft * 9 : 0);
    baelge.forEach(({ H: haut, S: st }, i) => {
      const q = 0.5 + 0.5 * Math.sin(puls + i * Math.PI);
      haut.scale.y = 0.3 + 0.75 * q;
      st.position.y = 0.15 * (0.3 + 0.75 * q);
    });
    return (
      o.brennt || (o.T > 60 && !u.ruhig) || Math.abs(o.bett - level) > 0.003 || kohlen.some((k) => k.fall > 0)
    );
  };
  b.neu('malachit', 1.3);
  return b;
}

/** Kantiger Brocken mit ebenen Bruchflächen */
function kantig(wild: number, seed: number, mass: V3): Geo {
  const g = new THREE.IcosahedronGeometry(1, 1),
    p = g.getAttribute('position'),
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const h =
      Math.sin(
        Math.round(v.x * 90) * 12.9 + Math.round(v.y * 90) * 78.2 + Math.round(v.z * 90) * 37.7 + seed,
      ) * 43758.5;
    v.multiplyScalar(1 - wild * (h - Math.floor(h)));
    p.setXYZ(i, v.x * mass[0], v.y * mass[1], v.z * mass[2]);
  }
  g.computeVertexNormals();
  return tex(g as unknown as Geo);
}
/** Fundstück fürs Regal */
function stueck(art: Ergebnis): THREE.Group {
  const b = new Bau();
  const grau = stoff('rost', { farbe: '#655a50', farbe2: '#453d37', farbe3: '#8d6f58', skala: 3 }),
    schwarz = stoff('stein', { farbe: '#2b2a2b', farbe2: '#19191b', farbe3: '#4a4643', skala: 3, rau: 0.45 });
  const haufen = (n: number, g: number, st: THREE.Material, seed: number): void => {
    const z = zufall(seed);
    for (let i = 0; i < n; i++)
      b.nimm(
        unruhe(kugel(g * zwischen(z, 0.7, 1.2), [1.2, 0.8, 1], 10), g * 0.35, 9, i),
        st,
        [zwischen(z, -0.08, 0.08), g * 0.6 + (i > n * 0.6 ? g : 0), zwischen(z, -0.06, 0.06)] as V3,
        [z() * 90, z() * 180, 0],
      );
  };
  if (art === 'kalt')
    haufen(9, 0.035, stoff('stein', { farbe: '#5d8f74', farbe2: '#7f5a45', farbe3: '#8fae98', skala: 4 }), 2);
  if (art === 'geroestet')
    haufen(9, 0.035, stoff('stein', { farbe: '#4a3a33', farbe2: '#2d2624', farbe3: '#6b5043', skala: 4 }), 2);
  if (art === 'verbrannt')
    haufen(7, 0.04, stoff('stein', { farbe: '#3a2622', farbe2: '#211a19', farbe3: '#6a3a2c', skala: 4 }), 3);
  if (art === 'perlen') {
    b.nimm(unruhe(kugel(0.1, [1.2, 0.62, 0.9], 26), 0.035, 7, 3), schwarz, [0, 0.055, 0]);
    const z = zufall(8);
    for (let i = 0; i < 34; i++) {
      const a = z() * 6.28,
        h = z();
      b.nimm(kugel(zwischen(z, 0.005, 0.013), [1, 1, 1], 8), 'kupferNeu', [
        Math.cos(a) * 0.112 * Math.sqrt(1 - h * h * 0.8),
        0.05 + h * 0.062,
        Math.sin(a) * 0.088 * Math.sqrt(1 - h * h * 0.8),
      ]);
    }
  }
  if (art === 'kuchen')
    b.nimm(
      unruhe(
        dreh(
          [
            [0, 0],
            [0.05, 0.006],
            [0.1, 0.03],
            [0.122, 0.058],
            [0.112, 0.068],
            [0, 0.064],
          ],
          44,
        ),
        0.006,
        22,
        3,
      ),
      stoff('gehaemmert', { farbe: '#c0703f', farbe2: '#8e4a2a', skala: 2 }),
      [0, 0, 0],
    );
  if (art === 'schlacke') {
    b.nimm(unruhe(kugel(0.12, [1.25, 0.42, 0.95], 28), 0.02, 8, 6), schwarz, [0, 0.045, 0]);
    b.nimm(
      rohr(
        [
          [-0.09, 0.09, 0.02],
          [0, 0.1, 0.05],
          [0.1, 0.06, 0.07],
        ],
        (t) => 0.016 + 0.012 * t,
        { seg: 10 },
      ),
      schwarz,
    );
  }
  if (art === 'schwamm') {
    b.nimm(unruhe(kugel(0.1, [1.15, 0.8, 0.95], 34), 0.06, 11, 4), grau, [0, 0.075, 0]);
    b.nimm(unruhe(kugel(0.07, [1.3, 0.5, 1], 20), 0.02, 9, 6), schwarz, [0.05, 0.05, 0.04]);
  }
  if (art === 'luppe' || art === 'stahlluppe') {
    b.nimm(unruhe(kugel(0.1, [1.1, 0.85, 1], 34), 0.032, 8, 7), grau, [-0.03, 0.08, -0.02]);
    b.nimm(
      kasten(0.17, 0.022, 0.028, 0.004),
      art === 'luppe' ? 'schmiedeeisen' : 'stahl',
      [0.02, 0.012, 0.13],
      [0, 14, 0],
    );
  }
  if (art === 'guss')
    for (const [x, y] of [
      [-0.05, 0.022],
      [0.05, 0.022],
      [0, 0.062],
    ] as const)
      b.nimm(kasten(0.082, 0.038, 0.24, 0.01, 'z'), 'guss', [x, y, 0]);
  return b.fertig();
}
