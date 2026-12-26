import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { klang } from '../../core/klang.ts';
import { viele, zahl } from '../../core/time.ts';
import { daempfe } from '../../three/buehne.ts';
import { figur } from '../../three/figuren.ts';
import { Bau, GRAD, huelse, kasten, ring, rohr, rundum, strang, zyl, type V3 } from '../../three/kit.ts';
import { stab } from '../../three/landschaft.ts';
import { S, neuerStoff, stoff } from '../../three/stoff.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import { Regler, Schalter, Segmente } from '../../ui/index.tsx';
import { HOEHE, MENSCH, hubAus, seilweg, wirkungsgrad, zugkraft } from '../modelle/flaschenzug.ts';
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
    block: 'Hebe den Steinblock von 240 kg ganz nach oben.',
    tausch: 'Hebe dieselbe Last einmal mit zwei und einmal mit vier Strängen. Vergleiche Kraft und Seilweg.',
    reibung: 'Hebe mit sechs Strängen, einmal mit Reibung und einmal ohne.',
  },
  erklaerung: [
    'Zähle die Seile, an denen die untere Rolle hängt. Jedes trägt einen Teil der Last. Bei vier Strängen zieht jeder nur ein Viertel, und mehr musst du am freien Ende auch nicht ziehen.',
    'Dafür müssen alle vier Stränge kürzer werden. Für einen Meter Höhe holst du vier Meter Seil ein. Kraft mal Weg bleibt gleich: Der Flaschenzug schenkt dir keine Arbeit, er verteilt sie auf einen längeren Weg.',
    'Eine einzelne feste Rolle spart gar keine Kraft. Sie ändert nur die Richtung, und das hilft: Nach unten kann man sich mit dem ganzen Körpergewicht ins Seil hängen.',
    'Jede Rolle reibt auf ihrer Achse und schluckt ein paar Prozent. Darum lohnt sich irgendwann keine weitere mehr. Schwere Lasten hoben römische Bauleute mit fünf Strängen und einer Winde oder einem Tretrad dazu.',
  ],
  vereinfacht:
    'Alle Rollen haben denselben Verlust von sechs Prozent, und die untere Flasche wiegt nichts. Das Seil dehnt sich nicht. Ein Mensch zieht hier höchstens mit 500 Newton, das sind ungefähr 50 Kilogramm.',
  quellen: ['pierattini-2019', 'oleson-2009', 'cotterell-1990'],
};

const LASTEN = {
  sack: { name: 'Sack', kg: 50 },
  amphoren: { name: 'Amphoren', kg: 110 },
  block: { name: 'Stein', kg: 240 },
} as const;
type Last = keyof typeof LASTEN;

interface Bank extends Werkbank {
  stelle(n: number, last: Last): void;
  hebe(hub: number, kraft: number | null): void;
}

