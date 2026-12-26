import * as THREE from 'three';
import { zufall, zwischen } from '../../core/zufall.ts';
import type { BauId, WeltId } from '../typen.ts';
import { abstand, inEllipse, kurve, type Karte, type P } from './karte.ts';
import { Klotz, type P3 } from './klotz.ts';

/** Die Bauten im Großen. Formen folgen, wo es geht, wirklichen Vorbildern der jeweiligen Gegend. */
export interface Werk {
  k: Klotz;
  dreh?: { k: Klotz; ort: P3; achse: P3; tempo: number }[];
  rauch?: { ort: P3; h: number; r: number; farbe?: string; deck?: number }[];
  /** so weit räumt der Bau Häuser und Bäume beiseite */
  r: number;
  /** auf dem Gelände verlegt statt an einem Platz gebaut */
  liegt?: boolean;
}
interface Farben {
  wand: string;
  wand2: string;
  dach: string;
  stein: string;
  holz: string;
}
const F: Record<WeltId, Farben> = {
  aue: { wand: '#d9c9a9', wand2: '#c09a70', dach: '#a65a3e', stein: '#c0b49e', holz: '#6f5640' },
  savanne: { wand: '#c07c52', wand2: '#a9623d', dach: '#8f4c30', stein: '#a5694a', holz: '#63482f' },
  kueste: { wand: '#dcd6c6', wand2: '#8d7454', dach: '#444e54', stein: '#8d8a82', holz: '#5d4836' },
  hochland: { wand: '#d6c8ae', wand2: '#a07e5c', dach: '#96573d', stein: '#948a7c', holz: '#66503b' },
};
type Bauer = (w: WeltId, f: Farben) => Werk;
const neu = (): Klotz => new Klotz();

