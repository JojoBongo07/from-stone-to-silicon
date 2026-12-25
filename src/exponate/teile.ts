import * as THREE from 'three';
import { zufall, zwischen } from '../core/zufall.ts';
import { Bau, dreh, rohr, tuch, weg, type Geo, type P2, type V3 } from '../three/kit.ts';
import { streu } from '../three/landschaft.ts';
import { stoff } from '../three/stoff.ts';

export type Maler = (c: CanvasRenderingContext2D, b: number, h: number) => void;

/** Windungen um eine Achse von a nach b: Schnur, Draht, Bindung */
export function wickel(a: V3, b: V3, R: number | ((t: number) => number), n: number, r: number, opt: { von?: number; seg?: number } = {}): Geo {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize();
  const u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u), m = Math.max(12, Math.round(n * 16)), p: V3[] = [];
  for (let i = 0; i <= m; i++) {
    const t = i / m, w = t * n * Math.PI * 2 + (opt.von ?? 0), q = typeof R === 'number' ? R : R(t), x = A.clone().lerp(B, t).addScaledVector(u, Math.cos(w) * q).addScaledVector(v, Math.sin(w) * q);
    p.push([x.x, x.y, x.z]);
  }
  return rohr(p, r, { seg: opt.seg ?? 8, stuecke: m });
}

/** Viele gerade Fäden oder Stäbe, deren Enden einzeln gesetzt werden: Webkette, Saiten, Spinnfäden */
export class Faeden {
  readonly netz: THREE.InstancedMesh;
  private readonly o = new THREE.Object3D();
  constructor(n: number, r: number, mat: THREE.Material) {
    this.netz = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 6, 1), mat, n);
    this.netz.castShadow = this.netz.receiveShadow = true;
    this.netz.frustumCulled = false;
  }
  setze(i: number, a: V3, b: V3): void {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    this.o.position.copy(A).add(B).multiplyScalar(0.5);
    this.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l || 1));
    this.o.scale.set(1, l, 1);
    this.o.updateMatrix();
    this.netz.setMatrixAt(i, this.o.matrix);
    this.netz.instanceMatrix.needsUpdate = true;
  }
}

/** Aufgeschütteter Haufen aus einzelnen Körnern */
export function haufen(korn: Geo, mat: THREE.Material, n: number, R: number, H: number, pos: V3, w: { seed?: number; mass?: [number, number]; kern?: THREE.Material } = {}): THREE.Group {
  const z = zufall(w.seed ?? 5), g = new THREE.Group(), o: V3[] = [];
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + z() * 0.5, r = R * q * zwischen(z, 0.94, 1.04);
    o.push([pos[0] + Math.cos(a) * r, pos[1] + H * (1 - q ** 1.7) * zwischen(z, 0.95, 1.05) + 0.01, pos[2] + Math.sin(a) * r]);
  }
  g.add(streu(korn, mat, o, { seed: w.seed ?? 5, neigung: 3, mass: w.mass ?? [0.85, 1.15], schatten: true }));
  if (H > 0.05) {
    // Der Kern hat dieselbe Böschung wie die Körner darauf
    const k = new THREE.Mesh(dreh(Array.from({ length: 13 }, (_, i) => [R * 0.97 * (1 - i / 12), H * 0.97 * (1 - (0.97 * (1 - i / 12)) ** 1.7)] as P2), 40), w.kern ?? mat);
    k.receiveShadow = true;
    k.position.set(...pos);
    g.add(k);
  }
  return g;
}

