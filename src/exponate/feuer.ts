import * as THREE from 'three';
import { zufall, zwischen } from '../core/zufall.ts';
import { Bau, blatt, dreh, kugel, rohr, unruhe, type P2 } from '../three/kit.ts';
import { stoff } from '../three/stoff.ts';
import { STEINE, steinNetz, zweiseitig } from '../three/stein.ts';
import { feldstein, feuerstelle } from '../three/natur.ts';
import { auflegen } from './schlag.ts';
import type { Exponatbau } from './index.ts';

/** Fisch in Seitenlage; Länge 1 */
export function fisch(b: Bau, pos: [number, number, number], rot: [number, number, number], mass: number, gar = 0): void {
  const profil: P2[] = [[0, -0.5], [0.05, -0.47], [0.115, -0.36], [0.155, -0.15], [0.14, 0.08], [0.07, 0.3], [0.035, 0.4], [0, 0.42]];
  const haut = stoff('leder', { farbe: gar ? '#8d6a40' : '#8b938d', farbe2: gar ? '#4c321d' : '#5c665f', rau: 0.45, skala: 2.4, relief: 0.6 });
  b.nimm(dreh(profil, 30, { knick: 1 }), haut, pos, rot, [mass, mass, mass * 0.42]);
  const flosse = (form: P2[]): THREE.BufferGeometry => {
    const s = new THREE.ShapeGeometry(new THREE.Shape(form.map(([x, y]) => new THREE.Vector2(x, y))));
    return s;
  };
  const fl = stoff('leder', { farbe: gar ? '#5d4229' : '#6a736b', farbe2: gar ? '#3a2616' : '#4a534d', doppelseitig: true, skala: 3 });
  b.nimm(flosse([[0, 0.38], [0.17, 0.56], [0.05, 0.5], [-0.05, 0.5], [-0.17, 0.56]]), fl, pos, rot, mass);
  b.nimm(flosse([[0.13, -0.16], [0.24, 0.02], [0.13, 0.1]]), fl, pos, rot, mass);
}

