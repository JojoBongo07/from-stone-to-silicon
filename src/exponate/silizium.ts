import * as THREE from 'three';
import { viele, zahl } from '../core/time.ts';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { figur } from '../three/figuren.ts';
import {
  Bau,
  GRAD,
  dreh,
  extr,
  kasten,
  kreis,
  kugel,
  kurve,
  ring,
  rohr,
  rundeck,
  rundum,
  unruhe,
  zahnrad,
  zyl,
  type P2,
  type V3,
} from '../three/kit.ts';
import { stab } from '../three/landschaft.ts';
import { stoff } from '../three/stoff.ts';
import { mast } from '../reise/szenen/raumfahrzeuge.ts';
import { PH, telefonSchichten } from '../reise/szenen/telefon.ts';
import { BEISPIELE, LERNSTAENDE } from './daten/faustkeilnetz.ts';
import { SOLAR } from './daten/solarpreise.ts';
import type { Exponatbau } from './index.ts';
import { alu, guss, holz, kupfer, lack, messing, stahl } from './stoffe.ts';
import {
  Faeden,
  Schwarm,
  anzeige,
  bildnetz,
  bildtext,
  linie,
  schirm,
  schrift,
  teil,
  weich,
} from './teile.ts';

const gold = (): THREE.Material =>
  stoff('metall', { farbe: '#d9b25a', farbe2: '#a8823a', p: [0.1, 0, 0, 0], rau: 0.28, metall: 0.75 });
const dunkelholz = (): THREE.Material => holz('#3b3a3c', '#29282a');
const TINTE = '#2a2219',
  ROT = '#a8321f',
  BLAU = '#3f5a6a',
  PAPIER = '#efe8d6';
const leuchte = (f: string, e = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: e, roughness: 0.4 });

const smartphone: Exponatbau = () => {
  const g = new THREE.Group(),
    S = 0.5,
    Y = 1.62,
    W = -0.72,
    T = new THREE.Group(),
    lagen = telefonSchichten(),
    st = messing();
  T.position.set(0, Y, 0);
  T.scale.setScalar(S);
  T.rotation.y = W;
  g.add(T);
  for (const l of lagen) T.add(l.o);
  teil(
    g,
    (q) =>
      void q
        .nimm(kasten(0.95, 0.1, 4.9, 0.02), dunkelholz(), [0, 0.05, 0], [0, W / GRAD, 0])
        .nimm(kasten(0.05, 0.02, 4.7, 0.004), st, [0, 0.105, 0], [0, W / GRAD, 0]),
  );
  const schilder = lagen.map((l) => {
      const k = teil(
          l.o,
          (q) => void q.nimm(stab([0, -PH / 2 + 0.04, 0], [0, -Y / S + 0.22, 0], 0.03, 10), st),
        ),
        f = schirm(2.5, 0.42, 520, { durchsichtig: true });
      void k;
      f.mesh.position.set(0, PH / 2 + 0.42, 0);
      f.mesh.rotation.y = -W * 0.86;
      l.o.add(f.mesh);
      f.mesh.userData.unberuecksichtigt = true;
      f.male((c, B, H) => {
        c.clearRect(0, 0, B, H);
        c.fillStyle = '#e4e8e5';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.62, 600);
        c.fillText(l.name, B / 2, H / 2, B);
      });
      return f.mesh;
    }),
    text = bildtext(g);
  const stelle = (s: number): void => {
    const k = weich(s);
    lagen.forEach((l) => (l.o.position.z = l.z * 0.09 + (l.z - 1) * k * 2.05));
    schilder.forEach((m, i) => {
      m.visible = k > 0.55;
      m.position.y = PH / 2 + (i % 2 ? 0.86 : 0.36);
    });
    text(
      k < 0.06
        ? 'Keine zweihundert Gramm schwer'
        : k < 0.95
          ? 'Schicht um Schicht'
          : 'Kein Teil war neu, nur die Zusammenstellung',
    );
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [0.02, 0.2, 1],
    regler: { name: 'Auseinanderziehen', wert: 1, stelle },
    hinweis:
      'Ein vereinfachtes Gerät. In der Werkstatt kannst du es selbst zerlegen und die Herkunft jedes Teils verfolgen.',
  };
};

const mobileMoney: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    gruen = lack('#4f7d56', 0.6),
    blech = stoff('glatt', { farbe: '#9aa3a2', rau: 0.45, metall: 0.4 }),
    brett = holz('#8a6a48', '#6a4c30');
  b.nimm(kasten(5.0, 0.08, 2.3, 0.015), stoff('erde', { farbe: '#9a6a48', farbe2: '#84583a' }), [0, 0.04, 0]);
  const HAUT = ['#6b4630', '#7a5238', '#5e3d2a', '#74492f'];
  const kiosk = (x: number, t: string): void => {
    for (const s of [-1, 1]) b.nimm(kasten(0.05, 1.3, 0.7, 0.006), gruen, [x + s * 0.55, 0.73, -0.55]);
    b.nimm(kasten(1.15, 1.3, 0.05, 0.006), gruen, [x, 0.73, -0.9])
      .nimm(kasten(1.15, 0.52, 0.05, 0.006), gruen, [x, 0.34, -0.2])
      .nimm(kasten(1.25, 0.04, 0.24, 0.006), brett, [x, 0.62, -0.16])
      .nimm(kasten(1.4, 0.035, 1.05, 0.004), blech, [x, 1.42, -0.45], [9, 0, 0]);
    const s = schirm(1.1, 0.2, 520, { grund: '#efe8d6', rau: 0.8 });
    s.mesh.position.set(x, 1.5, 0.078);
    g.add(s.mesh);
    b.nimm(kasten(1.15, 0.24, 0.03, 0.004), gruen, [x, 1.5, 0.06]);
    s.male((c, B, H) => {
      c.fillStyle = '#4f7d56';
      c.fillRect(0, 0, B, H);
      c.fillStyle = '#f2f4f2';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.62, 700);
      c.fillText(t, B / 2, H * 0.54, B * 0.92);
    });
    figur(b, [x + 0.1, 0.1, -0.55], x < 0 ? 8 : -8, {
      groesse: 1.02,
      farbe: HAUT[x < 0 ? 0 : 1]!,
      gewand: 'kittel',
      gewandfarbe: x < 0 ? '#c9a24a' : '#8a4f6a',
      haar: 'kurz',
      haarfarbe: '#1d1613',
      haltung: 'arbeiten',
    });
  };
  kiosk(-1.75, 'Einzahlen');
  kiosk(1.75, 'Auszahlen');
  b.nimm(mast(1.9, 0.2, 0.05, 8, 0.012), lack('#c9ccc6', 0.5), [0, 0.08, -0.75]);
  for (const a of [0, 120, 240])
    b.nimm(
      kasten(0.05, 0.3, 0.1, 0.006),
      lack('#e4e5e0', 0.4),
      [0.09 * Math.cos(a * GRAD), 1.95, -0.75 + 0.09 * Math.sin(a * GRAD)],
      [0, -a, 0],
    );
  g.add(b.fertig());
  // Zwei einfache Tastentelefone, stark vergrößert
  const telefon = (x: number): ((z: string[], an: boolean) => void) => {
      const o = new THREE.Group(),
        f = schirm(0.4, 0.3, 360, { leuchtet: 0.3, rau: 0.3 }),
        t = schirm(0.4, 0.46, 320, { grund: '#2f3a44' });
      o.position.set(x, 0.72, 0.62);
      o.rotation.set(-0.2, -x * 0.12, 0);
      g.add(o);
      teil(
        o,
        (q) =>
          void q
            .nimm(extr(rundeck(0.54, 1.18, 0.12), 0.13, { fase: 0.02 }), lack('#2f3a44', 0.45))
            .nimm(kasten(0.6, 0.08, 0.3, 0.01), dunkelholz(), [0, -0.6, 0]),
      );
      f.mesh.position.set(0, 0.27, 0.0665);
      t.mesh.position.set(0, -0.22, 0.0665);
      o.add(f.mesh, t.mesh);
      t.male((c, B, H) => {
        c.fillStyle = '#2f3a44';
        c.fillRect(0, 0, B, H);
        '123456789*0#'.split('').forEach((z, i) => {
          const X = B * (0.18 + (i % 3) * 0.32),
            YY = H * (0.13 + Math.floor(i / 3) * 0.245);
          c.fillStyle = '#cfd4d3';
          c.beginPath();
          c.ellipse(X, YY, B * 0.125, H * 0.085, 0, 0, 7);
          c.fill();
          c.fillStyle = '#1b2025';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          schrift(c, H * 0.12, 700);
          c.fillText(z, X, YY + H * 0.008);
        });
      });
      return (z, an) =>
        f.male((c, B, H) => {
          c.fillStyle = an ? '#b8cf9a' : '#8a9a78';
          c.fillRect(0, 0, B, H);
          c.fillStyle = '#1f2a18';
          c.textBaseline = 'middle';
          z.forEach((q, i) => {
            schrift(c, H * (i ? 0.25 : 0.17), i ? 700 : 600);
            c.textAlign = 'center';
            c.fillText(q, B / 2, H * (0.2 + i * 0.29), B * 0.94);
          });
        });
    },
    A = telefon(-0.72),
    B2 = telefon(0.72);
  // Zehn Scheine
  const scheine = Array.from({ length: 10 }, (_, i) =>
      teil(
        g,
        (q) =>
          void q
            .nimm(kasten(0.36, 0.012, 0.18, 0.002), lack(i % 2 ? '#b0805c' : '#a87450', 0.7))
            .nimm(kasten(0.1, 0.0135, 0.1, 0.002), lack('#d9c09a', 0.7), [0.07, 0, 0]),
      ),
    ),
    punkte = new Schwarm(g, 14, 0.034, leuchte('#f0d890', 0.35), [0, 1, -0.7]),
    text = bildtext(g);
  const BOGEN = new THREE.CatmullRomCurve3(
    [
      [-0.72, 1.4, 0.55],
      [-0.4, 1.95, 0],
      [0, 2.1, -0.7],
      [0.4, 1.95, 0],
      [0.72, 1.4, 0.55],
    ].map((p) => new THREE.Vector3(...(p as V3))),
  );
  let k = 2;
  const laufe = (t: number): void => {
    for (let i = 0; i < 14; i++) {
      const u = (t * 0.28 + i / 28) % 1,
        p = BOGEN.getPointAt(u);
      punkte.setze(i, k === 2 ? [p.x, p.y, p.z] : null, 0.6 + 0.4 * Math.sin(u * Math.PI));
    }
  };
  const stelle = (s: number): void => {
    k = Math.round(s * 4);
    scheine.forEach((o, i) => {
      const raus = k === 4 && i < 6;
      o.position.set(
        (raus ? 1.75 : -1.75) - 0.12 + (i % 2) * 0.03,
        k === 0 ? 0.65 + i * 0.013 : raus ? 0.65 + i * 0.013 : 0.42 + i * 0.013,
        k === 0 || raus ? -0.12 : -0.42,
      );
      o.rotation.y = (((i * 7) % 5) - 2) * 0.06;
    });
    A(
      k === 0
        ? ['Guthaben', '0']
        : k === 1
          ? ['Guthaben', '1000']
          : k === 2
            ? ['Sende 600', 'PIN ••••']
            : ['Guthaben', '400'],
      k > 0,
    );
    B2(k < 3 ? ['Guthaben', '0'] : k === 3 ? ['Du hast erhalten', '600'] : ['Guthaben', '0'], k >= 3);
    text(
      [
        'Bargeld wird am Kiosk eingezahlt',
        'Der Betrag steht im Telefon',
        'Eine Nachricht mit Geheimzahl schickt 600 los',
        'Im Heimatdorf piept das andere Telefon',
        'Der nächste Kiosk zahlt die Scheine aus',
      ][k]!,
    );
    laufe(2.4);
  };
  stelle(0.5);
  return {
    gruppe: g,
    blick: [0, 0.32, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Geld verschicken', wert: 0.5, stelle },
    hinweis:
      'Beträge in Kenia-Schilling, ohne Gebühren. Das Telefon überträgt nur die Zusage. Das eingezahlte Geld bleibt auf einem Treuhandkonto.',
  };
};

