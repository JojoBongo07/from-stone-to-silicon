import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useTaste } from '../../app/umwelt.ts';
import { klang } from '../../core/klang.ts';
import { viele, zahl } from '../../core/time.ts';
import { raeumeAb, sanft } from '../../three/buehne.ts';
import {
  MAX_FLAECHEN,
  STEINE,
  abschlagNetz,
  geroell,
  steinErneuern,
  steinNetz,
  type Flachkoerper,
} from '../../three/stein.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Knopf, Regler } from '../../ui/index.tsx';
import {
  CM,
  GRENZWINKEL,
  REST_DICKE,
  SCHON_SCHARF,
  ZU_WEIT,
  abschlagSchneide,
  masse,
  narbe,
  narbenrand,
  rohling,
  schlage,
  schneide,
  vorhersage,
  type Ausgang,
  type Vorhersage,
} from '../modelle/steinschlagen.ts';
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
    abschlag: 'Löse einen Abschlag, der länger ist als 4 cm.',
    wenden: 'Dreh den Stein um und schlage in eine frische Narbe.',
    schneide: 'Schaffe 20 cm scharfe Kante am Stein.',
    faustkeil: 'Bearbeite vier Fünftel des Randes von beiden Seiten. So entsteht ein Faustkeil.',
  },
  erklaerung: [
    'Feuerstein ist überall gleich fest. Ein Schlag schickt deshalb einen Riss los, der sich vorhersehbar ausbreitet: vom Treffpunkt schräg nach unten und an der Seite wieder heraus. Was sich löst, heißt Abschlag.',
    'Über Erfolg entscheidet zuerst der Winkel zwischen Schlagfläche und Außenseite. Unter etwa 90° findet der Riss nach draußen. Ist die Kante stumpfer, läuft er in den Stein und verliert sich.',
    'Die Größe des Abschlags hängt am Abstand von der Kante. Mehr Kraft macht ihn nicht länger. Sie muss nur reichen, damit der Riss überhaupt durchläuft.',
    'Jede Narbe macht den Rand spitzer. Wer den Stein wendet und in die Narbe schlägt, gewinnt die nächste brauchbare Schlagfläche. So arbeitet man sich um den ganzen Stein, und aus dem Geröll wird ein beidseitig bearbeitetes Gerät.',
    'Ein Faustkeil verlangt einen Plan. Wer nur auf einer Seite rundum schlägt, hat den Stein verbraucht, bevor er fertig ist. Wende ihn nach wenigen Schlägen, und schlage leichter, je dünner er wird.',
    'Achte auf die Abschläge am Boden. Zusammen tragen sie viel mehr Schneide als der Stein. Wahrscheinlich waren sie in der Oldowan-Zeit oft das eigentliche Ziel.',
  ],
  vereinfacht:
    'Narben sind hier Kugelflächen, die Bruchregeln vereinfachte Fassungen von Laborversuchen mit Glas. Echte Steine haben Risse und Einschlüsse, und Schlagrichtung, Hammergewicht und Halt spielen mit. Ein guter Faustkeil braucht viele Stunden Übung.',
  quellen: ['cotterell-1985', 'dibble-2009', 'lin-2013', 'nonaka-2010', 'toth-1985', 'stout-2015'],
};

const DETAIL = 34;
interface Zustand {
  k: Flachkoerper;
  seed: number;
  /** Seite, die zur Kamera zeigt; geschlagen wird von hinten */
  seite: 1 | -1;
  schlaege: number;
  abschlaege: number;
  /** summierte Schneide der Abschläge in cm */
  spaene: number;
  kaputt: boolean;
}
const neu = (seed: number): Zustand => ({
  k: rohling(seed),
  seed,
  seite: 1,
  schlaege: 0,
  abschlaege: 0,
  spaene: 0,
  kaputt: false,
});

interface Bank extends Werkbank {
  neuerStein(k: Flachkoerper): void;
  wende(seite: 1 | -1): void;
  ziel(k: Flachkoerper, v: Vorhersage, seite: 1 | -1, rand: THREE.Vector3[]): void;
  hieb(k: Flachkoerper, v: Vorhersage, seite: 1 | -1, i: number | null, dann: () => void): void;
  ort(x: number, y: number, seite: 1 | -1): { w: number; r: number } | null;
}

