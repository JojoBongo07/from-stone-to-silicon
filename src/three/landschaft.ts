import * as THREE from 'three';
import { rausch, zufall, zwischen } from '../core/zufall.ts';
import { Bau, GRAD, kugel, rohr, tex, tuch, unruhe, zusatz, zyl, type Geo, type V3 } from './kit.ts';
import { stoff, uZeit, type StoffWahl } from './stoff.ts';

/**
 * Landschaft für Dioramen: eine Geländescheibe auf dem Bohrkern, dazu Pflanzen, Wasser und
 * Himmelskörper. Eine Einheit ist ein Meter im Maßstab der jeweiligen Szene.
 */
export type Hoehe = (x: number, z: number) => number;

/** Weiche Stufe */
export const stufe = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Sanfte Hügel aus zwei Rauschlagen, im Mittel 0 */
export const huegel =
  (seed: number, hoehe: number, weite: number): Hoehe =>
  (x, z) =>
    (rausch(x / weite + seed, seed * 1.7, z / weite) - 0.5) * 2 * hoehe +
    (rausch((x / weite) * 2.7, seed, (z / weite) * 2.7 + seed) - 0.5) * 0.5 * hoehe;

export class Gelaende {
  readonly r: number;
  readonly y: Hoehe;
  /** Wasserspiegel oder -Infinity */
  readonly wasser: number;
  constructor(r: number, hoehe: Hoehe, wasser = -Infinity) {
    this.r = r;
    this.y = hoehe;
    this.wasser = wasser;
  }

  /** Oberfläche; `w` liefert den Bewuchs (0 kahl … 1 dicht) oder einen anderen Zusatzwert */
  flaeche(mat: THREE.Material, w: Hoehe = () => 0, n = 84): THREE.Mesh {
    const pos: number[] = [],
      idx: number[] = [],
      tx: number[] = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        // flächentreue Abbildung des Quadrats auf die Scheibe
        const a = (i / n) * 2 - 1,
          b = (j / n) * 2 - 1;
        let r = 0,
          phi = 0;
        if (a !== 0 || b !== 0) {
          if (Math.abs(a) > Math.abs(b)) {
            r = a;
            phi = (Math.PI / 4) * (b / a);
          } else {
            r = b;
            phi = Math.PI / 2 - (Math.PI / 4) * (a / b);
          }
        }
        const x = r * Math.cos(phi) * this.r,
          z = r * Math.sin(phi) * this.r;
        const y = this.y(x, z);
        pos.push(x, y, z);
        tx.push(x * 0.35, y * 0.35, z * 0.35, w(x, z));
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const p = j * (n + 1) + i;
        idx.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aTex', new THREE.Float32BufferAttribute(tx, 4));
    g.setIndex(idx);
    g.computeVertexNormals();
    // Ausrichtung prüfen: Die Abbildung darf die Fläche nicht umstülpen
    if (g.getAttribute('normal').getY(Math.floor(((n + 1) * (n + 1)) / 2)) < 0) {
      const f = g.getIndex()!;
      for (let i = 0; i < f.count; i += 3) {
        const q = f.getX(i);
        f.setX(i, f.getX(i + 1));
        f.setX(i + 1, q);
      }
      g.computeVertexNormals();
    }
    mat.side = THREE.DoubleSide;
    mat.shadowSide = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.castShadow = true;
    return m;
  }

  /** Schnittfläche am Rand, von der Oberfläche bis zur Tiefe */
  rand(mat: THREE.Material, tiefe: number, n = 160): THREE.Mesh {
    const pos: number[] = [],
      nor: number[] = [],
      idx: number[] = [],
      w: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      const y = this.y(c * this.r, s * this.r),
        o = Math.max(y, this.wasser);
      for (const [h, q] of [
        [o, 0],
        [y, 0],
        [-tiefe, 1],
      ] as const) {
        pos.push(c * this.r, h, s * this.r);
        nor.push(c, 0, s);
        w.push(o > y + 0.001 && q === 0 ? 1 : 0);
      }
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 2; k++) {
        const p = i * 3 + k,
          q = p + 3;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('aNass', new THREE.Float32BufferAttribute(w, 1));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }

  /** Wasserspiegel über der ganzen Scheibe; das Gelände schneidet ihn ab */
  spiegel(wahl: StoffWahl = {}): THREE.Mesh {
    const g = new THREE.CircleGeometry(this.r * 0.9985, 120);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(tex(g), stoff('wasser', { skala: 0.6, relief: 0.8, ...wahl }));
    m.position.y = this.wasser;
    m.receiveShadow = true;
    return m;
  }

