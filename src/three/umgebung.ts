import * as THREE from 'three';

/**
 * Lichtstimmungen. `studio` ist das Vitrinenlicht der Exponate: ein großes warmes Licht von
 * links oben, eine kühle Aufhellung, zwei Streiflichter, sonst Dunkelheit. `himmel` erzeugt
 * die Umgebung eines Dioramas aus Zenit-, Horizont- und Sonnenfarbe.
 */
const lager = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();

function einmal(r: THREE.WebGLRenderer, key: string, bau: () => THREE.Scene): THREE.Texture {
  let m = lager.get(r);
  if (!m) lager.set(r, (m = new Map()));
  let t = m.get(key);
  if (!t) {
    const pm = new THREE.PMREMGenerator(r);
    const s = bau();
    const alt = r.toneMapping;
    r.toneMapping = THREE.NoToneMapping;
    t = pm.fromScene(s, 0.025, 0.1, 100).texture;
    r.toneMapping = alt;
    pm.dispose();
    s.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        (o.geometry as THREE.BufferGeometry).dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    m.set(key, t);
  }
  return t;
}

function flaeche(
  s: THREE.Scene,
  farbe: THREE.ColorRepresentation,
  staerke: number,
  b: number,
  h: number,
  pos: [number, number, number],
): void {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(b, h),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(farbe).multiplyScalar(staerke),
      side: THREE.DoubleSide,
    }),
  );
  m.position.set(...pos);
  m.lookAt(0, 0, 0);
  s.add(m);
}

export function studio(r: THREE.WebGLRenderer): THREE.Texture {
  return einmal(r, 'studio', () => {
    const s = new THREE.Scene();
    const raum = new THREE.Mesh(
      new THREE.SphereGeometry(40, 32, 16),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#59616a').multiplyScalar(0.34),
        side: THREE.BackSide,
      }),
    );
    s.add(raum);
    const boden = new THREE.Mesh(
      new THREE.CircleGeometry(38, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#2b3036').multiplyScalar(0.5) }),
    );
    boden.rotation.x = -Math.PI / 2;
    boden.position.y = -9;
    s.add(boden);
    flaeche(s, '#fff1dc', 9.5, 11, 9, [-11, 11, 9]);
    flaeche(s, '#cfdcf0', 1.6, 26, 20, [4, 20, -2]);
    flaeche(s, '#dfe9ff', 7, 2.2, 15, [15, 5, -7]);
    flaeche(s, '#ffe9cf', 3.4, 1.6, 12, [-15, 3, -9]);
    flaeche(s, '#e8eef7', 1.1, 12, 6, [6, 2, 16]);
    return s;
  });
}

export interface Himmel {
  zenit: string;
  horizont: string;
  boden: string;
  sonne?: string;
  /** Richtung zur Sonne */
  richtung?: [number, number, number];
  staerke?: number;
}

/** `versatz` senkt den Horizont, wenn die Kamera nach unten blickt */
export function himmelStoff(h: Himmel, versatz = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      zenit: { value: new THREE.Color(h.zenit) },
      horizont: { value: new THREE.Color(h.horizont) },
      boden: { value: new THREE.Color(h.boden) },
      sonne: { value: new THREE.Color(h.sonne ?? '#000000') },
      richtung: { value: new THREE.Vector3(...(h.richtung ?? [0, 1, 0])).normalize() },
      staerke: { value: h.staerke ?? 0 },
      versatz: { value: versatz },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 zenit, horizont, boden, sonne, richtung; uniform float staerke, versatz;
      void main(){
        vec3 d = normalize(vDir);
        float y = d.y + versatz;
        vec3 c = mix(horizont, zenit, pow(clamp(y,0.,1.), .55));
        c = mix(c, boden, smoothstep(.03, -.3, y));
        float s = max(dot(normalize(vec3(d.x, y, d.z)), richtung), 0.);
        c += sonne * (pow(s, 6.) * .28 + pow(s, 48.) * .7 + pow(s, 900.) * 9.) * staerke;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function himmelLicht(r: THREE.WebGLRenderer, key: string, h: Himmel): THREE.Texture {
  return einmal(r, 'himmel:' + key, () => {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), himmelStoff(h)));
    return s;
  });
}
