import * as THREE from 'three';
import { epochen, epochenfarbe } from '../content/data.ts';
import type { EpochId } from '../content/vocab.ts';
import { klemme, raeumeAb, sanft, type Programm, type Umfeld } from '../three/buehne.ts';
import type { V3 } from '../three/kit.ts';
import { himmelLicht, himmelStoff, type Himmel } from '../three/umgebung.ts';
import { uZeit } from '../three/stoff.ts';
import { ladeSzene } from './szenen/index.ts';

/**
 * Die Welt der Reise. Jede Station ist eine Scheibe auf dem Bohrkern: oben der Schauplatz,
 * darunter die Schichten aller früheren Stationen. Beim Weiterreisen taucht die Kamera unter
 * den Scheibenrand, der Kern wächst um eine Schicht, und oben steht der neue Schauplatz.
 */
export interface Szene {
  gruppe: THREE.Group;
  /** Welteinheiten je Meter; die Scheibe hat immer den Radius 10 */
  mass: number;
  himmel: Himmel;
  sonne: { farbe: string; staerke: number; richtung: V3 };
  /** Stärke des Himmelslichts */
  umgebung: number;
  belichtung?: number;
  nebel?: number;
  sterne?: THREE.Points;
  kamera: { azimut: number; hoehe: number; abstand: number; ziel: V3 };
  /** Fundstücke: Eintrag → Lage in Metern */
  punkte: Record<string, V3>;
  takt?(dt: number, t: number): void;
}
export type Szenenbau = (u: Umfeld) => Szene;

const R = 10;
const SOCKEL = 1.35;
const SCHICHT = 2.1;
export const DAUER = 2.6;

/** Seitenfläche des Bohrkerns: kantige Körner in den Farben der früheren Epochen */
function kernStoff(farben: THREE.Color[], lage: { value: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42 });
  const u = { uF: { value: farben }, uLage: lage };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vOrt; uniform vec3 uF[17]; uniform float uLage;
        float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float gl(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `float bogen = atan(vOrt.z,vOrt.x)*${R.toFixed(1)};
        float hoch = uLage*${SCHICHT.toFixed(2)} + vOrt.y + ${SOCKEL.toFixed(2)};
        hoch += (gl(vec2(bogen*.35, floor(hoch/${SCHICHT.toFixed(2)})*7.))-.5)*.34 + (gl(vec2(bogen*1.7,3.))-.5)*.08;
        float s = floor(hoch/${SCHICHT.toFixed(2)}); float in_ = fract(hoch/${SCHICHT.toFixed(2)});
        float ord = clamp(s/16.,0.,1.);
        // Körner: anfangs gebrochen, später geordnet
        vec2 q = vec2(bogen*2.3, hoch*2.9 + s*11.); vec2 ci=floor(q), cf=fract(q); float a=9., b=9.; vec2 id=ci;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y); vec2 o=mix(vec2(h21(ci+g),h21(ci+g+41.3)),vec2(.5),ord*.86); vec2 d=g+o-cf; float dd=mix(dot(d,d),pow(max(abs(d.x),abs(d.y)),2.),ord); if(dd<a){b=a;a=dd;id=ci+g;}else if(dd<b)b=dd; }
        float fuge = smoothstep(.0,.09,sqrt(b)-sqrt(a));
        float w = h21(id+s*3.7);
        vec3 grund = s<0. ? vec3(.055,.062,.07) : uF[int(clamp(s,0.,16.))];
        vec3 col = grund*(.16+.62*w*w) ;
        col = mix(vec3(.03,.034,.04), col, fuge);
        col *= .8+.35*gl(vec2(bogen*9.,hoch*14.));
        // Fugen zwischen den Schichten
        col *= smoothstep(0.,.035,in_)*smoothstep(1.,.965,in_)*.8+.2;
        diffuseColor.rgb = col;`,
      );
  };
  return m;
}

