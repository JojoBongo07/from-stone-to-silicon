import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rausch } from '../core/zufall.ts';
import { S, type Stoffname } from './stoff.ts';

/**
 * Geometriebaukasten. Alle Helfer liefern Geometrien mit `position`, `normal` und `aTex`
 * (Lage im Werkstoff, Faser entlang y). `Bau` fasst Teile nach Stoff zusammen, sodass ein
 * ganzes Exponat mit wenigen Zeichenaufrufen auskommt.
 */
export type V3 = [number, number, number];
export type P2 = [number, number];
export type Geo = THREE.BufferGeometry;

export const GRAD = Math.PI / 180;

/** Setzt aTex aus der Lage; `achse` ist die Faserrichtung. */
export function tex(g: Geo, achse: 'x' | 'y' | 'z' = 'y', w = 0): Geo {
  const p = g.getAttribute('position');
  const a = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const [u, v, t] = achse === 'y' ? [x, y, z] : achse === 'x' ? [y, x, z] : [x, z, y];
    a.set([u, v, t, w], i * 4);
  }
  g.setAttribute('aTex', new THREE.BufferAttribute(a, 4));
  g.deleteAttribute('uv');
  return g;
}

function bau(pos: number[], nor: number[], texd: number[], idx: number[]): Geo {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aTex', new THREE.Float32BufferAttribute(texd, 4));
  g.setIndex(idx);
  return g;
}

/** Quader mit gebrochenen Kanten */
export function kasten(
  b: number,
  h: number,
  t: number,
  fase = Math.min(b, h, t) * 0.08,
  achse: 'x' | 'y' | 'z' = laengste(b, h, t),
): Geo {
  const f = Math.min(fase, Math.min(b, h, t) * 0.49);
  return tex(f > 0 ? new RoundedBoxGeometry(b, h, t, 2, f) : new THREE.BoxGeometry(b, h, t), achse);
}
/** Einfacher Quader für große Mengen */
export const quader = (b: number, h: number, t: number, achse: 'x' | 'y' | 'z' = laengste(b, h, t)): Geo =>
  tex(new THREE.BoxGeometry(b, h, t), achse);
const laengste = (b: number, h: number, t: number): 'x' | 'y' | 'z' =>
  b >= h && b >= t ? 'x' : h >= t ? 'y' : 'z';

/** Drehkörper aus Profilpunkten [Radius, Höhe], von unten nach oben (außen). Scharfe Knicke bleiben scharf. */
export function dreh(
  profil: P2[],
  seg = 56,
  opt: { knick?: number; von?: number; bis?: number; w?: (i: number) => number } = {},
): Geo {
  const { knick = 0.62, von = 0, bis = Math.PI * 2 } = opt;
  const n = profil.length;
  const segN: P2[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dr = profil[i + 1]![0] - profil[i]![0],
      dy = profil[i + 1]![1] - profil[i]![1];
    const l = Math.hypot(dr, dy) || 1;
    segN.push([dy / l, -dr / l]);
  }
  const reihen: { r: number; y: number; n: P2; seg: number; w: number }[] = [];
  for (let i = 0; i < n - 1; i++) {
    for (const ende of [0, 1]) {
      const k = i + ende;
      const nachbar = ende === 0 ? segN[i - 1] : segN[i + 1];
      const hier = segN[i]!;
      let nn: P2 = hier;
      if (nachbar) {
        const w = Math.acos(Math.min(1, Math.max(-1, hier[0] * nachbar[0] + hier[1] * nachbar[1])));
        if (w < knick) {
          const x = hier[0] + nachbar[0],
            y = hier[1] + nachbar[1],
            l = Math.hypot(x, y) || 1;
          nn = [x / l, y / l];
        }
      }
      reihen.push({ r: Math.max(0, profil[k]![0]), y: profil[k]![1], n: nn, seg: i, w: opt.w?.(k) ?? 0 });
    }
  }
  const pos: number[] = [],
    nor: number[] = [],
    td: number[] = [],
    idx: number[] = [];
  for (const q of reihen)
    for (let j = 0; j <= seg; j++) {
      const a = von + ((bis - von) * j) / seg,
        c = Math.cos(a),
        s = Math.sin(a);
      pos.push(q.r * c, q.y, q.r * s);
      nor.push(q.n[0] * c, q.n[1], q.n[0] * s);
      td.push(q.r * c, q.y, q.r * s, q.w);
    }
  for (let i = 0; i < reihen.length; i += 2)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j,
        b = a + seg + 1;
      if (reihen[i]!.r > 1e-6) idx.push(a, b, a + 1);
      if (reihen[i + 1]!.r > 1e-6) idx.push(a + 1, b, b + 1);
    }
  if (bis - von < Math.PI * 2 - 1e-3) {
    const wand = wandprofil(profil);
    if (wand) {
      const drei = THREE.ShapeUtils.triangulateShape(
        wand.map(([r, y]) => new THREE.Vector2(r, y)),
        [],
      );
      for (const s of [-1, 1]) {
        const a = s < 0 ? von : bis,
          c = Math.cos(a),
          q = Math.sin(a),
          o = pos.length / 3;
        for (const [r, y] of wand) {
          pos.push(r * c, y, r * q);
          nor.push(-q * s, 0, c * s);
          td.push(r * c, y, r * q, 0);
        }
        for (const [i, j, k] of drei as [number, number, number][]) {
          const [u, v, w] = [wand[i]!, wand[j]!, wand[k]!],
            links = (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]) > 0;
          if (links === s > 0) idx.push(o + i, o + j, o + k);
          else idx.push(o + i, o + k, o + j);
        }
      }
    }
  }
  return bau(pos, nor, td, idx);
}

