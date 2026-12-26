import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import type { WeltId } from '../typen.ts';
import { abstand, inEllipse, type Karte } from './karte.ts';
import { Klotz, Schar, type Lage } from './klotz.ts';

/**
 * Häuser in sechs Bauweisen: 0 Lager, 1 erstes Dorf, 2 Lehm und Holz, 3 Stein und Ziegel, 4 Backstein mit
 * Schornstein, 5 Beton und Glas. Jede Landschaft baut anders. Ein Teil der älteren Häuser bleibt stehen.
 */
type Bauer = (k: Klotz, z: () => number, v: number) => void;

const zelt: Bauer = (k, z) => {
  const f = ['#a88a66', '#93775a', '#b79a76'][Math.floor(z() * 3)]!;
  k.kegel([0, -0.02, 0], 0.25, 0.4, f, 8, z() * 40);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + z();
    k.stab(
      [Math.cos(a) * 0.235, 0, Math.sin(a) * 0.235],
      [-Math.cos(a) * 0.05, 0.48, -Math.sin(a) * 0.05],
      0.009,
      '#5e4835',
      4,
    );
  }
  k.dreiecke(
    [
      [-0.055, 0, 0.243],
      [0.055, 0, 0.243],
      [0, 0.2, 0.135],
    ],
    '#2a211a',
    0.8,
  );
};
const laubhuette: Bauer = (k, z) => {
  k.kugel([0, 0, 0], 0.25, (v) => new THREE.Color(v.y > 0.12 ? '#b59a5c' : '#8f7a45'), [1, 1.05, 1], 1);
  k.stab([-0.2, 0.02, 0.1], [0.05, 0.3, 0], 0.008, '#6a5439', 4);
  k.stab([0.2, 0.02, 0.1], [-0.05, 0.3, 0], 0.008, '#6a5439', 4);
  k.fenster([0, 0, 0.236 + z() * 0.004], 0.1, 0.13, 0, 0.8, '#241c14');
};
const rundhaus =
  (wand: string, dach: string): Bauer =>
  (k, z) => {
    k.stumpf([0, -0.05, 0], 0.22, 0.21, 0.25, wand, 11);
    k.kegel([0, 0.17, 0], 0.31, 0.32 + z() * 0.04, dach, 11);
    k.kegel([0, 0.44, 0], 0.07, 0.09, '#6f5b36', 7);
    k.fenster([0, 0, 0.222], 0.1, 0.15, 0, 0.9, '#2a1f16');
  };
const pfahlhaus: Bauer = (k) => {
  for (const x of [-0.2, 0.2])
    for (const q of [-0.13, 0.13]) k.stab([x, -0.12, q], [x, 0.16, q], 0.016, '#5f4a36', 5);
  k.quader([0, 0.14, 0], [0.5, 0.03, 0.36], '#7d6144');
  k.quader([0, 0.17, 0], [0.42, 0.13, 0.28], '#96764f');
  k.giebel([0, 0.28, 0], [0.62, 0.3, 0.46], '#a68a52', 0, '#7d6144');
  k.fenster([0, 0.18, 0.143], 0.09, 0.11, 0, 0.9, '#251c14');
  k.stab([0.02, -0.04, 0.32], [0.02, 0.16, 0.18], 0.014, '#6d543b', 4);
};
const steinhuette: Bauer = (k) => {
  k.quader([0, -0.06, 0], [0.42, 0.28, 0.32], '#8f8273');
  k.giebel([0, 0.21, 0], [0.5, 0.26, 0.44], '#a3894f', 0, '#8f8273');
  k.fenster([0.04, 0, 0.162], 0.08, 0.15, 0, 0.9, '#221b15');
};
/** Würfel aus Lehm mit Dachrand */
const lehmhaus =
  (wand: string[], dach: string, pfeiler: boolean): Bauer =>
  (k, z, v) => {
    const f = wand[Math.floor(z() * wand.length)]!,
      b = zwischen(z, 0.4, 0.5),
      t = zwischen(z, 0.34, 0.42),
      h = v === 1 ? 0.5 : zwischen(z, 0.27, 0.34);
    k.quader([0, -0.06, 0], [b, h + 0.06, t], f);
    k.quader([0, h, 0], [b * 0.88, 0.006, t * 0.86], dach);
    for (const [x, q, bb, tt] of [
      [0, t / 2 - 0.014, b, 0.028],
      [0, 0.014 - t / 2, b, 0.028],
      [b / 2 - 0.014, 0, 0.028, t],
      [0.014 - b / 2, 0, 0.028, t],
    ] as const)
      k.quader([x, h, q], [bb, 0.035, tt], f);
    if (v === 1) k.quader([-b * 0.62, -0.06, 0.03], [b * 0.5, 0.29, t * 0.8], wand[0]!);
    if (pfeiler)
      for (const x of [-1, 1])
        for (const q of [-1, 1]) k.kegel([(x * b) / 2, h - 0.02, (q * t) / 2], 0.035, 0.13, f, 5);
    k.fenster([-b * 0.15, -0.01, t / 2 + 0.003], 0.075, 0.15, 0, 0.9, '#2a1f17');
    k.fenster([b * 0.24, h * 0.55, t / 2 + 0.003], 0.05, 0.05, 0, 0.9, '#2a1f17');
  };
