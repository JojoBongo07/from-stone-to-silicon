import * as THREE from 'three';
import { zufall, zwischen } from '../core/zufall.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  kasten,
  rohr,
  rundeck,
  tuch,
  weg,
  type Geo,
  type P2,
  type V3,
} from '../three/kit.ts';
import { streu } from '../three/landschaft.ts';
import { stoff } from '../three/stoff.ts';

export type Maler = (c: CanvasRenderingContext2D, b: number, h: number) => void;

/** Windungen um eine Achse von a nach b: Schnur, Draht, Bindung */
export function wickel(
  a: V3,
  b: V3,
  R: number | ((t: number) => number),
  n: number,
  r: number,
  opt: { von?: number; seg?: number } = {},
): Geo {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    d = B.clone().sub(A).normalize();
  const u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0)
      .cross(d)
      .normalize(),
    v = d.clone().cross(u),
    m = Math.max(12, Math.round(n * 16)),
    p: V3[] = [];
  for (let i = 0; i <= m; i++) {
    const t = i / m,
      w = t * n * Math.PI * 2 + (opt.von ?? 0),
      q = typeof R === 'number' ? R : R(t),
      x = A.clone()
        .lerp(B, t)
        .addScaledVector(u, Math.cos(w) * q)
        .addScaledVector(v, Math.sin(w) * q);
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
    // Noch nicht gesetzte Fäden bleiben unsichtbar
    for (let i = 0; i < n; i++) this.netz.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
  }
  /** dick: Vielfaches des Halbmessers */
  setze(i: number, a: V3, b: V3, dick = 1): void {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      d = B.clone().sub(A),
      l = d.length();
    this.o.position.copy(A).add(B).multiplyScalar(0.5);
    this.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l || 1));
    this.o.scale.set(dick, l, dick);
    this.o.updateMatrix();
    this.netz.setMatrixAt(i, this.o.matrix);
    this.netz.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Wie `tuch`, aber später neu formbar: Gelände, Bleche, Wasserflächen. Mit `schnitt` liegt die Maserung
 * fest in der x-y-Ebene, damit sie sich auf Schnittflächen nicht mit der Form dehnt.
 */
export function formbar(
  b: number,
  h: number,
  f: (u: number, v: number) => V3,
  nu: number,
  nv: number,
  schnitt = false,
): { geo: Geo; form: (f: (u: number, v: number) => V3) => void } {
  const geo = tuch(b, h, f, nu, nv);
  const form = (f: (u: number, v: number) => V3): void => {
    const p = geo.getAttribute('position'),
      t = geo.getAttribute('aTex');
    for (let j = 0, i = 0; j <= nv; j++)
      for (let k = 0; k <= nu; k++, i++) {
        const q = f(k / nu, 1 - j / nv);
        p.setXYZ(i, ...q);
        if (schnitt) t.setXY(i, q[0], q[1]);
      }
    p.needsUpdate = true;
    if (schnitt) t.needsUpdate = true;
    geo.computeVertexNormals();
  };
  if (schnitt) form(f);
  return { geo, form };
}

/** Aufgeschütteter Haufen aus einzelnen Körnern */
export function haufen(
  korn: Geo,
  mat: THREE.Material,
  n: number,
  R: number,
  H: number,
  pos: V3,
  w: { seed?: number; mass?: [number, number]; kern?: THREE.Material } = {},
): THREE.Group {
  const z = zufall(w.seed ?? 5),
    g = new THREE.Group(),
    o: V3[] = [];
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt((i + 0.5) / n),
      a = i * 2.39996 + z() * 0.5,
      r = R * q * zwischen(z, 0.94, 1.04);
    o.push([
      pos[0] + Math.cos(a) * r,
      pos[1] + H * (1 - q ** 1.7) * zwischen(z, 0.95, 1.05) + 0.01,
      pos[2] + Math.sin(a) * r,
    ]);
  }
  g.add(streu(korn, mat, o, { seed: w.seed ?? 5, neigung: 3, mass: w.mass ?? [0.85, 1.15], schatten: true }));
  if (H > 0.05) {
    // Der Kern hat dieselbe Böschung wie die Körner darauf
    const k = new THREE.Mesh(
      dreh(
        Array.from(
          { length: 13 },
          (_, i) => [R * 0.97 * (1 - i / 12), H * 0.97 * (1 - (0.97 * (1 - i / 12)) ** 1.7)] as P2,
        ),
        40,
      ),
      w.kern ?? mat,
    );
    k.receiveShadow = true;
    k.position.set(...pos);
    g.add(k);
  }
  return g;
}