/**
 * Umschließt das Profil eine Wand, bekommt ein angeschnittener Drehkörper dort eine Schnittfläche.
 * Eine einfache Haut, etwa der Glaskolben einer Lampe, bleibt offen.
 */
function wandprofil(p: P2[]): P2[] | null {
  const a = p[0]!,
    z = p.at(-1)!;
  if (p.length < 4) return null;
  if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-6) return p.slice(0, -1);
  const hoch = Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1]));
  return a[0] < 1e-6 && z[0] < 1e-6 && Math.abs(a[1] - z[1]) < hoch * 0.3 ? p : null;
}

/** Zylinder oder Kegelstumpf mit Deckeln und kleiner Fase, Mitte im Ursprung */
export function zyl(
  r1: number,
  r2: number,
  h: number,
  seg = 40,
  fase = Math.min(r1 || r2, r2 || r1, h) * 0.06,
): Geo {
  const f = Math.min(fase, h * 0.45);
  const p: P2[] = [[0, -h / 2]];
  if (r1 > f) p.push([r1 - f, -h / 2]);
  p.push([r1, -h / 2 + f], [r2, h / 2 - f]);
  if (r2 > f) p.push([r2 - f, h / 2]);
  p.push([0, h / 2]);
  return dreh(p, seg, { knick: 0.9 });
}

/** Rohr/Hülse mit Wandstärke */
export function huelse(ra: number, ri: number, h: number, seg = 48): Geo {
  const f = Math.min((ra - ri) * 0.2, h * 0.2);
  return dreh(
    [
      [ri, -h / 2 + f],
      [ri + f, -h / 2],
      [ra - f, -h / 2],
      [ra, -h / 2 + f],
      [ra, h / 2 - f],
      [ra - f, h / 2],
      [ri + f, h / 2],
      [ri, h / 2 - f],
      [ri, -h / 2 + f],
    ],
    seg,
    { knick: 0.9 },
  );
}

/** Gefäß aus der Außenkontur; die Innenwand entsteht mit gegebener Wandstärke. */
export function gefaess(aussen: P2[], wand: number, seg = 64): Geo {
  const glatt = kurve(aussen, 34);
  const innen = glatt
    .filter(([r, y]) => r > wand * 1.05 && y > glatt[0]![1] + wand)
    .map(([r, y]): P2 => [Math.max(0, r - wand), y])
    .reverse();
  const oben = glatt[glatt.length - 1]!;
  const unten = innen[innen.length - 1]!;
  return dreh(
    [
      [0, glatt[0]![1]],
      ...glatt,
      [oben[0] - wand * 0.5, oben[1] + wand * 0.35],
      ...innen,
      [0, unten[1] - wand * 0.1],
    ],
    seg,
    { knick: 1.1 },
  );
}