const gpu: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    BX = 48,
    BY = 36,
    NP = BX * BY,
    sil = stoff('glatt', { farbe: '#3a444c', rau: 0.3, metall: 0.4 }),
    PL = 1.5,
    XA = [-1.25, 1.25];
  b.nimm(kasten(5.0, 0.1, 2.5, 0.02), dunkelholz(), [0, 0.05, 0]);
  for (const x of XA)
    b.nimm(kasten(PL + 0.16, 0.06, PL * 0.8 + 0.16, 0.01), lack('#3d6a4a', 0.5), [x, 0.13, 0.42]).nimm(
      kasten(PL, 0.05, PL * 0.8, 0.006),
      sil,
      [x, 0.18, 0.42],
    );
  // Links vier große Kerne mit Vorhersage, Speicher und Rechenwerk, rechts 256 kleine
  for (let i = 0; i < 4; i++) {
    const x = XA[0]! + (i % 2 ? 1 : -1) * 0.35,
      z = 0.42 + (i < 2 ? -1 : 1) * 0.28;
    for (const [dx, dz, w, t] of [
      [-0.18, -0.1, 0.24, 0.22],
      [0.13, -0.14, 0.3, 0.14],
      [-0.18, 0.15, 0.24, 0.16],
    ] as const)
      b.nimm(kasten(w, 0.05, t, 0.006), lack('#6b7a83', 0.4), [x + dx, 0.22, z + dz]);
  }
  g.add(b.fertig());
  const kern = (n: number, w: number, t: number, ort: (i: number) => P2): THREE.InstancedMesh => {
    const m = new THREE.InstancedMesh(
        kasten(w, 0.05, t, 0.004),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }),
        n,
      ),
      o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const [x, z] = ort(i);
      o.position.set(x, 0.22, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const cpu = kern(4, 0.28, 0.24, (i) => [
      XA[0]! + (i % 2 ? 1 : -1) * 0.35 + 0.14,
      0.42 + (i < 2 ? -1 : 1) * 0.28 + 0.1,
    ]),
    viele = kern(256, 0.068, 0.054, (i) => [
      XA[1]! - 0.68 + (i % 16) * 0.0907,
      0.42 - 0.525 + Math.floor(i / 16) * 0.07,
    ]);
  // Jeder Bildpunkt braucht dieselbe Rechnung: Trifft der Sehstrahl die Kugel oder den Boden?
  const bild = Array.from({ length: NP }, (_, i): string => {
    const x = (((i % BX) + 0.5) / BX) * 2 - 1,
      y = (1 - ((Math.floor(i / BX) + 0.5) / BY) * 2) * 0.75,
      d = new THREE.Vector3(x, y - 0.3, -1.75).normalize(),
      o = new THREE.Vector3(0, 0.85, 3.6),
      K = new THREE.Vector3(0, 0.06, 0),
      oc = o.clone().sub(K),
      hb = oc.dot(d),
      disk = hb * hb - oc.lengthSq() + 0.72,
      L = new THREE.Vector3(-0.6, 0.8, 0.5).normalize();
    const boden = (p: THREE.Vector3): number => {
      const v = p.clone().sub(K),
        h = v.dot(L),
        sch = h * h - v.lengthSq() + 0.72 > 0 && h < 0 ? 0.35 : 1;
      return ((Math.floor(p.x * 1.6) + Math.floor(p.z * 1.6)) & 1 ? 0.86 : 0.34) * sch;
    };
    let r = 0.1,
      gr = 0.13,
      bl = 0.17;
    if (disk > 0) {
      const p = o.clone().addScaledVector(d, -hb - Math.sqrt(disk)),
        n = p.clone().sub(K).normalize(),
        h = Math.max(0, n.dot(L)),
        sp = Math.max(0, d.clone().reflect(n).dot(L)) ** 30,
        ref = d.clone().reflect(n),
        u = ref.y < -0.02 ? boden(p.clone().addScaledVector(ref, (-0.8 - p.y) / ref.y)) * 0.25 : 0.06;
      r = 0.14 + 0.7 * h + sp + u;
      gr = 0.1 + 0.42 * h + sp + u;
      bl = 0.08 + 0.16 * h + sp + u;
    } else if (d.y < -0.01) {
      const q = o.clone().addScaledVector(d, (-0.8 - o.y) / d.y),
        f = Math.exp(-0.09 * Math.max(0, 2 - q.z)),
        a = boden(q) * f;
      r = a * 0.95 + 0.1 * (1 - f);
      gr = a + 0.13 * (1 - f);
      bl = a * 0.98 + 0.17 * (1 - f);
    }
    return `rgb(${[r, gr, bl].map((v) => Math.round(255 * klemme(v, 0, 1) ** 0.75)).join(',')})`;
  });
  const schirme = XA.map((x) => anzeige(g, 1.72, 1.29, 960, [x, 1.28, -0.75], 0, '#15191b')),
    text = bildtext(g),
    DAUER = Math.ceil(NP / 256);
  const farbe = new THREE.Color(),
    male = (f: (typeof schirme)[number], fertig: number, neu: number): void =>
      f((c, B, H) => {
        const w = B / BX,
          h = H / BY;
        c.fillStyle = '#15191b';
        c.fillRect(0, 0, B, H);
        for (let i = 0; i < Math.min(NP, fertig); i++) {
          c.fillStyle = i >= fertig - neu && fertig < NP ? '#ffe39a' : bild[i]!;
          c.fillRect((i % BX) * w, Math.floor(i / BX) * h, w + 0.6, h + 0.6);
        }
      });
  const stelle = (s: number): void => {
    const t = Math.round(s * DAUER),
      l = Math.min(NP, t * 12),
      r = Math.min(NP, t * 256);
    male(schirme[0]!, l, 12);
    male(schirme[1]!, r, 256);
    for (let i = 0; i < 4; i++) cpu.setColorAt(i, farbe.set(t > 0 ? '#f0c85a' : '#8a969c'));
    for (let i = 0; i < 256; i++)
      viele.setColorAt(i, farbe.set(t > 0 && (r < NP || t === DAUER) ? '#f0c85a' : '#8a969c'));
    cpu.instanceColor!.needsUpdate = viele.instanceColor!.needsUpdate = true;
    text(
      t === 0
        ? 'Links vier kluge Rechenwerke, rechts 256 einfache'
        : t < DAUER
          ? `Takt ${t}: links ${l} Bildpunkte, rechts ${r}`
          : `Takt ${t}: Rechts ist fertig, links bräuchte ${Math.ceil(NP / 12)} Takte`,
    );
  };
  stelle(5 / 7);
  return {
    gruppe: g,
    blick: [0, 0.62, 1],
    regler: { name: 'Takte', wert: 5 / 7, stelle },
    hinweis:
      'Ein kluger Kern ist hier dreimal so schnell wie ein einfacher. Trotzdem gewinnt die Menge, weil jeder Bildpunkt für sich berechnet werden kann. Echte Grafikchips haben Tausende Rechenwerke.',
  };
};

/** Rotorblatt entlang +y: an der Wurzel rund, außen ein flaches, verdrehtes Profil */
const rotorblatt = (L: number): THREE.BufferGeometry =>
  bildnetz(
    (u, v) => {
      const a = u * Math.PI * 2,
        rund = 1 - weich(v / 0.16),
        sehne = (0.075 + 0.16 * weich(v / 0.2) * (1 - v) ** 0.7) * (1 - 0.35 * rund),
        d = 0.13 + (1 - 0.13) * rund,
        w = 0.42 * (1 - v) ** 1.6,
        x = Math.cos(a) * sehne * 0.5 + sehne * 0.12 * (1 - rund),
        y = Math.sin(a) * sehne * 0.5 * d * (1 + 0.75 * Math.cos(a) * (1 - rund)),
        ende = v > 0.985 ? 0.2 : 1;
      return [(y * Math.cos(w) - x * Math.sin(w)) * ende, v * L, (x * Math.cos(w) + y * Math.sin(w)) * ende];
    },
    26,
    46,
  );

