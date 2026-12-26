import * as THREE from 'three';
import { zufall, zwischen } from '../core/zufall.ts';
import { Bau, kugel, polar, rohr, unruhe, zusatz, type V3 } from './kit.ts';
import { stoff, uZeit } from './stoff.ts';

/** Feuer, Rauch, Steine und Pflanzen für Exponate und Dioramen */

const flammenStoff = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
  uniforms: { uZeit, uPhase: { value: 0 } },
  vertexShader: /* glsl */ `
    uniform float uZeit; attribute float aPhase; varying float vT; varying vec3 vN; varying vec3 vV; varying float vF;
    float w(float x){ return sin(x)+.5*sin(x*2.3+1.)+.25*sin(x*5.1+2.); }
    void main(){
      vec3 p=position; float t=uv.y; vT=t; vF=.75+.25*sin(uZeit*9.+aPhase*5.);
      float s=t*t*.32; p.x+=w(uZeit*3.1+aPhase-t*3.4)*s*.42; p.z+=w(uZeit*2.7+aPhase*1.7-t*3.1+2.)*s*.42; p.y*=.9+.16*w(uZeit*4.+aPhase*3.)*t;
      vec4 mv=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader: /* glsl */ `
    varying float vT; varying vec3 vN; varying vec3 vV; varying float vF;
    void main(){
      float f=pow(abs(dot(normalize(vN),normalize(vV))),1.7);
      float hell=f*(1.-smoothstep(.25,1.,vT))*vF;
      vec3 c=mix(vec3(.85,.16,.015),vec3(1.,.62,.16),smoothstep(.12,.62,hell)); c=mix(c,vec3(1.,.93,.7),smoothstep(.55,1.,hell));
      c=mix(c,vec3(.12,.2,.8),(1.-smoothstep(0.,.1,vT))*.35);
      gl_FragColor=vec4(c*hell*1.25,hell);
      #include <colorspace_fragment>
    }`,
});

/** Flammengruppe der Höhe h über einer Fläche mit Radius r */
export function flamme(h = 1, r = 0.4, n = 5, seed = 3): THREE.Mesh {
  const z = zufall(seed);
  const pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    ph: number[] = [],
    idx: number[] = [];
  const RING = 14,
    HOCH = 12;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2,
      ab = k === 0 ? 0 : r * zwischen(z, 0.35, 0.72);
    const hh = h * (k === 0 ? 1 : zwischen(z, 0.5, 0.82)),
      rr = r * (k === 0 ? 0.72 : zwischen(z, 0.36, 0.5));
    const ox = Math.cos(a) * ab,
      oz = Math.sin(a) * ab,
      p = z() * 12,
      start = pos.length / 3;
    for (let i = 0; i <= HOCH; i++) {
      const t = i / HOCH;
      const q = rr * Math.pow(Math.sin(Math.PI * Math.min(1, 0.18 + 0.82 * Math.pow(t, 0.62))), 0.85);
      for (let j = 0; j <= RING; j++) {
        const w = (j / RING) * Math.PI * 2;
        pos.push(ox + q * Math.cos(w), t * hh, oz + q * Math.sin(w));
        nor.push(Math.cos(w), 0.15, Math.sin(w));
        uv.push(j / RING, t);
        ph.push(p);
      }
    }
    for (let i = 0; i < HOCH; i++)
      for (let j = 0; j < RING; j++) {
        const b = start + i * (RING + 1) + j,
          c = b + RING + 1;
        idx.push(b, c, b + 1, b + 1, c, c + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, flammenStoff);
  m.renderOrder = 5;
  m.userData.unberuecksichtigt = true;
  return m;
}

export const glut = (staerke = 2.6): THREE.Material => stoff('glut', { p: [1, staerke, 0, 0] });

/** Kleiner Feldstein */
export function feldstein(r: number, seed: number, flach = 0.7) {
  const z = zufall(seed);
  return unruhe(
    kugel(r, [zwischen(z, 0.85, 1.15), flach * zwischen(z, 0.85, 1.1), zwischen(z, 0.8, 1.05)], 18),
    r * 0.16,
    1.6 / r,
    seed,
  );
}

/** Feuerstelle mit Steinkranz, Glutbett und Scheiten. Durchmesser etwa 2·R. */
export function feuerstelle(
  b: Bau,
  R = 1,
  opt: { steine?: number; flammen?: number; stein?: THREE.Material; pos?: V3; licht?: number } = {},
): THREE.PointLight | null {
  const { steine = 11, flammen = 1.25, pos = [0, 0, 0] } = opt;
  const st = opt.stein ?? stoff('stein', { farbe: '#77736b', farbe2: '#5c5852' });
  for (let i = 0; i < steine; i++) {
    const [x, , zz] = polar(R, (i / steine) * 360 + Math.sin(i * 9) * 6);
    b.nimm(
      zusatz(feldstein(R * 0.25, i + 3, 0.72), 0),
      st,
      [pos[0] + x, pos[1] + R * 0.12, pos[2] + zz],
      [0, i * 47, 0],
    );
  }
  b.nimm(
    unruhe(kugel(R * 0.82, [1, 0.16, 1], 30), R * 0.05, 5 / R, 4),
    stoff('glut', { p: [0.75, 2.8, 0, 0], skala: 1.6 / R }),
    pos,
  );
  for (let i = 0; i < 5; i++) {
    const w = i * 72 + 14;
    const [x, , zz] = polar(R * 0.62, w);
    b.nimm(
      zusatz(
        rohr(
          [
            [x, R * 0.1, zz],
            [x * 0.35, R * 0.26, zz * 0.35],
            [-x * 0.14, R * 0.44, -zz * 0.14],
          ],
          (t) => R * (0.105 - 0.02 * t),
          { seg: 10 },
        ),
        (_, y) => (y > R * 0.24 ? 0.5 : -0.2),
      ),
      stoff('glut', { p: [0.32, 2.6, 0, 0], farbe: '#3a2a20', skala: 1.8 / R }),
      pos,
    );
  }
  if (flammen <= 0) return null;
  b.dazu(flamme(R * flammen, R * 0.5, 6, 7), [pos[0], pos[1] + R * 0.14, pos[2]]);
  const l = new THREE.PointLight('#ff8a3a', opt.licht ?? 3.4, 0, 1.7);
  b.dazu(l, [pos[0], pos[1] + R * 0.6, pos[2]]);
  return l;
}