/** Weiche Kurve durch 2D-Punkte */
export function kurve(punkte: P2[], n = 32): P2[] {
  const c = new THREE.CatmullRomCurve3(
    punkte.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    'centripetal',
  );
  return c.getPoints(n).map((v): P2 => [Math.max(0, v.x), v.y]);
}

export function kugel(r: number, mass: V3 = [1, 1, 1], detail = 28): Geo {
  const g = new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7));
  g.scale(...mass);
  return tex(normalenNeu(g));
}
function normalenNeu(g: Geo): Geo {
  const p = g.getAttribute('position');
  g.computeVertexNormals();
  // Naht der Kugel glätten
  const map = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    (map.get(k) ?? map.set(k, []).get(k)!).push(i);
  }
  const n = g.getAttribute('normal');
  for (const l of map.values()) {
    if (l.length < 2) continue;
    const v = new THREE.Vector3();
    for (const i of l) v.add(new THREE.Vector3().fromBufferAttribute(n, i));
    v.normalize();
    for (const i of l) n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

export const ring = (R: number, r: number, seg = 64, seg2 = 16, bogen = Math.PI * 2): Geo =>
  tex(new THREE.TorusGeometry(R, r, seg2, seg, bogen));

type Radius = number | ((t: number) => number);
interface RohrOpt {
  seg?: number;
  stuecke?: number;
  zu?: boolean;
  /** Spannung der Kurve; 0 = eckig */
  spannung?: number;
  flach?: number;
}

export function weg(punkte: V3[], zu = false, spannung = 0.5): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    punkte.map((p) => new THREE.Vector3(...p)),
    zu,
    'catmullrom',
    spannung,
  );
}

/** Schlauch entlang einer Kurve, Radius konstant oder als Funktion von 0…1, mit runden Enden */
export function rohr(punkte: V3[] | THREE.Curve<THREE.Vector3>, radius: Radius, opt: RohrOpt = {}): Geo {
  const { seg = 14, zu = false, spannung = 0.5, flach = 1 } = opt;
  const k = Array.isArray(punkte) ? weg(punkte, zu, spannung) : punkte;
  const n = opt.stuecke ?? (Array.isArray(punkte) ? Math.max(6, punkte.length * 10) : 64);
  const fr = k.computeFrenetFrames(n, zu);
  const len = k.getLength();
  const R = typeof radius === 'number' ? (): number => radius : radius;
  const pos: number[] = [],
    nor: number[] = [],
    td: number[] = [],
    idx: number[] = [];
  const v = new THREE.Vector3(),
    q = new THREE.Vector3();
  const reihe = (t: number, i: number, r: number, vor: number, kipp: number): void => {
    k.getPointAt(Math.min(1, Math.max(0, t)), v);
    const T = fr.tangents[i]!,
      N = fr.normals[i]!,
      B = fr.binormals[i]!;
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a) * flach;
      pos.push(
        v.x + r * (c * N.x + s * B.x) + T.x * vor,
        v.y + r * (c * N.y + s * B.y) + T.y * vor,
        v.z + r * (c * N.z + s * B.z) + T.z * vor,
      );
      q.set(0, 0, 0)
        .addScaledVector(N, c * flach)
        .addScaledVector(B, s / Math.max(flach, 0.01) || 0)
        .normalize()
        .multiplyScalar(Math.cos(kipp))
        .addScaledVector(T, Math.sin(kipp))
        .normalize();
      nor.push(q.x, q.y, q.z);
      td.push(r * c, t * len + vor, r * s, 0);
    }
  };
  let m = 0;
  if (!zu)
    for (const f of [0.02, 0.6]) {
      reihe(0, 0, R(0) * Math.sin(f * 1.57), -R(0) * Math.cos(f * 1.57) * 0.55, -1.4 + f);
      m++;
    }
  for (let i = 0; i <= n; i++) {
    reihe(i / n, i, R(i / n), 0, 0);
    m++;
  }
  if (!zu)
    for (const f of [0.6, 0.02]) {
      reihe(1, n, R(1) * Math.sin(f * 1.57), R(1) * Math.cos(f * 1.57) * 0.55, 1.4 - f);
      m++;
    }
  for (let i = 0; i < m - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j,
        b = a + seg + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  return bau(pos, nor, td, idx);
}