export default function Steinschlagen() {
  const { loese } = useLabor();
  const [z, setZ] = useState(() => neu(4));
  const [w, setW] = useState(-0.9);
  const [tiefe, setTiefe] = useState(0.09);
  const [kraft, setKraft] = useState(60);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Wähle auf dem Stein einen Treffpunkt nahe am Rand. Die weiße Linie zeigt, was sich lösen würde.',
  });
  const riss = useRef<{ w: number; seite: number; n: number } | null>(null);
  /** Was während eines Schlags verlangt wird, folgt gleich danach */
  const danach = useRef<'schlag' | 'wende' | null>(null);
  const beschaeftigt = useRef(false);
  const [laeuft, setLaeuft] = useState(false);
  const anfang = useRef(masse(z.k)),
    fertig = useRef(false),
    gewarnt = useRef(false);

  const r = useProgramm<Bank>((u) => baue(u));
  const nah =
    riss.current &&
    riss.current.seite === z.seite &&
    Math.abs(Math.atan2(Math.sin(riss.current.w - w), Math.cos(riss.current.w - w))) < 0.12
      ? riss.current.n * 0.28
      : 0;
  const v = vorhersage(z.k, w, tiefe, kraft / 100, Math.min(0.7, nah));
  const s = useMemo(() => ({ ...schneide(z.k), g: masse(z.k) }), [z.k, z.schlaege, z.seed]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => r.p.current?.neuerStein(z.k), [z.seed, z.k, r.da, r.p]);
  useEffect(() => r.p.current?.wende(z.seite), [z.seite, r.da, r.p]);
  useEffect(() => {
    if (!r.p.current || beschaeftigt.current) return;
    const moeglich = v.ausgang === 'abschlag' || v.ausgang === 'schwach' || v.ausgang === 'bruch';
    r.p.current.ziel(
      z.k,
      v,
      z.seite,
      moeglich && v.tiefe > 0.022 ? narbenrand(z.k, narbe(z.k, v, z.seite)) : [],
    );
  });

  const waehle = (x: number, y: number): void => {
    const o = r.p.current?.ort(x, y, z.seite);
    if (!o || beschaeftigt.current) return;
    setW(o.w);
    setTiefe(Math.max(0.01, Math.min(0.42, z.k.rand(o.w) - o.r)));
  };
  const schlag = (): void => {
    if (z.kaputt || !r.p.current) return;
    if (beschaeftigt.current) {
      danach.current = 'schlag';
      return;
    }
    const winkelText = `${Math.round(v.winkel)}°`;
    const frisch =
      !!z.k.flaechen[
        z.k.hoehe(
          Math.cos(w) * (z.k.rand(w) - tiefe),
          Math.sin(w) * (z.k.rand(w) - tiefe),
          -z.seite as 1 | -1,
        ).i
      ]?.narbe;
    let i: number | null = null;
    if (v.ausgang === 'abschlag' || v.ausgang === 'splitter') {
      i = schlage(z.k, v.ausgang === 'splitter' ? { ...v, tiefe: 0.02, laenge: 0.09 } : v, z.seite);
      riss.current = null;
    } else if (v.ausgang === 'schwach')
      riss.current = { w, seite: z.seite, n: (nah ? riss.current!.n : 0) + 1 };
    beschaeftigt.current = true;
    setLaeuft(true);
    r.p.current.hieb(z.k, v, z.seite, i, () => {
      beschaeftigt.current = false;
      setLaeuft(false);
    });
    const cm = v.laenge * CM;
    const texte: Record<Ausgang, [string, ('gut' | 'schlecht')?]> = {
      abschlag: [
        `${cm < 1.5 ? 'Nur ein kleiner' : 'Sauber: ein'} Abschlag von etwa ${zahl(cm, 1)} cm. Die Kante maß ${winkelText}, der Riss fand den Weg nach draußen.`,
        'gut',
      ],
      splitter: [
        v.winkel < SCHON_SCHARF
          ? `Nur Splitter. Mit ${winkelText} ist die Kante hier schon messerscharf, der Hammer zerdrückt sie bloß. Lass sie stehen und such eine stumpfere Stelle.`
          : 'Nur Splitter. Der Treffpunkt lag fast auf der Kante, sie ist zerbröselt.',
        'schlecht',
      ],
      stumpf: [
        `Nichts löst sich. Die Kante misst hier ${winkelText}; ab etwa 90° läuft der Riss in den Stein hinein. Suche eine spitzere Stelle oder nutze den Rand einer Narbe.`,
        'schlecht',
      ],
      schwach: [
        'Zu schwach. Der Riss ist angelegt, aber stecken geblieben. Ein zweiter Schlag an derselben Stelle braucht weniger Kraft.',
        'schlecht',
      ],
      innen: ['Zu weit von der Kante. Der Stein schluckt den Schlag, ohne dass sich etwas löst.', 'schlecht'],
      bruch: [
        'Quer durchgebrochen. Das Stück war schon dünn und der Schlag zu hart. Das passierte auch geübten Leuten.',
        'schlecht',
      ],
      voll: [
        z.k.dicke(0, 0) < REST_DICKE
          ? 'In der Mitte ist der Stein kaum noch einen Zentimeter dick, der nächste Schlag bräche ihn entzwei. Nimm einen neuen und wende ihn früher.'
          : 'Von dem Stein ist zu wenig übrig, er lässt sich nicht mehr halten. Nimm einen neuen und wende ihn früher.',
        'schlecht',
      ],
    };
    const [t, art] = texte[v.ausgang];
    setBefund({ text: t, art });
    klang(v.ausgang === 'abschlag' ? 'abschlag' : v.ausgang === 'bruch' ? 'bruch' : 'dumpf');
    const gelungen = v.ausgang === 'abschlag';
    const n = {
      ...z,
      schlaege: z.schlaege + 1,
      abschlaege: z.abschlaege + (gelungen ? 1 : 0),
      spaene: z.spaene + (gelungen ? abschlagSchneide(v.laenge) : 0),
      kaputt: v.ausgang === 'bruch' || v.ausgang === 'voll',
    };
    setZ(n);
    if (gelungen) {
      if (cm > 4) loese('abschlag');
      if (frisch) loese('wenden');
      const e = schneide(z.k);
      if (e.scharf >= 20) loese('schneide');
      if (e.beidseitig >= 0.8) loese('faustkeil');
      const m = masse(z.k);
      if (e.beidseitig >= 0.8 && !fertig.current) {
        fertig.current = true;
        setBefund({
          text: `Vier Fünftel des Randes sind von beiden Seiten bearbeitet. Du hältst einen Faustkeil von ${zahl(Math.round(m / 10) * 10)} Gramm in der Hand.`,
          art: 'gut',
        });
      } else if (e.beidseitig < 0.3 && m < 0.45 * anfang.current && !gewarnt.current) {
        gewarnt.current = true;
        setBefund({
          text: `${t} Vom Stein ist aber schon mehr als die Hälfte fort. Wende ihn, sonst reicht er nicht für einen Faustkeil.`,
        });
      }
    }
  };
  const wende = (): void => {
    if (beschaeftigt.current) {
      danach.current = 'wende';
      return;
    }
    setZ({ ...z, seite: -z.seite as 1 | -1 });
    setW(Math.atan2(-Math.sin(w), Math.cos(w)));
    klang('klick');
  };
  const frei = (): void => {
    const n = neu(z.seed + 1);
    setZ(n);
    anfang.current = masse(n.k);
    fertig.current = gewarnt.current = false;
    riss.current = danach.current = null;
    setBefund({
      text: 'Ein neues Geröll. Suche zuerst die Stelle, an der die Kante von Natur aus spitz ist.',
    });
  };
  useEffect(() => {
    const d = danach.current;
    if (!d || beschaeftigt.current) return;
    danach.current = null;
    if (d === 'wende') wende();
    else schlag();
  });
  useTaste((e) => {
    const t = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || e.altKey || t.closest('input,textarea,select,dialog,[role=radiogroup]'))
      return;
    const f = e.shiftKey ? 0.3 : 1;
    if (e.key === 'ArrowLeft') setW((a) => a + 0.09 * f * z.seite);
    else if (e.key === 'ArrowRight') setW((a) => a - 0.09 * f * z.seite);
    else if (e.key === 'ArrowUp') setTiefe((a) => Math.min(0.4, a + 0.01));
    else if (e.key === 'ArrowDown') setTiefe((a) => Math.max(0.01, a - 0.01));
    else if (e.key === 'w' || e.key === 'W') wende();
    else if (e.key === ' ' && !t.closest('button,a')) schlag();
    else return;
    e.preventDefault();
  });

  const gedrueckt = useRef<{ x: number; y: number } | null>(null);
  return (
    <>
      <Tisch>
        <div
          aria-busy={laeuft}
          style={{ position: 'absolute', inset: 0, cursor: 'crosshair', touchAction: 'pan-y' }}
          onPointerDown={(e) => {
            gedrueckt.current = { x: e.clientX, y: e.clientY };
            const b = e.currentTarget.getBoundingClientRect();
            if (e.pointerType !== 'mouse') waehle(e.clientX - b.left, e.clientY - b.top);
          }}
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            if (e.pointerType === 'mouse' || e.buttons) waehle(e.clientX - b.left, e.clientY - b.top);
          }}
          onClick={(e) => {
            const g = gedrueckt.current;
            // Maus: Klick schlägt. Berührung setzt nur den Treffpunkt; geschlagen wird mit dem Knopf
            if (
              (e.nativeEvent as PointerEvent).pointerType === 'mouse' &&
              !beschaeftigt.current &&
              g &&
              Math.hypot(g.x - e.clientX, g.y - e.clientY) < 6
            )
              schlag();
          }}
        >
          <Leinwand
            r={r}
            label="Geröll aus Feuerstein, von der Seite gesehen, von der sich der Abschlag löst. Pfeiltasten verschieben den Treffpunkt, Leertaste schlägt, W wendet."
          />
        </div>
      </Tisch>
      <Griffe>
        <Regler
          label="Kraft"
          wert={kraft}
          min={10}
          max={100}
          schritt={5}
          text={`${kraft} %`}
          onWert={setKraft}
        />
        <Reihe>
          <Knopf art="haupt" onClick={schlag} disabled={z.kaputt}>
            Schlagen
          </Knopf>
          <Knopf icon="drehen" onClick={wende} disabled={z.kaputt}>
            Wenden
          </Knopf>
          <Knopf icon="neustart" onClick={frei}>
            Neuer Stein
          </Knopf>
        </Reihe>
      </Griffe>
      <Steuerung>
        <Schnittbild z={z} v={v} />
        <Messwerte>
          <Messwert
            name="Kantenwinkel"
            wert={`${Math.round(v.winkel)}°`}
            warnung={v.winkel > GRENZWINKEL || v.winkel < SCHON_SCHARF}
          />
          <Messwert
            name="Abstand zur Kante"
            wert={zahl(v.tiefe * CM * 10, 0)}
            einheit="mm"
            warnung={v.tiefe > ZU_WEIT}
          />
        </Messwerte>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Bisher">
          <Messwerte>
            <Messwert name="Schneide am Stein" wert={zahl(s.scharf, 0)} einheit="cm" anteil={s.scharf / 45} />
            <Messwert name="Schneide an den Abschlägen" wert={zahl(z.spaene, 0)} einheit="cm" />
            <Messwert
              name="Beidseitig bearbeitet"
              wert={`${Math.round(s.beidseitig * 100)} %`}
              anteil={s.beidseitig}
            />
            <Messwert name="Gewicht des Steins" wert={zahl(Math.round(s.g / 10) * 10)} einheit="g" />
          </Messwerte>
          <p style={{ fontSize: 'var(--g-1)', color: 'var(--fg-2)' }}>
            {viele(z.schlaege, '1 Schlag', 'Schläge')}, {viele(z.abschlaege, '1 Abschlag', 'Abschläge')}
            {z.k.flaechen.length > MAX_FLAECHEN - 12 ? '. Der Stein ist fast aufgebraucht.' : ''}
          </p>
        </Gruppe>
      </Steuerung>
    </>
  );
}

