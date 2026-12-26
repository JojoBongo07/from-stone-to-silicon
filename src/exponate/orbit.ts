import * as THREE from 'three';
import { zahl } from '../core/time.ts';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { gpsForm, mondfaehreOben, mondfaehreUnten, voyagerForm } from '../reise/szenen/raumfahrzeuge.ts';
import { Platz } from '../reise/szenen/teile.ts';
import { figur } from '../three/figuren.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  kasten,
  kugel,
  kurve,
  ring,
  rohr,
  rundum,
  zyl,
  type P2,
  type V3,
} from '../three/kit.ts';
import { stab } from '../three/landschaft.ts';
import { stoff } from '../three/stoff.ts';
import { MAUNA_LOA, MAUNA_LOA_START } from './daten/mauna-loa.ts';
import { erdkugel, holeLand } from './erdkugel.ts';
import type { Exponatbau } from './index.ts';
import { alu, guss, holz, lack, matt, messing, schwarz, stahl } from './stoffe.ts';
import { Faeden, Schwarm, anzeige, bildtext, schirm, schrift, teil, weich } from './teile.ts';

const TINTE = '#2a2219',
  ROT = '#a8321f';

/** Halterung: runde Platte und dünner Stab */
const staender = (b: Bau, x: number, z: number, h: number, r = 0.45): void =>
  void b
    .nimm(zyl(r, r + 0.04, 0.08, 60), holz('#3b3a3c', '#29282a'), [x, 0.04, z])
    .nimm(stab([x, 0.08, z], [x, h, z], 0.022, 12), messing());

const satellit: Exponatbau = () => {
  const g = new THREE.Group(),
    Y = 1.35,
    R = 0.72,
    blank = stoff('glatt', { farbe: '#eef1f3', rau: 0.16, metall: 0.55 }),
    innen = stoff('glatt', { farbe: '#aeb6ba', rau: 0.5, metall: 0.3, doppelseitig: true }),
    b = new Bau();
  staender(b, 0, 0, Y - 0.42, 0.55);
  b.nimm(
    extr(
      [
        [-0.34, 0],
        [0.34, 0],
        [0.26, 0.08],
        [-0.26, 0.08],
      ],
      0.3,
    ),
    guss(),
    [0, Y - 0.5, 0],
  );
  // Innenleben: achteckiger Batterieblock wie eine Schraubenmutter, darin der Sender, davor ein Lüfter
  const acht = (r: number): P2[] =>
    Array.from({ length: 8 }, (_, i): P2 => [
      r * Math.cos(((i + 0.5) * Math.PI) / 4),
      r * Math.sin(((i + 0.5) * Math.PI) / 4),
    ]);
  b.nimm(
    extr(acht(0.47), 0.42, { fase: 0.012, loecher: [acht(0.2).reverse()] }),
    stoff('glatt', { farbe: '#5f6f5a', rau: 0.55 }),
    [0, Y, 0],
    [0, 90, 0],
  ).nimm(kasten(0.5, 0.25, 0.25, 0.015), stoff('glatt', { farbe: '#8a8f92', rau: 0.4, metall: 0.4 }), [
    0.02,
    Y,
    0,
  ]);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    b.nimm(
      kasten(0.02, 0.2, 0.26, 0.004),
      matt('#d8d2bd'),
      [0.216, Y + 0.34 * Math.sin(a), 0.34 * Math.cos(a)],
      [-a / GRAD, 0, 0],
    ).nimm(
      zyl(0.02, 0.02, 0.05, 12),
      messing(),
      [0.24, Y + 0.41 * Math.sin(a + 0.24), 0.41 * Math.cos(a + 0.24)],
      [0, 0, 90],
    );
  }
  g.add(b.fertig());
  const luefter = teil(
    g,
    (q) => {
      q.nimm(ring(0.17, 0.015, 40, 8), alu(), [0, 0, 0], [0, 90, 0]);
      for (let i = 0; i < 6; i++)
        q.nimm(kasten(0.012, 0.14, 0.06, 0.003).translate(0, 0.08, 0), alu(), [0, 0, 0], [i * 60, 0, 0]).nimm(
          zyl(0.03, 0.03, 0.05, 16),
          schwarz(),
          [0, 0, 0],
          [0, 0, 90],
        );
    },
    [0.36, Y, 0],
  );
  const halb = (s: number): P2[] =>
    Array.from({ length: 25 }, (_, i): P2 => [
      R * Math.sin(((i / 24) * Math.PI) / 2 + (s < 0 ? 0 : Math.PI / 2)),
      -R * Math.cos(((i / 24) * Math.PI) / 2 + (s < 0 ? 0 : Math.PI / 2)),
    ]);
  const schale = (q: Bau, s: number): void => {
    const a = halb(s);
    q.nimm(dreh(a, 72), blank, [0, 0, 0], [0, 0, -90])
      .nimm(
        dreh(
          [...a].reverse().map(([x, y]): P2 => [x * 0.965, y * 0.965]),
          72,
        ),
        innen,
        [0, 0, 0],
        [0, 0, -90],
      )
      .nimm(ring(R + 0.012, 0.028, 80, 10), blank, [s * 0.015, 0, 0], [0, 90, 0]);
    for (let i = 0; i < 36; i++) {
      const w = (i / 36) * 6.2832;
      q.nimm(kugel(0.013, [1, 1, 1], 8), stahl(), [
        s * 0.045,
        (R + 0.02) * Math.cos(w),
        (R + 0.02) * Math.sin(w),
      ]);
    }
  };
  const vorn = teil(
      g,
      (q) => {
        schale(q, 1);
        rundum(4, (w) => {
          const p = (k: number): V3 => [
            0.46 - k * 0.51,
            (0.36 + k * 0.345) * Math.cos(w * GRAD + 0.785),
            (0.36 + k * 0.345) * Math.sin(w * GRAD + 0.785),
          ];
          q.nimm(stab(p(0), p(w % 180 ? 5.6 : 4.7), 0.02, 10), blank).nimm(
            stab(p(-0.05), p(0.8), 0.06, 12),
            blank,
          );
        });
      },
      [0, Y, 0],
    ),
    hinten = teil(g, (q) => schale(q, -1), [0, Y, 0]);
  const male = anzeige(g, 1.55, 0.66, 640, [-1.55, 0.98, 1.0], 12),
    text = bildtext(g);
  let zuletzt = -1;
  const laufe = (t: number): void => {
    luefter.rotation.x = t * 9;
    const n = Math.floor(t * 14);
    if (n === zuletzt) return;
    zuletzt = n;
    male((c, B, H) => {
      (['20 MHz', '40 MHz'] as const).forEach((q, r) => {
        const y = H * (0.42 + r * 0.44),
          h = H * 0.24;
        c.fillStyle = TINTE;
        c.textBaseline = 'middle';
        schrift(c, H * 0.13, 600);
        c.fillText(q, B * 0.035, y - h / 2);
        c.strokeStyle = ROT;
        c.lineWidth = H * 0.022;
        c.beginPath();
        for (let i = 0; i <= 260; i++) {
          const zeit = t - 2.4 * (1 - i / 260),
            an = Math.floor(zeit / 0.3 + 1000) % 2 === r;
          c.lineTo(B * (0.27 + 0.7 * (i / 260)), y - (an ? h : 0));
        }
        c.stroke();
      });
    });
  };
  const stelle = (s: number): void => {
    const o = weich(s);
    vorn.position.x = 1.0 * o;
    hinten.position.x = -0.85 * o;
    text(
      s < 0.06
        ? 'Zwei Sender piepsen im Wechsel'
        : s < 0.5
          ? 'Zwei Halbkugeln, verschraubt und mit Stickstoff gefüllt'
          : 'Das meiste darin ist Batterie, der Sender sitzt in der Mitte',
    );
  };
  stelle(0.75);
  laufe(1);
  return {
    gruppe: g,
    blick: [0.34, 0.27, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Öffnen', wert: 0.75, stelle },
    hinweis:
      'Links die Signale der beiden Sender, je drei Zehntelsekunden lang. Die Antennen sind gekürzt, in Wirklichkeit waren sie gut vier Kugeldurchmesser lang.',
  };
};