/** Gedrehtes Seil aus mehreren Litzen */
export function strang(
  punkte: V3[] | THREE.Curve<THREE.Vector3>,
  r: number,
  opt: { litzen?: number; gang?: number; zu?: boolean; spannung?: number; seg?: number } = {},
): Geo {
  const { litzen = 3, gang = r * 7, zu = false, spannung = 0.5, seg = 7 } = opt;
  const k = Array.isArray(punkte) ? weg(punkte, zu, spannung) : punkte;
  const len = k.getLength();
  const n = Math.min(900, Math.max(12, Math.round((len / gang) * 9)));
  const fr = k.computeFrenetFrames(n, zu);
  const teile: Geo[] = [];
  const v = new THREE.Vector3();
  for (let l = 0; l < litzen; l++) {
    const pkt: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      k.getPointAt(i / n, v);
      const a = (l / litzen) * Math.PI * 2 + ((i / n) * len * Math.PI * 2) / gang;
      pkt.push(
        v
          .clone()
          .addScaledVector(fr.normals[i]!, Math.cos(a) * r * 0.52)
          .addScaledVector(fr.binormals[i]!, Math.sin(a) * r * 0.52),
      );
    }
    teile.push(rohr(new Polylinie(pkt), r * 0.56, { seg, stuecke: n }));
  }
  return verbinde(teile);
}
/** Kurve aus dichten Stützpunkten, gleichmäßig parametrisiert */
class Polylinie extends THREE.Curve<THREE.Vector3> {
  readonly p: THREE.Vector3[];
  constructor(p: THREE.Vector3[]) {
    super();
    this.p = p;
  }
  override getPoint(t: number, ziel = new THREE.Vector3()): THREE.Vector3 {
    const x = Math.min(0.999999, Math.max(0, t)) * (this.p.length - 1),
      i = Math.floor(x);
    return ziel.copy(this.p[i]!).lerp(this.p[i + 1]!, x - i);
  }
  override getPointAt(t: number, z?: THREE.Vector3): THREE.Vector3 {
    return this.getPoint(t, z);
  }
  override getTangentAt(t: number, z?: THREE.Vector3): THREE.Vector3 {
    return this.getTangent(t, z);
  }
}

/** Flächige Form mit Tiefe, mittig in z. Rundungen werden geglättet, Kanten gefast. */
export function extr(
  form: P2[] | THREE.Shape,
  tiefe: number,
  opt: { fase?: number; loecher?: P2[][]; rund?: number; achse?: 'x' | 'y' | 'z' } = {},
): Geo {
  const { fase = 0, loecher = [], rund = 24 } = opt;
  const s =
    form instanceof THREE.Shape ? form : new THREE.Shape(form.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const l of loecher) s.holes.push(new THREE.Path(l.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(1e-4, tiefe - 2 * fase),
    bevelEnabled: fase > 0,
    bevelSize: fase,
    bevelOffset: -fase,
    bevelThickness: fase,
    bevelSegments: 2,
    curveSegments: rund,
  });
  g.translate(0, 0, -(tiefe - 2 * fase) / 2);
  g.clearGroups();
  g.deleteAttribute('uv');
  return tex(toCreasedNormals(g, 0.7), opt.achse ?? 'y');
}

export function kreis(r: number, n = 48, x = 0, y = 0): P2[] {
  return Array.from({ length: n }, (_, i): P2 => [
    x + r * Math.cos((i / n) * Math.PI * 2),
    y + r * Math.sin((i / n) * Math.PI * 2),
  ]);
}
export const rechteck = (b: number, h: number, x = 0, y = 0): P2[] => [
  [x - b / 2, y - h / 2],
  [x + b / 2, y - h / 2],
  [x + b / 2, y + h / 2],
  [x - b / 2, y + h / 2],
];

/** Rechteck mit runden Ecken */
export function rundeck(b: number, h: number, r: number, x = 0, y = 0, n = 7): P2[] {
  const p: P2[] = [];
  for (const [sx, sy, w] of [
    [1, 1, 0],
    [-1, 1, 90],
    [-1, -1, 180],
    [1, -1, 270],
  ] as V3[])
    for (let i = 0; i <= n; i++) {
      const a = (w + (i / n) * 90) * GRAD;
      p.push([x + sx * (b / 2 - r) + r * Math.cos(a), y + sy * (h / 2 - r) + r * Math.sin(a)]);
    }
  return p;
}

