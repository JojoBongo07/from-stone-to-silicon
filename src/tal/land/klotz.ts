import * as THREE from 'three';
import { zufall } from '../../core/zufall.ts';
import { klemme } from '../../three/buehne.ts';

/**
 * Baukasten für das Tal: kleine, kantige Körper mit Farbe an den Ecken. Alles teilt sich ein Material,
 * dadurch passen Hunderte Häuser und Bäume in wenige Zeichenaufrufe.
 */
export type P3 = readonly [number, number, number];

const farben = new Map<string, THREE.Color>();
export const farbe = (f: string): THREE.Color => {
  let c = farben.get(f);
  if (!c) farben.set(f, (c = new THREE.Color(f)));
  return c;
};

/** Gemeinsame Werte aller Modelle: Nachtlicht und Dunst */
export const uTal = { uNacht: { value: 0 }, uLampe: { value: new THREE.Color('#ffb45a') } };

export function talStoff(opt: { rau?: number; doppelt?: boolean } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: opt.rau ?? 0.88,
    metalness: 0,
    side: opt.doppelt ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uTal);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLicht; varying float vLicht;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLicht = aLicht;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vLicht; uniform float uNacht; uniform vec3 uLampe;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uLampe * max(0., vLicht) * (vLicht > 1.5 ? 1. : uNacht) * 2.4;',
      );
  };
  return m;
}

const h = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  S = new THREE.Vector3();

export class Klotz {
  private p: number[] = [];
  private c: number[] = [];
  private l: number[] = [];
  private z = zufall(77);
  /** Lage aller folgenden Körper */
  private ur: THREE.Matrix4 | null = null;

