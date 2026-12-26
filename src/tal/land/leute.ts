import * as THREE from 'three';
import { sanft } from '../../three/buehne.ts';
import { ARBEITEN, HAENDE, type ArbeitId, type Plan, type WeltId } from '../typen.ts';
import { Klotz, type P3 } from './klotz.ts';

/** Die zwölf Hände als Spielfiguren. Jede steht dort, wo ihre Arbeit geschieht. */
type Rolle = ArbeitId | 'frei';
const HAUT: Record<WeltId, string[]> = {
  aue: ['#a57a58', '#8d6647', '#b58a66'],
  savanne: ['#5b3f2d', '#6b4a35', '#4e3526'],
  kueste: ['#b98f69', '#a57c59', '#c49b76'],
  hochland: ['#9b6c4b', '#8a5e40', '#ab7b58'],
};
const HOLZ = '#7b6046',
  STEIN = '#5b6064';

function figur(rolle: Rolle, haut: string, tuch: string, haar: string, stufe: number): THREE.BufferGeometry {
  const k = new Klotz();
  const arm = (a: P3, b: P3): void => void k.stab(a, b, 0.018, haut, 5, 0.014);
  const sitzt = rolle === 'frei' || rolle === 'handwerk' || rolle === 'versuchen';
  const h = sitzt ? 0.075 : 0.17,
    vor = rolle === 'sammeln' || rolle === 'felder' ? 0.075 : 0;
  if (sitzt) {
    k.stab([0.035, 0.05, 0], [0.06, 0.03, 0.12], 0.024, tuch, 5);
    k.stab([-0.035, 0.05, 0], [-0.06, 0.03, 0.12], 0.024, tuch, 5);
  } else {
    const g = rolle === 'erkunden' || rolle === 'handel' || rolle === 'jagen' ? 0.055 : 0.02;
    k.stab([0.03, 0.19, 0], [0.035, 0, g], 0.021, haut, 5, 0.016);
    k.stab([-0.03, 0.19, 0], [-0.035, 0, -g], 0.021, haut, 5, 0.016);
  }
  const s: P3 = [0, h + 0.175, vor],
    kopf: P3 = [0, h + 0.235, vor * 1.5 + 0.008];
  k.stab([0, h - 0.035, 0], s, 0.062, tuch, 7, 0.045);
  k.kugel(kopf, 0.043, haut, [0.92, 1.1, 1], 1);
  k.kugel([kopf[0], kopf[1] + 0.016, kopf[2] - 0.012], 0.042, haar, [1, 0.9, 0.95], 1);
  const r: P3 = [0.052, s[1] - 0.012, s[2]],
    l: P3 = [-0.052, s[1] - 0.012, s[2]];
  switch (rolle) {
    case 'sammeln':
      arm(r, [0.06, 0.15, 0.15]);
      arm(l, [-0.09, 0.17, 0.1]);
      k.stumpf([-0.1, 0.06, 0.12], 0.036, 0.055, 0.075, '#a98a55', 8);
      k.stumpf([-0.1, 0.128, 0.12], 0.045, 0.04, 0.012, '#a34f3a', 7);
      break;
    case 'jagen':
      arm(r, [0.1, 0.24, 0.07]);
      arm(l, [-0.08, 0.19, 0.03]);
      k.stab([0.1, 0.0, 0.05], [0.1, 0.56, 0.11], 0.007, HOLZ, 4);
      k.kegel([0.1, 0.55, 0.11], 0.016, 0.06, STEIN, 4);
      break;
    case 'fischen':
      arm(r, [0.05, 0.27, 0.13]);
      arm(l, [-0.03, 0.25, 0.13]);
      k.stab([0.02, 0.24, 0.08], [0.02, 0.5, 0.5], 0.007, HOLZ, 4, 0.003);
      k.stab([0.02, 0.5, 0.5], [0.02, -0.05, 0.54], 0.0022, '#d8d6ca', 3);
      break;
    case 'felder':
      arm(r, [0.05, 0.16, 0.16]);
      arm(l, [-0.03, 0.22, 0.13]);
      if (stufe < 5) {
        k.stab([-0.04, 0.27, 0.08], [0.06, 0.02, 0.26], 0.008, HOLZ, 4);
        k.quader([0.062, -0.01, 0.265], [0.05, 0.05, 0.016], STEIN);
      } else k.quader([0, 0, 0.24], [0.09, 0.07, 0.06], '#a3893f');
      break;
    case 'herden':
      arm(r, [0.11, 0.25, 0.05]);
      arm(l, [-0.07, 0.19, 0.02]);
      k.stab([0.11, 0, 0.05], [0.11, 0.42, 0.05], 0.008, HOLZ, 4);
      k.stab([0.11, 0.42, 0.05], [0.08, 0.45, 0.05], 0.008, HOLZ, 4);
      break;
    case 'rohstoffe':
      arm(r, [0.05, 0.42, 0.04]);
      arm(l, [-0.03, 0.4, 0.05]);
      k.stab([0.02, 0.36, 0.09], [0.02, 0.52, -0.08], 0.009, HOLZ, 4);
      k.stab([0.02, 0.47, -0.13], [0.02, 0.56, -0.02], 0.012, STEIN, 4, 0.006);
      k.kugel([0.05, 0.02, 0.2], 0.05, '#8c867b', [1, 0.7, 1], 0);
      break;
    case 'handwerk':
      arm(r, [0.05, 0.17, 0.13]);
      arm(l, [-0.05, 0.09, 0.15]);
      k.quader([0, 0, 0.19], [0.13, 0.055, 0.09], '#83694c');
      k.kugel([0, 0.08, 0.19], 0.026, '#b06a42', [1.1, 0.8, 1], 0);
      k.stab([0.05, 0.14, 0.14], [0.03, 0.22, 0.17], 0.007, HOLZ, 4);
      break;
    case 'bauen':
      arm(r, [0.07, 0.37, 0.05]);
      arm(l, [-0.06, 0.36, 0.05]);
      k.stab([-0.22, 0.4, 0.04], [0.24, 0.4, 0.03], 0.02, '#9a7a55', 5);
      break;
    case 'versuchen':
      arm(r, [0.05, 0.14, 0.14]);
      arm(l, [-0.045, 0.2, 0.06]);
      if (stufe < 3)
        for (let i = 0; i < 4; i++)
          k.kugel(
            [Math.cos(i * 1.6) * 0.05, 0.012, 0.2 + Math.sin(i * 1.6) * 0.05],
            0.018,
            ['#4f9179', '#96432a', '#d9b24c', '#ece7da'][i]!,
            1,
            0,
          );
      else {
        k.quader([0, 0, 0.2], [0.17, 0.075, 0.1], '#7f654a');
        k.stumpf([-0.035, 0.075, 0.2], 0.02, 0.012, 0.045, '#8fb7bb', 7, 0, stufe > 4 ? 1 : 0);
        k.stumpf([0.04, 0.075, 0.2], 0.013, 0.013, 0.035, '#b48a4a', 7);
      }
      break;
    case 'lehren':
      arm(r, [0.1, 0.4, 0.07]);
      arm(l, [-0.07, 0.22, 0.09]);
      for (const [x, z] of [
        [-0.13, 0.27],
        [0.02, 0.33],
        [0.16, 0.25],
      ] as const) {
        k.stumpf([x, 0, z], 0.038, 0.026, 0.09, '#8a7a5c', 6);
        k.kugel([x, 0.115, z], 0.03, haut, 1, 1);
        k.kugel([x, 0.125, z + 0.008], 0.029, haar, [1, 0.9, 0.9], 0);
      }
      break;
    case 'erkunden':
      arm(r, [0.09, 0.26, 0.1]);
      arm(l, [-0.07, 0.21, -0.05]);
      k.stab([0.09, 0, 0.12], [0.09, 0.38, 0.1], 0.007, HOLZ, 4);
      k.quader([0, 0.2, -0.085], [0.085, 0.13, 0.06], '#8a6a45');
      k.stab([-0.06, 0.35, -0.085], [0.06, 0.35, -0.085], 0.021, '#b3a078', 6);
      break;
    case 'handel':
      arm(r, [0.05, 0.43, 0.02]);
      arm(l, [-0.05, 0.43, 0.02]);
      k.stumpf([0, kopf[1] + 0.045, 0], 0.06, 0.075, 0.075, '#a98a55', 8);
      k.kugel([0, kopf[1] + 0.13, 0], 0.055, '#c2a669', [1, 0.6, 1], 0);
      break;
    default:
      arm(r, [0.05, 0.1, 0.13]);
      arm(l, [-0.05, 0.1, 0.13]);
  }
  return k.fertig();
}

