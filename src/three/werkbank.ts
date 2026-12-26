import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { raeumeAb, type Programm, type Umfeld } from './buehne.ts';
import type { V3 } from './kit.ts';
import { studio } from './umgebung.ts';

/**
 * Arbeitsplatz für die Experimente: gleiches Studiolicht wie in der Vitrine, Boden mit
 * weichem Auslauf und eine Kamera, die den Aufbau im freien Bildteil hält.
 */
export interface Werkbank extends Programm {
  szene: THREE.Scene;
  kamera: THREE.PerspectiveCamera;
  gruppe: THREE.Group;
  licht: THREE.DirectionalLight;
  u: Umfeld;
  orbit: OrbitControls | null;
  /** Bildpunkt → Strahl */
  strahl(x: number, y: number): THREE.Raycaster;
  /** Weltpunkt → Bildpunkt */
  bildpunkt(p: THREE.Vector3): { x: number; y: number };
  /** Beschriftung an einem Ort der Szene setzen oder mit `null` entfernen */
  schild(id: string, text: string | null, p?: V3 | THREE.Vector3, stark?: boolean, links?: boolean): void;
  /** Kamera sanft auf einen anderen Ausschnitt richten, wahlweise mit neuer Blickrichtung */
  fasse(ziel: V3, rahmen: [number, number], blick?: V3): void;
  /** wird je Bild gerufen; `true` hält die Animation am Laufen */
  bewege: ((dt: number, t: number) => boolean | void) | null;
}

export interface BankWahl {
  /** Blickrichtung zur Kamera */
  blick?: V3;
  ziel?: V3;
  /** Halbe Breite und Höhe des Aufbaus, der immer sichtbar bleiben soll */
  rahmen?: [number, number];
  boden?: number | null;
  drehbar?: boolean;
  /** erlaubter Bereich der Kamerahöhe in Bogenmaß vom Zenit */
  neigung?: [number, number];
  licht?: V3;
  grund?: string;
  belichtung?: number;
}