  get leer(): boolean {
    return this.p.length === 0;
  }
  /** Alles Folgende wird verschoben und um y gedreht (Grad) */
  bei(x: number, y: number, z: number, dreh = 0, mass = 1): this {
    this.ur = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (dreh * Math.PI) / 180, 0)),
      new THREE.Vector3(mass, mass, mass),
    );
    return this;
  }
  null(): this {
    this.ur = null;
    return this;
  }
  /** Dreiecke aus Ecken; jede Fläche bekommt einen Hauch eigener Helligkeit */
  dreiecke(
    ecken: readonly P3[],
    f: string | ((v: THREE.Vector3) => THREE.Color),
    licht = 0,
    spiel = 0.05,
  ): this {
    for (let i = 0; i < ecken.length; i += 3) {
      const t = 1 + (this.z() - 0.5) * 2 * spiel;
      for (let k = 0; k < 3; k++) {
        h.set(...(ecken[i + k] as [number, number, number]));
        const c = typeof f === 'string' ? farbe(f) : f(h);
        if (this.ur) h.applyMatrix4(this.ur);
        this.p.push(h.x, h.y, h.z);
        this.c.push(c.r * t, c.g * t, c.b * t);
        this.l.push(licht);
      }
    }
    return this;
  }
  viereck(a: P3, b: P3, c: P3, d: P3, f: string, licht = 0, spiel = 0.05): this {
    return this.dreiecke([a, b, c, a, c, d], f, licht, spiel);
  }
  /** Beliebige Geometrie, Winkel in Grad */
  form(
    g: THREE.BufferGeometry,
    f: string | ((v: THREE.Vector3) => THREE.Color),
    ort: P3 = [0, 0, 0],
    rot: P3 = [0, 0, 0],
    mass: P3 | number = 1,
    licht = 0,
    spiel = 0.05,
  ): this {
    const n = g.index ? g.toNonIndexed() : g,
      a = n.getAttribute('position'),
      e: [number, number, number][] = [];
    E.set((rot[0] * Math.PI) / 180, (rot[1] * Math.PI) / 180, (rot[2] * Math.PI) / 180);
    M.compose(
      new THREE.Vector3(...ort),
      Q.setFromEuler(E),
      typeof mass === 'number' ? S.setScalar(mass) : S.set(...(mass as [number, number, number])),
    );
    for (let i = 0; i < a.count; i++) {
      h.fromBufferAttribute(a, i).applyMatrix4(M);
      e.push([h.x, h.y, h.z]);
    }
    n.dispose();
    g.dispose();
    return this.dreiecke(e, f, licht, spiel);
  }
  /** Quader; `ort` ist die Mitte der Unterseite */
  quader(ort: P3, [b, hh, t]: P3, f: string, dreh = 0, licht = 0): this {
    return this.form(
      new THREE.BoxGeometry(b, hh, t),
      f,
      [ort[0], ort[1] + hh / 2, ort[2]],
      [0, dreh, 0],
      1,
      licht,
    );
  }
  /** Satteldach als Schale, First entlang x, mit Überstand schon im Maß; `wand` füllt den Giebel */
  giebel(ort: P3, [b, H, t]: P3, f: string, dreh = 0, wand = f): this {
    const x = b / 2,
      Z = t / 2,
      e = Z * 0.16,
      k = H * 0.84,
      i = x * 0.9;
    const alt = this.ur,
      lage = new THREE.Matrix4().compose(
        new THREE.Vector3(...ort),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (dreh * Math.PI) / 180, 0)),
        new THREE.Vector3(1, 1, 1),
      );
    this.ur = alt ? alt.clone().multiply(lage) : lage;
    this.viereck([-x, 0, Z], [x, 0, Z], [x, H, 0], [-x, H, 0], f);
    this.viereck([x, 0, -Z], [-x, 0, -Z], [-x, H, 0], [x, H, 0], f);
    this.viereck([x, 0, Z - e], [-x, 0, Z - e], [-x, k, 0], [x, k, 0], f);
    this.viereck([-x, 0, e - Z], [x, 0, e - Z], [x, k, 0], [-x, k, 0], f);
    this.viereck([-x, 0, Z - e], [x, 0, Z - e], [x, 0, Z], [-x, 0, Z], f);
    this.viereck([-x, 0, -Z], [x, 0, -Z], [x, 0, e - Z], [-x, 0, e - Z], f);
    this.viereck([x, 0, Z], [x, 0, Z - e], [x, k, 0], [x, H, 0], f);
    this.viereck([x, 0, e - Z], [x, 0, -Z], [x, H, 0], [x, k, 0], f);
    this.viereck([-x, H, 0], [-x, k, 0], [-x, 0, Z - e], [-x, 0, Z], f);
    this.viereck([-x, k, 0], [-x, H, 0], [-x, 0, -Z], [-x, 0, e - Z], f);
    this.dreiecke(
      [
        [i, 0, Z - e],
        [i, 0, e - Z],
        [i, k, 0],
        [-i, 0, e - Z],
        [-i, 0, Z - e],
        [-i, k, 0],
      ],
      wand,
    );
    this.ur = alt;
    return this;
  }
  /** Kegel oder Pyramide (seg = 4), `ort` Mitte der Unterseite */
  kegel(ort: P3, r: number, hh: number, f: string, seg = 9, dreh = 0): this {
    return this.form(
      new THREE.ConeGeometry(r, hh, seg, 1),
      f,
      [ort[0], ort[1] + hh / 2, ort[2]],
      [0, dreh, 0],
    );
  }
  stumpf(ort: P3, unten: number, oben: number, hh: number, f: string, seg = 9, dreh = 0, licht = 0): this {
    return this.form(
      new THREE.CylinderGeometry(oben, unten, hh, seg, 1),
      f,
      [ort[0], ort[1] + hh / 2, ort[2]],
      [0, dreh, 0],
      1,
      licht,
    );
  }
  kugel(
    ort: P3,
    r: number,
    f: string | ((v: THREE.Vector3) => THREE.Color),
    mass: P3 | number = 1,
    detail = 1,
    licht = 0,
  ): this {
    return this.form(new THREE.IcosahedronGeometry(r, detail), f, ort, [0, this.z() * 360, 0], mass, licht);
  }
  stab(a: P3, b: P3, r: number, f: string, seg = 5, r2 = r): this {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      l = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(r2, r, l, seg, 1);
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()),
    );
    const m = A.add(B).multiplyScalar(0.5);
    return this.form(g, f, [m.x, m.y, m.z]);
  }
  /** Fenster: dunkles Rechteck knapp vor einer Wand, leuchtet nachts */
  fenster(ort: P3, b: number, hh: number, dreh = 0, licht = 1, f = '#2c343b'): this {
    const w = (dreh * Math.PI) / 180,
      cx = Math.cos(w) * (b / 2),
      cz = -Math.sin(w) * (b / 2),
      [x, y, z] = ort;
    return this.viereck(
      [x - cx, y, z - cz],
      [x + cx, y, z + cz],
      [x + cx, y + hh, z + cz],
      [x - cx, y + hh, z - cz],
      f,
      licht,
      0.02,
    );
  }
  /** Fensterreihen auf allen vier Seiten eines Quaders */
  fensterband(
    ort: P3,
    [b, hh, t]: P3,
    spalten: number,
    reihen: number,
    opt: { licht?: number; f?: string; b?: number; h?: number; seiten?: number; tiefe?: number } = {},
  ): this {
    const { licht = 1, f, seiten = 4 } = opt,
      [x, y, z] = ort,
      e = 0.004;
    const nt = opt.tiefe ?? Math.max(1, Math.round((spalten * t) / b));
    for (let r = 0; r < reihen; r++) {
      const wy = y + (hh * (r + 0.32)) / reihen,
        wh = opt.h ?? (hh / reihen) * 0.46;
      for (let s = 0; s < seiten; s++) {
        const quer = s % 2 === 1,
          n = quer ? nt : spalten,
          br = quer ? t : b,
          vor = (quer ? b : t) / 2 + e,
          wb = opt.b ?? (br / n) * 0.5;
        for (let i = 0; i < n; i++) {
          const q = ((i + 0.5) / n - 0.5) * br,
            an = this.z() < 0.72 ? licht : licht * 0.12;
          if (s === 0) this.fenster([x + q, wy, z + vor], wb, wh, 0, an, f);
          else if (s === 2) this.fenster([x + q, wy, z - vor], wb, wh, 180, an, f);
          else if (s === 1) this.fenster([x + vor, wy, z + q], wb, wh, 90, an, f);
          else this.fenster([x - vor, wy, z + q], wb, wh, 270, an, f);
        }
      }
    }
    return this;
  }
  fertig(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aLicht', new THREE.Float32BufferAttribute(this.l, 1));
    g.computeVertexNormals();
    return g;
  }
}

