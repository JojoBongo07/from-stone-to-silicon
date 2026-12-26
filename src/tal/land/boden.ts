import * as THREE from 'three';
import { rausch } from '../../core/zufall.ts';
import { Gelaende, randStoff, stufe } from '../../three/landschaft.ts';
import { zeichneSaeule } from '../kern.ts';
import type { Schicht, StoffId } from '../typen.ts';
import { inEllipse, type Karte } from './karte.ts';
import { farbe } from './klotz.ts';

export const R = 10;
const SOCKEL = 1.25;
const KERN = 15;

/** Farbe, mit der ein Fundort im Gelände auffällt */
export const STOFFFARBE: Record<StoffId, string> = {
  feuerstein: '#33383d',
  ton: '#9d8b76',
  kalk: '#ece7da',
  kupfer: '#4f9179',
  zinn: '#4d4642',
  gold: '#d9b24c',
  eisenerz: '#96432a',
  kohle: '#1d1b1a',
  sand: '#ead9aa',
  salz: '#f4f1ea',
  magnetit: '#2a2a2d',
  erdoel: '#100e0c',
};

export interface Bodenbild {
  wald: number;
  /** Fruchtbarkeit und Salz der Felder */
  boden: number;
  salz: number;
  trocken: boolean;
  /** Halbmesser der betretenen Fläche rund um den Ort */
  platz: number;
  /** sichtbare Fundorte mit ihren Stoffen */
  orte: { id: string; stoffe: StoffId[] }[];
}

const rauschen = `
  float th(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float tg(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(th(i),th(i+vec2(1,0)),f.x),mix(th(i+vec2(0,1)),th(i+vec2(1,1)),f.x),f.y); }`;