const klimaforschung: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    X = -1.35,
    K = 1.45,
    Y0 = 0.14,
    N = 432,
    hz = holz('#3b3a3c', '#29282a'),
    male = anzeige(g, 2.45, 1.75, 1000, [1.0, 1.36, -0.15], -8);
  // Glaswürfel: eine Million Luftteilchen, gezeigt sind nur die aus Kohlendioxid
  b.nimm(kasten(K + 0.25, 0.12, K + 0.25, 0.02), hz, [X, 0.06, 0]);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      b.nimm(
        stab([X + (sx * K) / 2, Y0, (sz * K) / 2], [X + (sx * K) / 2, Y0 + K, (sz * K) / 2], 0.014, 8),
        messing(),
      );
  for (const y of [0, K])
    for (const s of [-1, 1])
      b.nimm(
        stab([X - K / 2, Y0 + y, (s * K) / 2], [X + K / 2, Y0 + y, (s * K) / 2], 0.014, 8),
        messing(),
      ).nimm(stab([X + (s * K) / 2, Y0 + y, -K / 2], [X + (s * K) / 2, Y0 + y, K / 2], 0.014, 8), messing());
  b.nimm(kasten(K, K, K, 0.002), stoff('glatt', { farbe: '#cfe0e4', rau: 0.05, deckkraft: 0.1 }), [
    X,
    Y0 + K / 2,
    0,
  ]);
  g.add(b.fertig());
  const z = zufall(58),
    perlen = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.03, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 }),
      N,
    ),
    o = new THREE.Object3D(),
    alt = new THREE.Color('#aab4b8'),
    neu = new THREE.Color('#e08a3a'),
    ort = Array.from(
      { length: N },
      () =>
        [
          X + zwischen(z, -0.48, 0.48) * K,
          Y0 + zwischen(z, 0.02, 0.98) * K,
          zwischen(z, -0.48, 0.48) * K,
        ] as const,
    );
  perlen.castShadow = true;
  g.add(perlen);
  const text = bildtext(g),
    ENDE = MAUNA_LOA_START + (MAUNA_LOA.length - 1) / 12;
  const stelle = (s: number): void => {
    const i = Math.round(s * (MAUNA_LOA.length - 1)),
      jahr = MAUNA_LOA_START + i / 12,
      ppm = MAUNA_LOA[i]! / 10,
      n = Math.round(ppm);
    for (let k = 0; k < N; k++) {
      o.position.set(...ort[k]!);
      o.scale.setScalar(k < n ? 1 : 0);
      o.updateMatrix();
      perlen.setMatrixAt(k, o.matrix);
      perlen.setColorAt(k, k < 316 ? alt : neu);
    }
    perlen.instanceMatrix.needsUpdate = perlen.instanceColor!.needsUpdate = true;
    male((c, B, H) => {
      const XJ = (j: number): number => B * (0.1 + (0.86 * (j - 1958)) / (ENDE - 1958)),
        YP = (p: number): number => H * (0.9 - (0.8 * (p - 310)) / 125);
      c.textBaseline = 'middle';
      for (const p of [320, 340, 360, 380, 400, 420]) {
        c.strokeStyle = 'rgba(42,34,25,.16)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(B * 0.1, YP(p));
        c.lineTo(B * 0.97, YP(p));
        c.stroke();
        c.fillStyle = '#6a5a42';
        c.textAlign = 'right';
        schrift(c, H * 0.042, 500);
        c.fillText(String(p), B * 0.088, YP(p));
      }
      c.textAlign = 'center';
      for (const j of [1960, 1980, 2000, 2020]) c.fillText(String(j), XJ(j), H * 0.95);
      c.strokeStyle = 'rgba(168,50,31,.22)';
      c.lineWidth = H * 0.005;
      c.beginPath();
      MAUNA_LOA.forEach((v, k) => c.lineTo(XJ(MAUNA_LOA_START + k / 12), YP(v / 10)));
      c.stroke();
      c.strokeStyle = ROT;
      c.lineWidth = H * 0.008;
      c.beginPath();
      for (let k = 0; k <= i; k++) c.lineTo(XJ(MAUNA_LOA_START + k / 12), YP(MAUNA_LOA[k]! / 10));
      c.stroke();
      c.fillStyle = ROT;
      c.beginPath();
      c.arc(XJ(jahr), YP(ppm), H * 0.018, 0, 7);
      c.fill();
      c.fillStyle = TINTE;
      schrift(c, H * 0.08, 700);
      c.textAlign = s > 0.35 ? 'right' : 'left';
      c.fillText(`${zahl(ppm, 1)}`, XJ(jahr) + (s > 0.35 ? -B * 0.03 : B * 0.02), YP(ppm) - H * 0.07);
    });
    text(`${Math.floor(jahr)}: ${n} von einer Million Luftteilchen`);
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [0.06, 0.24, 1],
    regler: { name: 'Jahre', wert: 1, stelle },
    hinweis:
      'Jede Perle ist ein Teilchen Kohlendioxid unter einer Million Luftteilchen. Grau war 1958 schon da, Orange kam seither dazu. Monatswerte des Observatoriums auf dem Mauna Loa, NOAA.',
  };
};

const raumflug: Exponatbau = () => {
  const g = new THREE.Group(),
    Y = 1.75,
    R = 0.85,
    silber = new THREE.MeshStandardMaterial({
      color: '#c9cdd0',
      roughness: 0.35,
      metalness: 0.45,
      side: THREE.DoubleSide,
    }),
    innen = stoff('glatt', { farbe: '#8d9489', rau: 0.7, doppelseitig: true }),
    schild = matt('#5a4032', 0.9),
    gr = guss('#4b545a');
  const kapsel = new THREE.Group(),
    modul = new THREE.Group();
  kapsel.position.y = Y;
  g.add(kapsel, modul);
  // Kugel, vorn offen; der schwere Boden trägt die dickste Schutzschicht
  const VON = 128 * GRAD,
    BIS = 412 * GRAD,
    halbK = (r: number): P2[] =>
      Array.from({ length: 41 }, (_, i): P2 => [
        r * Math.sin((i / 40) * Math.PI),
        -r * Math.cos((i / 40) * Math.PI),
      ]);
  teil(kapsel, (q) => {
    q.nimm(dreh(halbK(R), 70, { von: VON, bis: BIS }), silber).nimm(
      dreh(halbK(R - 0.07).reverse(), 70, { von: VON, bis: BIS }),
      innen,
    );
    const rand = [...halbK(R), ...halbK(R - 0.07).reverse()];
    for (const w of [VON, BIS]) q.nimm(extr(rand, 0.014), schild, [0, 0, 0], [0, -w / GRAD, 0]);
    q.nimm(
      dreh(
        kurve(
          [
            [0, -R + 0.05],
            [0.3, -R + 0.09],
            [0.52, -R + 0.2],
            [0.58, -0.52],
            [0, -0.52],
          ],
          30,
        ),
        50,
      ),
      gr,
    );
    for (const [x, y] of [
      [-0.42, 0.12],
      [-0.36, -0.12],
    ] as const)
      q.nimm(
        kasten(0.12, 0.17, 0.3, 0.01),
        stoff('glatt', { farbe: '#5f6b62', rau: 0.6 }),
        [x * 1.28, y, -0.3],
        [0, 40, 0],
      );
  });
  const sitz = teil(kapsel, (q) => {
    figur(q, [0, -0.52, -0.06], 0, {
      haltung: 'hochsitz',
      gewand: 'hose',
      gewandfarbe: '#d9662e',
      groesse: 1.02,
      haar: null,
      farbe: '#d8ae8c',
      schuhe: '#2a2320',
    });
    q.nimm(kugel(0.135, [1, 1, 1], 22), stoff('glatt', { farbe: '#e9e9e4', rau: 0.3 }), [0, 0.23, -0.04])
      .nimm(kugel(0.108, [1, 0.8, 0.8], 18), stoff('glatt', { farbe: '#d8ae8c', rau: 0.6 }), [0, 0.225, 0.02])
      .nimm(kasten(0.36, 0.78, 0.09, 0.03), schwarz(), [0, 0.0, -0.21], [-8, 0, 0])
      .nimm(kasten(0.36, 0.08, 0.4, 0.03), schwarz(), [0, -0.33, -0.04]);
  });
  // Geräteteil mit Bremstriebwerk und Kugelflaschen, bleibt oben und verglüht
  modul.position.y = Y;
  teil(modul, (q) => {
    q.nimm(
      dreh(
        [
          [0.18, -1.62],
          [0.62, -1.42],
          [0.86, -1.12],
          [0.86, -1.05],
          [0.5, -0.78],
          [0, -0.78],
        ],
        60,
        { knick: 0.4 },
      ),
      alu(),
    ).nimm(
      dreh(
        [
          [0.2, -1.78],
          [0.12, -1.6],
        ],
        30,
      ),
      gr,
    );
    rundum(
      12,
      (w) =>
        void q.nimm(kugel(0.1, [1, 1, 1], 18), stoff('glatt', { farbe: '#d8dcdc', rau: 0.3 }), [
          0.68 * Math.cos(w * GRAD),
          -0.86,
          0.68 * Math.sin(w * GRAD),
        ]),
    );
  });
  const baender = teil(modul, (q) => {
    for (const w of [45, 135, 225, 315])
      q.nimm(
        rohr(
          Array.from({ length: 13 }, (_, i): V3 => {
            const a = (-60 + i * 13) * GRAD;
            return [
              (R + 0.015) * Math.cos(a) * Math.cos(w * GRAD),
              (R + 0.015) * Math.sin(a),
              (R + 0.015) * Math.cos(a) * Math.sin(w * GRAD),
            ];
          }),
          0.012,
          { seg: 6 },
        ),
        stahl(),
      );
  });
  const b = new Bau();
  staender(b, 0, -0.5, Y - R * 0.9, 0.7);
  g.add(b.fertig());
  // Glühende Luft vor der Kapsel, immer auf der Seite, auf die es hinabgeht
  const glut = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.16, 60, 24, 0, 6.2832, Math.PI * 0.62, Math.PI * 0.38),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uS: { value: 0 }, uT: { value: 0 } },
      vertexShader:
        'varying float vY; varying vec3 vP; void main(){ vY=normalize(position).y; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'varying float vY; varying vec3 vP; uniform float uS,uT; void main(){ float k=smoothstep(-.36,-.95,vY)*uS*(.88+.12*sin(uT*23.+vP.x*9.)); vec3 c=mix(vec3(.95,.36,.08),vec3(1.,.86,.55),smoothstep(.3,1.,k)); gl_FragColor=vec4(c,k*.85); }',
    }),
  );
  glut.position.y = Y;
  glut.userData.unberuecksichtigt = true;
  g.add(glut);
  const funken = new Faeden(26, 0.008, new THREE.MeshBasicMaterial({ color: '#ffb060' })),
    z = zufall(61),
    los = Array.from({ length: 26 }, () => ({ a: z() * 6.283, p: z(), v: zwischen(z, 0.8, 1.3) })),
    text = bildtext(g);
  funken.netz.userData.unberuecksichtigt = true;
  g.add(funken.netz);
  let hitze = 0;
  const laufe = (t: number): void => {
    (glut.material as THREE.ShaderMaterial).uniforms.uT!.value = t;
    los.forEach(({ a, p, v }, i) => {
      const u = (t * v + p) % 1,
        r = R * (1.0 + 0.16 * u),
        y = Y - R * 0.55 + u * 1.9,
        da = hitze > 0.15 && i / 26 < hitze;
      funken.setze(
        i,
        da ? [r * Math.cos(a), y, r * Math.sin(a)] : [0, Y, 0],
        da ? [r * Math.cos(a), y + 0.16, r * Math.sin(a)] : [0, Y, 0],
      );
    });
  };
  const stelle = (s: number): void => {
    const weg = weich((s - 0.18) / 0.2),
      ein = klemme((s - 0.36) / 0.45, 0, 1),
      kipp = 118 * Math.exp(-4.2 * ein) * Math.cos(ein * 11);
    modul.position.set(0.95 * weg, Y + 1.5 * weg, -0.6 * weg);
    modul.rotation.z = (118 - 40 * weg) * GRAD;
    modul.visible = s < 0.62;
    baender.visible = s < 0.2;
    kapsel.rotation.z = kipp * GRAD;
    hitze = weich((s - 0.38) / 0.16) * (1 - weich((s - 0.8) / 0.12));
    (glut.material as THREE.ShaderMaterial).uniforms.uS!.value = hitze;
    silber.color.set('#c9cdd0').lerp(new THREE.Color('#3f322a'), weich((s - 0.5) / 0.35));
    sitz.position.set(0, 0, 0.62 * weich((s - 0.92) / 0.08));
    text(
      s < 0.18
        ? 'Im Umlauf hängt das Geräteteil noch daran'
        : s < 0.38
          ? 'Nach dem Bremsen löst es sich'
          : s < 0.82
            ? 'Der schwere Boden dreht sich in die Glut'
            : 'In sieben Kilometern Höhe steigt Gagarin aus',
    );
    laufe(1.3);
  };
  stelle(0.66);
  return {
    gruppe: g,
    blick: [0.12, 0.15, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), hitze > 0.1),
    regler: { name: 'Rückkehr', wert: 0.66, stelle },
    hinweis:
      'Die Kapsel ist vorn aufgeschnitten. Niemand steuert sie: Der Schwerpunkt liegt tief, deshalb pendelt sie von allein in die richtige Lage.',
  };
};