const fachhaus: Bauer = (k, z, v) => {
  const b = zwischen(z, 0.44, 0.54);
  k.quader([0, -0.06, 0], [b, 0.3, 0.32], '#8a7250');
  k.quader([0, -0.06, 0], [b + 0.05, 0.1, 0.38], '#8c8274');
  k.giebel([0, 0.22, 0], [b + 0.16, v ? 0.24 : 0.3, 0.54], v ? '#6d5f52' : '#94793f', 0, '#c6b48f');
  for (const x of [-1, 0, 1]) k.quader([x * b * 0.46, 0, 0.163], [0.022, 0.23, 0.012], '#54422f');
  k.fenster([-b * 0.22, 0.04, 0.164], 0.09, 0.15, 0, 0.9, '#cbb98c');
  k.fenster([b * 0.22, 0.09, 0.164], 0.1, 0.09, 0, 0.9, '#cbb98c');
};
const ziegelhaus =
  (wand: string[], dach: string[], steil = 0.22): Bauer =>
  (k, z, v) => {
    const f = wand[Math.floor(z() * wand.length)]!,
      d = dach[Math.floor(z() * dach.length)]!,
      b = zwischen(z, 0.42, 0.52),
      h = v === 1 ? 0.48 : 0.33,
      t = 0.34;
    k.quader([0, -0.06, 0], [b, h + 0.06, t], f);
    k.giebel([0, h - 0.01, 0], [b + 0.08, steil, t + 0.12], d, 0, f);
    if (v === 2) {
      k.quader([-b * 0.4, -0.06, 0.24], [0.24, 0.28, 0.3], f);
      k.giebel([-b * 0.4, 0.21, 0.24], [0.38, 0.13, 0.3], d, 90, f);
    }
    k.quader([b * 0.26, h + steil * 0.3, -0.06], [0.05, 0.18, 0.05], '#8a7a6a');
    k.fenster([0.03, -0.01, t / 2 + 0.003], 0.075, 0.15, 0, 0.9, '#4a3526');
    for (let e = 0; e < (v === 1 ? 2 : 1); e++)
      for (const x of [-0.32, 0.32]) k.fenster([x * b, 0.13 + e * 0.17, t / 2 + 0.003], 0.055, 0.075, 0, 1);
  };
const hofhaus =
  (wand: string[], dach: string): Bauer =>
  (k, z, v) => {
    const f = wand[Math.floor(z() * wand.length)]!,
      h = v === 1 ? 0.46 : 0.32;
    k.quader([0, -0.06, -0.1], [0.5, h + 0.06, 0.2], f);
    k.quader([-0.18, -0.06, 0.08], [0.14, h * 0.82 + 0.06, 0.2], f);
    k.quader([0.07, -0.06, 0.17], [0.36, 0.2, 0.03], f);
    k.quader([0, h, -0.1], [0.46, 0.008, 0.16], dach);
    for (let i = 0; i < 5; i++)
      k.stab([-0.2 + i * 0.1, h * 0.8, 0.0], [-0.2 + i * 0.1, h * 0.8, 0.035], 0.008, '#5b4128', 4);
    for (const x of [-0.25, 0, 0.25]) k.kegel([x, h, -0.02], 0.03, 0.09, f, 5);
    k.fenster([0.06, 0.12, 0.003], 0.05, 0.08, 0, 1, '#2b1d14');
    k.fenster([0.18, 0.12, 0.003], 0.05, 0.08, 0, 1, '#2b1d14');
  };
