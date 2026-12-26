import * as THREE from 'three';
import { zufall, zwischen } from '../core/zufall.ts';
import { Bau, blatt, dreh, kugel, rohr, unruhe, type V3 } from './kit.ts';
import { stoff } from './stoff.ts';

/** Pyritknolle, aufgebrochen: innen golden und strahlig, mit der Rille vom Schlagen. Halbmesser etwa 0,5 */
export function pyritknolle(R = 0.5): THREE.Group {
  const rinde = stoff('stein', { farbe: '#6a4a30', farbe2: '#4c3524', relief: 0.6 });
  const knolle = new THREE.Group(),
    schale = new THREE.Mesh(
      unruhe(
        dreh(
          [
            [0, -0.8 * R],
            [0.44 * R, -0.74 * R],
            [0.76 * R, -0.52 * R],
            [0.94 * R, -0.2 * R],
            [R - 0.01, 0],
          ],
          60,
        ),
        0.022,
        7,
        3,
      ),
      rinde,
    );
  const bruch = blatt(
    2 * R,
    2 * R,
    512,
    (c, w) => {
      const m = w / 2,
        q = zufall(5);
      c.fillStyle = '#a98642';
      c.fillRect(0, 0, w, w);
      for (let i = 0; i < 900; i++) {
        const a = q() * 6.283,
          r0 = m * (0.04 + 0.5 * q()),
          l = m * (0.12 + 0.5 * q());
        c.strokeStyle = ['#e2c987', '#7d5f2a', '#c9a75c', '#5f4620', '#f0dfa8'][i % 5]!;
        c.globalAlpha = 0.55;
        c.lineWidth = 1 + 2.4 * q();
        c.beginPath();
        c.moveTo(m + r0 * Math.cos(a), m + r0 * Math.sin(a));
        c.lineTo(m + Math.min(m, r0 + l) * Math.cos(a + 0.03), m + Math.min(m, r0 + l) * Math.sin(a + 0.03));
        c.stroke();
      }
      c.globalAlpha = 1;
      c.strokeStyle = '#4c3524';
      c.lineWidth = w * 0.035;
      c.beginPath();
      c.arc(m, m, m * 0.985, 0, 7);
      c.stroke();
      const v = c.createLinearGradient(m - w * 0.07, 0, m + w * 0.07, 0);
      v.addColorStop(0, 'rgba(60,42,18,0)');
      v.addColorStop(0.45, 'rgba(48,33,14,.85)');
      v.addColorStop(0.62, 'rgba(240,222,170,.5)');
      v.addColorStop(1, 'rgba(60,42,18,0)');
      c.fillStyle = v;
      c.beginPath();
      c.ellipse(m, m, w * 0.075, w * 0.36, 0, 0, 7);
      c.fill();
    },
    { rau: 0.34, metall: 0.35 },
  );
  bruch.geometry.dispose();
  bruch.geometry = new THREE.CircleGeometry(R - 0.012, 60);
  bruch.rotation.x = -Math.PI / 2;
  bruch.position.y = 0.004;
  for (const m of [schale, bruch]) {
    m.castShadow = m.receiveShadow = true;
    knolle.add(m);
  }
  return knolle;
}

/** Zundernest aus trockenen Fasern, Halbmesser etwa 0,5 */
export function zundernest(b: Bau, pos: V3, n = 260, seed = 12, mass = 1): void {
  const z = zufall(seed),
    faser = stoff('stroh', { farbe: '#b08f58', farbe2: '#6a5230', skala: 2 });
  for (let i = 0; i < n; i++) {
    const w = z() * 6.28,
      r = zwischen(z, 0.1, 0.5),
      h = 0.03 + 0.42 * r * r + z() * 0.1,
      d = zwischen(z, 0.4, 1.7),
      k = zwischen(z, -0.16, 0.16),
      aus = i % 7 ? 1 : 1.35;
    b.nimm(
      rohr(
        [
          [Math.cos(w) * r, h, Math.sin(w) * r],
          [
            Math.cos(w + d * 0.5) * (r + k) * 1.05,
            h + zwischen(z, -0.05, 0.08),
            Math.sin(w + d * 0.5) * (r + k) * 1.05,
          ],
          [
            Math.cos(w + d) * r * aus,
            Math.max(0.01, h + zwischen(z, -0.08, 0.05)),
            Math.sin(w + d) * r * aus,
          ],
        ],
        zwischen(z, 0.004, 0.009),
        { seg: 4, stuecke: 8 },
      ),
      faser,
      pos,
      undefined,
      mass,
    );
  }
}
/** Glimmender Kern für die Mitte des Nestes */
export const glutkern = (): THREE.BufferGeometry => unruhe(kugel(0.17, [1, 0.5, 1]), 0.03, 12);