interface Figur {
  mesh: THREE.Mesh;
  rolle: Rolle;
  von: THREE.Vector3;
  nach: THREE.Vector3;
  dreh: number;
  t: number;
  warten: number;
}
export type Orte = (rolle: Rolle, i: number) => { x: number; z: number; dreh: number };

export class Leute {
  readonly gruppe = new THREE.Group();
  private f: Figur[] = [];
  private geo = new Map<string, THREE.BufferGeometry>();
  private stoff: THREE.Material;
  private welt: WeltId;
  private y: (x: number, z: number) => number;

  constructor(welt: WeltId, stoff: THREE.Material, y: (x: number, z: number) => number) {
    this.stoff = stoff;
    this.welt = welt;
    this.y = y;
  }
  private bild(rolle: Rolle, i: number, tuch: string, stufe: number): THREE.BufferGeometry {
    const s = stufe < 3 ? 0 : stufe < 5 ? 3 : 5,
      h = i % 3,
      key = `${rolle}|${h}|${tuch}|${s}`;
    let g = this.geo.get(key);
    if (!g)
      this.geo.set(
        key,
        (g = figur(rolle, HAUT[this.welt][h]!, tuch, ['#231c18', '#2f241d', '#4a3a2e'][h]!, s)),
      );
    return g;
  }
  zeige(plan: Plan, tuch: string, stufe: number, orte: Orte, frei: number, sofort: boolean): void {
    // Hände behalten ihre Arbeit, soweit es geht; nur die übrigen ziehen um
    const soll: Rolle[] = [];
    for (const a of ARBEITEN) for (let i = 0; i < plan[a]; i++) soll.push(a);
    for (let i = 0; i < frei; i++) soll.push('frei');
    while (this.f.length < HAENDE) {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.stoff);
      mesh.castShadow = true;
      mesh.visible = false;
      this.gruppe.add(mesh);
      this.f.push({
        mesh,
        rolle: 'frei',
        von: new THREE.Vector3(),
        nach: new THREE.Vector3(),
        dreh: 0,
        t: 1,
        warten: 0,
      });
    }
    const rest = [...soll],
      bleibt = this.f.map((f) => {
        const i = f.mesh.visible ? rest.indexOf(f.rolle) : -1;
        if (i < 0) return false;
        rest.splice(i, 1);
        return true;
      });
    const zahl = new Map<Rolle, number>();
    let n = 0;
    this.f.forEach((f, i) => {
      const neu = !bleibt[i];
      if (neu) {
        const r = rest.shift();
        if (!r) {
          f.mesh.visible = false;
          return;
        }
        f.rolle = r;
      }
      const j = zahl.get(f.rolle) ?? 0;
      zahl.set(f.rolle, j + 1);
      const o = orte(f.rolle, j),
        ziel = new THREE.Vector3(o.x, this.y(o.x, o.z), o.z);
      f.mesh.geometry = this.bild(f.rolle, i, tuch, stufe);
      f.dreh = o.dreh;
      const erst = !f.mesh.visible;
      f.mesh.visible = true;
      if (ziel.distanceTo(f.nach) > 0.01) {
        f.von.copy(erst ? ziel : f.mesh.position);
        f.nach.copy(ziel);
        f.t = sofort || erst ? 1 : 0;
        f.warten = sofort ? 0 : n++ * 0.05;
      }
      if (f.t >= 1) {
        f.mesh.position.copy(f.nach);
        f.mesh.rotation.y = f.dreh;
      }
    });
  }
  takt(dt: number, t: number, ruhig: boolean): boolean {
    let r = false;
    this.f.forEach((f, i) => {
      if (f.t < 1) {
        r = true;
        if ((f.warten -= dt) > 0) return;
        f.t = Math.min(1, f.t + dt / 0.75);
        const s = sanft(f.t);
        // Wie eine Spielfigur, die jemand umsetzt
        f.mesh.position.lerpVectors(f.von, f.nach, s);
        f.mesh.position.y += Math.sin(Math.PI * s) * Math.min(1.1, 0.25 + f.von.distanceTo(f.nach) * 0.16);
        f.mesh.rotation.y += (f.dreh - f.mesh.rotation.y) * s;
      } else if (!ruhig) {
        const q = f.rolle;
        f.mesh.rotation.x =
          q === 'rohstoffe' || q === 'felder' || q === 'sammeln'
            ? Math.max(0, Math.sin(t * 2.6 + i * 1.7)) * 0.17
            : q === 'handwerk'
              ? Math.max(0, Math.sin(t * 5 + i)) * 0.05
              : 0;
        f.mesh.rotation.y = f.dreh + Math.sin(t * 0.6 + i * 2.1) * 0.09;
      }
    });
    return r;
  }
  entsorge(): void {
    for (const g of this.geo.values()) g.dispose();
  }
}