const mondlandung: Exponatbau = () => {
  const g = new THREE.Group(),
    XL = -1.15,
    M = 0.26,
    ub = new Bau(),
    ob = new Bau();
  // Mondfähre in zwei Hälften
  mondfaehreUnten(new Platz(ub, [0, 0, 0]));
  mondfaehreOben(new Platz(ob, [0, 0, 0]));
  const unten = ub.fertig(),
    oben = ob.fertig();
  for (const o of [unten, oben]) {
    o.scale.setScalar(M);
    o.rotation.y = 24 * GRAD;
    g.add(o);
  }
  const b = new Bau();
  b.nimm(
    dreh(
      [
        [0, 0],
        [1.42, 0],
        [1.5, 0.06],
        [1.47, 0.11],
        [0, 0.13],
      ],
      70,
      { knick: 0.2 },
    ),
    matt('#8b8984', 0.95),
    [XL, 0, 0],
  );
  const z = zufall(69);
  for (let i = 0; i < 16; i++) {
    const a = z() * 6.283,
      r = 0.55 + 0.85 * z();
    b.nimm(kugel(0.025 + 0.035 * z(), [1, 0.6, 1], 8), matt('#7a7873'), [
      XL + r * Math.cos(a),
      0.12,
      r * Math.sin(a),
    ]);
  }
  b.nimm(kasten(1.0, 0.1, 1.0, 0.02), holz('#3b3a3c', '#29282a'), [1.55, 0.05, -0.1]);
  g.add(b.fertig());
  const mb = new Bau();
  figur(mb, [0, 0, 0], 0, {
    gewand: 'hose',
    gewandfarbe: '#e9e9e6',
    haar: null,
    groesse: 1.8 * M,
    haltung: 'gehen',
    farbe: '#e9e9e6',
    schuhe: '#c9c9c6',
  });
  mb.nimm(kugel(0.2 * M, [1, 1.05, 1], 18), 'weiss', [0, 1.76 * M, 0.03 * M])
    .nimm(
      kugel(0.165 * M, [1, 0.86, 0.8], 14),
      stoff('glatt', { farbe: '#c98a2e', rau: 0.08, metall: 0.7 }),
      [0, 1.77 * M, 0.1 * M],
    )
    .nimm(kasten(0.46 * M, 0.72 * M, 0.28 * M, 0.06 * M), 'weiss', [0, 1.32 * M, -0.24 * M]);
  const mann = mb.fertig();
  mann.position.set(XL - 0.55, 0.125, 0.98);
  mann.rotation.y = 20 * GRAD;
  g.add(mann);
  // Saturn V: jede Stufe ein eigenes Stück, abgeworfene bleiben als Schatten stehen
  const S = 0.0262,
    XR = 1.55,
    ZR = -0.1,
    stuecke: THREE.MeshStandardMaterial[][] = [],
    stufe = (f: (q: Bau, w: THREE.Material, s: THREE.Material, h: THREE.Material) => void): void => {
      const mats = ['#e9e9e4', '#1f2224', '#8f9698'].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, transparent: true }),
      );
      stuecke.push(mats);
      const o = teil(g, (q) => f(q, mats[0]!, mats[1]!, mats[2]!), [XR, 0.24, ZR]);
      o.traverse((x) => {
        if (x instanceof THREE.Mesh) x.renderOrder = 2;
      });
    },
    trommel = (q: Bau, r0: number, r1: number, y0: number, y1: number, m: THREE.Material): void =>
      void q.nimm(
        dreh(
          [
            [r0 * S, y0 * S],
            [r1 * S, y1 * S],
          ],
          44,
        ),
        m,
      ),
    schachbrett = (q: Bau, r: number, y0: number, y1: number, m: THREE.Material): void => {
      for (const w of [0, 90, 180, 270])
        q.nimm(
          dreh(
            [
              [(r + 0.06) * S, y0 * S],
              [(r + 0.06) * S, y1 * S],
            ],
            14,
            { von: w * GRAD, bis: (w + 45) * GRAD },
          ),
          m,
        );
    };
  stufe((q, w, s, h) => {
    trommel(q, 5.05, 5.05, 2, 42, w);
    schachbrett(q, 5.05, 2, 11, s);
    schachbrett(q, 5.05, 29, 36, s);
    for (const [x, y] of [
      [0, 0],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const)
      q.nimm(
        dreh(
          [
            [1.75 * S, -4.4 * S],
            [1.1 * S, -1.5 * S],
            [0.5 * S, 0.6 * S],
          ],
          20,
        ),
        h,
        [x * 3.1 * S, 1.5 * S, y * 3.1 * S],
      );
    for (let i = 0; i < 4; i++)
      q.nimm(
        extr(
          [
            [5.0 * S, 0],
            [8.4 * S, -0.8 * S],
            [8.2 * S, 1.6 * S],
            [5.0 * S, 7.5 * S],
          ],
          0.5 * S,
        ),
        h,
        [0, 1.6 * S, 0],
        [0, 45 + i * 90, 0],
      );
  });
  stufe((q, w, s, h) => {
    trommel(q, 5.05, 5.05, 42.4, 67, w);
    trommel(q, 5.1, 5.1, 42.4, 44.4, s);
    for (const [x, y] of [
      [0, 0],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const)
      q.nimm(
        dreh(
          [
            [1.0 * S, 40.2 * S],
            [0.4 * S, 42.6 * S],
          ],
          16,
        ),
        h,
        [x * 2.4 * S, 0, y * 2.4 * S],
      );
  });
  stufe((q, w, s) => {
    trommel(q, 5.05, 3.3, 67.4, 73.2, w);
    trommel(q, 3.3, 3.3, 73.2, 85, w);
    trommel(q, 3.35, 3.35, 83.6, 84.8, s);
    trommel(q, 3.3, 1.95, 85, 93.4, w);
  });
  stufe((q, _w, s, h) => {
    trommel(q, 1.95, 1.95, 93.8, 101, h);
    trommel(q, 1.98, 1.98, 94.2, 95.4, s);
  });
  stufe((q, _w, _s, h) => {
    q.nimm(
      dreh(
        [
          [1.95 * S, 101.2 * S],
          [0.35 * S, 104.6 * S],
          [0, 104.7 * S],
        ],
        34,
      ),
      h,
    );
  });
  stufe((q, _w, _s, h) => {
    for (const w of [45, 135, 225, 315])
      q.nimm(
        stab(
          [0.8 * S * Math.cos(w * GRAD), 103.6 * S, 0.8 * S * Math.sin(w * GRAD)],
          [0.2 * S * Math.cos(w * GRAD), 107.6 * S, 0.2 * S * Math.sin(w * GRAD)],
          0.12 * S,
          5,
        ),
        h,
      );
    q.nimm(
      dreh(
        [
          [0.45 * S, 107.4 * S],
          [0.45 * S, 113 * S],
          [0, 115.4 * S],
        ],
        16,
      ),
      h,
    );
  });
  const TEXT = [
      'Beim Start wiegt die Rakete fast 3000 Tonnen',
      'Die erste Stufe ist leer und fällt ins Meer',
      'Auch die zweite Stufe bleibt zurück',
      'Die dritte stößt sie zum Mond, dann ist auch sie leer',
      'Zwei landen, einer kreist oben mit dem Mutterschiff',
      'Nur das Oberteil steigt wieder auf',
      'Zurück zur Erde kommt allein der kleine Kegel',
    ],
    DA = [
      [1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1],
      [0, 0, 1, 1, 1, 0],
      [0, 0, 0, 1, 1, 0],
      [0, 0, 0, 1, 1, 0],
      [0, 0, 0, 1, 1, 0],
      [0, 0, 0, 0, 1, 0],
    ],
    text = bildtext(g);
  const stelle = (s: number): void => {
    const p = s * 6,
      k = Math.round(p),
      auf = weich((p - 4.45) / 0.6);
    stuecke.forEach((m, i) =>
      m.forEach((q) => {
        const da = DA[k]![i];
        q.opacity = da ? 1 : 0.07;
        q.depthWrite = !!da;
      }),
    );
    unten.position.set(XL, 0.12, 0);
    oben.position.set(XL + 0.12 * auf, 0.12 + 0.62 * auf, 0);
    oben.visible = k < 6;
    text(TEXT[k]!);
  };
  stelle(5 / 6);
  return {
    gruppe: g,
    blick: [0.08, 0.2, 1],
    regler: { name: 'Reise', wert: 5 / 6, stelle },
    hinweis:
      'Die Saturn V rechts ist gegenüber der Fähre zehnmal kleiner dargestellt. Was blass wird, hat die Reise schon hinter sich gelassen.',
  };
};

const ccd: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    N = 12,
    D = 0.185,
    X = -1.15,
    Z = -0.2,
    H = 0.17,
    hz = holz('#3b3a3c', '#29282a'),
    male = anzeige(g, 1.75, 1.75, 900, [1.4, 1.35, -0.3], -10);
  b.nimm(kasten(N * D + 0.3, 0.16, N * D + 0.75, 0.02), hz, [X, 0.08, Z + 0.17])
    .nimm(
      kasten(N * D + 0.1, 0.06, N * D + 0.1, 0.006),
      stoff('glatt', { farbe: '#33414e', rau: 0.3, metall: 0.4 }),
      [X, 0.19, Z],
    )
    .nimm(
      kasten(N * D + 0.1, 0.06, D + 0.04, 0.006),
      stoff('glatt', { farbe: '#4a5a3c', rau: 0.3, metall: 0.4 }),
      [X, 0.19, Z + (N * D) / 2 + 0.2],
    );
  // Waage am Ende der Rinne: hier wird jeder Eimer gemessen
  const WX = X + (N * D) / 2 + 0.24,
    WZ = Z + (N * D) / 2 + 0.2;
  b.nimm(kasten(0.26, 0.24, 0.26, 0.02), guss('#4b545a'), [WX, 0.12, WZ]).nimm(
    zyl(0.1, 0.1, 0.02, 30),
    messing(),
    [WX, 0.25, WZ],
  );
  g.add(b.fertig());
  // Das Bild auf dem Sensor: ein Faustkeil, hell auf dunkel
  const bild = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      const x = ((c + 0.5) / N) * 2 - 1,
        y = 1 - ((r + 0.5) / N) * 2,
        w =
          0.68 *
          Math.sqrt(klemme(1 - ((y + 0.2) / (y > -0.2 ? 1.12 : 0.72)) ** 2, 0, 1)) *
          (y > -0.2 ? 1 - 0.35 * Math.max(0, y) : 1),
        d = w - Math.abs(x);
      return klemme(d > 0 ? 0.42 + 0.5 * (0.5 - 0.5 * x + 0.2 * Math.sin(x * 9 + y * 7)) : 0.06, 0.04, 1);
    }),
  );
  const M = N * N + N + 1,
    becher = new THREE.InstancedMesh(
      dreh(
        [
          [0.05, 0],
          [0.066, H],
          [0.074, H],
          [0.056, -0.008],
          [0, -0.008],
        ].reverse() as P2[],
        20,
      ),
      stoff('glatt', { farbe: '#b9c4c8', rau: 0.3, deckkraft: 0.5 }),
      M,
    ),
    fuell = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.062, 0.05, 1, 18).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }),
      M,
    ),
    o = new THREE.Object3D(),
    farbe = new THREE.Color(),
    text = bildtext(g);
  becher.castShadow = fuell.castShadow = true;
  g.add(becher, fuell);
  const setze = (i: number, p: V3 | null, w: number): void => {
    o.position.set(...(p ?? [X, 0.22, Z]));
    o.scale.setScalar(p ? 1 : 0);
    o.updateMatrix();
    becher.setMatrixAt(i, o.matrix);
    o.scale.set(p ? 1 : 0, p ? Math.max(0.001, w * H * 0.94) : 0, p ? 1 : 0);
    o.updateMatrix();
    fuell.setMatrixAt(i, o.matrix);
    fuell.setColorAt(i, farbe.set('#5a4a2a').lerp(new THREE.Color('#ffd98a'), w));
  };
  const stelle = (s: number): void => {
    const hell = klemme(s / 0.14, 0, 1),
      p = klemme((s - 0.16) / 0.84, 0, 1) * N * N,
      fertig = Math.min(N * N, Math.floor(p + 0.001)),
      reihe = Math.floor(fertig / N),
      sp = fertig % N,
      lesen = s > 0.16,
      XK = (c: number): number => X + (c + 0.5 - N / 2) * D,
      ZK = (r: number): number => Z + (r + 0.5 - N / 2) * D;
    let n = 0;
    // Bildzeile r liegt um die Zahl der gelesenen Zeilen näher an der Rinne
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const zeile = r - (lesen ? reihe + 1 : 0);
        setze(n++, [XK(c), 0.22, ZK(r)], zeile >= 0 ? bild[zeile]![c]! * hell : 0);
      }
    for (let c = 0; c < N; c++) {
      const q = c - sp,
        im = lesen && reihe < N && q >= 0;
      setze(n++, [XK(c), 0.22, WZ], im ? bild[N - 1 - reihe]![q]! : 0);
    }
    const z = fertig - 1,
      wert = z >= 0 ? bild[N - 1 - Math.floor(z / N)]![N - 1 - (z % N)]! : 0;
    setze(n, z >= 0 ? [WX, 0.268, WZ] : null, wert);
    becher.instanceMatrix.needsUpdate =
      fuell.instanceMatrix.needsUpdate =
      fuell.instanceColor!.needsUpdate =
        true;
    male((c, B, HH) => {
      const w = B / N;
      c.fillStyle = '#d9cfb8';
      c.fillRect(0, 0, B, HH);
      for (let i = 0; i < N * N; i++) {
        const r = N - 1 - Math.floor(i / N),
          k = N - 1 - (i % N);
        if (i < fertig) {
          const v = Math.round(255 * bild[r]![k]!);
          c.fillStyle = `rgb(${v},${v},${v})`;
          c.fillRect(k * w, r * w, w + 0.7, w + 0.7);
          if (i === fertig - 1) {
            c.strokeStyle = ROT;
            c.lineWidth = 6;
            c.strokeRect(k * w + 3, r * w + 3, w - 6, w - 6);
          }
        } else {
          c.strokeStyle = 'rgba(42,34,25,.14)';
          c.lineWidth = 2;
          c.strokeRect(k * w, r * w, w, w);
        }
      }
    });
    text(
      s < 0.15
        ? 'Licht füllt die Eimer, helle Stellen schneller'
        : fertig >= N * N
          ? 'Alle 144 Werte gelesen: Das Foto ist fertig'
          : `Weiterreichen und messen: ${Math.round(wert * 255)}, Wert ${fertig} von 144`,
    );
  };
  stelle(0.62);
  return {
    gruppe: g,
    blick: [0.06, 0.5, 1],
    naehe: 0.94,
    regler: { name: 'Auslesen', wert: 0.62, stelle },
    hinweis:
      'Jeder Becher ist ein Bildpunkt, die Füllung sind Elektronen. Reihe für Reihe rücken sie nach vorn, dann einzeln zur Waage. Ein echter Sensor hat Millionen davon.',
  };
};

