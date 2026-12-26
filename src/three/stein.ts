import * as THREE from 'three';
import { verschweisse, type V3 } from './kit.ts';
import { zufall, zwischen, type Zufall } from '../core/zufall.ts';

/**
 * Geschlagener Stein als sternförmiger Körper. Um den Ursprung liegen Kugeln: gewölbte
 * Außenflächen (der Körper liegt innerhalb) und Schlagnarben (der Körper liegt außerhalb der
 * Kugel, zurück bleibt eine hohle Fläche). In jede Richtung zählt die nächste Fläche.
 *
 * Das Netz trägt nur die Umrisse. Welche Narbe an einem Bildpunkt liegt, rechnet der Shader
 * exakt nach; Grate bleiben so in jeder Vergrößerung scharf.
 */
export interface Flaeche {
  c: THREE.Vector3;
  R: number;
  /** Schlagpunkt, von dem die Wellenringe ausgehen */
  punkt: THREE.Vector3;
  narbe: boolean;
  /** gewölbte Fläche ohne Rinde, also bereits bearbeitet */
  blank?: boolean;
  /** nur bei flachen Körpern: Vorder- oder Rückseite */
  seite?: 1 | -1;
}

export const MAX_FLAECHEN = 96;

export class Steinkoerper {
  readonly flaechen: Flaeche[] = [];
  readonly wulst: number;
  readonly phase: number;

  constructor(wulst = 0, phase = 0) {
    this.wulst = wulst;
    this.phase = phase;
  }

  gewoelbt(c: V3, R: number, blank = false): this {
    this.flaechen.push({ c: new THREE.Vector3(...c), R, punkt: new THREE.Vector3(), narbe: false, blank });
    return this;
  }
  narbe(c: THREE.Vector3, R: number, punkt: THREE.Vector3): Flaeche {
    const f = { c, R, punkt, narbe: true };
    this.flaechen.push(f);
    return f;
  }

  /** Unebenheit der Rinde; dieselbe Formel steht im Shader */
  rinde(d: THREE.Vector3): number {
    const p = this.phase;
    return (
      1 +
      (this.wulst *
        (Math.sin(3.1 * d.x + 1.7 * d.y + p) +
          Math.sin(2.3 * d.y - 2.9 * d.z + p * 1.7) +
          0.5 * Math.sin(5.3 * d.z + 4.1 * d.x + p * 0.6))) /
        2.5
    );
  }

  /** Abstand der Oberfläche in Richtung d (normiert) unter den ersten `bis` Flächen */
  abstand(d: THREE.Vector3, bis = this.flaechen.length): { t: number; i: number } {
    let t = Infinity;
    let i = -1;
    for (let k = 0; k < bis; k++) {
      const f = this.flaechen[k]!;
      const b = d.dot(f.c);
      const disc = b * b - f.c.lengthSq() + f.R * f.R;
      if (disc < 0) continue;
      let x: number;
      if (f.narbe) {
        if (b <= 0) continue;
        x = b - Math.sqrt(disc);
        if (x < 0) continue;
      } else x = (b + Math.sqrt(disc)) * this.rinde(d);
      if (x < t) {
        t = x;
        i = k;
      }
    }
    return { t, i };
  }

  /** Volumen in Kubikeinheiten durch Abtasten der Richtungen */
  volumen(bis = this.flaechen.length, n = 2400): number {
    let v = 0;
    for (const d of richtungen(n)) v += this.abstand(d, bis).t ** 3;
    return (v / n) * ((4 * Math.PI) / 3);
  }

  normale(p: THREE.Vector3, i: number, ziel = new THREE.Vector3()): THREE.Vector3 {
    const f = this.flaechen[i]!;
    return f.narbe ? ziel.copy(f.c).sub(p).normalize() : ziel.copy(p).sub(f.c).normalize();
  }
}

/**
 * Flacher, beidseitig bearbeiteter Körper (Faustkeil, Blattspitze, Beil). Vom Mittelpunkt aus
 * gesehen lägen seine Narben im Streiflicht, deshalb wird er als Paar von Höhenfeldern über der
 * Umrissebene z = 0 beschrieben: Jede Seite ist die tiefste ihrer Flächen.
 */
export class Flachkoerper {
  readonly flaechen: Flaeche[] = [];
  /** Kreisbögen, deren gemeinsame Fläche den Umriss ergibt; `unten` gilt nur unterhalb der Mitte */
  readonly umriss: { c: THREE.Vector2; R: number; unten?: boolean }[] = [];
  /** Trägt der Rohling noch Rinde? */
  readonly rinde: boolean;
  constructor(rinde = false) {
    this.rinde = rinde;
  }