const backstein =
  (dach: string): Bauer =>
  (k, z, v) => {
    const f = ['#96573f', '#a3654a', '#84503d'][Math.floor(z() * 3)]!,
      n = v === 1 ? 3 : 2,
      h = n * 0.19,
      b = v === 2 ? 0.66 : 0.5,
      t = 0.34;
    k.quader([0, -0.06, 0], [b, h + 0.06, t], f);
    k.giebel([0, h - 0.005, 0], [b + 0.05, 0.16, t + 0.07], dach, 0, f);
    for (const x of v === 2 ? [-0.36, 0.36] : [0.34]) {
      k.quader([x * b, h + 0.03, -0.05], [0.065, 0.2, 0.065], '#6d3f30');
      k.quader([x * b, h + 0.22, -0.05], [0.08, 0.018, 0.08], '#50302a');
    }
    k.fensterband([0, 0, 0], [b, h, t], v === 2 ? 4 : 3, n, { b: 0.055, h: 0.085, seiten: 4, tiefe: 1 });
  };
const block: Bauer = (k, z, v) => {
  const n = v === 0 ? 4 : v === 1 ? 6 : 3,
    b = v === 2 ? 0.62 : 0.42,
    t = v === 2 ? 0.32 : 0.36,
    h = n * 0.155,
    f = ['#c9c5ba', '#b3afa5', '#d8d4c9', '#a99b8b'][Math.floor(z() * 4)]!;
  k.quader([0, -0.06, 0], [b, h + 0.06, t], f);
  k.quader([0, h, 0], [b + 0.02, 0.025, t + 0.02], '#8b8a84');
  k.quader([b * 0.2, h + 0.02, 0], [0.12, 0.07, 0.12], '#9a9891');
  k.fensterband([0, 0.01, 0], [b, h, t], v === 2 ? 5 : 3, n, { h: 0.075, b: 0.085 });
  if (v === 2)
    for (const x of [-0.14, 0.02])
      k.form(new THREE.BoxGeometry(0.14, 0.008, 0.17), '#1f3248', [x, h + 0.075, 0.03], [28, 0, 0]);
};
const turm: Bauer = (k, z) => {
  const n = 9 + Math.floor(z() * 4),
    h = n * 0.135,
    b = 0.4;
  k.quader([0, -0.06, 0], [b, h + 0.06, b], ['#8fa0a8', '#a7b0b1', '#7d8c93'][Math.floor(z() * 3)]!);
  k.quader([0, h, 0], [b * 0.7, 0.07, b * 0.7], '#6f7a80');
  k.stab([0, h + 0.06, 0], [0, h + 0.3, 0], 0.008, '#c9cdcd', 4);
  k.fensterband([0, 0.02, 0], [b, h, b], 4, n, { h: 0.075, b: 0.075, f: '#24333d' });
};

const BAUWEISEN: Record<WeltId, Bauer[]> = {
  aue: [
    zelt,
    rundhaus('#b59b77', '#9f8450'),
    lehmhaus(['#c4a279', '#b8946a', '#ceb08a'], '#a88962', false),
    ziegelhaus(['#ddd0b6', '#cdbb9b', '#e4d9c4'], ['#a95f42', '#b8704d', '#96543d']),
    backstein('#5b4a45'),
    block,
  ],
  savanne: [
    laubhuette,
    rundhaus('#a8653f', '#a89054'),
    lehmhaus(['#b06a43', '#a55f3b', '#bb7850'], '#955536', true),
    hofhaus(['#b8744b', '#a9653f', '#c58559'], '#8f5535'),
    backstein('#8c8a86'),
    block,
  ],
  kueste: [
    laubhuette,
    pfahlhaus,
    fachhaus,
    ziegelhaus(['#d9d2c0', '#a58a66', '#8a7053'], ['#4b545a', '#3f484e', '#5a625f'], 0.27),
    backstein('#474f53'),
    block,
  ],
  hochland: [
    zelt,
    steinhuette,
    lehmhaus(['#b48f66', '#a68058', '#8f8273'], '#8c6f4e', false),
    ziegelhaus(['#d8cdb8', '#b3916a', '#97897a'], ['#a4583c', '#8f7a48'], 0.25),
    backstein('#5a5450'),
    block,
  ],
};
const VARIANTEN = [2, 2, 3, 3, 3, 3];

export class Haeuser {
  readonly gruppe = new THREE.Group();
  private plaetze: { x: number; z: number; dreh: number; w: number; r: number }[] = [];
  private y: (x: number, z: number) => number;
  private welt: WeltId;
  private stoff: THREE.Material;
  private scharen = new Map<string, { schar: Schar; idx: Map<number, number> }>();
  private belegt = new Map<number, string>();