const windrad: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    Y = 2.05,
    w = lack('#e8eae6', 0.4),
    st = stahl(),
    gu = guss('#5b6468'),
    NX = -0.55;
  b.nimm(zyl(1.0, 1.05, 0.08, 60), dunkelholz(), [0.1, 0.04, 0]).nimm(
    dreh(
      [
        [0.17, 0.08],
        [0.105, Y - 0.3],
      ],
      44,
    ),
    w,
    [0.1, 0, 0],
  );
  // Gondel, zur Betrachterseite hin offen
  b.nimm(kasten(1.75, 0.05, 0.62, 0.01), w, [0.28, Y - 0.28, 0])
    .nimm(kasten(1.75, 0.6, 0.03, 0.01), w, [0.28, Y + 0.02, -0.3])
    .nimm(kasten(1.75, 0.03, 0.34, 0.01), w, [0.28, Y + 0.32, -0.15])
    .nimm(kasten(0.03, 0.6, 0.62, 0.01), w, [1.15, Y + 0.02, 0]);
  // Lager, Getriebe, Bremse, Generator
  for (const x of [-0.42, -0.24]) b.nimm(kasten(0.09, 0.34, 0.3, 0.02), gu, [x, Y - 0.1, 0]);
  b.nimm(zyl(0.225, 0.225, 0.3, 50), gu, [0.08, Y, 0], [0, 0, 90])
    .nimm(kasten(0.26, 0.2, 0.34, 0.01), gu, [0.08, Y - 0.17, 0])
    .nimm(kasten(0.55, 0.12, 0.4, 0.01), gu, [0.78, Y - 0.22, 0]);
  for (const s of [0, 1, 2, 3, 4, 5, 6])
    b.nimm(ring(0.17, 0.022, 44, 10), kupfer(), [0.6 + s * 0.055, Y, 0], [0, 90, 0]);
  b.nimm(zyl(0.205, 0.205, 0.06, 44), alu(), [0.53, Y, 0], [0, 0, 90]).nimm(
    zyl(0.205, 0.205, 0.06, 44),
    alu(),
    [1.0, Y, 0],
    [0, 0, 90],
  );
  b.nimm(stab([1.05, Y + 0.32, -0.18], [1.05, Y + 0.6, -0.18], 0.01, 8), st).nimm(
    kasten(0.16, 0.05, 0.01, 0.002),
    lack(ROT, 0.5),
    [1.12, Y + 0.58, -0.18],
  );
  g.add(b.fertig());
  const langsam = teil(
      g,
      (q) => {
        q.nimm(stab([-0.25, 0, 0], [0.62, 0, 0], 0.065, 24), st).nimm(
          extr(zahnrad(38, 0.2, 0.024), 0.06),
          messing(),
          [0.72, 0, 0],
          [0, 90, 0],
        );
      },
      [NX - 0.02, Y, 0],
    ),
    schnell = teil(
      g,
      (q) => {
        q.nimm(stab([0, 0, 0], [0.75, 0, 0], 0.03, 16), st)
          .nimm(zyl(0.12, 0.12, 0.02, 40), st, [0.14, 0, 0], [0, 0, 90])
          .nimm(zyl(0.1, 0.1, 0.36, 30), lack('#3f5a6a', 0.4), [0.53, 0, 0], [0, 0, 90]);
        for (let i = 0; i < 4; i++)
          q.nimm(
            kasten(0.37, 0.03, 0.05, 0.004),
            kupfer(),
            [0.53, 0.1 * Math.cos(i * 1.571), 0.1 * Math.sin(i * 1.571)],
            [i * 90, 0, 0],
          );
      },
      [0.24, Y, 0],
    );
  const rotor = teil(
      g,
      (q) => {
        q.nimm(
          dreh(
            kurve(
              [
                [0, 0.26],
                [0.1, 0.23],
                [0.17, 0.1],
                [0.17, -0.06],
                [0.0, -0.08],
              ],
              30,
            ).reverse(),
            40,
          ),
          w,
          [0, 0, 0],
          [0, 0, 90],
        );
      },
      [NX - 0.22, Y, 0],
    ),
    form = rotorblatt(1.42),
    blaetter = [0, 120, 240].map((a) => {
      const h = new THREE.Group(),
        m = new THREE.Mesh(form, w);
      h.rotation.x = a * GRAD;
      m.position.y = 0.13;
      m.castShadow = true;
      h.add(m);
      rotor.add(h);
      return m;
    });
  const wind = new Schwarm(
      g,
      64,
      0.02,
      new THREE.MeshBasicMaterial({ color: '#cfe0e6', transparent: true, opacity: 0.6 }),
      [0, Y, 0],
    ),
    z = zufall(4),
    zug = Array.from({ length: 64 }, () => ({ r: 1.45 * Math.sqrt(z()), a: z() * 6.283, u: z() })),
    male = anzeige(g, 1.85, 1.35, 960, [2.75, 1.3, 0.1], -16),
    text = bildtext(g);
  // Beispielanlage: 112 Meter Rotor, 3 Megawatt, Wirkungsgrad 0,44
  const F = Math.PI * 56 * 56,
    leistung = (v: number): number =>
      v < 3 || v > 25 ? 0 : Math.min(3, (0.5 * 1.225 * F * 0.44 * v ** 3) / 1e6);
  let V = 8,
    wR = 0,
    wL = 0;
  const laufe = (d: number): void => {
    const om = V < 3 || V > 25 ? 0 : Math.min(1.34, (8 * V) / 56);
    wR += om * d;
    wL += V * d;
    rotor.rotation.x = -wR;
    langsam.rotation.x = -wR;
    schnell.rotation.x = -wR * 9;
    zug.forEach((q, i) => {
      const u = (((q.u + wL * 0.035) % 1) + 1) % 1,
        x = -2.1 + 4.6 * u,
        hinter = weich((x - NX + 0.5) / 1.1),
        brems = V < 3 || V > 25 ? 0 : hinter;
      wind.setze(
        i,
        V > 0.5
          ? [
              x - 0.35 * brems * u,
              Y + q.r * (1 + 0.22 * brems) * Math.cos(q.a),
              q.r * (1 + 0.22 * brems) * Math.sin(q.a),
            ]
          : null,
        1 - 0.35 * brems,
      );
    });
  };
  const stelle = (s: number): void => {
    V = Math.round(s * 30);
    const P = leistung(V),
      kipp = V > 25 ? 86 : V < 3 ? 60 : V > 10.4 ? 4 + (V - 10.4) * 1.6 : 0;
    blaetter.forEach((m) => (m.rotation.y = kipp * GRAD));
    male((c, B, H) => {
      const X0 = B * 0.13,
        X1 = B * 0.95,
        Y0 = H * 0.82,
        Y1 = H * 0.2,
        px = (v: number): number => X0 + ((X1 - X0) * v) / 30,
        py = (p: number): number => Y0 - ((Y0 - Y1) * p) / 3.3;
      c.strokeStyle = 'rgba(42,34,25,.5)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(X0, Y1 - 10);
      c.lineTo(X0, Y0);
      c.lineTo(X1, Y0);
      c.stroke();
      c.fillStyle = TINTE;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      schrift(c, H * 0.085, 700);
      c.fillText(`${zahl(P, 1)} Megawatt`, X0, H * 0.095);
      c.fillStyle = '#6a5a42';
      schrift(c, H * 0.058, 600);
      c.textAlign = 'right';
      for (const p of [1, 2, 3]) c.fillText(String(p), X0 - B * 0.02, py(p));
      c.textAlign = 'center';
      for (const v of [10, 20, 30])
        c.fillText(v === 30 ? '30 m/s' : String(v), px(v) - (v === 30 ? B * 0.045 : 0), H * 0.905);
      c.strokeStyle = BLAU;
      c.lineWidth = 8;
      c.lineJoin = 'round';
      c.beginPath();
      for (let v = 0; v <= 300; v++) c.lineTo(px(v / 10), py(leistung(v / 10)));
      c.stroke();
      c.fillStyle = ROT;
      c.beginPath();
      c.arc(px(V), py(P), 17, 0, 7);
      c.fill();
    });
    text(
      V < 3
        ? `Wind ${V} Meter pro Sekunde: zu schwach`
        : V <= 10
          ? `Wind ${V}: Doppelter Wind bringt achtfache Leistung`
          : V <= 25
            ? `Wind ${V}: Volle Leistung, die Blätter weichen etwas aus`
            : `Wind ${V}: Sturm, die Blätter drehen sich weg`,
    );
    laufe(0);
  };
  stelle(8 / 30);
  return {
    gruppe: g,
    blick: [-0.42, 0.16, 1],
    laeuft: true,
    takt: (d) => (laufe(d), true),
    regler: { name: 'Wind', wert: 8 / 30, stelle },
    hinweis:
      'Beispiel mit 112 Metern Rotor. Turm und Gondel sind nicht maßstäblich, die Gondel ist vergrößert. Die Drehzahl stimmt: Bei voller Leistung sind es rund dreizehn Umdrehungen in der Minute.',
  };
};

const elektroauto: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    L = 4.2,
    B = 1.55,
    Y = 0.5,
    al = alu(),
    R = 0.38,
    XV = 1.32,
    XH = -1.32;
  // Bodenplatte mit Akku: 8 mal 3 Blöcke aus runden Zellen
  b.nimm(extr(rundeck(2.1, B - 0.1, 0.08), 0.1, { fase: 0.01 }), al, [0, Y - 0.12, 0], [-90, 0, 0]);
  for (const s of [-1, 1])
    b.nimm(kasten(L - 0.35, 0.09, 0.1, 0.02), al, [0, Y - 0.08, s * (B / 2 - 0.14)]).nimm(
      kasten(0.1, 0.09, B - 0.3, 0.02),
      al,
      [s * 1.86, Y - 0.08, 0],
    );
  const zellen = new THREE.InstancedMesh(zyl(0.036, 0.036, 0.13, 14, 0.004), lack('#7f9a8c', 0.35), 24 * 9),
    deckel = new THREE.InstancedMesh(zyl(0.02, 0.02, 0.012, 10, 0.002), messing(), 24 * 9),
    o = new THREE.Object3D();
  for (let i = 0; i < 24; i++)
    for (let k = 0; k < 9; k++) {
      const x = -0.92 + (i % 8) * 0.262 + ((k % 3) - 1) * 0.08,
        z = -0.46 + Math.floor(i / 8) * 0.46 + (Math.floor(k / 3) - 1) * 0.13;
      o.position.set(x, Y, z);
      o.updateMatrix();
      zellen.setMatrixAt(i * 9 + k, o.matrix);
      o.position.y = Y + 0.069;
      o.updateMatrix();
      deckel.setMatrixAt(i * 9 + k, o.matrix);
    }
  zellen.castShadow = true;
  g.add(zellen, deckel);
  // Motor hinten, Umrichter darüber, Kabel in Orange
  b.nimm(zyl(0.23, 0.23, 0.5, 50), al, [XH, Y - 0.02, 0.05], [90, 0, 0]);
  for (let i = 0; i < 6; i++) b.nimm(ring(0.2, 0.02, 40, 8), kupfer(), [XH, Y - 0.02, 0.33 + i * 0.012]);
  b.nimm(kasten(0.42, 0.13, 0.5, 0.02), guss('#5b6468'), [XH + 0.02, Y + 0.3, 0.0]).nimm(
    kasten(0.3, 0.26, 0.2, 0.02),
    al,
    [XH, Y - 0.02, -0.32],
  );
  const or = lack('#d8762a', 0.45),
    KABEL: V3[] = [
      [-0.98, Y + 0.02, 0.18],
      [-1.04, Y + 0.24, 0.18],
      [XH + 0.2, Y + 0.33, 0.16],
      [XH + 0.02, Y + 0.38, 0.16],
      [XH - 0.05, Y + 0.26, 0.32],
      [XH, Y + 0.02, 0.4],
    ];
  b.nimm(rohr(KABEL, 0.024, { seg: 9 }), or)
    .nimm(stab([XH, Y - 0.05, -B / 2 + 0.02], [XH, Y - 0.05, B / 2 - 0.02], 0.03, 14), stahl())
    .nimm(stab([XV, Y - 0.05, -B / 2 + 0.02], [XV, Y - 0.05, B / 2 - 0.02], 0.022, 14), stahl());
  g.add(b.fertig());
  const raeder = [XV, XH].flatMap((x) =>
    [-1, 1].map((s) =>
      teil(
        g,
        (q) => {
          q.nimm(
            dreh(
              kurve(
                [
                  [R - 0.13, -0.11],
                  [R - 0.02, -0.11],
                  [R, -0.06],
                  [R, 0.06],
                  [R - 0.02, 0.11],
                  [R - 0.13, 0.11],
                ],
                30,
              ),
              50,
            ),
            stoff('gummi', { farbe: '#22252a' }),
            [0, 0, 0],
            [90, 0, 0],
          ).nimm(zyl(R - 0.12, R - 0.12, 0.06, 44), al, [0, 0, s * 0.02], [90, 0, 0]);
          rundum(
            5,
            (w) =>
              void q.nimm(
                kasten(0.07, R - 0.14, 0.03, 0.006),
                lack('#4b545a', 0.4),
                [((R - 0.14) / 2) * Math.cos(w * GRAD), ((R - 0.14) / 2) * Math.sin(w * GRAD), s * 0.07],
                [0, 0, w - 90],
              ),
          );
        },
        [x, R, s * (B / 2 + 0.02)],
      ),
    ),
  );
  // Karosserie als Hülle aus Glas
  const HU: P2[] = [
      [-2.1, 0.42],
      [-2.12, 0.78],
      [-1.9, 0.98],
      [-1.3, 1.08],
      [-0.75, 1.46],
      [0.15, 1.52],
      [0.95, 1.12],
      [1.75, 0.98],
      [2.1, 0.78],
      [2.12, 0.42],
    ],
    hue = new THREE.CatmullRomCurve3(
      HU.map(([x, y]) => new THREE.Vector3(x, y, 0)),
      false,
      'catmullrom',
      0.35,
    )
      .getPoints(80)
      .map((v): P2 => [v.x, v.y]);
  const haut = new THREE.Mesh(
    extr([...hue].reverse(), B - 0.06, { fase: 0.05 }),
    stoff('glatt', { farbe: '#c9d6da', rau: 0.1, deckkraft: 0.13 }),
  );
  g.add(haut);
  g.add(
    teil(g, (q) => {
      for (const z of [-1, 1])
        q.nimm(
          rohr(
            hue.filter((_, i) => i % 3 === 0).map(([x, y]): V3 => [x, y, z * (B / 2 - 0.02)]),
            0.012,
            { seg: 6, stuecke: 90 },
          ),
          lack('#97a29f', 0.4),
        );
      for (const x of [-0.95, 0.15, 0.98]) {
        const y = hue.reduce((a, p) => (Math.abs(p[0] - x) < Math.abs(a[0] - x) ? p : a))[1];
        q.nimm(stab([x, y, -B / 2 + 0.02], [x, y, B / 2 - 0.02], 0.01, 6), lack('#97a29f', 0.4));
      }
    }),
  );
  const WEG = new THREE.CatmullRomCurve3(KABEL.map((p) => new THREE.Vector3(...p))),
    fluss = new Schwarm(g, 12, 0.045, leuchte('#ffd36a', 0.45), [XH, Y, 0]),
    INNEN = new THREE.CatmullRomCurve3(
      [
        [0.9, Y + 0.11, 0],
        [0.2, Y + 0.12, 0.05],
        [-0.6, Y + 0.12, 0.1],
        [-0.98, Y + 0.08, 0.18],
      ].map((p) => new THREE.Vector3(...(p as V3))),
    ),
    text = bildtext(g);
  let pedal = 0.6,
    v = 4,
    weg = 0,
    fl = 0;
  const laufe = (d: number): void => {
    v = klemme(v + pedal * 2.4 * d, 1.2, 9);
    weg += v * d;
    fl += pedal * d * 0.55;
    raeder.forEach((o) => (o.rotation.z = -weg / R / 2.2));
    for (let i = 0; i < 12; i++) {
      const u = (((i / 12 + fl) % 1) + 1) % 1,
        p = u < 0.5 ? INNEN.getPointAt(u * 2) : WEG.getPointAt(u * 2 - 1);
      fluss.setze(i, Math.abs(pedal) > 0.12 ? [p.x, p.y + 0.03, p.z] : null, 0.5 + 0.5 * Math.abs(pedal));
    }
  };
  const stelle = (s: number): void => {
    pedal = (s - 0.5) * 2;
    const kw = Math.round(Math.abs(pedal) * (pedal > 0 ? 15 : 8)) * 10;
    text(
      Math.abs(pedal) < 0.12
        ? 'Rollen: Es fließt kein Strom'
        : pedal > 0
          ? `Beschleunigen: ${kw} Kilowatt vom Akku zum Motor`
          : `Bremsen: Der Motor lädt den Akku mit ${kw} Kilowatt`,
    );
    laufe(0.4);
  };
  stelle(0.12);
  return {
    gruppe: g,
    blick: [-0.42, 0.42, 1],
    naehe: 0.95,
    laeuft: true,
    takt: (d) => (laufe(d), true),
    regler: { name: 'Pedal', wert: 0.12, stelle },
    hinweis:
      'Links bremsen, rechts beschleunigen. Die gelben Punkte zeigen, wohin die Energie fließt. Zahlen als Beispiel für einen Mittelklassewagen.',
  };
};