const raumstation: Exponatbau = () => {
  const g = new THREE.Group(),
    Y = 1.35,
    S = 0.05,
    w = lack('#e2e3de', 0.5),
    gr = lack('#b7bbb8', 0.5),
    zelle = stoff('mauer', {
      farbe: '#4a4468',
      farbe2: '#564f78',
      farbe3: '#b9924e',
      skala: 14,
      p: [0.5, 0.5, 0.05, 0],
    }),
    heiz = lack('#eef0ee', 0.6),
    b = new Bau();
  staender(b, 0, 0, Y - 0.1, 0.6);
  g.add(b.fertig());
  type Stueck = [number, string, (q: Bau) => void];
  // Alle Angaben in Metern: x quer (Gitterträger), z in Flugrichtung, y nach oben
  const rohrZ = (
      q: Bau,
      x: number,
      y: number,
      z0: number,
      z1: number,
      r: number,
      m: THREE.Material,
    ): void => {
      const l = Math.abs(z1 - z0) * S,
        z = ((z0 + z1) / 2) * S;
      q.nimm(zyl(r * S, r * S, l, 26, 0.012), m, [x * S, y * S, z], [90, 0, 0]);
      for (const k of [-0.32, 0, 0.32])
        q.nimm(ring(r * S * 1.01, 0.004, 26, 5), gr, [x * S, y * S, z + k * l]);
    },
    rohrX = (q: Bau, x0: number, x1: number, y: number, z: number, r: number, m: THREE.Material): void =>
      void q.nimm(
        zyl(r * S, r * S, Math.abs(x1 - x0) * S, 26, 0.012),
        m,
        [((x0 + x1) / 2) * S, y * S, z * S],
        [0, 0, 90],
      );
  const traeger = (q: Bau, x0: number, x1: number): void => {
    const l = (x1 - x0) * S,
      xm = ((x0 + x1) / 2) * S;
    for (const y of [-1, 1])
      for (const z of [-1, 1])
        q.nimm(kasten(l, 0.012, 0.012, 0.002), gr, [xm, 3.6 * S + y * 0.075, z * 0.075]);
    const n = Math.max(1, Math.round((x1 - x0) / 3));
    for (let i = 0; i <= n; i++) {
      const x = x0 * S + (i / n) * l;
      for (const z of [-1, 1]) {
        q.nimm(stab([x, 3.6 * S - 0.075, z * 0.075], [x, 3.6 * S + 0.075, z * 0.075], 0.005, 4), gr);
        if (i < n)
          q.nimm(
            stab([x, 3.6 * S - 0.075, z * 0.075], [x + l / n, 3.6 * S + 0.075, z * 0.075], 0.005, 4),
            gr,
          );
      }
    }
    q.nimm(kasten(l * 0.8, 0.09, 0.09, 0.008), w, [xm, 3.6 * S, 0]);
  };
  const fluegel = (q: Bau, x: number): void => {
    for (const s of [-1, 1]) {
      q.nimm(stab([x * S, 3.6 * S, 0], [x * S, 3.6 * S, s * 36 * S], 0.01, 6), gr);
      for (const k of [-1, 1])
        q.nimm(kasten(4.6 * S, 0.006, 32 * S, 0.001), zelle, [(x + k * 2.9) * S, 3.6 * S, s * 19.6 * S]);
    }
  };
  const kuehler = (q: Bau, x: number): void => {
    for (let i = 0; i < 3; i++)
      q.nimm(kasten(3 * S, 0.008, 21 * S, 0.001), heiz, [(x + (i - 1) * 3.3) * S, 1.6 * S, -15 * S]);
  };
  const TEILE: Stueck[] = [
    [
      1998,
      'Sarja und Unity werden verbunden',
      (q) => {
        rohrZ(q, 0, 0, -18, -6, 2.05, w);
        rohrZ(q, 0, 0, -5.4, 0, 2.2, gr);
        for (const s of [-1, 1]) q.nimm(kasten(9 * S, 0.006, 3.2 * S, 0.001), zelle, [s * 7 * S, 0, -11 * S]);
      },
    ],
    [
      2000,
      'Swesda bringt Betten und Bad, im November zieht jemand ein',
      (q) => {
        rohrZ(q, 0, 0, -31, -18.6, 2.0, w);
        for (const s of [-1, 1])
          q.nimm(kasten(12 * S, 0.006, 3 * S, 0.001), zelle, [s * 8.2 * S, 0, -27 * S]);
        q.nimm(zyl(1.1 * S, 1.3 * S, 7 * S, 20, 0.01), gr, [0, 0, -35 * S], [90, 0, 0]);
      },
    ],
    [
      2001,
      'Destiny, das erste Labor, dazu Schleuse und Greifarm',
      (q) => {
        rohrZ(q, 0, 0, 0.6, 9, 2.15, w);
        rohrX(q, 2.4, 8, 0, -2.4, 1.9, gr);
        q.nimm(
          rohr(
            [
              [-1.6, 4.2, 3],
              [-5, 8.5, 4],
              [-10.5, 9.8, 7],
              [-13, 6.4, 9],
            ].map(([x, y, z]): V3 => [x! * S, y! * S, z! * S]),
            0.016,
            { spannung: 0.1, seg: 8 },
          ),
          heiz,
        );
      },
    ],
    [
      2002,
      'Der Gitterträger beginnt in der Mitte',
      (q) => {
        traeger(q, -20, 20);
        kuehler(q, -11);
        kuehler(q, 11);
        q.nimm(kasten(0.12, 0.2, 0.12, 0.01), gr, [0, 2.6 * S, 0.12]);
      },
    ],
    [
      2006,
      'Links kommen vier Solarflügel dazu',
      (q) => {
        traeger(q, -40, -20);
        fluegel(q, -34);
      },
    ],
    [
      2007,
      'Rechts die nächsten vier, vorn der Knoten Harmony',
      (q) => {
        traeger(q, 20, 40);
        fluegel(q, 34);
        rohrZ(q, 0, 0, 9.6, 16.4, 2.2, gr);
      },
    ],
    [
      2008,
      'Europas Labor Columbus und Japans Kibo',
      (q) => {
        rohrX(q, 2.6, 9.4, 0, 13, 2.2, w);
        rohrX(q, -13.8, -2.6, 0, 13, 2.2, w);
        q.nimm(zyl(2.1 * S, 2.1 * S, 4 * S, 24, 0.012), w, [-9 * S, 4 * S, 13 * S]).nimm(
          kasten(5 * S, 1.6 * S, 5.6 * S, 0.01),
          gr,
          [-17 * S, -0.4 * S, 13 * S],
        );
      },
    ],
    [
      2009,
      'Mit den letzten Flügeln ist der Träger 109 Meter lang',
      (q) => {
        traeger(q, -54, -40);
        traeger(q, 40, 54);
        fluegel(q, -49);
        fluegel(q, 49);
      },
    ],
    [
      2010,
      'Tranquility und die Aussichtskuppel Cupola',
      (q) => {
        rohrX(q, -9.4, -2.4, 0, -2.4, 2.2, gr);
        q.nimm(
          dreh(
            [
              [1.0 * S, -1.5 * S],
              [1.5 * S, -0.7 * S],
              [1.5 * S, 0],
            ],
            7,
            { knick: 0 },
          ),
          stoff('glatt', { farbe: '#5f7f8c', rau: 0.1, metall: 0.4 }),
          [-6.5 * S, -2.1 * S, -2.4 * S],
        );
      },
    ],
    [
      2021,
      'Nauka, das bislang letzte große Labor',
      (q) => {
        q.nimm(zyl(2.1 * S, 2.1 * S, 12.5 * S, 26, 0.012), w, [0, -8.6 * S, -21 * S]);
        for (const s of [-1, 1])
          q.nimm(kasten(10 * S, 0.006, 3 * S, 0.001), zelle, [s * 7.4 * S, -9 * S, -21 * S]);
      },
    ],
  ];
  const ganz = new THREE.Group();
  ganz.position.y = Y;
  ganz.rotation.set(0.42, 0.5, 0.1);
  g.add(ganz);
  const stuecke = TEILE.map(([, , f]) => teil(ganz, f)),
    text = bildtext(g);
  const stelle = (s: number): void => {
    const k = Math.round(s * (TEILE.length - 1));
    stuecke.forEach((o, i) => {
      o.visible = i <= k;
    });
    text(`${TEILE[k]![0]}: ${TEILE[k]![1]}`);
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [0.1, 0.3, 1],
    naehe: 0.94,
    regler: { name: 'Aufbauen', wert: 1, stelle },
    hinweis:
      'Vereinfachtes Modell. Von Flügelspitze zu Flügelspitze misst die Station 109 Meter. Gezeigt sind die großen Abschnitte, nicht jeder der gut vierzig Montageflüge.',
  };
};

