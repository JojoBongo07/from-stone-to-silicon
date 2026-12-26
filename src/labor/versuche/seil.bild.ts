/**
 * Seilerbank: links dreht eine Kurbel jeden Strang, rechts sitzt das gemeinsame Ende auf einem Wirbel.
 * Jede Faser ist ein eigener dünner Schlauch. Ihre Lage rechnet die Grafikkarte aus Drehung, Schlag und Zug.
 * Maße in Zentimetern, die Seilachse liegt auf x.
 */
import * as THREE from 'three';
import { klemme, weich } from '../../core/zahlen.ts';
import { zahl } from '../../core/time.ts';
import { zufall } from '../../core/zufall.ts';
import { holz, stahl } from '../../exponate/stoffe.ts';
import type { Umfeld } from '../../three/buehne.ts';
import { Bau, dreh, extr, kasten, kreis, kugel, zyl } from '../../three/kit.ts';
import { werkbank, type Werkbank } from '../../three/werkbank.ts';
import {
  FASERN,
  RADIUS,
  STUECK,
  achse,
  dreheFrei,
  kilo,
  ruhelage,
  rutscht,
  schlag,
  seilLaenge,
  steht,
  type Faser,
  type Lauf,
} from '../modelle/seil.ts';

export interface Lage {
  faser: Faser;
  straenge: number;
  kurbel: number;
  frei: boolean;
}
export interface Seilbank extends Werkbank {
  stelle(l: Lage): void;
  /** Zieht bis zum Versagen */
  zieh(fertig: () => void): void;
  onEnde: ((nr: number, steht: boolean) => void) | null;
}
const LINKS = -5.4,
  TAU = Math.PI * 2;
/** Fasern je Lage: Halbmesser, Anzahl, Seiten */
const LAGEN: readonly (readonly [number, number, number])[] = [
  [1, 25, 5],
  [0.7, 15, 4],
  [0.36, 8, 3],
];
const JE_CM = 7,
  DICK = 0.047;
const FARBEN: Record<Faser, [string, string]> = {
  baumwolle: ['#f1ecdf', '#cfc6b2'],
  wolle: ['#d8c9ad', '#97836a'],
  flachs: ['#d8b978', '#94743f'],
};

/** Alle Stränge hintereinander, damit sich über den Zeichenbereich wählen lässt, wie viele zu sehen sind */
function fasern(faser: Faser): { g: THREE.BufferGeometry; jeStrang: number } {
  const z = zufall(41),
    lang = FASERN[faser].lang / STUECK,
    lage: number[] = [],
    quer: number[] = [],
    art: number[] = [],
    index: number[] = [];
  let jeStrang = 0;
  for (let s = 0; s < 3; s++) {
    for (const [rho, n, seiten] of LAGEN)
      for (let i = 0; i < n; i++) {
        const phi = ((i + (z() - 0.5) * 0.5) / n) * TAU,
          kenn = rho === 1 && i < 2;
        // Eine Bahn besteht aus aufeinanderfolgenden Fasern; lange Fasern reichen über das Stück hinaus
        for (let von = -z() * lang; von < 1; von += lang * 0.97) {
          const a = Math.max(0, von),
            e = Math.min(1, von + lang);
          if (e - a < 0.02) continue;
          const teile = Math.max(3, Math.ceil((e - a) * STUECK * JE_CM)),
            basis = lage.length / 3,
            mitte = von + lang / 2,
            hell = z(),
            dick = 0.8 + z() * 0.4,
            reissen = 0.5 + (z() - 0.5) * 0.09,
            welle = z() * TAU,
            heben = z() * 0.3;
          for (let k = 0; k <= teile; k++) {
            const t = a + ((e - a) * k) / teile,
              rand = Math.min(t - von, von + lang - t) * STUECK;
            // Enden kurzer Fasern stehen etwas ab
            const ab = rho === 1 ? heben * (1 - weich(klemme(rand / 0.55, 0, 1))) : 0;
            for (let q = 0; q < seiten; q++) {
              lage.push(t, rho + ab, phi);
              quer.push(
                (q / seiten) * TAU,
                dick * (0.25 + 0.75 * weich(klemme(rand / 0.12, 0, 1))),
                mitte,
                reissen,
              );
              art.push(s, hell, kenn ? 1 : 0, welle);
            }
          }
          for (let k = 0; k < teile; k++)
            for (let q = 0; q < seiten; q++) {
              const a0 = basis + k * seiten + q,
                a1 = basis + k * seiten + ((q + 1) % seiten);
              index.push(a0, a1, a0 + seiten, a1, a1 + seiten, a0 + seiten);
            }
        }
      }
    if (s === 0) jeStrang = index.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lage, 3));
  g.setAttribute('aQuer', new THREE.Float32BufferAttribute(quer, 4));
  g.setAttribute('aArt', new THREE.Float32BufferAttribute(art, 4));
  g.setIndex(index);
  return { g, jeStrang };
}