  /** Verstreute Punkte auf der Scheibe, die `gilt` erfüllen */
  streuung(n: number, seed: number, gilt: (x: number, z: number, y: number) => boolean = () => true): V3[] {
    const z = zufall(seed),
      l: V3[] = [];
    for (let i = 0; i < n * 6 && l.length < n; i++) {
      const a = z() * Math.PI * 2,
        r = Math.sqrt(z()) * this.r * 0.985;
      const x = Math.cos(a) * r,
        q = Math.sin(a) * r,
        y = this.y(x, q);
      if (y > this.wasser + 0.01 && gilt(x, q, y)) l.push([x, y, q]);
    }
    return l;
  }
}

/** Bodenprofil am Scheibenrand */
export function randStoff(erde: string, tief: string, wasser = '#2b4d55'): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 });
  const u = {
    cE: { value: new THREE.Color(erde) },
    cT: { value: new THREE.Color(tief) },
    cW: { value: new THREE.Color(wasser) },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aNass; varying float vNass; varying vec3 vOrt;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOrt = (modelMatrix*vec4(position,1.)).xyz; vNass = aNass;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vNass; varying vec3 vOrt; uniform vec3 cE,cT,cW;
        float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float gl(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `float bogen = atan(vOrt.z,vOrt.x)*10.; float y = vOrt.y + (gl(vec2(bogen*.6,1.))-.5)*.3;
        float t = smoothstep(.1,-1.1,y);
        vec3 col = mix(cE,cT,t); float band = gl(vec2(bogen*.25,y*7.)); col *= .62+.62*band;
        float st = smoothstep(.72,.8,gl(vec2(bogen*3.1,y*4.6))); col = mix(col, cT*1.5+.03, st*.6);
        col *= .8+.4*gl(vec2(bogen*14.,y*22.));
        diffuseColor.rgb = mix(col, cW*(.8+.3*gl(vec2(bogen*.7,y*9.))), smoothstep(.02,.4,vNass));`,
      );
  };
  return m;
}