const raumsonde: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    vb = new Bau(),
    male = anzeige(g, 2.5, 1.7, 1000, [1.15, 1.3, -0.35], -9);
  voyagerForm(vb);
  const sonde = vb.fertig(),
    halter = new THREE.Group();
  sonde.scale.setScalar(0.36);
  sonde.rotation.set(0.95, 0, 0.35);
  halter.position.set(-1.55, 1.75, 0);
  halter.rotation.y = -0.95;
  halter.add(sonde);
  g.add(halter);
  staender(b, -1.55, 0, 1.62, 0.5);
  // Die goldene Schallplatte, daneben aufgestellt
  b.nimm(kasten(0.5, 0.06, 0.26, 0.01), holz('#3b3a3c', '#29282a'), [-0.55, 0.03, 0.95]);
  g.add(b.fertig());
  const platte = teil(
      g,
      (q) =>
        void q.nimm(
          zyl(0.42, 0.42, 0.02, 90),
          stoff('glatt', { farbe: '#d9b25a', rau: 0.25, metall: 0.65 }),
          [0, 0, 0],
          [90, 0, 0],
        ),
      [-0.55, 0.46, 0.93],
    ),
    rille = schirm(0.82, 0.82, 620, { durchsichtig: true });
  platte.rotation.x = -0.18;
  rille.mesh.position.z = 0.0125;
  platte.add(rille.mesh);
  rille.male((c, B) => {
    const m = B / 2;
    c.clearRect(0, 0, B, B);
    for (let i = 0; i < 46; i++) {
      c.strokeStyle = `rgba(88,58,16,${i % 9 === 0 ? 0.5 : 0.2})`;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(m, m, B * (0.2 + i * 0.0062), 0, 7);
      c.stroke();
    }
    c.fillStyle = 'rgba(238,214,150,.95)';
    c.beginPath();
    c.arc(m, m, B * 0.165, 0, 7);
    c.fill();
    c.fillStyle = '#4a3310';
    c.textAlign = 'center';
    schrift(c, B * 0.034, 600);
    c.fillText('THE SOUNDS', m, m - B * 0.075);
    c.fillText('OF EARTH', m, m - B * 0.035);
    schrift(c, B * 0.024, 500);
    c.fillText('PLANET EARTH', m, m + B * 0.095);
    c.beginPath();
    c.arc(m, m, B * 0.014, 0, 7);
    c.fillStyle = '#1b2025';
    c.fill();
  });
  // Vorbeiflug: Hyperbel im ruhenden Planeten, dann mit dem Planeten mitbewegt
  const U = 1.3,
    GM = 0.7,
    ein: P2 = [-0.75, 0.85],
    v = Math.hypot(...ein),
    rp = 0.35,
    B0 = rp * Math.sqrt(1 + (2 * GM) / (rp * v * v)),
    ex = ein[0] / v,
    ey = ein[1] / v,
    DT = 0.004,
    spur: { x: number; y: number; px: number; v: number; vx: number; vy: number }[] = [];
  {
    let x = -ex * 3.6 - ey * B0,
      y = -ey * 3.6 + ex * B0,
      vx = ein[0],
      vy = ein[1];
    const a = (X: number, Y: number): P2 => {
        const r = Math.hypot(X, Y) ** 3;
        return [(-GM * X) / r, (-GM * Y) / r];
      },
      T = 6.6;
    for (let t = 0; t < T; t += DT) {
      const [ax, ay] = a(x, y);
      vx += (ax * DT) / 2;
      vy += (ay * DT) / 2;
      x += vx * DT;
      y += vy * DT;
      const [cx, cy] = a(x, y);
      vx += (cx * DT) / 2;
      vy += (cy * DT) / 2;
      if (Math.round(t / DT) % 12 === 0) {
        const px = U * (t - T / 2);
        spur.push({ x: x + px, y, px, v: Math.hypot(vx + U, vy), vx: vx + U, vy });
      }
    }
  }
  const v0 = spur[0]!.v,
    text = bildtext(g);
  const stelle = (s: number): void => {
    const i = Math.round(s * (spur.length - 1)),
      q = spur[i]!;
    male((c, B, H) => {
      const M = B / 9.4,
        X = (x: number): number => B * 0.4 + (x - 0.2) * M,
        Y = (y: number): number => H * 0.56 - y * M;
      c.strokeStyle = 'rgba(42,34,25,.3)';
      c.lineWidth = 3;
      c.setLineDash([14, 12]);
      c.beginPath();
      c.moveTo(0, Y(0));
      c.lineTo(B, Y(0));
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = 'rgba(63,90,106,.3)';
      c.lineWidth = 5;
      c.beginPath();
      spur.forEach((p) => c.lineTo(X(p.x), Y(p.y)));
      c.stroke();
      c.strokeStyle = '#3f5a6a';
      c.lineWidth = 8;
      c.beginPath();
      spur.slice(0, i + 1).forEach((p) => c.lineTo(X(p.x), Y(p.y)));
      c.stroke();
      const r = 0.2 * M;
      c.save();
      c.beginPath();
      c.arc(X(q.px), Y(0), r, 0, 7);
      c.fillStyle = '#c9a27c';
      c.fill();
      c.clip();
      c.fillStyle = 'rgba(120,76,48,.55)';
      for (const k of [-0.62, -0.18, 0.3, 0.7]) c.fillRect(X(q.px) - r, Y(0) + k * r, r * 2, r * 0.18);
      c.restore();
      const pfeil = (x: number, y: number, dx: number, dy: number, f: string): void => {
        const w = Math.atan2(dy, dx),
          x1 = x + dx,
          y1 = y + dy;
        c.strokeStyle = c.fillStyle = f;
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x1, y1);
        c.stroke();
        c.beginPath();
        c.moveTo(x1 + Math.cos(w) * 20, y1 + Math.sin(w) * 20);
        c.lineTo(x1 + Math.cos(w + 2.4) * 16, y1 + Math.sin(w + 2.4) * 16);
        c.lineTo(x1 + Math.cos(w - 2.4) * 16, y1 + Math.sin(w - 2.4) * 16);
        c.closePath();
        c.fill();
      };
      pfeil(X(q.px), Y(0) + r * 1.5, U * M * 0.55, 0, '#8a6a42');
      pfeil(X(q.x), Y(q.y), q.vx * M * 0.55, -q.vy * M * 0.55, ROT);
      c.fillStyle = TINTE;
      c.beginPath();
      c.arc(X(q.x), Y(q.y), 11, 0, 7);
      c.fill();
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      schrift(c, H * 0.085, 700);
      c.fillText(`${zahl(q.v / v0, 1)}-faches Tempo`, B * 0.035, H * 0.09);
    });
    text(
      s < 0.35
        ? 'Die Sonde kommt an, der Planet zieht nach rechts'
        : s < 0.6
          ? 'Sie fällt dicht hinter ihm vorbei'
          : `Er hat sie mitgerissen: ${zahl(q.v / v0, 1)}-mal so schnell wie zuvor`,
    );
  };
  stelle(0.72);
  return {
    gruppe: g,
    blick: [0.03, 0.22, 1],
    naehe: 0.86,
    mitte: [0.3, -0.05, 0],
    regler: { name: 'Vorbeifliegen', wert: 0.72, stelle },
    hinweis:
      'Links Voyager mit der goldenen Schallplatte. Rechts ein berechneter Vorbeiflug, von der Sonne aus gesehen. Der rote Pfeil zeigt das Tempo der Sonde, der braune das des Planeten.',
  };
};