/** Zahnradkontur; `spitz` 0…1 von breiten zu dreieckigen Zähnen (Antike) */
export function zahnrad(z: number, r: number, tiefe: number, spitz = 0.2): P2[] {
  const p: P2[] = [];
  const u = (Math.PI * 2) / z;
  const f = 0.25 * (1 - spitz);
  for (let i = 0; i < z; i++)
    for (const [a, rr] of [
      [-0.5 + f * 0.6, r - tiefe],
      [-f * 0.8, r],
      [f * 0.8, r],
      [0.5 - f * 0.6, r - tiefe],
    ] as P2[])
      p.push([rr * Math.cos((i + a) * u), rr * Math.sin((i + a) * u)]);
  return p;
}

/** Fläche aus einer Funktion (u, v ∈ 0…1) → Ort; für Segel, Tuch, Papier, Gelände */
export function tuch(
  b: number,
  h: number,
  f: (u: number, v: number) => V3,
  nu = 24,
  nv = 24,
  w?: (u: number, v: number) => number,
): Geo {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = g.getAttribute('position');
  const td = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = p.getY(i) + 0.5;
    p.setXYZ(i, ...f(u, v));
    td.set([u * b, v * h, 0, w?.(u, v) ?? 0], i * 4);
  }
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  g.setAttribute('aTex', new THREE.BufferAttribute(td, 4));
  return g;
}

/** Natürliche Unregelmäßigkeit entlang der Normalen */
export function unruhe(g: Geo, staerke: number, dichte = 3, seed = 1): Geo {
  const p = g.getAttribute('position'),
    n = g.getAttribute('normal');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const d =
      (rausch(x * dichte + seed * 7.3, y * dichte + seed, z * dichte - seed * 3.1) - 0.5) * 2 * staerke;
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  return normalenNeu(g);
}

/** Freie Verformung; Normalen werden neu berechnet. */
export function verforme(g: Geo, f: (v: THREE.Vector3) => void): Geo {
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    f(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return normalenNeu(g);
}

/** Fester Zusatzwert w (Ruß, Bewuchs, Glut) */
export function zusatz(g: Geo, w: number | ((x: number, y: number, z: number) => number)): Geo {
  const a = g.getAttribute('aTex'),
    p = g.getAttribute('position');
  for (let i = 0; i < a.count; i++) a.setW(i, typeof w === 'number' ? w : w(p.getX(i), p.getY(i), p.getZ(i)));
  return g;
}

export function lege(g: Geo, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], mass: number | V3 = 1): Geo {
  const m = matrix(pos, rot, mass);
  g.applyMatrix4(m);
  if (m.determinant() < 0 && g.index) {
    const i = g.index;
    for (let k = 0; k < i.count; k += 3) {
      const a = i.getX(k);
      i.setX(k, i.getX(k + 1));
      i.setX(k + 1, a);
    }
  }
  return g;
}
const matrix = (pos: V3, rot: V3, mass: number | V3): THREE.Matrix4 =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * GRAD, rot[1] * GRAD, rot[2] * GRAD)),
    typeof mass === 'number' ? new THREE.Vector3(mass, mass, mass) : new THREE.Vector3(...mass),
  );