/** Bodenprofil am Scheibenrand */
export function randStoff(erde: string, tief: string, wasser = '#2b4d55'): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 });
  const u = { cE: { value: new THREE.Color(erde) }, cT: { value: new THREE.Color(tief) }, cW: { value: new THREE.Color(wasser) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aNass; varying float vNass; varying vec3 vOrt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = (modelMatrix*vec4(position,1.)).xyz; vNass = aNass;');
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

interface Zustand {
  azimut: number;
  hoehe: number;
  abstand: number;
  ziel: THREE.Vector3;
}

export class Welt implements Programm {
  readonly szene = new THREE.Scene();
  readonly kamera = new THREE.PerspectiveCamera(30, 1, 0.5, 900);
  /** wird bei jedem Bild mit den Lagen der Fundstücke gerufen */
  nachBild: ((lage: (tech: string) => { x: number; y: number; da: boolean } | null) => void) | null = null;
  onAnkunft: ((i: number) => void) | null = null;

  private u: Umfeld;
  private jetzt: Szene | null = null;
  private halter = new THREE.Group();
  private himmel: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private sonne = new THREE.DirectionalLight('#ffffff', 2);
  private lage = { value: 0 };
  private i = -1;
  private ziel = 0;
  private lauf: { t: number; von: Zustand; himmelVon: Himmel; neu: Szene | null; getauscht: boolean; hoch: number; geladen: boolean; uhr: number } | null = null;
  private z: Zustand = { azimut: 0, hoehe: 0.3, abstand: 28, ziel: new THREE.Vector3() };
  private soll: Zustand = { azimut: 0, hoehe: 0.3, abstand: 28, ziel: new THREE.Vector3() };
  private dreh = { a: 0, h: 0, na: 0, nh: 0, zoom: 1 };
  private b = 1;
  private h = 1;
  private frei = { rechts: 0, unten: 0 };
  private zeit = 0;
  private wart = 0;

  constructor(u: Umfeld) {
    this.u = u;
    u.renderer.toneMapping = THREE.NeutralToneMapping;
    this.himmel = new THREE.Mesh(new THREE.SphereGeometry(420, 40, 24), himmelStoff({ zenit: '#1b2025', horizont: '#1b2025', boden: '#1b2025' }, 0.34));
    this.himmel.frustumCulled = false;
    this.himmel.renderOrder = -10;
    const farben = epochen().map((e) => new THREE.Color(epochenfarbe(e.id).roh));
    const saeule = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 60, 160, 1, true), kernStoff(farben, this.lage));
    (saeule.geometry as THREE.BufferGeometry).translate(0, -SOCKEL - 30, 0);
    saeule.receiveShadow = true;
    const s = this.sonne;
    s.castShadow = true;
    const sm = u.stufe === 'hoch' ? 3072 : u.stufe === 'mittel' ? 2048 : 1024;
    s.shadow.mapSize.set(sm, sm);
    const c = s.shadow.camera;
    c.left = c.bottom = -12.5;
    c.right = c.top = 12.5;
    c.near = 10;
    c.far = 90;
    s.shadow.bias = -0.0005;
    s.shadow.normalBias = 0.03;
    s.shadow.radius = 3;
    this.szene.fog = new THREE.Fog('#1b2025', 40, 160);
    this.szene.add(this.himmel, saeule, this.halter, s, s.target);
  }

  get station(): number {
    return this.ziel;
  }
  get unterwegs(): boolean {
    return !!this.lauf;
  }

  gehe(i: number): void {
    if (i === this.ziel && this.i >= 0) return;
    this.ziel = i;
    if (this.lauf && !this.lauf.getauscht) {
      // Noch im Abtauchen: nur das Ziel wechseln
      this.lauf.neu = null;
      this.lauf.geladen = false;
      this.lade(i);
      return;
    }
    const erst = this.i < 0;
    this.lauf = {
      t: erst || this.u.ruhig ? 0.5 : 0,
      von: { ...this.z, ziel: this.z.ziel.clone() },
      himmelVon: this.himmelJetzt(),
      neu: null,
      getauscht: false,
      hoch: i > this.i ? 1 : -1,
      geladen: false,
      uhr: 0,
    };
    this.lade(i);
    this.u.anstoss();
  }
  private lade(i: number): void {
    const id = epochen()[i]!.id as EpochId;
    ladeSzene(id).then(
      (bau) => {
        if (this.ziel !== i || !this.lauf) return;
        this.lauf.neu = bau(this.u);
        this.lauf.geladen = true;
        this.u.anstoss();
      },
      () => {
        if (this.lauf) this.lauf.geladen = true;
      },
    );
  }

  verdeckt(rechts: number, unten: number): void {
    this.frei = { rechts, unten };
    this.groesse(this.b, this.h);
    this.u.anstoss();
  }
  drehe(dx: number, dy: number): void {
    this.dreh.na = klemme(this.dreh.na - dx * 0.006, -1.15, 1.15);
    this.dreh.nh = klemme(this.dreh.nh + dy * 0.004, -0.24, 0.62);
    this.u.anstoss();
  }
  naeher(f: number): void {
    this.dreh.zoom = klemme(this.dreh.zoom * f, 0.5, 1.25);
    this.u.anstoss();
  }

  groesse(b: number, h: number): void {
    this.b = b;
    this.h = h;
    const { rechts, unten } = this.frei;
    this.kamera.aspect = b / h;
    this.kamera.setViewOffset(b, h, rechts / 2, unten / 2, b, h);
    // Im freien Ausschnitt soll die ganze Scheibe Platz haben
    const frei = Math.max(0.35, (b - rechts) / Math.max(1, h - unten));
    this.weit = frei < 1.25 ? Math.min(1.95, (1.25 / frei) ** 0.85) : 1;
    const v = ((h - unten) / h);
    this.weit /= Math.max(0.55, v);
    this.kamera.updateProjectionMatrix();
  }
  private weit = 1;

  private himmelJetzt(): Himmel {
    const u = this.himmel.material.uniforms as Record<string, { value: THREE.Color & THREE.Vector3 & number }>;
    return {
      zenit: `#${(u.zenit!.value as THREE.Color).getHexString()}`,
      horizont: `#${(u.horizont!.value as THREE.Color).getHexString()}`,
      boden: `#${(u.boden!.value as THREE.Color).getHexString()}`,
      sonne: `#${(u.sonne!.value as THREE.Color).getHexString()}`,
      richtung: (u.richtung!.value as THREE.Vector3).toArray(),
      staerke: u.staerke!.value as number,
    };
  }
  private setzeHimmel(a: Himmel, b: Himmel, t: number): void {
    const u = this.himmel.material.uniforms;
    const f = (k: 'zenit' | 'horizont' | 'boden' | 'sonne'): void => {
      (u[k]!.value as THREE.Color).set(a[k] ?? '#000000').lerp(new THREE.Color(b[k] ?? '#000000'), t);
    };
    f('zenit');
    f('horizont');
    f('boden');
    f('sonne');
    (u.richtung!.value as THREE.Vector3).set(...(a.richtung ?? [0, 1, 0])).lerp(new THREE.Vector3(...(b.richtung ?? [0, 1, 0])), t).normalize();
    u.staerke!.value = (a.staerke ?? 0) * (1 - t) + (b.staerke ?? 0) * t;
    const n = this.szene.fog as THREE.Fog;
    n.color.copy(u.horizont!.value as THREE.Color).lerp(u.boden!.value as THREE.Color, 0.6);
  }

  private tausche(s: Szene): void {
    if (this.jetzt) {
      this.halter.remove(this.jetzt.gruppe);
      if (this.jetzt.sterne) this.szene.remove(this.jetzt.sterne);
      raeumeAb(this.jetzt.gruppe);
    }
    this.jetzt = s;
    this.halter.add(s.gruppe);
    s.gruppe.scale.setScalar(s.mass);
    if (s.sterne) {
      (s.sterne.material as THREE.ShaderMaterial).uniforms.uPx!.value = this.u.renderer.getPixelRatio() * 1.5;
      this.szene.add(s.sterne);
    }
    const id = epochen()[this.ziel]!.id;
    this.szene.environment = himmelLicht(this.u.renderer, id, s.himmel);
    this.sonne.color.set(s.sonne.farbe);
    this.sonne.position.set(...s.sonne.richtung).normalize().multiplyScalar(42);
    const n = this.szene.fog as THREE.Fog;
    n.near = 34;
    n.far = 34 + 150 / (s.nebel ?? 1);
    this.i = this.ziel;
    this.dreh.na = this.dreh.nh = 0;
    this.dreh.zoom = 1;
    this.soll = { azimut: s.kamera.azimut, hoehe: s.kamera.hoehe, abstand: s.kamera.abstand, ziel: new THREE.Vector3(...s.kamera.ziel).multiplyScalar(s.mass).add(new THREE.Vector3(0, -1, 0)) };
  }

  takt(dt: number, t: number): boolean {
    // Software-Renderer: jedes zweite Bild genügt
    if (this.u.stufe === 'niedrig' && !this.lauf) {
      this.wart += dt;
      if (this.wart < 0.06 && !this.u.ruhig) return true;
      dt = this.wart;
      this.wart = 0;
    }
    this.zeit = t;
    uZeit.value = t;
    const d = this.dreh, k = 1 - Math.exp(-dt * 7);
    d.a += (d.na - d.a) * k;
    d.h += (d.nh - d.h) * k;
    let an = 1;
    const l = this.lauf;
    if (l) {
      const halt = 0.5;
      // Echte Zeit statt Bildschritte: Auch auf langsamer Hardware dauert die Fahrt nicht ewig
      const j = performance.now();
      const schritt = Math.min(0.35, l.uhr ? (j - l.uhr) / 1000 : dt);
      l.uhr = j;
      if (!(l.t >= halt && !l.getauscht && !l.geladen)) l.t = Math.min(1, l.t + schritt / DAUER);
      if (l.t >= halt && !l.getauscht) {
        if (l.geladen && l.neu) {
          this.tausche(l.neu);
          l.getauscht = true;
          this.onAnkunft?.(this.i);
        } else l.t = halt;
      }
      const ab = sanft(klemme(l.t / 0.42, 0, 1)), auf = sanft(klemme((l.t - 0.54) / 0.46, 0, 1));
      an = l.getauscht ? sanft(klemme((l.t - 0.56) / 0.34, 0, 1)) : 1 - sanft(klemme((l.t - 0.08) / 0.3, 0, 1));
      // Tauchpunkt: knapp unter dem Scheibenrand, Blick auf die Schichten
      const tief: Zustand = { azimut: l.getauscht ? this.soll.azimut - 0.5 * l.hoch : l.von.azimut + 0.5 * l.hoch, hoehe: -0.07, abstand: 25, ziel: new THREE.Vector3(0, -5.2, 0) };
      const misch = (a: Zustand, b: Zustand, s: number): void => {
        this.z.azimut = a.azimut + (b.azimut - a.azimut) * s;
        this.z.hoehe = a.hoehe + (b.hoehe - a.hoehe) * s;
        this.z.abstand = a.abstand + (b.abstand - a.abstand) * s;
        this.z.ziel.copy(a.ziel).lerp(b.ziel, s);
      };
      if (l.getauscht) misch(tief, this.soll, auf);
      else misch(l.von, tief, ab);
      const weg = sanft(klemme((l.t - 0.2) / 0.6, 0, 1));
      this.lage.value = l.getauscht || this.i >= 0 ? this.lageVon + (this.ziel - this.lageVon) * weg : this.ziel;
      this.setzeHimmel(l.himmelVon, l.getauscht && this.jetzt ? this.jetzt.himmel : (l.neu?.himmel ?? l.himmelVon), sanft(klemme((l.t - 0.25) / 0.6, 0, 1)));
      if (l.t >= 1) {
        this.lauf = null;
        this.lageVon = this.ziel;
      }
    } else if (this.jetzt) {
      this.z = { ...this.soll, ziel: this.soll.ziel.clone() };
      this.lage.value = this.i;
      this.lageVon = this.i;
      this.setzeHimmel(this.jetzt.himmel, this.jetzt.himmel, 0);
    }
    const s = this.jetzt;
    if (s) {
      // Die Scheibe wächst aus der Kernoberfläche
      this.halter.scale.set(1, Math.max(0.0001, an), 1);
      this.halter.position.y = -SOCKEL * (1 - an);
      this.halter.visible = an > 0.002;
      this.sonne.intensity = s.sonne.staerke * (0.25 + 0.75 * an);
      this.szene.environmentIntensity = s.umgebung * (0.35 + 0.65 * an);
      this.u.renderer.toneMappingExposure = s.belichtung ?? 1;
      if (s.sterne) (s.sterne.material as THREE.ShaderMaterial).uniforms.uAn!.value = an;
      s.takt?.(dt, t);
    }
    const wiegen = this.u.ruhig ? 0 : Math.sin(t * 0.09) * 0.07;
    const az = this.z.azimut + d.a + wiegen, ho = klemme(this.z.hoehe + d.h, -0.09, 1.25);
    const ab = this.z.abstand * this.weit * d.zoom * 1.22;
    this.kamera.position.set(Math.sin(az) * Math.cos(ho), Math.sin(ho), Math.cos(az) * Math.cos(ho)).multiplyScalar(ab).add(this.z.ziel);
    this.kamera.lookAt(this.z.ziel);
    this.himmel.position.copy(this.kamera.position);
    this.melde();
    const rege = Math.abs(d.na - d.a) + Math.abs(d.nh - d.h) > 0.001;
    return !!this.lauf || rege || !this.u.ruhig;
  }
  private lageVon = 0;

  private melde(): void {
    if (!this.nachBild) return;
    const s = this.jetzt;
    const da = !!s && (!this.lauf || (this.lauf.getauscht && this.lauf.t > 0.86));
    this.kamera.updateMatrixWorld();
    const v = new THREE.Vector3();
    this.nachBild((tech) => {
      const p = s?.punkte[tech];
      if (!p) return null;
      v.set(...p).multiplyScalar(s.mass).project(this.kamera);
      return { x: ((v.x + 1) / 2) * this.b, y: ((1 - v.y) / 2) * this.h, da: da && v.z < 1 };
    });
  }
  entsorge(): void {
    raeumeAb(this.szene);
  }
  get zeitpunkt(): number {
    return this.zeit;
  }
}