export function werkbank(u: Umfeld, w: BankWahl = {}): Werkbank {
  const { blick = [0.4, 0.45, 1], ziel = [0, 0, 0], boden = 0, drehbar = true, neigung = [0.15, 1.52] } = w;
  const rahmen: [number, number] = [...(w.rahmen ?? [1.5, 1.2])];
  const szene = new THREE.Scene();
  szene.environment = studio(u.renderer);
  szene.environmentIntensity = 0.9;
  u.renderer.toneMapping = THREE.NeutralToneMapping;
  u.renderer.toneMappingExposure = w.belichtung ?? 1.22;
  const gruppe = new THREE.Group();
  szene.add(gruppe);
  const weit = Math.max(...rahmen) * 1.25;
  if (boden !== null) {
    const m = new THREE.MeshStandardMaterial({
      color: w.grund ?? '#262c31',
      roughness: 0.92,
      transparent: true,
    });
    const R = weit * 3;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vU;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = position.xy;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vU;')
        .replace(
          '#include <opaque_fragment>',
          `diffuseColor.a = 1.-smoothstep(.34,1.,length(vU)/${R.toFixed(3)});\n#include <opaque_fragment>`,
        );
    };
    const b = new THREE.Mesh(new THREE.CircleGeometry(R, 72), m);
    b.rotation.x = -Math.PI / 2;
    b.position.set(ziel[0], boden, ziel[2]);
    b.receiveShadow = true;
    b.renderOrder = -1;
    szene.add(b);
  }
  const licht = new THREE.DirectionalLight('#fff0dc', 3.3);
  const l = new THREE.Vector3(...(w.licht ?? [-2.6, 3.8, 2.6])).normalize().multiplyScalar(weit * 3.4);
  licht.position.set(ziel[0] + l.x, ziel[1] + l.y, ziel[2] + l.z);
  licht.target.position.set(...ziel);
  licht.castShadow = true;
  const sm = u.stufe === 'hoch' ? 2048 : 1024;
  licht.shadow.mapSize.set(sm, sm);
  const c = licht.shadow.camera;
  c.left = c.bottom = -weit * 1.35;
  c.right = c.top = weit * 1.35;
  c.near = weit * 0.5;
  c.far = weit * 7;
  licht.shadow.bias = -0.0004;
  licht.shadow.normalBias = 0.012 * weit;
  licht.shadow.radius = 4;
  szene.add(licht, licht.target);
  const kante = new THREE.DirectionalLight('#cddcff', 1.1);
  kante.position.set(3, 1.6, -2.8);
  szene.add(kante);

  const kamera = new THREE.PerspectiveCamera(30, 1, weit * 0.05, weit * 40);
  const Z = new THREE.Vector3(...ziel);
  const richtung = new THREE.Vector3(...blick).normalize();
  const soll = {
    z: Z.clone(),
    r: [...rahmen] as [number, number],
    b: null as THREE.Vector3 | null,
    an: false,
  };
  let orbit: OrbitControls | null = null;
  let b = 1,
    h = 1,
    beruehrt = false;
  const stelle = (): void => {
    const tv = Math.tan((kamera.fov * Math.PI) / 360);
    const d = Math.max(rahmen[1] / tv, rahmen[0] / (tv * kamera.aspect)) * 1.12;
    // Nach dem ersten Drehen behält die Kamera die Richtung der Nutzer
    if (beruehrt && orbit) richtung.copy(kamera.position).sub(orbit.target).normalize();
    kamera.position.copy(Z).addScaledVector(richtung, d);
    kamera.lookAt(Z);
    if (orbit) {
      orbit.target.copy(Z);
      orbit.minDistance = d * 0.4;
      orbit.maxDistance = d * 1.4;
      orbit.update();
    }
  };
  if (drehbar) {
    orbit = new OrbitControls(kamera, u.canvas);
    orbit.enableDamping = !u.ruhig;
    orbit.dampingFactor = 0.1;
    orbit.enablePan = false;
    orbit.enableZoom = false;
    orbit.rotateSpeed = 0.7;
    orbit.minPolarAngle = neigung[0];
    orbit.maxPolarAngle = neigung[1];
    u.canvas.style.touchAction = 'pan-y';
    orbit.addEventListener('change', u.anstoss);
    orbit.addEventListener('start', () => {
      beruehrt = true;
      soll.b = null;
    });
  }
  const ray = new THREE.Raycaster();
  const v = new THREE.Vector3();
  const schilder = new Map<string, { el: HTMLSpanElement; p: THREE.Vector3; links: boolean }>();
  const legeSchilder = (): void => {
    if (!schilder.size) return;
    kamera.updateMatrixWorld();
    // Erst alles messen, dann setzen: So rechnet der Browser den Umbruch nur einmal je Bild
    const l = [...schilder.values()].map(({ el, p, links }) => {
      v.copy(p).project(kamera);
      const w = el.offsetWidth,
        hh = el.offsetHeight,
        x = ((v.x + 1) / 2) * b - (links ? w : w / 2),
        y = ((1 - v.y) / 2) * h - hh / 2;
      return {
        el,
        w,
        hh,
        x: Math.min(b - w - 6, Math.max(6, x)),
        y: Math.min(h - hh - 6, Math.max(6, y)),
        sichtbar: v.z <= 1,
      };
    });
    // Von unten nach oben: Ein Schild, das ein tieferes überdecken würde, rückt höher
    l.sort((q, r) => r.y - q.y);
    l.forEach((q, i) => {
      for (const r of l.slice(0, i))
        if (r.sichtbar && q.x < r.x + r.w && r.x < q.x + q.w && q.y + q.hh + 2 > r.y && r.y + r.hh > q.y)
          q.y = Math.max(6, r.y - q.hh - 2);
      q.el.style.transform = `translate(${Math.round(q.x)}px, ${Math.round(q.y)}px)`;
      q.el.style.visibility = q.sichtbar ? 'visible' : 'hidden';
    });
  };
  const bank: Werkbank = {
    szene,
    kamera,
    gruppe,
    licht,
    u,
    orbit,
    bewege: null,
    strahl(x, y) {
      ray.setFromCamera(new THREE.Vector2((x / b) * 2 - 1, 1 - (y / h) * 2), kamera);
      return ray;
    },
    bildpunkt(p) {
      v.copy(p).project(kamera);
      return { x: ((v.x + 1) / 2) * b, y: ((1 - v.y) / 2) * h };
    },
    schild(id, text, p, stark, links = false) {
      let q = schilder.get(id);
      if (text === null) {
        q?.el.remove();
        schilder.delete(id);
        return;
      }
      if (!q) {
        const el = document.createElement('span');
        el.className = 'tischmarke';
        el.setAttribute('aria-hidden', 'true');
        u.canvas.parentElement?.append(el);
        schilder.set(id, (q = { el, p: new THREE.Vector3(), links }));
      }
      if (q.el.textContent !== text) q.el.textContent = text;
      q.el.toggleAttribute('data-stark', !!stark);
      if (p) q.p.copy(p instanceof THREE.Vector3 ? p : v.set(...p));
    },
    fasse(ziel, r, blick) {
      soll.z.set(...ziel);
      soll.r = r;
      if (blick) {
        if (beruehrt && orbit) richtung.copy(kamera.position).sub(orbit.target).normalize();
        beruehrt = false;
        soll.b = new THREE.Vector3(...blick).normalize();
      } else soll.b = null;
      soll.an = true;
      u.anstoss();
    },
    groesse(nb, nh) {
      b = nb;
      h = nh;
      kamera.aspect = nb / nh;
      kamera.updateProjectionMatrix();
      stelle();
      legeSchilder();
    },
    takt(dt, t) {
      if (soll.an) {
        const f = u.ruhig ? 1 : 1 - Math.exp(-dt * 3.2);
        Z.lerp(soll.z, f);
        rahmen[0] += (soll.r[0] - rahmen[0]) * f;
        rahmen[1] += (soll.r[1] - rahmen[1]) * f;
        if (soll.b) richtung.lerp(soll.b, f).normalize();
        if (
          Z.distanceTo(soll.z) +
            Math.abs(soll.r[0] - rahmen[0]) +
            (soll.b ? richtung.distanceTo(soll.b) : 0) <
          0.004
        )
          soll.an = false;
        stelle();
      }
      const r = (orbit?.update() ?? false) || soll.an;
      const weiter = !!bank.bewege?.(dt, t);
      legeSchilder();
      return weiter || r;
    },
    entsorge() {
      for (const { el } of schilder.values()) el.remove();
      schilder.clear();
      orbit?.dispose();
      raeumeAb(szene);
    },
  };
  return bank;
}