const pvSkalierung: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    W = 400,
    JE = 75,
    NM = Math.round((SOLAR[0]![1] * W) / JE),
    rahmen = alu();
  // Ein Modul mit 60 Zellen, aufgeständert
  const M = teil(g, (q) => {
    q.nimm(kasten(1.12, 0.05, 1.78, 0.008), rahmen).nimm(
      kasten(1.06, 0.012, 1.72, 0.002),
      stoff('glatt', { farbe: '#e4e8e5', rau: 0.3 }),
      [0, 0.024, 0],
    );
    for (let x = 0; x < 6; x++)
      for (let y = 0; y < 10; y++)
        q.nimm(
          kasten(0.165, 0.008, 0.16, 0.002),
          stoff('glatt', { farbe: '#1f3352', rau: 0.15, metall: 0.35 }),
          [-0.435 + x * 0.174, 0.031, -0.765 + y * 0.17],
        );
    for (let x = 0; x < 6; x++)
      for (const d of [-0.04, 0.04])
        q.nimm(kasten(0.005, 0.002, 1.68, 0.001), rahmen, [-0.435 + x * 0.174 + d, 0.036, 0]);
  });
  M.position.set(-1.75, 1.0, -0.45);
  M.rotation.set(58 * GRAD, 0, 0);
  for (const s of [-1, 1])
    b.nimm(stab([-1.75 + s * 0.48, 0.02, -0.1], [-1.75 + s * 0.48, 0.5, -0.1], 0.02, 10), stahl())
      .nimm(stab([-1.75 + s * 0.48, 0.02, -0.95], [-1.75 + s * 0.48, 1.55, -0.78], 0.02, 10), stahl())
      .nimm(stab([-1.75 + s * 0.48, 0.04, -0.1], [-1.75 + s * 0.48, 0.04, -0.95], 0.02, 10), stahl());
  g.add(b.fertig());
  // Haufen aus Münzen, jede steht für 75 Dollar; er wächst von innen nach außen
  const muenze = zyl(0.062, 0.062, 0.017, 20, 0.004),
    haufen = new THREE.InstancedMesh(
      muenze,
      new THREE.MeshStandardMaterial({ color: '#d9b25a', roughness: 0.32, metalness: 0.7 }),
      NM,
    ),
    z = zufall(8),
    o = new THREE.Object3D();
  for (let i = 0; i < NM; i++) {
    const Ri = 0.085 * Math.cbrt(i + 0.6),
      r = Ri * Math.sqrt(z()),
      a = z() * 6.283,
      h = 0.62 * (Ri - r);
    o.position.set(-0.35 + r * Math.cos(a), 0.012 + h, 0.55 + r * Math.sin(a));
    o.rotation.set((z() - 0.5) * (i ? 0.9 : 0), z() * 6, (z() - 0.5) * (i ? 0.9 : 0));
    o.updateMatrix();
    haufen.setMatrixAt(i, o.matrix);
  }
  haufen.castShadow = haufen.receiveShadow = true;
  g.add(haufen);
  const male = anzeige(g, 2.35, 1.72, 1120, [1.45, 1.32, -0.45], -8),
    text = bildtext(g);
  const stelle = (s: number): void => {
    const i = Math.round(s * (SOLAR.length - 1)),
      [jahr, preis, mw] = SOLAR[i]!,
      dollar = preis * W;
    haufen.count = Math.max(1, Math.round(dollar / JE));
    male((c, B, H) => {
      const X0 = B * 0.15,
        X1 = B * 0.95,
        Y0 = H * 0.83,
        Y1 = H * 0.13,
        px = (m: number): number => X0 + ((X1 - X0) * (Math.log10(m) + 1)) / 7.8,
        py = (p: number): number => Y0 - ((Y0 - Y1) * (Math.log10(p) + 1.15)) / 3.5;
      c.textBaseline = 'middle';
      c.lineWidth = 2;
      schrift(c, H * 0.045, 600);
      for (const [p, t] of [
        [0.1, '10 Cent'],
        [1, '1 Dollar'],
        [10, '10'],
        [100, '100'],
      ] as const) {
        c.strokeStyle = 'rgba(42,34,25,.16)';
        c.beginPath();
        c.moveTo(X0, py(p));
        c.lineTo(X1, py(p));
        c.stroke();
        c.fillStyle = '#6a5a42';
        c.textAlign = 'right';
        c.fillText(t, X0 - B * 0.012, py(p));
      }
      c.textAlign = 'center';
      for (const [m, t] of [
        [1, '1 MW'],
        [1000, '1 000'],
        [1e6, '1 000 000 MW'],
      ] as const) {
        c.strokeStyle = 'rgba(42,34,25,.16)';
        c.beginPath();
        c.moveTo(px(m), Y0);
        c.lineTo(px(m), Y1);
        c.stroke();
        c.fillStyle = '#6a5a42';
        c.fillText(t, Math.min(px(m), X1 - B * 0.09), H * 0.885);
      }
      c.fillStyle = TINTE;
      schrift(c, H * 0.055, 700);
      c.textAlign = 'left';
      c.fillText('Preis je Watt', X0 + B * 0.012, H * 0.06);
      c.textAlign = 'right';
      c.fillText('aufgebaut weltweit', X1, H * 0.95);
      c.strokeStyle = 'rgba(63,90,106,.35)';
      c.lineWidth = 5;
      c.lineJoin = 'round';
      c.beginPath();
      SOLAR.forEach(([, p, m]) => c.lineTo(px(m), py(p)));
      c.stroke();
      c.strokeStyle = BLAU;
      c.lineWidth = 9;
      c.beginPath();
      SOLAR.slice(0, i + 1).forEach(([, p, m]) => c.lineTo(px(m), py(p)));
      c.stroke();
      c.fillStyle = ROT;
      c.beginPath();
      c.arc(px(mw), py(preis), 17, 0, 7);
      c.fill();
      schrift(c, H * 0.075, 700);
      c.textAlign = i > 30 ? 'right' : 'left';
      c.fillText(String(jahr), px(mw) + (i > 30 ? -8 : 26), py(preis) - H * (i > 30 ? 0.085 : 0.045));
    });
    text(
      `${jahr}: Ein Modul mit ${W} Watt kostet ${dollar < 100 ? zahl(Math.round(dollar), 0) : zahl(Math.round(dollar / 10) * 10, 0)} Dollar`,
    );
  };
  stelle(0.1);
  return {
    gruppe: g,
    blick: [0.02, 0.36, 1],
    regler: { name: 'Jahr', wert: 0.1, stelle },
    hinweis:
      'Jede Münze steht für 75 Dollar von 2025. Beide Achsen der Tafel wachsen in Zehnersprüngen, darum wird aus der Lernkurve fast eine Gerade. Daten: Our World in Data nach IRENA und anderen.',
  };
};