const KOPF = /* glsl */ `
attribute vec4 aQuer, aArt;
uniform float uN, uNs, uNr, uVor, uL, uR, uHaken, uAchse, uZu, uWelle, uWeg, uReissen;
uniform vec3 uFarbe, uFarbe2, uKenn;
varying vec3 vFaser;
const float TAU = 6.2831853;
vec3 mitte(float t, float s) {
  float d = t - uZu, r = 1. - uZu;
  float f = (sqrt(d * d + .0012) + d) / (sqrt(r * r + .0012) + r);
  float w = s * TAU / uN - TAU * uNr * f;
  float A = mix(uHaken, uAchse, smoothstep(0., 1., clamp(t / max(uZu, .1), 0., 1.)));
  return vec3(${LINKS.toFixed(2)} + uL * t, A * cos(w), A * sin(w));
}
vec3 ort(float t, float s, float rho, float phi, out vec3 n) {
  vec3 T = normalize(mitte(t + .004, s) - mitte(t - .004, s));
  vec3 e = normalize(vec3(0., 1., 0.) - T * T.y), q = cross(T, e);
  float a = phi - TAU * (uNs * (1. - t) + uNr * t + uVor);
  n = cos(a) * e + sin(a) * q;
  float bund = mix(.7, 1., smoothstep(0., .06, t) * smoothstep(0., .06, 1. - t));
  return mitte(t, s) + n * rho * uR * bund;
}
vec3 oN, oP;
void faser() {
  float t = position.x, rho = position.y, s = aArt.x;
  float phi = position.z + uWelle * sin(t * 34. + aArt.w);
  float spalt = t - aQuer.w, offen = uReissen * smoothstep(0., .4, uWeg);
  rho *= 1. + 1.3 * offen * exp(-abs(spalt) * 26.);
  vec3 n, m;
  vec3 P = ort(t, s, rho, phi, n), Q = ort(t + .003, s, rho, position.z + uWelle * sin((t + .003) * 34. + aArt.w), m);
  vec3 b = normalize(cross(normalize(Q - P), n));
  oN = cos(aQuer.x) * n + sin(aQuer.x) * b;
  float dick = ${DICK.toFixed(3)} * aQuer.y * mix(1., smoothstep(.015, .05, abs(spalt)), offen);
  oP = P + oN * dick;
  // Gerissen wandert, was rechts vom Bruch liegt; beim Rutschen jede Faser als Ganzes
  oP.x += uWeg * mix(step(.5, aQuer.z), step(0., spalt), uReissen);
  vec3 innen = uN > 1.5 ? -normalize(vec3(0., mitte(t, s).yz) + vec3(1e-4)) : vec3(0.);
  float schatten = (1. - .62 * max(0., dot(n, innen)) * smoothstep(uZu - .25, uZu + .06, t)) * mix(.5, 1., clamp(rho, 0., 1.));
  vFaser = mix(mix(uFarbe2, uFarbe, .25 + .75 * aArt.y), uKenn, aArt.z) * schatten;
}`;