  constructor(k: Karte, welt: WeltId, y: (x: number, z: number) => number, stoff: THREE.Material) {
    this.y = y;
    this.welt = welt;
    this.stoff = stoff;
    const z = zufall(19),
      [dx, dz] = k.dorf,
      df = abstand(k.fluss);
    // Vom Platz nach außen, in lockeren Ringen; Bauplätze, Ufer und Wege bleiben frei
    const wege = Object.values(k.wege)
      .filter((w) => !w.see)
      .map((w) => abstand(w.p));
    for (let i = 0; i < 620 && this.plaetze.length < 96; i++) {
      const a = i * 2.39996 + z() * 0.3,
        r = 0.86 + Math.sqrt(i) * 0.235,
        x = dx + Math.cos(a) * r,
        q = dz + Math.sin(a) * r;
      const h = y(x, q);
      if (h < 0.2 || h > 1.25 || df(x, q) < 0.95 || Math.hypot(x, q) > 9.1) continue;
      if (k.fluren.some((e) => inEllipse(x, q, e) > 0.3 && Math.hypot(x - dx, q - dz) > 2)) continue;
      if (k.plaetze.some((p) => Math.hypot(x - p[0], q - p[1]) < 0.95)) continue;
      if (Object.values(k.bauten).some((p) => Math.hypot(x - p[0], q - p[1]) < 0.85)) continue;
      if (wege.some((f) => f(x, q) < 0.3)) continue;
      if (this.plaetze.some((p) => Math.hypot(x - p.x, q - p.z) < 0.66)) continue;
      // Die Türen zeigen zum Platz oder zur Kamera
      const zu = Math.atan2(dx - x, dz - q);
      this.plaetze.push({
        x,
        z: q,
        dreh: zu * 0.35 + (z() - 0.5) * 0.35,
        w: z(),
        r: Math.hypot(x - dx, q - dz),
      });
    }
    this.plaetze.sort((a, b) => a.r - b.r);
  }
  get groesst(): number {
    return this.plaetze.length;
  }
  private schar(art: number, v: number): { schar: Schar; idx: Map<number, number> } {
    const key = `${art}|${v}`;
    let s = this.scharen.get(key);
    if (!s) {
      const k = new Klotz();
      (v === 9 ? turm : BAUWEISEN[this.welt][art]!)(k, zufall(art * 31 + v * 7 + 3), v);
      const idx = new Map<number, number>(),
        lagen: Lage[] = [];
      this.plaetze.forEach((p, i) => {
        if (v !== 9 && Math.floor(p.w * 97) % VARIANTEN[art]! !== v) return;
        if (v === 9 && (p.r > 2.2 || i % 2)) return;
        idx.set(i, lagen.length);
        lagen.push({
          x: p.x,
          y: this.y(p.x, p.z),
          z: p.z,
          dreh: art === 0 ? p.w * 6 : p.dreh,
          s: 0.94 + p.w * 0.14,
        });
      });
      s = { schar: new Schar(k.fertig(), this.stoff, lagen), idx };
      this.scharen.set(key, s);
      this.gruppe.add(s.schar.mesh);
    }
    return s;
  }
  /** `n` Häuser in Bauweise `art`; ein Viertel stammt noch aus der Zeit davor */
  zeige(
    n: number,
    art: number,
    tuerme: number,
    frei: (x: number, z: number) => boolean,
    sofort: boolean,
  ): { x: number; z: number; r: number }[] {
    const da: { x: number; z: number; r: number }[] = [];
    let g = 0;
    this.plaetze.forEach((p, i) => {
      let soll = '';
      if (da.length < n && frei(p.x, p.z)) {
        const alt = art > 1 && (p.w * 13) % 1 < (art === 5 ? 0.34 : 0.24) && p.r > 1.1;
        const a = alt ? art - 1 : art;
        soll = `${a}|${Math.floor(p.w * 97) % VARIANTEN[a]!}`;
        if (g < tuerme && p.r <= 2.2 && i % 2 === 0) {
          soll = `${art}|9`;
          g++;
        }
        da.push({ x: p.x, z: p.z, r: 0.42 });
      }
      const ist = this.belegt.get(i) ?? '';
      if (ist === soll) return;
      const wart = sofort ? 0 : Math.min(1.4, i * 0.02);
      if (ist) {
        const [ea, ev] = ist.split('|').map(Number) as [number, number],
          s = this.schar(ea, ev);
        s.schar.setze(s.idx.get(i)!, false, wart, sofort);
      }
      if (soll) {
        const [ea, ev] = soll.split('|').map(Number) as [number, number],
          s = this.schar(ea, ev);
        s.schar.setze(s.idx.get(i)!, true, wart + (ist && !sofort ? 0.35 : 0), sofort);
        this.belegt.set(i, soll);
      } else this.belegt.delete(i);
    });
    return da;
  }
  takt(dt: number): boolean {
    let r = false;
    for (const s of this.scharen.values()) r = s.schar.takt(dt) || r;
    return r;
  }
}