const deepLearning: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    LX = [-2.25, -1.5, -0.75, 0],
    N = [2, 10, 10, 1],
    ort = (l: number, i: number): V3 => [
      LX[l]!,
      N[l] === 10 ? 0.42 + i * 0.205 : N[l] === 2 ? 0.95 + i * 0.8 : 1.35,
      N[l] === 10 ? (i % 2 ? 0.1 : -0.1) : 0,
    ];
  b.nimm(kasten(2.75, 0.1, 0.75, 0.02), dunkelholz(), [-1.12, 0.05, 0]);
  for (let l = 0; l < 4; l++)
    b.nimm(stab([LX[l]!, 0.1, 0], [LX[l]!, l === 0 ? 1.95 : l === 3 ? 1.4 : 2.45, 0], 0.012, 10), messing());
  g.add(b.fertig());
  const plus = new Faeden(130, 0.0075, lack('#d8a441', 0.5)),
    minus = new Faeden(130, 0.0075, lack('#4f86a0', 0.5)),
    neuronen = N.map((n, l) => {
      const m = new THREE.InstancedMesh(
          new THREE.SphereGeometry(l === 3 ? 0.13 : l === 0 ? 0.085 : 0.07, 26, 18),
          new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }),
          n,
        ),
        o = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        o.position.set(...ort(l, i));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, new THREE.Color('#8a969c'));
      }
      m.castShadow = true;
      g.add(m);
      return m;
    });
  g.add(plus.netz, minus.netz);
  const male = anzeige(g, 1.95, 1.95, 1000, [1.45, 1.42, -0.3], -8),
    text = bildtext(g),
    M = 56,
    karte = document.createElement('canvas'),
    k2 = karte.getContext('2d')!,
    AUS = new THREE.Color('#5d6870'),
    AN = new THREE.Color('#fff0c0'),
    f = new THREE.Color();
  karte.width = karte.height = M;
  let stand = LERNSTAENDE[4]!,
    zuletzt = -1;
  const rechne = (x: number, y: number): number[][] => {
    const a = [[x, y]];
    for (let l = 0; l < 3; l++) {
      const w = stand.w[l]!,
        n = N[l]! + 1;
      a.push(
        Array.from({ length: N[l + 1]! }, (_, k) => {
          let q = w[k * n + n - 1]!;
          for (let i = 0; i < n - 1; i++) q += w[k * n + i]! * a[l]![i]!;
          return l < 2 ? Math.tanh(q) : 1 / (1 + Math.exp(-q));
        }),
      );
    }
    return a;
  };
  const laufe = (t: number): void => {
    const n = Math.floor(t * 20);
    if (n === zuletzt) return;
    zuletzt = n;
    const x = 0.82 * Math.sin(t * 0.62 + 0.3),
      y = 0.84 * Math.sin(t * 0.97 - 1.1),
      a = rechne(x, y);
    neuronen.forEach((m, l) => {
      for (let i = 0; i < N[l]!; i++) {
        const v = l === 3 ? a[3]![0]! : (a[l]![i]! + 1) / 2;
        m.setColorAt(
          i,
          l === 3 ? f.set('#7f9fae').lerp(new THREE.Color('#e0a93e'), v) : f.copy(AUS).lerp(AN, v),
        );
      }
      m.instanceColor!.needsUpdate = true;
    });
    male((c, B, H) => {
      c.imageSmoothingEnabled = true;
      c.drawImage(karte, 0, 0, B, H);
      for (const [px, py, ja] of BEISPIELE) {
        c.fillStyle = ja ? '#5b3512' : '#5d7683';
        c.beginPath();
        c.arc(((px + 1) / 2) * B, ((1 - py) / 2) * H, B * 0.0085, 0, 7);
        c.fill();
      }
      c.lineWidth = B * 0.011;
      c.strokeStyle = ROT;
      c.beginPath();
      c.arc(((x + 1) / 2) * B, ((1 - y) / 2) * H, B * 0.036, 0, 7);
      c.stroke();
      c.fillStyle = 'rgba(27,32,37,.86)';
      c.fillRect(0, H * 0.905, B, H * 0.095);
      c.fillStyle = '#f2f4f2';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      schrift(c, H * 0.05, 600);
      c.fillText(a[3]![0]! > 0.5 ? 'Im Ring: Faustkeil' : 'Im Ring: kein Faustkeil', B * 0.035, H * 0.955);
      c.textAlign = 'right';
      c.fillText(`${Math.round(100 * Math.max(a[3]![0]!, 1 - a[3]![0]!))} % sicher`, B * 0.965, H * 0.955);
    });
  };
  const stelle = (s: number): void => {
    const i = Math.round(s * (LERNSTAENDE.length - 1));
    stand = LERNSTAENDE[i]!;
    let n = 0;
    for (let l = 0; l < 3; l++)
      for (let k = 0; k < N[l + 1]!; k++)
        for (let q = 0; q < N[l]!; q++) {
          const w = stand.w[l]![k * (N[l]! + 1) + q]!,
            a = ort(l, q),
            e = ort(l + 1, k),
            d = Math.min(3.2, 0.25 + Math.abs(w) * 1.1);
          plus.setze(n, a, w > 0 ? e : a, w > 0 ? d : 0);
          minus.setze(n, a, w > 0 ? a : e, w > 0 ? 0 : d);
          n++;
        }
    const bild = k2.createImageData(M, M);
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        const p = rechne(((x + 0.5) / M) * 2 - 1, 1 - ((y + 0.5) / M) * 2)[3]![0]!,
          q = (y * M + x) * 4;
        bild.data[q] = 205 + (207 - 205) * p;
        bild.data[q + 1] = 214 + (165 - 214) * p;
        bild.data[q + 2] = 216 + (99 - 216) * p;
        bild.data[q + 3] = 255;
      }
    k2.putImageData(bild, 0, 0);
    text(
      i === 0
        ? `Vor dem Üben: ${zahl(stand.treffer, 0)} Prozent richtig, geraten`
        : i >= 6
          ? `Runde ${zahl(stand.runde, 0)}: Es lernt auswendig, nur noch ${zahl(stand.treffer, 1)} Prozent`
          : `Nach ${viele(stand.runde, 'einer Runde', 'Runden')}: ${zahl(stand.treffer, 1)} Prozent richtig`,
    );
    zuletzt = -1;
    laufe(2.9);
  };
  stelle(3 / 7);
  return {
    gruppe: g,
    blick: [-0.04, 0.22, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Üben', wert: 3 / 7, stelle },
    hinweis:
      'Ein echtes, winziges Netz: 130 Gewichte und 21 Schwellen, geübt an 260 Punkten. Braun heißt „gehört zum Faustkeil“. Dicke Verbindungen zählen viel, blaue ziehen ab. Heutige Netze haben Milliarden Gewichte.',
  };
};

const crispr: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    N = 66,
    D = 0.068,
    Y = 1.12,
    HR = 0.13,
    z = zufall(33),
    ZIEL = 38,
    SUCHE = 'GCATTGACCTAGATCGGTCA',
    PAAR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };
  let folge = Array.from({ length: N }, () => 'ACGT'[Math.floor(z() * 4)]!).join('');
  folge = `${folge.slice(0, ZIEL)}${SUCHE}TGG${folge.slice(ZIEL + 23)}`;
  b.nimm(kasten(4.9, 0.1, 1.5, 0.02), dunkelholz(), [0, 0.05, 0]);
  for (const s of [-1, 1])
    b.nimm(stab([s * 2.12, 0.1, 0], [s * 2.12, Y - 0.16, 0], 0.02, 12), messing()).nimm(
      ring(0.16, 0.016, 34, 10),
      messing(),
      [s * 2.12, Y, 0],
      [0, 90, 0],
    );
  g.add(b.fertig());
  const perlen = new Schwarm(g, 2 * N, 0.034, lack('#8fa9b5', 0.4), [0, Y, 0]),
    FARBE: Record<string, string> = { A: '#7f9a5a', T: '#b0604a', G: '#d8a441', C: '#5a7f9a' },
    sprossen = Object.fromEntries(
      Object.entries(FARBE).map(([k, f]) => {
        const m = new Faeden(2 * N, 0.015, lack(f, 0.5));
        g.add(m.netz);
        return [k, m];
      }),
    ) as Record<string, Faeden>;
  const rna = new Schwarm(g, 46, 0.036, lack('#e07a2e', 0.35), [0, Y, 0]),
    rs = new Faeden(20, 0.015, lack('#e07a2e', 0.5));
  g.add(rs.netz);
  const eiweiss = new THREE.Group(),
    haut = stoff('glatt', { farbe: '#a9b8b2', rau: 0.5, deckkraft: 0.34 });
  for (const [x, y, r, sd] of [
    [-0.34, 0.2, 0.62, 3],
    [0.42, 0.16, 0.56, 7],
    [0.05, -0.16, 0.5, 11],
  ] as const) {
    const m = new THREE.Mesh(unruhe(kugel(r, [1.15, 0.92, 0.85], 44), 0.08, 3.4, sd), haut);
    m.position.set(x, y, -0.08);
    m.userData.unberuecksichtigt = true;
    eiweiss.add(m);
  }
  g.add(eiweiss);
  const male = anzeige(g, 3.5, 0.92, 1500, [0, 2.42, -0.75], 0),
    text = bildtext(g),
    WEG = [2, 7, 13, 18, 25, 31, ZIEL];
  const stelle = (s: number): void => {
    const u = klemme(s / 0.5, 0, 1) * (WEG.length - 1),
      k = Math.round(u),
      da = k === WEG.length - 1,
      start = WEG[k]!,
      off = da ? weich((s - 0.5) / 0.14) : 0,
      schnitt = weich((s - 0.68) / 0.1),
      weg = weich((s - 0.8) / 0.1),
      flick = weich((s - 0.88) / 0.1),
      S = ZIEL + 17,
      X = (i: number): number => (i - (N - 1) / 2) * D,
      xm = X(start + 11);
    for (const m of Object.values(sprossen)) for (let i = 0; i < 2 * N; i++) m.setze(i, [0, Y, 0], [0, Y, 0]);
    for (let i = 0; i < N; i++) {
      // Nach dem Flicken fehlen zwei Buchstaben an der Schnittstelle
      const fehlt = flick > 0.5 && (i === S || i === S - 1),
        rechts = i >= S,
        x = X(i) + (rechts ? 1 : -1) * 0.16 * schnitt * (1 - flick) + (rechts ? -1 : 1) * D * flick,
        ph = (i / 10.5) * Math.PI * 2,
        in20 = i >= ZIEL && i < ZIEL + 20,
        auf = in20 ? off * (1 - weg) * Math.min(1, (i - ZIEL + 1) / 3, (ZIEL + 20 - i) / 3) : 0;
      const a: V3 = [x, Y + HR * Math.cos(ph) * (1 - auf) + 0.24 * auf, HR * Math.sin(ph) * (1 - auf)],
        e: V3 = [x, Y - HR * Math.cos(ph) * (1 - auf) - 0.13 * auf, -HR * Math.sin(ph) * (1 - auf)],
        m: V3 = [x, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2],
        l = folge[i]!;
      perlen.setze(2 * i, fehlt ? null : a);
      perlen.setze(2 * i + 1, fehlt ? null : e);
      if (!fehlt) {
        const ma: V3 = auf > 0.3 ? [x, a[1] - 0.1, a[2]] : m,
          me: V3 = auf > 0.3 ? [x, e[1] + 0.1, e[2]] : m;
        sprossen[l]!.setze(2 * i, a, ma);
        sprossen[PAAR[l]!]!.setze(2 * i + 1, e, me);
      }
    }
    const hoch = 1.25 * weg;
    eiweiss.visible = weg < 0.98;
    eiweiss.position.set(xm, Y + hoch, 0);
    haut.opacity = 0.34;
    for (let i = 0; i < 46; i++) {
      if (weg > 0.97) {
        rna.setze(i, null);
        if (i < 20) rs.setze(i, [0, Y, 0], [0, Y, 0]);
        continue;
      }
      if (i < 20) {
        const x = X(start + i),
          y = Y + 0.11 + 0.18 * (1 - off) + hoch;
        rna.setze(i, [x, y, 0.02]);
        rs.setze(i, [x, y, 0.02], [x, y - 0.1, 0.02]);
      } else {
        const q = (i - 20) / 25,
          w = q * Math.PI * 3.2;
        rna.setze(i, [
          X(start + 20) + 0.05 + 0.34 * q + 0.09 * Math.sin(w),
          Y + 0.3 + 0.18 * (1 - off) + 0.17 * Math.cos(w) + hoch,
          0.05 + 0.1 * Math.sin(w * 1.3),
        ]);
      }
    }
    let passt = 0;
    for (let i = 0; i < 20; i++) if (folge[start + i] === SUCHE[i]) passt++;
    male((c, B, H) => {
      const w = (B * 0.8) / 23,
        x0 = B * 0.17;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.fillStyle = '#6a5a42';
      schrift(c, H * 0.115, 600);
      c.fillText('Suchbild', B * 0.02, H * 0.28);
      c.fillText('Erbgut', B * 0.02, H * 0.68);
      c.textAlign = 'center';
      for (let i = 0; i < 23; i++) {
        const l = folge[start + i]!,
          ja = i < 20 ? l === SUCHE[i] : da && i > 20,
          x = x0 + (i + 0.5) * w,
          raus = flick > 0.5 && (i === 16 || i === 17);
        if (i < 20) {
          c.fillStyle = '#e8b98c';
          c.fillRect(x - w * 0.45, H * 0.12, w * 0.9, H * 0.32);
          c.fillStyle = TINTE;
          schrift(c, H * 0.2, 700);
          c.fillText(SUCHE[i]!.replace('T', 'U'), x, H * 0.29);
        }
        c.fillStyle = ja ? '#b9cf9a' : '#dcd3bf';
        if (!raus) {
          c.fillRect(x - w * 0.45, H * 0.52, w * 0.9, H * 0.32);
          c.fillStyle = ja ? '#26361a' : '#8a7a60';
          schrift(c, H * 0.2, 700);
          c.fillText(l, x, H * 0.69);
        }
      }
      if (schnitt > 0.5) {
        c.strokeStyle = ROT;
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(x0 + 17 * w, H * 0.48);
        c.lineTo(x0 + 17 * w, H * 0.9);
        c.stroke();
      }
    });
    text(
      !da
        ? `Cas9 sucht: ${passt} von 20 Buchstaben passen`
        : schnitt < 0.5
          ? 'Gefunden: 20 von 20 passen, und daneben steht GG'
          : flick < 0.5
            ? 'Beide Stränge sind durchtrennt'
            : 'Die Zelle flickt, zwei Buchstaben fehlen: Das Gen ist aus',
    );
  };
  stelle(0.66);
  return {
    gruppe: g,
    blick: [0.02, 0.2, 1],
    regler: { name: 'Suchen und schneiden', wert: 0.66, stelle },
    hinweis:
      'Die Buchstabenfolge ist ausgedacht. Orange ist die RNA mit dem Suchbild, durchscheinend das Eiweiß Cas9. Zum Schneiden braucht es neben der Stelle zwei G.',
  };
};