const exponate: Record<string, Exponatbau> = {
  faustkeil: () => {
    const k = zweiseitig(7, { schlaege: 9, retusche: 26, dicke: 0.32 });
    const o = steinNetz(k, STEINE.patina, 60);
    o.rotation.set(-0.12, 0.35, 0.16);
    return { gruppe: o, blick: [0.25, 0.18, 1], schwebt: true, naehe: 0.95 };
  },

  knochenwerkzeug: () => {
    const g = new THREE.Group();
    const f = { kern: '#cdbb94', kern2: '#a98a58', rinde: '#dccca6', rinde2: '#b79a68', rau: 0.6, wellen: 0.25 };
    const k = zweiseitig(21, { laenge: 1.6, breite: 0.56, dicke: 0.28, basis: 0.6, schlaege: 7, retusche: 12 });
    g.add(auflegen(steinNetz(k, f, 56), 0, 0, [-82, 0, 28]));
    const k2 = zweiseitig(23, { laenge: 1.1, breite: 0.4, dicke: 0.2, basis: 0.42, schlaege: 6, retusche: 10 });
    g.add(auflegen(steinNetz(k2, { ...f, kern: '#b99f70', kern2: '#8d6d40' }, 48), 1.15, 0.45, [-84, 0, -20]));
    return { gruppe: g, blick: [0.1, 0.9, 0.8] };
  },

  feuernutzung: () => {
    const b = new Bau();
    const licht = feuerstelle(b, 1, { flammen: 1.5, licht: 3 });
    return {
      gruppe: b.fertig(),
      blick: [0.5, 0.52, 1],
      naehe: 1.12,
      mitte: [0, 0.35, 0],
      laeuft: true,
      takt: (_dt, t) => {
        if (licht) licht.intensity = 3 + Math.sin(t * 11) * 0.35 + Math.sin(t * 23 + 1) * 0.25;
        return true;
      },
    };
  },

  kochen: () => {
    const b = new Bau();
    const z = zufall(4);
    b.nimm(unruhe(kugel(1.35, [1, 0.1, 0.9], 34), 0.05, 4), stoff('glut', { p: [0.55, 2.4, 0, 0] }), [0, 0.02, 0]);
    const st = stoff('stein', { farbe: '#6d6962', farbe2: '#4d4944' });
    for (let i = 0; i < 13; i++) {
      const w = i * 2.4, r = 0.3 * Math.sqrt(i + 0.4);
      b.nimm(feldstein(zwischen(z, 0.2, 0.27), i + 60, 0.5), st, [Math.cos(w) * r, 0.18, Math.sin(w) * r * 0.85], [0, i * 61, 0]);
    }
    fisch(b, [0, 0.4, -0.05], [90, 0, 74], 1.75, 1);
    for (const [x, zz, r] of [[-1.15, 0.72, 0.17], [-0.86, 0.95, 0.14], [1.2, 0.6, 0.16]] as const)
      b.nimm(unruhe(kugel(r, [1.5, 0.85, 1]), 0.03, 7, 9), stoff('leder', { farbe: '#6e4a2c', farbe2: '#412a19', rau: 0.95 }), [x, r * 0.8, zz], [0, x * 60, 0]);
    const l = new THREE.PointLight('#ff7a30', 1.6, 0, 1.8);
    b.dazu(l, [0, 0.35, 0.3]);
    return { gruppe: b.fertig(), blick: [0.2, 0.85, 1], laeuft: true, takt: () => true };
  },

  holzbau: () => {
    const b = new Bau();
    const h = stoff('holz', { farbe: '#6f5a45', farbe2: '#41332a', relief: 3 });
    const ri = stoff('rinde', { farbe: '#5f5246', farbe2: '#2f2822' });
    // Unterer Stamm mit ausgearbeiteter Kerbe, der obere liegt quer darin
    b.nimm(unruhe(rohr([[-2.1, 0.42, 0.1], [-0.6, 0.4, 0], [-0.42, 0.24, 0], [0.42, 0.24, 0], [0.6, 0.4, 0], [2, 0.36, -0.08]], (t) => 0.4 - 0.17 * Math.exp(-(((t - 0.51) / 0.1) ** 2)), { seg: 26, stuecke: 90 }), 0.03, 5), h);
    b.nimm(unruhe(rohr([[0.1, 0.92, -1.5], [0.02, 0.76, 0], [-0.1, 0.8, 1.7]], (t) => 0.35 - 0.09 * t, { seg: 26, stuecke: 60 }), 0.03, 5, 4), ri);
    b.nimm(unruhe(rohr([[-1.5, 0.12, 1.1], [-0.6, 0.13, 1.3], [0.1, 0.11, 1.42]], (t) => 0.12 - 0.09 * t), 0.012, 9), h);
    return { gruppe: b.fertig(), blick: [0.65, 0.72, 1] };
  },

  speer: () => {
    const b = new Bau();
    const fichte = stoff('holz', { farbe: '#8c6a48', farbe2: '#573c27', relief: 2.2 });
    const spitze = (t: number): number => 0.052 * Math.min(1, Math.pow(t / 0.16, 0.75)) * (1 - 0.45 * Math.max(0, t - 0.3));
    b.nimm(unruhe(rohr([[-2.1, 0.07, 0.75], [-0.6, 0.085, 0.42], [2.1, 0.06, -0.55]], (t) => Math.max(0.003, spitze(t)), { seg: 16, stuecke: 120 }), 0.006, 12), fichte);
    b.nimm(unruhe(rohr([[-1.7, 0.07, -0.62], [0.2, 0.075, -0.1], [2.05, 0.06, 0.72]], (t) => Math.max(0.003, spitze(t)), { seg: 16, stuecke: 120 }), 0.006, 12, 3), stoff('holz', { farbe: '#7a5a3c', farbe2: '#4a3321', relief: 2.2 }));
    // Wurfholz: an beiden Enden zugespitzt
    b.nimm(unruhe(rohr([[-0.5, 0.05, 1.15], [0.05, 0.055, 1.04], [0.62, 0.05, 1.05]], (t) => 0.05 * Math.pow(Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, t))), 0.4), { seg: 14, stuecke: 60 }), 0.005, 12, 5), fichte);
    return { gruppe: b.fertig(), blick: [-0.55, 0.62, 0.9], naehe: 0.86 };
  },

  'feuer-machen': () => {
    const g = new THREE.Group();
    const f = zweiseitig(31, { laenge: 0.95, breite: 0.5, dicke: 0.24, basis: 0.5, schlaege: 7, retusche: 14, rinde: true });
    g.add(auflegen(steinNetz(f, STEINE.honig, 50), -0.75, 0.25, [-80, 0, 40], 0.95));
    const b = new Bau();
    const z = zufall(12), rinde = stoff('stein', { farbe: '#6a4a30', farbe2: '#4c3524', relief: 0.6 }), RN = 0.5;
    // Pyritknolle, aufgebrochen: innen golden und strahlig, mit der Rille vom Schlagen
    const knolle = new THREE.Group(), schale = new THREE.Mesh(unruhe(dreh([[0, -0.4], [0.22, -0.37], [0.38, -0.26], [0.47, -0.1], [RN - 0.01, 0]], 60), 0.022, 7, 3), rinde), bruch = blatt(2 * RN, 2 * RN, 512, (c, w) => {
      const m = w / 2, q = zufall(5);
      c.fillStyle = '#a98642'; c.fillRect(0, 0, w, w);
      for (let i = 0; i < 900; i++) { const a = q() * 6.283, r0 = m * (0.04 + 0.5 * q()), l = m * (0.12 + 0.5 * q()); c.strokeStyle = ['#e2c987', '#7d5f2a', '#c9a75c', '#5f4620', '#f0dfa8'][i % 5]!; c.globalAlpha = 0.55; c.lineWidth = 1 + 2.4 * q(); c.beginPath(); c.moveTo(m + r0 * Math.cos(a), m + r0 * Math.sin(a)); c.lineTo(m + Math.min(m, r0 + l) * Math.cos(a + 0.03), m + Math.min(m, r0 + l) * Math.sin(a + 0.03)); c.stroke(); }
      c.globalAlpha = 1; c.strokeStyle = '#4c3524'; c.lineWidth = w * 0.035; c.beginPath(); c.arc(m, m, m * 0.985, 0, 7); c.stroke();
      const v = c.createLinearGradient(m - w * 0.07, 0, m + w * 0.07, 0); v.addColorStop(0, 'rgba(60,42,18,0)'); v.addColorStop(0.45, 'rgba(48,33,14,.85)'); v.addColorStop(0.62, 'rgba(240,222,170,.5)'); v.addColorStop(1, 'rgba(60,42,18,0)');
      c.fillStyle = v; c.beginPath(); c.ellipse(m, m, w * 0.075, w * 0.36, 0, 0, 7); c.fill();
    }, { rau: 0.34, metall: 0.35 });
    bruch.geometry.dispose(); bruch.geometry = new THREE.CircleGeometry(RN - 0.012, 60); bruch.rotation.x = -Math.PI / 2; bruch.position.y = 0.004;
    for (const m of [schale, bruch]) { m.castShadow = m.receiveShadow = true; knolle.add(m); }
    g.add(auflegen(knolle, 0.78, 0.0, [38, -14, -12]));
    // Zundernest aus trockenen Fasern, in der Mitte glimmt es
    const faser = stoff('stroh', { farbe: '#b08f58', farbe2: '#6a5230', skala: 2 });
    for (let i = 0; i < 260; i++) {
      const w = z() * 6.28, r = zwischen(z, 0.1, 0.5), h = 0.03 + 0.42 * r * r + z() * 0.1, d = zwischen(z, 0.4, 1.7), k = zwischen(z, -0.16, 0.16), aus = i % 7 ? 1 : 1.35;
      b.nimm(rohr([[Math.cos(w) * r, h, Math.sin(w) * r], [Math.cos(w + d * 0.5) * (r + k) * 1.05, h + zwischen(z, -0.05, 0.08), Math.sin(w + d * 0.5) * (r + k) * 1.05], [Math.cos(w + d) * r * aus, Math.max(0.01, h + zwischen(z, -0.08, 0.05)), Math.sin(w + d) * r * aus]], zwischen(z, 0.004, 0.009), { seg: 4, stuecke: 8 }), faser, [0.02, 0, 1.05]);
    }
    b.nimm(unruhe(kugel(0.17, [1, 0.5, 1]), 0.03, 12), stoff('glut', { p: [0.5, 2.6, 0, 0], skala: 3 }), [0.02, 0.09, 1.05]);
    const o = b.fertig();
    g.add(o);
    return { gruppe: g, blick: [0.15, 0.8, 1], laeuft: true, takt: () => true };
  },
};
export default exponate;