export default function Flaschenzug() {
  const { loese } = useLabor();
  const [n, setN] = useState(2);
  const [last, setLast] = useState<Last>('sack');
  const [reibung, setReibung] = useState(true);
  const [weg, setWeg] = useState(0);
  const [befund, setBefund] = useState<{ text: string; art?: 'gut' | 'schlecht' }>({
    text: 'Hole am Regler Seil ein und beobachte, wie weit die Last steigt.',
  });
  const oben = useRef(new Set<string>());
  const r = useProgramm<Bank>(baue);
  const kg = LASTEN[last].kg;
  const f = zugkraft(kg, n, reibung);
  const zuSchwer = f > MENSCH;
  const hub = hubAus(n, weg);

  useEffect(() => r.p.current?.stelle(n, last), [n, last, r.da, r.p]);
  useEffect(() => r.p.current?.hebe(hub, f), [hub, f, r.da, r.p, n, last]);

  const neu = (): void => {
    setWeg(0);
    setBefund({ text: 'Neuer Aufbau. Hole Seil ein.' });
  };
  const ziehe = (w: number): void => {
    if (zuSchwer) {
      setBefund({
        text: `Nichts bewegt sich. Du müsstest mit ${zahl(Math.round(f / 10) * 10)} Newton ziehen, aber selbst mit deinem ganzen Gewicht im Seil schaffst du nur etwa ${MENSCH}.`,
        art: 'schlecht',
      });
      klang('dumpf');
      return;
    }
    setWeg(w);
    if (hubAus(n, w) < HOEHE - 0.001) {
      if (befund.art) setBefund({ text: 'Weiter ziehen, bis die Last oben ist.' });
      return;
    }
    klang('dumpf');
    oben.current.add(`${last}|${n}|${reibung}`);
    const o = oben.current;
    if (last === 'block') loese('block');
    if (
      (Object.keys(LASTEN) as Last[]).some((l) =>
        [true, false].some((q) => o.has(`${l}|2|${q}`) && o.has(`${l}|4|${q}`)),
      )
    )
      loese('tausch');
    if ((Object.keys(LASTEN) as Last[]).some((l) => o.has(`${l}|6|true`) && o.has(`${l}|6|false`)))
      loese('reibung');
    setBefund({
      text: `Oben. Die Last stieg ${zahl(HOEHE, 1)} m, du hast ${zahl(seilweg(n, HOEHE), 1)} m Seil eingeholt und dabei mit ${zahl(Math.round(f))} Newton gezogen${n > 1 ? `. Ohne Flaschenzug wären es ${zahl(Math.round(kg * 9.81))} gewesen.` : ', so viel wie die Last selbst wiegt.'}`,
      art: 'gut',
    });
  };
  const max = seilweg(n, HOEHE);
  return (
    <>
      <Tisch>
        <Leinwand
          r={r}
          label={`Hebegerüst mit Flaschenzug. ${LASTEN[last].name}, ${kg} Kilogramm, an ${viele(n, 'einem Seilstrang', 'Seilsträngen')}, ${zahl(hub, 2)} Meter über dem Boden.`}
        />
      </Tisch>
      <Griffe>
        <Regler
          label="Seil einholen"
          wert={weg}
          min={0}
          max={Math.round(max * 100) / 100}
          schritt={n / 100}
          text={`${zahl(weg, 2)} m`}
          onWert={ziehe}
        />
        <Regler
          label="Tragende Stränge"
          wert={n}
          min={1}
          max={6}
          onWert={(v) => {
            setN(v);
            neu();
          }}
        />
      </Griffe>
      <Steuerung>
        <Messwerte>
          <Messwert
            name="Zugkraft"
            wert={zahl(Math.round(f))}
            einheit="N"
            anteil={f / MENSCH}
            warnung={zuSchwer}
          />
          <Messwert name="Last wiegt" wert={zahl(Math.round(kg * 9.81))} einheit="N" />
          <Messwert name="Höhe der Last" wert={zahl(hub, 2)} einheit="m" anteil={hub / HOEHE} />
          <Messwert name="Deine Arbeit" wert={zahl(Math.round(f * weg))} einheit="J" />
        </Messwerte>
        <Befund art={befund.art ?? null}>{befund.text}</Befund>
        <Gruppe titel="Last">
          <Segmente
            label="Last"
            wert={last}
            optionen={(Object.keys(LASTEN) as Last[]).map((l) => ({
              wert: l,
              name: `${LASTEN[l].name} ${LASTEN[l].kg} kg`,
            }))}
            onWahl={(l) => {
              setLast(l);
              neu();
            }}
          />
          <Schalter
            an={reibung}
            onWechsel={(v) => {
              setReibung(v);
              neu();
            }}
          >
            Reibung in den Rollen
          </Schalter>
          <p style={{ fontSize: 'var(--g-1)', color: 'var(--fg-2)' }}>
            Von deiner Arbeit kommen {Math.round(wirkungsgrad(kg, n, reibung) * 100)} % in der Last an.
          </p>
        </Gruppe>
      </Steuerung>
    </>
  );
}

const R = 0.15,
  SEIL = 0.021,
  OBEN = 3.02;