/* ------------------------------------------------------------------- Tiere */
export type Tierart = 'hirsch' | 'antilope' | 'vikunja' | 'schaf' | 'rind' | 'lama' | 'huhn' | 'esel';
export function tierform(art: Tierart, k = new Klotz()): Klotz {
  const M: Record<Tierart, { l: number; h: number; d: number; hals: number; f: string; f2: string }> = {
    hirsch: { l: 0.21, h: 0.17, d: 0.06, hals: 0.11, f: '#96673f', f2: '#d8c3a0' },
    antilope: { l: 0.2, h: 0.16, d: 0.055, hals: 0.1, f: '#c08a52', f2: '#efe3cb' },
    vikunja: { l: 0.18, h: 0.17, d: 0.055, hals: 0.15, f: '#c1895a', f2: '#efe4d2' },
    schaf: { l: 0.17, h: 0.11, d: 0.085, hals: 0.045, f: '#ddd3bd', f2: '#5d5044' },
    rind: { l: 0.27, h: 0.17, d: 0.1, hals: 0.055, f: '#7c4f34', f2: '#efe7d6' },
    lama: { l: 0.19, h: 0.16, d: 0.08, hals: 0.15, f: '#e2d6bd', f2: '#a08157' },
    huhn: { l: 0.09, h: 0.05, d: 0.05, hals: 0.035, f: '#a5532f', f2: '#cf9a3c' },
    esel: { l: 0.23, h: 0.17, d: 0.075, hals: 0.09, f: '#857a6e', f2: '#cfc6b6' },
  };
  const m = M[art],
    y = m.h,
    L = m.l / 2;
  k.form(new THREE.BoxGeometry(m.l, m.d * 1.15, m.d), m.f, [0, y, 0]);
  k.stab(
    [L * 0.85, y + 0.01, 0],
    [L + 0.035, y + m.hals, 0],
    m.d * 0.34,
    art === 'schaf' ? m.f2 : m.f,
    5,
    m.d * 0.25,
  );
  k.form(
    new THREE.BoxGeometry(0.065 * (m.l / 0.2), 0.036, 0.034),
    art === 'schaf' ? m.f2 : m.f,
    [L + 0.06, y + m.hals + 0.01, 0],
    [0, 0, -18],
  );
  for (const x of [-0.82, 0.78])
    for (const z of [-1, 1])
      k.stab(
        [x * L, y - m.d * 0.3, z * m.d * 0.32],
        [x * L, 0, z * m.d * 0.32],
        0.011,
        art === 'schaf' ? m.f2 : m.f,
        4,
        0.008,
      );
  if (art === 'hirsch' || art === 'antilope')
    for (const z of [-1, 1])
      k.stab(
        [L + 0.035, y + m.hals + 0.025, z * 0.012],
        [L + (art === 'hirsch' ? 0.0 : -0.02), y + m.hals + 0.12, z * (art === 'hirsch' ? 0.07 : 0.025)],
        0.005,
        '#4c3b2c',
        3,
      );
  if (art === 'rind')
    for (const z of [-1, 1])
      k.stab(
        [L + 0.04, y + m.hals + 0.03, z * 0.02],
        [L + 0.055, y + m.hals + 0.075, z * 0.075],
        0.007,
        '#e8dfca',
        3,
      );
  if (art !== 'schaf')
    k.form(new THREE.BoxGeometry(m.l * 0.7, m.d * 0.3, m.d * 0.8), m.f2, [0, y - m.d * 0.5, 0]);
  return k;
}