/** Bild als Textur für eine beliebige Fläche mit uv von 0 bis 1 */
export function bildstoff(b: number, h: number, px: number, f: Maler, w: { grund?: string; rau?: number; metall?: number; durchsichtig?: boolean; leuchtet?: number } = {}): THREE.MeshStandardMaterial {
  const k = document.createElement('canvas');
  k.width = px;
  k.height = Math.max(1, Math.round((px * h) / b));
  const c = k.getContext('2d')!;
  if (!w.durchsichtig) {
    c.fillStyle = w.grund ?? '#e6ddc6';
    c.fillRect(0, 0, k.width, k.height);
  }
  f(c, k.width, k.height);
  const t = new THREE.CanvasTexture(k);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: w.rau ?? 0.92, metalness: w.metall ?? 0, side: THREE.DoubleSide, transparent: !!w.durchsichtig });
  if (w.leuchtet) {
    m.emissiveMap = t;
    m.emissive = new THREE.Color('#ffffff');
    m.emissiveIntensity = w.leuchtet;
  }
  return m;
}
/** Gebogene Fläche mit Bild; `f` liefert den Ort zu u, v (v = 0 unten) */
export function bildflaeche(b: number, h: number, px: number, f: Maler, ort: (u: number, v: number) => V3, w: Parameters<typeof bildstoff>[4] & { nu?: number; nv?: number } = {}): THREE.Mesh {
  const nu = w.nu ?? 40, nv = w.nv ?? 40, g = tuch(1, 1, ort, nu, nv), uv = new Float32Array((nu + 1) * (nv + 1) * 2);
  // `tuch` beginnt oben (v = 1)
  for (let j = 0, i = 0; j <= nv; j++) for (let k = 0; k <= nu; k++, i++) uv.set([k / nu, 1 - j / nv], i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, bildstoff(b, h, px, f, w));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Papierfaserung, Flecken und Schrift für Buchseiten */
export function zeilen(c: CanvasRenderingContext2D, x: number, y: number, b: number, n: number, abstand: number, farbe = '#3b3128', seed = 3, dick = 0.3): void {
  const z = zufall(seed);
  c.fillStyle = farbe;
  for (let i = 0; i < n; i++) {
    let u = x;
    const ende = x + b * (i === n - 1 ? 0.62 : zwischen(z, 0.95, 1));
    while (u < ende) {
      const l = Math.min(ende - u, zwischen(z, abstand * 0.4, abstand * 2.1));
      c.globalAlpha = zwischen(z, 0.62, 0.88);
      c.fillRect(u, y + i * abstand, l, abstand * dick);
      u += l + abstand * 0.34;
    }
  }
  c.globalAlpha = 1;
}
export function altern(c: CanvasRenderingContext2D, b: number, h: number, seed = 5, staerke = 1): void {
  const z = zufall(seed);
  for (let i = 0; i < 26; i++) {
    const x = z() * b, y = z() * h, r = zwischen(z, 0.05, 0.3) * b, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(122,92,52,${0.05 * staerke * z()})`);
    g.addColorStop(1, 'rgba(122,92,52,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, b, h);
  }
  const g = c.createRadialGradient(b / 2, h / 2, Math.min(b, h) * 0.35, b / 2, h / 2, Math.max(b, h) * 0.75);
  g.addColorStop(0, 'rgba(96,66,30,0)');
  g.addColorStop(1, `rgba(96,66,30,${0.2 * staerke})`);
  c.fillStyle = g;
  c.fillRect(0, 0, b, h);
}

/** Aufgeschlagenes Buch. Breite einer Seite 1.5, Höhe 2; liegt auf dem Boden, Kopf nach −z. */
export function buch(links: Maler, rechts: Maler, w: { einband?: string; papier?: string; dick?: number; px?: number; mass?: number; kante?: string } = {}): THREE.Group {
  const g = new THREE.Group(), B = 1.5, H = 2, D = w.dick ?? 0.2, b = new Bau();
  const woelb = (u: number): number => 0.05 + D * Math.min(1, Math.sin(Math.min(1, u * 1.7) * Math.PI * 0.5) ** 0.6) * (1 - 0.2 * u) - 0.02 * u;
  const seite = (s: 1 | -1, f: Maler): THREE.Mesh => bildflaeche(B, H, w.px ?? 900, f, (u, v) => {
    const q = s > 0 ? u : 1 - u;
    return [s * (0.012 + q * B), woelb(q), H / 2 - v * H];
  }, { grund: w.papier ?? '#e8dfc8', nu: 40, nv: 2 });
  g.add(seite(-1, links), seite(1, rechts));
  const schnitt = stoff('papier', { farbe: w.kante ?? '#cdbf9e', farbe2: '#a4926c', skala: 9, relief: 1.4 }), leder = stoff('leder', { farbe: w.einband ?? '#5a3522', farbe2: '#33190f', doppelseitig: true });
  for (const s of [-1, 1] as const) {
    // Buchblock: drei Schnittkanten
    b.nimm(tuch(1, 1, (u, v) => [s * (0.012 + u * B), 0.045 + (woelb(u) - 0.049) * v, H / 2], 40, 3), schnitt);
    b.nimm(tuch(1, 1, (u, v) => [s * (0.012 + u * B), 0.045 + (woelb(u) - 0.049) * v, -H / 2], 40, 3), schnitt);
    b.nimm(tuch(1, 1, (u, v) => [s * (0.012 + B), 0.045 + (woelb(1) - 0.049) * v, -H / 2 + u * H], 20, 3), schnitt);
    b.nimm(tuch(1, 1, (u, v) => [s * u * (B + 0.07), 0.022 + 0.02 * u * 0, -H / 2 - 0.06 + v * (H + 0.12)], 4, 4), leder);
    b.nimm(new THREE.BoxGeometry(B + 0.07, 0.04, H + 0.12), leder, [s * (B + 0.07) * 0.5, 0.022, 0]);
  }
  g.add(b.fertig());
  g.scale.setScalar(w.mass ?? 1);
  return g;
}

/** Leicht gewelltes Blatt, das auf dem Boden liegt; Breite b, Tiefe t */
export function bogen(b: number, t: number, px: number, f: Maler, w: { grund?: string; welle?: number; seed?: number; rau?: number; metall?: number } = {}): THREE.Mesh {
  const z = w.seed ?? 1, k = w.welle ?? 0.05;
  return bildflaeche(b, t, px, f, (u, v) => {
    const r = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2;
    return [(u - 0.5) * b, 0.012 + k * r ** 3 * (0.6 + 0.4 * Math.sin(u * 5 + z) * Math.cos(v * 4 + z * 2)) + k * 0.25 * (1 + Math.sin(u * 6.5 + z * 3 + v * 3)), (0.5 - v) * t];
  }, w);
}

/** Lehnt ein flaches Objekt (in der xy-Ebene, Unterkante bei y = 0) an einen dunklen Ständer */
export function lehne(b: Bau, o: THREE.Object3D, hoehe: number, neigung = 14, pos: V3 = [0, 0, 0]): void {
  const w = (neigung * Math.PI) / 180, st = stoff('metall', { farbe: '#3a4147', farbe2: '#20262b', rau: 0.5 });
  b.dazu(o, pos, [-neigung, 0, 0]);
  const h = hoehe * 0.72, y = h * Math.cos(w), zz = -h * Math.sin(w) - 0.03;
  for (const s of [-0.18, 0.18]) b.nimm(rohr([[pos[0] + s * hoehe, pos[1] + y, pos[2] + zz], [pos[0] + s * hoehe * 1.25, pos[1] + 0.02, pos[2] + zz - hoehe * 0.42]], 0.018), st);
  b.nimm(rohr([[pos[0] - 0.225 * hoehe, pos[1] + 0.02, pos[2] + zz - hoehe * 0.42], [pos[0] + 0.225 * hoehe, pos[1] + 0.02, pos[2] + zz - hoehe * 0.42]], 0.018), st);
}

/** Handumriss, Finger nach oben, Handgelenk bei y = 0, Höhe etwa 1 */
export function handform(): P2[][] {
  const finger: [number, number, number, number, number][] = [[-0.2, 0.42, -0.34, 0.74, 0.052], [-0.075, 0.5, -0.12, 0.93, 0.057], [0.04, 0.51, 0.05, 1, 0.058], [0.145, 0.46, 0.215, 0.9, 0.054]];
  const teile: P2[][] = [[[-0.12, -0.3], [0.12, -0.3], [0.13, 0], [0.24, 0.2], [0.22, 0.46], [0.1, 0.56], [-0.1, 0.55], [-0.23, 0.46], [-0.24, 0.24], [-0.14, 0]]];
  const strang = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
    const w = Math.atan2(y1 - y0, x1 - x0), o: P2[] = [];
    for (let i = 0; i <= 8; i++) o.push([x1 + Math.cos(w - Math.PI / 2 + (i / 8) * Math.PI) * r, y1 + Math.sin(w - Math.PI / 2 + (i / 8) * Math.PI) * r]);
    for (let i = 0; i <= 8; i++) o.push([x0 + Math.cos(w + Math.PI / 2 + (i / 8) * Math.PI) * r * 1.12, y0 + Math.sin(w + Math.PI / 2 + (i / 8) * Math.PI) * r * 1.12]);
    return o;
  };
  for (const f of finger) teile.push(strang(...f));
  teile.push(strang(0.17, 0.2, 0.42, 0.5, 0.062));
  return teile;
}

/** Kurve als Punktliste */
export const linie = (p: V3[], n = 40, zu = false): V3[] => weg(p, zu).getPoints(n).map((v) => [v.x, v.y, v.z]);