const sprachmodell: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    WORTE: [string, number][] = [
      ['Der', 0.02],
      ['Mensch', 0.13],
      ['schlug', 0.24],
      ['den', 0.02],
      ['Stein', 0.36],
      ['und', 0.02],
      ['machte', 0.17],
      ['ein', 0.04],
    ],
    KAND: [string, number][] = [
      ['Werkzeug', 3.2],
      ['Feuer', 2.7],
      ['Loch', 2.1],
      ['Geräusch', 1.5],
      ['Haus', 0.7],
      ['Gedicht', -0.6],
    ];
  b.nimm(kasten(5.0, 0.1, 2.5, 0.02), dunkelholz(), [0, 0.05, 0]).nimm(
    kasten(4.9, 0.98, 0.8, 0.015),
    dunkelholz(),
    [0, 0.59, -0.78],
  );
  const kl = holz('#b08a5c', '#93703f');
  let x = -2.3;
  const mitten: number[] = [],
    text3 = (bb: number, h: number, px: number): ReturnType<typeof schirm> =>
      schirm(bb, h, px, { durchsichtig: true });
  for (const [w] of WORTE) {
    const bb = 0.16 + w.length * 0.074;
    b.nimm(kasten(bb, 0.26, 0.24, 0.015), kl, [x + bb / 2, 0.23, 0.82]);
    const f = text3(bb - 0.02, 0.2, 260);
    f.mesh.position.set(x + bb / 2, 0.235, 0.9415);
    g.add(f.mesh);
    f.male((c, B, H) => {
      c.clearRect(0, 0, B, H);
      c.fillStyle = '#2a1c0e';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.74, 700);
      c.fillText(w, B / 2, H * 0.52, B);
    });
    mitten.push(x + bb / 2);
    x += bb + 0.05;
  }
  const LB = 0.86,
    lx = x + LB / 2,
    luecke = schirm(LB - 0.04, 0.21, 420, { grund: PAPIER });
  b.nimm(kasten(LB, 0.26, 0.24, 0.015), lack('#e8dfc8', 0.6), [lx, 0.23, 0.82]);
  luecke.mesh.position.set(lx, 0.235, 0.9415);
  g.add(luecke.mesh);
  // Aufmerksamkeit: je dicker der Bogen, desto mehr zählt das Wort für die Lücke
  WORTE.forEach(([, a], i) => {
    const d = lx - mitten[i]!,
      h = 0.1 + d * 0.14;
    b.nimm(
      rohr(
        [
          [mitten[i]!, 0.36, 0.82],
          [mitten[i]! + d * 0.12, 0.36 + h * 0.8, 0.8],
          [mitten[i]! + d * 0.5, 0.36 + h * 1.15, 0.78],
          [lx - d * 0.12, 0.36 + h * 0.8, 0.8],
          [lx - 0.02 * i + 0.06, 0.36, 0.82],
        ],
        0.004 + a * 0.085,
        { seg: 8, stuecke: 60 },
      ),
      a > 0.1 ? lack('#d8a441', 0.4) : lack('#8a8f8c', 0.5),
    );
  });
  g.add(b.fertig());
  const FUSS = 1.08,
    SX = (i: number): number => -2.0 + i * 0.8,
    saeulen = KAND.map((_, i) => {
      const m = new THREE.Mesh(kasten(0.44, 1, 0.44, 0.006).translate(0, 0.5, 0), lack('#7f939c', 0.45));
      m.position.set(SX(i), FUSS, -0.78);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      const f = text3(0.78, 0.17, 300);
      f.mesh.position.set(SX(i), 0.95, -0.377);
      g.add(f.mesh);
      f.male((c, B, H) => {
        c.clearRect(0, 0, B, H);
        c.fillStyle = '#e4e8e5';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.86, 600);
        c.fillText(KAND[i]![0], B / 2, H * 0.52, B);
      });
      return m;
    }),
    werte = KAND.map((_, i) => {
      const f = text3(0.6, 0.2, 260);
      g.add(f.mesh);
      f.mesh.position.set(SX(i), 1, -0.55);
      return f;
    });
  const wahl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 30, 20), lack('#c43a24', 0.3)),
    text = bildtext(g);
  wahl.castShadow = true;
  g.add(wahl);
  let p = KAND.map(() => 1 / 6),
    zuletzt = -1;
  const zz = zufall(2),
    LOS = Array.from({ length: 300 }, () => zz()),
    hoehe = (i: number): number => FUSS + p[i]! * 1.35,
    nimm = (n: number): number => {
      let r = LOS[n % 300]!;
      for (let i = 0; i < 6; i++) {
        r -= p[i]!;
        if (r <= 0) return i;
      }
      return 0;
    };
  const laufe = (t: number): void => {
    const u = t / 1.5,
      n = Math.floor(u),
      f = weich((u - n) * 2.4),
      a = nimm(n),
      e = nimm(n + 1);
    wahl.position.set(
      SX(a) + (SX(e) - SX(a)) * f,
      hoehe(a) + (hoehe(e) - hoehe(a)) * f + 0.1 + 0.4 * Math.sin(Math.PI * f),
      -0.86,
    );
    const w = f > 0.6 ? e : a;
    if (w !== zuletzt) {
      zuletzt = w;
      luecke.male((c, B, H) => {
        c.fillStyle = PAPIER;
        c.fillRect(0, 0, B, H);
        c.fillStyle = ROT;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.72, 700);
        c.fillText(KAND[w]![0], B / 2, H * 0.53, B * 0.96);
      });
    }
  };
  const stelle = (s: number): void => {
    const T = 0.1 + s * 1.9,
      q = KAND.map(([, l]) => Math.exp((l - 3.2) / T)),
      sum = q.reduce((a, v) => a + v, 0);
    p = q.map((v) => v / sum);
    saeulen.forEach((m, i) => {
      m.scale.y = Math.max(0.004, p[i]! * 1.35);
      const f = werte[i]!,
        hoch = p[i]! > 0.16;
      f.mesh.position.set(SX(i), hoehe(i) + (hoch ? -0.13 : 0.11), hoch ? -0.557 : -1.0);
      f.male((c, B, H) => {
        c.clearRect(0, 0, B, H);
        c.fillStyle = hoch ? '#1b2025' : '#e4e8e5';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.8, 700);
        c.fillText(`${p[i]! < 0.005 ? '0' : Math.round(p[i]! * 100)} %`, B / 2, H / 2);
      });
    });
    text(
      T < 0.35
        ? `Temperatur ${zahl(T, 1)}: Fast immer dasselbe Wort`
        : T < 1.15
          ? `Temperatur ${zahl(T, 1)}: Meist das naheliegende, manchmal ein anderes`
          : `Temperatur ${zahl(T, 1)}: Mutiger, aber öfter daneben`,
    );
    zuletzt = -1;
    laufe(2.9);
  };
  stelle(0.42);
  return {
    gruppe: g,
    blick: [0, 0.46, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Temperatur', wert: 0.42, stelle },
    hinweis:
      'Die Ausgangswerte sind ausgedacht, die Rechnung stimmt. Goldene Bögen zeigen, auf welche Wörter das Modell für die Lücke achtet. Ein echtes Modell wägt Zehntausende Wörter und Silben ab.',
  };
};

