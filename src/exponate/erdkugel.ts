import * as THREE from 'three';
import { geoEquirectangular, geoGraticule, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { ladeLand } from '../karte/projektion.ts';
import { GRAD, type V3 } from '../three/kit.ts';

let land: GeoPermissibleObjects | null = null;
/** Küstenlinien laden; als `vorher` an das Exponat hängen */
export const holeLand = async (): Promise<void> => {
  land ??= await ladeLand();
};

/** Erdkugel mit echten Küsten; dreht so, dass die Länge `lon` nach vorn zeigt */
export function erdkugel(r: number, lon: number, meer = '#3c5a66', erde = '#a89a72'): THREE.Mesh {
  const bild = document.createElement('canvas');
  bild.width = 2048;
  bild.height = 1024;
  const c = bild.getContext('2d')!,
    pfad = geoPath(
      geoEquirectangular()
        .scale(2048 / (2 * Math.PI))
        .translate([1024, 512]),
      c,
    );
  c.fillStyle = meer;
  c.fillRect(0, 0, 2048, 1024);
  c.strokeStyle = 'rgba(228,232,229,.16)';
  c.lineWidth = 1.5;
  c.beginPath();
  pfad(geoGraticule().step([15, 15])());
  c.stroke();
  if (land) {
    c.beginPath();
    pfad(land);
    c.fillStyle = erde;
    c.fill();
    c.strokeStyle = 'rgba(30,26,18,.5)';
    c.lineWidth = 2;
    c.stroke();
  }
  const t = new THREE.CanvasTexture(bild);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 96, 64),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }),
  );
  m.castShadow = m.receiveShadow = true;
  m.rotation.y = -Math.PI / 2 - lon * GRAD;
  return m;
}
/** Ort auf der Kugel, wenn die Länge `lon0` nach vorn zeigt */
export function kugelort(r: number, lat: number, lon: number, lon0: number): V3 {
  const a = lat * GRAD,
    o = (lon - lon0) * GRAD;
  return [r * Math.cos(a) * Math.sin(o), r * Math.sin(a), r * Math.cos(a) * Math.cos(o)];
}