/** Was auf dem Weg zu den Nachbarn unterwegs ist */
export type Fahrzeug = 'traeger' | 'lasttier' | 'wagen' | 'laster' | 'boot' | 'segler' | 'dampfer';
export function fahrzeug(art: Fahrzeug, tuch: string): THREE.BufferGeometry {
  const k = new Klotz();
  const mann = (x: number): void => {
    k.stab([x, 0.02, 0.02], [x, 0.17, 0], 0.022, '#7a5a42', 5);
    k.stab([x, 0.15, 0], [x, 0.31, 0], 0.05, tuch, 6, 0.036);
    k.kugel([x, 0.35, 0], 0.036, '#8d6647', 1, 1);
  };
  const rad = (x: number, y: number, q: number, r: number): void =>
    void k.form(new THREE.CylinderGeometry(r, r, 0.02, 9), '#4b3a2b', [x, y, q], [90, 0, 0]);
  if (art === 'traeger') {
    for (const x of [-0.2, 0.05, 0.28]) {
      mann(x);
      k.kugel([x - 0.05, 0.29, 0], 0.055, '#b3935c', [0.8, 1.1, 1], 0);
    }
  } else if (art === 'lasttier') {
    mann(0.34);
    for (const x of [0, -0.4]) {
      k.bei(x, 0, 0);
      tierform('esel', k);
      k.null();
      for (const q of [-0.07, 0.07]) k.kugel([x, 0.17, q], 0.05, '#c0a068', [1.3, 1, 0.8], 0);
    }
  } else if (art === 'wagen') {
    k.bei(0.3, 0, 0.05);
    tierform('rind', k);
    k.bei(0.3, 0, -0.07);
    tierform('rind', k);
    k.null();
    k.quader([-0.14, 0.1, 0], [0.36, 0.1, 0.18], '#8a6a48');
    k.kugel([-0.14, 0.21, 0], 0.13, '#c8ab6d', [1.2, 0.5, 0.7], 0);
    for (const x of [-0.26, -0.02]) for (const q of [-0.105, 0.105]) rad(x, 0.075, q, 0.075);
  } else if (art === 'laster') {
    k.quader([-0.06, 0.07, 0], [0.34, 0.17, 0.15], tuch);
    k.quader([0.18, 0.06, 0], [0.12, 0.13, 0.14], '#d9d9d2');
    k.fenster([0.241, 0.11, 0], 0.11, 0.06, 90, 1);
    for (const x of [-0.16, 0.0, 0.18]) for (const q of [-0.07, 0.07]) rad(x, 0.045, q, 0.045);
  } else {
    const L = art === 'dampfer' ? 0.42 : art === 'segler' ? 0.36 : 0.26,
      B = L * 0.26,
      h = art === 'dampfer' ? 0.13 : 0.09,
      f = art === 'dampfer' ? '#3f454a' : '#74563b';
    const bug: P3 = [L, h + 0.05, 0],
      heck: P3 = [-L, h + 0.02, 0],
      a: P3 = [-L * 0.6, h, B],
      b: P3 = [L * 0.5, h, B],
      c: P3 = [-L * 0.6, h, -B],
      d: P3 = [L * 0.5, h, -B],
      u: P3 = [-L * 0.7, -0.05, 0],
      v: P3 = [L * 0.65, -0.05, 0];
    k.dreiecke([a, u, v, a, v, b, b, v, bug, heck, u, a, d, v, u, d, u, c, bug, v, d, c, u, heck], f);
    k.dreiecke([a, b, d, a, d, c, b, bug, d, heck, a, c], '#a98a63');
    if (art === 'boot') {
      for (const x of [-0.08, 0.1]) {
        k.stab([x, h - 0.03, 0], [x, h + 0.13, 0], 0.04, tuch, 6, 0.03);
        k.kugel([x, h + 0.165, 0], 0.03, '#8d6647', 1, 0);
        k.stab([x, h + 0.08, 0.03], [x - 0.05, -0.02, B + 0.1], 0.006, '#5f4a36', 3);
      }
    } else if (art === 'segler') {
      for (const [x, s] of [
        [0.1, 0.62],
        [-0.17, 0.5],
      ] as const) {
        k.stab([x, h - 0.02, 0], [x, h + s, 0], 0.01, '#5f4a36', 5);
        for (let i = 0; i < 2; i++) {
          const y = h + 0.1 + i * s * 0.42,
            w = 0.15 - i * 0.035,
            q = s * 0.36;
          const e: P3 = [x + 0.012, y, -w],
            g: P3 = [x + 0.012, y, w],
            m: P3 = [x + 0.06, y + q * 0.45, 0],
            o: P3 = [x + 0.012, y + q, w * 0.86],
            p: P3 = [x + 0.012, y + q, -w * 0.86];
          k.dreiecke(
            [e, m, g, g, m, o, o, m, p, p, m, e, e, g, m, g, o, m, o, p, m, p, e, m],
            '#ece2ca',
            0,
            0.04,
          );
        }
      }
    } else {
      k.quader([-0.06, h, 0], [0.4, 0.07, B * 1.5], '#e6e2d6');
      k.quader([0.05, h + 0.07, 0], [0.14, 0.06, B * 1.2], '#e6e2d6');
      k.fensterband([-0.06, h, 0], [0.4, 0.07, B * 1.5], 7, 1, { b: 0.025, h: 0.025, tiefe: 1 });
      for (const x of [-0.14, -0.02]) k.stumpf([x, h + 0.07, 0], 0.028, 0.026, 0.16, '#a34b33', 8);
    }
  }
  return k.fertig();
}
export function zug(tuch: string): { lok: THREE.BufferGeometry; wagen: THREE.BufferGeometry } {
  const l = new Klotz(),
    w = new Klotz();
  l.form(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 10), '#2f3437', [0.05, 0.125, 0], [0, 0, 90]);
  l.quader([0, 0.035, 0], [0.4, 0.035, 0.12], '#7c2f25');
  l.quader([-0.14, 0.06, 0], [0.12, 0.17, 0.13], tuch);
  l.quader([-0.14, 0.225, 0], [0.15, 0.014, 0.15], '#2f3437');
  l.stumpf([0.13, 0.17, 0], 0.017, 0.027, 0.07, '#2f3437', 8);
  l.fenster([0.183, 0.1, 0], 0.03, 0.03, 90, 2, '#ffe9b0');
  for (const x of [-0.12, 0, 0.12])
    for (const z of [-0.055, 0.055])
      l.form(new THREE.CylinderGeometry(0.038, 0.038, 0.012, 9), '#8f3a2d', [x, 0.04, z], [90, 0, 0]);
  w.quader([0, 0.035, 0], [0.34, 0.13, 0.12], tuch);
  w.quader([0, 0.165, 0], [0.36, 0.02, 0.135], '#54595b');
  w.fensterband([0, 0.05, 0], [0.34, 0.1, 0.12], 6, 1, { b: 0.032, h: 0.045, tiefe: 1 });
  for (const x of [-0.11, 0.11])
    for (const z of [-0.055, 0.055])
      w.form(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 8), '#33383a', [x, 0.03, z], [90, 0, 0]);
  return { lok: l.fertig(), wagen: w.fertig() };
}
