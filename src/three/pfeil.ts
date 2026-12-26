import * as THREE from 'three';

const HOCH = new THREE.Vector3(0, 1, 0);
/** Pfeil als Zeichen für Kraft oder Strom: selbstleuchtend, wirft keinen Schatten */
export class Pfeil extends THREE.Group {
  private schaft: THREE.Mesh;
  private spitze: THREE.Mesh;
  private dick: number;
  constructor(farbe: string, dick = 0.03) {
    super();
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false });
    this.dick = dick;
    this.schaft = new THREE.Mesh(new THREE.CylinderGeometry(dick, dick, 1, 12).translate(0, 0.5, 0), m);
    this.spitze = new THREE.Mesh(
      new THREE.ConeGeometry(dick * 2.6, dick * 6, 18).translate(0, dick * 3, 0),
      m,
    );
    this.add(this.schaft, this.spitze);
  }
  setze(
    ort: THREE.Vector3 | [number, number, number],
    richtung: THREE.Vector3 | [number, number, number],
    laenge: number,
  ): void {
    const l = Math.abs(laenge);
    this.visible = l > this.dick * 2;
    if (!this.visible) return;
    if (Array.isArray(ort)) this.position.set(...ort);
    else this.position.copy(ort);
    const r = Array.isArray(richtung) ? new THREE.Vector3(...richtung) : richtung.clone();
    r.normalize().multiplyScalar(Math.sign(laenge));
    this.quaternion.setFromUnitVectors(HOCH, r);
    const s = Math.max(0.001, l - this.dick * 6);
    this.schaft.scale.set(1, s, 1);
    this.spitze.position.y = s;
  }
}
