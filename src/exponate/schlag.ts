import { Bau, dreh, kugel, rohr, unruhe, type V3 } from '../three/kit.ts';
import { stoff } from '../three/stoff.ts';
import {
  abbaukern,
  abschlagNetz,
  geroell,
  STEINE,
  steinNetz,
  type Flachkoerper,
  type Steinfarbe,
  type Steinkoerper,
} from '../three/stein.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { feldstein } from '../three/natur.ts';
import * as THREE from 'three';
import type { Exponatbau } from './index.ts';

/** Legt ein Netz so ab, dass sein tiefster Punkt den Boden berührt. */
export function auflegen(
  o: THREE.Object3D,
  x: number,
  z: number,
  rot: V3 = [0, 0, 0],
  mass = 1,
): THREE.Object3D {
  o.scale.setScalar(mass);
  o.rotation.set(...(rot.map((w) => (w * Math.PI) / 180) as V3));
  o.position.set(x, 0, z);
  o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o, true);
  o.position.y = -b.min.y;
  return o;
}

/** Der n-te Abschlag eines Kerns als eigenes, zentriertes Stück; die frische Bruchfläche zeigt nach oben */
export function stueck(
  k: Steinkoerper | Flachkoerper,
  i: number,
  f: Steinfarbe,
  wende = false,
  detail = 34,
): THREE.Object3D {
  const g = new THREE.Group();
  const m = abschlagNetz(k, i, f, detail);
  if (m) {
    m.geometry.computeBoundingBox();
    const c = m.geometry.boundingBox!.getCenter(new THREE.Vector3());
    const n = k.flaechen[i]!.c.clone().sub(c).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(n, new THREE.Vector3(0, wende ? -1 : 1, 0));
    m.position.copy(c).multiplyScalar(-1).applyQuaternion(q);
    m.quaternion.copy(q);
    g.add(m);
  }
  return g;
}