  /** Höhe der Seite über der Mittelebene an der Stelle (x, y); `i` ist die Fläche */
  hoehe(x: number, y: number, seite: 1 | -1, bis = this.flaechen.length): { z: number; i: number } {
    let z = Infinity,
      i = -1;
    for (let k = 0; k < bis; k++) {
      const f = this.flaechen[k]!;
      if (f.seite !== seite) continue;
      const h = flaechenhoehe(f, x, y);
      if (h < z) {
        z = h;
        i = k;
      }
    }
    return { z, i };
  }
  dicke(x: number, y: number, bis?: number): number {
    return this.hoehe(x, y, 1, bis).z + this.hoehe(x, y, -1, bis).z;
  }
  /** Rohlingsumriss in Richtung (cx, sy) */
  private aussen(cx: number, sy: number): number {
    let r = Infinity;
    for (const u of this.umriss) {
      if (u.unten && sy > 0) continue;
      const b = cx * u.c.x + sy * u.c.y;
      r = Math.min(r, b + Math.sqrt(Math.max(0, b * b - u.c.lengthSq() + u.R * u.R)));
    }
    return r;
  }
  /** Tatsächlicher Rand: äußerste Stelle, an der noch Stein vorhanden ist */
  rand(w: number, bis?: number): number {
    const cx = Math.cos(w),
      sy = Math.sin(w);
    let a = this.aussen(cx, sy);
    if (this.dicke(cx * a, sy * a, bis) > 0) return a;
    let i = a;
    while (i > 0.02 && this.dicke(cx * i, sy * i, bis) <= 0) {
      a = i;
      i -= 0.015;
    }
    for (let n = 0; n < 9; n++) {
      const m = (a + i) / 2;
      if (this.dicke(cx * m, sy * m, bis) > 0) i = m;
      else a = m;
    }
    return i;
  }
  /** Querschnittsfläche mal mittlere Dicke, durch Abtasten */
  volumen(bis?: number, n = 60): number {
    let v = 0;
    for (let i = 0; i < n; i++) {
      const w = ((i + 0.5) / n) * Math.PI * 2,
        r = this.rand(w, bis);
      for (let j = 0; j < 12; j++) {
        const q = ((j + 0.5) / 12) * r;
        v +=
          Math.max(0, this.dicke(Math.cos(w) * q, Math.sin(w) * q, bis)) * q * (r / 12) * ((Math.PI * 2) / n);
      }
    }
    return v;
  }
}

function flaechenhoehe(f: Flaeche, x: number, y: number): number {
  const g = f.R * f.R - (x - f.c.x) ** 2 - (y - f.c.y) ** 2;
  if (g < 0) return f.narbe ? Infinity : -Infinity;
  const w = Math.sqrt(g);
  return f.seite! * f.c.z + (f.narbe ? -w : w);
}
type Koerper = Steinkoerper | Flachkoerper;

/** Gleichmäßig verteilte Richtungen (Fibonacci) */
export function richtungen(n: number): THREE.Vector3[] {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963229728653;
    return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));
  });
}

export interface Steinfarbe {
  /** Inneres des Steins, dunkel und hell */
  kern: string;
  kern2: string;
  rinde: string;
  rinde2: string;
  rau: number;
  /** Deutlichkeit der Wellenringe */
  wellen: number;
}
export const STEINE = {
  feuerstein: { kern: '#3a3c3f', kern2: '#6d6a64', rinde: '#dcd8cc', rinde2: '#b9b09c', rau: 0.3, wellen: 1 },
  grau: { kern: '#6b6c6c', kern2: '#a09a8d', rinde: '#dfdbcf', rinde2: '#beb5a1', rau: 0.3, wellen: 1.15 },
  patina: { kern: '#94794f', kern2: '#c4aa77', rinde: '#ddd2b6', rinde2: '#b9a67d', rau: 0.42, wellen: 0.9 },
  honig: { kern: '#8a5a2c', kern2: '#c79a58', rinde: '#e0d6bd', rinde2: '#c3ae82', rau: 0.28, wellen: 1 },
  basalt: { kern: '#4d5053', kern2: '#6a6b69', rinde: '#776a5b', rinde2: '#5b5147', rau: 0.72, wellen: 0.35 },
  phonolith: {
    kern: '#5b6262',
    kern2: '#777a74',
    rinde: '#877764',
    rinde2: '#665949',
    rau: 0.7,
    wellen: 0.35,
  },
  quarzit: { kern: '#a98f7c', kern2: '#cbb8a4', rinde: '#8f6a4d', rinde2: '#73533c', rau: 0.55, wellen: 0.4 },
  obsidian: {
    kern: '#101113',
    kern2: '#2a2b2e',
    rinde: '#4a4540',
    rinde2: '#35312d',
    rau: 0.08,
    wellen: 1.3,
  },
  gruenstein: {
    kern: '#4c6153',
    kern2: '#6c8270',
    rinde: '#5d6f60',
    rinde2: '#45554a',
    rau: 0.34,
    wellen: 0,
  },
} satisfies Record<string, Steinfarbe>;

