import * as THREE from 'three';
import { rausch, zufall, zwischen } from '../../core/zufall.ts';
import { inEllipse, type Karte } from './karte.ts';
import { Klotz, Schar, farbe, type Lage } from './klotz.ts';

/** Bäume und Felder. Jeder Baum weiß, wann er fällt: Zuerst wird rund um den Ort gerodet. */
type Baumart = Karte['baeume'][number];
const LAUBFARBEN: Record<Baumart, [string, string]> = {
  laub: ['#4d6530', '#94a653'],
  nadel: ['#2c4130', '#5f7a4c'],
  schirm: ['#59632c', '#a0a052'],
  palme: ['#4a6a30', '#97ac52'],
};
/** Unten dunkel, oben hell; das ersetzt den Schatten im Inneren der Krone */
const verlauf = ([a, b]: [string, string], von: number, bis: number) => {
  const c = new THREE.Color(),
    A = farbe(a),
    B = farbe(b);
  return (v: THREE.Vector3): THREE.Color =>
    c.copy(A).lerp(B, Math.min(1, Math.max(0, (v.y - von) / (bis - von))));
};
function krone(
  k: Klotz,
  x: number,
  y: number,
  z: number,
  r: number,
  flach: number,
  f: (v: THREE.Vector3) => THREE.Color,
  s: number,
  detail = 1,
): void {
  const g = new THREE.IcosahedronGeometry(r, detail),
    p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const q = 0.78 + 0.44 * rausch(p.getX(i) * 7 + s * 9, p.getY(i) * 7, p.getZ(i) * 7 + s);
    p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * flach, p.getZ(i) * q);
  }
  k.form(g, f, [x, y, z], [0, s * 57, 0], 1, 0, 0.09);
}
function baum(art: Baumart, seed: number): THREE.BufferGeometry {
  const k = new Klotz(),
    z = zufall(seed * 13 + 5),
    f = LAUBFARBEN[art];
  if (art === 'laub') {
    k.stumpf([0, -0.05, 0], 0.036, 0.022, 0.28, '#6b5541', 5);
    const v = verlauf(f, 0.18, 0.66);
    krone(k, 0, 0.42, 0, 0.2, 0.95, v, seed);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + z() * 0.8;
      krone(
        k,
        Math.cos(a) * 0.12,
        zwischen(z, 0.3, 0.46),
        Math.sin(a) * 0.12,
        zwischen(z, 0.1, 0.14),
        0.9,
        v,
        seed + i + 1,
        0,
      );
    }
  } else if (art === 'nadel') {
    k.stumpf([0, -0.05, 0], 0.03, 0.018, 0.24, '#5d4a3a', 5);
    const v = verlauf(f, 0.1, 0.8);
    for (let i = 0; i < 4; i++)
      k.form(
        new THREE.ConeGeometry(0.2 - i * 0.045, 0.27, 7, 1),
        v,
        [zwischen(z, -0.012, 0.012), 0.25 + i * 0.155, 0],
        [0, i * 31 + seed * 20, 0],
        1,
        0,
        0.08,
      );
  } else if (art === 'schirm') {
    k.stab([0, -0.05, 0], [0.02, 0.24, 0], 0.03, '#735d48', 5, 0.022);
    const v = verlauf(f, 0.4, 0.62);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + z() * 0.6,
        r = zwischen(z, 0.13, 0.22),
        y = zwischen(z, 0.44, 0.52);
      k.stab([0.02, 0.23, 0], [Math.cos(a) * r, y, Math.sin(a) * r], 0.016, '#735d48', 4, 0.008);
      krone(
        k,
        Math.cos(a) * r,
        y + 0.03,
        Math.sin(a) * r,
        zwischen(z, 0.15, 0.19),
        0.34,
        v,
        seed + i,
        i % 2 ? 0 : 1,
      );
    }
    krone(k, 0, 0.56, 0, 0.18, 0.32, v, seed + 9, 1);
  } else {
    const nx = zwischen(z, -0.08, 0.12),
      nz = zwischen(z, -0.08, 0.08);
    k.stab([0, -0.05, 0], [nx * 0.4, 0.3, nz * 0.4], 0.024, '#86725a', 5, 0.019);
    k.stab([nx * 0.4, 0.3, nz * 0.4], [nx, 0.6, nz], 0.019, '#86725a', 5, 0.016);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + z() * 0.3,
        c = Math.cos(a),
        s = Math.sin(a),
        l = zwischen(z, 0.2, 0.27),
        h = zwischen(z, 0.02, 0.1),
        q = 0.035;
      const o: [number, number, number] = [nx, 0.6, nz],
        m: [number, number, number] = [nx + c * l * 0.55, 0.6 + h, nz + s * l * 0.55],
        e: [number, number, number] = [nx + c * l, 0.6 + h - 0.12, nz + s * l];
      const L: [number, number, number] = [m[0] - s * q, m[1] - 0.02, m[2] + c * q],
        K: [number, number, number] = [m[0] + s * q, m[1] - 0.02, m[2] - c * q];
      const fa = i % 2 ? f[1] : f[0];
      k.dreiecke([o, L, m, o, m, K, L, e, m, m, e, K, o, m, L, o, K, m, L, m, e, m, K, e], fa, 0, 0.1);
    }
  }
  return k.fertig();
}