/** Viele gleiche kleine Dinge auf einmal */
export function streu(
  geo: Geo,
  mat: THREE.Material,
  orte: V3[],
  opt: { mass?: [number, number]; seed?: number; neigung?: number; schatten?: boolean } = {},
): THREE.InstancedMesh {
  const { mass = [0.7, 1.3], seed = 5, neigung = 0.12, schatten = false } = opt;
  const z = zufall(seed);
  if (!geo.getAttribute('aTex')) tex(geo);
  const m = new THREE.InstancedMesh(geo, mat, orte.length);
  const o = new THREE.Object3D();
  orte.forEach((p, i) => {
    o.position.set(...p);
    o.rotation.set((z() - 0.5) * 2 * neigung, z() * Math.PI * 2, (z() - 0.5) * 2 * neigung);
    const s = zwischen(z, mass[0], mass[1]);
    o.scale.set(s, s * zwischen(z, 0.8, 1.2), s);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = schatten;
  m.receiveShadow = true;
  return m;
}

/* ------------------------------------------------------------------ Gras */
const grasLager = new Map<string, THREE.MeshStandardMaterial>();
/** Halme, die sich im Wind wiegen; Wurzel dunkel, Spitze hell */
function grasStoff(farbe: string, spitze: string, wind: number): THREE.MeshStandardMaterial {
  const key = `${farbe}|${spitze}|${wind}`;
  let m = grasLager.get(key);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, side: THREE.DoubleSide });
  const u = {
    cA: { value: new THREE.Color(farbe) },
    cB: { value: new THREE.Color(spitze) },
    uWind: { value: wind },
    uZeit,
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uZeit, uWind; varying float vH; varying float vZ;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vH = uv.y;
        #ifdef USE_INSTANCING
          vec3 wo = instanceMatrix[3].xyz; vZ = fract(sin(dot(wo.xz, vec2(12.98,78.23)))*43758.5);
          float bo = sin(uZeit*1.6 + wo.x*.55 + wo.z*.35) * .6 + sin(uZeit*3.7 + wo.x*1.9) * .25;
          transformed.x += bo * uv.y*uv.y * uWind; transformed.z += bo*.4 * uv.y*uv.y * uWind;
        #endif`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        'vec3 objectNormal = vec3(0.,1.,0.);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 cA, cB; varying float vH; varying float vZ;',
      )
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(cA, cB, vH) * (.72 + .5*vZ);')
      .replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal = normalize(vNormal);',
      );
  };
  grasLager.set(key, m);
  return m;
}
/** Ein Büschel aus `n` Halmen, Höhe 1 */
function bueschel(n: number, breite: number, neigung: number, seed: number): Geo {
  const z = zufall(seed);
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = z() * Math.PI * 2,
      r = z() * 0.16,
      h = zwischen(z, 0.55, 1),
      nx = Math.cos(a) * neigung * zwischen(z, 0.3, 1),
      nz = Math.sin(a) * neigung * zwischen(z, 0.3, 1);
    const ox = Math.cos(a) * r,
      oz = Math.sin(a) * r,
      bx = -Math.sin(a) * breite,
      bz = Math.cos(a) * breite;
    const s = pos.length / 3;
    for (const [t, b] of [
      [0, 1],
      [0.5, 0.8],
      [1, 0],
    ] as const) {
      const x = ox + nx * t * t,
        y = h * t * (1 - 0.18 * neigung * t),
        q = oz + nz * t * t;
      if (b) {
        pos.push(x + bx * b, y, q + bz * b, x - bx * b, y, q - bz * b);
        uv.push(0, t, 1, t);
      } else {
        pos.push(x, y, q);
        uv.push(0.5, t);
      }
    }
    idx.push(s, s + 1, s + 2, s + 2, s + 1, s + 3, s + 2, s + 3, s + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(idx);
  return g;
}
export function gras(
  orte: V3[],
  hoehe: number,
  farbe: string,
  spitze: string,
  opt: { wind?: number; seed?: number; halme?: number; breite?: number; neigung?: number } = {},
): THREE.InstancedMesh {
  const { wind = 0.12, seed = 3, halme = 7, breite = 0.022, neigung = 0.5 } = opt;
  const g = bueschel(halme, breite, neigung, seed);
  g.scale(hoehe, hoehe, hoehe);
  const m = streu(tex(g), grasStoff(farbe, spitze, wind * hoehe), orte, {
    seed,
    neigung: 0.05,
    mass: [0.6, 1.25],
  });
  m.castShadow = false;
  return m;
}

/* ----------------------------------------------------------------- Bäume */
const laub = (farbe = '#5f7238', dunkel = '#2f3f20', hell = '#9aa552', skala = 1): THREE.Material =>
  stoff('laub', { farbe, farbe2: dunkel, farbe3: hell, skala });
export type Laubfarbe = [string, string, string];
export const LAUB = {
  savanne: ['#7a7a3e', '#46481f', '#b0a358'] as Laubfarbe,
  olive: ['#7c8668', '#4a5240', '#aab091'] as Laubfarbe,
  frisch: ['#66823a', '#33481f', '#a3b657'] as Laubfarbe,
  dunkel: ['#46592f', '#222f1a', '#75864a'] as Laubfarbe,
  nadel: ['#3f5237', '#1f2b20', '#647650'] as Laubfarbe,
  herbst: ['#a3743a', '#5e3c20', '#cf9c4e'] as Laubfarbe,
  tropen: ['#4a7a34', '#1f3d1c', '#8db04a'] as Laubfarbe,
};

function krone(z: () => number, r: number, mass: V3, detail = 18): Geo {
  const s = Math.floor(z() * 999);
  return zusatz(unruhe(unruhe(kugel(r, mass, detail), r * 0.3, 2.1 / r, s), r * 0.14, 6.5 / r, s + 5), 0);
}
/** Schirmakazie */
export function akazie(b: Bau, pos: V3, h: number, seed = 1, f: Laubfarbe = LAUB.savanne): void {
  const z = zufall(seed);
  const m = laub(...f, 1 / h),
    rinde = stoff('rinde', { skala: 1 / h, farbe: '#7d6a56' });
  const gabel: V3 = [zwischen(z, -0.06, 0.06) * h, h * 0.36, zwischen(z, -0.06, 0.06) * h];
  b.nimm(
    rohr(
      [[0, -0.05 * h, 0], [gabel[0] * 0.6, h * 0.2, gabel[2] * 0.6], gabel],
      (t) => h * (0.05 - 0.018 * t),
      { seg: 9 },
    ),
    rinde,
    pos,
  );
  const n = 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + z() * 0.9,
      r = h * zwischen(z, 0.28, 0.46),
      y = h * zwischen(z, 0.8, 0.94);
    const e: V3 = [Math.cos(a) * r, y, Math.sin(a) * r];
    b.nimm(
      rohr(
        [gabel, [(gabel[0] + e[0]) * 0.42, (gabel[1] + e[1]) * 0.54, (gabel[2] + e[2]) * 0.42], e],
        (t) => h * (0.03 - 0.019 * t),
        { seg: 7 },
      ),
      rinde,
      pos,
    );
    b.nimm(krone(z, h * zwischen(z, 0.26, 0.36), [1, 0.24, 1]), m, [
      pos[0] + e[0],
      pos[1] + e[1] + h * 0.03,
      pos[2] + e[2],
    ]);
  }
  b.nimm(krone(z, h * 0.34, [1.1, 0.24, 1.1]), m, [pos[0], pos[1] + h * 0.96, pos[2]]);
}
export function laubbaum(b: Bau, pos: V3, h: number, seed = 1, f: Laubfarbe = LAUB.frisch): void {
  const z = zufall(seed);
  const m = laub(...f, 1 / h),
    rinde = stoff('rinde', { skala: 1 / h });
  b.nimm(
    rohr(
      [
        [0, -0.05 * h, 0],
        [z() * 0.05 * h, h * 0.25, 0],
        [z() * 0.06 * h, h * 0.55, z() * 0.05 * h],
      ],
      (t) => h * (0.045 - 0.022 * t),
      { seg: 8 },
    ),
    rinde,
    pos,
  );
  b.nimm(krone(z, h * 0.27, [1, 0.92, 1], 16), m, [pos[0], pos[1] + h * 0.72, pos[2]]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.28 + z(),
      r = h * zwischen(z, 0.17, 0.24);
    b.nimm(krone(z, h * zwischen(z, 0.15, 0.2), [1, 0.9, 1], 12), m, [
      pos[0] + Math.cos(a) * r,
      pos[1] + h * zwischen(z, 0.5, 0.72),
      pos[2] + Math.sin(a) * r,
    ]);
  }
}
export function nadelbaum(b: Bau, pos: V3, h: number, seed = 1, f: Laubfarbe = LAUB.nadel): void {
  const z = zufall(seed);
  const m = laub(...f, 1.4 / h);
  b.nimm(zyl(h * 0.032, h * 0.012, h * 0.9, 7, 0), stoff('rinde', { skala: 1 / h }), [
    pos[0],
    pos[1] + h * 0.42,
    pos[2],
  ]);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      r = h * (0.2 - 0.155 * t),
      hh = h * 0.27;
    b.nimm(unruhe(tex(new THREE.ConeGeometry(r, hh, 11, 3)), r * 0.24, 3.2 / r, Math.floor(z() * 99)), m, [
      pos[0],
      pos[1] + h * (0.26 + 0.6 * t),
      pos[2],
    ]);
  }
}
export function palme(b: Bau, pos: V3, h: number, seed = 1, f: Laubfarbe = LAUB.tropen): void {
  const z = zufall(seed);
  const nx = zwischen(z, -0.12, 0.12) * h,
    nz = zwischen(z, -0.12, 0.12) * h;
  b.nimm(
    rohr(
      [
        [0, -0.03 * h, 0],
        [nx * 0.35, h * 0.5, nz * 0.35],
        [nx, h * 0.92, nz],
      ],
      (t) => h * (0.03 - 0.008 * t),
      { seg: 8 },
    ),
    stoff('rinde', { farbe: '#8b7355', skala: 1.6 / h }),
    pos,
  );
  const m = stoff('laub', { farbe: f[0], farbe2: f[1], farbe3: f[2], doppelseitig: true, skala: 1 / h });
  const l = h * 0.42;
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * 360 + z() * 18,
      neig = zwischen(z, -0.2, 0.55);
    const g = tuch(
      l * 0.24,
      l,
      (u, v) => {
        const s = v * l,
          q = (u - 0.5) * l * 0.24 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08)) ** 0.6;
        return [s * Math.cos(neig * 0.6), s * neig - v * v * l * 0.75 - Math.abs(q) * 0.5, q];
      },
      4,
      8,
    );
    b.nimm(g, m, [pos[0] + nx, pos[1] + h * 0.92, pos[2] + nz], [0, a, 0]);
  }
}
export function busch(b: Bau, pos: V3, r: number, seed = 1, f: Laubfarbe = LAUB.olive): void {
  const z = zufall(seed);
  const m = laub(...f, 0.6 / r);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + z(),
      d = i ? r * 0.55 : 0;
    b.nimm(krone(z, r * zwischen(z, 0.5, 0.75), [1, 0.8, 1], 10), m, [
      pos[0] + Math.cos(a) * d,
      pos[1] + r * 0.36,
      pos[2] + Math.sin(a) * d,
    ]);
  }
}
/** Wald aus vielen gleichen Bäumen in einem Aufruf */
export function wald(orte: V3[], h: number, art: 'nadel' | 'laub', seed = 4, f?: Laubfarbe): THREE.Group {
  const g = new THREE.Group();
  for (let k = 0; k < 2; k++) {
    const b = new Bau();
    if (art === 'nadel') nadelbaum(b, [0, 0, 0], h, seed + k, f);
    else laubbaum(b, [0, 0, 0], h, seed + k, f);
    const muster = b.fertig();
    const teil = orte.filter((_, i) => i % 2 === k);
    if (!teil.length) continue;
    muster.children.forEach((m) => {
      const q = m as THREE.Mesh<Geo, THREE.Material>;
      g.add(
        streu(q.geometry, q.material, teil, {
          seed: seed + k,
          mass: [0.65, 1.2],
          neigung: 0.04,
          schatten: true,
        }),
      );
    });
  }
  return g;
}