const BAUER: Partial<Record<BauId, Bauer>> = {
  dorf: (_w, f) => {
    const k = neu();
    // Speicher auf Stelzen, Brunnen und Krüge am Platz
    for (const x of [-0.14, 0.14])
      for (const z of [-0.11, 0.11])
        k.stab([x - 0.2, -0.05, z - 0.1], [x - 0.2, 0.17, z - 0.1], 0.02, f.holz);
    k.stumpf([-0.2, 0.16, -0.1], 0.2, 0.22, 0.24, f.wand2, 10);
    k.kegel([-0.2, 0.38, -0.1], 0.3, 0.26, '#a88f52', 10);
    k.stumpf([0.32, -0.04, 0.16], 0.12, 0.12, 0.13, f.stein, 9);
    k.stumpf([0.32, 0.09, 0.16], 0.085, 0.085, 0.004, '#22343a', 9);
    for (const [x, z, s] of [
      [0.1, -0.34, 1],
      [0.2, -0.28, 0.8],
      [0.02, -0.3, 0.7],
    ] as const)
      k.stumpf([x, 0, z], 0.035 * s, 0.05 * s, 0.09 * s, '#a4633f', 7);
    return { k, r: 0.65 };
  },
  steinkreis: (w) => {
    const k = neu(),
      z = zufall(8);
    if (w === 'aue') {
      // T-Pfeiler nach Göbekli Tepe
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * 6.283,
          x = Math.cos(a) * 0.66,
          q = Math.sin(a) * 0.66,
          d = (-a * 180) / Math.PI;
        k.quader([x, -0.05, q], [0.07, 0.4, 0.13], '#d3c8b0', d);
        k.quader([x, 0.34, q], [0.09, 0.1, 0.25], '#ddd3bd', d);
        if (i < 10)
          k.quader(
            [Math.cos(a + 0.285) * 0.68, -0.05, Math.sin(a + 0.285) * 0.68],
            [0.1, 0.2, 0.3],
            '#a99c84',
            (-(a + 0.285) * 180) / Math.PI,
          );
      }
      for (const x of [-0.15, 0.15]) {
        k.quader([x, -0.05, 0], [0.08, 0.58, 0.18], '#ded4be');
        k.quader([x, 0.52, 0], [0.1, 0.13, 0.36], '#e6dcc8');
      }
    } else if (w === 'savanne') {
      // Lateritsäulen nach den Steinkreisen Senegambiens
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * 6.283;
        k.stumpf(
          [Math.cos(a) * 0.62, -0.05, Math.sin(a) * 0.62],
          0.07,
          0.062,
          zwischen(z, 0.32, 0.44),
          '#9a4b30',
          8,
        );
      }
      for (const x of [-0.1, 0.12]) k.stumpf([x, -0.05, 0.86], 0.06, 0.055, 0.5, '#a85538', 8);
    } else if (w === 'kueste') {
      // Niedrige Kreise mit stehendem Stein in der Mitte nach Ōyu
      for (const [r, n] of [
        [0.68, 26],
        [0.34, 13],
      ] as const)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283 + z() * 0.08;
          k.kugel(
            [Math.cos(a) * r, 0.02, Math.sin(a) * r],
            zwischen(z, 0.05, 0.08),
            '#8c8f8c',
            [1, 0.7, 1.2],
            0,
          );
        }
      k.quader([0, -0.05, 0], [0.1, 0.44, 0.08], '#9fa39f', 20);
      for (let i = 0; i < 9; i++)
        k.quader(
          [Math.cos(i * 0.7) * 0.17, -0.02, Math.sin(i * 0.7) * 0.17],
          [0.05, 0.04, 0.16],
          '#7d807d',
          -i * 40 + 90,
        );
    } else {
      // Stufenplattform mit versenktem Rundplatz nach Caral
      for (let i = 0; i < 4; i++)
        k.quader(
          [0, i * 0.12 - 0.05, -0.36 - i * 0.05],
          [1.2 - i * 0.24, 0.17, 0.62 - i * 0.12],
          i % 2 ? '#b9a27c' : '#a8906a',
        );
      k.quader([0, -0.05, 0.02], [0.2, 0.3, 0.2], '#c7b18a');
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * 6.283;
        if (Math.abs(Math.sin(a) + 1) < 0.1) continue;
        k.quader(
          [Math.cos(a) * 0.42, -0.05, 0.56 + Math.sin(a) * 0.42],
          [0.06, 0.13, 0.14],
          '#9b8a6e',
          (-a * 180) / Math.PI,
        );
      }
    }
    return { k, r: 1.05 };
  },
  ofenplatz: () => {
    const k = neu();
    for (const [x, z, s] of [
      [-0.3, -0.1, 1],
      [0.16, -0.24, 0.85],
      [0.34, 0.2, 0.7],
    ] as const) {
      k.stumpf([x, -0.05, z], 0.2 * s, 0.17 * s, 0.2 * s, '#a5734f', 9);
      k.kugel([x, 0.15 * s, z], 0.17 * s, '#b58058', [1, 0.8, 1], 1);
      k.stumpf([x, 0.24 * s, z], 0.05 * s, 0.045 * s, 0.09 * s, '#6d4a35', 7);
      k.fenster([x, 0, z + 0.198 * s], 0.09 * s, 0.09 * s, 0, 2, '#d9682a');
    }
    for (let i = 0; i < 9; i++)
      k.stumpf(
        [-0.1 + (i % 3) * 0.09, Math.floor(i / 6) * 0.07, 0.3 + Math.floor((i % 6) / 3) * 0.09],
        0.024,
        0.036,
        0.07,
        i % 2 ? '#b06b43' : '#c08357',
        6,
      );
    for (let i = 0; i < 7; i++)
      k.stab(
        [-0.62, 0.02 + (i % 3) * 0.035, 0.12 + (i % 4) * 0.035],
        [-0.36, 0.02 + (i % 3) * 0.035, 0.14 + (i % 4) * 0.035],
        0.016,
        '#6d553c',
        4,
      );
    return {
      k,
      r: 0.75,
      rauch: [
        { ort: [-0.3, 0.32, -0.1], h: 1.5, r: 0.09 },
        { ort: [0.16, 0.28, -0.24], h: 1.3, r: 0.08 },
      ],
    };
  },
  hafen: (_w, f) => {
    const k = neu();
    // Steg entlang +z ins Wasser
    k.quader([0, 0.05, 0.5], [0.16, 0.03, 1.2], '#8a6f50');
    for (let i = 0; i < 5; i++)
      for (const x of [-0.08, 0.08]) k.stab([x, -0.4, i * 0.27], [x, 0.14, i * 0.27], 0.016, f.holz, 5);
    const boot = (x: number, z: number, d: number, segel: string): void => {
      const c = Math.cos(d),
        s = Math.sin(d),
        t = (a: number, y: number, b: number): P3 => [x + a * c + b * s, y, z - a * s + b * c];
      const L = 0.3,
        B = 0.085;
      const bug = t(L, 0.12, 0),
        heck = t(-L, 0.1, 0),
        l1 = t(-0.12, 0.075, B),
        l2 = t(0.14, 0.075, B),
        r1 = t(-0.12, 0.075, -B),
        r2 = t(0.14, 0.075, -B),
        u1 = t(-0.16, -0.03, 0),
        u2 = t(0.18, -0.03, 0);
      k.dreiecke(
        [
          l1,
          u1,
          u2,
          l1,
          u2,
          l2,
          l2,
          u2,
          bug,
          heck,
          u1,
          l1,
          r2,
          u2,
          u1,
          r2,
          u1,
          r1,
          bug,
          u2,
          r2,
          r1,
          u1,
          heck,
        ],
        '#7a5a3d',
      );
      k.dreiecke([l1, l2, r2, l1, r2, r1, l2, bug, r2, heck, l1, r1], '#a58560');
      k.stab(t(0.02, 0, 0), t(0.02, 0.5, 0), 0.009, '#5f4a36', 5);
      const a = t(0.02, 0.48, 0.005),
        b = t(-0.2, 0.14, 0.03),
        e = t(0.16, 0.14, 0.03);
      k.dreiecke([a, b, e, a, e, b], segel, 0, 0.03);
    };
    boot(0.32, 0.55, 1.2, '#e6dcc4');
    boot(-0.32, 0.86, 1.7, '#cfb98c');
    k.quader([0.36, 0.0, -0.18], [0.44, 0.22, 0.28], f.wand2);
    k.giebel([0.36, 0.21, -0.18], [0.52, 0.16, 0.38], f.dach);
    k.stab([-0.16, 0.05, 0.05], [-0.16, 0.42, 0.05], 0.016, f.holz);
    k.stab([-0.16, 0.4, 0.05], [-0.34, 0.5, 0.3], 0.012, f.holz);
    return { k, r: 0.8 };
  },
  rennofen: () => {
    const k = neu();
    for (const [x, z] of [
      [-0.3, 0],
      [0.08, -0.18],
      [0.4, 0.06],
    ] as const) {
      k.stumpf([x, -0.05, z], 0.15, 0.085, 0.46, '#96562f', 9);
      k.stumpf([x, 0.41, z], 0.07, 0.07, 0.004, '#ff8a3a', 9, 0, 2);
      k.fenster([x, 0, z + 0.146], 0.07, 0.07, 0, 2, '#e8742c');
      k.stab([x + 0.15, 0.03, z + 0.05], [x + 0.32, 0.05, z + 0.1], 0.016, '#7c5233');
    }
    k.kegel([-0.15, -0.03, 0.42], 0.26, 0.14, '#3a3634', 9);
    k.kegel([0.42, -0.03, 0.46], 0.2, 0.13, '#8d3f28', 8);
    return {
      k,
      r: 0.8,
      rauch: [
        { ort: [-0.3, 0.44, 0], h: 1.6, r: 0.1, farbe: '#8d857c' },
        { ort: [0.4, 0.44, 0.06], h: 1.4, r: 0.09, farbe: '#8d857c' },
      ],
    };
  },
  schule: (_w, f) => {
    const k = neu();
    k.quader([0, -0.08, 0], [1.16, 0.14, 0.78], f.stein);
    k.quader([0, 0.05, -0.12], [0.92, 0.32, 0.36], f.wand);
    for (let i = 0; i < 7; i++) k.stumpf([-0.45 + i * 0.15, 0.05, 0.2], 0.026, 0.022, 0.3, '#ece3cf', 7);
    k.giebel([0, 0.36, 0.02], [1.08, 0.2, 0.62], f.dach, 0, f.wand);
    k.quader([0, -0.08, 0.46], [0.34, 0.07, 0.16], f.stein);
    k.fensterband([0, 0.06, -0.12], [0.92, 0.3, 0.36], 5, 1, { b: 0.07, h: 0.13, seiten: 1 });
    return { k, r: 0.85 };
  },
  muehle: (_w, f) => {
    const k = neu(),
      rad = neu();
    k.quader([0, -0.25, 0], [0.5, 0.36, 0.42], f.stein);
    k.quader([0, 0.1, 0], [0.48, 0.22, 0.4], f.wand2);
    k.giebel([0, 0.31, 0], [0.58, 0.22, 0.54], f.dach, 0, f.wand2);
    k.fenster([-0.12, 0.13, 0.203], 0.07, 0.1);
    k.fenster([0.12, 0.13, 0.203], 0.07, 0.1);
    k.quader([0.52, 0.32, -0.32], [0.09, 0.04, 0.5], '#6b533b');
    rad.stab([0, 0, -0.1], [0, 0, 0.1], 0.02, '#4f3d2b');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283,
        b = a + 6.283 / 12,
        r = 0.3;
      for (const z of [-0.055, 0.055]) {
        rad.stab(
          [Math.cos(a) * r, Math.sin(a) * r, z],
          [Math.cos(b) * r, Math.sin(b) * r, z],
          0.012,
          '#7c6043',
          4,
        );
        if (i % 2) rad.stab([0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], 0.01, '#6f553b', 4);
      }
      rad.form(
        new THREE.BoxGeometry(0.09, 0.012, 0.12),
        '#8a6c4c',
        [Math.cos(a) * (r + 0.01), Math.sin(a) * (r + 0.01), 0],
        [0, 0, (a * 180) / Math.PI],
      );
    }
    return { k, r: 0.7, dreh: [{ k: rad, ort: [0.36, 0.06, 0.02], achse: [1, 0, 0], tempo: 0.8 }] };
  },
  spital: (_w, f) => {
    const k = neu();
    for (const [x, z, b, t] of [
      [0, -0.36, 1.1, 0.26],
      [-0.42, 0.1, 0.26, 0.68],
      [0.42, 0.1, 0.26, 0.68],
    ] as const) {
      k.quader([x, -0.06, z], [b, 0.32, t], '#e3dccb');
      k.giebel(
        [x, 0.25, z],
        b > t ? [b + 0.06, 0.14, t + 0.1] : [t + 0.06, 0.14, b + 0.1],
        f.dach,
        b > t ? 0 : 90,
        '#e3dccb',
      );
      k.fensterband([x, 0, z], [b, 0.26, t], b > t ? 6 : 1, 1, { b: 0.055, h: 0.1, tiefe: b > t ? 1 : 4 });
    }
    k.quader([0, -0.03, 0.1], [0.5, 0.035, 0.54], '#7c8b4c');
    k.stumpf([0, 0, 0.1], 0.09, 0.08, 0.06, f.stein, 9);
    for (const [x, z] of [
      [-0.16, -0.06],
      [0.16, 0.26],
      [-0.15, 0.27],
      [0.17, -0.05],
    ] as const)
      k.kugel([x, 0.05, z], 0.05, '#6f8a45', 1, 0);
    return { k, r: 0.85 };
  },
  hochofen: (_w, f) => {
    const k = neu();
    k.stumpf([0, -0.06, 0], 0.34, 0.2, 0.86, '#8c7f72', 4, 45);
    k.quader([0, 0.78, 0], [0.32, 0.05, 0.32], '#6b6158');
    k.stumpf([0, 0.83, 0], 0.1, 0.09, 0.16, '#5d4a40', 8);
    k.stumpf([0, 0.985, 0], 0.075, 0.075, 0.004, '#ff9440', 8, 0, 2);
    k.fenster([0, 0, 0.246], 0.14, 0.13, 0, 2, '#f08030');
    k.quader([0.52, -0.06, 0], [0.5, 0.34, 0.44], f.wand2);
    k.giebel([0.52, 0.27, 0], [0.58, 0.18, 0.56], f.dach, 0, f.wand2);
    k.stab([-0.6, 0.02, 0.12], [-0.12, 0.8, 0.02], 0.022, f.holz);
    k.stab([-0.6, 0.02, -0.08], [-0.12, 0.8, -0.08], 0.022, f.holz);
    for (let i = 0; i < 8; i++)
      k.stab(
        [-0.57 + i * 0.06, 0.07 + i * 0.097, 0.11],
        [-0.57 + i * 0.06, 0.07 + i * 0.097, -0.09],
        0.012,
        '#7a6046',
        4,
      );
    k.kegel([-0.5, -0.04, 0.42], 0.24, 0.17, '#2e2b2a', 8);
    k.kegel([0.0, -0.04, 0.6], 0.2, 0.13, '#8e412a', 8);
    return { k, r: 0.95, rauch: [{ ort: [0, 1.02, 0], h: 2.2, r: 0.13, farbe: '#80776f', deck: 0.38 }] };
  },
  druckerei: (_w, f) => {
    const k = neu();
    k.quader([0, -0.06, 0], [0.84, 0.34, 0.46], f.wand);
    k.quader([0, 0.28, 0.01], [0.9, 0.26, 0.52], '#d6c59f');
    k.giebel([0, 0.53, 0], [1.0, 0.36, 0.66], f.dach, 0, '#d6c59f');
    for (let i = 0; i <= 6; i++) k.quader([-0.43 + i * 0.143, 0.28, 0.272], [0.018, 0.26, 0.01], f.holz);
    for (const y of [0.29, 0.52]) k.quader([0, y, 0.272], [0.9, 0.018, 0.01], f.holz);
    k.fensterband([0, 0, 0], [0.84, 0.3, 0.46], 5, 1, { b: 0.1, h: 0.15, tiefe: 2 });
    k.fensterband([0, 0.29, 0.012], [0.9, 0.24, 0.52], 6, 1, { b: 0.08, h: 0.12, tiefe: 2 });
    // Bögen hängen zum Trocknen
    k.stab([0.5, 0.02, 0.3], [0.5, 0.26, 0.3], 0.01, f.holz, 4);
    k.stab([0.86, 0.02, 0.3], [0.86, 0.26, 0.3], 0.01, f.holz, 4);
    k.stab([0.5, 0.25, 0.3], [0.86, 0.25, 0.3], 0.004, '#cbbf9f', 3);
    for (let i = 0; i < 4; i++) k.quader([0.555 + i * 0.085, 0.14, 0.3], [0.06, 0.1, 0.005], '#f1ede0');
    return { k, r: 0.85 };
  },
  akademie: (_w, f) => {
    const k = neu();
    k.quader([0, -0.08, 0], [1.3, 0.12, 0.72], f.stein);
    for (const x of [-0.42, 0.42]) {
      k.quader([x, 0.03, 0], [0.44, 0.36, 0.46], f.wand);
      k.quader([x, 0.39, 0], [0.48, 0.03, 0.5], f.stein);
      k.fensterband([x, 0.05, 0], [0.44, 0.32, 0.46], 3, 2, { b: 0.055, h: 0.09 });
    }
    k.stumpf([0, 0.03, 0], 0.27, 0.27, 0.52, '#e4dac5', 14);
    k.stumpf([0, 0.55, 0], 0.29, 0.29, 0.035, f.stein, 14);
    k.kugel([0, 0.58, 0], 0.26, '#6f8f88', [1, 0.95, 1], 2);
    k.form(new THREE.BoxGeometry(0.07, 0.3, 0.16), '#1f272b', [0, 0.74, 0.16], [-38, 0, 0]);
    k.stab([0, 0.7, 0.06], [0, 0.93, 0.33], 0.028, '#b48a4a', 7);
    for (let i = 0; i < 4; i++) k.stumpf([-0.12 + i * 0.08, 0.04, 0.3], 0.018, 0.016, 0.24, '#f0e8d6', 6);
    k.quader([0, 0.28, 0.3], [0.32, 0.04, 0.09], '#e4dac5');
    return { k, r: 0.95 };
  },
  zeche: () => {
    const k = neu(),
      rad = neu(),
      e = '#5b4740';
    for (const x of [-0.13, 0.13]) {
      k.stab([x, -0.05, -0.12], [x * 0.6, 0.86, 0], 0.02, e, 4);
      k.stab([x, -0.05, 0.12], [x * 0.6, 0.86, 0], 0.02, e, 4);
      k.stab([x * 0.6, 0.86, 0], [x, -0.05, 0.56], 0.022, e, 4);
    }
    for (const y of [0.25, 0.5]) k.stab([-0.12 + y * 0.05, y, 0], [0.12 - y * 0.05, y, 0], 0.012, e, 4);
    k.quader([0, -0.06, -0.02], [0.4, 0.2, 0.36], '#8a5641');
    k.quader([-0.56, -0.06, 0.26], [0.42, 0.36, 0.36], '#8f5a44');
    k.giebel([-0.56, 0.29, 0.26], [0.48, 0.16, 0.44], '#4c4643', 0, '#8f5a44');
    k.fensterband([-0.56, 0, 0.26], [0.42, 0.32, 0.36], 3, 1, { b: 0.06, h: 0.13, tiefe: 2 });
    k.stumpf([-0.66, -0.05, -0.1], 0.06, 0.042, 0.95, '#7a4a3a', 9);
    k.kegel([0.52, -0.05, 0.2], 0.36, 0.3, '#262423', 9);
    k.kegel([0.34, -0.05, 0.5], 0.2, 0.17, '#2e2b2a', 8);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283,
        b = a + 0.6283;
      rad.stab(
        [0, Math.cos(a) * 0.15, Math.sin(a) * 0.15],
        [0, Math.cos(b) * 0.15, Math.sin(b) * 0.15],
        0.012,
        '#33302e',
        4,
      );
      if (i % 2) rad.stab([0, 0, 0], [0, Math.cos(a) * 0.15, Math.sin(a) * 0.15], 0.007, '#4a4542', 3);
    }
    return {
      k,
      r: 0.95,
      dreh: [{ k: rad, ort: [0, 0.88, 0], achse: [1, 0, 0], tempo: 1.6 }],
      rauch: [{ ort: [-0.66, 0.92, -0.1], h: 1.8, r: 0.09, farbe: '#5f5a57', deck: 0.4 }],
    };
  },
  fabrik: () => {
    const k = neu(),
      zg = '#94543f';
    k.quader([0, -0.06, 0], [1.4, 0.44, 0.8], zg);
    // Sheddach: Glas nach Norden
    for (let i = 0; i < 5; i++) {
      const x = -0.56 + i * 0.28,
        a = 0.14,
        b = 0.4;
      k.viereck([x - a, 0.38, b], [x + a, 0.38, b], [x + a, 0.56, b], [x + a, 0.56, b], zg);
      k.dreiecke(
        [
          [x - a, 0.38, b],
          [x + a, 0.38, b],
          [x + a, 0.56, b],
          [x + a, 0.38, -b],
          [x - a, 0.38, -b],
          [x + a, 0.56, -b],
        ],
        zg,
      );
      k.viereck([x - a, 0.38, -b], [x - a, 0.38, b], [x + a, 0.56, b], [x + a, 0.56, -b], '#5d5552');
      k.viereck([x + a, 0.38, b], [x + a, 0.38, -b], [x + a, 0.56, -b], [x + a, 0.56, b], '#5b7078', 1);
    }
    k.fensterband([0, 0.0, 0], [1.4, 0.36, 0.8], 9, 2, { b: 0.08, h: 0.09, tiefe: 5 });
    for (const [x, z, h] of [
      [-0.86, -0.2, 1.5],
      [-0.86, 0.22, 1.25],
    ] as const) {
      k.quader([x, -0.06, z], [0.2, 0.16, 0.2], '#7e4635');
      k.stumpf([x, 0.08, z], 0.082, 0.052, h, '#8d4e3b', 11);
      k.stumpf([x, 0.08 + h, z], 0.066, 0.066, 0.05, '#5d3328', 11);
    }
    return {
      k,
      r: 1.2,
      rauch: [
        { ort: [-0.86, 1.62, -0.2], h: 2.6, r: 0.15, farbe: '#4f4b49', deck: 0.46 },
        { ort: [-0.86, 1.38, 0.22], h: 2.4, r: 0.13, farbe: '#575250', deck: 0.42 },
      ],
    };
  },
  kraftwerk: () => {
    const k = neu();
    k.quader([0, -0.06, 0], [1.0, 0.7, 0.56], '#8a6050');
    k.quader([-0.2, 0.62, 0], [0.5, 0.2, 0.44], '#7a5346');
    k.quader([0.72, -0.06, 0.06], [0.46, 0.4, 0.44], '#9c7361');
    k.fensterband([0, 0, 0], [1.0, 0.6, 0.56], 6, 1, { b: 0.075, h: 0.4, tiefe: 3 });
    for (const x of [-0.34, -0.04]) {
      k.stumpf([x, 0.8, -0.02], 0.08, 0.06, 1.05, '#a89a8c', 12);
      k.stumpf([x, 1.8, -0.02], 0.064, 0.064, 0.05, '#77413a', 12);
    }
    // Umspannwerk
    for (let i = 0; i < 4; i++) {
      k.stab([0.4 + i * 0.16, -0.04, 0.52], [0.4 + i * 0.16, 0.36, 0.52], 0.012, '#6e7478', 4);
      k.stumpf([0.4 + i * 0.16, 0.36, 0.52], 0.022, 0.014, 0.07, '#b9b2a2', 6);
    }
    k.stab([0.36, 0.34, 0.52], [0.92, 0.34, 0.52], 0.009, '#6e7478', 4);
    return {
      k,
      r: 1.1,
      rauch: [
        { ort: [-0.34, 1.86, -0.02], h: 2.6, r: 0.15, farbe: '#8b8783', deck: 0.36 },
        { ort: [-0.04, 1.86, -0.02], h: 2.6, r: 0.15, farbe: '#8b8783', deck: 0.36 },
      ],
    };
  },
  labor: () => {
    const k = neu();
    k.quader([0, -0.06, -0.12], [1.2, 0.62, 0.36], '#cdc8bb');
    k.quader([-0.34, -0.06, 0.24], [0.5, 0.3, 0.46], '#b8b3a7');
    for (let i = 0; i < 3; i++) k.fenster([0, 0.06 + i * 0.18, 0.064], 1.1, 0.09, 0, 1, '#2f4450');
    k.fensterband([-0.34, 0, 0.24], [0.5, 0.26, 0.46], 4, 1, { h: 0.12 });
    k.stab([0.4, 0.55, -0.12], [0.4, 0.76, -0.12], 0.02, '#a0a09a');
    k.form(new THREE.CylinderGeometry(0.2, 0.04, 0.09, 12, 1), '#e4e4de', [0.42, 0.82, -0.04], [48, 0, 0]);
    k.stab([-0.46, 0.55, -0.16], [-0.46, 1.1, -0.16], 0.009, '#8d9292', 4);
    k.quader([0.36, -0.05, 0.38], [0.4, 0.012, 0.26], '#5c6164');
    return { k, r: 0.95 };
  },
  windpark: () => {
    const k = neu(),
      dreh: Werk['dreh'] = [];
    for (const [i, [x, z, h]] of (
      [
        [-0.7, 0, 1.35],
        [0.1, -0.35, 1.5],
        [0.8, 0.2, 1.3],
      ] as const
    ).entries()) {
      k.stumpf([x, -0.1, z], 0.04, 0.02, h + 0.1, '#eceeec', 8);
      k.quader([x, h - 0.01, z - 0.01], [0.055, 0.055, 0.15], '#e2e5e3');
      const r = neu();
      r.kugel([0, 0, 0], 0.035, '#d6dad8', 1, 0);
      for (let b = 0; b < 3; b++) {
        const a = (b * 2 * Math.PI) / 3,
          c = Math.cos(a),
          s = Math.sin(a),
          l = 0.56;
        const p = (u: number, v: number, t: number): P3 => [c * u - s * v, s * u + c * v, t];
        r.dreiecke(
          [
            p(0.02, -0.02, 0),
            p(0.12, 0.04, 0.004),
            p(l, 0.004, 0),
            p(0.12, 0.04, -0.004),
            p(0.02, -0.02, 0),
            p(l, 0.004, 0),
          ],
          '#f4f5f3',
          0,
          0.01,
        );
        r.dreiecke(
          [
            p(0.12, 0.04, 0.004),
            p(0.02, -0.02, 0),
            p(l, 0.004, 0),
            p(0.02, -0.02, 0),
            p(0.12, 0.04, -0.004),
            p(l, 0.004, 0),
          ],
          '#dfe2e0',
          0,
          0.01,
        );
      }
      dreh.push({ k: r, ort: [x, h + 0.02, z + 0.1], achse: [0, 0, 1], tempo: 0.85 + i * 0.12 });
    }
    // Solarfeld
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++) {
        k.form(
          new THREE.BoxGeometry(0.17, 0.01, 0.13),
          '#1d3049',
          [-0.5 + j * 0.19, 0.08, 0.55 + i * 0.17],
          [32, 0, 0],
        );
        k.stab(
          [-0.5 + j * 0.19, -0.05, 0.53 + i * 0.17],
          [-0.5 + j * 0.19, 0.08, 0.55 + i * 0.17],
          0.008,
          '#8d9290',
          3,
        );
      }
    return { k, r: 1.15, dreh };
  },
  reinraum: () => {
    const k = neu();
    k.quader([0, -0.06, 0], [1.7, 0.5, 0.9], '#eceeec');
    k.quader([0, 0.44, 0], [1.72, 0.03, 0.92], '#c3c9c9');
    k.quader([-0.2, 0.46, -0.1], [1.1, 0.13, 0.5], '#d4d9d8');
    for (let i = 0; i < 6; i++) k.stumpf([-0.62 + i * 0.17, 0.59, -0.1], 0.05, 0.05, 0.05, '#9aa3a4', 9);
    // Gelbes Licht im Belichtungssaal
    k.fenster([0.36, 0.1, 0.454], 0.78, 0.17, 0, 1.8, '#f2c23c');
    k.fenster([-0.42, 0.1, 0.454], 0.7, 0.17, 0, 1, '#2c4552');
    k.quader([-0.56, -0.06, 0.56], [0.42, 0.3, 0.3], '#5d7684');
    k.fensterband([-0.56, 0, 0.56], [0.42, 0.26, 0.3], 4, 1, { h: 0.17, b: 0.085, f: '#2a3f4b', seiten: 1 });
    for (const [x, h] of [
      [0.98, 0.5],
      [1.14, 0.42],
    ] as const) {
      k.stumpf([x, -0.05, -0.16], 0.07, 0.07, h, '#f4f5f4', 11);
      k.kugel([x, h - 0.05, -0.16], 0.07, '#f4f5f4', [1, 0.6, 1], 1);
    }
    k.stab([0.85, 0.24, -0.16], [0.98, 0.24, -0.16], 0.014, '#a9b0b0', 5);
    return { k, r: 1.35 };
  },
};