/** Querschnitt durch den Treffpunkt: links der Rand, geschlagen wird von oben */
function Schnittbild({ z, v }: { z: Zustand; v: Vorhersage }) {
  const { k, seite } = z;
  const c = Math.cos(v.w),
    s = Math.sin(v.w),
    r = k.rand(v.w);
  const B = 400,
    M = 230,
    tief = 1.4,
    n = 70;
  // Vom Rand nach innen, bis der Stein auf der anderen Seite zu Ende ist
  const quer: [q: number, hinten: number, vorn: number][] = [];
  for (let i = 0; i <= n; i++) {
    const q = (i / n) ** 1.6 * tief;
    const h1 = k.hoehe(c * (r - q), s * (r - q), -seite as 1 | -1).z,
      h2 = k.hoehe(c * (r - q), s * (r - q), seite).z;
    if (!Number.isFinite(h1 + h2) || (i > 2 && h1 + h2 <= 0)) break;
    quer.push([q, h1, h2]);
  }
  // Die dickste Stelle liegt in der Bildmitte, damit auch schmale Reste im Bild bleiben
  const dick = quer.reduce((x, y) => (y[1] + y[2] > x[1] + x[2] ? y : x), quer[0] ?? [0, 0, 0]);
  const X = (q: number): number => 46 + q * M,
    Y = (h: number): number => 98 - (h - (dick[1] - dick[2]) / 2) * M;
  const hinten = quer.map(([q, h]) => `${X(q).toFixed(1)} ${Y(h).toFixed(1)}`),
    vorn = quer.map(([q, , h]) => `${X(q).toFixed(1)} ${Y(-h).toFixed(1)}`).reverse();
  const h0 = k.hoehe(c * (r - v.tiefe), s * (r - v.tiefe), -seite as 1 | -1).z,
    oben = Number.isFinite(h0) ? h0 : 0;
  // Rissverlauf aus dem Modell
  let pfad = '';
  const loestSich = v.ausgang === 'abschlag' || v.ausgang === 'schwach' || v.ausgang === 'bruch';
  if (loestSich) {
    const f = narbe(k, v, seite);
    for (let i = 0; i <= 24; i++) {
      const q = v.tiefe * 0.9 + (i / 24) * (v.laenge - v.tiefe * 0.9);
      const x = c * (r - q),
        y = s * (r - q),
        g = f.R * f.R - (x - f.c.x) ** 2 - (y - f.c.y) ** 2;
      if (g < 0) continue;
      const h = seite * f.c.z - Math.sqrt(g);
      if (!(h <= k.hoehe(x, y, seite).z)) break;
      pfad += `${pfad ? 'L' : 'M'}${X(q).toFixed(1)} ${Y(-h).toFixed(1)}`;
    }
  } else if (v.ausgang === 'stumpf' || v.ausgang === 'innen') pfad = `M${X(v.tiefe)} ${Y(oben)}q8 22 34 34`;
  const px = X(v.tiefe),
    py = Y(oben);
  return (
    <svg
      viewBox={`0 0 ${B} 190`}
      role="img"
      aria-label={`Querschnitt am Treffpunkt. Kantenwinkel ${Math.round(v.winkel)} Grad.`}
      style={{ width: '100%', background: 'var(--feld)' }}
    >
      <path
        d={`M${hinten.join('L')}L${vorn.join('L')}Z`}
        fill="var(--feld-2)"
        stroke="var(--fg)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <path
        d={pfad}
        fill="none"
        stroke="var(--fg)"
        strokeWidth={2.4}
        strokeDasharray={v.ausgang === 'abschlag' ? undefined : '3 5'}
      />
      <path
        d={`M${px + 9} ${py - 44}L${px} ${py - 5}M${px - 5} ${py - 15}L${px} ${py - 4}L${px + 8} ${py - 13}`}
        fill="none"
        stroke="var(--fg)"
        strokeWidth={2.4}
      />
      <text x={px + 16} y={Math.max(14, py - 34)} fontSize={14} fill="var(--fg)">
        Schlag
      </text>
      {loestSich && (
        <text x={X(0) - 26} y={184} fontSize={14} fill="var(--fg)">
          Abschlag, {zahl(v.laenge * CM, 1)} cm
        </text>
      )}
    </svg>
  );
}

