import * as THREE from 'three';
import { figur, type FigurWahl } from '../../three/figuren.ts';
import { Bau, GRAD, blatt, dreh, extr, kasten, kreis, kugel, lege, quader, rechteck, ring, rohr, rundum, verbinde, zyl, type Geo, type P2, type V3 } from '../../three/kit.ts';
import { Gelaende, gras, huegel, randStoff, rauch, stab, sterne, stufe } from '../../three/landschaft.ts';
import { neuerStoff, stoff } from '../../three/stoff.ts';
import type { Szenenbau } from '../welt.ts';
import { Platz, Werk, fenster, nachtglas, spanne } from './teile.ts';

const weich = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const zwischen = (p: number, a: number, b: number): number => weich((p - a) / (b - a));

/** Gittermast entlang +y mit quadratischem Querschnitt, von Halbbreite a unten auf c oben */
const mast = (h: number, a: number, c: number, n: number, dick: number): Geo => {
  const w = (y: number): number => a + ((c - a) * y) / h, l: Geo[] = [], E: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (const [x, z] of E) l.push(stab([x * a, 0, z * a], [x * c, h, z * c], dick, 5));
  for (let i = 0; i < n; i++) {
    const y0 = (i / n) * h, y1 = ((i + 1) / n) * h, q0 = w(y0), q1 = w(y1);
    E.forEach(([x, z], k) => {
      const [x2, z2] = E[(k + 1) % 4]!;
      l.push(stab([x * q1, y1, z * q1], [x2 * q1, y1, z2 * q1], dick * 0.6, 4), stab([x * q0, y0, z * q0], [x2 * q1, y1, z2 * q1], dick * 0.55, 4));
    });
  }
  return verbinde(l);
};