const exponate: Record<string, Exponatbau> = {
  lomekwi: () => {
    const g = new THREE.Group();
    const f = STEINE.phonolith;
    const amboss = new THREE.Mesh(
      unruhe(kugel(1.35, [1.12, 0.5, 0.86], 60), 0.16, 1.1, 41),
      stoff('stein', { farbe: '#77705f', farbe2: '#5e5849', relief: 0.5 }),
    );
    amboss.castShadow = amboss.receiveShadow = true;
    g.add(auflegen(amboss, -0.5, -0.2));
    const k = abbaukern(12, { a: 0.95, b: 0.85, c: 0.8, n: 5, von: 10, bis: 200 });
    const o = steinNetz(k, f, 44);
    auflegen(o, -0.55, -0.1, [16, -20, 14]);
    o.position.y += 1.12;
    g.add(o);
    const n = k.flaechen.length;
    g.add(auflegen(stueck(k, n - 1, f), 1.25, 0.85, [0, 20, 0]));
    g.add(auflegen(stueck(k, n - 3, f, true), 0.55, 1.4, [0, 120, 0]));
    return { gruppe: g, blick: [0.75, 0.55, 1] };
  },

  oldowan: () => {
    const g = new THREE.Group(),
      f = STEINE.basalt,
      grau = stoff('stein', { farbe: '#8f877b', farbe2: '#746c61', relief: 0.5 });
    // Geröll mit einer Reihe schmaler Abschläge an einer Seite, sonst Flussrinde
    const k = abbaukern(23, {
      a: 1.0,
      b: 0.82,
      c: 0.86,
      n: 7,
      von: 15,
      bis: 178,
      platte: 0.5,
      tief: [-0.75, -0.35],
      s: [0.05, 0.09],
    });
    g.add(auflegen(steinNetz(k, f, 64), -0.1, -0.15, [24, -8, -10]));
    g.add(auflegen(new THREE.Mesh(feldstein(0.52, 7, 0.88), grau), 1.45, 0.25, [0, 40, 10]));
    const n = k.flaechen.length;
    [
      [-1.25, 0.8, 1, 20],
      [-0.45, 1.3, 3, 150],
      [0.55, 1.28, 5, 80],
      [-1.75, 0.05, 6, 250],
    ].forEach(([x, z, i, w], j) =>
      g.add(auflegen(stueck(k, n - i!, f, j === 1 || j === 3, 60), x!, z!, [0, w!, 0], 0.95)),
    );
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
    });
    return { gruppe: g, blick: [0.2, 0.6, 1] };
  },

  steintransport: () => {
    const g = new THREE.Group();
    const b = new Bau();
    const z = zufall(8);
    const grau = stoff('stein', { farbe: '#7f7b74', farbe2: '#66625c', relief: 0.8 });
    for (let i = 0; i < 15; i++) {
      const w = i * 2.4,
        r = 0.32 * Math.sqrt(i);
      const s = zwischen(z, 0.2, 0.34);
      b.nimm(
        feldstein(s, i + 20, 0.62),
        grau,
        [Math.cos(w) * r - 0.2, s * 0.5, Math.sin(w) * r],
        [0, i * 50, 0],
      );
    }
    g.add(b.fertig());
    const f = STEINE.quarzit;
    const k = abbaukern(19, { a: 0.95, b: 0.85, c: 0.85, n: 7, von: -20, bis: 220 });
    const o = auflegen(
      steinNetz(k, { ...f, kern: '#8d5340', kern2: '#b58670', rinde: '#7a4a3a', rinde2: '#5f3a2e' }, 44),
      0.2,
      0.25,
      [14, 10, 12],
      0.5,
    );
    o.position.y += 0.36;
    g.add(o);
    return { gruppe: g, blick: [0.4, 0.75, 1] };
  },

  zerlegen: () => {
    const b = new Bau();
    const kn = stoff('knochen', { farbe: '#dccfae', farbe2: '#b1955f', relief: 1.4 });
    const schaft = (t: number): number => 0.2 + 0.13 * Math.pow(Math.abs(t * 2 - 1), 3);
    b.nimm(
      rohr(
        [
          [-1.7, 0.27, 0.1],
          [-0.6, 0.31, -0.02],
          [0.35, 0.3, 0],
        ],
        (t) => schaft(t * 0.62),
        { seg: 26, stuecke: 60 },
      ),
      kn,
    );
    b.nimm(kugel(0.36, [0.8, 0.95, 1.15]), kn, [-1.78, 0.35, 0.22]);
    b.nimm(kugel(0.34, [0.8, 0.9, 1.05]), kn, [-1.8, 0.32, -0.16]);
    // aufgebrochenes Ende: innen liegt das Mark
    b.nimm(
      unruhe(
        dreh(
          [
            [0.05, 0],
            [0.13, 0.02],
            [0.215, 0.24],
            [0.205, 0.26],
            [0.12, 0.05],
          ],
          30,
        ),
        0.05,
        9,
        3,
      ),
      kn,
      [0.36, 0.3, 0],
      [0, 0, -90],
    );
    b.nimm(kugel(0.13, [1.7, 1, 1]), stoff('glatt', { farbe: '#b9574a', rau: 0.4 }), [0.38, 0.3, 0]);
    b.nimm(
      unruhe(
        rohr(
          [
            [0.95, 0.16, 0.5],
            [1.45, 0.17, 0.32],
            [1.85, 0.2, 0.3],
          ],
          (t) => 0.13 + 0.15 * t * t,
          { seg: 22 },
        ),
        0.03,
        6,
        2,
      ),
      kn,
    );
    for (let i = 0; i < 7; i++) {
      const x = -0.92 + i * 0.105 + (i % 3) * 0.02;
      b.nimm(
        rohr(
          [
            [x, 0.42, 0.155],
            [x + 0.02, 0.503, 0.03],
            [x + 0.045, 0.47, -0.1],
          ],
          0.007,
          { seg: 6 },
        ),
        stoff('glatt', { farbe: '#5a4327' }),
      );
    }
    const g = b.fertig();
    const k = abbaukern(33, { a: 0.75, b: 0.8, c: 0.7, n: 4 });
    g.add(auflegen(stueck(k, k.flaechen.length - 2, STEINE.feuerstein), -0.55, 1.05, [0, 40, 0], 1.1));
    g.add(
      auflegen(
        steinNetz(
          geroell(90, 0.5, 0.45, 0.42),
          { ...STEINE.basalt, rinde: '#8b8376', rinde2: '#6d665b' },
          28,
        ),
        0.75,
        1.1,
      ),
    );
    return { gruppe: g, blick: [0.25, 0.8, 1] };
  },
};
export default exponate;