export function verbinde(teile: Geo[]): Geo {
  let nv = 0,
    ni = 0;
  for (const g of teile) {
    nv += g.getAttribute('position').count;
    ni += g.index ? g.index.count : g.getAttribute('position').count;
  }
  const pos = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    td = new Float32Array(nv * 4);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0,
    k = 0;
  for (const g of teile) {
    if (!g.getAttribute('aTex')) tex(g);
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      t = g.getAttribute('aTex');
    pos.set(p.array as Float32Array, v * 3);
    nor.set(n.array as Float32Array, v * 3);
    td.set(t.array as Float32Array, v * 4);
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.getX(i) + v;
    else for (let i = 0; i < p.count; i++) idx[k++] = i + v;
    v += p.count;
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aTex', new THREE.BufferAttribute(td, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

export const verschweisse = (g: Geo): Geo => mergeVertices(g, 1e-5);

type StoffAngabe = Stoffname | THREE.Material;

export class Bau {
  private teile = new Map<THREE.Material, Geo[]>();
  private kinder: THREE.Object3D[] = [];
  private zaehler = 0;

  /** Fügt ein Teil hinzu. Winkel in Grad. */
  nimm(g: Geo, st: StoffAngabe, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], mass: number | V3 = 1): this {
    const m = typeof st === 'string' ? S[st]() : st;
    if (!g.getAttribute('aTex')) tex(g);
    // Jedes Teil sitzt an einer anderen Stelle des Werkstoffs
    const a = g.getAttribute('aTex');
    const z = ++this.zaehler;
    const dx = Math.sin(z * 12.9) * 3,
      dy = Math.sin(z * 78.2) * 5,
      dz = Math.sin(z * 37.7) * 3;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) + dx, a.getY(i) + dy, a.getZ(i) + dz);
    (this.teile.get(m) ?? this.teile.set(m, []).get(m)!).push(lege(g, pos, rot, mass));
    return this;
  }
  /** Teil ohne Versatz im Werkstoff, z. B. für Mauerwerk über mehrere Körper hinweg */
  nimmPlan(g: Geo, st: StoffAngabe, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], mass: number | V3 = 1): this {
    const m = typeof st === 'string' ? S[st]() : st;
    lege(g, pos, rot, mass);
    (this.teile.get(m) ?? this.teile.set(m, []).get(m)!).push(tex(g));
    return this;
  }
  /** Eigenständige Untergruppe, etwa für bewegte Teile */
  teil(name: string, f: (b: Bau) => void, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]): THREE.Group {
    const b = new Bau();
    f(b);
    const g = b.fertig();
    g.name = name;
    g.position.set(...pos);
    g.rotation.set(rot[0] * GRAD, rot[1] * GRAD, rot[2] * GRAD);
    this.kinder.push(g);
    return g;
  }
  dazu(o: THREE.Object3D, pos?: V3, rot?: V3, mass?: number): this {
    if (pos) o.position.set(...pos);
    if (rot) o.rotation.set(rot[0] * GRAD, rot[1] * GRAD, rot[2] * GRAD);
    if (mass) o.scale.setScalar(mass);
    this.kinder.push(o);
    return this;
  }
  fertig(): THREE.Group {
    const g = new THREE.Group();
    for (const [m, l] of this.teile) {
      const mesh = new THREE.Mesh(verbinde(l), m);
      const klar = m.transparent;
      mesh.castShadow = !klar;
      mesh.receiveShadow = !klar;
      if (klar) mesh.renderOrder = 2;
      g.add(mesh);
    }
    if (this.kinder.length) g.add(...this.kinder);
    this.teile.clear();
    return g;
  }
}

/** Wiederholt einen Aufruf im Kreis; Winkel in Grad */
export function rundum(n: number, f: (winkel: number, i: number) => void, start = 0): void {
  for (let i = 0; i < n; i++) f(start + (i * 360) / n, i);
}
export const polar = (r: number, winkel: number, y = 0): V3 => [
  r * Math.cos(winkel * GRAD),
  y,
  r * Math.sin(winkel * GRAD),
];

/** Beschriftete oder gezeichnete Fläche: `f` zeichnet auf ein Canvas mit b×h Pixeln. */
export function blatt(
  b: number,
  h: number,
  px: number,
  f: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  opt: { rau?: number; farbe?: string; metall?: number; leuchtend?: number } = {},
): THREE.Mesh {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = Math.round((px * h) / b);
  const c = cv.getContext('2d')!;
  c.fillStyle = opt.farbe ?? '#e6ddc6';
  c.fillRect(0, 0, cv.width, cv.height);
  f(c, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({
    map: t,
    roughness: opt.rau ?? 0.92,
    metalness: opt.metall ?? 0,
    side: THREE.DoubleSide,
  });
  if (opt.leuchtend) {
    m.emissiveMap = t;
    m.emissive = new THREE.Color('#ffffff');
    m.emissiveIntensity = opt.leuchtend;
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(b, h, 24, 24), m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