export interface Hindernis {
  x: number;
  z: number;
  r: number;
}
export class Wald {
  readonly gruppe = new THREE.Group();
  private scharen: Schar[] = [];
  private baeume: { x: number; z: number; rang: number; schar: number; i: number }[] = [];

  constructor(
    k: Karte,
    y: (x: number, z: number) => number,
    stoff: THREE.Material,
    anzahl: number,
    seed = 11,
  ) {
    const z = zufall(seed),
      roh: { x: number; z: number; rang: number; art: number }[] = [];
    const [dx, dz] = k.dorf;
    for (let i = 0; i < anzahl * 30 && roh.length < anzahl; i++) {
      const a = z() * Math.PI * 2,
        r = Math.sqrt(z()) * 9.7,
        x = Math.cos(a) * r,
        q = Math.sin(a) * r,
        d = k.wald(x, q);
      if (z() > d ** 1.4 || y(x, q) < 0.09) continue;
      if (roh.some((b) => (b.x - x) ** 2 + (b.z - q) ** 2 < 0.045)) continue;
      const nass = k.nass(x, q),
        hoch = y(x, q);
      // Arten: Nadelbäume oben, Palmen am Wasser, Schirmakazien im Trockenen
      let art = Math.floor(z() * k.baeume.length);
      if (k.baeume.includes('nadel') && hoch > 1.05) art = k.baeume.indexOf('nadel');
      if (k.baeume[art] === 'palme' && hoch > 0.7) art = 0;
      if (k.baeume.includes('schirm'))
        art = nass > 0.25 ? k.baeume.indexOf('laub') : k.baeume.indexOf('schirm');
      roh.push({ x, z: q, art, rang: Math.hypot(x - dx, q - dz) + rausch(x * 0.9, 4, q * 0.9) * 4.5 });
    }
    roh.sort((a, b) => a.rang - b.rang);
    const arten = [...new Set(k.baeume)];
    const t = new THREE.Color();
    for (const [n, art] of arten.entries())
      for (let v = 0; v < 2; v++) {
        const teil = roh.filter((b, i) => k.baeume[b.art] === art && i % 2 === v);
        const lagen: Lage[] = teil.map((b) => {
          const s = zwischen(z, 0.72, 1.24) * (k.nass(b.x, b.z) > 0.4 ? 1.08 : 0.96),
            h = zwischen(z, 0.82, 1.12);
          return {
            x: b.x,
            y: y(b.x, b.z),
            z: b.z,
            dreh: z() * 6.28,
            s,
            hoch: zwischen(z, 0.88, 1.18),
            farbe: t.clone().setRGB(h * zwischen(z, 0.92, 1.12), h, h * zwischen(z, 0.82, 1.06)),
          };
        });
        const schar = new Schar(baum(art, n * 5 + v + 1), stoff, lagen);
        teil.forEach((b, i) =>
          this.baeume.push({ x: b.x, z: b.z, rang: b.rang, schar: this.scharen.length, i }),
        );
        this.scharen.push(schar);
        this.gruppe.add(schar.mesh);
      }
    this.baeume.sort((a, b) => a.rang - b.rang);
  }
  /** `anteil` Wald steht noch; auf Häusern, Feldern und Bauplätzen wächst nichts */
  zeige(anteil: number, frei: (x: number, z: number) => boolean, sofort: boolean): void {
    const n = this.baeume.length,
      weg = Math.round(n * (1 - anteil));
    this.baeume.forEach((b, i) =>
      this.scharen[b.schar]!.setze(b.i, i >= weg && frei(b.x, b.z), sofort ? 0 : (i % 17) * 0.05, sofort),
    );
  }
  takt(dt: number): boolean {
    return this.scharen.map((s) => s.takt(dt)).some(Boolean);
  }
}

