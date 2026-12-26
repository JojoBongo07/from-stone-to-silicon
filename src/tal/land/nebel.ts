import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import { uZeit } from '../../three/stoff.ts';

/** Nebel über Orten, die noch niemand kennt. Er löst sich auf, wenn Kundschafter ankommen. */
export class Nebel {
  readonly punkte: THREE.Points;
  readonly uB = { value: 900 };
  private ist: Float32Array;
  private soll: Float32Array;
  private je = 15;
  private ids: string[];

  constructor(
    orte: { id: string; x: number; y: number; z: number }[],
    farbe: string,
    licht: { value: number },
  ) {
    const z = zufall(4),
      p: number[] = [],
      a: number[] = [],
      n = orte.length * this.je;
    this.ids = orte.map((o) => o.id);
    for (const o of orte)
      for (let i = 0; i < this.je; i++) {
        const w = z() * 6.283,
          r = Math.sqrt(z()) * 1.12;
        p.push(
          o.x + Math.cos(w) * r,
          Math.max(0, o.y) + 0.32 + z() * 0.42 * (1.25 - r * 0.6),
          o.z + Math.sin(w) * r * 0.85,
        );
        a.push(z(), zwischen(z, 0.62, 1.1));
      }
    this.ist = new Float32Array(n);
    this.soll = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 2));
    g.setAttribute('aDeck', new THREE.BufferAttribute(this.ist, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uZeit, uF: { value: new THREE.Color(farbe) }, uB: this.uB, uNacht: licht },
      vertexShader: `attribute vec2 aP; attribute float aDeck; uniform float uZeit,uB; varying float vA; varying float vS;
        void main(){ vec3 q=position; q.x+=sin(uZeit*.13+aP.x*40.)*.16+(1.-aDeck)*(aP.x-.3)*1.6; q.z+=cos(uZeit*.11+aP.x*23.)*.12; q.y+=(1.-aDeck)*.55;
        vec4 mv=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; gl_PointSize=uB*aP.y*(1.+.35*(1.-aDeck))/-mv.z; vA=aDeck; vS=aP.x; }`,
      fragmentShader: `uniform vec3 uF; uniform float uNacht; varying float vA; varying float vS;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
        float g(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 c=gl_PointCoord-.5; float d=length(c)*2.; float n=g(gl_PointCoord*4.+vS*60.)*.6+g(gl_PointCoord*9.+vS*20.)*.4;
        float a=smoothstep(1.,.15,d+(n-.5)*.75)*.46*vA; if(a<.004) discard;
        vec3 f=mix(uF*.72,uF*1.06,smoothstep(.45,-.4,c.y+(n-.5)*.3)); gl_FragColor=vec4(f*mix(1.,.3,uNacht),a);
        #include <colorspace_fragment>
      }`,
    });
    this.punkte = new THREE.Points(g, m);
    this.punkte.frustumCulled = false;
    this.punkte.renderOrder = 5;
  }
  zeige(bekannt: ReadonlySet<string>, sofort: boolean): void {
    this.ids.forEach((id, o) => {
      for (let i = 0; i < this.je; i++) {
        const k = o * this.je + i;
        this.soll[k] = bekannt.has(id) ? 0 : 1;
        if (sofort) this.ist[k] = this.soll[k]!;
      }
    });
    this.punkte.geometry.getAttribute('aDeck').needsUpdate = true;
  }
  takt(dt: number): boolean {
    let r = false;
    for (let i = 0; i < this.ist.length; i++) {
      const d = this.soll[i]! - this.ist[i]!;
      if (d === 0) continue;
      r = true;
      this.ist[i] =
        Math.abs(d) < 0.01 ? this.soll[i]! : this.ist[i]! + d * Math.min(1, dt * (0.9 + (i % 7) * 0.22));
    }
    if (r) this.punkte.geometry.getAttribute('aDeck').needsUpdate = true;
    return r;
  }
}