const euv: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    Y = 1.42,
    F1 = -0.9,
    F2 = 1.9,
    M = (F1 + F2) / 2,
    a = 2.25,
    h = Math.sqrt(a * a - ((F2 - F1) / 2) ** 2),
    gu = guss('#4b545a'),
    x0 = lack('#c9ccc6', 0.4);
  b.nimm(kasten(5.0, 0.1, 2.0, 0.02), dunkelholz(), [0.1, 0.05, 0]);
  // Sammelspiegel: Ausschnitt eines Ellipsoids. Licht aus dem einen Brennpunkt trifft sich im anderen.
  const prof = Array.from({ length: 30 }, (_, i): P2 => {
    const w = 0.11 + (i / 29) * 0.5;
    return [h * Math.sin(w), M - a * Math.cos(w)];
  });
  b.nimm(
    dreh(prof, 80),
    stoff('glatt', { farbe: '#b9c6cf', rau: 0.07, metall: 0.75, doppelseitig: true }),
    [0, Y, 0],
    [0, 0, -90],
  )
    .nimm(ring(prof[29]![0] + 0.02, 0.03, 80, 10), gu, [prof[29]![1], Y, 0], [0, 90, 0])
    .nimm(kasten(0.16, Y - 0.9, 0.5, 0.02), gu, [-1.42, 0.3, 0]);
  // Laser von links durch das Loch im Spiegel, Tropfendüse oben, Fänger unten
  b.nimm(zyl(0.16, 0.16, 0.42, 34), gu, [-2.2, Y, 0], [0, 0, 90])
    .nimm(kasten(0.1, Y - 0.2, 0.1, 0.01), gu, [-2.25, (Y - 0.1) / 2 + 0.05, 0])
    .nimm(kasten(0.3, 0.3, 0.3, 0.03), x0, [F1, 2.78, 0])
    .nimm(
      dreh(
        [
          [0.02, 0],
          [0.09, 0.24],
        ],
        24,
      ),
      stahl(),
      [F1, 2.4, 0],
    )
    .nimm(stab([F1, 2.9, -0.02], [F1, 2.9, -0.75], 0.04, 12), gu)
    .nimm(stab([F1, 0.1, -0.75], [F1, 2.92, -0.75], 0.04, 12), gu)
    .nimm(
      dreh(
        [
          [0.05, 0],
          [0.18, 0.28],
          [0.19, 0.28],
          [0.06, -0.02],
        ].reverse() as P2[],
        30,
      ),
      stahl(),
      [F1, 0.12, 0],
    );
  // Blende im zweiten Brennpunkt
  b.nimm(
    extr(rundeck(1.1, 1.1, 0.05), 0.04, { loecher: [kreis(0.09, 30)] }),
    x0,
    [F2 + 0.02, Y, 0],
    [0, 90, 0],
  ).nimm(kasten(0.08, Y - 0.62, 0.3, 0.01), gu, [F2 + 0.02, (Y - 0.55) / 2 + 0.08, 0]);
  g.add(b.fertig());
  const zinn = stoff('glatt', { farbe: '#dfe3e6', rau: 0.12, metall: 0.6 }),
    tropfen = Array.from({ length: 7 }, () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 34, 24), zinn);
      m.castShadow = true;
      g.add(m);
      return m;
    }),
    plasma = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 30, 20),
      new THREE.MeshBasicMaterial({ color: '#f1e8ff' }),
    ),
    hof = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 30, 20),
      new THREE.MeshBasicMaterial({ color: '#b79bff', transparent: true, opacity: 0.35, depthWrite: false }),
    ),
    licht = new THREE.PointLight('#b79bff', 0, 4, 1.6),
    laser = new Faeden(1, 0.022, new THREE.MeshBasicMaterial({ color: '#ff7a50' })),
    NR = 22,
    strahlen = new Faeden(
      2 * NR,
      0.0065,
      new THREE.MeshBasicMaterial({ color: '#c3a8ff', transparent: true, opacity: 0.6 }),
    ),
    text = bildtext(g);
  plasma.position.set(F1, Y, 0);
  hof.position.copy(plasma.position);
  licht.position.set(F1 + 0.15, Y, 0.3);
  for (const m of [plasma, hof, laser.netz, strahlen.netz]) m.userData.unberuecksichtigt = true;
  g.add(plasma, hof, licht, laser.netz, strahlen.netz);
  const stelle = (s: number): void => {
    // Zeitlupe: ein Tropfen fällt in den Brennpunkt, wird flach gedrückt und verdampft
    const fall = klemme(s / 0.3, 0, 1),
      platt = weich((s - 0.34) / 0.2),
      an = s > 0.6 && s < 0.86 ? 1 : 0,
      rest = weich((s - 0.86) / 0.14),
      AB = 0.52;
    tropfen.forEach((m, i) => {
      const y = Y + (i - 2) * AB + AB * (1 - fall) - rest * AB * 0.7,
        ziel = i === 2;
      m.visible = y < 2.42 && y > 0.36 && !(ziel && s > 0.6) && !(i < 2);
      m.position.set(F1 + (ziel ? 0.06 * platt : 0), y, 0);
      m.scale.set(ziel ? 1 - 0.86 * platt : 1, ziel ? 1 + 2.3 * platt : 1, ziel ? 1 + 2.3 * platt : 1);
    });
    plasma.visible = hof.visible = an > 0;
    licht.intensity = 2.2 * an;
    const vor = s > 0.3 && s < 0.36,
      haupt = s > 0.58 && s < 0.7;
    laser.setze(0, [-2.0, Y, 0], vor || haupt ? [F1 - 0.05, Y, 0] : [-2.0, Y, 0], haupt ? 2.2 : 1);
    for (let i = 0; i < NR; i++) {
      const w = 0.2 + 0.38 * ((i % 3) / 2),
        q = (i / NR) * 6.283,
        r = h * Math.sin(w),
        x = M - a * Math.cos(w),
        p: V3 = [x + 0.01, Y + r * Math.cos(q), r * Math.sin(q)],
        S: V3 = [F1, Y, 0];
      strahlen.setze(2 * i, S, an ? p : S);
      strahlen.setze(2 * i + 1, p, an ? [F2, Y, 0] : p);
    }
    text(
      s < 0.3
        ? 'Ein Zinntropfen fällt in den Brennpunkt'
        : s < 0.38
          ? 'Der erste Laserblitz trifft'
          : s < 0.58
            ? 'Der Tropfen wird zur flachen Scheibe'
            : s < 0.86
              ? 'Der zweite Blitz: Plasma, der Spiegel bündelt sein Licht'
              : 'Der nächste Tropfen ist schon unterwegs',
    );
  };
  stelle(0.66);
  return {
    gruppe: g,
    blick: [0.42, 0.18, 1],
    regler: { name: 'Zeitlupe', wert: 0.66, stelle },
    hinweis:
      'In Wirklichkeit dauert das Ganze zwanzig Millionstel Sekunden, und die Tropfen sind dünner als ein Haar. Das Licht selbst ist unsichtbar. Der Spiegel ist ein echtes Ellipsoid: Aus dem einen Brennpunkt trifft alles in den anderen.',
  };
};

const quantencomputer: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    au = gold(),
    st = stahl(),
    cu = kupfer(),
    STUFE: { y: number; r: number; t: string; s: string }[] = [
      { y: 3.3, r: 1.0, t: '20 °C', s: 'Oben ist noch Zimmertemperatur' },
      { y: 2.78, r: 0.9, t: '−223 °C', s: 'Die erste Stufe: minus 223 Grad' },
      { y: 2.26, r: 0.8, t: '−269 °C', s: '4 Grad über dem Nullpunkt: Hier wird Helium flüssig' },
      { y: 1.8, r: 0.68, t: '0,8 K', s: 'Kälter als jeder Ort im freien Weltall' },
      { y: 1.42, r: 0.58, t: '0,1 K', s: 'Zwei Sorten Helium mischen sich und kühlen weiter' },
      { y: 1.06, r: 0.5, t: '0,015 K', s: 'Ein Hundertstel Grad: Hier hängt der Chip' },
    ];
  // Gestell
  for (let i = 0; i < 4; i++) {
    const w = i * 90 + 45,
      x = 1.25 * Math.cos(w * GRAD),
      z = 1.25 * Math.sin(w * GRAD);
    b.nimm(kasten(0.07, 3.36, 0.07, 0.008), lack('#4b545a', 0.5), [x, 1.68, z]);
  }
  for (const s of [-1, 1])
    b.nimm(kasten(1.84, 0.07, 0.07, 0.008), lack('#4b545a', 0.5), [0, 3.33, s * 0.884])
      .nimm(kasten(0.07, 0.07, 1.84, 0.008), lack('#4b545a', 0.5), [s * 0.884, 3.33, 0])
      .nimm(kasten(1.84, 0.05, 0.07, 0.008), lack('#4b545a', 0.5), [0, 0.025, s * 0.884]);
  STUFE.forEach((q, i) => {
    b.nimm(
      extr(kreis(q.r, 72), 0.045, {
        fase: 0.006,
        loecher: [
          kreis(0.13, 24, q.r * 0.45, 0),
          kreis(0.13, 24, -q.r * 0.45, 0),
          kreis(0.08, 20, 0, q.r * 0.6),
        ],
      }),
      i === 0 ? alu() : au,
      [0, q.y, 0],
      [-90, 0, 0],
    );
    const n = STUFE[i + 1];
    if (!n) return;
    for (let k = 0; k < 6; k++) {
      const w = k * 60 + 30,
        r = n.r * 0.88;
      b.nimm(
        stab(
          [r * Math.cos(w * GRAD), n.y, r * Math.sin(w * GRAD)],
          [r * Math.cos(w * GRAD), q.y, r * Math.sin(w * GRAD)],
          0.017,
          10,
        ),
        i < 2 ? st : au,
      );
    }
    // Koaxialleitungen mit Bögen, die Kälte und Wärme trennen
    for (let k = 0; k < 14; k++) {
      const w = (k / 14) * 6.283 + 0.2,
        r1 = q.r * 0.55,
        r2 = n.r * 0.55,
        d = (q.y - n.y) / 5,
        p = (r: number, y: number, dw = 0): V3 => [r * Math.cos(w + dw), y, r * Math.sin(w + dw)];
      b.nimm(
        rohr(
          [
            p(r1, q.y),
            p(r1, q.y - d),
            p(r1 * 1.12, q.y - 2 * d, 0.12),
            p(r2 * 1.12, n.y + 2 * d, -0.06),
            p(r2, n.y + d),
            p(r2, n.y),
          ],
          0.0095,
          { seg: 6, stuecke: 26 },
        ),
        k % 2 ? cu : st,
      ).nimm(zyl(0.018, 0.018, 0.075, 10, 0.002), au, p(r2, n.y + 0.06));
    }
  });
  // Mischkammer, Wärmetauscher, unten der Chip in seiner Halterung
  b.nimm(zyl(0.14, 0.14, 0.2, 34), au, [0, 1.62, 0]).nimm(zyl(0.12, 0.12, 0.2, 34), st, [0, 1.24, 0]);
  for (let i = 0; i < 6; i++)
    b.nimm(ring(0.16 + 0.004 * i, 0.011, 40, 8), cu, [0, 2.0 + i * 0.03, 0], [90, 0, 0]);
  b.nimm(kasten(0.16, 0.42, 0.1, 0.01), cu, [0, 0.84, 0]).nimm(
    kasten(0.62, 0.62, 0.05, 0.015),
    au,
    [0, 0.42, 0.02],
  );
  g.add(b.fertig());
  const chip = schirm(0.5, 0.5, 520, { rau: 0.25, metall: 0.2 }),
    ring2 = STUFE.map((q) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(q.r + 0.012, 0.016, 10, 90).rotateX(Math.PI / 2),
        leuchte('#8fd0e6', 0.55),
      );
      m.position.y = q.y;
      g.add(m);
      return m;
    }),
    schilder = STUFE.map((q) => {
      const f = schirm(0.72, 0.2, 300, { durchsichtig: true });
      f.mesh.position.set(1.62, q.y, 0.35);
      f.mesh.userData.unberuecksichtigt = true;
      g.add(f.mesh);
      return f;
    }),
    text = bildtext(g);
  chip.mesh.position.set(0, 0.42, 0.0465);
  g.add(chip.mesh);
  chip.male((c, B) => {
    c.fillStyle = '#2e3a44';
    c.fillRect(0, 0, B, B);
    const p = (i: number): P2 => [B * (0.2 + (i % 3) * 0.3), B * (0.2 + Math.floor(i / 3) * 0.3)];
    c.strokeStyle = '#9fb6c0';
    c.lineWidth = B * 0.012;
    for (let i = 0; i < 9; i++) {
      const [x, y] = p(i);
      if (i % 3 < 2) {
        c.beginPath();
        for (let k = 0; k <= 30; k++) c.lineTo(x + B * 0.3 * (k / 30), y + B * 0.022 * Math.sin(k * 1.25));
        c.stroke();
      }
      if (i < 6) {
        c.beginPath();
        for (let k = 0; k <= 30; k++) c.lineTo(x + B * 0.022 * Math.sin(k * 1.25), y + B * 0.3 * (k / 30));
        c.stroke();
      }
    }
    for (let i = 0; i < 9; i++) {
      const [x, y] = p(i);
      c.fillStyle = '#dfe8ea';
      c.fillRect(x - B * 0.062, y - B * 0.062, B * 0.124, B * 0.05);
      c.fillRect(x - B * 0.062, y + B * 0.012, B * 0.124, B * 0.05);
      c.fillStyle = '#d8a441';
      c.fillRect(x - B * 0.01, y - B * 0.016, B * 0.02, B * 0.032);
    }
  });
  const stelle = (s: number): void => {
    const k = Math.round(s * 5);
    ring2.forEach((m, i) => (m.visible = i === k));
    schilder.forEach((f, i) =>
      f.male((c, B, H) => {
        c.clearRect(0, 0, B, H);
        if (i > k) return;
        c.fillStyle = i === k ? '#f2f4f2' : 'rgba(228,232,229,.55)';
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        schrift(c, H * 0.72, i === k ? 700 : 500);
        c.fillText(STUFE[i]!.t, B * 0.02, H / 2);
      }),
    );
    text(STUFE[k]!.s);
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [0.12, 0.17, 1],
    regler: { name: 'Abkühlen', wert: 1, stelle },
    hinweis:
      'Der goldene Leuchter ist nur der Kühler. Gerechnet wird auf dem Chip ganz unten. Neun Qubits sind darauf angedeutet, die hellen Doppelfelder. Im Betrieb steckt alles in einer Vakuumhülle.',
  };
};