/* ------------------------------------------------------------------ Felder */
type Frucht = 'korn' | 'reis' | 'mais' | 'hirse';
const FRUCHT: Record<Frucht, { erde: string; furche: string; halm: string; reif: string; hoch: number }> = {
  korn: { erde: '#8d6c47', furche: '#a98455', halm: '#c9a94f', reif: '#dcc271', hoch: 0.075 },
  hirse: { erde: '#9c5f3b', furche: '#b57a4c', halm: '#a79a45', reif: '#c98d4a', hoch: 0.1 },
  reis: { erde: '#4f7268', furche: '#5f8478', halm: '#7da548', reif: '#a5bd58', hoch: 0.07 },
  mais: { erde: '#7d5c40', furche: '#94714c', halm: '#6f8f41', reif: '#c9b14f', hoch: 0.12 },
};
function acker(f: Frucht, seed: number): THREE.BufferGeometry {
  const k = new Klotz(),
    z = zufall(seed),
    w = FRUCHT[f],
    b = 0.86,
    t = 0.62,
    n = 6;
  if (f === 'reis') {
    k.quader([0, -0.06, 0], [b + 0.06, 0.085, t + 0.06], '#7d8a4e');
    k.quader([0, 0, 0], [b, 0.028, t], w.erde);
  } else k.quader([0, -0.08, 0], [b, 0.09, t], w.erde);
  const reif = z() < 0.5;
  for (let i = 0; i < n; i++) {
    const q = ((i + 0.5) / n - 0.5) * t;
    if (f !== 'reis') k.quader([0, 0.008, q], [b * 0.98, 0.012, (t / n) * 0.55], w.furche);
    for (let j = 0; j < 8; j++) {
      const x = ((j + 0.5) / 8 - 0.5) * b + (z() - 0.5) * 0.04,
        h = w.hoch * zwischen(z, 0.75, 1.2),
        a = 0.034;
      const c = reif ? w.reif : w.halm;
      k.dreiecke(
        [
          [x - a, 0.01, q + 0.016],
          [x + a, 0.01, q + 0.016],
          [x, h, q],
          [x + a, 0.01, q - 0.016],
          [x - a, 0.01, q - 0.016],
          [x, h, q],
        ],
        c,
        0,
        0.16,
      );
    }
  }
  return k.fertig();
}
const FRUCHT_JE: Record<string, Frucht> = { aue: 'korn', savanne: 'hirse', kueste: 'reis', hochland: 'mais' };

export class Felder {
  readonly gruppe = new THREE.Group();
  readonly orte: { x: number; z: number; hang: boolean }[] = [];
  private scharen: Schar[] = [];
  private platz: { schar: number; i: number }[] = [];
  constructor(k: Karte, welt: string, y: (x: number, z: number) => number, stoff: THREE.Material) {
    const z = zufall(31),
      l: { x: number; z: number; w: number; hang: boolean; rang: number }[] = [];
    const [dx, dz] = k.dorf;
    for (const [j, e] of k.fluren.entries()) {
      // Jede Flur hat ihre eigene Richtung, die Äcker liegen darin nebeneinander
      const w = [0.12, -0.35, 0.5][j % 3]!,
        c = Math.cos(w),
        s = Math.sin(w);
      for (let a = -6; a <= 6; a++)
        for (let b = -7; b <= 7; b++) {
          const u = a * 0.95 + (b % 2 ? 0.3 : 0),
            v = b * 0.71,
            x = e[0] + u * c + v * s,
            q = e[1] - u * s + v * c;
          if (inEllipse(x, q, e) < 0.12 || y(x, q) < 0.12 || Math.hypot(x, q) > 9.2) continue;
          l.push({ x, z: q, w, hang: false, rang: Math.hypot(x - dx, q - dz) + j * 1.4 + z() * 0.5 });
        }
    }
    for (const e of k.hang)
      for (let a = -4; a <= 4; a++)
        for (let b = -4; b <= 4; b++) {
          const x = e[0] + a * 0.84,
            q = e[1] + b * 0.6;
          if (inEllipse(x, q, e) > 0.1) l.push({ x, z: q, w: 0, hang: true, rang: 100 + z() * 2 });
        }
    l.sort((a, b) => a.rang - b.rang);
    this.orte = l.map(({ x, z: q, hang }) => ({ x, z: q, hang }));
    const f = FRUCHT_JE[welt] ?? 'korn';
    for (let v = 0; v < 4; v++) {
      const teil = l.map((o, i) => ({ o, i })).filter(({ i }) => (i * 7 + 3) % 4 === v);
      const lagen: Lage[] = teil.map(({ o }) => ({
        x: o.x,
        y: y(o.x, o.z) + (o.hang ? 0.05 : 0.02),
        z: o.z,
        dreh: o.w,
        s: 1,
      }));
      const g = acker(f, 40 + v * 3);
      const schar = new Schar(g, stoff, lagen, false);
      teil.forEach(({ i }, j) => (this.platz[i] = { schar: v, i: j }));
      this.scharen.push(schar);
      this.gruppe.add(schar.mesh);
    }
  }
  /** Zahl der Äcker in der Ebene und am Hang */
  zeige(n: number, hang: number, belegt: readonly Hindernis[], sofort: boolean): Hindernis[] {
    const da: Hindernis[] = [];
    let e = 0,
      h = 0;
    this.orte.forEach((o, i) => {
      const voll = belegt.some((b) => Math.hypot(b.x - o.x, b.z - o.z) < b.r + 0.32);
      const an = !voll && (o.hang ? h++ < hang : e++ < n),
        p = this.platz[i]!;
      this.scharen[p.schar]!.setze(p.i, an, sofort ? 0 : (i % 9) * 0.06, sofort);
      if (an) da.push({ x: o.x, z: o.z, r: 0.62 });
    });
    return da;
  }
  get ebene(): number {
    return this.orte.filter((o) => !o.hang).length;
  }
  get haenge(): number {
    return this.orte.filter((o) => o.hang).length;
  }
  takt(dt: number): boolean {
    return this.scharen.map((s) => s.takt(dt)).some(Boolean);
  }
}