function steinStoff(
  k: Koerper,
  farbe: Steinfarbe,
  opt: { bis?: number; innen?: number },
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: farbe.kern,
    roughness: farbe.rau,
    side: opt.innen === undefined ? THREE.FrontSide : THREE.DoubleSide,
  });
  const S = Array.from({ length: MAX_FLAECHEN }, () => new THREE.Vector4());
  const I = Array.from({ length: MAX_FLAECHEN }, () => new THREE.Vector4());
  const u = {
    uS: { value: S },
    uI: { value: I },
    uAnz: { value: 0 },
    uInnen: { value: opt.innen ?? -1 },
    uW: { value: k instanceof Steinkoerper ? new THREE.Vector2(k.wulst, k.phase) : new THREE.Vector2(0, 0) },
    uRinde: { value: k instanceof Flachkoerper && k.rinde ? 1 : 0 },
    uKern2: { value: new THREE.Color(farbe.kern2) },
    uR1: { value: new THREE.Color(farbe.rinde) },
    uR2: { value: new THREE.Color(farbe.rinde2) },
    uWellen: { value: farbe.wellen },
  };
  m.userData.u = u;
  const nm = (m.userData.nm = { value: new THREE.Matrix3() });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aSeite; attribute float aHaelfte; varying vec3 vP; varying float vSeite; varying float vHaelfte;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvP = position; vSeite = aSeite; vHaelfte = aHaelfte;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vP; varying float vSeite; varying float vHaelfte; uniform float uRinde;
        uniform vec4 uS[${MAX_FLAECHEN}]; uniform vec4 uI[${MAX_FLAECHEN}]; uniform int uAnz; uniform int uInnen; uniform vec2 uW;
        uniform vec3 uKern2, uR1, uR2; uniform float uWellen; uniform mat3 normalMatrix;
        float h31(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
        float n3(vec3 p){ vec3 w=fwidth(p); float fw=max(w.x,max(w.y,w.z)); vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          float v=mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
          return mix(v,.5,smoothstep(.35,1.1,fw)); }
        float rinde(vec3 d){ return 1.+uW.x*(sin(3.1*d.x+1.7*d.y+uW.y)+sin(2.3*d.y-2.9*d.z+uW.y*1.7)+.5*sin(5.3*d.z+4.1*d.x+uW.y*.6))/2.5; }
        float kugel(vec4 s, vec3 d){ float b=dot(d,s.xyz); float q=b*b-dot(s.xyz,s.xyz)+s.w*s.w;
          if(q<0.) return 1e9;
          if(s.w>0.) return (b+sqrt(q))*rinde(d);
          if(b<=0.) return 1e9; float t=b-sqrt(q); return t<0.?1e9:t; }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        {
          vec3 d=normalize(vP); int a=0; float t=1e9, t2=1e9;
          bool innen = vSeite>.5 && uInnen>=0;
          #ifdef FLACH
          float sd=vHaelfte<0.?-1.:1.;
          if(innen) a=uInnen;
          else for(int i=0;i<${MAX_FLAECHEN};i++){ if(i>=uAnz) break; if(uI[i].w*sd<0.) continue; vec4 s=uS[i]; vec2 q=vP.xy-s.xy; float g=s.w*s.w-dot(q,q); if(g<0.) continue;
            float x=sd*s.z+(s.w>0.?sqrt(g):-sqrt(g)); if(x<t){t2=t;t=x;a=i;} else if(x<t2) t2=x; }
          vec3 P=innen?vP:vec3(vP.xy,t*sd); bool blank=uRinde<.5;
          #else
          if(innen){ a=uInnen; t=length(vP); }
          else for(int i=0;i<${MAX_FLAECHEN};i++){ if(i>=uAnz) break; float x=kugel(uS[i],d); if(x<t){t2=t;t=x;a=i;} else if(x<t2) t2=x; }
          vec3 P=d*t; bool blank=uI[a].w>.5;
          #endif
          vec4 s=uS[a]; vec3 n; vec3 c=diffuseColor.rgb; float r=roughnessFactor;
          float kn=n3(P*2.6+3.)*.6+n3(P*7.)*.3+n3(P*21.)*.1;
          float grat=1.-smoothstep(0.,.016,t2-t);
          if(s.w>0.){
            #ifdef FLACH
            n=normalize(P-s.xyz);
            #else
            vec3 u=normalize(abs(d.y)<.9?cross(d,vec3(0,1,0)):cross(d,vec3(1,0,0))), v=cross(d,u); float e=.012;
            vec3 du=normalize(d+u*e), dv=normalize(d+v*e);
            n=normalize(cross(du*kugel(s,du)-P, dv*kugel(s,dv)-P)); if(dot(n,d)<0.) n=-n;
            #endif
            float k1=n3(P*34.), k2=n3(P*11.);
            n=normalize(n+(vec3(n3(P*26.+1.),n3(P*26.+9.),n3(P*26.+17.))-.5)*(blank?.12:.24));
            if(blank){ c=mix(c,uKern2,smoothstep(.38,.74,kn)*.85); }
            else { c=mix(uR1,uR2,smoothstep(.35,.7,k2*.7+kn*.4)); c*=.9+.16*k1; r=.95; }
            c=mix(c,diffuseColor.rgb*.8+.1,grat*.4);
          } else {
            n=normalize(s.xyz-P);
            vec3 q=P-uI[a].xyz; float w=length(q); vec3 z=q-n*dot(q,n); z/=max(length(z),1e-4);
            float gr=abs(s.w); float f=62./max(.35,gr);
            float ringe=cos(w*f+n3(P*5.)*2.2)*(.35+.65*n3(P*3.))*smoothstep(.02,.2,w);
            n=normalize(n+z*(ringe*.055*uWellen+.26*(1.-smoothstep(.02,.16,w))));
            vec3 quer=cross(n,z); float fa=n3(vec3(dot(normalize(q),quer)*26.,w*2.,float(a)))-.5;
            n=normalize(n+quer*fa*.1*uWellen+(vec3(n3(P*46.),n3(P*46.+5.),n3(P*46.+11.))-.5)*.14*(1.2-uWellen*.7));
            c=mix(c,uKern2,smoothstep(.38,.74,kn)*.85); c=mix(c,uKern2*1.25,grat*.42); c*=.9+.16*h31(vec3(float(a),1.,2.));
          }
          if(innen) n=-n;
          normal=normalize(normalMatrix*n);
          if(!innen && dot(normal,normalize(vViewPosition))<0.) normal=normalize(normal+normalize(vViewPosition)*(.02-dot(normal,normalize(vViewPosition))));
          diffuseColor.rgb=c; roughnessFactor=clamp(r+(kn-.5)*.16,.04,1.);
        }`,
      )
      .replace('uniform mat3 normalMatrix;', 'uniform mat3 uNM;')
      .replace('normalize(normalMatrix*n)', 'normalize(uNM*n)');
    sh.uniforms.uNM = nm;
  };
  if (k instanceof Flachkoerper) m.defines = { ...m.defines, FLACH: '' };
  m.customProgramCacheKey = () => (k instanceof Flachkoerper ? 'geschlagen:flach' : 'geschlagen');
  setzeFlaechen(m, k, opt.bis);
  return m;
}

function setzeFlaechen(m: THREE.MeshStandardMaterial, k: Koerper, bis = k.flaechen.length): void {
  const u = m.userData.u as {
    uS: { value: THREE.Vector4[] };
    uI: { value: THREE.Vector4[] };
    uAnz: { value: number };
  };
  u.uAnz.value = Math.min(bis, MAX_FLAECHEN);
  k.flaechen.slice(0, MAX_FLAECHEN).forEach((f, i) => {
    u.uS.value[i]!.set(f.c.x, f.c.y, f.c.z, f.narbe ? -f.R : f.R);
    u.uI.value[i]!.set(f.punkt.x, f.punkt.y, f.punkt.z, f.seite ?? (f.blank ? 1 : 0));
  });
}

interface Gitter {
  d: THREE.Vector3[];
  idx: Uint32Array;
}
const gitter = new Map<number, Gitter>();
/** Gleichmäßiges Richtungsnetz */
function kugelgitter(detail: number): Gitter {
  let g = gitter.get(detail);
  if (g) return g;
  const roh = new THREE.IcosahedronGeometry(1, detail);
  roh.deleteAttribute('uv');
  roh.deleteAttribute('normal');
  const v = verschweisse(roh);
  const p = v.getAttribute('position');
  g = {
    d: Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i).normalize()),
    idx: Uint32Array.from(v.index!.array),
  };
  gitter.set(detail, g);
  return g;
}

/** Polares Netz über dem Umriss flacher Körper; die äußerste Reihe liegt genau auf dem Rand */
function randgitter(
  k: Flachkoerper,
  detail: number,
  bis?: number,
): { p: THREE.Vector2[]; idx: number[]; seg: number; ringe: number } {
  const seg = detail * 5,
    ringe = Math.round(detail * 0.8);
  const p: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  const idx: number[] = [];
  const r = Array.from({ length: seg }, (_, j) => k.rand((j / seg) * Math.PI * 2, bis));
  for (let i = 1; i <= ringe; i++) {
    const q = 1 - (1 - i / ringe) ** 1.7;
    for (let j = 0; j < seg; j++) {
      const w = (j / seg) * Math.PI * 2;
      p.push(new THREE.Vector2(Math.cos(w) * r[j]! * q, Math.sin(w) * r[j]! * q));
    }
  }
  for (let j = 0; j < seg; j++) {
    const n = (j + 1) % seg;
    idx.push(0, 1 + j, 1 + n);
    for (let i = 0; i < ringe - 1; i++) {
      const u = 1 + i * seg,
        o = u + seg;
      idx.push(u + j, o + j, u + n, u + n, o + j, o + n);
    }
  }
  return { p, idx, seg, ringe };
}

function anpassen(mesh: THREE.Mesh, m: THREE.MeshStandardMaterial): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const mv = new THREE.Matrix4();
  mesh.onBeforeRender = (_r, _s, kamera) => {
    // Die Normalen entstehen im Objektraum des Fragments und brauchen dort die Drehung in den Blickraum
    (m.userData.nm as { value: THREE.Matrix3 } | undefined)?.value.getNormalMatrix(
      mv.multiplyMatrices(kamera.matrixWorldInverse, mesh.matrixWorld),
    );
  };
  return mesh;
}

/** Netz des Körpers unter den ersten `bis` Flächen */
export function steinNetz(k: Koerper, farbe: Steinfarbe, detail = 42, bis?: number): THREE.Mesh {
  const m = steinStoff(k, farbe, { bis });
  const mesh = new THREE.Mesh(koerperGeo(k, detail, bis), m);
  return anpassen(mesh, m);
}
function flachGeo(k: Flachkoerper, detail: number, bis?: number): THREE.BufferGeometry {
  const { p, idx, seg, ringe } = randgitter(k, detail, bis);
  const n = p.length;
  const pos: number[] = [],
    haelfte: number[] = [],
    ix: number[] = [];
  for (const s of [1, -1] as const)
    for (let i = 0; i < n; i++) {
      const q = p[i]!;
      pos.push(q.x, q.y, s * k.hoehe(q.x, q.y, s, bis).z);
      haelfte.push(s);
    }
  for (let i = 0; i < idx.length; i += 3) {
    ix.push(idx[i]!, idx[i + 1]!, idx[i + 2]!);
    ix.push(n + idx[i]!, n + idx[i + 2]!, n + idx[i + 1]!);
  }
  // Schmale Randfläche, wo Vorder- und Rückseite nicht zusammenlaufen
  const r0 = 1 + (ringe - 1) * seg;
  for (let j = 0; j < seg; j++) {
    const a = r0 + j,
      b = r0 + ((j + 1) % seg);
    ix.push(a, n + a, b, b, n + a, n + b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aHaelfte', new THREE.Float32BufferAttribute(haelfte, 1));
  g.setAttribute('aSeite', new THREE.Float32BufferAttribute(new Float32Array(haelfte.length), 1));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function koerperGeo(k: Koerper, detail: number, bis?: number): THREE.BufferGeometry {
  if (k instanceof Flachkoerper) return flachGeo(k, detail, bis);
  const { d, idx } = kugelgitter(detail);
  const pos = new Float32Array(d.length * 3);
  d.forEach((v, i) => {
    const { t } = k.abstand(v, bis);
    pos.set([v.x * t, v.y * t, v.z * t], i * 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeite', new THREE.BufferAttribute(new Float32Array(d.length), 1));
  g.setAttribute('aHaelfte', new THREE.BufferAttribute(new Float32Array(d.length), 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}

/** Aktualisiert ein vorhandenes Netz nach neuen Narben. */
export function steinErneuern(mesh: THREE.Mesh, k: Koerper, detail = 42): void {
  mesh.geometry.dispose();
  mesh.geometry = koerperGeo(k, detail);
  setzeFlaechen(mesh.material as THREE.MeshStandardMaterial, k);
}

/**
 * Parameterraum eines Körpers: Richtungen (rund) oder Umrisspunkte (flach). `aussen` und
 * `innen` liefern die alte und die neue Oberfläche, `dicke` den Abstand dazwischen.
 */
interface Raum {
  p: THREE.Vector3[];
  idx: ArrayLike<number>;
  dicke(q: THREE.Vector3): number;
  aussen(q: THREE.Vector3): THREE.Vector3;
  innen(q: THREE.Vector3): THREE.Vector3;
  mitte(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3;
  haelfte: number;
}

function raum(k: Koerper, i: number, detail: number): Raum {
  const s = k.flaechen[i]!;
  if (k instanceof Flachkoerper) {
    const sd = s.seite!;
    const { p, idx } = randgitter(k, detail, i);
    const gespiegelt = sd > 0 ? idx : idx.map((_, n) => idx[n - (n % 3) + [0, 2, 1][n % 3]!]!);
    const alt = (q: THREE.Vector3): number => k.hoehe(q.x, q.y, sd, i).z;
    const neu = (q: THREE.Vector3): number =>
      Math.max(flaechenhoehe(s, q.x, q.y), -k.hoehe(q.x, q.y, -sd as 1 | -1, i).z);
    return {
      p: p.map((q) => new THREE.Vector3(q.x, q.y, 0)),
      idx: gespiegelt,
      dicke: (q) => alt(q) - Math.min(flaechenhoehe(s, q.x, q.y), 9),
      aussen: (q) => new THREE.Vector3(q.x, q.y, sd * alt(q)),
      innen: (q) => new THREE.Vector3(q.x, q.y, sd * Math.min(alt(q), neu(q))),
      mitte: (a, b) => a.clone().add(b).multiplyScalar(0.5),
      haelfte: sd,
    };
  }
  const { d, idx } = kugelgitter(detail);
  const eintritt = (v: THREE.Vector3): number => {
    const b = v.dot(s.c);
    const disc = b * b - s.c.lengthSq() + s.R * s.R;
    return b <= 0 ? 99 : disc < 0 ? k.abstand(v, i).t + 0.02 + Math.sqrt(-disc) : b - Math.sqrt(disc);
  };
  return {
    p: d,
    idx,
    dicke: (q) => k.abstand(q, i).t - eintritt(q),
    aussen: (q) => q.clone().multiplyScalar(k.abstand(q, i).t),
    innen: (q) => q.clone().multiplyScalar(Math.min(k.abstand(q, i).t, eintritt(q))),
    mitte: (a, b) => a.clone().add(b).normalize(),
    haelfte: 0,
  };
}

/** Der Abschlag, den Fläche `i` vom Körper gelöst hat: außen die alte Oberfläche, innen die neue Narbe */
export function abschlagNetz(k: Koerper, i: number, farbe: Steinfarbe, detail = 42): THREE.Mesh | null {
  const R = raum(k, i, detail);
  const f = R.p.map(R.dicke);
  const pos: number[] = [],
    seite: number[] = [],
    ix: number[] = [];
  const neu = new Map<string, number>();
  const ecke = (key: string, v: THREE.Vector3, innen: 0 | 1): number => {
    let n = neu.get(key);
    if (n === undefined) {
      n = pos.length / 3;
      pos.push(v.x, v.y, v.z);
      seite.push(innen);
      neu.set(key, n);
    }
    return n;
  };
  // Dreiecke am Rand werden exakt an der Bruchkante beschnitten
  const grenze = (a: number, b: number): THREE.Vector3 => {
    let [p, q] = f[a]! > 0 ? [R.p[a]!, R.p[b]!] : [R.p[b]!, R.p[a]!];
    for (let n = 0; n < 9; n++) {
      const m = R.mitte(p, q);
      if (R.dicke(m) > 0) p = m;
      else q = m;
    }
    return p;
  };
  for (let q = 0; q < R.idx.length; q += 3) {
    const t = [R.idx[q]!, R.idx[q + 1]!, R.idx[q + 2]!];
    if (t.every((j) => f[j]! <= 0)) continue;
    const v: { key: string; a: THREE.Vector3; n: THREE.Vector3 }[] = [];
    for (let e = 0; e < 3; e++) {
      const a = t[e]!,
        b = t[(e + 1) % 3]!;
      if (f[a]! > 0) v.push({ key: `${a}`, a: R.aussen(R.p[a]!), n: R.innen(R.p[a]!) });
      if (f[a]! > 0 !== f[b]! > 0) {
        const g = R.aussen(grenze(a, b));
        v.push({ key: a < b ? `${a}-${b}` : `${b}-${a}`, a: g, n: g });
      }
    }
    for (let e = 1; e < v.length - 1; e++) {
      const [A, B, C] = [v[0]!, v[e]!, v[e + 1]!];
      ix.push(ecke('a' + A.key, A.a, 0), ecke('a' + B.key, B.a, 0), ecke('a' + C.key, C.a, 0));
      ix.push(ecke('i' + A.key, A.n, 1), ecke('i' + C.key, C.n, 1), ecke('i' + B.key, B.n, 1));
    }
  }
  if (!ix.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSeite', new THREE.Float32BufferAttribute(seite, 1));
  g.setAttribute(
    'aHaelfte',
    new THREE.Float32BufferAttribute(new Float32Array(seite.length).fill(R.haelfte), 1),
  );
  g.setIndex(ix);
  g.computeVertexNormals();
  const m = steinStoff(k, farbe, { bis: i, innen: i });
  return anpassen(new THREE.Mesh(g, m), m);
}

/* ---------- Formen ---------- */

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Rundliches Geröll mit den Halbmessern a, b, c, aus wenigen großen Kugelflächen */
export function geroell(seed: number, a = 1, b = 0.8, c = 0.7): Steinkoerper {
  const z = zufall(seed);
  const k = new Steinkoerper(0.07, z() * 20);
  const flach = (n: THREE.Vector3, abst: number, R: number): void => {
    k.gewoelbt(
      n
        .clone()
        .multiplyScalar(-(R - abst))
        .toArray(),
      R,
    );
  };
  for (const [x, y, zz] of [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ] as V3[]) {
    const n = V(
      x + zwischen(z, -0.2, 0.2),
      y + zwischen(z, -0.2, 0.2),
      zz + zwischen(z, -0.2, 0.2),
    ).normalize();
    const abst = Math.abs(n.x) * a + Math.abs(n.y) * b + Math.abs(n.z) * c;
    flach(n, abst * zwischen(z, 0.88, 1), Math.max(a, b, c) * zwischen(z, 1.25, 1.7));
  }
  return k;
}

/** Narbe, deren tiefster Punkt an der Oberfläche in Richtung d liegt */
export function kerbe(
  k: Steinkoerper,
  d: THREE.Vector3,
  tiefe: number,
  R: number,
  neigung?: THREE.Vector3,
  punkt?: THREE.Vector3,
): Flaeche {
  const e = d.clone().normalize();
  const { t, i } = k.abstand(e);
  const p = e.clone().multiplyScalar(t);
  const n = k.normale(p, i);
  if (neigung) n.add(neigung).normalize();
  const m = p.clone().addScaledVector(n, -tiefe);
  return k.narbe(m.clone().addScaledVector(n, R), R, punkt ?? p.clone());
}

/** Kugel durch `e` und `c`, die dazwischen um `s` tiefer liegt; `aussen` zeigt vom Stein weg. */
function hohlkugel(
  e: THREE.Vector3,
  c: THREE.Vector3,
  s: number,
  aussen: THREE.Vector3,
): { m: THREE.Vector3; R: number } {
  const sehne = c.clone().sub(e);
  const L = sehne.length();
  sehne.normalize();
  const n = aussen.clone().addScaledVector(sehne, -aussen.dot(sehne)).normalize();
  const R = (L * L * 0.25 + s * s) / (2 * s);
  return {
    m: e
      .clone()
      .add(c)
      .multiplyScalar(0.5)
      .addScaledVector(n, R - s),
    R,
  };
}

/**
 * Abschlag am runden Körper vom Randpunkt `e` bis zum Punkt `c`. Die Narbe wird so weit
 * abgeflacht oder gekippt, dass sie vom Mittelpunkt aus sichtbar bleibt (keine Unterschneidung).
 */
export function abschlag(
  k: Steinkoerper,
  e: THREE.Vector3,
  c: THREE.Vector3,
  s: number,
  aussen: THREE.Vector3,
): Flaeche {
  const n = aussen.clone().normalize();
  let q = hohlkugel(e, c, s, n);
  for (let i = 0; i < 24; i++) {
    const frei = (p: THREE.Vector3): boolean => q.m.clone().sub(p).dot(p) > 0.12 * q.R * p.length();
    if (frei(e) && frei(c)) break;
    if (i < 9) s *= 0.8;
    else n.addScaledVector(e.clone().add(c).normalize(), 0.2).normalize();
    q = hohlkugel(e, c, s, n);
  }
  return k.narbe(q.m, q.R, e.clone());
}

/** Punkt auf der jetzigen Oberfläche in Richtung (x, y, z) */
export function auf(k: Steinkoerper, x: number, y: number, z: number): THREE.Vector3 {
  const d = V(x, y, z).normalize();
  return d.multiplyScalar(k.abstand(d).t);
}

/** Beidseitig geschlagener Körper: Faustkeil, Blattspitze, Beilrohling. Lange Achse y, Spitze oben. */
export function zweiseitig(
  seed: number,
  o: {
    laenge?: number;
    breite?: number;
    dicke?: number;
    bauch?: number;
    basis?: number;
    schlaege?: number;
    retusche?: number;
    rinde?: boolean;
  } = {},
): Flachkoerper {
  const {
    laenge = 1.35,
    breite = 0.68,
    dicke = 0.3,
    bauch = -0.42,
    basis = 0.6,
    schlaege = 9,
    retusche = 22,
  } = o;
  const z = zufall(seed);
  const k = new Flachkoerper(o.rinde);
  // Umriss: zwei Seitenbögen, die sich in der Spitze treffen, dazu eine runde Basis. Über jedem
  // Seitenbogen wölbt sich auf beiden Seiten eine Kugelfläche, die am Rand auf null ausläuft.
  const oben = laenge - bauch;
  for (const s of [1, -1]) {
    const b = breite * zwischen(z, 0.95, 1.05);
    const Rs = (oben * oben + b * b) / (2 * b);
    k.umriss.push({ c: new THREE.Vector2(-s * (Rs - b), bauch), R: Rs });
    const zc = (Rs * Rs - (Rs - b) ** 2 - dicke * dicke) / (2 * dicke);
    for (const seite of [1, -1] as const)
      k.flaechen.push({
        c: V(-s * (Rs - b), bauch, -seite * zc),
        R: Math.hypot(Rs, zc),
        punkt: V(0, 0, 0),
        narbe: false,
        seite,
      });
  }
  k.umriss.push({ c: new THREE.Vector2(0, basis * 1.2 - laenge * 0.74), R: basis * 1.2, unten: true });
  const schlag = (phi: number, seite: 1 | -1, hinein: number, s: number): void => {
    const r = k.rand(phi) * 0.996;
    const e = V(Math.cos(phi) * r, Math.sin(phi) * r, 0);
    const innen = e.clone().lerp(V(0, e.y * 0.8, 0), hinein);
    schlagAuf(k, e, innen.x, innen.y, seite, s, zwischen(z, 0.02, 0.45));
  };
  const runde = (n: number, hin: P, s: P, versatz: number): void => {
    for (let i = 0; i < n; i++)
      for (const seite of [1, -1] as const) {
        const phi =
          ((i + versatz + (seite > 0 ? 0 : 0.5) + zwischen(z, -0.2, 0.2)) / n) * Math.PI * 2 + Math.PI / 2;
        if (o.rinde && Math.sin(phi) < -0.72) continue;
        schlag(phi, seite, zwischen(z, ...hin), zwischen(z, ...s));
      }
  };
  runde(schlaege, [0.95, 1.2], [0.03, 0.055], 0);
  runde(Math.round(schlaege * 1.4), [0.42, 0.62], [0.045, 0.075], 0.3);
  runde(
    Math.min(retusche, Math.floor((MAX_FLAECHEN - k.flaechen.length) / 2)),
    [0.12, 0.22],
    [0.06, 0.1],
    0.1,
  );
  return k;
}

/**
 * Narbe am flachen Körper vom Startpunkt (mit z) bis zur Stelle (x, y) auf `seite`. Die Mulde
 * wird höchstens so tief, dass sie am Start nicht durch die Gegenseite bricht.
 */
export function narbeVon(
  k: Flachkoerper,
  start: THREE.Vector3,
  x: number,
  y: number,
  seite: 1 | -1,
  s: number,
): Flaeche {
  const h = k.hoehe(x, y, seite).z;
  const c = V(x, y, seite * h);
  const L = Math.hypot(start.x - x, start.y - y);
  const steigung = Math.max(0.02, (h - seite * start.z) / Math.max(L, 1e-3));
  const tief = Math.min(s, steigung * 0.2) * start.distanceTo(c);
  const { m, R } = hohlkugel(start, c, tief, V(0, 0, seite));
  return { c: m, R, punkt: start, narbe: true, seite };
}
/** Schlägt am Rand `e` eine Narbe; sie beginnt knapp über der Mittelebene, damit der Umriss ganz bleibt */
export function schlagAuf(
  k: Flachkoerper,
  e: THREE.Vector3,
  x: number,
  y: number,
  seite: 1 | -1,
  s: number,
  kante = 0.1,
): Flaeche {
  const L = Math.hypot(e.x - x, e.y - y);
  const f = narbeVon(k, V(e.x, e.y, seite * L * s * kante), x, y, seite, s);
  k.flaechen.push(f);
  return f;
}
type P = [number, number];

/** Kern mit ebener Schlagfläche oben, von deren Rand Abschläge abwärts laufen */
export function abbaukern(
  seed: number,
  o: {
    a?: number;
    b?: number;
    c?: number;
    n?: number;
    platte?: number;
    tief?: P;
    s?: P;
    von?: number;
    bis?: number;
  } = {},
): Steinkoerper {
  const {
    a = 0.95,
    b = 0.8,
    c = 0.8,
    n = 6,
    platte = 0.45,
    tief = [-0.5, -0.1],
    s = [0.09, 0.15],
    von = 20,
    bis = 260,
  } = o;
  const z = zufall(seed);
  const k = geroell(seed, a, b, c);
  const oben = b * platte;
  k.narbe(V(zwischen(z, -0.4, 0.4), oben + 9, zwischen(z, -0.4, 0.4)), 9, V(a * 0.7, oben, 0));
  for (let i = 0; i < n; i++) {
    const w = ((von + ((bis - von) * (i + zwischen(z, 0.1, 0.9))) / n) * Math.PI) / 180;
    const dx = Math.cos(w),
      dz = Math.sin(w);
    // Rand der Schlagfläche in dieser Richtung
    let r = 0.05;
    while (r < 3 && k.abstand(V(dx * r, oben, dz * r).normalize()).t > Math.hypot(r, oben) - 0.004) r += 0.01;
    const e = V(dx * (r - zwischen(z, 0.06, 0.14)), oben + 0.02, dz * (r - 0.1));
    const y = zwischen(z, ...tief) * b;
    const u = auf(k, dx, y / Math.max(0.2, r), dz);
    abschlag(k, e, u, zwischen(z, ...s) * e.distanceTo(u), V(dx, 0.1, dz));
  }
  return k;
}

/** Zufällige Abschläge von einer Schlagfläche aus, für Kerne und Geröllgeräte */
export function abgebaut(
  k: Steinkoerper,
  z: Zufall,
  n: number,
  wo: (z: Zufall, i: number) => { d: V3; tiefe: number; R: number; neigung?: V3 },
): Steinkoerper {
  for (let i = 0; i < n; i++) {
    const w = wo(z, i);
    kerbe(k, V(...w.d), w.tiefe, w.R, w.neigung ? V(...w.neigung) : undefined);
  }
  return k;
}
