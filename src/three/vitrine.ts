import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Exponat } from '../exponate/index.ts';
import { umhuellung } from '../exponate/index.ts';
import { daempfe, raeumeAb, type Programm, type Umfeld } from './buehne.ts';
import { studio } from './umgebung.ts';

export interface VitrineGriff extends Programm {
  drehe(dx: number, dy: number): void;
  naeher(f: number): void;
  zurueck(): void;
  regler(s: number): void;
  spiele(an: boolean): void;
}

/** Bodenscheibe, die am Rand in den Seitenhintergrund ausläuft und den Schatten trägt */
function boden(radius: number): THREE.Mesh {
  const m = new THREE.MeshStandardMaterial({ color: '#262c31', roughness: 0.92, transparent: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = position.xy;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vU;')
      .replace(
        '#include <opaque_fragment>',
        `float rr = length(vU)/${radius.toFixed(3)}; diffuseColor.a = 1.-smoothstep(.28,1.,rr);\n#include <opaque_fragment>`,
      );
  };
  const b = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), m);
  b.rotation.x = -Math.PI / 2;
  b.receiveShadow = true;
  b.renderOrder = -1;
  b.userData.unberuecksichtigt = true;
  return b;
}

/** Zeigt ein Exponat im Studiolicht auf dunklem Feuersteingrund. */
export function vitrine(
  u: Umfeld,
  ex: Exponat,
  opt: { steuerung?: boolean; auftritt?: boolean } = {},
): VitrineGriff {
  const { steuerung = true, auftritt = false } = opt;
  const szene = new THREE.Scene();
  szene.environment = studio(u.renderer);
  szene.environmentIntensity = 0.9;
  u.renderer.toneMapping = THREE.NeutralToneMapping;
  u.renderer.toneMappingExposure = 1.22;

  const halter = new THREE.Group();
  halter.add(ex.gruppe);
  szene.add(halter);
  const box = umhuellung(ex.gruppe);
  const groesse = box.getSize(new THREE.Vector3());
  const r = Math.max(1e-3, groesse.length() / 2);
  // Alle Modelle auf den Umkreis 1 bringen: Licht, Schatten und Kamera bleiben gleich
  const mitte = box.getCenter(new THREE.Vector3());
  halter.scale.setScalar(1 / r);
  halter.position.copy(mitte).multiplyScalar(-1 / r);
  const fuss = -groesse.y / 2 / r;

  if (!ex.schwebt) {
    const b = boden(3.1);
    b.position.y = fuss - 0.002;
    szene.add(b);
  }
  const licht = new THREE.DirectionalLight('#fff0dc', 3.4);
  licht.position.set(-2.6, 3.6, 2.4);
  licht.castShadow = true;
  const sm = u.stufe === 'hoch' ? 2048 : u.stufe === 'mittel' ? 1024 : 512;
  licht.shadow.mapSize.set(sm, sm);
  licht.shadow.camera.left = licht.shadow.camera.bottom = -1.5;
  licht.shadow.camera.right = licht.shadow.camera.top = 1.5;
  licht.shadow.camera.near = 1;
  licht.shadow.camera.far = 9;
  licht.shadow.bias = -0.0004;
  licht.shadow.normalBias = 0.012;
  licht.shadow.radius = 5;
  szene.add(licht);
  const kante = new THREE.DirectionalLight('#cddcff', 1.3);
  kante.position.set(3, 1.6, -2.8);
  szene.add(kante);

  const kamera = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
  const ziel = new THREE.Vector3(...(ex.mitte ?? [0, 0, 0])).multiplyScalar(1 / r);
  const richtung = new THREE.Vector3(...(ex.blick ?? [0.75, 0.5, 1])).normalize();
  let abstand = 4;
  // Stichprobe der Eckpunkte: der Bildausschnitt richtet sich nach der wirklichen Silhouette
  const proben: THREE.Vector3[] = [];
  halter.updateMatrixWorld(true);
  ex.gruppe.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.unberuecksichtigt) return;
    const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    const n = Math.max(1, Math.floor(p.count / 700));
    if (o instanceof THREE.InstancedMesh) {
      const m = new THREE.Matrix4();
      for (let j = 0, k = Math.max(1, Math.floor(o.count / 160)); j < o.count; j += k) {
        o.getMatrixAt(j, m);
        if (Math.abs(m.determinant()) < 1e-12) continue;
        for (let i = 0, w = Math.max(1, Math.floor(p.count / 10)); i < p.count; i += w)
          proben.push(
            new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m).applyMatrix4(o.matrixWorld),
          );
      }
      return;
    }
    for (let i = 0; i < p.count; i += n)
      proben.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  const einpassen = (): void => {
    const v = (kamera.fov * Math.PI) / 360;
    const tv = Math.tan(v),
      th = tv * kamera.aspect;
    const rechts = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), richtung).normalize();
    const oben = new THREE.Vector3().crossVectors(richtung, rechts);
    const spanne = (a: THREE.Vector3): [number, number] => {
      let lo = Infinity,
        hi = -Infinity;
      for (const p of proben) {
        const d = p.dot(a);
        if (d < lo) lo = d;
        if (d > hi) hi = d;
      }
      return [lo, hi];
    };
    if (!ex.mitte) {
      const [xl, xh] = spanne(rechts),
        [yl, yh] = spanne(oben);
      ziel
        .set(0, 0, 0)
        .addScaledVector(rechts, (xl + xh) / 2)
        .addScaledVector(oben, (yl + yh) / 2);
    }
    abstand = 0.5;
    for (const p of proben) {
      const q = p.clone().sub(ziel);
      const t = q.dot(richtung);
      abstand = Math.max(abstand, Math.abs(q.dot(oben)) / tv + t, Math.abs(q.dot(rechts)) / th + t);
    }
    abstand *= 1.22 * (ex.naehe ?? 1);
  };
  const stelle = (): void => {
    kamera.position.copy(ziel).addScaledVector(richtung, abstand);
    kamera.lookAt(ziel);
  };

  let orbit: OrbitControls | null = null;
  if (steuerung) {
    orbit = new OrbitControls(kamera, u.canvas);
    orbit.enableDamping = !u.ruhig;
    orbit.dampingFactor = 0.09;
    orbit.enablePan = false;
    orbit.enableZoom = false;
    orbit.rotateSpeed = 0.75;
    orbit.minPolarAngle = 0.12;
    orbit.maxPolarAngle = ex.schwebt ? Math.PI - 0.12 : Math.PI * 0.53;
    u.canvas.style.touchAction = 'pan-y';
    orbit.addEventListener('change', u.anstoss);
  }

  let beruehrt = false;
  let auf = auftritt && !u.ruhig ? 1 : 0;
  let s = ex.regler?.wert ?? 0;
  let sZiel = s;
  let spielt = !!ex.laeuft && !u.ruhig;
  let zoom = 1;
  let zoomZiel = 1;
  ex.regler?.stelle(s);
  if (orbit) orbit.addEventListener('start', () => (beruehrt = true));

  return {
    szene,
    kamera,
    groesse() {
      if (!beruehrt) {
        einpassen();
        stelle();
        if (orbit) {
          orbit.target.copy(ziel);
          orbit.update();
        }
      }
    },
    takt(dt, t) {
      let weiter = false;
      if (auf > 0.001) {
        auf = daempfe(auf, 0, 3.2, dt);
        halter.rotation.y = -auf * 0.9;
        weiter = true;
      } else if (halter.rotation.y) halter.rotation.y = 0;
      if (Math.abs(s - sZiel) > 0.0005) {
        s = u.ruhig ? sZiel : daempfe(s, sZiel, 9, dt);
        ex.regler?.stelle(s);
        weiter = true;
      } else if (s !== sZiel) {
        s = sZiel;
        ex.regler?.stelle(s);
      }
      if (spielt && ex.takt?.(dt, t, s)) weiter = true;
      if (Math.abs(zoom - zoomZiel) > 0.001) {
        const neu = daempfe(zoom, zoomZiel, 10, dt);
        const v = kamera.position
          .clone()
          .sub(ziel)
          .multiplyScalar(neu / zoom);
        kamera.position.copy(ziel).add(v);
        zoom = neu;
        weiter = true;
      }
      if (orbit?.update()) weiter = true;
      return weiter;
    },
    drehe(dx, dy) {
      beruehrt = true;
      const k = new THREE.Spherical().setFromVector3(kamera.position.clone().sub(ziel));
      k.theta += dx;
      k.phi = Math.min(orbit?.maxPolarAngle ?? 3, Math.max(orbit?.minPolarAngle ?? 0.1, k.phi + dy));
      kamera.position.setFromSpherical(k).add(ziel);
      kamera.lookAt(ziel);
      orbit?.update();
      u.anstoss();
    },
    naeher(f) {
      beruehrt = true;
      zoomZiel = Math.min(1.6, Math.max(0.35, zoomZiel * f));
      u.anstoss();
    },
    zurueck() {
      beruehrt = false;
      zoom = zoomZiel = 1;
      einpassen();
      stelle();
      orbit?.update();
      u.anstoss();
    },
    regler(x) {
      sZiel = x;
      u.anstoss();
    },
    spiele(an) {
      spielt = an;
      u.anstoss();
    },
    entsorge() {
      orbit?.dispose();
      // Stoffe sind gemeinsam genutzt; nur Geometrien und eigene Texturen gehen
      ex.gruppe.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.geometry as THREE.BufferGeometry).dispose();
      });
      szene.environment = null;
      licht.shadow.map?.dispose();
      szene.children.filter((o) => o !== halter).forEach(raeumeAb);
    },
  };
}