const gps: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    R = 1.12,
    Y = 1.42,
    C = new THREE.Vector3(0, Y, 0),
    kugelE = erdkugel(R, 10);
  kugelE.position.y = Y;
  kugelE.rotation.order = 'XYZ';
  g.add(kugelE);
  b.nimm(
    dreh(
      kurve(
        [
          [0.5, 0],
          [0.5, 0.06],
          [0.16, 0.14],
          [0.13, 0.24],
          [0.3, 0.36],
        ],
        30,
      ),
      50,
    ),
    holz('#3b3a3c', '#29282a'),
  ).nimm(ring(0.34, 0.03, 50, 10), messing(), [0, Y - R + 0.07, 0], [90, 0, 0]);
  g.add(b.fertig());
  const lonlat = (lo: number, la: number): THREE.Vector3 => {
      const p = new THREE.Vector3(
        Math.cos(la * GRAD) * Math.cos(lo * GRAD),
        Math.sin(la * GRAD),
        -Math.cos(la * GRAD) * Math.sin(lo * GRAD),
      );
      return p.applyEuler(kugelE.rotation);
    },
    P = lonlat(9, 49),
    SAT = [
      [-0.8, 0.55, 0.42],
      [0.85, 0.42, 0.46],
      [0.18, 1, 0.12],
      [-0.28, 0.72, 0.85],
    ].map((q) => new THREE.Vector3(...(q as V3)).normalize()),
    FARBE = ['#e0b04a', '#7fc0c4', '#e08a72', '#f2f4f2'],
    RS = 2.05,
    sb = new Bau();
  gpsForm(sb);
  const vorlage = sb.fertig(),
    sats = SAT.map((d) => {
      const o = vorlage.clone();
      o.scale.setScalar(0.075);
      o.position.copy(d).multiplyScalar(RS).add(C);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      g.add(o);
      return o;
    });
  const kreise = SAT.map((_, i) => {
      const f = new Faeden(
        90,
        0.011,
        new THREE.MeshStandardMaterial({
          color: FARBE[i]!,
          emissive: FARBE[i]!,
          emissiveIntensity: 0.25,
          roughness: 0.5,
        }),
      );
      f.netz.userData.unberuecksichtigt = true;
      g.add(f.netz);
      return f;
    }),
    strahl = SAT.map((_, i) => {
      const f = new Faeden(
        1,
        0.006,
        new THREE.MeshBasicMaterial({ color: FARBE[i]!, transparent: true, opacity: 0.55 }),
      );
      f.netz.userData.unberuecksichtigt = true;
      g.add(f.netz);
      return f;
    }),
    funk = SAT.map(
      (_, i) => new Schwarm(g, 5, 0.022, new THREE.MeshBasicMaterial({ color: FARBE[i]! }), [0, Y, 0]),
    );
  const du = new THREE.Mesh(new THREE.SphereGeometry(0.042, 24, 16), lack('#c43a24', 0.35)),
    text = bildtext(g);
  g.add(du);
  const ziel = P.clone().multiplyScalar(R).add(C);
  let n = 4;
  const laufe = (t: number): void =>
    funk.forEach((f, i) => {
      for (let k = 0; k < 5; k++) {
        const u = (t * 0.35 + k / 5) % 1,
          p = SAT[i]!.clone().multiplyScalar(RS).add(C).lerp(ziel, u);
        f.setze(k, i < n ? [p.x, p.y, p.z] : null);
      }
    });
  const stelle = (s: number): void => {
    n = 1 + Math.round(s * 3);
    // Solange die eigene Uhr falsch geht, sind alle Abstände um dasselbe Stück zu groß
    const fehler = n < 4 ? 0.055 : 0;
    SAT.forEach((d, i) => {
      const a = Math.acos(klemme(d.dot(P), -1, 1)) + fehler,
        u = new THREE.Vector3(0, 0, 1).cross(d).normalize(),
        w = d.clone().cross(u),
        p = (k: number): V3 => {
          const q = (k / 90) * 6.2832,
            x = d
              .clone()
              .multiplyScalar(Math.cos(a))
              .addScaledVector(u, Math.sin(a) * Math.cos(q))
              .addScaledVector(w, Math.sin(a) * Math.sin(q))
              .multiplyScalar(R * 1.006)
              .add(C);
          return [x.x, x.y, x.z];
        };
      for (let k = 0; k < 90; k++) {
        const da = i < n;
        kreise[i]!.setze(k, da ? p(k) : [0, Y, 0], da ? p(k + 1) : [0, Y, 0]);
      }
      const o = SAT[i]!.clone().multiplyScalar(RS).add(C);
      strahl[i]!.setze(0, [o.x, o.y, o.z], i < n ? [ziel.x, ziel.y, ziel.z] : [o.x, o.y, o.z]);
      sats[i]!.visible = i < n;
    });
    du.position.copy(ziel);
    du.visible = n === 4;
    text(
      [
        'Ein Satellit: Du stehst irgendwo auf diesem Kreis',
        'Zwei Satelliten: Nur zwei Kreuzungen bleiben übrig',
        'Drei Kreise verfehlen sich knapp: Deine Uhr geht falsch',
        'Der vierte verrät den Fehler, alle treffen sich',
      ][n - 1]!,
    );
    laufe(2);
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [0.02, 0.24, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Satelliten empfangen', wert: 1, stelle },
    hinweis:
      'Jeder Kreis verbindet alle Orte, die gleich weit von einem Satelliten entfernt sind. Die Satelliten schweben hier viel zu tief: In Wirklichkeit sind es gut drei Erdradien über dem Boden.',
  };
};
gps.vorher = holeLand;