/** Platz eines Baus auf der Karte: vorgegeben oder der nächste freie Bauplatz */
const REIHE: BauId[] = [
  'steinkreis',
  'ofenplatz',
  'schule',
  'spital',
  'druckerei',
  'akademie',
  'hochofen',
  'fabrik',
  'kraftwerk',
  'labor',
  'reinraum',
];
export function bauplatz(k: Karte, b: BauId): readonly [number, number, number?] {
  if (b === 'dorf') return [k.dorf[0], k.dorf[1], 0];
  const fest = k.bauten[b];
  if (fest) return fest;
  const i = REIHE.indexOf(b);
  return k.plaetze[Math.max(0, i) % k.plaetze.length]!;
}

/* ---------------------------------------------------------------- Verlegtes */
type Y = (x: number, z: number) => number;
/** Band auf dem Gelände: Wege, Kanäle, Gleise */
export function band(
  k: Klotz,
  y: Y,
  l: readonly P[],
  breite: number,
  f: string,
  heb = 0.014,
  rand?: string,
): void {
  const n = l.length;
  const p = (i: number, s: number, b: number): P3 => {
    const [x, z] = l[i]!,
      a = l[Math.max(0, i - 1)]!,
      c = l[Math.min(n - 1, i + 1)]!,
      dx = c[0] - a[0],
      dz = c[1] - a[1],
      q = Math.hypot(dx, dz) || 1;
    const X = x - (dz / q) * b * s,
      Z = z + (dx / q) * b * s;
    return [X, Math.max(y(X, Z), y(x, z) - 0.02) + heb, Z];
  };
  for (let i = 0; i < n - 1; i++) {
    k.viereck(
      p(i, 1, breite / 2),
      p(i + 1, 1, breite / 2),
      p(i + 1, -1, breite / 2),
      p(i, -1, breite / 2),
      f,
      0,
      0.06,
    );
    if (rand)
      for (const s of [1, -1]) {
        const a = p(i, s, breite / 2),
          b = p(i + 1, s, breite / 2),
          c = p(i + 1, s, breite / 2 + 0.03),
          d = p(i, s, breite / 2 + 0.03);
        for (const q of [a, b, c, d]) (q as [number, number, number])[1] += 0.012;
        if (s > 0) k.viereck(d, c, b, a, rand);
        else k.viereck(a, b, c, d, rand);
      }
  }
}
const drin = (l: P[]): P[] => l.filter(([x, z]) => Math.hypot(x, z) < 9.93);