function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [0, 0.34, 1],
    ziel: [0, -0.3, 0.1],
    rahmen: [1.6, 1.52],
    boden: -1.32,
    drehbar: false,
    licht: [-1.9, 2.1, 3.2],
  }) as Bank;
  // Streiflicht von unten rechts zeigt die Wellen in den Narben
  const fuell = new THREE.DirectionalLight('#dfe8ff', 1.5);
  fuell.position.set(2.6, -1.4, 2.4);
  b.szene.add(fuell);
  const halter = new THREE.Group();
  halter.rotation.x = -0.2;
  halter.position.y = 0.06;
  b.gruppe.add(halter);
  const dreher = new THREE.Group();
  halter.add(dreher);
  let stein: THREE.Mesh | null = null;
  let k0: Flachkoerper | null = null;
  const hammer = steinNetz(geroell(5, 0.36, 0.3, 0.27), STEINE.quarzit, 24);
  halter.add(hammer);
  const linie = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true }),
  );
  linie.renderOrder = 5;
  const punkt = new THREE.Mesh(
    new THREE.RingGeometry(0.028, 0.045, 28),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      depthTest: false,
      transparent: true,
      side: THREE.DoubleSide,
    }),
  );
  punkt.renderOrder = 6;
  dreher.add(linie, punkt);
  const boden = new THREE.Group();
  b.gruppe.add(boden);
  let winkel = 0,
    zielwinkel = 0;
  const hammerZiel = new THREE.Vector3(),
    aus = new THREE.Vector3();
  let hieb: { t: number; dann: () => void; i: number | null; los: boolean; kraft: number } | null = null;
  const fliegt: { m: THREE.Object3D; v: THREE.Vector3; d: THREE.Vector3; ruht: boolean }[] = [];
  const v3 = new THREE.Vector3();

  const raeume = (o: THREE.Object3D): void => {
    boden.remove(o);
    raeumeAb(o);
  };
  b.neuerStein = (k) => {
    if (stein) {
      dreher.remove(stein);
      stein.geometry.dispose();
      (stein.material as THREE.Material).dispose();
    }
    fliegt.splice(0).forEach((f) => raeume(f.m));
    k0 = k;
    stein = steinNetz(k, STEINE.grau, DETAIL);
    dreher.add(stein);
    u.anstoss();
  };
  b.wende = (seite) => {
    zielwinkel = seite > 0 ? 0 : Math.PI;
    if (u.ruhig) winkel = zielwinkel;
    u.anstoss();
  };
  b.ziel = (k, v, seite, rand) => {
    const c = Math.cos(v.w),
      s = Math.sin(v.w),
      q = k.rand(v.w) - v.tiefe;
    punkt.position.set(c * q, s * q, seite * (k.hoehe(c * q, s * q, seite).z + 0.01));
    linie.geometry.dispose();
    linie.geometry = new THREE.BufferGeometry().setFromPoints(rand);
    linie.visible = punkt.visible = true;
    // Der Hammer wartet hinter dem Rand, von außen kommend. Nach dem Wenden ist y gespiegelt.
    const sy = seite > 0 ? s : -s;
    const hinten = k.hoehe(c * q, s * q, -seite as 1 | -1).z;
    hammerZiel.set(c * q, sy * q, -hinten);
    aus.set(c * 0.42, sy * 0.42 + 0.1, -0.5);
    hammer.position.copy(hammerZiel).add(aus);
    u.anstoss();
  };
  b.ort = (x, y, seite) => {
    const ray = b.strahl(x, y).ray;
    halter.updateMatrixWorld();
    const lokal = ray.clone().applyMatrix4(halter.matrixWorld.clone().invert());
    if (Math.abs(lokal.direction.z) < 1e-4) return null;
    const t = (0.12 - lokal.origin.z) / lokal.direction.z;
    const p = lokal.at(t, v3);
    const ly = seite > 0 ? p.y : -p.y;
    const r = Math.hypot(p.x, ly);
    return r > 1.75 || r < 0.02 ? null : { w: Math.atan2(ly, p.x), r };
  };
  b.hieb = (k, _v, _seite, i, dann) => {
    hieb = { t: 0, dann, i, los: false, kraft: 1 };
    k0 = k;
    linie.visible = punkt.visible = false;
    u.anstoss();
  };
  const loese = (i: number): void => {
    if (!stein || !k0) return;
    const m = abschlagNetz(k0, i, STEINE.grau, DETAIL);
    steinErneuern(stein, k0, DETAIL);
    if (!m) return;
    // Aus dem Halter in die Welt, um den eigenen Schwerpunkt drehbar
    m.geometry.computeBoundingBox();
    const mitte = m.geometry.boundingBox!.getCenter(new THREE.Vector3());
    m.geometry.translate(-mitte.x, -mitte.y, -mitte.z);
    const mat = m.material as THREE.MeshStandardMaterial;
    // Der Shader rechnet mit Objektkoordinaten: Verschiebung zurückgeben
    const alt = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, ren) => {
      alt.call(mat, sh, ren);
      sh.uniforms.uMitte = { value: mitte };
      sh.vertexShader = sh.vertexShader
        .replace('attribute float aSeite;', 'uniform vec3 uMitte; attribute float aSeite;')
        .replace('vP = position;', 'vP = position + uMitte;');
    };
    const key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + ':lose';
    const o = new THREE.Group();
    o.add(m);
    o.position.copy(dreher.localToWorld(mitte.clone()));
    o.quaternion.copy(dreher.getWorldQuaternion(new THREE.Quaternion()));
    boden.add(o);
    const aussen = o.position.clone().setZ(0).normalize();
    fliegt.push({
      m: o,
      v: new THREE.Vector3(
        aussen.x * 0.9 + (Math.random() - 0.5) * 0.4,
        0.5 + aussen.y * 0.3,
        1.1 + Math.random() * 0.6,
      ),
      d: new THREE.Vector3(3 + Math.random() * 4, Math.random() * 4 - 2, Math.random() * 4 - 2),
      ruht: false,
    });
    if (fliegt.length > 26) raeume(fliegt.shift()!.m);
  };
  b.bewege = (dt) => {
    let an = false;
    if (Math.abs(winkel - zielwinkel) > 0.002) {
      const d = zielwinkel - winkel;
      winkel += Math.sign(d) * Math.min(Math.abs(d), dt * (2.4 + Math.abs(d) * 3.2));
      an = true;
    } else winkel = zielwinkel;
    dreher.rotation.x = winkel;
    if (hieb) {
      hieb.t += dt;
      const T = u.ruhig ? 0.05 : 0.16;
      const q = hieb.t / T;
      const s = q < 1 ? sanft(q) ** 2 : Math.max(0, 1 - (hieb.t - T) / 0.4);
      hammer.position.copy(hammerZiel).addScaledVector(aus, 1 - s * 0.62);
      hammer.rotation.x = -s * 0.5;
      if (q >= 1 && !hieb.los) {
        hieb.los = true;
        if (hieb.i !== null) loese(hieb.i);
        halter.position.z = -0.03;
      }
      halter.position.z *= 0.8;
      if (hieb.t > T + 0.42) {
        const d = hieb.dann;
        hieb = null;
        halter.position.z = 0;
        d();
      }
      an = true;
    }
    for (const f of fliegt) {
      if (f.ruht) continue;
      an = true;
      f.v.y -= 7 * dt;
      f.m.position.addScaledVector(f.v, dt);
      f.m.rotation.x += f.d.x * dt;
      f.m.rotation.y += f.d.y * dt;
      f.m.rotation.z += f.d.z * dt;
      if (f.m.position.y < -1.27) {
        f.m.position.y = -1.27;
        f.m.rotation.set(
          -Math.PI / 2 + (Math.random() - 0.5) * 0.12,
          (Math.random() - 0.5) * 0.12,
          Math.random() * 6.3,
        );
        f.ruht = true;
      }
    }
    return an;
  };
  return b;
}