/** Bild als Textur für eine beliebige Fläche mit uv von 0 bis 1 */
export function bildstoff(
  b: number,
  h: number,
  px: number,
  f: Maler,
  w: { grund?: string; rau?: number; metall?: number; durchsichtig?: boolean; leuchtet?: number } = {},
): THREE.MeshStandardMaterial {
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
  const m = new THREE.MeshStandardMaterial({
    map: t,
    roughness: w.rau ?? 0.92,
    metalness: w.metall ?? 0,
    side: THREE.DoubleSide,
    transparent: !!w.durchsichtig,
  });
  if (w.leuchtet) {
    m.emissiveMap = t;
    m.emissive = new THREE.Color('#ffffff');
    m.emissiveIntensity = w.leuchtet;
  }
  return m;
}
/** Gebogene Fläche mit Bildkoordinaten; `ort` liefert den Ort zu u, v (v = 0 unten) */
export function bildnetz(ort: (u: number, v: number) => V3, nu = 40, nv = 40): Geo {
  const g = tuch(1, 1, ort, nu, nv),
    uv = new Float32Array((nu + 1) * (nv + 1) * 2);
  // `tuch` beginnt oben (v = 1)
  for (let j = 0, i = 0; j <= nv; j++) for (let k = 0; k <= nu; k++, i++) uv.set([k / nu, 1 - j / nv], i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/** Gebogene Fläche mit Bild */
export function bildflaeche(
  b: number,
  h: number,
  px: number,
  f: Maler,
  ort: (u: number, v: number) => V3,
  w: Parameters<typeof bildstoff>[4] & { nu?: number; nv?: number } = {},
): THREE.Mesh {
  const m = new THREE.Mesh(bildnetz(ort, w.nu, w.nv), bildstoff(b, h, px, f, w));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Papierfaserung, Flecken und Schrift für Buchseiten */
export function zeilen(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  b: number,
  n: number,
  abstand: number,
  farbe = '#3b3128',
  seed = 3,
  dick = 0.3,
): void {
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
    const x = z() * b,
      y = z() * h,
      r = zwischen(z, 0.05, 0.3) * b,
      g = c.createRadialGradient(x, y, 0, x, y, r);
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
export function buch(
  links: Maler,
  rechts: Maler,
  w: { einband?: string; papier?: string; dick?: number; px?: number; mass?: number; kante?: string } = {},
): THREE.Group {
  const g = new THREE.Group(),
    B = 1.5,
    H = 2,
    D = w.dick ?? 0.2,
    b = new Bau();
  const woelb = (u: number): number =>
    0.05 + D * Math.min(1, Math.sin(Math.min(1, u * 1.7) * Math.PI * 0.5) ** 0.6) * (1 - 0.2 * u) - 0.02 * u;
  const seite = (s: 1 | -1, f: Maler): THREE.Mesh =>
    bildflaeche(
      B,
      H,
      w.px ?? 900,
      f,
      (u, v) => {
        const q = s > 0 ? u : 1 - u;
        return [s * (0.012 + q * B), woelb(q), H / 2 - v * H];
      },
      { grund: w.papier ?? '#e8dfc8', nu: 40, nv: 2 },
    );
  g.add(seite(-1, links), seite(1, rechts));
  const schnitt = stoff('papier', { farbe: w.kante ?? '#cdbf9e', farbe2: '#a4926c', skala: 9, relief: 1.4 }),
    leder = stoff('leder', { farbe: w.einband ?? '#5a3522', farbe2: '#33190f', doppelseitig: true });
  for (const s of [-1, 1] as const) {
    // Buchblock: drei Schnittkanten
    b.nimm(
      tuch(1, 1, (u, v) => [s * (0.012 + u * B), 0.045 + (woelb(u) - 0.049) * v, H / 2], 40, 3),
      schnitt,
    );
    b.nimm(
      tuch(1, 1, (u, v) => [s * (0.012 + u * B), 0.045 + (woelb(u) - 0.049) * v, -H / 2], 40, 3),
      schnitt,
    );
    b.nimm(
      tuch(1, 1, (u, v) => [s * (0.012 + B), 0.045 + (woelb(1) - 0.049) * v, -H / 2 + u * H], 20, 3),
      schnitt,
    );
    b.nimm(
      tuch(1, 1, (u, v) => [s * u * (B + 0.07), 0.022 + 0.02 * u * 0, -H / 2 - 0.06 + v * (H + 0.12)], 4, 4),
      leder,
    );
    b.nimm(new THREE.BoxGeometry(B + 0.07, 0.04, H + 0.12), leder, [s * (B + 0.07) * 0.5, 0.022, 0]);
  }
  g.add(b.fertig());
  g.scale.setScalar(w.mass ?? 1);
  return g;
}

/** Leicht gewelltes Blatt, das auf dem Boden liegt; Breite b, Tiefe t */
export function bogen(
  b: number,
  t: number,
  px: number,
  f: Maler,
  w: { grund?: string; welle?: number; seed?: number; rau?: number; metall?: number } = {},
): THREE.Mesh {
  const z = w.seed ?? 1,
    k = w.welle ?? 0.05;
  return bildflaeche(
    b,
    t,
    px,
    f,
    (u, v) => {
      const r = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2;
      return [
        (u - 0.5) * b,
        0.012 +
          k * r ** 3 * (0.6 + 0.4 * Math.sin(u * 5 + z) * Math.cos(v * 4 + z * 2)) +
          k * 0.25 * (1 + Math.sin(u * 6.5 + z * 3 + v * 3)),
        (0.5 - v) * t,
      ];
    },
    w,
  );
}

/** Lehnt ein flaches Objekt (in der xy-Ebene, Unterkante bei y = 0) an einen dunklen Ständer */
export function lehne(b: Bau, o: THREE.Object3D, hoehe: number, neigung = 14, pos: V3 = [0, 0, 0]): void {
  const w = (neigung * Math.PI) / 180,
    st = stoff('metall', { farbe: '#3a4147', farbe2: '#20262b', rau: 0.5 });
  b.dazu(o, pos, [-neigung, 0, 0]);
  const h = hoehe * 0.72,
    y = h * Math.cos(w),
    zz = -h * Math.sin(w) - 0.03;
  for (const s of [-0.18, 0.18])
    b.nimm(
      rohr(
        [
          [pos[0] + s * hoehe, pos[1] + y, pos[2] + zz],
          [pos[0] + s * hoehe * 1.25, pos[1] + 0.02, pos[2] + zz - hoehe * 0.42],
        ],
        0.018,
      ),
      st,
    );
  b.nimm(
    rohr(
      [
        [pos[0] - 0.225 * hoehe, pos[1] + 0.02, pos[2] + zz - hoehe * 0.42],
        [pos[0] + 0.225 * hoehe, pos[1] + 0.02, pos[2] + zz - hoehe * 0.42],
      ],
      0.018,
    ),
    st,
  );
}

/** Handumriss, Finger nach oben, Handgelenk bei y = 0, Höhe etwa 1 */
export function handform(): P2[][] {
  const finger: [number, number, number, number, number][] = [
    [-0.2, 0.42, -0.34, 0.74, 0.052],
    [-0.075, 0.5, -0.12, 0.93, 0.057],
    [0.04, 0.51, 0.05, 1, 0.058],
    [0.145, 0.46, 0.215, 0.9, 0.054],
  ];
  const teile: P2[][] = [
    [
      [-0.12, -0.3],
      [0.12, -0.3],
      [0.13, 0],
      [0.24, 0.2],
      [0.22, 0.46],
      [0.1, 0.56],
      [-0.1, 0.55],
      [-0.23, 0.46],
      [-0.24, 0.24],
      [-0.14, 0],
    ],
  ];
  const strang = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
    const w = Math.atan2(y1 - y0, x1 - x0),
      o: P2[] = [];
    for (let i = 0; i <= 8; i++)
      o.push([
        x1 + Math.cos(w - Math.PI / 2 + (i / 8) * Math.PI) * r,
        y1 + Math.sin(w - Math.PI / 2 + (i / 8) * Math.PI) * r,
      ]);
    for (let i = 0; i <= 8; i++)
      o.push([
        x0 + Math.cos(w + Math.PI / 2 + (i / 8) * Math.PI) * r * 1.12,
        y0 + Math.sin(w + Math.PI / 2 + (i / 8) * Math.PI) * r * 1.12,
      ]);
    return o;
  };
  for (const f of finger) teile.push(strang(...f));
  teile.push(strang(0.17, 0.2, 0.42, 0.5, 0.062));
  return teile;
}

/** Kurve als Punktliste */
export const linie = (p: V3[], n = 40, zu = false): V3[] =>
  weg(p, zu)
    .getPoints(n)
    .map((v) => [v.x, v.y, v.z]);

/**
 * Oberfläche mit eingedrückter oder erhabener Zeichnung. Der Maler beginnt auf mittlerem Grau;
 * Schwarz liegt um `tiefe` darunter, Weiß darüber. `ort` bekommt u, v (v = 1 oben) und den Versatz.
 */
export function relief(
  b: number,
  h: number,
  px: number,
  tiefe: number,
  f: Maler,
  ort: (u: number, v: number, d: number) => V3,
  w: { nu?: number; weich?: number; dunkel?: number } = {},
): Geo {
  const k = document.createElement('canvas'),
    B = (k.width = px),
    H = (k.height = Math.max(2, Math.round((px * h) / b))),
    c = k.getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = '#808080';
  c.fillRect(0, 0, B, H);
  f(c, B, H);
  const roh = c.getImageData(0, 0, B, H).data,
    r = Math.max(1, Math.round(w.weich ?? px / 340));
  let a = new Float32Array(B * H),
    q = new Float32Array(B * H);
  for (let i = 0; i < a.length; i++) a[i] = roh[i * 4]! / 127.5 - 1;
  // Zweimal in beide Richtungen mitteln, damit die Kanten weich in den Ton gehen
  for (let lauf = 0; lauf < 4; lauf++) {
    const quer = lauf % 2 === 0,
      n = quer ? B : H,
      m = quer ? H : B,
      s = quer ? 1 : B,
      t = quer ? B : 1;
    for (let j = 0; j < m; j++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += a[j * t + Math.min(n - 1, Math.max(0, i)) * s]!;
      for (let i = 0; i < n; i++) {
        q[j * t + i * s] = sum / (2 * r + 1);
        sum += a[j * t + Math.min(n - 1, i + r + 1) * s]! - a[j * t + Math.max(0, i - r) * s]!;
      }
    }
    [a, q] = [q, a];
  }
  const nu = w.nu ?? 220,
    nv = Math.round((nu * h) / b),
    an = (u: number, v: number): number =>
      a[Math.min(H - 1, Math.round((1 - v) * (H - 1))) * B + Math.min(B - 1, Math.round(u * (B - 1)))]!;
  // Rillen werden im Stoff „ton“ dunkler, wie mit Staub gefüllt
  return tuch(
    b,
    h,
    (u, v) => ort(u, v, an(u, v) * tiefe),
    nu,
    nv,
    (u, v) => Math.max(0, -an(u, v)) * (w.dunkel ?? 0.8),
  );
}
/** Kissenförmige Tontafel, liegt auf dem Boden, Kopf nach −z */
export function tafel(
  b: number,
  t: number,
  h: number,
  px: number,
  tiefe: number,
  f: Maler,
  w: { nu?: number; weich?: number; dunkel?: number; eck?: number } = {},
): Geo {
  const e = w.eck ?? 7,
    rand = (q: number): number => Math.max(0, 1 - Math.abs(2 * q - 1) ** e) ** 0.42;
  return relief(
    b,
    t,
    px,
    tiefe,
    f,
    (u, v, d) => {
      const k = rand(u) * rand(v);
      return [
        (u - 0.5) * b * (0.95 + 0.05 * rand(v)),
        h * k + d * Math.min(1, k * 1.6),
        (0.5 - v) * t * (0.95 + 0.05 * rand(u)),
      ];
    },
    w,
  );
}
/** Relief auf runder Scheibe (Münze, Siegel, Formhälfte), liegt auf dem Boden */
export function scheibenrelief(
  r: number,
  h: number,
  px: number,
  tiefe: number,
  f: Maler,
  w: { nu?: number; weich?: number; dunkel?: number; unrund?: number } = {},
): Geo {
  return relief(
    2,
    2,
    px,
    tiefe,
    f,
    (u, v, d) => {
      // Quadrat gleichmäßig auf die Kreisscheibe abbilden
      const x = 2 * u - 1,
        y = 2 * v - 1,
        X = x * Math.sqrt(1 - (y * y) / 2),
        Y = y * Math.sqrt(1 - (x * x) / 2),
        q = Math.min(1, Math.hypot(X, Y)),
        W = Math.atan2(Y, X),
        R = r * (1 + (w.unrund ?? 0) * (Math.sin(W * 3 + 1) + 0.6 * Math.sin(W * 5 + 2)));
      const k = Math.max(0, 1 - q ** 14) ** 0.5;
      return [X * R, h * k + d * k, -Y * R];
    },
    w,
  );
}
/** Keil des Schreibgriffels, Kopf bei x, y; `w` = Richtung in Grad */
export function keil(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  l: number,
  w: number,
  breit = 0.46,
): void {
  c.save();
  c.translate(x, y);
  c.rotate((w * Math.PI) / 180);
  const g = c.createLinearGradient(-l * 0.1, 0, l, 0),
    k = l * breit * 0.5;
  g.addColorStop(0, '#000');
  g.addColorStop(0.35, '#161616');
  g.addColorStop(1, '#5a5a5a');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-l * 0.06, -k);
  c.lineTo(l * 0.3, -k * 0.24);
  c.lineTo(l, -k * 0.1);
  c.lineTo(l, k * 0.1);
  c.lineTo(l * 0.3, k * 0.24);
  c.lineTo(-l * 0.06, k);
  c.closePath();
  c.fill();
  c.restore();
}
/** Zahl unter 60 in Keilschrift; liefert die Breite */
export function keilzahl(c: CanvasRenderingContext2D, x: number, y: number, s: number, n: number): number {
  const zehner = Math.floor(n / 10),
    einer = n % 10;
  let u = x;
  for (let i = 0; i < zehner; i++) {
    // Winkelhaken; ab vier in zwei Reihen
    const zeile = zehner > 3 ? Math.floor(i / 3) : 0,
      sp = zehner > 3 ? i % 3 : i,
      k = zehner > 3 ? 0.62 : 1,
      X = x + sp * s * 0.42 * k + zeile * s * 0.14,
      Y = y + (zehner > 3 ? (zeile - 0.5) * s * 0.52 : 0);
    c.fillStyle = '#0a0a0a';
    c.beginPath();
    c.moveTo(X, Y);
    c.lineTo(X + s * 0.42 * k, Y - s * 0.36 * k);
    c.lineTo(X + s * 0.24 * k, Y);
    c.lineTo(X + s * 0.42 * k, Y + s * 0.36 * k);
    c.closePath();
    c.fill();
    u = Math.max(u, X + s * 0.46 * k);
  }
  if (einer) {
    const reihen = Math.ceil(einer / 3),
      h = (s * 1.05) / reihen;
    for (let i = 0; i < einer; i++)
      keil(
        c,
        u + s * 0.12 + (i % 3) * s * 0.27,
        y - s * 0.44 + Math.floor(i / 3) * h,
        h * 0.92,
        90,
        0.5 * Math.min(1.7, reihen * 0.9),
      );
    u += s * 0.12 + Math.min(3, einer) * s * 0.27;
  }
  return u - x;
}

/** Ebenes Bild in der xy-Ebene, das sich neu zeichnen lässt */
export function schirm(
  b: number,
  h: number,
  px: number,
  w: Parameters<typeof bildstoff>[4] = {},
): { mesh: THREE.Mesh; male: (f: Maler) => void } {
  const m = bildstoff(b, h, px, () => undefined, w),
    k = m.map!.image as HTMLCanvasElement,
    c = k.getContext('2d')!;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(b, h), m);
  return {
    mesh,
    male: (f) => {
      if (w.durchsichtig) c.clearRect(0, 0, k.width, k.height);
      else {
        c.fillStyle = w.grund ?? '#e6ddc6';
        c.fillRect(0, 0, k.width, k.height);
      }
      f(c, k.width, k.height);
      m.map!.needsUpdate = true;
    },
  };
}

/** Einfache chinesische Schriftzeichen als Striche im Einheitsquadrat; so hängt nichts an installierten Schriften */
const STRICHE: Record<string, number[][]> = {
  大: [
    [0.1, 0.35, 0.9, 0.35],
    [0.5, 0.08, 0.48, 0.4, 0.12, 0.95],
    [0.5, 0.4, 0.9, 0.95],
  ],
  天: [
    [0.2, 0.15, 0.8, 0.15],
    [0.1, 0.42, 0.9, 0.42],
    [0.5, 0.15, 0.47, 0.48, 0.12, 0.95],
    [0.52, 0.45, 0.9, 0.95],
  ],
  人: [
    [0.5, 0.08, 0.44, 0.5, 0.1, 0.95],
    [0.47, 0.42, 0.9, 0.95],
  ],
  日: [
    [0.25, 0.1, 0.25, 0.9, 0.75, 0.9, 0.75, 0.1, 0.25, 0.1],
    [0.25, 0.5, 0.75, 0.5],
  ],
  月: [
    [0.3, 0.08, 0.3, 0.6, 0.15, 0.95],
    [0.3, 0.08, 0.78, 0.08, 0.78, 0.95, 0.65, 0.88],
    [0.3, 0.35, 0.78, 0.35],
    [0.3, 0.62, 0.78, 0.62],
  ],
  山: [
    [0.5, 0.1, 0.5, 0.85],
    [0.15, 0.4, 0.15, 0.85, 0.85, 0.85, 0.85, 0.4],
  ],
  水: [
    [0.5, 0.06, 0.5, 0.92, 0.4, 0.85],
    [0.12, 0.35, 0.4, 0.35, 0.12, 0.8],
    [0.85, 0.2, 0.56, 0.42, 0.9, 0.85],
  ],
  木: [
    [0.1, 0.32, 0.9, 0.32],
    [0.5, 0.06, 0.5, 0.95],
    [0.48, 0.34, 0.1, 0.78],
    [0.52, 0.34, 0.9, 0.78],
  ],
  王: [
    [0.18, 0.14, 0.82, 0.14],
    [0.24, 0.5, 0.76, 0.5],
    [0.12, 0.88, 0.88, 0.88],
    [0.5, 0.14, 0.5, 0.88],
  ],
  田: [
    [0.18, 0.14, 0.18, 0.88, 0.82, 0.88, 0.82, 0.14, 0.18, 0.14],
    [0.18, 0.5, 0.82, 0.5],
    [0.5, 0.14, 0.5, 0.88],
  ],
  中: [
    [0.2, 0.25, 0.2, 0.62, 0.8, 0.62, 0.8, 0.25, 0.2, 0.25],
    [0.5, 0.04, 0.5, 0.96],
  ],
  土: [
    [0.25, 0.4, 0.75, 0.4],
    [0.5, 0.1, 0.5, 0.88],
    [0.1, 0.88, 0.9, 0.88],
  ],
  石: [
    [0.1, 0.14, 0.9, 0.14],
    [0.46, 0.14, 0.1, 0.62],
    [0.36, 0.48, 0.36, 0.92, 0.82, 0.92, 0.82, 0.48, 0.36, 0.48],
  ],
  白: [
    [0.5, 0.02, 0.42, 0.2],
    [0.24, 0.2, 0.24, 0.92, 0.78, 0.92, 0.78, 0.2, 0.24, 0.2],
    [0.24, 0.55, 0.78, 0.55],
  ],
  生: [
    [0.3, 0.1, 0.14, 0.38],
    [0.25, 0.28, 0.86, 0.28],
    [0.2, 0.56, 0.8, 0.56],
    [0.1, 0.9, 0.9, 0.9],
    [0.52, 0.06, 0.52, 0.9],
  ],
  文: [
    [0.48, 0.03, 0.54, 0.17],
    [0.1, 0.28, 0.9, 0.28],
    [0.7, 0.28, 0.5, 0.65, 0.12, 0.95],
    [0.3, 0.28, 0.5, 0.65, 0.9, 0.95],
  ],
};
export const HAN = Object.keys(STRICHE);
export function han(
  c: CanvasRenderingContext2D,
  zeichen: string,
  x: number,
  y: number,
  s: number,
  spiegel = false,
  dick = 0.1,
): void {
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = s * dick;
  for (const l of STRICHE[zeichen] ?? []) {
    c.beginPath();
    for (let i = 0; i < l.length; i += 2)
      c[i ? 'lineTo' : 'moveTo'](x + (spiegel ? 1 - l[i]! : l[i]!) * s, y + l[i + 1]! * s);
    c.stroke();
  }
}

/** Bewegliches Stück als eigene Gruppe */
export function teil(g: THREE.Object3D, f: (b: Bau) => void, pos: V3 = [0, 0, 0]): THREE.Group {
  const b = new Bau();
  f(b);
  const o = b.fertig();
  o.position.set(...pos);
  g.add(o);
  return o;
}
export const schrift = (c: CanvasRenderingContext2D, px: number, dick = 500): void => {
  c.font = `${dick} ${px}px 'Geologica Variable', sans-serif`;
};
/** Bild flach auf den Boden legen */
export const liegend = <T extends THREE.Object3D>(o: T, pos: V3, winkel = 0): T => {
  o.rotation.set(-Math.PI / 2, 0, (winkel * Math.PI) / 180);
  o.position.set(...pos);
  return o;
};
/** Eine leise Zeile, die zum Regler gehört und sich mit ihm ändert */
export function aufschrift(
  g: THREE.Object3D,
  b: number,
  h: number,
  pos: V3,
  w: { steht?: boolean; links?: boolean; farbe?: string } = {},
): (t: string) => void {
  const s = schirm(b, h, Math.min(1400, Math.round((b / h) * 110)), { durchsichtig: true });
  if (w.steht) s.mesh.position.set(...pos);
  else liegend(s.mesh, pos);
  s.mesh.userData.unberuecksichtigt = true;
  g.add(s.mesh);
  return (t) =>
    s.male((c, B, H) => {
      c.fillStyle = w.farbe ?? '#e4e8e5';
      schrift(c, H * 0.66);
      const br = c.measureText(t).width;
      if (br > B * 0.98) schrift(c, (H * 0.66 * B * 0.98) / br);
      c.textAlign = w.links ? 'left' : 'center';
      c.textBaseline = 'middle';
      c.fillText(t, w.links ? 0 : B / 2, H * 0.54);
    });
}

/**
 * Text zum Modell, der sich mit dem Regler ändert („Takt 2: Verdichten“). Er steht als lesbare Schrift
 * unter dem Modell und nicht im Raum: Auf dem Telefon wäre er dort zu klein, und Vorleseprogramme sähen ihn nicht.
 */
export const bildtext =
  (g: THREE.Object3D): ((t: string) => void) =>
  (t) => {
    if (g.userData.bildtext === t) return;
    g.userData.bildtext = t;
    (g.userData.melde as ((t: string) => void) | undefined)?.(t);
  };

/** Weicher Übergang von 0 nach 1 */
export { weich } from '../core/zahlen.ts';
/** Kleine Kugeln, deren Orte jede Aufnahme neu gesetzt werden; r = 0 blendet eine aus */
export class Schwarm {
  readonly netz: THREE.InstancedMesh;
  private readonly o = new THREE.Object3D();
  private readonly ruhe: V3;
  constructor(g: THREE.Object3D, n: number, r: number, mat: THREE.Material, ruhe: V3 = [0, 0.5, 0]) {
    this.ruhe = ruhe;
    this.netz = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 14, 10), mat, n);
    this.netz.frustumCulled = false;
    this.netz.userData.unberuecksichtigt = true;
    g.add(this.netz);
  }
  setze(i: number, p: V3 | null, r = 1): void {
    this.o.position.set(...(p ?? this.ruhe));
    this.o.scale.setScalar(p ? r : 0);
    this.o.updateMatrix();
    this.netz.setMatrixAt(i, this.o.matrix);
    this.netz.instanceMatrix.needsUpdate = true;
  }
}
/** Tafel im Holzrahmen auf zwei Füßen; das Bild lässt sich jederzeit neu zeichnen */
export function anzeige(
  g: THREE.Object3D,
  b: number,
  h: number,
  px: number,
  pos: V3,
  dreh = 0,
  grund = '#efe8d6',
): (f: Maler) => void {
  const s = schirm(b, h, px, { grund, rau: 0.9 }),
    o = new THREE.Group(),
    q = new Bau(),
    hz = stoff('holz', { farbe: '#6b4c34', farbe2: '#432e1e' });
  q.nimm(
    extr(rundeck(b + 0.14, h + 0.14, 0.03), 0.05, {
      loecher: [rundeck(b - 0.02, h - 0.02, 0.01)],
      fase: 0.008,
    }),
    hz,
  ).nimm(kasten(b, h, 0.02, 0.004), hz, [0, 0, -0.022]);
  const unten = pos[1] - h / 2;
  if (unten > 0.1)
    for (const k of [-1, 1])
      q.nimm(kasten(0.06, h + unten, 0.05, 0.008), hz, [k * b * 0.4, -unten / 2, -0.05]).nimm(
        kasten(0.07, 0.05, 0.46, 0.01),
        hz,
        [k * b * 0.4, -h / 2 - unten + 0.025, -0.05],
      );
  s.mesh.position.z = 0.004;
  o.add(q.fertig(), s.mesh);
  o.position.set(...pos);
  o.rotation.y = dreh * GRAD;
  g.add(o);
  return s.male;
}