export interface Lage {
  x: number;
  y: number;
  z: number;
  dreh: number;
  s: number;
  /** Streckung in der Höhe */
  hoch?: number;
  farbe?: THREE.Color;
}

const O = new THREE.Object3D();
/** Viele gleiche Dinge, die einzeln wachsen und verschwinden können */
export class Schar {
  readonly mesh: THREE.InstancedMesh;
  readonly lagen: Lage[];
  private ist: Float32Array;
  private soll: Float32Array;
  private warten: Float32Array;
  private rege = true;

  constructor(geo: THREE.BufferGeometry, stoff: THREE.Material, lagen: Lage[], schatten = true) {
    this.lagen = lagen;
    this.mesh = new THREE.InstancedMesh(geo, stoff, Math.max(1, lagen.length));
    this.mesh.castShadow = schatten;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.ist = new Float32Array(lagen.length);
    this.soll = new Float32Array(lagen.length);
    this.warten = new Float32Array(lagen.length);
    lagen.forEach((l, i) => {
      if (l.farbe) this.mesh.setColorAt(i, l.farbe);
      this.lege(i);
    });
    if (!lagen.length) this.mesh.count = 0;
  }
  private lege(i: number): void {
    const l = this.lagen[i]!,
      w = this.ist[i]!;
    // Aus dem Boden wachsen: erst die Höhe, dann die Breite
    const s = l.s * (w <= 0.001 ? 0 : 0.55 + 0.45 * w);
    O.position.set(l.x, l.y, l.z);
    O.rotation.set(0, l.dreh, 0);
    O.scale.set(s, w <= 0.001 ? 0 : l.s * (l.hoch ?? 1) * w, s);
    O.updateMatrix();
    this.mesh.setMatrixAt(i, O.matrix);
  }
  setze(i: number, an: boolean, warten = 0, sofort = false): void {
    const s = an ? 1 : 0;
    if (this.soll[i] === s && !sofort) return;
    this.soll[i] = s;
    this.warten[i] = warten;
    if (sofort) {
      this.ist[i] = s;
      this.lege(i);
      this.mesh.instanceMatrix.needsUpdate = true;
    }
    this.rege = true;
  }
  /** Lage eines Stücks ändern, etwa für Herden */
  ruecke(i: number, l: Partial<Lage>): void {
    Object.assign(this.lagen[i]!, l);
    this.lege(i);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  takt(dt: number): boolean {
    if (!this.rege) return false;
    let noch = false;
    for (let i = 0; i < this.lagen.length; i++) {
      const d = this.soll[i]! - this.ist[i]!;
      if (Math.abs(d) < 0.004) {
        if (d !== 0) {
          this.ist[i] = this.soll[i]!;
          this.lege(i);
        }
        continue;
      }
      noch = true;
      if (this.warten[i]! > 0) {
        this.warten[i]! -= dt;
        continue;
      }
      this.ist[i]! += d * Math.min(1, dt * 5) + Math.sign(d) * dt * 0.06;
      this.ist[i] = klemme(this.ist[i]!);
      this.lege(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.rege = noch;
    return noch;
  }
  weg(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}