export function verlegt(b: BauId, karte: Karte, welt: WeltId, land: Y, oben: Y): Werk | null {
  const f = F[welt],
    k = neu();
  if (b === 'strasse') {
    for (const w of Object.values(karte.wege)) {
      if (w.see) continue;
      const l = drin(kurve(w.p, 46));
      band(k, oben, l, 0.17, '#bfb09a', 0.02, '#8f8371');
      // Brücke, wo der Weg über Wasser führt
      l.forEach(([x, z], i) => {
        if (land(x, z) < -0.02 && i > 0)
          k.quader(
            [x, -0.25, z],
            [0.2, 0.26, 0.09],
            f.stein,
            (Math.atan2(z - l[i - 1]![1], x - l[i - 1]![0]) * -180) / Math.PI,
          );
      });
      for (let i = 9; i < l.length; i += 12)
        k.stumpf(
          [l[i]![0] + 0.17, oben(l[i]![0] + 0.17, l[i]![1]) - 0.02, l[i]![1]],
          0.022,
          0.018,
          0.12,
          '#ded4c0',
          6,
        );
    }
    return { k, r: 0, liegt: true };
  }
  if (b === 'kanal') {
    // Vom Fluss zu jeder Flur ein Stichkanal, dort verzweigt
    for (const e of karte.fluren) {
      let best: P = karte.fluss[0]!,
        d = 1e9;
      for (const p of karte.fluss) {
        const q = Math.hypot(p[0] - e[0], p[1] - e[1]);
        if (q < d && Math.hypot(...p) < 9.4) [best, d] = [p, q];
      }
      if (d > 7.5) continue;
      const m: P = [e[0], e[1]],
        ziel: P = [e[0] + (e[0] - best[0]) * 0.22, e[1] + (e[1] - best[1]) * 0.22];
      const l = kurve([best, [(best[0] + m[0]) / 2 + 0.2, (best[1] + m[1]) / 2 - 0.15], m, ziel], 26);
      band(k, land, l, 0.09, '#3f7580', 0.03, '#a68f66');
      const w = Math.atan2(ziel[1] - best[1], ziel[0] - best[0]);
      for (const s of [-1, 1])
        for (const t of [0.15, 0.62]) {
          const a: P = [
            m[0] + (ziel[0] - m[0]) * t - (m[0] - best[0]) * (1 - t) * 0.25,
            m[1] + (ziel[1] - m[1]) * t - (m[1] - best[1]) * (1 - t) * 0.25,
          ];
          band(
            k,
            land,
            kurve([a, [a[0] - Math.sin(w) * s * e[2] * 0.62, a[1] + Math.cos(w) * s * e[3] * 0.62]], 9),
            0.055,
            '#477d86',
            0.03,
            '#a68f66',
          );
        }
    }
    return { k, r: 0, liegt: true };
  }
  if (b === 'wasserleitung') {
    const l = kurve(karte.leitung, 60),
      a = l[0]!,
      h0 = Math.max(land(...a) + 0.12, 0.95),
      n = 15;
    for (let i = 0; i <= n; i++) {
      const [x, z] = l[Math.round((i / n) * 60)]!,
        y = land(x, z),
        h = h0 - (i / n) * 0.16;
      const [x2, z2] = l[Math.min(60, Math.round((i / n) * 60) + 2)]!,
        w = (Math.atan2(z2 - z, x2 - x) * -180) / Math.PI;
      if (h - y > 0.05) k.quader([x, y - 0.06, z], [0.09, h - y + 0.04, 0.12], f.stein, w);
      if (i < n) {
        const [u, v] = l[Math.round(((i + 1) / n) * 60)]!,
          mx = (x + u) / 2,
          mz = (z + v) / 2,
          d = Math.hypot(u - x, v - z),
          q = (Math.atan2(v - z, u - x) * -180) / Math.PI;
        k.quader([mx, h - 0.05, mz], [d + 0.02, 0.09, 0.13], '#cbbfa9', q);
        k.quader([mx, h + 0.04, mz], [d + 0.02, 0.006, 0.06], '#4c7f88', q);
        // Bogen
        for (const s of [-1, 1])
          k.form(
            new THREE.BoxGeometry(0.1, 0.05, 0.11),
            f.stein,
            [mx + ((u - x) / d) * s * d * 0.33, h - 0.085, mz + ((v - z) / d) * s * d * 0.33],
            [0, q, s * 32],
          );
      }
    }
    const e = l[60]!;
    k.stumpf([e[0], land(...e) - 0.04, e[1]], 0.2, 0.2, 0.13, f.stein, 12);
    k.stumpf([e[0], land(...e) + 0.085, e[1]], 0.165, 0.165, 0.006, '#4c8089', 12);
    return { k, r: 0, liegt: true };
  }
  if (b === 'terrassen') return { k, r: 0, liegt: true };
  if (b === 'bahn') {
    const l = drin(kurve(karte.bahn, 90));
    band(k, oben, l, 0.2, '#8d857b', 0.018);
    for (let i = 0; i < l.length - 1; i++) {
      const [x, z] = l[i]!,
        [u, v] = l[i + 1]!,
        w = (Math.atan2(v - z, u - x) * -180) / Math.PI;
      k.quader([x, oben(x, z) + 0.016, z], [0.028, 0.012, 0.17], '#55443a', w);
      k.quader(
        [(x + u) / 2, oben((x + u) / 2, (z + v) / 2) + 0.016, (z + v) / 2],
        [0.028, 0.012, 0.17],
        '#55443a',
        w,
      );
    }
    const mitte = l.map(([x, z], i): P => {
      const [u, v] = l[Math.min(l.length - 1, i + 1)]!,
        [s, t] = l[Math.max(0, i - 1)]!,
        q = Math.hypot(u - s, v - t) || 1;
      return [-(v - t) / q, (u - s) / q].map((o, j) => (j ? z : x) + o * 0.05) as unknown as P;
    });
    const gegen = l.map(([x, z], i): P => [2 * x - mitte[i]![0], 2 * z - mitte[i]![1]]);
    for (const g of [mitte, gegen]) band(k, oben, g, 0.014, '#3c3c40', 0.036);
    // Bahnhof an der dem Ort nächsten Stelle
    let j = 0;
    l.forEach((p, i) => {
      if (
        Math.hypot(p[0] - karte.dorf[0], p[1] - karte.dorf[1]) <
        Math.hypot(l[j]![0] - karte.dorf[0], l[j]![1] - karte.dorf[1])
      )
        j = i;
    });
    const [x, z] = l[j]!,
      [u, v] = l[Math.min(l.length - 1, j + 1)]!,
      w = Math.atan2(v - z, u - x),
      zu = Math.sign((karte.dorf[0] - x) * -Math.sin(w) + (karte.dorf[1] - z) * Math.cos(w)) || 1;
    const sx = x - Math.sin(w) * zu * 0.36,
      sz = z + Math.cos(w) * zu * 0.36;
    k.bei(sx, oben(sx, sz), sz, (-w * 180) / Math.PI);
    k.quader([0, -0.08, 0], [0.9, 0.12, 0.3], '#b5aa98');
    k.quader([0, 0.03, 0], [0.62, 0.26, 0.2], '#9a5c46');
    k.giebel([0, 0.28, 0], [0.74, 0.14, 0.34], '#4c4a4a', 0, '#9a5c46');
    k.fensterband([0, 0.04, 0], [0.62, 0.22, 0.2], 5, 1, { b: 0.06, h: 0.12, tiefe: 1 });
    k.null();
    return { k, r: 0, liegt: true };
  }
  return null;
}
/** Strommasten vom Kraftwerk zum Ort */
export function leitungsmasten(karte: Karte, land: Y): Klotz {
  const k = neu(),
    a = bauplatz(karte, 'kraftwerk'),
    e = karte.dorf,
    n = 6,
    sp: P3[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = a[0] + 0.6 + (e[0] - a[0] - 0.6) * t,
      z = a[1] + 0.5 + (e[1] - a[1] - 0.5) * t,
      y = Math.max(0, land(x, z));
    if (i === n) break;
    const w = Math.atan2(e[1] - a[1], e[0] - a[0]) + Math.PI / 2,
      c = Math.cos(w),
      s = Math.sin(w),
      h = 0.78;
    for (const [q, r] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const)
      k.stab(
        [x + q * 0.055, y - 0.05, z + r * 0.055],
        [x + q * 0.012, y + h, z + r * 0.012],
        0.008,
        '#80878a',
        3,
      );
    for (const g of [0.62, 0.74])
      k.stab([x - c * 0.16, y + g, z - s * 0.16], [x + c * 0.16, y + g, z + s * 0.16], 0.008, '#80878a', 3);
    sp.push([-0.16, 0.16].map((q): P3 => [x + c * q, y + 0.62, z + s * q]));
  }
  for (let i = 0; i < sp.length - 1; i++)
    for (const j of [0, 1]) {
      const A = sp[i]![j]!,
        B = sp[i + 1]![j]!,
        M: P3 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 0.07, (A[2] + B[2]) / 2];
      k.stab(A, M, 0.0035, '#3b4042', 3);
      k.stab(M, B, 0.0035, '#3b4042', 3);
    }
  return k;
}
/** Stützmauern der Terrassen */
export function mauern(orte: { x: number; z: number }[], land: Y, f: string): Klotz {
  const k = neu();
  for (const o of orte) {
    const y = land(o.x, o.z);
    for (const s of [1, -1]) k.quader([o.x, y - 0.4, o.z + s * 0.33], [0.9, 0.45, 0.05], f);
    for (const s of [1, -1]) k.quader([o.x + s * 0.44, y - 0.4, o.z], [0.05, 0.45, 0.66], f);
  }
  return k;
}
export const werk = (b: BauId, w: WeltId): Werk | null => BAUER[b]?.(w, F[w]) ?? null;
export const steinfarbe = (w: WeltId): string => F[w].stein;
export { abstand, inEllipse };