function baue(u: Parameters<typeof werkbank>[0]): Bank {
  const b = werkbank(u, {
    blick: [0.2, 0.13, 1],
    ziel: [-0.05, 1.82, 0.2],
    rahmen: [1.6, 1.98],
    neigung: [0.9, 1.5],
    licht: [2.4, 3.2, 3.4],
  }) as Bank;
  const fest = new Bau();
  // Gerüst: zwei Böcke links und rechts, damit der Blick auf die Rollen frei bleibt
  for (const x of [-1.2, 1.2]) {
    for (const q of [-1, 1])
      fest.nimm(stab([x * 1.08, 0, q * 0.82], [x, 3.66, q * 0.13], 0.06, 14), 'holzDunkel');
    fest.nimm(stab([x * 1.05, 1.3, -0.56], [x * 1.05, 1.3, 0.56], 0.04, 12), 'holzDunkel');
    fest.nimm(
      strang(
        Array.from({ length: 9 }, (_, i): V3 => [
          x + (i - 4) * 0.01,
          3.56 + Math.sin(i * 0.785) * 0.15,
          Math.cos(i * 0.785) * 0.17,
        ]),
        0.017,
      ),
      'seil',
    );
  }
  fest.nimm(stab([-1.42, 3.56, 0], [1.42, 3.56, 0], 0.085, 18), 'holz');
  const haende = figur(fest, [-0.98, 0, 1.18], 152, {
    haltung: {
      huefte: [0, 0.86, -0.06],
      schulter: [0, 1.36, -0.12],
      haende: [
        [0.07, 1.62, 0.26],
        [-0.05, 1.26, 0.3],
      ],
      fuesse: [
        [0.13, 0, 0.26],
        [-0.13, 0, -0.16],
      ],
    },
    gewand: 'kurz',
    gewandfarbe: '#b7a07a',
  });
  b.gruppe.add(fest.fertig());

  const beweg = new THREE.Group();
  b.gruppe.add(beweg);
  const seilstoff = S.seil();
  const sackstoff = stoff('gewebe', { farbe: '#c9b38c', farbe2: '#b09770', skala: 4, relief: 0.4 });
  let n = 2,
    last: Last = 'sack',
    hub = 0,
    ziel = 0,
    kraft = 0;
  let rollen: { g: THREE.Group; oben: boolean; anteil: number }[] = [];
  let straenge: { m: THREE.Mesh; von: () => THREE.Vector3; bis: () => THREE.Vector3 }[] = [];
  let untere: THREE.Group | null = null;
  let lastG: THREE.Group | null = null;
  let haufen: THREE.Mesh | null = null;
  const A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    H = new THREE.Vector3(0, 1, 0);
  const zyl1 = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  const lastOben = 0.78;
  const yUnten = (): number => (n > 1 ? lastOben + 0.42 + hub : lastOben + hub);

  const baueRolle = (g: THREE.Group): void => {
    const q = new Bau();
    q.nimm(huelse(R + 0.018, R * 0.86, 0.058, 40), 'holzHell', [0, 0, 0], [90, 0, 0]);
    q.nimm(zyl(R * 0.9, R * 0.9, 0.034, 40), 'holzHell', [0, 0, 0], [90, 0, 0]);
    // Bohrungen zeigen, wie schnell sich jede Rolle dreht
    rundum(5, (w) =>
      q.nimm(
        zyl(0.018, 0.018, 0.04, 12),
        'schwarz',
        [Math.cos(w * GRAD) * R * 0.55, Math.sin(w * GRAD) * R * 0.55, 0],
        [90, 0, 0],
      ),
    );
    g.add(q.fertig());
  };
  const z0 = (k: number, m: number): number => (k - (m - 1) / 2) * 0.12;

  const stelle = (): void => {
    beweg.traverse((o) => o instanceof THREE.Mesh && o.geometry !== zyl1 && o.geometry.dispose());
    beweg.clear();
    rollen = [];
    straenge = [];
    const nu = Math.ceil(n / 2),
      nl = Math.floor(n / 2),
      m = Math.max(nu, nl);
    // obere Flasche
    const o = new Bau();
    for (const s of [-1, 1])
      o.nimm(kasten(0.13, 0.52, 0.03, 0.012, 'y'), 'holz', [0, OBEN + 0.02, s * (m * 0.06 + 0.02)]);
    o.nimm(zyl(0.022, 0.022, m * 0.12 + 0.12, 14), 'schmiedeeisen', [0, OBEN, 0], [90, 0, 0]);
    o.nimm(kasten(0.13, 0.06, m * 0.12 + 0.07, 0.01), 'holz', [0, OBEN + 0.25, 0]);
    o.nimm(
      strang(
        [
          [0, OBEN + 0.25, 0],
          [0.05, OBEN + 0.45, 0.02],
          [0.1, 3.57, 0.02],
          [0, 3.67, 0.02],
          [-0.1, 3.57, 0.02],
          [-0.05, OBEN + 0.45, 0.02],
          [0, OBEN + 0.25, 0],
        ],
        0.024,
      ),
      'seil',
    );
    beweg.add(o.fertig());
    untere = new THREE.Group();
    beweg.add(untere);
    if (nl) {
      const q = new Bau();
      for (const s of [-1, 1])
        q.nimm(kasten(0.13, 0.46, 0.03, 0.012, 'y'), 'holz', [0, -0.03, s * (nl * 0.06 + 0.02)]);
      q.nimm(zyl(0.022, 0.022, nl * 0.12 + 0.12, 14), 'schmiedeeisen', [0, 0, 0], [90, 0, 0]);
      q.nimm(kasten(0.13, 0.05, nl * 0.12 + 0.07, 0.01), 'holz', [0, -0.24, 0]);
      q.nimm(
        rohr(
          [
            [0, -0.24, 0],
            [0.01, -0.33, 0],
            [0.06, -0.39, 0],
            [0, -0.45, 0],
            [-0.06, -0.4, 0],
          ],
          0.017,
        ),
        'schmiedeeisen',
      );
      untere.add(q.fertig());
    }
    for (let i = 0; i < n; i++) {
      const istOben = i % 2 === 0,
        k = Math.floor(i / 2);
      const g = new THREE.Group();
      baueRolle(g);
      if (istOben) {
        g.position.set(0, OBEN, z0(k, nu));
        beweg.add(g);
      } else {
        g.position.set(0, 0, z0(k, nl));
        untere.add(g);
      }
      rollen.push({ g, oben: istOben, anteil: (n - i) / n });
      // Seilbogen über bzw. unter der Rolle
      const bogen = new THREE.Mesh(ring(R + SEIL * 0.4, SEIL, 30, 9, Math.PI), seilstoff);
      bogen.castShadow = true;
      bogen.position.copy(g.position);
      if (!istOben) bogen.rotation.z = Math.PI;
      (istOben ? beweg : untere).add(bogen);
    }
    const r1 = R + SEIL * 0.4;
    const fertigStrang = (von: () => THREE.Vector3, bis: () => THREE.Vector3): void => {
      const mesh = new THREE.Mesh(zyl1, seilstoff);
      mesh.castShadow = true;
      beweg.add(mesh);
      straenge.push({ m: mesh, von, bis });
    };
    const zo = (k: number): number => z0(k, nu),
      zu = (k: number): number => z0(k, nl);
    // freies Ende zur Hand
    fertigStrang(
      () => A.set(-r1, OBEN, zo(0)),
      () => B.set(...haende[0]).setY(haende[0][1] + 0.02),
    );
    for (let i = 0; i < n; i++) {
      const k = Math.floor(i / 2);
      if (i % 2 === 0) {
        // rechte Seite der oberen Rolle nach unten: zur nächsten unteren Rolle oder zum festen Ende an der Last
        if (i + 1 < n)
          fertigStrang(
            () => A.set(r1, OBEN, zo(k)),
            () => B.set(r1, yUnten(), zu(k)),
          );
        else
          fertigStrang(
            () => A.set(r1, OBEN, zo(k)),
            () => (nl ? B.set(0.03, yUnten() + 0.2, 0) : B.set(r1, yUnten(), zo(k))),
          );
      } else if (i + 1 < n)
        fertigStrang(
          () => A.set(-r1, yUnten(), zu(k)),
          () => B.set(-r1, OBEN, zo(k + 1)),
        );
      else
        fertigStrang(
          () => A.set(-r1, yUnten(), zu(k)),
          () => B.set(-0.03, OBEN - 0.24, 0),
        );
    }
    // Last
    lastG = new THREE.Group();
    const l = new Bau();
    if (last === 'block') {
      l.nimm(
        kasten(0.72, 0.46, 0.36, 0.02),
        neuerStoff('stein', { farbe: '#cdbf9f', farbe2: '#b3a27d', farbe3: '#e3d8bf' }),
        [0, 0.24, 0],
      );
      for (const s of [-1, 1])
        l.nimm(
          strang(
            [
              [s * 0.2, 0.0, 0.2],
              [s * 0.2, 0.48, 0.2],
              [0, lastOben, 0],
              [s * 0.2, 0.48, -0.2],
              [s * 0.2, 0.0, -0.2],
              [s * 0.2, 0.0, 0.2],
            ],
            0.018,
            { spannung: 0 },
          ),
          'seil',
        );
    } else if (last === 'sack') {
      const g = new THREE.SphereGeometry(0.26, 30, 22);
      g.scale(1, 1.12, 0.86);
      l.nimm(g, sackstoff, [0, 0.28, 0]);
      l.nimm(zyl(0.06, 0.12, 0.13, 20), sackstoff, [0, 0.6, 0]);
      l.nimm(
        strang(
          Array.from({ length: 14 }, (_, i): V3 => [
            Math.cos(i * 0.9) * 0.075,
            0.57 + i * 0.002,
            Math.sin(i * 0.9) * 0.075,
          ]),
          0.012,
        ),
        'seil',
      );
      l.nimm(
        strang(
          [
            [0.05, 0.58, 0],
            [0.03, 0.7, 0],
            [0, lastOben, 0],
            [-0.03, 0.7, 0],
            [-0.05, 0.58, 0],
          ],
          0.014,
        ),
        'seil',
      );
    } else {
      l.nimm(kasten(0.9, 0.05, 0.5, 0.01), 'holz', [0, 0.03, 0]);
      for (const x of [-0.29, 0, 0.29]) {
        const p = zyl(0.05, 0.13, 0.42, 26);
        l.nimm(p, 'ton', [x, 0.27, 0]);
        l.nimm(zyl(0.13, 0.055, 0.14, 26), 'ton', [x, 0.55, 0]);
        l.nimm(zyl(0.045, 0.05, 0.12, 20), 'ton', [x, 0.66, 0]);
        for (const s of [-1, 1])
          l.nimm(
            rohr(
              [
                [x + s * 0.045, 0.7, 0],
                [x + s * 0.1, 0.69, 0],
                [x + s * 0.105, 0.6, 0],
                [x + s * 0.09, 0.56, 0],
              ],
              0.012,
            ),
            'ton',
          );
      }
      for (const s of [-1, 1])
        for (const q of [-1, 1])
          l.nimm(
            strang(
              [
                [s * 0.42, 0.04, q * 0.22],
                [s * 0.3, 0.42, q * 0.12],
                [0, lastOben, 0],
              ],
              0.014,
              { spannung: 0.2 },
            ),
            'seil',
          );
    }
    lastG.add(l.fertig());
    beweg.add(lastG);
    haufen = new THREE.Mesh(
      strang(
        Array.from({ length: 34 }, (_, i): V3 => [
          Math.cos(i * 0.55) * (0.24 - i * 0.002),
          0.03 + (i % 11) * 0.004 + i * 0.0032,
          Math.sin(i * 0.55) * (0.2 - i * 0.0015),
        ]),
        0.02,
      ),
      seilstoff,
    );
    haufen.position.set(-1.42, 0, 1.36);
    haufen.castShadow = true;
    beweg.add(haufen);
    lege();
  };
  const lege = (): void => {
    if (!untere || !lastG || !haufen) return;
    untere.position.y = yUnten();
    lastG.position.set(n > 1 ? 0 : R + SEIL * 0.4, hub, n > 1 ? 0 : z0(0, 1));
    for (const s of straenge) {
      const a = s.von(),
        c = s.bis();
      const d = a.distanceTo(c);
      s.m.position.copy(a).add(c).multiplyScalar(0.5);
      s.m.scale.set(SEIL, d, SEIL);
      s.m.quaternion.setFromUnitVectors(H, c.clone().sub(a).normalize());
    }
    const weg = hub * n;
    for (const q of rollen) q.g.rotation.z = ((q.oben ? 1 : -1) * weg * q.anteil) / R;
    const t = Math.min(1, 0.25 + weg / 7);
    haufen.scale.set(0.7 + 0.35 * t, 0.4 + t * 1.6, 0.7 + 0.35 * t);
    b.schild('kraft', `${zahl(Math.round(kraft))} N`, [-0.66, 2.28, 0.6], true);
    b.schild('last', `${LASTEN[last].kg} kg`, [lastG.position.x + 0.62, hub + 0.3, 0.3]);
  };
  b.stelle = (a, l) => {
    n = a;
    last = l;
    hub = ziel = 0;
    stelle();
    u.anstoss();
  };
  b.hebe = (h, f) => {
    ziel = h;
    if (f !== null) kraft = f;
    if (u.ruhig) hub = h;
    lege();
    u.anstoss();
  };
  b.bewege = (dt) => {
    if (Math.abs(ziel - hub) < 0.0005) {
      hub = ziel;
      lege();
      return false;
    }
    hub = daempfe(hub, ziel, 14, dt);
    lege();
    return true;
  };
  return b;
}