const weltraumteleskop: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    Y = 1.2,
    gd = stoff('glatt', { farbe: '#e0b04a', rau: 0.12, metall: 0.6 }),
    rueck = guss('#2f3438'),
    st = lack('#3a4147', 0.5);
  staender(b, 0, -0.2, Y - 0.62, 0.6);
  g.add(b.fertig());
  const ganz = new THREE.Group();
  ganz.position.y = Y;
  g.add(ganz);
  // Achtzehn Sechsecke auf drei Tafeln, die äußeren klappen
  const A = 0.235,
    hex = (r: number): P2[] =>
      Array.from({ length: 6 }, (_, i): P2 => [
        r * Math.cos((i * Math.PI) / 3),
        r * Math.sin((i * Math.PI) / 3),
      ]),
    felder: P2[] = [];
  for (let q = -2; q <= 2; q++)
    for (let r = -2; r <= 2; r++)
      if (Math.abs(q + r) <= 2 && (q || r)) felder.push([1.5 * A * q, Math.sqrt(3) * A * (r + q / 2)]);
  const tafel = (q: Bau, f: P2[], x0: number): void => {
    for (const [x, y] of f)
      q.nimm(extr(hex(A * 0.97), 0.03, { fase: 0.004 }), gd, [
        x - x0,
        y,
        0.03 + 0.09 * (x * x + y * y) * 0.35,
      ]).nimm(extr(hex(A * 0.7), 0.04), rueck, [x - x0, y, -0.01]);
  };
  const KX = 1.5 * A * 1.5,
    mitte = teil(
      ganz,
      (q) => {
        tafel(
          q,
          felder.filter(([x]) => Math.abs(x) < KX),
          0,
        );
        q.nimm(kasten(1.0, 0.95, 0.08, 0.01), st, [0, 0, -0.07]).nimm(
          zyl(0.1, 0.14, 0.24, 30),
          schwarz(),
          [0, 0, 0.12],
          [90, 0, 0],
        );
      },
      [0, 0.55, 0],
    ),
    klappe = [-1, 1].map((s) => {
      const o = teil(
        mitte,
        (q) => {
          tafel(
            q,
            felder.filter(([x]) => x * s > KX),
            s * KX,
          );
          q.nimm(kasten(0.3, 0.75, 0.05, 0.008), st, [s * 0.18, 0, -0.05]);
        },
        [s * KX, 0, 0],
      );
      return { o, s };
    });
  // Dreibein mit dem Fangspiegel
  const ausleger = teil(mitte, (q) => {
    for (const [x, y] of [
      [0, 0.62],
      [-0.5, -0.42],
      [0.5, -0.42],
    ] as const)
      q.nimm(stab([x, y, 0.05], [x * 0.1, y * 0.1, 1.05], 0.013, 8), schwarz());
    q.nimm(zyl(0.09, 0.09, 0.04, 34), gd, [0, 0, 1.05], [90, 0, 0]).nimm(
      zyl(0.1, 0.1, 0.04, 34),
      schwarz(),
      [0, 0, 1.08],
      [90, 0, 0],
    );
  });
  teil(
    ganz,
    (q) =>
      void q
        .nimm(kasten(0.22, 0.42, 0.22, 0.01), st, [0, -0.17, -0.12])
        .nimm(
          kasten(0.62, 0.2, 0.62, 0.02),
          stoff('glatt', { farbe: '#c9a24a', rau: 0.4, metall: 0.5 }),
          [0, -0.52, 0],
        )
        .nimm(
          kasten(0.4, 0.015, 1.1, 0.002),
          stoff('raster', { farbe: '#33406a', farbe2: '#8f9ab8', skala: 10 }),
          [0, -0.6, -0.95],
          [16, 0, 0],
        ),
  );
  // Sonnenschild: fünf hauchdünne Lagen, rautenförmig
  const raute: P2[] = kurve2([
      [0, 1.75],
      [0.55, 1.35],
      [1.12, 0.35],
      [1.15, -0.1],
      [0.6, -1.25],
      [0, -1.6],
      [-0.6, -1.25],
      [-1.15, -0.1],
      [-1.12, 0.35],
      [-0.55, 1.35],
    ]),
    lagen = Array.from({ length: 5 }, (_, i) =>
      teil(
        ganz,
        (q) =>
          void q.nimm(
            extr(raute, 0.004),
            stoff('glatt', {
              farbe: ['#c79aa8', '#cdb0b8', '#d3c3c8', '#d6d0d2', '#dcdcde'][i]!,
              rau: 0.22,
              metall: 0.45,
              doppelseitig: true,
            }),
            [0, 0, 0],
            [90, 0, 0],
          ),
      ),
    );
  const text = bildtext(g);
  const stelle = (s: number): void => {
    const schirmA = weich(s / 0.3),
      quer = weich((s - 0.1) / 0.3),
      spann = weich((s - 0.4) / 0.2),
      bein = weich((s - 0.6) / 0.18),
      fl = weich((s - 0.78) / 0.22);
    lagen.forEach((o, i) => {
      o.scale.set((0.2 + 0.8 * quer) * (1 - 0.02 * i), 1, (0.34 + 0.66 * schirmA) * (1 - 0.02 * i));
      o.position.set(0, -0.4 + i * (0.008 + 0.042 * spann), 0);
    });
    ausleger.scale.setScalar(1);
    ausleger.rotation.x = -1.9 * (1 - bein);
    ausleger.position.set(0, 0.5 * (1 - bein), 0.1 * (1 - bein));
    ausleger.visible = s > 0.02;
    klappe.forEach(({ o, s: q }) => (o.rotation.y = q * 1.75 * (1 - fl)));
    text(
      s < 0.05
        ? 'Zusammengefaltet passt es in die Rakete'
        : s < 0.42
          ? 'Zuerst breitet sich der Sonnenschild aus'
          : s < 0.62
            ? 'Fünf hauchdünne Lagen werden gespannt'
            : s < 0.8
              ? 'Drei Arme tragen den zweiten Spiegel nach vorn'
              : s < 0.99
                ? 'Zuletzt klappen die Seiten des Spiegels auf'
                : 'Entfaltet: sechseinhalb Meter Gold, eiskalt',
    );
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [0.3, 0.26, 1],
    naehe: 1.12,
    regler: { name: 'Entfalten', wert: 1, stelle },
    hinweis:
      'Das Webb-Teleskop, vereinfacht. Der Schild ist so groß wie ein Tennisplatz und hält Sonne, Erde und Mond ab. In Wirklichkeit dauerte das Entfalten zwei Wochen.',
  };
};
/** Geschlossener Umriss mit leicht gerundeten Ecken */
function kurve2(p: P2[]): P2[] {
  return new THREE.CatmullRomCurve3(
    p.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'catmullrom',
    0.25,
  )
    .getPoints(60)
    .slice(0, -1)
    .map((v): P2 => [v.x, v.y]);
}