/** Nacht in der kasachischen Steppe: Eine Wostok rollt aus der Halle, steht auf und fliegt. Darüber, was oben blieb. */
const bau: Szenenbau = (u) => {
  const g = new THREE.Group();
  const r = 42;
  const PX = 9, PZ = -3;
  const h = huegel(61, 1.1, 14);
  const grube = (x: number, z: number): number => stufe(9.2, 8.2, Math.abs(x - PX)) * stufe(-12, -11, z) * (9.4 * stufe(24.5, 4, z) + 0.6 * stufe(25, 24, z));
  const gel = new Gelaende(r, (x, z) => h(x, z) * stufe(12, 26, Math.hypot(x - PX, z - PZ)) * stufe(4, 9, Math.abs((x - PX) * 0.384 - (z - PZ) * 0.923)) - grube(x, z) - 0.15);
  g.add(gel.flaeche(stoff('erde', { farbe: '#8a7a58', farbe2: '#a08d66', farbe3: '#6f7a4a', skala: 0.5 }), (x, z) => 0.55 * stufe(16, 30, Math.hypot(x - PX, z - PZ)), 130));
  g.add(gel.rand(randStoff('#8d7a5c', '#5f5446', '#3f6f7d'), 5.67));

  const b = new Bau(), W = new Platz(b, [0, 0, 0]);
  const beton = stoff('beton', { farbe: '#a7a69e', farbe2: '#8d8b82' }), dunkel = stoff('beton', { farbe: '#77756d', farbe2: '#5f5d56' });
  const stahl = stoff('metall', { farbe: '#5f6f68', farbe2: '#4b5953', rau: 0.6, metall: 0.35 }), schiene = stoff('metall', { farbe: '#8c8f90', farbe2: '#6c6f70', rau: 0.45, metall: 0.5 });
  const flut = stoff('glatt', { farbe: '#ffffff', glut: '#eef4ff', glutstaerke: 6 });
  let zahl = 0;
  const HAUT = ['#d8ae8c', '#c99a76', '#b98a63', '#e0bb9a'];
  const mensch = (p: V3, d: number, w: FigurWahl = {}): [V3, V3] => {
    zahl++;
    return figur(b, p, d, { farbe: HAUT[zahl % 4]!, gewand: 'hose', gewandfarbe: ['#4c5a50', '#5a5f6b', '#6b6250'][zahl % 3]!, haar: 'kurz', haltung: 'stehen', groesse: 1.74, ...w });
  };

  /* ---------------------------------------------------------------- Startplatz: Tisch über der Flammengrube */
  const T = new Platz(b, [PX, 0, PZ], -22.6);
  const grubenprofil: P2[] = [[-9.4, 0.25], [-9.4, -9.2], [3.6, -9.2], [6.5, -8.9], [23.2, 0.25]];
  for (const s of [-1, 1]) W.nimm(extr([...grubenprofil].map(([z, y]): P2 => [-z, y]), 0.7), beton, [PX + s * 7.9, 0, 0], [0, 90, 0]);
  W.nimm(quader(16, 9.6, 0.7, 'y'), dunkel, [PX, -4.5, -9.5]).nimm(quader(16, 0.6, 14, 'z'), dunkel, [PX, -9.4, -3]);
  W.nimm(lege(quader(16, 0.6, 19.6, 'z'), [0, 0, 0], [-28.2, 0, 0]), dunkel, [PX, -4.75, 14.6]);
  for (const s of [-1, 1]) W.nimm(quader(1.4, 0.35, 33.4, 'z'), beton, [PX + s * 8.5, 0.12, 6.9]);
  T.nimm(lege(extr(rechteck(20, 19, -1.2, 0), 1.1, { loecher: [kreis(5.6, 44)] }), [0, 0, 0], [90, 0, 0]), beton, [0, 0.55, 0]);
  T.nimm(lege(ring(6.2, 0.35, 60, 8), [0, 0, 0], [90, 0, 0]), stahl, [0, 1.25, 0]).nimm(dreh([[5.6, 0], [6.9, 0], [6.9, 0.5], [5.6, 0.5]], 60), stahl, [0, 1.1, 0]);
  for (const [x, z] of [[-10.6, 8.8], [7.8, 8.8], [7.8, -8.8], [-10.6, -8.8]] as const) T.nimm(quader(1.4, 10, 1.4, 'y'), beton, [x, -4.6, z]);
  for (let i = 0; i <= 11; i++) for (const s of [-1, 1]) T.nimm(stab([-10.8 + i * 1.7, 1.1, s * 9.3], [-10.8 + i * 1.7, 2.1, s * 9.3], 0.05, 5), stahl);
  for (const s of [-1, 1]) for (const y of [1.6, 2.1]) T.nimm(stab([-10.8, y, s * 9.3], [7.9, y, s * 9.3], 0.045, 5), stahl);

  // Gleis und Halle
  const TOR = -41.7;
  for (const s of [-1, 1]) T.nimm(quader(38, 0.2, 0.12, 'x'), schiene, [-29.6, 0.28, s * 0.86]).nimm(quader(7.4, 0.2, 0.12, 'x'), schiene, [-6.6, 1.2, s * 0.86]);
  T.nimm(lege(quader(6.2, 0.12, 3.4, 'x'), [0, 0, 0], [0, 0, 9]), beton, [-13.6, 0.55, 0]);
  for (let i = 0; i < 40; i++) T.nimm(kasten(0.26, 0.14, 2.6, 0.03), 'holzDunkel', [-14.6 - i * 0.72, 0.1, 0]);
  const halle = stoff('mauer', { farbe: '#b9b5a6', farbe2: '#a29d8d', farbe3: '#8a8577', p: [1.2, 0.6, 0.03, 0] });
  const H = new Platz(b, T.welt([TOR, 0, 0]), -22.6);
  for (const s of [-1, 1]) H.nimm(quader(4.4, 13.6, 2.2, 'y'), halle, [-2.25, 6.8, s * 6.9]);
  H.nimm(quader(4.4, 1.5, 11.6, 'z'), halle, [-2.25, 12.85, 0]).nimm(quader(4.9, 0.5, 16.8, 'z'), dunkel, [-2.25, 13.8, 0]).nimm(quader(0.1, 12.2, 11.6, 'y'), stoff('glatt', { farbe: '#07090b', rau: 1 }), [-0.35, 6.1, 0]);
  for (const s of [-1, 1]) {
    H.nimm(quader(0.3, 12, 5.6, 'y'), stahl, [0.2, 6.1, s * 8.4]);
    for (let i = 0; i < 3; i++) H.nimm(quader(0.34, 0.2, 5.5, 'z'), schiene, [0.22, 2.4 + i * 3.8, s * 8.4]);
    H.nimm(lege(quader(0.5, 0.3, 0.9, 'z'), [0, 0, 0], [0, 0, 0]), flut, [0.35, 12.7, s * 3.4]);
  }
  fenster(new Platz(b, H.welt([-2.2, 0, 8.02]), -22.6), [0, 9.4, 0], 2.6, 1.4, { glas: nachtglas('#ffd38a', 1.6), sprossen: [3, 2] });
  const tor = new THREE.Plane(), torEbene = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), torOrt = new THREE.Object3D();
  torOrt.position.set(...H.welt([-0.28, 0, 0]));
  torOrt.rotation.y = -22.6 * GRAD;
  g.add(torOrt);
  const klipp = <M extends THREE.Material>(m: M): M => {
    m.clippingPlanes = [tor];
    m.clipShadows = true;
    return m;
  };

  /* ---------------------------------------------------------------- Die Rakete: R-7 mit dritter Stufe und Wostok */
  const hell = klipp(neuerStoff('glatt', { farbe: '#c6cbc6', rau: 0.5 })), reif = klipp(neuerStoff('glatt', { farbe: '#f0f5f8', rau: 0.95 })), grau = klipp(neuerStoff('metall', { farbe: '#59625f', farbe2: '#474f4d', rau: 0.55, metall: 0.4 }));
  const duese = klipp(neuerStoff('metall', { farbe: '#8a5a3c', farbe2: '#5f3c28', rau: 0.45, metall: 0.5, doppelseitig: true })), schale = klipp(neuerStoff('glatt', { farbe: '#d6dad4', rau: 0.45, doppelseitig: true })), silber = klipp(neuerStoff('metall', { farbe: '#c9cdd0', farbe2: '#a5aaae', rau: 0.3, metall: 0.6, doppelseitig: true }));
  const TW = new Werk(T);
  const rakete = TW.teil((o) => {
    const duesen = (x: number, z: number, w: number, kern: boolean): void => {
      for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) o.nimm(dreh([[0.4, -1.1], [0.32, -0.7], [0.19, -0.25], [0.24, 0.1]], 18), duese, [x + a * 0.46, 0, z + c * 0.46]);
      for (const a of kern ? [0, 90, 180, 270] : [w - 24, w + 24]) o.nimm(dreh([[0.17, -0.6], [0.09, -0.1], [0.1, 0.1]], 12), duese, [x + 1.08 * Math.cos(a * GRAD), 0, z + 1.08 * Math.sin(a * GRAD)]);
    };
    duesen(0, 0, 0, true);
    o.nimm(dreh([[0, 0], [1.05, 0], [1.05, 13], [1.47, 18.6], [1.47, 21.4], [1.3, 27.2], [0, 27.25]], 40), hell);
    o.nimm(dreh([[1.375, 17.2], [1.485, 18.6], [1.485, 21.4], [1.35, 26]], 40), reif);
    for (let i = 0; i < 4; i++) {
      const w = i * 90, c = Math.cos(w * GRAD), s = Math.sin(w * GRAD), neige = 3.7;
      const block = (geo: Geo): Geo => lege(lege(geo, [0, 0, 0], [0, 0, neige]), [2.55, 0, 0]);
      const stelle = (geo: Geo): Geo => lege(block(geo), [0, 0, 0], [0, -w, 0]);
      o.nimm(stelle(dreh([[0, 0], [1.34, 0], [1.34, 3.2], [1.2, 6.5], [0.12, 19.4], [0, 19.6]], 32)), hell);
      o.nimm(stelle(dreh([[1.01, 8.9], [0.34, 16.9]], 32)), reif);
      for (const y of [3.2, 6.5]) o.nimm(stelle(lege(ring(y < 4 ? 1.35 : 1.21, 0.035, 36, 5), [0, y, 0], [90, 0, 0])), grau);
      o.nimm(stelle(lege(extr([[0, 0], [1.15, 0], [0.95, 0.5], [0, 2.4]], 0.1), [1.3, 0.2, 0])), grau);
      duesen(2.55 * c, 2.55 * s, w, false);
    }
    // Zwischenstufe aus offenem Gitter, dritte Stufe
    rundum(8, (w) => {
      const a = w * GRAD, c = (w + 45) * GRAD;
      o.nimm(stab([1.26 * Math.cos(a), 27.2, 1.26 * Math.sin(a)], [1.26 * Math.cos(c), 28.35, 1.26 * Math.sin(c)], 0.05, 5), grau).nimm(stab([1.26 * Math.cos(c), 27.2, 1.26 * Math.sin(c)], [1.26 * Math.cos(a), 28.35, 1.26 * Math.sin(a)], 0.05, 5), grau);
    });
    o.nimm(dreh([[0.18, 27.5], [0.42, 27.4]], 18), duese).nimm(dreh([[0, 28.3], [1.29, 28.3], [1.29, 31.05], [0, 31.05]], 40), hell).nimm(dreh([[1.3, 29.3], [1.3, 30.4]], 40), reif);
    for (const y of [28.4, 31.0]) o.nimm(lege(ring(1.3, 0.04, 40, 5), [0, y, 0], [90, 0, 0]), grau);
    // Verkleidung aufgeschnitten: Kugel, Geräteteil
    const von = 134 * GRAD, bis = 361 * GRAD;
    o.nimm(dreh([[1.29, 31.05], [1.29, 35.4], [1.17, 36.4], [0.72, 37.7], [0.02, 38.4]], 44, { von, bis }), schale);
    for (const w of [134, 1]) o.nimm(extr([[0, 0], [0, 4.35], [0.12, 5.35], [0.57, 6.65], [1.2, 7.3], [1.12, 7.2], [0.5, 6.5], [0.06, 5.3], [-0.07, 4.35], [-0.07, 0]].map(([x, y]): P2 => [1.29 - x!, y!]).reverse(), 0.05), hell, [0, 31.05, 0], [0, -w, 0]);
    o.nimm(dreh([[0, 31.2], [0.6, 31.2], [1.15, 32.1], [1.15, 32.4], [0.85, 32.8], [0, 32.8]], 32), silber);
    rundum(8, (w) => void o.nimm(kugel(0.17, [1, 1, 1], 10), grau, [0.98 * Math.cos(w * GRAD), 31.9, 0.98 * Math.sin(w * GRAD)]));
    const ks = Array.from({ length: 13 }, (_, i): P2 => [1.15 * Math.sin(((i + 1) / 14) * Math.PI), 34 - 1.15 * Math.cos(((i + 1) / 14) * Math.PI)]);
    o.nimm(dreh(ks, 40, { von: 138 * GRAD, bis: 357 * GRAD }), silber);
  });
  const kosmonaut = new Bau();
  figur(kosmonaut, [0, 0, 0], 0, { haltung: 'hochsitz', gewand: 'hose', gewandfarbe: '#e0662a', groesse: 1.3, haar: null, farbe: '#d8ae8c', schuhe: '#2a2320' });
  kosmonaut.nimm(kugel(0.17, [1, 1, 1], 18), stoff('glas', { deckkraft: 0.28 }), [0, 0.95, 0.05]).nimm(dreh([[0.15, 0], [0.165, 0.06], [0.12, 0.17], [0, 0.2]], 18), 'weiss', [0, 0.93, 0.0], [-34, 0, 0]).nimm(kasten(0.5, 0.95, 0.14, 0.05), 'schwarz', [0, 0.62, -0.17], [-12, 0, 0]).nimm(kasten(0.5, 0.12, 0.5, 0.04), 'schwarz', [0, 0.28, 0.02]);
  const mann = kosmonaut.fertig();
  mann.position.set(0.1, 33.25, 0.14);
  mann.rotation.y = 22.6 * GRAD;
  rakete.add(mann);
  // Fünf Flammen als aufgesetzte Kegel
  const flammenstoff = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uS: { value: 0 } },
    vertexShader: 'varying vec2 vU; varying float vF; uniform float uT; void main(){ vU=uv; vec3 p=position; float t=1.-uv.y; p.xz*=1.+.12*sin(uT*31.+t*9.+position.x*3.)*t; vec4 mv=modelViewMatrix*vec4(p,1.); vF=abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec2 vU; varying float vF; uniform float uS,uT; void main(){ float t=1.-vU.y; float k=pow(1.-t,1.6)*smoothstep(0.,.7,vF)*uS; vec3 c=mix(vec3(1.,.93,.74),vec3(1.,.42,.1),smoothstep(0.,.55,t)); gl_FragColor=vec4(c*k*(1.5+.25*sin(uT*47.+t*20.)),k); }',
  });
  const flammen = new THREE.Group();
  for (const [x, z] of [[0, 0], [2.55, 0], [-2.55, 0], [0, 2.55], [0, -2.55]] as const) {
    const k = new THREE.ConeGeometry(0.95, 15, 22, 10, true);
    k.rotateX(Math.PI);
    k.translate(x, -8.4, z);
    const uv = k.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    flammen.add(new THREE.Mesh(k, flammenstoff));
  }
  flammen.renderOrder = 7;
  rakete.add(flammen);
  const feuer = new THREE.PointLight('#ffb068', 0, 0, 1.7);
  feuer.position.y = -4;
  rakete.add(feuer);

  // Vier Haltearme, die sich beim Abheben wie eine Blüte öffnen
  const arme = [45, 135, 225, 315].map((w) => {
    const fuss = new THREE.Group();
    fuss.position.set(7 * Math.cos(w * GRAD), 2.6, 7 * Math.sin(w * GRAD));
    fuss.rotation.y = -w * GRAD;
    TW.gruppe.add(fuss);
    const o = new Bau();
    o.nimm(mast(15.6, 0.85, 0.3, 9, 0.11), stahl).nimm(kasten(0.9, 0.3, 1.4, 0.05), stahl, [-0.1, 15.7, 0]).nimm(kasten(2.0, 1.7, 2.2, 0.1), dunkel, [0.9, -0.9, 0]);
    const q = o.fertig();
    fuss.add(q);
    return q;
  });
  rundum(4, (w) => void T.nimm(kasten(1.1, 1.6, 2.6, 0.06), stahl, [7.1 * Math.cos((w + 45) * GRAD), 1.9, 7.1 * Math.sin((w + 45) * GRAD)], [0, -(w + 45), 0]));

  // Transportwagen mit Aufrichter
  const DH = 4.3, HY = 2.8;
  const gelb = klipp(neuerStoff('metall', { farbe: '#8d8a4c', farbe2: '#74713c', rau: 0.6, metall: 0.25 })), radst = klipp(neuerStoff('metall', { farbe: '#3a3d3f', farbe2: '#2c2f31', rau: 0.5, metall: 0.4 }));
  const wagen = TW.teil((o) => {
    o.nimm(kasten(25, 0.5, 2.6, 0.05), gelb, [-13.4, 1.55, 0]).nimm(kasten(2.2, 1.2, 3.2, 0.05), gelb, [-0.4, 2.0, 0]);
    for (const x of [-3, -5, -20, -22, -24]) for (const s of [-1, 1]) o.nimm(lege(zyl(0.5, 0.5, 0.2, 18), [0, 0, 0], [90, 0, 0]), radst, [x, 0.86, s * 0.86]);
    o.nimm(kasten(3, 2.2, 2.4, 0.08), gelb, [-23.6, 2.9, 0]);
  });
  const ausleger = TW.teil((o) => {
    o.nimm(mast(28, 0.62, 0.5, 14, 0.11), gelb, [-0.55, 0, 0]);
    for (const y of [5.4, 23.4]) o.nimm(kasten(1.2, 0.5, 2.6, 0.05), gelb, [y < 9 ? 0.5 : 0.9, y, 0]).nimm(lege(ring(y < 9 ? 2.6 : 1.55, 0.13, 24, 6, Math.PI), [0, 0, 0], [90, 0, 90]), gelb, [y < 9 ? 2.6 : 3.8, y, 0]);
  });
  const kolben = TW.teil((o) => void o.nimm(zyl(0.26, 0.26, 0.55, 12), 'stahl', [0, 0.275, 0]).nimm(zyl(0.17, 0.17, 0.5, 12), 'stahl', [0, 0.75, 0]));
  kolben.traverse((o) => {
    if (o instanceof THREE.Mesh) o.material = radst;
  });

  /* ---------------------------------------------------------------- Lichtmasten, Bunker, Menschen */
  for (const [x, z, hh] of [[-6, -18, 25], [25, -14, 23], [-9, 12, 17]] as const) {
    const y = gel.y(x, z);
    W.nimm(mast(hh, 1.0, 0.35, 12, 0.08), stahl, [x, y, z]).nimm(kasten(2.6, 1.7, 0.3, 0.04), stahl, [x, y + hh + 0.6, z], [0, Math.atan2(PX - x, PZ - z) / GRAD, 0]);
    const L = new Platz(b, [x, y + hh + 0.6, z], Math.atan2(PX - x, PZ - z) / GRAD);
    for (let i = 0; i < 6; i++) L.nimm(lege(zyl(0.32, 0.32, 0.1, 14), [0, 0, 0], [90, 0, 0]), flut, [-0.85 + (i % 3) * 0.85, i < 3 ? 0.4 : -0.4, 0.2]);
  }
  const BU = new Platz(b, [-17, gel.y(-17, 9) - 0.3, 9], 28);
  BU.nimm(dreh([[7.6, 0], [6.2, 1.2], [4.6, 2.0], [0, 2.4]], 40), stoff('erde', { farbe: '#7d7050', farbe2: '#8f8158', farbe3: '#66703f' }), [0, 0, 0]).nimm(kasten(3.2, 2.5, 3, 0.06), beton, [0, 1.25, 5.6]).nimm(quader(1.2, 1.9, 0.1, 'y'), stoff('glatt', { farbe: '#e8b45a', glut: '#ffc86a', glutstaerke: 1.4 }), [0, 1.1, 7.12]);
  for (const x of [-1.6, 0, 1.6]) BU.nimm(zyl(0.14, 0.14, 1.3, 10), stahl, [x, 2.9, -0.4]).nimm(kasten(0.4, 0.3, 0.4, 0.04), stahl, [x, 3.6, -0.4]);
  mensch(BU.welt([-1.2, 0.3, 9.2]), 150, { haltung: 'zeigen', gewand: 'kittel', gewandfarbe: '#4a5340' });
  mensch(BU.welt([0.6, 0.3, 9.8]), 160, { gewand: 'kittel', gewandfarbe: '#3b3f45', hut: 'krempe', hutfarbe: '#2c2b2a' });
  mensch(BU.welt([2.2, 0.3, 9.4]), 170, {});
  // Der Bus, der die Kosmonauten zum Startplatz bringt
  const BS = new Platz(b, [-3.4, gel.y(-3.4, 18), 18], 34);
  BS.nimm(kasten(7.4, 1.5, 2.4, 0.25), stoff('glatt', { farbe: '#2f5f8a', rau: 0.35 }), [0, 1.25, 0]).nimm(kasten(7.3, 1.1, 2.36, 0.3), stoff('glatt', { farbe: '#e6e3d6', rau: 0.35 }), [0, 2.35, 0]);
  for (let i = 0; i < 5; i++) BS.nimm(kasten(1.05, 0.72, 2.4, 0.08), nachtglas('#ffdca0', 1.1), [-2.7 + i * 1.28, 2.25, 0]);
  BS.nimm(kasten(0.1, 0.8, 1.9, 0.05), nachtglas('#ffdca0', 0.8), [3.66, 2.25, 0]);
  for (const x of [-2.4, 2.4]) for (const s of [-1, 1]) BS.nimm(lege(zyl(0.48, 0.48, 0.3, 20), [0, 0, 0], [90, 0, 0]), 'gummi', [x, 0.48, s * 1.05]);
  for (const s of [-1, 1]) BS.nimm(lege(zyl(0.14, 0.14, 0.06, 14), [0, 0, 0], [0, 0, 90]), flut, [3.74, 1.1, s * 0.8]);
  const anzug = (p: V3, d: number, farbe: string, w: FigurWahl = {}): void => {
    figur(b, p, d, { gewand: 'hose', gewandfarbe: farbe, haar: null, groesse: 1.75, haltung: 'gehen', farbe: '#d8ae8c', schuhe: '#2a2320', ...w });
    new Platz(b, p, d).nimm(kugel(0.185, [1, 1.05, 1], 18), 'weiss', [0, 1.74, 0.02]).nimm(kugel(0.16, [0.9, 0.8, 0.7], 14), stoff('glatt', { farbe: '#7a4a2a', rau: 0.1, metall: 0.3 }), [0, 1.74, 0.09]);
  };
  const ga = BS.welt([5.6, 0, -2.4]);
  anzug([ga[0], gel.y(ga[0], ga[2]), ga[2]], 128, '#e0662a', { haltung: 'schulterlast' });
  for (const [x, z, d] of [[4.4, -4.2, 120], [6.8, -3.6, 140], [7.4, -1.2, -120]] as const) {
    const p = BS.welt([x, 0, z]);
    mensch([p[0], gel.y(p[0], p[2]), p[2]], d, { haltung: zahl % 2 ? 'gehen' : 'stehen' });
  }
  mensch(T.welt([3.4, 1.1, 8.2]), 200, {});
  mensch(T.welt([-8.4, 1.1, 7.6]), 120, { haltung: 'zeigen' });

  /* ---------------------------------------------------------------- Vorn: Ein Empfänger, vier Satelliten */
  const EP: V3 = [-24, gel.y(-24, 24), 24];
  const [hand] = mensch(EP, 150, { haltung: { huefte: [0, 0.92, 0], schulter: [0, 1.42, 0], kopf: [0, 0.23, 0.05], haende: [[0.1, 1.2, 0.4], [-0.24, 0.86, 0.05]], fuesse: [[0.12, 0, 0.06], [-0.12, 0, -0.06]] }, gewandfarbe: '#b0432e' });
  b.nimm(kasten(0.5, 0.62, 0.28, 0.08), stoff('gewebe', { farbe: '#d3a63a', farbe2: '#b98f2e' }), [EP[0] - 0.17, EP[1] + 1.18, EP[2] + 0.3], [0, 150, 0]).nimm(kasten(0.12, 0.2, 0.05, 0.02), stoff('glatt', { farbe: '#20262a', glut: '#a7ffd0', glutstaerke: 0.5 }), [hand[0], hand[1] + 0.06, hand[2]], [-30, 150, 0]);
  g.add(b.fertig());

  /* ---------------------------------------------------------------- Umlaufbahnen */
  const bahnstoff = new THREE.LineBasicMaterial({ color: '#aebccb', transparent: true, opacity: 0.38, depthWrite: false });
  const linie = (p: THREE.Vector3[], zu = true, m: THREE.LineBasicMaterial = bahnstoff): THREE.Line => {
    const o = zu ? new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p), m) : new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), m);
    o.frustumCulled = false;
    g.add(o);
    return o;
  };
  // Sputnik, vierfach vergrößert: Kugel mit vier nach hinten geneigten Antennen
  const spb = new Bau();
  const blank = stoff('metall', { farbe: '#f4f6f8', farbe2: '#dfe4e8', rau: 0.24, metall: 0.35 });
  spb.nimm(kugel(1.16, [1, 1, 1], 40), blank).nimm(lege(ring(1.17, 0.045, 60, 6), [0, 0, 0], [0, 90, 0]), blank);
  rundum(4, (w) => {
    const q = (k: number): V3 => [0.75 - k * 0.83, (0.55 + k * 0.56) * Math.cos(w * GRAD + 0.785), (0.55 + k * 0.56) * Math.sin(w * GRAD + 0.785)];
    spb.nimm(stab(q(0), q(w % 180 ? 11.6 : 9.6), 0.045, 6), blank).nimm(stab(q(-0.1), q(1.3), 0.13, 8), blank);
  });
  const sputnik = spb.fertig();
  g.add(sputnik);
  const SB = (a: number, z = new THREE.Vector3()): THREE.Vector3 => z.set(2 + 31 * Math.cos(a), 24 + 4.5 * Math.cos(a - 0.6), -3 + 25 * Math.sin(a));
  linie(Array.from({ length: 120 }, (_, i) => SB((i / 120) * Math.PI * 2)));
  const piepbild = document.createElement('canvas');
  piepbild.width = piepbild.height = 128;
  {
    const c = piepbild.getContext('2d')!;
    c.strokeStyle = '#fff';
    c.lineWidth = 2.5;
    c.arc(64, 64, 60, 0, 7);
    c.stroke();
  }
  const piep = [0, 1].map(() => {
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(piepbild), transparent: true, depthWrite: false, opacity: 0 }));
    g.add(o);
    return o;
  });
  // GPS: vier Satelliten, deren Signale sich in der Hand treffen
  const gb = new Bau(), folie = stoff('metall', { farbe: '#c9a24a', farbe2: '#a37f33', rau: 0.35, metall: 0.6 }), zellen = stoff('mauer', { farbe: '#4a66b4', farbe2: '#3d58a3', farbe3: '#c3cde2', p: [0.5, 0.5, 0.03, 0] });
  gb.nimm(kasten(1.7, 1.9, 1.7, 0.08), folie).nimm(kasten(1.8, 0.12, 1.8, 0.03), 'weiss', [0, -1.0, 0]);
  const helix = (R: number): Geo => rohr(Array.from({ length: 26 }, (_, i): V3 => [R * Math.cos(i * 0.9), -i * 0.045, R * Math.sin(i * 0.9)]), 0.022, { seg: 5, stuecke: 80 });
  rundum(8, (w) => void gb.nimm(helix(0.12), 'weiss', [0.62 * Math.cos(w * GRAD), -1.06, 0.62 * Math.sin(w * GRAD)]));
  rundum(4, (w) => void gb.nimm(helix(0.12), 'weiss', [0.24 * Math.cos(w * GRAD), -1.06, 0.24 * Math.sin(w * GRAD)]));
  for (const s of [-1, 1]) {
    gb.nimm(stab([s * 0.8, 0, 0], [s * 1.6, 0, 0], 0.07, 6), 'stahl');
    for (const k of [0, 1]) gb.nimm(quader(1.7, 0.07, 1.9, 'y'), zellen, [s * (2.5 + k * 1.8), 0, 0], [50, 0, 0]);
  }
  const vorlage = gb.fertig();
  const gps = [0, 1, 2, 3].map(() => {
    const o = vorlage.clone();
    g.add(o);
    return o;
  });
  const GB = (a: number): THREE.Vector3 => new THREE.Vector3(-6 + 36 * Math.cos(a), 5 + 37 * Math.sin(a), -10);
  linie(Array.from({ length: 90 }, (_, i) => GB(0.3 + (i / 89) * 2.95)), false);
  const strahlstoff = new THREE.LineDashedMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, dashSize: 0.22, gapSize: 0.22, depthWrite: false });
  const strahlen = gps.map(() => linie([new THREE.Vector3(), new THREE.Vector3(1, 1, 1)], false, strahlstoff));
  // Voyager am Ende eines langen Weges, dahinter die vier großen Planeten
  const weg = new THREE.CatmullRomCurve3(([[40.5, 1, -14], [42.5, 9, -16], [42.8, 17.5, -16], [41.4, 25, -16], [38.4, 31.5, -15], [33.5, 36.5, -14], [27, 40, -13]] as V3[]).map((p) => new THREE.Vector3(...p)));
  linie(weg.getPoints(70), false);
  const pb = new Bau();
  pb.nimm(kugel(1.25, [1, 0.94, 1], 26), stoff('gewebe', { farbe: '#c9a27c', farbe2: '#8f6a4c', skala: 0.7, relief: 0 }), [42.6, 11.5, -16]).nimm(kugel(1.0, [1, 0.9, 1], 24), stoff('glatt', { farbe: '#d9c08c' }), [42.3, 20, -16]).nimm(lege(dreh([[1.35, 0], [2.1, 0], [2.1, 0.03], [1.35, 0.03]], 60), [0, 0, 0], [22, 0, 14]), stoff('glatt', { farbe: '#b9a67c', doppelseitig: true }), [42.3, 20, -16]).nimm(kugel(0.55, [1, 1, 1], 18), stoff('glatt', { farbe: '#9fd0d6' }), [40.6, 27.4, -15.7]).nimm(kugel(0.53, [1, 1, 1], 18), stoff('glatt', { farbe: '#4a74c9' }), [37, 33.2, -14.7]);
  const VO: V3 = [27, 40, -13], vb = new Bau();
  vb.nimm(dreh([[0.1, 0], [0.7, 0.1], [1.35, 0.36], [1.85, 0.72], [1.85, 0.76], [0.7, 0.16], [0.1, 0.06]], 44), stoff('glatt', { farbe: '#f2f2ee', rau: 0.7, doppelseitig: true })).nimm(dreh([[0.89, -0.5], [0.89, -0.04], [0, -0.04]], 10), stoff('metall', { farbe: '#4b4f52', farbe2: '#3b3f42', rau: 0.6, metall: 0.4 })).nimm(dreh([[0, -0.5], [0.89, -0.5]], 10), 'schwarz').nimm(zyl(0.25, 0.2, 0.24, 18), 'weiss', [0, 1.35, 0]);
  rundum(3, (w) => void vb.nimm(stab([1.1 * Math.cos(w * GRAD), 0.3, 1.1 * Math.sin(w * GRAD)], [0.16 * Math.cos(w * GRAD), 1.3, 0.16 * Math.sin(w * GRAD)], 0.022, 5), 'stahl'));
  vb.nimm(lege(zyl(0.3, 0.3, 0.03, 30), [0, 0, 0], [90, 0, 0]), 'gold', [0.1, -0.28, 0.9]);
  vb.nimm(lege(mast(13, 0.14, 0.09, 26, 0.012), [0, 0, 0], [0, 0, 98]), 'stahl', [-0.8, -0.3, 0]).nimm(stab([0.8, -0.3, 0], [3.0, -0.9, 0.2], 0.04, 6), 'stahl').nimm(kasten(0.7, 0.5, 0.5, 0.04), 'schwarz', [3.1, -0.95, 0.2]).nimm(stab([0, -0.4, -0.8], [0.7, -1.4, -2.4], 0.03, 5), 'stahl');
  for (let i = 0; i < 3; i++) vb.nimm(lege(zyl(0.2, 0.2, 0.5, 12), [0, 0, 0], [0, 0, 60]), 'schwarz', [0.36 + i * 0.17, -0.9 - i * 0.24, -1.6 - i * 0.4]);
  for (const s of [-1, 1]) vb.nimm(stab([0, -0.3, 0.6], [s * 4.2, -3.6, 3.6], 0.018, 5), 'stahl');
  const voyager = vb.fertig();
  voyager.position.set(...VO);
  voyager.scale.setScalar(1.25);
  voyager.rotation.set(1.15, 0, 0.55);
  g.add(voyager, pb.fertig());

  /* ---------------------------------------------------------------- Ein Stück Mond */
  const MP: V3 = [29, 12.5, 7], mond = new THREE.Group();
  mond.position.set(...MP);
  g.add(mond);
  const mr = 9.2, mh = huegel(17, 0.35, 3.2);
  const krater = (x: number, z: number, cx: number, cz: number, R: number, t: number): number => {
    const d = Math.hypot(x - cx, z - cz) / R;
    return -t * stufe(1, 0.35, d) + t * 0.42 * Math.exp(-(((d - 1.08) / 0.2) ** 2));
  };
  const mg = new Gelaende(mr, (x, z) => mh(x, z) * 0.6 + krater(x, z, -5.2, 3.4, 1.9, 0.75) + krater(x, z, 5.4, -4.6, 2.4, 0.9) + krater(x, z, 4.9, 4.9, 1.0, 0.35) + krater(x, z, -4.2, -5.2, 1.2, 0.4) + krater(x, z, 0.6, 6.6, 0.7, 0.24));
  mond.add(mg.flaeche(stoff('erde', { farbe: '#8d8b86', farbe2: '#9d9b95', farbe3: '#72706b', skala: 1.6 }), () => 0, 90), mg.rand(randStoff('#85837d', '#5d5b57', '#46454a'), 2.4));
  const mb = new Bau(), LM = new Platz(mb, [0.6, mg.y(0.6, -0.4), -0.4], 24);
  mb.nimm(lege(zyl(mr, mr * 0.62, 1.6, 60), [0, 0, 0], [180, 0, 0]), stoff('stein', { farbe: '#5a5854', farbe2: '#484643' }), [0, -3.1, 0]);
  const gold = stoff('metall', { farbe: '#d3a03c', farbe2: '#a5752a', rau: 0.32, metall: 0.65 }), blech = stoff('metall', { farbe: '#b9bdbf', farbe2: '#8f9496', rau: 0.45, metall: 0.45 }), mattsch = stoff('glatt', { farbe: '#26282a', rau: 0.8 });
  LM.nimm(dreh([[2.28, 1.5], [2.28, 3.15]], 8, { knick: 0 }), gold, [0, 0, 0], [0, 22.5, 0]).nimm(dreh([[0, 3.15], [2.28, 3.15]], 8, { knick: 0 }), gold, [0, 0, 0], [0, 22.5, 0]).nimm(dreh([[0.75, 0.55], [0.55, 1.1], [0.3, 1.6]], 26), stoff('metall', { farbe: '#6d6a66', farbe2: '#4d4a47', rau: 0.5, metall: 0.4, doppelseitig: true }));
  rundum(4, (w) => {
    const q = (x: number, y: number, z = 0): V3 => [x * Math.cos(w * GRAD) - z * Math.sin(w * GRAD), y, x * Math.sin(w * GRAD) + z * Math.cos(w * GRAD)];
    LM.nimm(stab(q(2.2, 2.9), q(4.4, 0.14), 0.11, 8), gold).nimm(stab(q(2.1, 1.6, 0.9), q(3.6, 1.15), 0.06, 6), gold).nimm(stab(q(2.1, 1.6, -0.9), q(3.6, 1.15), 0.06, 6), gold).nimm(dreh([[0, 0], [0.32, 0.02], [0.47, 0.12], [0.44, 0.14], [0, 0.08]], 22), gold, q(4.4, 0.02));
  });
  for (const s of [-1, 1]) LM.nimm(stab([s * 0.24, 2.9, 2.45], [s * 0.24, 0.7, 4.1], 0.03, 5), blech);
  for (let i = 0; i < 9; i++) LM.nimm(stab([-0.24, 2.7 - i * 0.24, 2.6 + i * 0.18], [0.24, 2.7 - i * 0.24, 2.6 + i * 0.18], 0.022, 5), blech);
  LM.nimm(lege(zyl(1.17, 1.17, 1.3, 30), [0, 0, 0], [90, 0, 0]), blech, [0, 4.65, 0.75]).nimm(kasten(2.3, 1.9, 1.5, 0.25), mattsch, [0, 4.5, -0.55]).nimm(kasten(1.2, 1.5, 1.2, 0.3), blech, [-1.5, 4.2, -0.4]).nimm(kasten(1.0, 1.2, 1.1, 0.3), gold, [1.5, 4.1, -0.4]).nimm(zyl(0.42, 0.42, 0.45, 22), blech, [0, 5.75, -0.2]).nimm(kasten(0.86, 0.86, 0.1, 0.04), mattsch, [0, 3.85, 1.42]);
  for (const s of [-1, 1]) LM.nimm(extr([[0, 0], [0.62, 0.16], [0.22, 0.62]].map(([x, y]): P2 => [s * x!, y!]), 0.05), mattsch, [s * 0.22, 4.7, 1.42]);
  rundum(4, (w) => {
    const c = Math.cos((w + 45) * GRAD) * 2.05, s = Math.sin((w + 45) * GRAD) * 1.75;
    LM.nimm(kasten(0.24, 0.3, 0.24, 0.03), blech, [c, 4.7, s]);
    for (const [dx, dy, dz] of [[0, 0.3, 0], [0, -0.3, 0], [0.26 * Math.sign(c), 0, 0], [0, 0, 0.26 * Math.sign(s)]] as V3[]) LM.nimm(kugel(0.09, [1, 1, 1], 8), blech, [c + dx, 4.7 + dy, s + dz]);
  });
  LM.nimm(lege(dreh([[0.02, 0], [0.24, 0.06], [0.36, 0.16]], 22), [0, 0, 0], [40, 30, 0]), stoff('glatt', { farbe: '#eceae2', doppelseitig: true }), [0.85, 6.2, 0.3]).nimm(stab([0.8, 5.4, 0], [0.85, 6.2, 0.3], 0.03, 5), blech);
  const mondmann = (p: V3, d: number, haltung: FigurWahl['haltung']): void => {
    const q: V3 = [p[0], mg.y(p[0], p[2]), p[2]];
    figur(mb, q, d, { gewand: 'hose', gewandfarbe: '#e9e9e6', haar: null, groesse: 1.8, haltung, farbe: '#e9e9e6', schuhe: '#c9c9c6' });
    new Platz(mb, q, d).nimm(kugel(0.2, [1, 1.05, 1], 18), 'weiss', [0, 1.76, 0.03]).nimm(kugel(0.165, [1, 0.86, 0.8], 14), stoff('glatt', { farbe: '#c98a2e', rau: 0.08, metall: 0.7 }), [0, 1.77, 0.1]).nimm(kasten(0.46, 0.72, 0.28, 0.06), 'weiss', [0, 1.32, -0.24]).nimm(rohr([[0, 0.9, 0.02], [0, 1.2, 0.02], [0, 1.52, 0.03]], 0.2, { seg: 12, flach: 0.8 }), 'weiss');
  };
  mondmann([-2.4, 0, 4.6], -20, 'gehen');
  mondmann([-4.6, 0, 0.4], 60, 'zeigen');
  const flagge = blatt(1.5, 0.9, 256, (c, w, hh) => {
    for (let i = 0; i < 13; i++) {
      c.fillStyle = i % 2 ? '#f2efe8' : '#b5333a';
      c.fillRect(0, (i / 13) * hh, w, hh / 13 + 1);
    }
    c.fillStyle = '#2f3f70';
    c.fillRect(0, 0, w * 0.4, (hh * 7) / 13);
    c.fillStyle = '#fff';
    for (let i = 0; i < 50; i++) {
      const q = Math.floor(i / 11), k = i % 11;
      c.fillRect(w * (0.025 + (k < 6 ? k * 0.063 : (k - 6) * 0.063 + 0.031)), hh * (0.045 + q * 0.11 + (k < 6 ? 0 : 0.055)), 3.4, 3.4);
    }
  });
  (flagge.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const fy = mg.y(-5.8, -1.6);
  mb.dazu(flagge, [-5.05, fy + 1.95, -1.6], [0, 8, 0]);
  mb.nimm(stab([-5.8, fy, -1.6], [-5.8, fy + 2.42, -1.6], 0.025, 6), 'stahl').nimm(kasten(0.6, 0.12, 0.6, 0.02), blech, [3.6, mg.y(3.6, 2.6) + 0.12, 2.6], [12, 30, 0]);
  mond.add(mb.fertig());
  const sonnenlicht = new THREE.PointLight('#fff8ea', 95, 0, 1.6);
  sonnenlicht.position.set(MP[0] + 15, MP[1] + 15, MP[2] + 13);
  g.add(sonnenlicht);

  /* ---------------------------------------------------------------- Dampf, Rauch, Licht */
  const dampf = [[-1.6, 21, 1.2], [1.4, 12, 2.2]].map(([x, y, z], i) => {
    const o = rauch({ h: 5, r: 0.5, n: u.stufe === 'niedrig' ? 26 : 50, farbe: '#dfe8ee', deck: 0.26, tempo: 0.2, wind: 0.9, seed: 5 + i });
    o.position.set(PX + x!, y!, PZ + z!);
    g.add(o);
    return o;
  });
  const qualm = [0, 1, 2].map((i) => {
    const o = rauch({ h: i ? 27 : 15, r: i ? 3.4 : 4.2, n: u.stufe === 'niedrig' ? 60 : 130, farbe: i ? '#e2d3bf' : '#efdcc2', deck: 0.5, tempo: 0.2, wind: i === 1 ? 0.4 : -0.25, seed: 31 + i });
    o.position.set(PX + (i === 2 ? -2 : i), i ? -6 : 1, i ? 6 : PZ);
    if (i) o.rotation.x = 1.12;
    g.add(o);
    return o;
  });
  const deck = (o: THREE.Points, v: number): void => {
    ((o.material as THREE.ShaderMaterial).uniforms.uW!.value as THREE.Vector4).z = v;
    o.visible = v > 0.004;
  };
  const l1 = new THREE.PointLight('#e8f0ff', 46, 0, 1.7), l2 = new THREE.PointLight('#e8f0ff', 34, 0, 1.7), l3 = new THREE.PointLight('#ffd9a0', 9, 0, 2);
  l1.position.set(-7, 24, 14);
  l2.position.set(26, 20, -8);
  l3.position.set(...H.welt([4, 9, 0]));
  g.add(l1, l2, l3);
  const n = u.stufe === 'niedrig' ? 500 : u.stufe === 'mittel' ? 1400 : 2600;
  g.add(gras(gel.streuung(n, 12, (x, z) => Math.hypot(x - PX, z - PZ) > 15 && Math.abs((x - PX) * 0.384 - (z - PZ) * 0.923) > 4 && Math.abs(x - PX) > 9.6), 0.8, '#7d7546', '#b9a468', { wind: 0.12, halme: 8, neigung: 0.8, breite: 0.05 }));

  const raumflug: V3 = [PX, 34, PZ], satellit: V3 = [0, 0, 0], gpsort: V3 = [0, 0, 0];
  const DAUER = 70, A0 = 42;
  let p = A0;
  const v = new THREE.Vector3(), handort = new THREE.Vector3(hand[0], hand[1] + 0.1, hand[2]);
  const stelle = (t: number): void => {
    // 0–11 Ausrollen, 11–21 Aufrichten, 21–24 Arme schließen, 24–41 Wagen zurück, 50 Zündung, 53 Abheben
    const rein = p < 24 ? zwischen(p, 0, 11) : 1 - zwischen(p, 31, 42), s = -47 * (1 - rein);
    const phi = p < 11 ? 90 : p < 24 ? 90 * (1 - zwischen(p, 11, 21)) : 90 * zwischen(p, 23.5, 31.5);
    const wa = phi * GRAD, hx = -DH + s;
    wagen.position.x = hx;
    ausleger.position.set(hx, HY, 0);
    ausleger.rotation.z = wa;
    const ax = hx - 1.0 * Math.cos(wa) - 11 * Math.sin(wa), ay = HY - 1.0 * Math.sin(wa) + 11 * Math.cos(wa);
    spanne(kolben, hx - 12.5, 1.9, ax, ay, 1);
    // Rakete: am Ausleger, auf dem Tisch oder unterwegs
    const steigt = Math.max(0, p - 53), hoch = 0.62 * steigt * steigt;
    if (p < 22) {
      const c = Math.cos(wa), q = Math.sin(wa);
      rakete.position.set(hx + DH * c + 0.9 * q, HY + DH * q - 0.9 * c, 0);
      rakete.rotation.z = wa;
    } else {
      rakete.position.set(0, HY - 0.9 + hoch, 0);
      rakete.rotation.z = 0;
    }
    rakete.visible = p < 66;
    mann.visible = p > 11;
    const zu = zwischen(p, 21, 24) * (1 - zwischen(p, 53.2, 55.2));
    for (const o of arme) o.rotation.z = (-32 + 52 * zu) * GRAD;
    const kraft = p > 50 && p < 66 ? zwischen(p, 50, 52.6) : 0;
    flammen.visible = kraft > 0;
    flammenstoff.uniforms.uS!.value = kraft;
    flammenstoff.uniforms.uT!.value = t;
    flammen.scale.y = 0.35 + 0.65 * kraft;
    feuer.intensity = 150 * kraft * (0.9 + 0.1 * Math.sin(t * 37)) * (1 - zwischen(p, 58, 66));
    const wolke = zwischen(p, 50.4, 53) * (1 - zwischen(p, 58, 69.5));
    qualm.forEach((o, i) => deck(o, (i ? 0.95 : 0.7) * wolke));
    const kalt = zwischen(p, 22, 26) * (1 - zwischen(p, 51, 53));
    dampf.forEach((o) => deck(o, 0.26 * kalt));
    // Der Ort des Fundstücks folgt der Kapsel, solange sie zu sehen ist
    if (p < 57.5 && p > 6) {
      v.set(0, 34, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), rakete.rotation.z).add(rakete.position);
      T.welt([v.x, v.y, v.z]).forEach((q, i) => (raumflug[i] = q));
    } else [PX, 10, PZ].forEach((q, i) => (raumflug[i] = q));
  };
  stelle(0);

  return {
    gruppe: g,
    mass: 10 / r,
    himmel: { zenit: '#05080f', horizont: '#26384e', boden: '#0c1016', sonne: '#d98a5a', richtung: [-0.75, 0.0, -0.65], staerke: 0.26 },
    sonne: { farbe: '#b4c6e2', staerke: 1.05, richtung: [-0.4, 0.8, 0.55] },
    umgebung: 0.5,
    belichtung: 1.05,
    sterne: sterne(90, 1500),
    kamera: { azimut: 0.0, hoehe: 0.3, abstand: 28.5, ziel: [0, 15.5, 0] },
    punkte: { satellit, raumflug, mondlandung: [MP[0] + 0.6, MP[1] + 5.4, MP[2]], gps: gpsort, raumsonde: [VO[0], VO[1], VO[2]] },
    takt: (dt, t) => {
      p = (p + Math.min(dt, 0.1)) % DAUER;
      torOrt.updateWorldMatrix(true, false);
      tor.copy(torEbene).applyMatrix4(torOrt.matrixWorld);
      stelle(t);
      const a = -t * 0.075 + 2.5;
      SB(a, sputnik.position);
      const w = SB(a - 0.02, v).sub(sputnik.position);
      sputnik.rotation.set(t * 0.3, Math.atan2(-w.z, w.x), 0, 'YXZ');
      sputnik.position.toArray(satellit);
      piep.forEach((o, i) => {
        const q = (t * 0.55 + i * 0.5) % 1;
        o.position.copy(sputnik.position);
        o.scale.setScalar(2.5 + q * 15);
        o.material.opacity = 0.42 * (1 - q) ** 1.6 * Math.min(1, q * 8);
      });
      gps.forEach((o, i) => {
        o.position.copy(GB(1.42 + i * 0.44 + 0.1 * Math.sin(t * 0.05 + i)));
        o.lookAt(g.localToWorld(v.copy(handort)));
        o.rotateX(-Math.PI / 2);
        const l = strahlen[i]!, q = l.geometry.getAttribute('position') as THREE.BufferAttribute;
        q.setXYZ(0, o.position.x, o.position.y, o.position.z);
        q.setXYZ(1, handort.x, handort.y, handort.z);
        q.needsUpdate = true;
        l.computeLineDistances();
        // Die Striche laufen vom Satelliten zur Hand
        const d = l.geometry.getAttribute('lineDistance') as THREE.BufferAttribute;
        const lang = d.getX(1), schub = (t * 3) % 0.44;
        d.setX(0, -schub);
        d.setX(1, lang - schub);
        d.needsUpdate = true;
      });
      gps[2]!.position.toArray(gpsort);
      voyager.rotation.y = 0.12 * Math.sin(t * 0.13);
    },
  };
};
export default bau;