const mrna: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    Y = 1.25,
    LX = -1.75,
    NR = 84,
    z = zufall(14),
    fett = lack('#e0c98a', 0.4),
    schwanz = lack('#a89a6e', 0.6),
    rnaM = lack('#c43a24', 0.4);
  b.nimm(kasten(5.0, 0.1, 1.7, 0.02), dunkelholz(), [0.05, 0.05, 0]);
  // Zellhaut rechts: Doppelschicht aus Fettteilchen, leicht gewölbt
  const HX = 1.95,
    kopf = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 14, 10), lack('#9fb0a4', 0.45), 26 * 9 * 2),
    o = new THREE.Object3D();
  for (let i = 0; i < 26; i++)
    for (let k = 0; k < 9; k++)
      for (let l = 0; l < 2; l++) {
        const y = 0.2 + i * 0.088,
          q = (y - Y) / 1.15;
        o.position.set(HX - 0.16 * q * q + l * 0.2, y, -0.4 + k * 0.095 + (i % 2) * 0.045);
        o.updateMatrix();
        kopf.setMatrixAt((i * 9 + k) * 2 + l, o.matrix);
      }
  kopf.castShadow = true;
  g.add(b.fertig(), kopf);
  // Fetttröpfchen, vorn aufgeschnitten
  const lnp = new THREE.Group(),
    KN = 330,
    perlen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.047, 12, 9), fett, KN),
    faser = new Faeden(KN, 0.008, schwanz);
  lnp.position.set(LX, Y, 0);
  lnp.add(perlen, faser.netz);
  g.add(lnp);
  const staender = teil(
    g,
    (q) => void q.nimm(stab([LX, 0.1, -0.2], [LX, Y - 0.6, -0.2], 0.022, 12), messing()),
  );
  for (let i = 0; i < KN; i++) {
    const y = 1 - (2 * (i + 0.5)) / KN,
      w = i * 2.39996,
      r = Math.sqrt(1 - y * y),
      v = new THREE.Vector3(r * Math.cos(w), y, r * Math.sin(w)),
      da = v.z < 0.28;
    o.position.copy(v).multiplyScalar(0.62);
    o.scale.setScalar(da ? 1 : 0);
    o.updateMatrix();
    perlen.setMatrixAt(i, o.matrix);
    const a = v.clone().multiplyScalar(0.6),
      e = v.clone().multiplyScalar(0.46);
    faser.setze(i, [a.x, a.y, a.z], da ? [e.x, e.y, e.z] : [a.x, a.y, a.z]);
  }
  perlen.castShadow = true;
  o.scale.setScalar(1);
  // RNA: erst Knäuel im Tröpfchen, dann ein Faden, an dem das Ribosom entlangläuft
  const rna = new Schwarm(g, NR, 0.03, rnaM, [LX, Y, 0]),
    knaeuel = linie(
      Array.from({ length: 16 }, (): V3 => {
        const w = z() * 6.283,
          h = zwischen(z, -0.3, 0.3),
          r = Math.sqrt(0.13 - h * h * 0.9) * (0.5 + 0.5 * z());
        return [LX + r * Math.cos(w), Y + h, r * Math.sin(w) * 0.8 + 0.05];
      }),
      NR - 1,
    ),
    faden = (i: number): V3 => {
      const u = i / (NR - 1);
      return [-0.95 + 2.3 * u, 0.92 + 0.07 * Math.sin(u * 15), 0.12 * Math.sin(u * 9)];
    },
    streu = Array.from({ length: NR }, () => [z() - 0.5, z() - 0.5, z() - 0.5, z()] as const);
  const rib = new THREE.Group(),
    RM = stoff('glatt', { farbe: '#8fa9a0', rau: 0.55, deckkraft: 0.8 });
  for (const [y, r, sy, sd] of [
    [0.24, 0.33, 0.8, 4],
    [-0.14, 0.27, 0.55, 9],
  ] as const) {
    const m = new THREE.Mesh(unruhe(kugel(r, [1.12, sy, 0.95], 40), 0.05, 6, sd), RM);
    m.position.y = y;
    m.castShadow = true;
    rib.add(m);
  }
  g.add(rib);
  const NA = 60,
    kette = new Schwarm(g, NA, 0.042, lack('#5a7f9a', 0.4), [0, Y, 0]),
    gang = linie(
      [
        [0, 0, 0],
        [0.05, 0.22, 0.05],
        [-0.18, 0.36, 0.12],
        [0.12, 0.5, 0],
        [0.3, 0.38, 0.14],
        [0.2, 0.62, 0.02],
        [-0.12, 0.66, 0.1],
        [0.05, 0.82, -0.02],
        [0.34, 0.76, 0.1],
      ],
      NA - 1,
    );
  // Stachel des Virus auf der Zellhaut, dazu ein Antikörper
  const stachel = teil(
      g,
      (q) => {
        const m = lack('#5a7f9a', 0.4);
        q.nimm(
          rohr(
            [
              [0, 0, 0],
              [-0.12, 0.01, 0],
              [-0.26, 0, 0],
            ],
            0.045,
            { seg: 12 },
          ),
          m,
        );
        for (const a of [0, 120, 240])
          q.nimm(unruhe(kugel(0.13, [1.3, 0.85, 0.85], 26), 0.03, 7, a + 2), m, [
            -0.4,
            0.085 * Math.cos(a * GRAD),
            0.085 * Math.sin(a * GRAD),
          ]);
      },
      [HX - 0.06, Y + 0.45, 0.05],
    ),
    anti = teil(g, (q) => {
      const m = lack('#d8a441', 0.4);
      q.nimm(stab([-0.42, 0, 0], [-0.18, 0, 0], 0.045, 14), m);
      for (const s of [-1, 1])
        q.nimm(stab([-0.18, 0, 0], [0.04, s * 0.17, 0], 0.045, 14), m).nimm(kugel(0.052, [1, 1, 1], 16), m, [
          0.04,
          s * 0.17,
          0,
        ]);
      q.nimm(kugel(0.05, [1, 1, 1], 16), m, [-0.18, 0, 0]).nimm(
        kugel(0.045, [1, 1, 1], 16),
        m,
        [-0.42, 0, 0],
      );
    }),
    text = bildtext(g);
  const stelle = (s: number): void => {
    const auf = weich((s - 0.1) / 0.22),
      lauf = klemme((s - 0.32) / 0.42, 0, 1),
      st = weich((s - 0.74) / 0.1),
      ab = weich((s - 0.88) / 0.12),
      pr = faden(8 + lauf * (NR - 18));
    lnp.visible = staender.visible = s < 0.33;
    lnp.scale.setScalar(Math.max(0.001, 1 - weich((s - 0.22) / 0.12)));
    for (let i = 0; i < NR; i++) {
      const f = weich((auf * 1.6 - (1 - i / NR) * 0.6) / 1),
        a = knaeuel[i]!,
        e = faden(i),
        q = streu[i]!,
        weg = ab > 0 && q[3] < ab * 0.9;
      rna.setze(
        i,
        weg
          ? null
          : [
              a[0] + (e[0] - a[0]) * f + q[0] * 0.7 * ab,
              a[1] + (e[1] - a[1]) * f + q[1] * 0.5 * ab - 0.1 * ab,
              a[2] + (e[2] - a[2]) * f + q[2] * 0.6 * ab,
            ],
        1 - 0.3 * ab,
      );
    }
    rib.visible = s > 0.2;
    rib.position.set(pr[0], pr[1] + 0.02 + 1.1 * (1 - weich((s - 0.2) / 0.12)), pr[2]);
    const n = Math.round(lauf * NA);
    for (let i = 0; i < NA; i++) {
      const q = gang[Math.max(0, n - 1 - i)]!;
      kette.setze(
        i,
        i < n && st < 0.98
          ? [
              pr[0] + q[0] + (HX - 0.45 - pr[0] - q[0]) * st,
              pr[1] + 0.45 + q[1] + (Y + 0.45 - pr[1] - 0.45 - q[1]) * st,
              0.1 + q[2],
            ]
          : null,
        1 - 0.5 * st,
      );
    }
    stachel.visible = st > 0.3;
    stachel.scale.setScalar(Math.max(0.01, st));
    anti.visible = ab > 0.02;
    anti.position.set(HX - 0.62 - 0.5 * (1 - ab), Y + 0.47 + 0.35 * (1 - ab), 0.05);
    anti.rotation.z = -0.5 * (1 - ab);
    text(
      s < 0.1
        ? 'Ein Fetttröpfchen trägt die Bauanleitung'
        : s < 0.32
          ? 'In der Zelle geht es auf, die RNA kommt frei'
          : s < 0.74
            ? 'Das Ribosom liest und knüpft das Eiweiß'
            : s < 0.88
              ? 'Auf der Zellhaut steht der Stachel des Virus'
              : 'Die Abwehr lernt ihn kennen, die RNA zerfällt',
    );
  };
  stelle(0.21);
  return {
    gruppe: g,
    blick: [0.02, 0.24, 1],
    regler: { name: 'Vom Tröpfchen zur Abwehr', wert: 0.21, stelle },
    hinweis:
      'Stark vereinfacht und nicht maßstäblich. Rot ist die RNA, blau das Eiweiß, golden der Antikörper. Das Erbgut im Zellkern bleibt unberührt.',
  };
};

const exponate: Record<string, Exponatbau> = {
  smartphone,
  'mobile-money': mobileMoney,
  gpu,
  windrad,
  elektroauto,
  'pv-skalierung': pvSkalierung,
  'deep-learning': deepLearning,
  crispr,
  sprachmodell,
  euv,
  quantencomputer,
  mrna,
};
export default exponate;