const wiederverwendbareRakete: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    X = -0.75,
    S = 0.042,
    V0 = 230,
    A = 17.6,
    HMAX = 2500,
    male = anzeige(g, 1.55, 1.75, 800, [1.45, 1.4, -0.4], -10),
    H = (m: number): number => 0.24 + (m / HMAX) * 1.75;
  // Schwimmende Plattform mit Zielkreis
  b.nimm(kasten(2.6, 0.18, 1.9, 0.03), guss('#3a4247'), [X, 0.09, 0]);
  for (const s of [-1, 1]) b.nimm(kasten(0.3, 0.16, 1.7, 0.02), guss('#4b545a'), [X + s * 1.16, 0.24, 0]);
  g.add(b.fertig());
  const ziel = schirm(1.7, 1.7, 700, { grund: '#454d52', rau: 0.9 });
  ziel.mesh.rotation.x = -Math.PI / 2;
  ziel.mesh.position.set(X, 0.187, 0);
  ziel.male((c, B) => {
    c.fillStyle = '#454d52';
    c.fillRect(0, 0, B, B);
    c.strokeStyle = '#d9a441';
    c.lineWidth = B * 0.022;
    c.beginPath();
    c.arc(B / 2, B / 2, B * 0.42, 0, 7);
    c.stroke();
    c.strokeStyle = '#e4e8e5';
    c.lineWidth = B * 0.016;
    c.beginPath();
    c.arc(B / 2, B / 2, B * 0.24, 0, 7);
    c.stroke();
    c.beginPath();
    c.moveTo(B * 0.4, B * 0.4);
    c.lineTo(B * 0.6, B * 0.6);
    c.moveTo(B * 0.6, B * 0.4);
    c.lineTo(B * 0.4, B * 0.6);
    c.stroke();
  });
  g.add(ziel.mesh);
  // Erste Stufe, 42 Meter hoch, unten rußig
  const rakete = new THREE.Group();
  g.add(rakete);
  const wl = lack('#e4e5e0', 0.45),
    russ = lack('#6d6a66', 0.7),
    sw = lack('#1f2224', 0.5);
  teil(rakete, (q) => {
    q.nimm(zyl(1.83 * S, 1.83 * S, 17 * S, 44), russ, [0, 10.5 * S, 0])
      .nimm(zyl(1.83 * S, 1.83 * S, 17 * S, 44), wl, [0, 27.5 * S, 0])
      .nimm(zyl(1.85 * S, 1.85 * S, 6 * S, 44), sw, [0, 39 * S, 0])
      .nimm(zyl(1.83 * S, 1.95 * S, 2 * S, 44), sw, [0, 1.2 * S, 0]);
    rundum(
      8,
      (w) =>
        void q.nimm(
          dreh(
            [
              [0.5 * S, -1.3 * S],
              [0.22 * S, 0.2 * S],
            ],
            16,
          ),
          guss('#5a5a58'),
          [1.15 * S * Math.cos(w * GRAD), 0.2 * S, 1.15 * S * Math.sin(w * GRAD)],
        ),
    );
    q.nimm(
      dreh(
        [
          [0.5 * S, -1.3 * S],
          [0.22 * S, 0.2 * S],
        ],
        16,
      ),
      guss('#5a5a58'),
      [0, 0.2 * S, 0],
    );
    rundum(4, (w) => {
      for (let i = 0; i < 3; i++)
        q.nimm(
          kasten(1.3 * S, 0.1 * S, 0.12 * S, 0.001),
          stahl(),
          [(1.9 + 0.75) * S * Math.cos(w * GRAD), 37.6 * S, (1.9 + 0.75) * S * Math.sin(w * GRAD)],
          [0, -w + (i - 1) * 24, 0],
        ).nimm(
          kasten(0.12 * S, 0.1 * S, 1.5 * S, 0.001),
          stahl(),
          [(2.2 + i * 0.5) * S * Math.cos(w * GRAD), 37.6 * S, (2.2 + i * 0.5) * S * Math.sin(w * GRAD)],
          [0, -w, 0],
        );
    });
  });
  const beine = [45, 135, 225, 315].map((w) => {
    const h = new THREE.Group();
    h.rotation.y = -w * GRAD;
    rakete.add(h);
    return teil(
      h,
      (q) =>
        void q
          .nimm(
            extr(
              [
                [-0.55 * S, 0],
                [0.55 * S, 0],
                [0.28 * S, 9.8 * S],
                [-0.28 * S, 9.8 * S],
              ],
              0.3 * S,
            ),
            sw,
            [0, 0, 0],
            [0, 90, 0],
          )
          .nimm(kasten(0.9 * S, 0.24 * S, 0.9 * S, 0.004), sw, [0, 9.8 * S, 0]),
      [1.85 * S, 1.4 * S, 0],
    );
  });
  const feuerM = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.92 }),
    feuer = new THREE.Mesh(
      dreh(
        kurve(
          [
            [0, -9 * S],
            [0.55 * S, -6 * S],
            [0.85 * S, -2.6 * S],
            [0.45 * S, -0.6 * S],
          ],
          30,
        ),
        26,
      ),
      feuerM,
    ),
    feuerA = new THREE.Mesh(
      dreh(
        kurve(
          [
            [0, -13 * S],
            [1.0 * S, -8 * S],
            [1.4 * S, -3 * S],
            [0.5 * S, -0.6 * S],
          ],
          30,
        ),
        26,
      ),
      new THREE.MeshBasicMaterial({ color: '#ff8a3a', transparent: true, opacity: 0.35, depthWrite: false }),
    ),
    licht = new THREE.PointLight('#ffb060', 0, 2.4, 2);
  feuer.userData.unberuecksichtigt = feuerA.userData.unberuecksichtigt = true;
  licht.position.y = -5 * S;
  rakete.add(feuer, feuerA, licht);
  const rauch = new Schwarm(
      g,
      34,
      0.1,
      new THREE.MeshStandardMaterial({
        color: '#cfd0cc',
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        roughness: 1,
      }),
      [X, 0.2, 0],
    ),
    text = bildtext(g);
  let hi = 1500;
  const bahn = (t: number): { h: number; v: number; brennt: boolean; ende: boolean; schlag: number } => {
    const t0 = (HMAX - hi) / V0;
    if (t < t0) return { h: HMAX - V0 * t, v: V0, brennt: false, ende: false, schlag: 0 };
    const dt = t - t0,
      tEnde =
        (2 * V0 * V0) / (2 * A) > 2 * hi ? (V0 - Math.sqrt(Math.max(0, V0 * V0 - 2 * A * hi))) / A : Infinity;
    if (dt >= tEnde) {
      const v = Math.sqrt(Math.max(0, V0 * V0 - 2 * A * hi));
      return { h: 0, v: 0, brennt: false, ende: true, schlag: v };
    }
    const v = V0 - A * dt,
      h = hi - V0 * dt + 0.5 * A * dt * dt;
    if (Math.abs(hi - (V0 * V0) / (2 * A)) < 26 && v <= 2)
      return { h: 0, v: 0, brennt: false, ende: true, schlag: 0 };
    return { h, v, brennt: true, ende: false, schlag: 0 };
  };
  const rest = (): number => hi - (V0 * V0) / (2 * A);
  let zuletzt = '';
  const laufe = (tt: number): void => {
    const t = (((tt % 6.4) + 6.4) % 6.4) * 5,
      q = bahn(t),
      h = klemme(q.h, 0, HMAX),
      kaputt = q.ende && q.schlag > 25;
    rakete.position.set(X, H(h) + 0.02 + (q.ende ? 0 : 0.0) + 1.45 * S, 0);
    rakete.rotation.z = kaputt ? 0.9 * weich((t - 3) / 8) : 0;
    if (kaputt) rakete.position.y -= 0.02;
    const bein = weich((260 - h) / 220) * (q.v > -1 ? 1 : 1);
    beine.forEach((o) => (o.rotation.z = -(0.02 + 2.02 * bein)));
    const f = q.brennt ? 0.9 + 0.1 * Math.sin(tt * 47) : 0;
    feuer.visible = feuerA.visible = q.brennt;
    feuer.scale.set(1, f, 1);
    feuerA.scale.set(1, f, 1);
    licht.intensity = q.brennt ? 1.6 : 0;
    for (let i = 0; i < 34; i++) {
      const nah = q.brennt && h < 320,
        u = (tt * 0.8 + i / 34) % 1,
        a = i * 2.4;
      rauch.setze(
        i,
        nah || kaputt
          ? [
              X + (0.15 + u * 0.85) * Math.cos(a),
              0.24 + u * (kaputt ? 0.7 : 0.18),
              (0.15 + u * 0.7) * Math.sin(a),
            ]
          : null,
        0.5 + u * 1.1,
      );
    }
    const n = `${hi}|${Math.round(t * 6)}`;
    if (n === zuletzt) return;
    zuletzt = n;
    male((c, B, HH) => {
      const XV = (v: number): number => B * (0.2 + 0.68 * (v / 250)),
        YH = (m: number): number => HH * (0.86 - 0.76 * (m / HMAX));
      c.strokeStyle = 'rgba(42,34,25,.5)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(XV(0), YH(HMAX));
      c.lineTo(XV(0), YH(0));
      c.lineTo(XV(250), YH(0));
      c.stroke();
      c.fillStyle = '#6a5a42';
      c.textBaseline = 'middle';
      schrift(c, HH * 0.048, 600);
      c.textAlign = 'right';
      for (const m of [0, 1000, 2000]) c.fillText(m ? `${m / 1000} km` : '0', XV(0) - B * 0.02, YH(m));
      c.textAlign = 'center';
      for (const v of [100, 200]) c.fillText(`${v} m/s`, XV(v), HH * 0.915);
      c.fillStyle = TINTE;
      schrift(c, HH * 0.05, 600);
      c.textAlign = 'left';
      c.fillText('Höhe', XV(0) + B * 0.03, HH * 0.075);
      c.textAlign = 'right';
      c.fillText('Tempo', B * 0.95, HH * 0.965);
      c.strokeStyle = 'rgba(168,50,31,.6)';
      c.lineWidth = 7;
      c.beginPath();
      for (let k = 0; k <= 32 * 6; k++) {
        const p = bahn(k / 6);
        if (p.h > HMAX) break;
        c.lineTo(XV(Math.abs(p.ende ? p.schlag : p.v)), YH(p.h));
        if (p.ende || p.v < 0) break;
      }
      c.stroke();
      c.strokeStyle = '#3f7a5c';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(XV(0), YH(0), B * 0.035, 0, 7);
      c.stroke();
      c.fillStyle = ROT;
      c.beginPath();
      c.arc(XV(Math.abs(q.ende ? q.schlag : q.v)), YH(h), B * 0.022, 0, 7);
      c.fill();
    });
  };
  const stelle = (s: number): void => {
    hi = Math.round((900 + 1200 * s) / 10) * 10;
    const r = rest();
    text(
      Math.abs(r) < 26
        ? 'Genau richtig: Höhe und Tempo werden zugleich null'
        : r > 0
          ? `Zu früh: ${Math.round(r / 10) * 10} Meter über dem Deck steht sie still und steigt`
          : `Zu spät: Sie schlägt mit ${Math.round(Math.sqrt(-r * 2 * A))} Metern pro Sekunde auf`,
    );
    zuletzt = '';
    laufe(2.9);
  };
  stelle(0.5);
  return {
    gruppe: g,
    blick: [0.05, 0.22, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Höhe der Zündung', wert: 0.5, stelle },
    hinweis:
      'Gerechnet mit fester Bremskraft und fünffacher Geschwindigkeit. Höhe und Rakete sind nicht im selben Maßstab. Drosseln lässt sich das Triebwerk nur begrenzt, deshalb zählt der Augenblick der Zündung.',
  };
};

const exponate: Record<string, Exponatbau> = {
  satellit,
  klimaforschung,
  raumflug,
  mondlandung,
  ccd,
  raumstation,
  raumsonde,
  gps,
  weltraumteleskop,
  'wiederverwendbare-rakete': wiederverwendbareRakete,
};
export default exponate;