/* ----------------------------------------------------------- Himmelskörper */
/** Sternenhimmel; `dichte` 0…1 */
export function sterne(R: number, n: number, seed = 8): THREE.Points {
  const z = zufall(seed);
  const p: number[] = [],
    s: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = z() * Math.PI * 2,
      y = z() ** 0.9 * 1.25 - 0.27,
      r = Math.sqrt(Math.max(0, 1 - y * y));
    p.push(Math.cos(a) * r * R, y * R, Math.sin(a) * r * R);
    s.push(z() ** 6 * 2.6 + 0.9);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uZeit, uAn: { value: 1 }, uPx: { value: 1 } },
    vertexShader: `attribute float aS; uniform float uZeit,uPx; varying float vA; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vA=clamp(aS*.5,.25,1.)*(.8+.2*sin(uZeit*2.+position.x)) * smoothstep(-.27,-.1,normalize(position).y); gl_PointSize=aS*uPx; }`,
    fragmentShader: `varying float vA; uniform float uAn; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.93,.95,1.),smoothstep(.5,.15,d)*vA*uAn); }`,
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  return o;
}

/** Rauch- oder Dampffahne aus weichen Punkten */
export function rauch(
  opt: {
    h?: number;
    r?: number;
    n?: number;
    farbe?: string;
    deck?: number;
    tempo?: number;
    wind?: number;
    seed?: number;
  } = {},
): THREE.Points {
  const { h = 3, r = 0.3, n = 46, farbe = '#a7a49e', deck = 0.3, tempo = 0.12, wind = 0.5, seed = 2 } = opt;
  const z = zufall(seed);
  const p: number[] = [],
    a: number[] = [];
  for (let i = 0; i < n; i++) {
    p.push((z() - 0.5) * r, 0, (z() - 0.5) * r);
    a.push(i / n, z());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uZeit,
      uF: { value: new THREE.Color(farbe) },
      uW: { value: new THREE.Vector4(h, r, deck, tempo) },
      uWind: { value: wind },
      uB: { value: 900 },
    },
    vertexShader: `attribute vec2 aP; uniform float uZeit,uWind,uB; uniform vec4 uW; varying float vA;
      void main(){ float t=fract(aP.x+uZeit*uW.w); vec3 q=position*(1.+t*3.); q.y+=t*uW.x; q.x+=uWind*t*t*uW.x*.6+sin(uZeit*.8+aP.y*9.+t*5.)*uW.y*t; q.z+=cos(uZeit*.6+aP.y*7.+t*4.)*uW.y*t;
      vec4 mv=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; float s=length(modelMatrix[0].xyz); gl_PointSize=uB*uW.y*s*(1.2+t*5.)/-mv.z; vA=uW.z*smoothstep(0.,.12,t)*pow(1.-t,1.4); }`,
    fragmentShader: `uniform vec3 uF; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uF,vA*exp(-d*d*3.2)*smoothstep(1.,.7,d)); 
      #include <colorspace_fragment>
    }`,
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = 6;
  o.userData.unberuecksichtigt = true;
  return o;
}

/** Pfosten, Zäune, Seile: gerade Verbindung zweier Punkte */
export function stab(a: V3, c: V3, r: number, seg = 7): Geo {
  const A = new THREE.Vector3(...a),
    C = new THREE.Vector3(...c);
  const l = A.distanceTo(C);
  const g = zyl(r, r, l, seg, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    C.clone().sub(A).normalize(),
  );
  g.applyQuaternion(q);
  const m = A.add(C).multiplyScalar(0.5);
  return g.translate(m.x, m.y, m.z);
}
export { GRAD };