export function baue(u: Umfeld): Seilbank {
  const b = werkbank(u, {
    blick: [0.07, 0.34, 1],
    ziel: [-0.3, 0.05, 0],
    rahmen: [7.15, 3],
    boden: -2.55,
    neigung: [0.75, 1.5],
    licht: [-1.9, 3.6, 2.7],
    belichtung: 1.16,
  }) as Seilbank;
  b.onEnde = null;
  const g = b.gruppe,
    hol = holz('#8a6a48', '#5a3f28'),
    dunkel = holz('#6b4c32', '#3e2a1a'),
    ei = stahl();
  const teil = (f: (q: Bau) => void, zu: THREE.Object3D = g): THREE.Group => {
    const q = new Bau();
    f(q);
    const o = q.fertig();
    zu.add(o);
    return o;
  };
  // Bohle, linker Stock mit Kurbel
  teil((q) => {
    q.nimm(kasten(18.4, 0.55, 3.9, 0.06), dunkel, [0.8, -2.27, 0]);
    q.nimm(
      extr(
        [
          [-1.5, 0],
          [1.5, 0],
          [1.2, 3.1],
          [0.75, 3.62],
          [-0.75, 3.62],
          [-1.2, 3.1],
        ],
        0.85,
        { fase: 0.05 },
      ),
      hol,
      [LINKS - 0.93, -1.99, 0],
      [0, 90, 0],
    );
    q.nimm(zyl(0.3, 0.3, 0.16, 20, 0.03), ei, [LINKS - 1.4, 0, 0], [0, 0, 90]);
  });
  const kurbel = teil((q) => {
    q.nimm(zyl(0.13, 0.13, 0.5, 14), ei, [LINKS - 1.55, 0, 0], [0, 0, 90]);
    q.nimm(kasten(0.13, 1.25, 0.28, 0.03), ei, [LINKS - 1.74, 0.5, 0]);
    q.nimm(zyl(0.17, 0.2, 0.9, 16, 0.05), hol, [LINKS - 2.24, 0.98, 0], [0, 0, 90]);
  });
  // Drei Spindeln. Jede nimmt das Ende eines Strangs in einer Hülse auf
  const spindeln = [0, 1, 2].map(() =>
    teil((q) => {
      q.nimm(
        dreh(
          [
            [0, 0],
            [0.36, 0],
            [0.4, 0.06],
            [0.4, 0.5],
            [0.33, 0.56],
            [0.26, 0.5],
          ],
          28,
          { knick: 0.5 },
        ),
        ei,
        [LINKS - 0.5, 0, 0],
        [0, 0, -90],
      );
      q.nimm(kasten(0.3, 0.1, 0.1, 0.02), ei, [LINKS - 0.25, 0.42, 0]);
    }),
  );
  // Rechter Schlitten mit Wirbel, gesperrt durch einen Stift
  const schlitten = new THREE.Group();
  g.add(schlitten);
  teil((q) => {
    q.nimm(kasten(2.1, 0.32, 3.1, 0.05), hol, [0.75, -1.83, 0]);
    q.nimm(
      extr(
        [
          [-1.35, 0],
          [1.35, 0],
          [1.05, 2.6],
          [0.72, 3.3],
          [-0.72, 3.3],
          [-1.05, 2.6],
        ],
        0.7,
        { fase: 0.05, loecher: [kreis(0.3, 20).map(([x, y]) => [x, y + 1.67])] },
      ),
      hol,
      [0.72, -1.67, 0],
      [0, 90, 0],
    );
  }, schlitten);
  const wirbel = teil((q) => {
    q.nimm(
      dreh(
        [
          [0, 0],
          [0.98, 0],
          [1.06, 0.08],
          [1.06, 0.3],
          [0.98, 0.38],
          [0, 0.38],
        ],
        40,
        { knick: 0.5 },
      ),
      hol,
      [0, 0, 0],
      [0, 0, -90],
    );
    q.nimm(zyl(0.24, 0.24, 1.2, 16), ei, [0.9, 0, 0], [0, 0, 90]);
    q.nimm(kugel(0.33, [0.6, 1, 1]), ei, [1.52, 0, 0]);
    // Zwei Knebel zeigen von vorn, wie weit sich das Ende gedreht hat
    for (const s of [-1, 1])
      q.nimm(zyl(0.09, 0.09, 0.55, 10), ei, [0.19, s * 1.24, 0]).nimm(kugel(0.14), ei, [0.19, s * 1.53, 0]);
  }, schlitten);
  const stift = teil((q) => {
    q.nimm(zyl(0.11, 0.11, 1.5, 12, 0.03), ei, [0, 0.4, 0]);
    q.nimm(kugel(0.21), hol, [0, 1.2, 0]);
  }, schlitten);

  const U = {
    uN: { value: 1 },
    uNs: { value: 0 },
    uNr: { value: 0 },
    uVor: { value: 0 },
    uL: { value: STUECK },
    uR: { value: RADIUS },
    uHaken: { value: 0 },
    uAchse: { value: 0 },
    uZu: { value: 1 },
    uWelle: { value: 0 },
    uWeg: { value: 0 },
    uReissen: { value: 0 },
    uFarbe: { value: new THREE.Color() },
    uFarbe2: { value: new THREE.Color() },
    uKenn: { value: new THREE.Color('#33241c') },
  };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.78 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${KOPF}`)
      .replace('#include <beginnormal_vertex>', 'faser();\nvec3 objectNormal = oN;')
      .replace('#include <begin_vertex>', 'vec3 transformed = oP;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFaser;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vFaser;');
  };
  const tiefe = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  tiefe.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${KOPF}`)
      .replace('#include <begin_vertex>', 'faser();\nvec3 transformed = oP;');
  };
  let l: Lage = { faser: 'baumwolle', straenge: 1, kurbel: 0, frei: false },
    gebaut: Faser | null = null,
    jeStrang = 0;
  const netz = new THREE.Mesh(new THREE.BufferGeometry(), m);
  netz.customDepthMaterial = tiefe;
  netz.castShadow = netz.receiveShadow = true;
  netz.frustumCulled = false;
  g.add(netz);

  // vor: Umdrehungen, die das ganze Stück mit freiem Ende schon hinter sich hat
  let ende: Lauf = { nr: 0, v: 0 },
    zeigt = 0,
    vor = 0,
    locker = 1,
    probe: { t: number; kg: number; rutscht: boolean; fertig: () => void } | null = null,
    weg = 0,
    riss = 0;
  const lege = (): void => {
    const N = l.straenge,
      fest = Math.abs(zeigt - ende.nr),
      zu = 1 - 0.84 * (1 - Math.exp(-Math.abs(ende.nr) * 1.5));
    U.uN.value = N;
    U.uNs.value = zeigt;
    U.uNr.value = ende.nr;
    U.uVor.value = vor;
    U.uL.value = seilLaenge(N, zeigt, ende.nr);
    // Lose Fasern bauschen sich auf, Drehung und Zug pressen sie zusammen
    U.uR.value =
      RADIUS * (0.96 + 0.42 * Math.exp(-fest * 1.7 - (N > 1 ? Math.abs(ende.nr) : 0) * 1.1) * locker);
    U.uAchse.value = achse(N, schlag(N, zeigt, ende.nr)) * (U.uR.value / RADIUS) * 0.95;
    U.uHaken.value = N > 1 ? 0.92 : 0;
    U.uZu.value = N > 1 ? zu : 1;
    U.uWeg.value = weg;
    U.uReissen.value = riss;
    kurbel.rotation.x = -(zeigt + vor) * TAU;
    spindeln.forEach((s, i) => {
      s.visible = i < N;
      const w = (i * TAU) / N;
      s.position.set(0, U.uHaken.value * Math.cos(w), U.uHaken.value * Math.sin(w));
      s.rotation.x = -(zeigt + vor) * TAU;
    });
    schlitten.position.x = LINKS + U.uL.value + weg - 0.12;
    wirbel.rotation.x = -(ende.nr + vor) * TAU;
  };
  b.stelle = (n) => {
    if (n.faser !== gebaut) {
      netz.geometry.dispose();
      const f = fasern(n.faser);
      netz.geometry = f.g;
      jeStrang = f.jeStrang;
      U.uFarbe.value.set(FARBEN[n.faser][0]);
      U.uFarbe2.value.set(FARBEN[n.faser][1]);
      U.uWelle.value = n.faser === 'wolle' ? 0.17 : n.faser === 'baumwolle' ? 0.05 : 0;
      gebaut = n.faser;
    }
    if (n.straenge !== l.straenge || n.faser !== l.faser) {
      ende = { nr: 0, v: 0 };
      vor = 0;
    } else if (l.frei && !n.frei && n.straenge === 1) {
      // Hält man einen einzelnen Strang wieder fest, zählt die Kurbel von dem an, was noch in ihm steckt
      vor += ende.nr;
      zeigt -= ende.nr;
      ende = { nr: 0, v: 0 };
    }
    // Wer ein gerissenes Stück anfasst, spannt ein neues ein
    if (weg > 0 || probe) {
      probe = null;
      weg = riss = 0;
      b.schild('kraft', null);
    }
    l = { ...n };
    netz.geometry.setDrawRange(0, jeStrang * n.straenge);
    if (u.ruhig) {
      zeigt = l.kurbel;
      if (l.frei) ende = { nr: ruhelage(l.straenge, zeigt), v: 0 };
      b.onEnde?.(ende.nr, true);
    }
    lege();
    u.anstoss();
  };
  b.zieh = (fertig) => {
    const s = { faser: l.faser, straenge: l.straenge, ns: zeigt, nr: ende.nr };
    probe = { t: u.ruhig ? 99 : 0, kg: kilo(s), rutscht: rutscht(s), fertig };
    weg = riss = 0;
    u.anstoss();
  };
  const V = new THREE.Vector3();
  b.bewege = (dt) => {
    let an = false;
    const d = l.kurbel - zeigt;
    if (Math.abs(d) > 1e-3) {
      zeigt = u.ruhig ? l.kurbel : zeigt + klemme(d, -dt * 3.2, dt * 3.2);
      an = true;
    }
    if (l.frei && !probe && !steht(ende, l.straenge, zeigt)) {
      ende = dreheFrei(ende, l.straenge, zeigt, Math.min(dt, 0.05));
      b.onEnde?.(ende.nr, false);
      an = true;
      if (steht(ende, l.straenge, zeigt) && Math.abs(l.kurbel - zeigt) < 1e-3) b.onEnde?.(ende.nr, true);
    }
    const hoch = l.frei ? 2.35 : 1.5;
    if (Math.abs(stift.position.y - hoch) > 0.01) {
      stift.position.y = u.ruhig
        ? hoch
        : stift.position.y + (hoch - stift.position.y) * (1 - Math.exp(-dt * 9));
      an = true;
    }
    stift.position.x = 0.19;
    const eng = probe ? 0 : 1;
    if (Math.abs(locker - eng) > 0.01) {
      locker += (eng - locker) * (1 - Math.exp(-dt * 6));
      an = true;
    }
    if (probe) {
      const davor = probe.t;
      probe.t += dt;
      const Z = 1.5,
        x = klemme(probe.t / Z, 0, 1),
        voll = probe.rutscht ? 2.1 : 1.7;
      b.schild(
        'kraft',
        `${zahl(probe.kg * (x < 1 ? x * x : 1), probe.kg < 20 ? 1 : 0)} kg`,
        V.set(schlitten.position.x + 1, 2.2, 0),
        true,
      );
      if (probe.t >= Z) {
        const y = klemme((probe.t - Z) / (probe.rutscht ? 0.9 : 0.16), 0, 1);
        riss = probe.rutscht ? 0 : 1;
        weg = voll * (probe.rutscht ? weich(y) : 1 - (1 - y) ** 3);
        if (davor < Z) probe.fertig();
      }
      an = an || probe.t < Z + 1;
    }
    if (an) lege();
    return an;
  };
  stift.position.set(0.19, 1.5, 0);
  return b;
}