function bodenStoff(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vO; float tn; ${rauschen}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        tn = tg(vO.xz*3.1)*.4 + tg(vO.xz*9.7+vO.y*3.)*.32 + tg(vO.xz*27.)*.28;
        diffuseColor.rgb *= .66 + .68*tn;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.07,1.,.86), tg(vO.xz*1.3+7.)-.4);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        { vec3 a=dFdx(-vViewPosition), b=dFdy(-vViewPosition); float ha=dFdx(tn)*.09, hb=dFdy(tn)*.09;
          vec3 r1=cross(b,normal), r2=cross(normal,a); float de=dot(a,r1); normal=normalize(abs(de)*normal - sign(de)*(ha*r1+hb*r2)); }`,
      );
  };
  return m;
}

/** Geländescheibe, Wasser und der Bohrkern, auf dem alles steht */
export class Boden {
  readonly gruppe = new THREE.Group();
  readonly land: Gelaende;
  private k: Karte;
  private flaeche: THREE.Mesh;
  private spiegel: THREE.Mesh;
  private kern: THREE.CanvasTexture;
  private hub = 0;
  private nWald: Float32Array;
  private nNass: Float32Array;
  private steil: Float32Array;
  private korn: Float32Array;
  private flut = 0;
  private flutSoll = 0;

  constructor(k: Karte, n: number) {
    this.k = k;
    const f = k.farben;
    this.land = new Gelaende(R, k.hoehe, 0);
    this.flaeche = this.land.flaeche(bodenStoff(), () => 0, n);
    const p = this.flaeche.geometry.getAttribute('position'),
      no = this.flaeche.geometry.getAttribute('normal'),
      m = p.count;
    this.nWald = new Float32Array(m);
    this.nNass = new Float32Array(m);
    this.steil = new Float32Array(m);
    this.korn = new Float32Array(m);
    for (let i = 0; i < m; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      this.nWald[i] = k.wald(x, z);
      this.nNass[i] = k.nass(x, z);
      this.steil[i] = 1 - Math.abs(no.getY(i));
      this.korn[i] = rausch(x * 1.4, 7, z * 1.4) * 0.6 + rausch(x * 4.1, 3, z * 4.1) * 0.4;
    }
    this.flaeche.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m * 3), 3));
    this.spiegel = this.land.spiegel({ farbe: f.wasser, farbe2: f.wasser2, skala: 0.9, relief: 0.5 });
    // Bohrkern
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 1024;
    this.kern = new THREE.CanvasTexture(c);
    this.kern.colorSpace = THREE.SRGBColorSpace;
    this.kern.wrapS = THREE.RepeatWrapping;
    this.kern.repeat.set(4, 1);
    this.kern.anisotropy = 4;
    const g = new THREE.CylinderGeometry(R, R, KERN, 144, 1, true);
    g.translate(0, -SOCKEL - KERN / 2, 0);
    const saeule = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ map: this.kern, roughness: 0.55, color: '#8c8c8c' }),
    );
    this.gruppe.add(
      this.flaeche,
      this.land.rand(randStoff(f.platz, f.tief, f.wasser), SOCKEL),
      this.spiegel,
      saeule,
    );
  }

  y(x: number, z: number): number {
    return this.k.hoehe(x, z);
  }
  /** Lage auf festem Boden oder auf dem Wasser */
  oben(x: number, z: number): number {
    return Math.max(this.k.hoehe(x, z), this.spiegel.position.y);
  }

  faerbe(b: Bodenbild): void {
    const f = this.k.farben,
      g = this.flaeche.geometry,
      p = g.getAttribute('position'),
      c = g.getAttribute('color') as THREE.BufferAttribute;
    const gras = farbe(f.gras),
      trocken = farbe(f.trocken),
      wald = farbe(f.wald),
      fels = farbe(f.fels),
      hoch = farbe(f.hoch),
      ufer = farbe(f.ufer),
      grund = farbe(f.grund),
      platz = farbe(f.platz),
      weiss = farbe('#f1f4f3'),
      kahl = farbe('#a4875a'),
      salz = farbe('#efebe2');
    const orte = b.orte
      .map((o) => ({
        p: this.k.orte[o.id]!,
        f: farbe(STOFFFARBE[o.stoffe[0] ?? 'ton']),
        stoff: o.stoffe.length > 0,
        s: o.stoffe[0],
      }))
      .filter((o) => o.stoff);
    const v = new THREE.Color(),
      [dx, dz] = this.k.dorf;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        n = this.korn[i]!,
        w = this.nWald[i]!;
      const gruen = Math.min(
        1,
        Math.max(
          0,
          0.18 +
            this.nNass[i]! * 0.75 +
            (n - 0.45) * 1.5 +
            w * 0.3 -
            (b.trocken ? 0.55 : 0) -
            (0.7 - b.boden) * 0.4,
        ),
      );
      v.copy(trocken).lerp(gras, gruen);
      // Waldboden und gerodetes Land
      v.lerp(wald, Math.min(1, w * 1.15) * 0.75 * stufe(0, 0.5, b.wald));
      v.lerp(kahl, w * 0.55 * (1 - b.wald) * stufe(0.35, 0.6, n + 0.1));
      // Fels an steilen und hohen Stellen
      const st = this.steil[i]!;
      v.lerp(fels, stufe(0.13, 0.3, st + (n - 0.5) * 0.09));
      v.lerp(hoch, stufe(1.5, 2.6, y + (n - 0.5) * 0.6) * 0.85);
      if (f.schnee) v.lerp(weiss, stufe(f.schnee - 0.15, f.schnee + 0.35, y + (n - 0.5) * 0.9 - st * 0.9));
      // Ufer und Grund
      v.lerp(ufer, stufe(0.2, 0.05, y));
      v.lerp(grund, stufe(0.02, -0.16, y));
      // Felder: Salz blüht aus
      if (b.salz > 0.03) {
        let feld = 0;
        for (const e of this.k.fluren) feld = Math.max(feld, stufe(0, 0.3, inEllipse(x, z, e)));
        v.lerp(salz, feld * b.salz * stufe(0.62 - b.salz * 0.5, 0.75 - b.salz * 0.4, n));
      }
      // Betretene Erde im Ort
      const d = Math.hypot(x - dx, z - dz) + (n - 0.5) * 1.3;
      if (y > 0.04) v.lerp(platz, stufe(b.platz, b.platz * 0.62, d) * 0.88);
      for (const o of orte) {
        const q = Math.hypot(x - o.p[0], z - o.p[1]) + (n - 0.5) * 0.9;
        if (q < 0.95) v.lerp(o.f, stufe(0.9, 0.42, q) * (o.s === 'erdoel' ? 0.95 : 0.82));
      }
      c.setXYZ(i, v.r, v.g, v.b);
    }
    c.needsUpdate = true;
  }

  /** Neue Schicht: Der Kern wächst nach oben, alles Ältere sinkt ein Stück */
  schichten(l: readonly Schicht[], farbeVon: (k: number) => string, bewegt: boolean): void {
    const c = this.kern.image as HTMLCanvasElement,
      je = 15;
    const d = zeichneSaeule(c.getContext('2d')!, c.width, c.height, l, farbeVon, je);
    this.kern.needsUpdate = true;
    this.hub = bewegt ? d / c.height : 0;
    this.kern.offset.y = this.hub;
  }
  hochwasser(an: boolean): void {
    this.flutSoll = an ? 0.24 : 0;
  }
  takt(dt: number): boolean {
    let r = false;
    if (this.hub > 0.0002) {
      this.hub *= Math.exp(-dt * 2.6);
      if (this.hub <= 0.0002) this.hub = 0;
      this.kern.offset.y = this.hub;
      r = true;
    }
    if (Math.abs(this.flut - this.flutSoll) > 0.002) {
      this.flut += (this.flutSoll - this.flut) * Math.min(1, dt * 1.6);
      this.spiegel.position.y = this.flut;
      r = true;
    }
    return r;
  }
  entsorge(): void {
    this.kern.dispose();
  }
}
