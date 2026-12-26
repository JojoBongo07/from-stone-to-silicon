import * as THREE from 'three';
import { zahl } from '../core/time.ts';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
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
  unruhe,
  zyl,
  type P2,
  type V3,
} from '../three/kit.ts';
import { stab } from '../three/landschaft.ts';
import { stoff } from '../three/stoff.ts';
import { ATOME, BINDUNGEN, BRUECKE } from './daten/artemisinin.ts';
import type { Exponatbau } from './index.ts';
import { alu, guss, holz, klar, kupfer, lack, matt, messing, nord, schwarz, stahl } from './stoffe.ts';
import { Faeden, Schwarm, anzeige, bildtext, liegend, linie, schirm, schrift, teil, weich } from './teile.ts';

const gold = (): THREE.Material =>
  stoff('metall', { farbe: '#d9b25a', farbe2: '#a8823a', p: [0.1, 0, 0, 0], rau: 0.28, metall: 0.75 });
const dunkelholz = (): THREE.Material => holz('#3b3a3c', '#29282a');
const TINTE = '#2a2219',
  ROT = '#a8321f',
  BLAU = '#3f5a6a',
  PAPIER = '#efe8d6';
/** Leuchtender Werkstoff, dessen Stärke sich ändern lässt */
const leuchte = (f: string, e = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: e, roughness: 0.4 });

const internet: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    hz = dunkelholz(),
    W = 'LOGIN',
    H = 0.62;
  const KN: P2[] = [
    [-1.95, 0],
    [-1.12, -0.72],
    [-1.02, 0.6],
    [-0.12, -0.06],
    [0.05, -0.92],
    [0.12, 0.86],
    [1.0, -0.56],
    [1.05, 0.48],
    [1.95, 0],
  ];
  const KA: P2[] = [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [1, 4],
      [2, 5],
      [3, 6],
      [3, 7],
      [4, 6],
      [5, 7],
      [6, 8],
      [7, 8],
    ],
    AUS = [3, 6, 1, 5];
  b.nimm(kasten(4.9, 0.1, 2.6, 0.02), hz, [0, 0.05, 0]);
  const kabel = lack('#8d9698', 0.5),
    schrank = lack('#c9ccc6', 0.5),
    klappe = lack('#5d686c', 0.5);
  for (const [i, k] of KA)
    b.nimm(stab([KN[i]![0], 0.13, KN[i]![1]], [KN[k]![0], 0.13, KN[k]![1]], 0.018, 8), kabel);
  g.add(b.fertig());
  // Vermittlungsrechner: Schränke mit Lampen, Sender und Empfänger größer
  const lampen: THREE.MeshStandardMaterial[] = [],
    koerper: THREE.Group[] = [];
  KN.forEach(([x, z], i) => {
    const gross = i === 0 || i === 8,
      h = gross ? H * 1.25 : H,
      l = leuchte('#e8c878', 0.35);
    lampen.push(l);
    koerper.push(
      teil(
        g,
        (q) => {
          q.nimm(kasten(0.34, h, 0.3, 0.02), gross ? klappe : schrank, [0, h / 2, 0]).nimm(
            kasten(0.28, h * 0.3, 0.02, 0.004),
            klappe,
            [0, h * 0.72, 0.15],
          );
          for (let k = 0; k < 6; k++)
            q.nimm(kugel(0.018, [1, 1, 0.6], 12), l, [
              -0.09 + (k % 3) * 0.09,
              h * (0.78 - Math.floor(k / 3) * 0.12),
              0.165,
            ]);
        },
        [x, 0.1, z],
      ),
    );
  });
  // Fünf Pakete, jedes mit Nummer und einem Buchstaben
  const pakete = W.split('').map((l, i) => {
    const o = teil(g, (q) => void q.nimm(kasten(0.3, 0.24, 0.3, 0.02), lack('#d8c9a2', 0.7), [0, 0, 0])),
      bild = (dreh: number): void => {
        const s = schirm(0.28, dreh ? 0.28 : 0.22, 160, { grund: PAPIER });
        s.mesh.rotation.x = -dreh;
        s.mesh.position.set(0, dreh ? 0.1215 : 0, dreh ? 0 : 0.1515);
        o.add(s.mesh);
        s.male((c, B, HH) => {
          c.fillStyle = PAPIER;
          c.fillRect(0, 0, B, HH);
          c.fillStyle = TINTE;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          schrift(c, HH * 0.78, 700);
          c.fillText(l, B * 0.56, HH * 0.55);
          c.fillStyle = ROT;
          schrift(c, HH * 0.32, 700);
          c.fillText(String(i + 1), B * 0.15, HH * 0.24);
        });
      };
    bild(0);
    bild(Math.PI / 2);
    return o;
  });
  const text = bildtext(g),
    z = zufall(41),
    los = W.split('').map(() => z()),
    warte = W.split('').map(() => z());
  let wege: number[][] = [],
    aus = 0;
  const suche = (weg: number[], raus: Set<number>, alle: number[][]): void => {
    const e = weg[weg.length - 1]!;
    if (e === 8) {
      alle.push([...weg]);
      return;
    }
    for (const [i, k] of KA) {
      const n = i === e ? k : k === e ? i : -1;
      if (n > e && !raus.has(n) && !weg.includes(n)) suche([...weg, n], raus, alle);
    }
  };
  const P = 7.2,
    setze = (t: number): void => {
      const u = ((t % P) + P) % P;
      pakete.forEach((o, i) => {
        const weg = wege[i],
          start = 0.25 + i * 0.5,
          q = u - start;
        o.visible = u < P - 0.3;
        if (!weg) {
          o.position.set(-1.95 + (i - 2) * 0.33, 1.05, 0.02);
          return;
        }
        const dauer = weg.length > 4 ? 0.72 : 0.62,
          halt = 0.12 + warte[i]! * 0.5,
          schritte = weg.length - 1,
          zeit = q - (q > dauer ? halt : 0),
          k = klemme(zeit / dauer, 0, schritte);
        if (q < 0) {
          o.position.set(-1.95 + (i - 2) * 0.33, 1.05, 0.02);
          return;
        }
        const e = Math.min(schritte - 1, Math.floor(k)),
          f = weich(k - e),
          [x0, z0] = KN[weg[e]!]!,
          [x1, z1] = KN[weg[e + 1]!]!,
          da = klemme((zeit - schritte * dauer) / 0.35, 0, 1),
          y = 0.1 + H + 0.16 + 0.18 * Math.sin(Math.PI * f);
        o.position.set(
          THREE.MathUtils.lerp(x0 + (x1 - x0) * f, 1.95 + (i - 2) * 0.33, weich(da)),
          THREE.MathUtils.lerp(y, 1.05, weich(da)),
          THREE.MathUtils.lerp(z0 + (z1 - z0) * f, 0.02, weich(da)),
        );
      });
      lampen.forEach(
        (l, i) =>
          (l.emissiveIntensity = AUS.slice(0, aus).includes(i)
            ? 0
            : 0.18 + 0.3 * Math.max(0, Math.sin(t * 7 + i * 2.1))),
      );
    };
  const stelle = (s: number): void => {
    aus = Math.round(s * 4);
    const raus = new Set(AUS.slice(0, aus)),
      alle: number[][] = [];
    suche([0], raus, alle);
    wege = alle.length
      ? W.split('').map((_, i) => alle[Math.floor(((i + los[i]!) / 5) * alle.length * 0.999)]!)
      : [];
    koerper.forEach((o, i) => {
      const k = raus.has(i);
      o.rotation.z = k ? 1.45 : 0;
      o.position.y = k ? 0.27 : 0.1;
    });
    lampen.forEach((l, i) => l.color.set(raus.has(i) ? '#4a4234' : '#e8c878'));
    text(
      [
        'Jedes Paket sucht sich seinen eigenen Weg',
        'Ein Knoten fällt aus, die Pakete gehen außen herum',
        'Zwei Knoten weg: Es bleibt ein einziger Weg',
        'Drei Knoten weg, und LOGIN kommt trotzdem an',
        'Kein Weg mehr: Die Pakete warten',
      ][aus]!,
    );
    setze(3);
  };
  stelle(0.25);
  return {
    gruppe: g,
    blick: [0.04, 0.6, 1],
    laeuft: true,
    takt: (_d, t) => (setze(t), true),
    regler: { name: 'Knoten abschalten', wert: 0.25, stelle },
    hinweis:
      'Die Nummer auf jedem Paket sagt dem Empfänger, an welche Stelle es gehört. Die Reihenfolge der Ankunft ist deshalb gleichgültig.',
  };
};

const mikroprozessor: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    X = -0.95,
    au = gold(),
    keramik = stoff('glatt', { farbe: '#d9d6cc', rau: 0.75 }),
    Y = 0.46;
  // Gehäuse aus Keramik mit sechzehn Beinen, Deckel abgenommen
  const LO = 0.72,
    loch: P2[] = [
      [-LO, LO],
      [LO, LO],
      [LO, -LO],
      [-LO, -LO],
    ];
  b.nimm(
    extr(
      [
        [-1.5, -0.95],
        [1.5, -0.95],
        [1.5, 0.95],
        [-1.5, 0.95],
      ],
      0.22,
      { fase: 0.012, loecher: [loch] },
    ),
    keramik,
    [X, Y + 0.11, 0],
    [-90, 0, 0],
  ).nimm(kasten(3.0, 0.16, 1.9, 0.012), keramik, [X, Y - 0.08, 0]);
  b.nimm(
    extr(
      [
        [-0.82, -0.82],
        [0.82, -0.82],
        [0.82, 0.82],
        [-0.82, 0.82],
      ],
      0.012,
      { loecher: [loch] },
    ),
    au,
    [X, Y + 0.228, 0],
    [-90, 0, 0],
  );
  for (let i = 0; i < 8; i++)
    for (const q of [-1, 1]) {
      const x = X - 1.3 + i * 0.372;
      b.nimm(kasten(0.16, 0.035, 0.12, 0.004), au, [x, Y, q * 1.0])
        .nimm(kasten(0.16, 0.26, 0.035, 0.004), au, [x, Y - 0.12, q * 1.05])
        .nimm(
          extr(
            [
              [-0.08, 0.06],
              [0.08, 0.06],
              [0.03, -0.32],
              [-0.03, -0.32],
            ],
            0.03,
          ),
          au,
          [x, Y - 0.2, q * 1.05],
        );
    }
  // Goldfäden vom Rand zum Chip
  for (let i = 0; i < 16; i++) {
    const w = (i / 16) * Math.PI * 2 + 0.2,
      r = 1 / Math.max(Math.abs(Math.cos(w)), Math.abs(Math.sin(w))),
      p = (q: number, y: number): V3 => [X + q * r * Math.cos(w), y, q * r * Math.sin(w)];
    b.nimm(
      rohr([p(0.54, Y + 0.075), p(0.59, Y + 0.17), p(0.66, Y + 0.13), p(0.7, Y + 0.06)], 0.007, { seg: 6 }),
      au,
    ).nimm(kasten(0.06, 0.008, 0.06, 0.002), au, p(0.675, Y + 0.045));
  }
  b.nimm(kasten(1.18, 0.05, 1.18, 0.004), stoff('glatt', { farbe: '#5a6670', rau: 0.2, metall: 0.5 }), [
    X,
    Y + 0.035,
    0,
  ]);
  g.add(b.fertig());
  // Das Siliziumplättchen mit seinen Arbeitsbereichen
  const FELD: [string, number, number, number, number][] = [
    ['Adresse', 0.06, 0.06, 0.4, 0.3],
    ['Befehl', 0.5, 0.06, 0.44, 0.3],
    ['Rechnen', 0.06, 0.41, 0.52, 0.32],
    ['Register', 0.62, 0.41, 0.32, 0.53],
    ['Takt', 0.06, 0.78, 0.52, 0.16],
  ];
  const chip = schirm(1.14, 1.14, 1100, { rau: 0.35, metall: 0.15 }),
    male = anzeige(g, 1.75, 1.5, 900, [1.65, 1.25, -0.75], -10),
    text = bildtext(g),
    z = zufall(9);
  chip.mesh.rotation.x = -Math.PI / 2;
  chip.mesh.position.set(X, Y + 0.0685, 0);
  g.add(chip.mesh);
  const bahnen = Array.from({ length: 560 }, () => [z(), z(), z(), z(), z()] as const);
  const PROG = ['Lade 0', 'Zähle 4 dazu', 'Kleiner als 12? Zurück zu 2', 'Zeig das Ergebnis'];
  type Schritt = { zeile: number; feld: number; acc: number; sage: string };
  const lauf: Schritt[] = [];
  {
    let pc = 0,
      a = 0,
      n = 0;
    while (n++ < 40) {
      lauf.push({ zeile: pc, feld: 0, acc: a, sage: `Befehl ${pc + 1} aus dem Speicher holen` });
      if (pc === 0) {
        a = 0;
        lauf.push({ zeile: 0, feld: 3, acc: a, sage: 'Null ins Register legen' });
        pc = 1;
      } else if (pc === 1) {
        lauf.push({ zeile: 1, feld: 2, acc: a + 4, sage: `Rechnen: ${a} plus 4 ist ${a + 4}` });
        a += 4;
        pc = 2;
      } else if (pc === 2) {
        const ja = a < 12;
        lauf.push({
          zeile: 2,
          feld: 1,
          acc: a,
          sage: ja ? `${a} ist kleiner als 12, also zurück` : '12 ist nicht kleiner als 12, also weiter',
        });
        pc = ja ? 1 : 3;
      } else {
        lauf.push({ zeile: 3, feld: 3, acc: a, sage: 'Fertig, auf der Anzeige steht 12' });
        break;
      }
    }
  }
  const stelle = (s: number): void => {
    const q = lauf[Math.round(s * (lauf.length - 1))]!;
    chip.male((c, B) => {
      c.fillStyle = '#4b5a63';
      c.fillRect(0, 0, B, B);
      FELD.forEach(([n, x, y, w, h], i) => {
        const an = i === q.feld || i === 4;
        c.save();
        c.beginPath();
        c.rect(x * B, y * B, w * B, h * B);
        c.clip();
        c.fillStyle = an && i !== 4 ? '#e9cf8e' : ['#7d8f8a', '#8a8672', '#74868f', '#8b7f86', '#7c8579'][i]!;
        c.fillRect(0, 0, B, B);
        for (const [a, d, l, e, k] of bahnen) {
          c.fillStyle =
            an && i !== 4
              ? `rgba(110,70,20,${0.1 + e * 0.22})`
              : `rgba(${k > 0.5 ? '225,235,232' : '25,35,45'},${0.08 + e * 0.2})`;
          const L = B * (0.02 + l * 0.12);
          if (k > 0.42) c.fillRect(a * B, Math.round(d * 110) * (B / 110), L, B * 0.0042);
          else c.fillRect(Math.round(a * 110) * (B / 110), d * B, B * 0.0042, L);
        }
        c.restore();
        c.strokeStyle = 'rgba(20,28,34,.7)';
        c.lineWidth = B * 0.007;
        c.strokeRect(x * B, y * B, w * B, h * B);
        c.fillStyle = an && i !== 4 ? '#3a2408' : '#f2f4f2';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, B * 0.068, 700);
        c.fillText(n, (x + w / 2) * B, (y + h / 2) * B);
      });
    });
    male((c, B, H) => {
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      PROG.forEach((t, i) => {
        const y = H * (0.12 + i * 0.145),
          an = i === q.zeile;
        if (an) {
          c.fillStyle = '#ddc48a';
          c.fillRect(B * 0.035, y - H * 0.062, B * 0.93, H * 0.124);
        }
        c.fillStyle = an ? ROT : '#8a7a60';
        schrift(c, H * 0.066, 700);
        c.fillText(String(i + 1), B * 0.075, y);
        c.fillStyle = TINTE;
        schrift(c, H * 0.066, an ? 700 : 500);
        c.fillText(t, B * 0.155, y);
      });
      c.strokeStyle = 'rgba(42,34,25,.3)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(B * 0.05, H * 0.665);
      c.lineTo(B * 0.95, H * 0.665);
      c.stroke();
      c.fillStyle = TINTE;
      schrift(c, H * 0.07, 500);
      c.fillText('Register', B * 0.075, H * 0.83);
      schrift(c, H * 0.2, 700);
      c.textAlign = 'right';
      c.fillText(String(q.acc), B * 0.62, H * 0.835);
      schrift(c, H * 0.1, 600);
      c.fillText(q.acc.toString(2).padStart(4, '0'), B * 0.93, H * 0.835);
    });
    text(q.sage);
  };
  stelle(0.36);
  return {
    gruppe: g,
    blick: [0.02, 0.8, 1],
    naehe: 0.92,
    regler: { name: 'Schritt für Schritt', wert: 0.36, stelle },
    hinweis:
      'Gehäuse nach dem Vorbild des Intel 4004, stark vergrößert und ohne Deckel. Die Bereiche auf dem Silizium sind schematisch. Ein echter 4004 schaffte rund 90 000 solcher Befehle in der Sekunde.',
  };
};

const lcd: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    Y = 0.95,
    N = 9,
    hz = dunkelholz(),
    glas = klar('#cfe2e4', 0.2),
    R = 0.62;
  b.nimm(kasten(4.9, 0.12, 1.3, 0.02), hz, [0, 0.06, 0])
    .nimm(kasten(4.9, 0.03, 0.05, 0.004), messing(), [0, 0.135, 0.35])
    .nimm(kasten(4.9, 0.03, 0.05, 0.004), messing(), [0, 0.135, -0.35]);
  // Lampe links
  const birne = leuchte('#fff0c8', 0.9);
  b.nimm(
    dreh(
      kurve(
        [
          [0.12, 0],
          [0.18, 0.08],
          [0.36, 0.34],
          [0.4, 0.42],
        ],
        20,
      ),
      40,
    ),
    guss('#4b545a'),
    [-2.42, Y, 0],
    [0, 0, -90],
  )
    .nimm(kugel(0.17, [1, 1, 1], 32), birne, [-2.16, Y, 0])
    .nimm(stab([-2.36, 0.1, 0], [-2.36, Y - 0.1, 0], 0.035, 14), messing());
  // Zwei Filter: Gitter senkrecht und waagerecht, beide mit Fuß
  const gitter = (x: number, quer: boolean): void => {
    b.nimm(ring(R + 0.05, 0.045, 60, 12), guss('#3a4247'), [x, Y, 0], [0, 90, 0])
      .nimm(kasten(0.06, Y - R - 0.12, 0.12, 0.01), guss('#3a4247'), [x, (Y - R) / 2 + 0.04, 0])
      .nimm(kasten(0.2, 0.06, 0.5, 0.01), guss('#3a4247'), [x, 0.16, 0]);
    for (let i = -8; i <= 8; i++) {
      const q = (i / 9) * R,
        l = Math.sqrt(R * R - q * q);
      b.nimm(
        quer ? stab([x, Y + q, -l], [x, Y + q, l], 0.011, 6) : stab([x, Y - l, q], [x, Y + l, q], 0.011, 6),
        stahl(),
      );
    }
  };
  gitter(-1.55, false);
  gitter(1.55, true);
  for (const x of [-1.12, 1.12])
    b.nimm(kasten(0.05, 1.5, 1.3, 0.01), glas, [x, Y, 0]).nimm(kasten(0.14, 0.12, 0.5, 0.01), messing(), [
      x,
      0.16,
      0,
    ]);
  // Schirm rechts: der Bildpunkt
  b.nimm(kasten(0.06, 1.36, 1.36, 0.02), guss('#2b3136'), [2.32, Y, 0]).nimm(
    kasten(0.1, 0.22, 0.4, 0.01),
    guss('#2b3136'),
    [2.32, 0.2, 0],
  );
  g.add(b.fertig());
  const punkt = new THREE.Mesh(zyl(0.5, 0.5, 0.02, 60).rotateZ(Math.PI / 2), leuchte('#fff2cc', 0.5));
  punkt.position.set(2.28, Y, 0);
  g.add(punkt);
  // Moleküle: neun Lagen zu je zwölf Stäbchen
  const ORTE: P2[] = [];
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 4; k++)
      if (!((i === 0 || i === 3) && (k === 0 || k === 3))) ORTE.push([(i - 1.5) * 0.3, (k - 1.5) * 0.3]);
  const mol = new THREE.InstancedMesh(
      kugel(0.1, [0.32, 1.25, 0.32], 20),
      lack('#8fb8b4', 0.35),
      N * ORTE.length,
    ),
    pfeil = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.024, 0.024, 1, 12),
      leuchte('#f0c85a', 0.35),
      N + 4,
    ),
    spitze = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.066, 0.14, 18),
      leuchte('#f0c85a', 0.35),
      2 * (N + 4),
    ),
    o = new THREE.Object3D(),
    text = bildtext(g);
  mol.castShadow = true;
  g.add(mol, pfeil, spitze);
  const dreh2 = new THREE.Quaternion(),
    kipp = new THREE.Quaternion(),
    XA = new THREE.Vector3(1, 0, 0),
    ZA = new THREE.Vector3(0, 0, 1);
  const zeichne = (i: number, x: number, w: number, l: number): void => {
    o.position.set(x, Y, 0);
    o.quaternion.setFromAxisAngle(XA, w);
    o.scale.set(l > 0.02 ? 1 : 0, l, l > 0.02 ? 1 : 0);
    o.updateMatrix();
    pfeil.setMatrixAt(i, o.matrix);
    for (const s of [0, 1]) {
      const v = new THREE.Vector3(0, (s ? -1 : 1) * (l / 2 + 0.03), 0).applyAxisAngle(XA, w);
      o.position.set(x + v.x, Y + v.y, v.z);
      o.quaternion.setFromAxisAngle(XA, w + (s ? Math.PI : 0));
      o.scale.setScalar(l > 0.05 ? 1 : 0);
      o.updateMatrix();
      spitze.setMatrixAt(i * 2 + s, o.matrix);
    }
  };
  const stelle = (s: number): void => {
    const U = s * 5,
      auf = weich((U - 1.2) / 2.2),
      ende = (Math.PI / 2) * (1 - auf),
      hell = Math.sin(ende) ** 2;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1),
        x = -0.92 + 1.84 * u,
        w = (Math.PI / 2) * u,
        nah = Math.min(1, 1.25 * Math.sin(Math.PI * u) + 0.06);
      dreh2.setFromAxisAngle(XA, w);
      // Unter Spannung stellen sich die Stäbchen in Richtung des Lichts, am Glas bleiben sie liegen
      kipp.setFromAxisAngle(ZA, -(Math.PI / 2) * auf * nah);
      ORTE.forEach(([y, z], k) => {
        o.position.set(x, Y + y, z);
        o.quaternion.copy(dreh2).multiply(kipp);
        o.scale.setScalar(1);
        o.updateMatrix();
        mol.setMatrixAt(i * ORTE.length + k, o.matrix);
      });
      zeichne(2 + i, x, w * (1 - auf), i % 2 ? 0 : 0.62);
    }
    zeichne(0, -1.82, Math.PI / 4, 0.4);
    zeichne(1, -1.33, 0, 0.62);
    zeichne(N + 2, 1.33, ende, 0.62);
    zeichne(N + 3, 1.95, Math.PI / 2, 0.62 * Math.sqrt(hell));
    for (const m of [mol, pfeil, spitze]) m.instanceMatrix.needsUpdate = true;
    const p = punkt.material;
    p.color.setRGB(0.07 + 0.93 * hell, 0.075 + 0.87 * hell, 0.08 + 0.68 * hell);
    p.emissive.copy(p.color);
    p.emissiveIntensity = 0.5 * hell;
    text(
      `${zahl(U, 1)} Volt: ${hell > 0.8 ? 'Das Licht wird gedreht und passt durch' : hell > 0.15 ? 'Die Stäbchen richten sich auf' : 'Das Licht bleibt am zweiten Gitter hängen'}`,
    );
  };
  stelle(0);
  return {
    gruppe: g,
    blick: [-0.62, 0.36, 1],
    naehe: 0.92,
    regler: { name: 'Spannung', wert: 0, stelle },
    hinweis:
      'Die gelben Pfeile zeigen, in welcher Richtung das Licht schwingt. Eine echte Schicht ist wenige Tausendstel Millimeter dick und enthält Tausende Lagen von Molekülen.',
  };
};

const mobiltelefon: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    beige = lack('#d8d2bf', 0.5),
    sw = schwarz(),
    X = -1.75;
  // Das erste Handgerät, aufgestellt
  b.nimm(kasten(0.95, 0.14, 0.85, 0.02), dunkelholz(), [X, 0.07, 0]);
  const T = teil(
    g,
    (q) => {
      q.nimm(extr(rundeck(0.5, 1.56, 0.06), 0.42, { fase: 0.02 }), beige, [0, 0.8, 0])
        .nimm(kasten(0.52, 0.34, 0.54, 0.05), beige, [0, 1.42, 0.04])
        .nimm(kasten(0.52, 0.3, 0.52, 0.05), beige, [0, 0.17, 0.03])
        .nimm(zyl(0.045, 0.03, 0.72, 20), sw, [-0.13, 1.95, -0.12]);
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 3; k++)
          q.nimm(kasten(0.075, 0.012, 0.02, 0.002), sw, [0, 1.34 + i * 0.035, 0.315], [0, 0, 0], [3.4, 1, 1]);
    },
    [X, 0.14, 0],
  );
  const feld = schirm(0.4, 0.84, 420, { grund: '#2b2e30', leuchtet: 0.12 });
  feld.mesh.position.set(0, 0.77, 0.216);
  T.add(feld.mesh);
  // Tisch mit sechseckigen Funkzellen in drei Frequenzen
  const R = 0.46,
    MX = 0.95,
    F = ['#566c72', '#776a49', '#62566c'],
    hex = (r: number): P2[] =>
      Array.from({ length: 6 }, (_, i): P2 => [
        r * Math.cos((i * Math.PI) / 3 + Math.PI / 6),
        r * Math.sin((i * Math.PI) / 3 + Math.PI / 6),
      ]),
    zellen: { x: number; z: number; f: number }[] = [];
  for (let q = -2; q <= 2; q++)
    for (let r = -1; r <= 1; r++) {
      const x = Math.sqrt(3) * R * (q + (r & 1 ? 0.5 : 0)),
        z = 1.5 * R * r;
      if (r === 0 || q < 2) zellen.push({ x: MX + x, z, f: (((q - (r - (r & 1)) / 2 - r) % 3) + 3) % 3 });
    }
  b.nimm(kasten(4.05, 0.1, 2.3, 0.02), dunkelholz(), [MX, 0.05, 0]);
  g.add(b.fertig());
  const platten = zellen.map((q) => {
    const m = new THREE.MeshStandardMaterial({
      color: F[q.f]!,
      emissive: F[q.f]!,
      emissiveIntensity: 0,
      roughness: 0.75,
    });
    teil(g, (p) => void p.nimm(extr(hex(R * 0.965), 0.07, { fase: 0.006 }), m, [0, 0.035, 0], [-90, 0, 0]), [
      q.x,
      0.1,
      q.z,
    ]);
    return m;
  });
  const mb = new Bau();
  for (const q of zellen) {
    mb.nimm(stab([q.x, 0.16, q.z - 0.1], [q.x, 0.72, q.z - 0.1], 0.012, 8), stahl());
    for (const a of [0, 120, 240])
      mb.nimm(
        kasten(0.02, 0.13, 0.05, 0.004),
        lack('#e4e5e0', 0.4),
        [q.x + 0.045 * Math.cos(a * GRAD), 0.68, q.z - 0.1 + 0.045 * Math.sin(a * GRAD)],
        [0, -a, 0],
      );
  }
  g.add(mb.fertig());
  const PFAD = new THREE.CatmullRomCurve3(
    [
      [-1.85, 0.62],
      [-1.1, 0.42],
      [-0.45, 0.02],
      [0.2, 0.18],
      [0.75, -0.3],
      [1.35, -0.42],
      [1.9, -0.1],
    ].map(([x, z]) => new THREE.Vector3(MX + x! * 0.98, 0.178, z)),
  );
  g.add(
    teil(g, (q) => {
      const p = PFAD.getPoints(60);
      for (let i = 0; i < 60; i++)
        q.nimm(
          stab([p[i]!.x, 0.176, p[i]!.z], [p[i + 1]!.x, 0.176, p[i + 1]!.z], 0.05, 6).scale(1, 1, 1),
          matt('#3a3f42'),
          [0, 0, 0],
        );
    }),
  );
  g.children[g.children.length - 1]!.scale.y = 1;
  const auto = teil(g, (q) => {
    q.nimm(kasten(0.3, 0.08, 0.15, 0.02), lack('#c43a24', 0.35), [0, 0.075, 0]).nimm(
      kasten(0.17, 0.07, 0.13, 0.02),
      stoff('glatt', { farbe: '#2b3a42', rau: 0.15, metall: 0.3 }),
      [-0.01, 0.14, 0],
    );
    for (const x of [-0.09, 0.09])
      for (const z of [-0.07, 0.07]) q.nimm(zyl(0.035, 0.035, 0.025, 16), sw, [x, 0.035, z], [90, 0, 0]);
  });
  const wellen = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.012, 8, 60).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#f2e2b0', transparent: true, opacity: 0.6, depthWrite: false }),
      );
      m.userData.unberuecksichtigt = true;
      g.add(m);
      return m;
    }),
    strahl = new Faeden(1, 0.008, new THREE.MeshBasicMaterial({ color: '#f2e2b0' }));
  strahl.netz.userData.unberuecksichtigt = true;
  g.add(strahl.netz);
  const text = bildtext(g);
  let sieger = 0;
  const male = (zelle: number): void =>
    feld.male((c, B, H) => {
      c.fillStyle = '#26292b';
      c.fillRect(0, 0, B, H);
      c.fillStyle = '#ff6a4a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.1, 700);
      c.fillText(`Zelle ${zelle}`, B / 2, H * 0.09);
      'ABC1 2 3 4 5 6 7 8 9 * 0 # '
        .slice(3)
        .trim()
        .split(' ')
        .forEach((t, i) => {
          const x = B * (0.2 + (i % 3) * 0.3),
            y = H * (0.27 + Math.floor(i / 3) * 0.155);
          c.fillStyle = '#e6e0cf';
          c.fillRect(x - B * 0.12, y - H * 0.055, B * 0.24, H * 0.11);
          c.fillStyle = '#26292b';
          schrift(c, H * 0.075, 700);
          c.fillText(t, x, y + H * 0.004);
        });
      for (let i = 0; i < 3; i++) {
        c.fillStyle = '#a9a392';
        c.fillRect(B * (0.08 + i * 0.3), H * 0.9, B * 0.24, H * 0.06);
      }
    });
  const laufe = (t: number): void =>
    wellen.forEach((m, i) => {
      const u = (t * 0.55 + i / 3) % 1,
        q = zellen[sieger]!;
      m.position.set(q.x, 0.7, q.z - 0.1);
      m.scale.setScalar(0.05 + u * 0.42);
      m.material.opacity = 0.65 * (1 - u);
    });
  const stelle = (s: number): void => {
    const p = PFAD.getPointAt(klemme(s, 0, 1)),
      v = PFAD.getTangentAt(klemme(s, 0, 1)),
      d = zellen.map((q, i) => ({ i, d: Math.hypot(q.x - p.x, q.z - p.z) })).sort((a, c) => a.d - c.d);
    auto.position.set(p.x, 0.215, p.z);
    auto.rotation.y = -Math.atan2(v.z, v.x);
    sieger = d[0]!.i;
    platten.forEach((m, i) => (m.emissiveIntensity = i === sieger ? 0.55 : 0));
    const q = zellen[sieger]!;
    strahl.setze(0, [q.x, 0.7, q.z - 0.1], [p.x, 0.36, p.z]);
    male(sieger + 1);
    const knapp = d[1]!.d - d[0]!.d < 0.13;
    text(
      knapp
        ? `Zelle ${sieger + 1} und Zelle ${d[1]!.i + 1} sind fast gleich stark, gleich wird gewechselt`
        : `Das Gespräch läuft über Zelle ${sieger + 1}`,
    );
    laufe(0.7);
  };
  stelle(0.62);
  return {
    gruppe: g,
    blick: [0.02, 0.62, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Fahren', wert: 0.62, stelle },
    hinweis:
      'Gleiche Farbe heißt gleiche Frequenz. Benachbarte Zellen haben immer verschiedene Farben, deshalb stören sie sich nicht. Links das Motorola-Gerät, dessen Vorläufer 1973 den ersten Anruf machte.',
  };
};

const gui: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    hz = holz('#8c6440', '#6a4629');
  b.nimm(kasten(4.6, 0.1, 2.5, 0.02), holz('#6b5a48', '#4a3c30'), [0, 0.05, 0]);
  // Bildschirm im Hochformat auf seinem Rechner
  const kiste = lack('#d5cfbd', 0.55);
  b.nimm(kasten(1.75, 2.0, 0.9, 0.06), kiste, [0.85, 1.42, -0.5])
    .nimm(kasten(1.0, 0.3, 0.7, 0.03), kiste, [0.85, 0.25, -0.5])
    .nimm(kasten(1.35, 1.72, 0.04, 0.02), schwarz(), [0.85, 1.45, -0.04]);
  g.add(b.fertig());
  const bild = schirm(1.24, 1.6, 820, { rau: 0.25, leuchtet: 0.75 });
  bild.mesh.position.set(0.85, 1.45, -0.014);
  g.add(bild.mesh);
  // Die Maus: Holzklotz, roter Knopf, zwei Metallräder über Kreuz
  const maus = teil(g, (q) => {
      q.nimm(kasten(0.62, 0.36, 0.86, 0.02), hz, [0, 0.26, 0])
        .nimm(zyl(0.075, 0.08, 0.05, 30), nord(), [0.17, 0.46, -0.28])
        .nimm(zyl(0.13, 0.13, 0.022, 40), stahl(), [0.31, 0.13, 0.05], [0, 0, 90])
        .nimm(zyl(0.13, 0.13, 0.022, 40), stahl(), [-0.05, 0.13, 0.43], [90, 0, 0]);
    }),
    schnur = new Faeden(26, 0.02, schwarz());
  g.add(schnur.netz);
  const text = bildtext(g),
    W: THREE.CatmullRomCurve3 = new THREE.CatmullRomCurve3(
      [
        [0.52, 0.52],
        [0.2, 0.26],
        [0.17, 0.12],
        [0.46, 0.2],
        [0.74, 0.5],
        [0.6, 0.72],
        [0.82, 0.87],
      ].map(([x, y]) => new THREE.Vector3(x!, y!, 0)),
    );
  const DINGE: { n: string; x: number; y: number; w: number; h: number }[] = [
    { n: 'Ordner', x: 0.08, y: 0.06, w: 0.2, h: 0.13 },
    { n: 'Papierkorb', x: 0.74, y: 0.8, w: 0.18, h: 0.14 },
    { n: 'Fenster', x: 0.34, y: 0.12, w: 0.58, h: 0.3 },
    { n: 'Brief', x: 0.1, y: 0.42, w: 0.54, h: 0.4 },
  ];
  const stelle = (s: number): void => {
    const p = W.getPoint(klemme(s, 0, 1)),
      mx = -1.32 + (p.x - 0.5) * 1.15,
      mz = 0.36 + (p.y - 0.5) * 1.05,
      tr = DINGE.find((d) => p.x > d.x && p.x < d.x + d.w && p.y > d.y && p.y < d.y + d.h)?.n;
    maus.position.set(mx, 0.1, mz);
    const k = linie(
      [
        [mx, 0.3, mz - 0.42],
        [mx + 0.1, 0.2, mz - 0.75],
        [-0.55, 0.14, -0.62],
        [0.3, 0.2, -0.55],
      ],
      26,
    );
    for (let i = 0; i < 26; i++) schnur.setze(i, k[i]!, k[i + 1]!);
    bild.male((c, B, H) => {
      const N = (x: number): number => x * B,
        M = (y: number): number => y * H,
        st = B * 0.006;
      c.fillStyle = '#e9ece8';
      c.fillRect(0, 0, B, H);
      c.fillStyle = '#b9beba';
      for (let y = 0; y < H; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < B; x += 8) c.fillRect(x, y, 4, 4);
      c.lineWidth = st;
      c.strokeStyle = '#15191b';
      const kasten2 = (x: number, y: number, w: number, h: number, t: string, an: boolean): void => {
        c.fillStyle = '#f6f8f5';
        c.fillRect(N(x), M(y), N(w), M(h));
        c.strokeRect(N(x), M(y), N(w), M(h));
        c.fillStyle = '#15191b';
        c.fillRect(N(x), M(y), N(w), M(0.04));
        c.fillStyle = an ? '#ffe39a' : '#f6f8f5';
        c.textBaseline = 'middle';
        c.textAlign = 'left';
        schrift(c, M(0.027), 700);
        c.fillText(t, N(x + 0.02), M(y + 0.021));
      };
      kasten2(0.34, 0.12, 0.58, 0.3, 'Bild', tr === 'Fenster');
      c.save();
      c.translate(N(0.63), M(0.28));
      c.beginPath();
      c.moveTo(0, -M(0.095));
      c.bezierCurveTo(N(0.09), -M(0.06), N(0.12), M(0.04), N(0.07), M(0.09));
      c.bezierCurveTo(N(0.03), M(0.115), -N(0.04), M(0.115), -N(0.075), M(0.085));
      c.bezierCurveTo(-N(0.12), M(0.03), -N(0.08), -M(0.06), 0, -M(0.095));
      c.fillStyle = '#d3d8d3';
      c.fill();
      c.stroke();
      for (const [x0, y0, x1, y1] of [
        [-0.01, -0.07, -0.05, 0.03],
        [0.02, -0.05, 0.05, 0.05],
        [-0.05, 0.03, 0.02, 0.06],
        [0.0, -0.02, 0.05, 0.05],
      ] as const) {
        c.beginPath();
        c.moveTo(N(x0), M(y0));
        c.lineTo(N(x1), M(y1));
        c.stroke();
      }
      c.restore();
      kasten2(0.1, 0.42, 0.54, 0.4, 'Brief', tr === 'Brief');
      c.fillStyle = '#15191b';
      for (let i = 0; i < 9; i++)
        c.fillRect(
          N(0.135),
          M(0.495 + i * 0.033),
          N(i === 8 ? 0.2 : 0.46 - ((i * 37) % 9) * 0.008),
          M(0.008),
        );
      const o = tr === 'Ordner';
      c.fillStyle = o ? '#15191b' : '#f6f8f5';
      c.beginPath();
      c.moveTo(N(0.09), M(0.07));
      c.lineTo(N(0.15), M(0.07));
      c.lineTo(N(0.17), M(0.085));
      c.lineTo(N(0.27), M(0.085));
      c.lineTo(N(0.27), M(0.155));
      c.lineTo(N(0.09), M(0.155));
      c.closePath();
      c.fill();
      c.stroke();
      const q = tr === 'Papierkorb';
      c.fillStyle = q ? '#15191b' : '#f6f8f5';
      c.beginPath();
      c.moveTo(N(0.77), M(0.83));
      c.lineTo(N(0.89), M(0.83));
      c.lineTo(N(0.875), M(0.925));
      c.lineTo(N(0.785), M(0.925));
      c.closePath();
      c.fill();
      c.stroke();
      c.fillRect(N(0.76), M(0.812), N(0.14), M(0.012));
      c.strokeStyle = q ? '#f6f8f5' : '#15191b';
      for (const x of [0.805, 0.83, 0.855]) {
        c.beginPath();
        c.moveTo(N(x), M(0.845));
        c.lineTo(N(x), M(0.912));
        c.stroke();
      }
      c.fillStyle = '#15191b';
      c.strokeStyle = '#ffffff';
      c.lineWidth = st * 0.8;
      c.beginPath();
      const X0 = N(p.x),
        Y0 = M(p.y),
        e = B * 0.075;
      for (const [x, y] of [
        [0, 0],
        [0, 1],
        [0.24, 0.78],
        [0.42, 1.16],
        [0.58, 1.08],
        [0.4, 0.72],
        [0.72, 0.7],
      ] as const)
        c.lineTo(X0 + x * e, Y0 + y * e);
      c.closePath();
      c.fill();
      c.stroke();
    });
    text(tr ? `Unter dem Zeiger liegt: ${tr}` : 'Unter dem Zeiger liegt: der leere Schreibtisch');
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [-0.12, 0.38, 1],
    regler: { name: 'Maus schieben', wert: 1, stelle },
    hinweis:
      'Links Engelbarts erste Maus von 1964, ein Holzklotz mit einem Knopf. Rechts ein Bildschirm im Hochformat wie am Xerox Alto. Das Bild darauf ist nachempfunden.',
  };
};

const gentechnik: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    V = 105,
    G = 21,
    D = 0.06,
    R1 = (V * D) / (2 * Math.PI),
    R2 = ((V + G) * D) / (2 * Math.PI),
    Y = 1.72,
    HR = 0.1;
  b.nimm(
    dreh(
      kurve(
        [
          [0.62, 0],
          [0.62, 0.05],
          [0.16, 0.12],
          [0.06, 0.2],
        ],
        24,
      ),
      50,
    ),
    dunkelholz(),
  )
    .nimm(stab([0, 0.18, 0], [0, Y - R1 - 0.12, 0], 0.028, 14), messing())
    .nimm(kugel(0.06, [1, 1, 1], 20), messing(), [0, Y - R1 - 0.11, 0]);
  g.add(b.fertig());
  // Jeder Buchstabe: eine Perle am Rand und eine halbe Sprosse. Strang 1 und 2 sind versetzt geschnitten.
  const blau = lack('#7f9fb0', 0.4),
    gelb = lack('#e0b04a', 0.35),
    perlen = [new Schwarm(g, 2 * V, 0.034, blau, [0, Y, 0]), new Schwarm(g, 2 * G, 0.036, gelb, [0, Y, 0])],
    at = new Faeden(2 * V + 2 * G, 0.013, lack('#d6d0c2', 0.5)),
    gc = new Faeden(2 * V + 2 * G, 0.013, lack('#9a5a4a', 0.5)),
    z = zufall(12),
    folge = Array.from({ length: V + G + 8 }, () => z() < 0.5);
  g.add(at.netz, gc.netz);
  // Schnittstelle GAATTC: außen G und C, innen vier A und T
  for (const m of [0, V]) {
    folge[m] = folge[m + 1] = folge[m + 2] = folge[m + 3] = true;
  }
  const masse = (f: string, s: number, seed: number): THREE.Mesh => {
      const m = new THREE.Mesh(
        unruhe(kugel(s, [1.1, 0.95, 0.8], 40), 0.07, 5, seed),
        stoff('glatt', { farbe: f, rau: 0.55, deckkraft: 0.72 }),
      );
      m.userData.unberuecksichtigt = true;
      g.add(m);
      return m;
    },
    schere = masse('#8d9aa0', 0.3, 3),
    kleber = [masse('#7f9a72', 0.21, 5), masse('#7f9a72', 0.21, 8)],
    text = bildtext(g);
  const stelle = (s: number): void => {
    const auf = weich((s - 0.12) / 0.3),
      r = R1 + (R2 - R1) * auf,
      da = weich((s - 0.42) / 0.36),
      y0 = Y - (r - R1),
      weg = 1 - da;
    const ort = (k: number, strang: number, gen: boolean): [V3, V3] => {
      const a = -Math.PI / 2 + ((k - V / 2) * D) / r,
        ph = ((k / 10.5) * 2 + strang) * Math.PI,
        rr = r + HR * Math.cos(ph),
        m: V3 = [r * Math.cos(a), y0 + r * Math.sin(a), 0],
        dy = gen ? 0.85 * weg : 0,
        dz = gen ? 0.35 * weg : 0;
      return [
        [rr * Math.cos(a), y0 + rr * Math.sin(a) + dy, HR * Math.sin(ph) + dz],
        [m[0], m[1] + dy, m[2] + dz],
      ];
    };
    let n = 0;
    const setze = (k: number, strang: number, gen: boolean, i: number): void => {
      const [p, m] = ort(k, strang, gen),
        w = folge[k % (V + G)]!;
      perlen[gen ? 1 : 0]!.setze(i, p);
      at.setze(n, w ? p : m, m);
      gc.setze(n, w ? m : p, m);
      n++;
    };
    for (let i = 0; i < V; i++) {
      setze(i, 0, false, 2 * i);
      setze(i + 4, 1, false, 2 * i + 1);
    }
    for (let i = 0; i < G; i++) {
      setze(V + i, 0, true, 2 * i);
      setze(V + i + 4, 1, true, 2 * i + 1);
    }
    const oben = y0 + r,
      sch = s < 0.42 ? weich(s / 0.1) * (1 - weich((s - 0.18) / 0.2)) : 0;
    perlen[1]!.netz.visible = s > 0.36;
    if (s <= 0.36)
      for (let i = 2 * V; i < 2 * (V + G); i++) {
        at.setze(i, [0, Y, 0], [0, Y, 0]);
        gc.setze(i, [0, Y, 0], [0, Y, 0]);
      }
    schere.visible = sch > 0.01;
    schere.position.set(0, oben + 0.55 * (1 - sch), 0.02);
    schere.scale.setScalar(0.4 + 0.6 * sch);
    const kl = weich((s - 0.78) / 0.12),
      w = ((G / 2) * D) / R2;
    kleber.forEach((m, i) => {
      m.visible = kl > 0.01 && s < 0.985;
      const a = Math.PI / 2 + (i ? -1 : 1) * w;
      m.position.set((r + 0.5 * (1 - kl)) * Math.cos(a), y0 + (r + 0.5 * (1 - kl)) * Math.sin(a), 0.05);
    });
    text(
      s < 0.05
        ? 'Ein DNA-Ring aus einem Bakterium'
        : s < 0.42
          ? 'Ein Enzym schneidet ihn auf, die Enden stehen über'
          : s < 0.77
            ? 'Ein fremdes Gen mit passenden Enden rückt nach'
            : s < 0.985
              ? 'Ein zweites Enzym verklebt die Nähte'
              : 'Der neue Ring trägt das fremde Gen',
    );
  };
  stelle(0.62);
  return {
    gruppe: g,
    blick: [0.12, 0.2, 1],
    naehe: 1.02,
    regler: { name: 'Schneiden und kleben', wert: 0.62, stelle },
    hinweis:
      'Ring und Gen sind stark verkürzt. Ein üblicher Ring hat mehrere Tausend Buchstabenpaare. Die Enden passen zusammen, weil beide Stücke mit demselben Enzym geschnitten wurden.',
  };
};

const mrt: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    Y = 0.92,
    X = -0.95,
    eisen = lack('#4d5a63', 0.5),
    cu = kupfer();
  // Elektromagnet: Joch, zwei Polschuhe, Wicklungen
  b.nimm(kasten(2.7, 0.3, 0.95, 0.03), eisen, [X, 0.15, -0.1]);
  for (const s of [-1, 1]) {
    b.nimm(kasten(0.3, 1.4, 0.95, 0.03), eisen, [X + s * 1.2, 0.85, -0.1]).nimm(
      zyl(0.4, 0.4, 0.42, 50),
      eisen,
      [X + s * 0.88, Y, -0.1],
      [0, 0, 90],
    );
    for (let i = 0; i < 6; i++)
      b.nimm(ring(0.44, 0.03, 50, 10), cu, [X + s * (0.76 + i * 0.056), Y, -0.1], [0, 90, 0]);
  }
  // Zwei Röhrchen mit Wasser
  const RX = 0.27,
    wasser = stoff('glatt', { farbe: '#9cc4cc', rau: 0.1, deckkraft: 0.3 });
  for (const s of [-1, 1])
    b.nimm(
      dreh(
        kurve(
          [
            [0.001, -0.42],
            [0.1, -0.39],
            [0.155, -0.28],
            [0.155, 0.52],
            [0.17, 0.54],
          ],
          40,
        ),
        34,
      ),
      klar('#dfeaea', 0.22),
      [X + s * RX, Y, -0.1],
    )
      .nimm(zyl(0.14, 0.14, 0.62, 30), wasser, [X + s * RX, Y - 0.05, -0.1])
      .nimm(ring(0.16, 0.012, 40, 8), messing(), [X + s * RX, Y + 0.45, -0.1], [90, 0, 0]);
  b.nimm(kasten(0.9, 0.05, 0.12, 0.008), messing(), [X, Y + 0.45, -0.28]).nimm(
    stab([X, 0.3, -0.42], [X, Y + 0.45, -0.3], 0.02, 10),
    messing(),
  );
  g.add(b.fertig());
  // Kernspins: Pfeile, die um die Richtung des Feldes kreisen
  const NP = 10,
    schaft = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.15, 8),
      lack('#f2f4f2', 0.4),
      NP,
    ),
    kopf = new THREE.InstancedMesh(new THREE.ConeGeometry(0.026, 0.06, 12), nord(), NP),
    kern = new Schwarm(g, NP, 0.035, lack('#d8c9a2', 0.4), [X, Y, -0.1]),
    o = new THREE.Object3D(),
    OBEN = new THREE.Vector3(0, 1, 0);
  g.add(schaft, kopf);
  // Balken vorn zeigen die Stärke des Feldes an jeder Stelle
  const balken = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1, 0.07).translate(0, 0.5, 0), lack('#d8a441', 0.4));
    m.position.set(X - 0.48 + i * 0.12, 0.3, 0.33);
    g.add(m);
    return m;
  });
  const male = anzeige(g, 1.95, 1.7, 940, [1.45, 1.34, -0.5], -10),
    text = bildtext(g);
  let G0 = 0.8;
  const setze = (t: number): void => {
    for (let i = 0; i < NP; i++) {
      const s = i < 5 ? -1 : 1,
        x = X + s * RX,
        y = Y - 0.3 + (i % 5) * 0.13,
        w = 2.6 * (1 + 0.55 * G0 * s) * t,
        v = new THREE.Vector3(Math.cos(0.75), Math.sin(0.75) * Math.cos(w), Math.sin(0.75) * Math.sin(w)),
        q = new THREE.Vector3(x, y, -0.1 + (((i * 3) % 5) - 2) * 0.02);
      kern.setze(i, [q.x, q.y, q.z]);
      o.quaternion.setFromUnitVectors(OBEN, v);
      o.scale.setScalar(1);
      o.position.copy(q).addScaledVector(v, 0.09);
      o.updateMatrix();
      schaft.setMatrixAt(i, o.matrix);
      o.position.copy(q).addScaledVector(v, 0.185);
      o.updateMatrix();
      kopf.setMatrixAt(i, o.matrix);
    }
    schaft.instanceMatrix.needsUpdate = kopf.instanceMatrix.needsUpdate = true;
  };
  const stelle = (s: number): void => {
    G0 = s;
    balken.forEach((m, i) => (m.scale.y = 0.16 * (1 + 0.85 * s * ((i - 4) / 4))));
    male((c, B, H) => {
      const X0 = B * 0.1,
        X1 = B * 0.93,
        Y0 = H * 0.56,
        f = (x: number): number =>
          [-1, 1].reduce((a, k) => a + Math.exp(-(((x - 0.5 - k * 0.24 * s) / 0.045) ** 2)), 0);
      c.fillStyle = TINTE;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      schrift(c, H * 0.068, 600);
      c.fillText('Was die Spule hört', X0, H * 0.085);
      c.fillStyle = 'rgba(168,50,31,.18)';
      c.strokeStyle = ROT;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(X0, Y0);
      for (let i = 0; i <= 200; i++) c.lineTo(X0 + ((X1 - X0) * i) / 200, Y0 - H * 0.19 * f(i / 200));
      c.lineTo(X1, Y0);
      c.fill();
      c.beginPath();
      for (let i = 0; i <= 200; i++) c.lineTo(X0 + ((X1 - X0) * i) / 200, Y0 - H * 0.19 * f(i / 200));
      c.stroke();
      c.strokeStyle = 'rgba(42,34,25,.5)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(X0, Y0);
      c.lineTo(X1, Y0);
      c.stroke();
      c.fillStyle = '#6a5a42';
      schrift(c, H * 0.052, 500);
      c.fillText('tief', X0, Y0 + H * 0.055);
      c.textAlign = 'right';
      c.fillText('hoch', X1, Y0 + H * 0.055);
      c.fillStyle = '#26323a';
      c.fillRect(X0, H * 0.69, X1 - X0, H * 0.25);
      for (const k of [-1, 1]) {
        c.fillStyle = `rgba(228,232,229,${klemme(s * 1.6 - 0.25, 0, 1)})`;
        c.beginPath();
        c.arc(B * 0.515 + k * B * 0.2 * s, H * 0.815, H * 0.075, 0, 7);
        c.fill();
      }
      if (s < 0.2) {
        c.fillStyle = '#97a29f';
        c.textAlign = 'center';
        schrift(c, H * 0.06, 500);
        c.fillText('noch kein Bild', B * 0.515, H * 0.82);
      }
    });
    text(
      s < 0.08
        ? 'Überall gleiches Feld: Beide Röhrchen klingen gleich'
        : s < 0.35
          ? 'Rechts wird das Feld etwas stärker'
          : 'Zwei Töne: Aus der Tonhöhe folgt der Ort',
    );
    setze(3);
  };
  stelle(0.8);
  return {
    gruppe: g,
    blick: [0.05, 0.3, 1],
    laeuft: true,
    takt: (_d, t) => (setze(t), true),
    regler: { name: 'Gefälle im Magnetfeld', wert: 0.8, stelle },
    hinweis:
      'Zwei Röhrchen mit Wasser waren 1973 das erste Bild dieser Art. Die Pfeile sind Wasserstoffkerne, sie kreisen hier milliardenfach verlangsamt. Der Unterschied im Feld ist stark übertrieben.',
  };
};

const pc: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    blau = lack('#5b86a0', 0.45),
    grau = lack('#3a4247', 0.6),
    X = -0.75,
    B = 2.5,
    T = 1.9,
    H = 0.95;
  // Gehäuse ohne Deckel
  b.nimm(kasten(B, 0.05, T, 0.01), blau, [X, 0.09, 0])
    .nimm(kasten(0.04, H, T, 0.006), blau, [X - B / 2, 0.09 + H / 2, 0])
    .nimm(kasten(0.04, H, T, 0.006), blau, [X + B / 2, 0.09 + H / 2, 0])
    .nimm(kasten(B, H, 0.04, 0.006), blau, [X, 0.09 + H / 2, -T / 2])
    .nimm(kasten(B, H, 0.06, 0.008), grau, [X, 0.09 + H / 2, T / 2]);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) b.nimm(zyl(0.07, 0.08, 0.07, 16), schwarz(), [X + x * 1.05, 0.035, z * 0.75]);
  // Netzteil und Steckleiste
  b.nimm(kasten(0.6, 0.42, 0.5, 0.02), guss('#5b6468'), [X + 0.82, 0.33, -0.55])
    .nimm(zyl(0.13, 0.13, 0.44, 24), lack('#3f5a6a', 0.35), [X + 0.72, 0.34, 0.05])
    .nimm(zyl(0.13, 0.13, 0.44, 24), lack('#3f5a6a', 0.35), [X + 1.02, 0.34, 0.05])
    .nimm(kasten(1.5, 0.03, 1.4, 0.004), lack('#3d5f45', 0.5), [X - 0.42, 0.14, -0.1]);
  for (let i = 0; i < 4; i++)
    b.nimm(kasten(0.07, 0.09, 1.3, 0.006), schwarz(), [X - 0.95 + i * 0.35, 0.19, -0.1]);
  // Bildschirmgerät daneben, noch dunkel
  b.nimm(kasten(1.3, 0.24, 1.25, 0.05), lack('#d5cfbd', 0.5), [1.65, 0.13, 0.05]).nimm(
    kasten(1.2, 0.86, 0.9, 0.09),
    lack('#d5cfbd', 0.5),
    [1.65, 0.66, -0.12],
  );
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < 11; k++)
      b.nimm(kasten(0.075, 0.05, 0.075, 0.012), schwarz(), [
        1.21 + k * 0.088 + (r % 2) * 0.02,
        0.265 + (3 - r) * 0.008,
        0.62 - (3 - r) * 0.09,
      ]);
  g.add(b.fertig());
  const front = schirm(B - 0.06, H - 0.05, 1100, { grund: '#23282b', rau: 0.6 }),
    bild = schirm(0.94, 0.62, 520, { grund: '#0f1513', leuchtet: 0.5, rau: 0.15 });
  front.mesh.position.set(X, 0.09 + H / 2, T / 2 + 0.0315);
  bild.mesh.position.set(1.65, 0.69, 0.337);
  g.add(front.mesh, bild.mesh);
  front.male((c, w, h) => {
    c.fillStyle = '#23282b';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c9c7bb';
    c.fillRect(0, h * 0.8, w, h * 0.2);
    c.fillStyle = '#23282b';
    c.textBaseline = 'middle';
    schrift(c, h * 0.13, 700);
    c.fillText('ALTAIR 8800', w * 0.05, h * 0.905);
    schrift(c, h * 0.1, 500);
    c.fillText('COMPUTER', w * 0.42, h * 0.905);
    c.fillStyle = '#c9c7bb';
    schrift(c, h * 0.052, 600);
    c.textAlign = 'center';
    for (let i = 0; i < 16; i++) c.fillText(String(15 - i), w * (0.205 + i * 0.05), h * 0.485);
    for (let i = 0; i < 8; i++) c.fillText(`D${7 - i}`, w * (0.605 + i * 0.05), h * 0.265);
    c.strokeStyle = '#c9c7bb';
    c.lineWidth = 2;
    for (let i = 0; i < 6; i++) c.strokeRect(w * (0.193 + i * 0.15), h * 0.515, w * 0.127, h * 0.15);
  });
  const lampe = Array.from({ length: 24 }, (_, i) => {
    const m = leuchte('#5a1b16', 0),
      o = new THREE.Mesh(kugel(0.022, [1, 1, 0.7], 14), m);
    const y = i < 16 ? 0.375 : 0.155,
      x = i < 16 ? 0.205 + i * 0.05 : 0.605 + (i - 16) * 0.05;
    o.position.set(X - (B - 0.06) / 2 + x * (B - 0.06), 0.09 + H / 2 + (0.5 - y) * (H - 0.05), T / 2 + 0.036);
    g.add(o);
    return m;
  });
  teil(g, (q) => {
    for (let i = 0; i < 16; i++) {
      const hoch = (i * 5) % 3 !== 0;
      q.nimm(stab([0, 0, 0], [0, hoch ? 0.045 : -0.045, 0.06], 0.011, 10), stahl(), [
        X - (B - 0.06) / 2 + (0.205 + i * 0.05) * (B - 0.06),
        0.09 + H / 2 + (0.5 - 0.6) * (H - 0.05),
        T / 2 + 0.034,
      ]);
    }
  });
  const karten = Array.from({ length: 4 }, (_, i) =>
    teil(
      g,
      (q) => {
        q.nimm(
          kasten(0.025, 0.66, 1.25, 0.004),
          lack(['#3d6a4a', '#3a5f78', '#3d6a4a', '#7a5a34'][i]!, 0.45),
          [0, 0.33, 0],
        ).nimm(kasten(0.028, 0.05, 1.05, 0.002), gold(), [0, -0.01, 0]);
        const nk = [3, 4, 4, 3][i]!;
        for (let r = 0; r < 3; r++)
          for (let k = 0; k < nk; k++)
            if (!(i === 0 && r === 1))
              q.nimm(kasten(0.045, 0.075, i === 0 ? 0.2 : 0.17, 0.004), schwarz(), [
                -0.03,
                0.16 + r * 0.19,
                -0.45 + (k * 0.9) / (nk - 1),
              ]);
        if (i === 0) q.nimm(kasten(0.05, 0.13, 0.52, 0.004), lack('#d9d6cc', 0.6), [-0.032, 0.35, 0]);
      },
      [X - 0.95 + i * 0.35, 0.2, -0.1],
    ),
  );
  const text = bildtext(g),
    LAGE = [
      'Nur der Prozessor steckt: Eingabe über Schalter',
      'Speicher für 256 Zeichen, Antworten mit Lämpchen',
      'Speicher für 4096 Zeichen: Eine Sprache passt hinein',
      'Der Anschluss steckt: Tastatur und Schirm arbeiten mit',
    ];
  let k = 1,
    zuletzt = -1;
  const laufe = (t: number): void => {
    const n = Math.floor(t * 5);
    if (n !== zuletzt) {
      zuletzt = n;
      lampe.forEach((m, i) => {
        const an =
          i < 16 ? (n >> (15 - i)) & 1 || (i > 8 && (n * (i + 3)) % 5 === 0) : (n * 7 + i * 13) % 3 === 0;
        m.color.set(an ? '#ff5a40' : '#5a1b16');
        m.emissive.set('#ff3a22');
        m.emissiveIntensity = an ? 0.45 : 0;
      });
    }
    if (k === 3)
      bild.male((c, w, h) => {
        c.fillStyle = '#0f1513';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#bff0cf';
        c.textBaseline = 'middle';
        schrift(c, h * 0.13, 500);
        ['OK', 'PRINT 2+2', ' 4', 'OK'].forEach((z, i) => c.fillText(z, w * 0.08, h * (0.17 + i * 0.18)));
        if (n % 4 < 2) c.fillRect(w * 0.08, h * 0.83, w * 0.05, h * 0.1);
      });
  };
  const stelle = (s: number): void => {
    k = Math.round(s * 3);
    karten.forEach((o, i) => {
      o.position.y = i <= k ? 0.2 : 1.45;
      o.visible = i <= k + 1;
    });
    if (k < 3)
      bild.male((c, w, h) => {
        c.fillStyle = '#0f1513';
        c.fillRect(0, 0, w, h);
      });
    text(LAGE[k]!);
    zuletzt = -1;
    laufe(2.9);
  };
  stelle(2 / 3);
  return {
    gruppe: g,
    blick: [-0.16, 0.5, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Karten stecken', wert: 2 / 3, stelle },
    hinweis:
      'Jede Karte hängt an denselben hundert Leitungen. Wer die Belegung kannte, konnte eigene Karten bauen und verkaufen.',
  };
};

const publicKey: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    X = -1.05,
    kist = holz('#7a5636', '#573a22'),
    band = lack('#3f474b', 0.45),
    au = messing(),
    B = 1.7,
    T = 1.05,
    H = 0.72;
  b.nimm(kasten(B, 0.06, T, 0.01), kist, [X, 0.05, 0]);
  for (const s of [-1, 1])
    b.nimm(kasten(0.06, H, T, 0.01), kist, [X + (s * (B - 0.06)) / 2, H / 2 + 0.02, 0]).nimm(
      kasten(B, H, 0.06, 0.01),
      kist,
      [X, H / 2 + 0.02, (s * (T - 0.06)) / 2],
    );
  for (const x of [-0.6, 0.6])
    b.nimm(kasten(0.1, H, 0.02, 0.004), band, [X + x, H / 2 + 0.02, T / 2 + 0.006]);
  b.nimm(ring(0.055, 0.017, 26, 10), stahl(), [X, H - 0.16, T / 2 + 0.05], [0, 90, 0]);
  g.add(b.fertig());
  const deckel = teil(
    g,
    (q) => {
      q.nimm(kasten(B + 0.04, 0.08, T + 0.04, 0.02), kist, [0, 0.04, T / 2]);
      for (const x of [-0.6, 0.6]) q.nimm(kasten(0.1, 0.02, T + 0.05, 0.004), band, [x, 0.085, T / 2]);
      q.nimm(kasten(0.13, 0.26, 0.022, 0.004), band, [0, -0.07, T + 0.036]);
    },
    [X, H + 0.02, -T / 2],
  );
  const schloss = teil(g, (q) => {
      q.nimm(extr(rundeck(0.4, 0.34, 0.06), 0.17, { fase: 0.015 }), au, [0, -0.17, 0])
        .nimm(zyl(0.032, 0.032, 0.02, 20), schwarz(), [0, -0.15, 0.09], [90, 0, 0])
        .nimm(kasten(0.022, 0.09, 0.02, 0.002), schwarz(), [0, -0.2, 0.09]);
    }),
    buegel = teil(
      schloss,
      (q) =>
        void q.nimm(
          rohr(
            [
              [-0.12, -0.05, 0],
              [-0.12, 0.13, 0],
              [-0.07, 0.23, 0],
              [0.07, 0.23, 0],
              [0.12, 0.13, 0],
              [0.12, 0.02, 0],
            ],
            0.028,
            { seg: 12, spannung: 0.4 },
          ),
          stahl(),
        ),
    );
  const brief = schirm(0.62, 0.42, 420, { grund: PAPIER, rau: 0.9 }),
    schluessel = teil(g, (q) => {
      q.nimm(ring(0.12, 0.028, 34, 12), stahl(), [0, 0, 0.42], [0, 0, 0])
        .nimm(stab([0, 0, 0.3], [0, 0, -0.12], 0.024, 12), stahl())
        .nimm(kasten(0.022, 0.09, 0.05, 0.004), stahl(), [0, -0.05, -0.08])
        .nimm(kasten(0.022, 0.07, 0.04, 0.004), stahl(), [0, -0.04, 0.0]);
    });
  g.add(brief.mesh);
  brief.male((c, w, h) => {
    c.fillStyle = PAPIER;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(42,34,25,.35)';
    c.lineWidth = 4;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = TINTE;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    schrift(c, h * 0.62, 700);
    c.fillText('72', w / 2, h * 0.54);
  });
  const male = anzeige(g, 2.0, 1.62, 1000, [1.4, 1.3, -0.4], -9),
    text = bildtext(g);
  // Echte Rechnung mit winzigen Zahlen: n = 61 · 53, e = 17, d = 2753
  const hoch = (a: number, e: number, n: number): number => {
      let r = 1,
        x = a % n;
      while (e) {
        if (e & 1) r = (r * x) % n;
        x = (x * x) % n;
        e >>= 1;
      }
      return r;
    },
    N = 61 * 53,
    E = 17,
    D = 2753,
    M = 72,
    C = hoch(M, E, N),
    zurueck = hoch(C, D, N);
  const SAGE = [
    'Anna verteilt offene Schlösser und behält den Schlüssel',
    'Ben legt seine Zahl hinein und drückt das Schloss zu',
    'Jeder sieht die Kiste, auch Ben bekommt sie nicht mehr auf',
    'Annas Schlüssel ist der einzige, der passt',
  ];
  const stelle = (s: number): void => {
    const p = s * 3,
      k = Math.min(3, Math.round(p)),
      zu = weich((p - 0.35) / 0.4) * (1 - weich((p - 2.72) / 0.28)),
      ein = weich((p - 0.45) / 0.45) * (1 - weich((p - 2.45) / 0.25)),
      rein = weich((p - 0.05) / 0.4),
      raus = weich((p - 2.86) / 0.14);
    deckel.rotation.x = -1.75 * (1 - zu);
    brief.mesh.position.set(X, 1.35 - 0.95 * rein + 0.75 * raus, 0.05);
    brief.mesh.rotation.x = -0.15;
    brief.mesh.visible = zu < 0.98;
    const am = ein; // Schloss: neben der Kiste oder am Ring
    schloss.position.set(
      X + 0.95 * (1 - am) * (p < 1.5 ? 1 : 0),
      H - 0.29 + (p < 1.5 ? 0.0 : -0.0),
      T / 2 + 0.06 + 0.5 * (1 - am),
    );
    if (am < 0.02 && p > 2) schloss.position.set(X, 0.36, T / 2 + 0.5);
    buegel.position.y = 0.075 * (1 - ein);
    const da = weich((p - 2) / 0.45);
    schluessel.visible = p > 1.95;
    schluessel.position.set(
      schloss.position.x + 0.5 * (1 - da),
      schloss.position.y - 0.15,
      schloss.position.z + 0.18 + 0.35 * (1 - da),
    );
    schluessel.rotation.z = -1.4 * weich((p - 2.45) / 0.2);
    male((c, w, h) => {
      const z = (y: number, t: string, f = TINTE, px = 0.092, d = 500): void => {
        c.fillStyle = f;
        schrift(c, h * px, d);
        c.fillText(t, w * 0.06, h * y);
      };
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      z(0.115, 'Öffentlich, für alle', '#6a5a42', 0.068, 600);
      z(0.235, `n = ${N},  e = ${E}`, TINTE, 0.105, 700);
      if (k >= 1) {
        z(0.415, 'Ben sperrt zu', '#6a5a42', 0.068, 600);
        c.fillStyle = TINTE;
        schrift(c, h * 0.105, 700);
        c.fillText('72', w * 0.06, h * 0.535);
        let x = w * 0.06 + c.measureText('72').width;
        schrift(c, h * 0.06, 700);
        c.fillText('17', x, h * 0.495);
        x += c.measureText('17').width;
        schrift(c, h * 0.1, 600);
        c.fillText(`  geteilt durch ${N}`, x, h * 0.54);
        schrift(c, h * 0.1, 700);
        c.fillStyle = ROT;
        c.fillText(`Rest ${C}`, w * 0.06, h * 0.655);
      }
      if (k === 2) {
        z(0.82, 'Ohne Schlüssel müsste man wissen:', '#6a5a42', 0.064, 600);
        z(0.925, `${N} = ? mal ?`, TINTE, 0.095, 700);
      }
      if (k === 3) {
        z(0.82, 'Anna kennt 61 mal 53 und damit d', '#6a5a42', 0.064, 600);
        c.fillStyle = TINTE;
        schrift(c, h * 0.095, 700);
        c.fillText(String(C), w * 0.06, h * 0.925);
        let x = w * 0.06 + c.measureText(String(C)).width;
        schrift(c, h * 0.056, 700);
        c.fillText(String(D), x, h * 0.89);
        x += c.measureText(String(D)).width;
        schrift(c, h * 0.095, 700);
        c.fillText('  Rest', x, h * 0.925);
        x += c.measureText('  Rest ').width;
        c.fillStyle = ROT;
        c.fillText(String(zurueck), x, h * 0.925);
      }
    });
    text(SAGE[k]!);
  };
  stelle(2 / 3);
  return {
    gruppe: g,
    blick: [0.03, 0.42, 1],
    regler: { name: 'Nachricht verschicken', wert: 2 / 3, stelle },
    hinweis:
      'Die Rechnung rechts stimmt, nur sind die Zahlen winzig. Wirkliche Schlüssel haben rund 600 Stellen, ihre beiden Primzahlen findet kein Rechner durch Probieren.',
  };
};

const lithiumIonen: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    Y0 = 0.3,
    H = 1.15,
    NI = 24,
    graphit = stoff('glatt', { farbe: '#2f3436', rau: 0.45, metall: 0.25 }),
    oxid = lack('#7a4f44', 0.5),
    T = 0.9;
  b.nimm(kasten(3.9, 0.12, 1.35, 0.02), dunkelholz(), [0, 0.06, 0]);
  // Kupfer links, Aluminium rechts, dazwischen Regale und Trennhaut
  b.nimm(kasten(0.07, H + 0.16, T, 0.008), kupfer(), [-1.62, Y0 + H / 2, 0]).nimm(
    kasten(0.07, H + 0.16, T, 0.008),
    alu(),
    [1.62, Y0 + H / 2, 0],
  );
  const L = 5,
    yb = (i: number): number => Y0 + 0.06 + (i * (H - 0.12)) / (L - 1);
  for (let i = 0; i < L; i++)
    b.nimm(kasten(1.0, 0.035, T, 0.004), graphit, [-1.08, yb(i), 0]).nimm(
      kasten(1.0, 0.075, T, 0.006),
      oxid,
      [1.08, yb(i), 0],
    );
  const haut = extr(
    [
      [-T / 2, -H / 2 - 0.06],
      [T / 2, -H / 2 - 0.06],
      [T / 2, H / 2 + 0.06],
      [-T / 2, H / 2 + 0.06],
    ],
    0.03,
    {
      loecher: Array.from({ length: 20 }, (_, i) =>
        kreis(0.055, 14, -0.33 + (i % 4) * 0.22, -0.44 + Math.floor(i / 4) * 0.22),
      ),
    },
  );
  b.nimm(haut, lack('#e4e5e0', 0.7), [0, Y0 + H / 2, 0], [0, 90, 0]).nimm(
    kasten(3.4, H + 0.1, T + 0.06, 0.01),
    stoff('glatt', { farbe: '#a9c4b8', rau: 0.1, deckkraft: 0.13 }),
    [0, Y0 + H / 2, 0],
  );
  // Außenkreis mit Lampe
  const WEG = new THREE.CatmullRomCurve3(
    [
      [-1.62, Y0 + H + 0.08, 0],
      [-1.6, 1.95, 0],
      [-0.9, 2.18, 0],
      [-0.24, 2.14, 0],
      [0, 2.22, 0],
      [0.24, 2.14, 0],
      [0.9, 2.18, 0],
      [1.6, 1.95, 0],
      [1.62, Y0 + H + 0.08, 0],
    ].map((p) => new THREE.Vector3(...(p as V3))),
    false,
    'catmullrom',
    0.3,
  );
  b.nimm(
    rohr(
      WEG.getPoints(80).map((v): V3 => [v.x, v.y, v.z]),
      0.018,
      { seg: 8, stuecke: 120 },
    ),
    kupfer(),
  ).nimm(zyl(0.1, 0.13, 0.16, 28), messing(), [0, 2.2, 0]);
  const gl = leuchte('#ffe2a0', 0.6),
    li = new THREE.PointLight('#ffd890', 1, 2.4, 2);
  b.nimm(
    dreh(
      kurve(
        [
          [0.07, 0],
          [0.1, 0.06],
          [0.2, 0.25],
          [0.15, 0.42],
          [0, 0.48],
        ],
        24,
      ),
      34,
    ),
    gl,
    [0, 2.27, 0],
  );
  li.position.set(0, 2.5, 0.4);
  g.add(b.fertig(), li);
  const ionen = new Schwarm(g, NI, 0.062, lack('#8fc46a', 0.35), [0, 1, 0]),
    el = new Schwarm(g, 14, 0.036, lack('#f2f4f2', 0.3), [0, 2, 0]),
    z = zufall(17),
    text = bildtext(g);
  // Fachböden: jedes Ion hat links und rechts einen festen Platz
  const platz = Array.from({ length: NI }, (_, i) => {
    const f = i % 4,
      s = Math.floor(i / 4),
      y = (yb(f) + yb(f + 1)) / 2;
    return {
      l: [-1.45 + s * 0.15, y, -0.3 + ((i * 7) % 5) * 0.15] as V3,
      r: [1.45 - s * 0.15, (yb((f + 1) % 4) + yb(((f + 1) % 4) + 1)) / 2, -0.3 + ((i * 3) % 5) * 0.15] as V3,
      p: z() * 6,
    };
  });
  let ladung = 0.75,
    laden = false,
    sagt = '',
    eF = 0;
  const zeichne = (t: number): void => {
    platz.forEach((q, i) => {
      // Entladen: das Ion mit der höchsten Nummer sitzt am weitesten innen und geht zuerst
      const f = weich(((1 - ladung) * (NI + 3) - (NI - 1 - i)) / 3),
        y = q.l[1] + (q.r[1] - q.l[1]) * f,
        m = 4 * f * (1 - f);
      ionen.setze(i, [
        q.l[0] + (q.r[0] - q.l[0]) * f,
        y + 0.05 * m * Math.sin(q.p + f * 5) + 0.006 * Math.sin(t * 5 + q.p),
        q.l[2] + (q.r[2] - q.l[2]) * f + 0.006 * Math.cos(t * 4 + q.p),
      ]);
    });
    for (let i = 0; i < 14; i++) {
      const u = (((eF + i / 14) % 1) + 1) % 1,
        p = WEG.getPointAt(u);
      el.setze(i, [p.x, p.y, p.z + 0.03]);
    }
    const an = laden ? 0 : 1;
    gl.emissiveIntensity = 0.03 + 0.7 * an;
    gl.color.set(an ? '#ffe2a0' : '#8f8a76');
    li.intensity = 1.1 * an;
    const n = laden
      ? `Laden: Alles wird zurückgedrückt, ${Math.round(ladung * 100)} Prozent`
      : `Entladen: Ionen wandern innen, Elektronen außen, ${Math.round(ladung * 100)} Prozent`;
    if (n !== sagt) {
      sagt = n;
      text(n);
    }
  };
  const stelle = (s: number): void => {
    ladung = s;
    if (s > 0.99) laden = false;
    if (s < 0.01) laden = true;
    zeichne(1);
  };
  stelle(0.75);
  return {
    gruppe: g,
    blick: [0.14, 0.24, 1],
    laeuft: true,
    takt: (d, t) => {
      ladung = klemme(ladung + (laden ? d / 6 : -d / 11), 0, 1);
      eF += laden ? -d * 0.16 : d * 0.1;
      if (ladung <= 0) laden = true;
      if (ladung >= 1) laden = false;
      zeichne(t);
      return true;
    },
    regler: { name: 'Ladung', wert: 0.75, stelle },
    hinweis:
      'Links Graphit, rechts ein Metalloxid, dazwischen eine löchrige Trennhaut. Die Haut lässt Lithium durch, verhindert aber, dass sich die Seiten berühren. Sonst fließt der Strom innen, und der Akku brennt.',
  };
};

const druck3d: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    N = 48,
    D = 0.021,
    YS = 1.0,
    B = 1.75,
    harz = stoff('glatt', { farbe: '#d08a3a', rau: 0.08, deckkraft: 0.3 }),
    st = stahl(),
    rahmen = guss('#4b545a');
  b.nimm(kasten(2.7, 0.14, 2.0, 0.02), dunkelholz(), [0, 0.07, 0]);
  for (const s of [-1, 1])
    b.nimm(kasten(0.03, 1.12, B, 0.004), klar('#dfeaea', 0.16), [(s * B) / 2, 0.7, 0]).nimm(
      kasten(B, 1.12, 0.03, 0.004),
      klar('#dfeaea', 0.16),
      [0, 0.7, (s * B) / 2],
    );
  b.nimm(kasten(B - 0.04, YS - 0.16, B - 0.04, 0.004), harz, [0, (YS + 0.16) / 2, 0]);
  // Laser oben am Galgen, Spiegel lenkt den Strahl
  b.nimm(kasten(0.12, 2.5, 0.12, 0.012), rahmen, [-1.12, 1.35, -0.75])
    .nimm(kasten(1.25, 0.12, 0.12, 0.012), rahmen, [-0.55, 2.55, -0.75])
    .nimm(kasten(0.12, 0.12, 0.8, 0.012), rahmen, [0, 2.55, -0.4])
    .nimm(zyl(0.09, 0.09, 0.6, 26), lack('#c9ccc6', 0.4), [-0.42, 2.38, 0], [0, 0, 90])
    .nimm(kasten(0.2, 0.012, 0.16, 0.002), alu(), [0.02, 2.38, 0], [0, 0, 45]);
  // Hubstange der Plattform
  b.nimm(kasten(0.08, 1.9, 0.08, 0.008), st, [0.98, 1.1, -0.75]);
  g.add(b.fertig());
  // Vorbild: ein Augenspülbecher, in 48 Schichten zerlegt
  const aussen = (u: number): number =>
      u < 0.1
        ? 0.42
        : u < 0.2
          ? 0.42 - 0.29 * weich((u - 0.1) / 0.1)
          : u < 0.42
            ? 0.13 + 0.03 * Math.cos((u - 0.2) * 22)
            : 0.15 + 0.35 * weich((u - 0.42) / 0.42),
    innen = (u: number): number => (u < 0.52 ? 0 : 0.05 + 0.38 * weich((u - 0.52) / 0.36));
  const werk = new THREE.Group(),
    mat = stoff('glatt', { farbe: '#e8c48a', rau: 0.3 }),
    lagen = Array.from({ length: N }, (_, i) => {
      const u = (i + 0.5) / N,
        ra = aussen(u),
        ri = Math.min(innen(u), ra - 0.04),
        m = new THREE.Mesh(
          ri > 0.01
            ? new THREE.LatheGeometry(
                [
                  [ri, 0],
                  [ra, 0],
                  [ra + 0.004, D / 2],
                  [ra, D * 0.92],
                  [ri, D * 0.92],
                  [ri, 0],
                ].map(([x, y]) => new THREE.Vector2(x, y)),
                60,
              )
            : zyl(ra, ra, D * 0.92, 60, 0.002).translate(0, D * 0.46, 0),
          mat,
        );
      m.position.y = i * D;
      m.castShadow = m.receiveShadow = true;
      werk.add(m);
      return m;
    });
  g.add(werk);
  teil(werk, (q) => {
    q.nimm(
      extr(rundeck(1.25, 1.25, 0.04), 0.03, {
        loecher: Array.from({ length: 36 }, (_, i) =>
          kreis(0.045, 12, -0.5 + (i % 6) * 0.2, -0.5 + Math.floor(i / 6) * 0.2),
        ),
      }),
      st,
      [0, -0.016, 0],
      [-90, 0, 0],
    )
      .nimm(kasten(0.4, 0.03, 0.08, 0.004), st, [0.8, -0.016, -0.6])
      .nimm(kasten(0.06, 0.03, 0.2, 0.004), st, [0.98, -0.016, -0.68]);
  });
  const strahl = new Faeden(2, 0.011, new THREE.MeshBasicMaterial({ color: '#c9b8ff' })),
    punkt = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#efe8ff' }),
    ),
    licht = new THREE.PointLight('#a48cff', 0.5, 0.9, 2),
    text = bildtext(g);
  strahl.netz.userData.unberuecksichtigt = true;
  g.add(strahl.netz, punkt, licht);
  let k = 30;
  const laufe = (t: number): void => {
    const u = (k - 0.5) / N,
      ra = aussen(u),
      ri = Math.min(innen(u), ra - 0.04),
      w = t * 5.2,
      r = ri > 0.01 ? (ra + ri) / 2 + ((ra - ri) / 2.4) * Math.sin(t * 31) : ra * Math.abs(Math.sin(t * 1.7)),
      p: V3 = [r * Math.cos(w), YS + 0.006, r * Math.sin(w)],
      an = k < N;
    strahl.setze(0, [-0.12, 2.38, 0], an ? [0.02, 2.38, 0] : [-0.12, 2.38, 0]);
    strahl.setze(1, [0.02, 2.38, 0], an ? p : [0.02, 2.38, 0]);
    punkt.visible = an;
    punkt.position.set(...p);
    licht.position.set(p[0], p[1] + 0.12, p[2]);
    licht.intensity = an ? 0.5 : 0;
  };
  const stelle = (s: number): void => {
    k = Math.max(1, Math.round(s * N));
    lagen.forEach((m, i) => (m.visible = i < k));
    werk.position.y = k === N ? YS + 0.14 : YS - k * D;
    text(
      k === N
        ? 'Fertig: Der Becher taucht aus dem Harz auf'
        : `Schicht ${k} von ${N}: Licht härtet nur, was Becher wird`,
    );
    laufe(1.3);
  };
  stelle(0.8);
  return {
    gruppe: g,
    blick: [0.16, 0.34, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Schichten', wert: 0.8, stelle },
    hinweis:
      'Ein kleiner Becher zum Augenspülen war 1983 Chuck Hulls erstes gedrucktes Teil. Seine Form ist hier nachempfunden. Echte Schichten sind ein Zehntelmillimeter dünn.',
  };
};

const flash: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    T = 1.0,
    Y0 = 0.36,
    HS = 0.78,
    YO = Y0 + HS,
    X = -0.35,
    m = messing(),
    glas = stoff('glatt', { farbe: '#cfe6e2', rau: 0.08, deckkraft: 0.42 });
  b.nimm(kasten(3.6, 0.1, 1.5, 0.02), dunkelholz(), [0.25, 0.05, 0]);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      b.nimm(zyl(0.045, 0.045, Y0 - 0.1, 14), m, [X + sx * 1.05, (Y0 - 0.1) / 2 + 0.1, sz * 0.38]);
  b.nimm(
    kasten(2.5, HS, T, 0.004),
    stoff('glatt', { farbe: '#7c8b9a', rau: 0.25, metall: 0.2, deckkraft: 0.34 }),
    [X, Y0 + HS / 2, 0],
  ).nimm(kasten(2.5, 0.05, T, 0.004), alu(), [X, Y0 - 0.025, 0]);
  const wanne = kurve(
    [
      [0.5, 0.001],
      [0.53, -0.18],
      [0.66, -0.3],
      [0.95, -0.32],
      [1.15, -0.26],
      [1.2, 0.001],
    ],
    26,
  );
  for (const s of [-1, 1])
    b.nimm(
      extr(
        wanne.map(([x, y]): P2 => [s * x, y]),
        T - 0.012,
      ),
      stoff('glatt', { farbe: '#3b5f9a', rau: 0.3, deckkraft: 0.62 }),
      [X, YO - 0.002, 0],
    ).nimm(kasten(0.36, 0.1, T, 0.008), alu(), [X + s * 0.92, YO + 0.05, 0]);
  // Glas, Insel, Glas, Steuerelektrode
  const G1 = 0.13,
    GI = 0.26,
    G2 = 0.13,
    yi = YO + G1 + GI / 2;
  b.nimm(kasten(1.14, G1, T, 0.004), glas, [X, YO + G1 / 2, 0])
    .nimm(
      kasten(1.0, GI, T - 0.1, 0.02),
      stoff('glatt', { farbe: '#d8a441', rau: 0.25, metall: 0.2, deckkraft: 0.5 }),
      [X, yi, 0],
    )
    .nimm(kasten(1.14, G2, T, 0.004), glas, [X, YO + G1 + GI + G2 / 2, 0])
    .nimm(kasten(1.1, 0.2, T, 0.012), kupfer(), [X, YO + G1 + GI + G2 + 0.1, 0]);
  for (const s of [-1, 1]) b.nimm(kasten(0.07, GI, T, 0.004), glas, [X + s * 0.535, yi, 0]);
  const LX = 1.55,
    l = leuchte('#d8cfa8', 0.02),
    li = new THREE.PointLight('#ffd890', 0, 2, 2),
    yk = YO + G1 + GI + G2 + 0.2;
  b.nimm(
    rohr(
      [
        [X + 0.92, YO + 0.1, 0.1],
        [X + 1.05, YO + 0.42, 0.15],
        [1.1, YO + 0.36, 0.15],
        [LX - 0.05, 0.98, 0.1],
        [LX, 0.72, 0],
      ],
      0.02,
      { seg: 8 },
    ),
    lack(ROT, 0.5),
  )
    .nimm(
      rohr(
        [
          [X - 0.92, YO + 0.1, 0.1],
          [X - 1.05, YO + 0.42, 0.15],
          [X - 1.5, YO + 0.2, 0.2],
          [X - 1.5, 0.3, 0.3],
          [X - 1.15, 0.14, 0.62],
          [LX - 0.4, 0.14, 0.6],
          [LX - 0.1, 0.24, 0.2],
        ],
        0.02,
        { seg: 8, stuecke: 140 },
      ),
      lack('#2b3136', 0.5),
    )
    .nimm(
      rohr(
        [
          [X, yk, 0],
          [X, yk + 0.2, 0],
          [X, yk + 0.36, 0],
        ],
        0.02,
        { seg: 8 },
      ),
      kupfer(),
    )
    .nimm(kugel(0.07, [1, 1, 1], 24), m, [X, yk + 0.38, 0]);
  b.nimm(zyl(0.12, 0.16, 0.62, 28), schwarz(), [LX, 0.41, 0])
    .nimm(zyl(0.09, 0.09, 0.1, 24), m, [LX, 0.76, 0])
    .nimm(
      dreh(
        kurve(
          [
            [0.06, 0],
            [0.09, 0.06],
            [0.17, 0.22],
            [0.13, 0.37],
            [0, 0.42],
          ],
          24,
        ),
        34,
      ),
      l,
      [LX, 0.8, 0],
    );
  li.position.set(LX, 1.1, 0.4);
  g.add(b.fertig(), li);
  const schild = schirm(1.0, 0.3, 340, { grund: PAPIER, rau: 0.9 }),
    bit = schirm(0.5, 0.5, 260, { grund: PAPIER, rau: 0.9 });
  schild.mesh.position.set(X + 0.64, yk + 0.38, 0);
  bit.mesh.position.set(LX + 0.05, 1.75, -0.2);
  g.add(schild.mesh, bit.mesh);
  teil(g, (q) => void q.nimm(stab([LX + 0.05, 0.1, -0.22], [LX + 0.05, 1.95, -0.22], 0.016, 10), m));
  const NI = 24,
    NW = 36,
    NK = 22,
    el = new Schwarm(g, NI + NW + NK, 0.03, lack('#f2f4f2', 0.3), [X, 1, 0]),
    z = zufall(23),
    insel = Array.from(
      { length: NI },
      (_, i) =>
        [
          X - 0.42 + (i % 8) * 0.12,
          yi - 0.07 + Math.floor(i / 8) * 0.07,
          0.42 - Math.floor(i / 8) * 0.05 - z() * 0.03,
        ] as V3,
    ),
    wol = Array.from({ length: NW }, (_, i) => ({
      x: (i % 2 ? 1 : -1) * zwischen(z, 0.62, 1.08),
      y: -zwischen(z, 0.05, 0.24),
      q: zwischen(z, -0.44, 0.46),
      p: z() * 6,
    })),
    text = bildtext(g);
  let q = 1,
    V = 0;
  const setze = (t: number): void => {
    const voll = Math.round(q * NI);
    for (let i = 0; i < NI; i++) {
      // Beim Beschreiben springen laufend neue Elektronen durch das Glas
      if (i < voll) el.setze(i, [insel[i]![0], insel[i]![1] + 0.005 * Math.sin(t * 4 + i), insel[i]![2]]);
      else if (V > 1 && i < voll + 5) {
        const u = (t * 0.9 + i * 0.21) % 1;
        el.setze(i, [insel[i]![0], YO - 0.05 + (yi - YO + 0.05) * weich(u), 0.4]);
      } else el.setze(i, null);
    }
    wol.forEach((w, i) =>
      el.setze(NI + i, [
        X + w.x + 0.015 * Math.sin(t * 3 + w.p),
        YO + w.y + 0.015 * Math.cos(t * 2.6 + w.p),
        w.q,
      ]),
    );
    const frei = klemme(1 - q * 1.7, 0, 1) * (V > 1 ? 0 : 1);
    for (let i = 0; i < NK; i++) {
      const u = (i / NK + t * 0.35) % 1;
      el.setze(
        NI + NW + i,
        i / NK < frei
          ? [X - 0.7 + 1.4 * u, YO - 0.035 - (i % 3) * 0.02, -0.35 + ((i * 7) % 10) * 0.085]
          : null,
        0.9,
      );
    }
    l.emissiveIntensity = 0.02 + 0.8 * frei;
    l.color.set(frei > 0.05 ? '#ffe2a0' : '#8f8a76');
    li.intensity = 1.2 * frei;
  };
  const stelle = (s: number): void => {
    q = klemme((s - 0.12) / 0.7, 0, 1);
    V = s > 0.12 && s < 0.84 ? 18 : 0;
    schild.male((c, B, H) => {
      c.fillStyle = PAPIER;
      c.fillRect(0, 0, B, H);
      c.fillStyle = TINTE;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.58, 600);
      c.fillText(V ? `${V} Volt` : 'aus', B / 2, H * 0.55);
    });
    bit.male((c, B, H) => {
      c.fillStyle = PAPIER;
      c.fillRect(0, 0, B, H);
      c.fillStyle = TINTE;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.8, 700);
      c.fillText(V ? '…' : q > 0.5 ? '0' : '1', B / 2, H * 0.55);
    });
    text(
      V
        ? 'Hohe Spannung drückt Elektronen durch das Glas'
        : q > 0.5
          ? 'Die Insel ist voll und sperrt: Gelesen wird 0, auch nach Jahren'
          : 'Die Insel ist leer, Strom fließt: Gelesen wird 1',
    );
    setze(2.9);
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [0.22, 0.3, 1],
    laeuft: true,
    takt: (_d, t) => (setze(t), true),
    regler: { name: 'Beschreiben', wert: 1, stelle },
    hinweis:
      'Schnitt durch eine Speicherzelle. In Wirklichkeit ist die untere Glasschicht keine zehn Millionstel Millimeter dick, und auf der Insel sitzen nur einige Hundert Elektronen.',
  };
};

const www: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    sw = stoff('glatt', { farbe: '#1c1d20', rau: 0.55 }),
    rand = stoff('glatt', { farbe: '#26282c', rau: 0.4 });
  // Schwarzer Würfel, davor der Zettel; daneben sein Bildschirm
  b.nimm(kasten(1.0, 1.0, 1.0, 0.025), sw, [-1.95, 0.5, -0.25])
    .nimm(kasten(0.86, 0.02, 0.01, 0.002), rand, [-1.95, 0.78, 0.255])
    .nimm(kasten(0.86, 0.02, 0.01, 0.002), rand, [-1.95, 0.72, 0.255])
    .nimm(kasten(0.86, 0.02, 0.01, 0.002), rand, [-1.95, 0.66, 0.255]);
  b.nimm(kasten(1.42, 1.18, 0.34, 0.05), sw, [-0.55, 1.05, -0.35], [-5, 0, 0])
    .nimm(kasten(0.14, 0.42, 0.14, 0.02), rand, [-0.55, 0.3, -0.42])
    .nimm(kasten(0.85, 0.05, 0.62, 0.02), rand, [-0.55, 0.03, -0.25]);
  g.add(b.fertig());
  const zettel = schirm(0.72, 0.36, 520, { grund: '#efeade', rau: 0.9 }),
    bild = schirm(1.22, 0.94, 900, { leuchtet: 0.55, rau: 0.2 });
  zettel.mesh.position.set(-1.93, 0.36, 0.2535);
  zettel.mesh.rotation.z = 0.05;
  bild.mesh.position.set(-0.55, 1.065, -0.171);
  bild.mesh.rotation.x = -5 * GRAD;
  g.add(zettel.mesh, bild.mesh);
  zettel.male((c, B, H) => {
    c.fillStyle = '#efeade';
    c.fillRect(0, 0, B, H);
    c.fillStyle = '#a8321f';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    schrift(c, H * 0.17, 600);
    c.fillText('This machine is a server.', B / 2, H * 0.24);
    schrift(c, H * 0.21, 700);
    c.fillText('DO NOT POWER', B / 2, H * 0.53);
    c.fillText('IT DOWN!!', B / 2, H * 0.78);
  });
  // Seiten auf Stäben, verbunden durch rote Fäden
  type Seite = { t: string; v: string; p: V3 };
  const S: Seite[] = [
      { t: 'Willkommen', v: 'Was ist Hypertext?', p: [0.75, 0.95, 0.3] },
      { t: 'Hypertext', v: 'Wer arbeitet daran?', p: [1.45, 1.65, -0.35] },
      { t: 'Menschen', v: 'Woran sie forschen', p: [2.35, 1.2, -0.1] },
      { t: 'Forschung', v: 'Notizen von 1989', p: [1.55, 0.7, 0.45] },
      { t: '404', v: '', p: [2.5, 0.55, 0.62] },
    ],
    QUER: P2[] = [
      [0, 2],
      [1, 3],
      [3, 0],
    ];
  const seite = (c: CanvasRenderingContext2D, B: number, H: number, i: number, gross: boolean): void => {
    c.fillStyle = i === 4 ? '#d9d4c8' : '#f4f3ec';
    c.fillRect(0, 0, B, H);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = TINTE;
    const q = S[i]!,
      px = gross ? H * 0.12 : B * 0.145;
    if (i === 4) {
      c.textAlign = 'center';
      schrift(c, px * 1.9, 700);
      c.fillText('404', B / 2, H * 0.4);
      schrift(c, px * 0.72, 500);
      c.fillText('nicht gefunden', B / 2, H * 0.64);
      return;
    }
    schrift(c, px, 700);
    c.fillText(q.t, B * 0.08, H * 0.13);
    c.fillStyle = 'rgba(42,34,25,.38)';
    const n = gross ? 4 : 5;
    for (let k = 0; k < n; k++)
      c.fillRect(
        B * 0.08,
        H * (0.27 + k * 0.085),
        B * (k === n - 1 ? 0.5 : 0.82 - ((k * 7 + i * 5) % 4) * 0.03),
        H * 0.024,
      );
    c.fillStyle = ROT;
    schrift(c, px * 0.76, 600);
    let zz = [q.v];
    if (c.measureText(q.v).width > B * 0.86) {
      const w = q.v.split(' '),
        m = Math.ceil(w.length / 2);
      zz = [w.slice(0, m).join(' '), w.slice(m).join(' ')];
    }
    zz.forEach((z, k) => {
      const y = H * (gross ? 0.7 : 0.77) + k * px * 0.98;
      c.fillText(z, B * 0.08, y);
      c.fillRect(B * 0.08, y + px * 0.42, c.measureText(z).width, Math.max(2, px * 0.05));
    });
  };
  const tafeln = S.map((q, i) => {
    const o = new THREE.Group(),
      f = schirm(0.62, 0.74, 420, { grund: '#f4f3ec', rau: 0.9 }),
      rahmen = lack('#8f7a4c', 0.4);
    f.mesh.position.z = 0.013;
    o.position.set(...q.p);
    o.rotation.y = -0.12;
    g.add(o);
    o.add(f.mesh);
    teil(o, (w) => void w.nimm(kasten(0.66, 0.78, 0.02, 0.004), i === 4 ? lack('#8d8a82', 0.6) : rahmen));
    f.male((c, B, H) => seite(c, B, H, i, false));
    teil(
      g,
      (w) =>
        void w
          .nimm(
            stab([q.p[0], 0.02, q.p[2] - 0.03], [q.p[0], q.p[1] - 0.36, q.p[2] - 0.03], 0.013, 10),
            messing(),
          )
          .nimm(zyl(0.12, 0.13, 0.03, 30), dunkelholz(), [q.p[0], 0.015, q.p[2] - 0.03]),
    );
    return o;
  });
  const faden = (i: number, k: number): THREE.CatmullRomCurve3 => {
      const a = new THREE.Vector3(...S[i]!.p),
        e = new THREE.Vector3(...S[k]!.p),
        m = a.clone().lerp(e, 0.5);
      m.z += 0.34;
      m.y += 0.12;
      a.z += 0.05;
      a.y -= 0.22;
      e.z += 0.05;
      e.y += 0.28;
      return new THREE.CatmullRomCurve3([a, m, e]);
    },
    WEGE = [0, 1, 2, 3].map((i) => faden(i, i + 1));
  teil(g, (w) => {
    for (const k of WEGE)
      w.nimm(
        rohr(
          k.getPoints(24).map((v): V3 => [v.x, v.y, v.z]),
          0.008,
          { seg: 7 },
        ),
        lack('#a8321f', 0.5),
      );
    for (const [i, k] of QUER)
      w.nimm(
        rohr(
          faden(i, k)
            .getPoints(24)
            .map((v): V3 => [v.x, v.y - 0.06, v.z - 0.1]),
          0.006,
          { seg: 6 },
        ),
        lack('#97a29f', 0.6),
      );
  });
  const perle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), lack('#e0b04a', 0.3)),
    text = bildtext(g);
  g.add(perle);
  let k = 2;
  const laufe = (t: number): void => {
    const w = WEGE[Math.max(0, k - 1)]!,
      u = weich(((t * 0.55) % 1.5) / 1);
    perle.visible = k > 0;
    perle.position.copy(w.getPointAt(u));
  };
  const stelle = (s: number): void => {
    k = Math.round(s * 4);
    tafeln.forEach((o, i) => o.scale.setScalar(i === k ? 1.16 : 1));
    bild.male((c, B, H) => {
      const h0 = H * 0.11;
      c.fillStyle = '#c9ccc9';
      c.fillRect(0, 0, B, h0);
      c.fillStyle = TINTE;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      schrift(c, h0 * 0.52, 600);
      c.fillText(
        `http://info.beispiel/${['start', 'hypertext', 'menschen', 'forschung', 'notizen'][k]}`,
        B * 0.03,
        h0 * 0.54,
      );
      c.save();
      c.translate(0, h0);
      c.beginPath();
      c.rect(0, 0, B, H - h0);
      c.clip();
      seite(c, B, H - h0, k, true);
      c.restore();
    });
    text(
      [
        'Die erste Seite. Rot ist ein Verweis',
        'Ein Klick, und die nächste Seite ist da',
        'Niemand musste um Erlaubnis fragen',
        'Jede Seite kann auf jede andere zeigen',
        'Der letzte Verweis zeigt ins Leere, das Netz hält trotzdem',
      ][k]!,
    );
    laufe(1.6);
  };
  stelle(0.5);
  return {
    gruppe: g,
    blick: [-0.06, 0.26, 1],
    naehe: 0.9,
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Verweisen folgen', wert: 0.5, stelle },
    hinweis:
      'Links der NeXT-Rechner, auf dem am CERN der erste Webserver lief, mit seinem Zettel. Die Seiten rechts sind Beispiele.',
  };
};

const mems: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    X = -0.75,
    Y = 0.95,
    si = stoff('glatt', { farbe: '#5d6b78', rau: 0.3, metall: 0.35 }),
    fest = stoff('glatt', { farbe: '#7f939c', rau: 0.3, metall: 0.35 }),
    los = stoff('glatt', { farbe: '#d8a441', rau: 0.3, metall: 0.35 });
  // Wippe: der ganze Chip lässt sich kippen
  b.nimm(kasten(3.9, 0.1, 1.9, 0.02), dunkelholz(), [0.1, 0.05, 0]);
  for (const z of [-1, 1])
    b.nimm(
      extr(
        [
          [-0.3, 0],
          [0.3, 0],
          [0.05, Y - 0.12],
          [-0.05, Y - 0.12],
        ],
        0.06,
      ),
      guss('#4b545a'),
      [X, 0.1, z * 0.82],
    );
  b.nimm(stab([X, Y - 0.06, -0.86], [X, Y - 0.06, 0.86], 0.03, 14), messing());
  b.nimm(stab([1.62, 0.1, -0.2], [1.62, Y + 0.02, -0.2], 0.03, 14), messing());
  g.add(b.fertig());
  const chip = new THREE.Group();
  chip.position.set(X, Y, 0);
  g.add(chip);
  const NF = 8,
    FX = (i: number): number => -0.49 + i * 0.14,
    ZM = 0.24,
    ZR = 0.7;
  teil(chip, (q) => {
    q.nimm(kasten(2.35, 0.1, 1.6, 0.01), si, [0, 0, 0]);
    for (const s of [-1, 1]) {
      q.nimm(kasten(0.2, 0.1, 0.34, 0.006), fest, [s * 1.0, 0.1, 0]);
      q.nimm(kasten(1.2, 0.1, 0.1, 0.006), fest, [0, 0.1, s * ZR]);
      for (let i = 0; i <= NF; i++)
        q.nimm(kasten(0.022, 0.09, 0.4, 0.002), fest, [FX(i) - 0.07, 0.11, s * (ZR - 0.24)]);
    }
  });
  const masse = teil(chip, (q) => {
      q.nimm(
        extr(
          [
            [-0.62, -ZM + 0.04],
            [0.62, -ZM + 0.04],
            [0.62, ZM - 0.04],
            [-0.62, ZM - 0.04],
          ],
          0.07,
          {
            loecher: Array.from({ length: 14 }, (_, i) =>
              kreis(0.03, 12, -0.48 + (i % 7) * 0.16, i < 7 ? -0.08 : 0.08),
            ),
          },
        ),
        los,
        [0, 0.12, 0],
        [-90, 0, 0],
      );
      for (const s of [-1, 1])
        for (let i = 0; i < NF; i++)
          q.nimm(kasten(0.022, 0.07, 0.36, 0.002), los, [FX(i), 0.12, s * (ZM + 0.14)]);
    }),
    federn = new Faeden(24, 0.011, los);
  chip.add(federn.netz);
  // Telefon auf derselben Neigung, sein Bild bleibt aufrecht
  const tel = new THREE.Group(),
    schirmT = schirm(0.62, 1.16, 420, { leuchtet: 0.35, rau: 0.2 });
  tel.position.set(1.62, Y + 0.1, -0.05);
  teil(tel, (q) => void q.nimm(extr(rundeck(0.7, 1.3, 0.1), 0.07, { fase: 0.012 }), schwarz()));
  schirmT.mesh.position.z = 0.0365;
  tel.add(schirmT.mesh);
  g.add(tel);
  const text = bildtext(g);
  const stelle = (s: number): void => {
    const w = (s - 0.5) * 2 * 50,
      r = -w * GRAD,
      a = Math.sin(w * GRAD),
      dx = 0.05 * (a / Math.sin(50 * GRAD));
    chip.rotation.z = tel.rotation.z = r;
    masse.position.x = dx;
    let n = 0;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        // Gefaltete Feder zwischen Anker und Masse
        const A = [sx * 0.92, sz * 0.12],
          E = [sx * 0.62 + dx, sz * 0.12],
          p: V3[] = [[A[0]!, 0.12, A[1]!]];
        for (let k = 0; k < 4; k++) {
          const u = (k + 0.5) / 4,
            x = A[0]! + (E[0]! - A[0]!) * u;
          p.push([x, 0.12, A[1]! * (k % 2 ? 0.35 : 1.15)]);
        }
        p.push([E[0]!, 0.12, E[1]!]);
        for (let k = 0; k < 5; k++) federn.setze(n++, p[k]!, p[k + 1]!);
      }
    while (n < 24) federn.setze(n++, [0, 0.12, 0], [0, 0.12, 0]);
    schirmT.male((c, B, H) => {
      c.fillStyle = '#26323a';
      c.fillRect(0, 0, B, H);
      c.save();
      c.translate(B / 2, H / 2);
      c.rotate(r);
      c.fillStyle = '#6d8a72';
      c.fillRect(-H, H * 0.1, 2 * H, H);
      c.fillStyle = '#e4e8e5';
      c.beginPath();
      c.moveTo(0, -H * 0.24);
      c.lineTo(B * 0.2, -H * 0.06);
      c.lineTo(B * 0.08, -H * 0.06);
      c.lineTo(B * 0.08, H * 0.1);
      c.lineTo(-B * 0.08, H * 0.1);
      c.lineTo(-B * 0.08, -H * 0.06);
      c.lineTo(-B * 0.2, -H * 0.06);
      c.closePath();
      c.fill();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.075, 700);
      c.fillText('oben', 0, H * 0.2);
      c.restore();
    });
    text(
      Math.abs(w) < 3
        ? 'Waagerecht: Alle Lücken sind gleich weit'
        : `${Math.abs(Math.round(w))} Grad nach ${w > 0 ? 'rechts' : 'links'}: Die Finger rücken ${w > 0 ? 'rechts' : 'links'} zusammen`,
    );
  };
  stelle(0.8);
  return {
    gruppe: g,
    blick: [0.05, 0.62, 1],
    regler: { name: 'Kippen', wert: 0.8, stelle },
    hinweis:
      'Goldfarben ist alles, was sich bewegt. In Wirklichkeit ist der Chip kleiner als ein Reiskorn. Kippst du ihn ganz auf die Seite, verschieben sich die Finger um rund einen Millionstel Millimeter.',
  };
};

/** Farbe einer Wellenlänge in Nanometern, leicht aufgehellt */
function wellenfarbe(l: number): THREE.Color {
  const k = (a: number): number => klemme(a, 0, 1),
    r = l < 440 ? k((440 - l) / 60) : l < 510 ? 0 : l < 580 ? k((l - 510) / 70) : 1,
    gr = l < 440 ? 0 : l < 490 ? k((l - 440) / 50) : l < 580 ? 1 : k((645 - l) / 65),
    bl = l < 490 ? 1 : k((510 - l) / 20);
  return new THREE.Color(0.12 + 0.88 * r, 0.12 + 0.88 * gr, 0.12 + 0.88 * bl);
}

const blaueLed: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    X = -1.05,
    st = stahl(),
    Y = 0.55;
  b.nimm(kasten(4.5, 0.12, 1.7, 0.02), dunkelholz(), [0.1, 0.06, 0]);
  // Beinchen, Reflektorschale, Golddraht, darüber die Linse aus Harz
  for (const x of [-0.24, 0.24]) b.nimm(kasten(0.09, 0.5, 0.09, 0.006), st, [X + x, 0.34, 0]);
  b.nimm(
    extr(
      [
        [-0.42, 0],
        [-0.14, 0],
        [-0.1, 0.62],
        [0.13, 0.78],
        [-0.52, 0.78],
        [-0.46, 0.55],
      ],
      0.16,
      { fase: 0.01 },
    ),
    st,
    [X + 0.02, Y, 0],
  ).nimm(
    extr(
      [
        [0.12, 0],
        [0.34, 0],
        [0.34, 0.86],
        [0.2, 0.86],
        [0.2, 0.3],
      ],
      0.14,
      { fase: 0.01 },
    ),
    st,
    [X + 0.02, Y, 0],
  );
  b.nimm(
    dreh(
      [
        [0.1, 0.02],
        [0.17, 0.02],
        [0.3, 0.2],
        [0.33, 0.2],
        [0.19, -0.02],
        [0.0, -0.02],
      ].reverse() as P2[],
      44,
    ),
    st,
    [X - 0.18, Y + 0.8, 0],
  ).nimm(
    rohr(
      [
        [X - 0.18, Y + 0.9, 0],
        [X - 0.08, Y + 1.12, 0],
        [X + 0.14, Y + 1.12, 0],
        [X + 0.29, Y + 0.87, 0],
      ],
      0.009,
      { seg: 7 },
    ),
    gold(),
  );
  const harz = klar('#eef2f0', 0.15),
    koerper = new THREE.Mesh(
      dreh(
        kurve(
          [
            [0.74, -0.06],
            [0.74, 0.04],
            [0.63, 0.05],
            [0.62, 0.3],
            [0.62, 1.0],
            [0.6, 1.25],
            [0.42, 1.54],
            [0.0, 1.66],
          ],
          60,
        ),
        60,
      ),
      harz,
    );
  koerper.position.set(X, Y, 0);
  g.add(b.fertig(), koerper);
  const wuerfel = leuchte('#ffffff', 0.6),
    chip = new THREE.Mesh(kasten(0.13, 0.08, 0.13, 0.004), wuerfel),
    licht = new THREE.PointLight('#ffffff', 2, 4, 2),
    stoffG = new THREE.Mesh(
      zyl(0.17, 0.27, 0.15, 40),
      new THREE.MeshStandardMaterial({
        color: '#f0d23a',
        emissive: '#f0d23a',
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.75,
      }),
    ),
    hof = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 40, 28),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, depthWrite: false }),
    );
  chip.position.set(X - 0.18, Y + 0.86, 0);
  stoffG.position.set(X - 0.18, Y + 0.9, 0);
  licht.position.set(X - 0.1, Y + 1.15, 0.5);
  hof.position.set(X - 0.14, Y + 1.0, 0);
  g.add(chip, stoffG, licht, hof);
  const male = anzeige(g, 2.2, 1.62, 1040, [1.35, 1.3, -0.35], -8),
    text = bildtext(g);
  let E = 2.76,
    weiss = false,
    zuletzt = -1;
  const zeichne = (t: number): void => {
    const n = Math.floor(t * 14);
    if (n === zuletzt) return;
    zuletzt = n;
    const l = 1240 / E,
      f = `#${wellenfarbe(l).getHexString()}`,
      u = (t * 0.6) % 1;
    male((c, B, H) => {
      const X0 = B * 0.07,
        X1 = B * 0.42,
        yu = H * 0.64,
        yo = yu - H * 0.165 * E;
      c.strokeStyle = TINTE;
      c.lineWidth = 8;
      for (const y of [yu, yo]) {
        c.beginPath();
        c.moveTo(X0, y);
        c.lineTo(X1, y);
        c.stroke();
      }
      c.fillStyle = 'rgba(63,90,106,.14)';
      c.fillRect(X0, yo, X1 - X0, yu - yo);
      const v = klemme(u * 3, 0, 1),
        y = yo + (yu - yo) * v * v;
      c.fillStyle = BLAU;
      for (const k of [0.22, 0.5, 0.78]) {
        c.beginPath();
        c.arc(X0 + (X1 - X0) * k, k === 0.5 ? y - 15 : yo - 15, 14, 0, 7);
        c.fill();
      }
      c.strokeStyle = f;
      c.lineWidth = 9;
      c.beginPath();
      const xs = X1 + B * 0.03,
        le = B * 0.3 * klemme(u * 3 - 0.8, 0, 1),
        wl = B * 0.075 * (l / 450);
      for (let x = 0; x <= le; x += 3)
        c.lineTo(xs + x, (yo + yu) / 2 + H * 0.045 * Math.sin((x / wl) * 6.283));
      c.stroke();
      if (weiss) {
        c.strokeStyle = '#d8b52a';
        c.beginPath();
        for (let x = 0; x <= le; x += 3)
          c.lineTo(xs + x, (yo + yu) / 2 + H * 0.15 + H * 0.045 * Math.sin((x / (B * 0.096)) * 6.283));
        c.stroke();
      }
      c.fillStyle = TINTE;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      schrift(c, H * 0.07, 700);
      c.fillText(`${zahl(E, 2)} Volt hoch`, X0, H * 0.085);
      c.textAlign = 'right';
      c.fillText(weiss ? 'blau und gelb' : `${Math.round(l)} nm`, B * 0.94, H * 0.085);
      for (let i = 0; i < 180; i++) {
        c.fillStyle = `#${wellenfarbe(700 - i * 1.6).getHexString()}`;
        c.fillRect(X0 + ((B * 0.86) / 180) * i, H * 0.8, (B * 0.86) / 180 + 1, H * 0.1);
      }
      const mx = X0 + B * 0.86 * klemme((700 - l) / 288, 0, 1);
      c.fillStyle = TINTE;
      c.beginPath();
      c.moveTo(mx, H * 0.79);
      c.lineTo(mx - 16, H * 0.735);
      c.lineTo(mx + 16, H * 0.735);
      c.closePath();
      c.fill();
    });
  };
  const stelle = (s: number): void => {
    weiss = s > 0.86;
    E = weiss ? 2.76 : 1.85 + 0.91 * klemme(s / 0.8, 0, 1);
    const f = wellenfarbe(1240 / E),
      h = weiss ? new THREE.Color('#fff6e2') : f;
    wuerfel.color.copy(f);
    wuerfel.emissive.copy(f);
    licht.color.copy(h);
    licht.intensity = weiss ? 3.4 : 2.2;
    hof.material.color.copy(h);
    hof.material.opacity = weiss ? 0.34 : 0.22;
    stoffG.visible = weiss;
    text(
      weiss
        ? 'Gelber Leuchtstoff dazu: Blau und Gelb sehen weiß aus'
        : E < 2.02
          ? 'Kleine Stufe, rotes Licht: gelungen 1962'
          : E < 2.12
            ? 'Etwas höher: Gelb'
            : E < 2.45
              ? 'Mittlere Stufe, grünes Licht'
              : E < 2.65
                ? 'Für Blau fehlte dreißig Jahre lang der Kristall'
                : 'Hohe Stufe, blaues Licht: gelungen 1993',
    );
    zuletzt = -1;
    zeichne(2.9);
  };
  stelle(0.8);
  return {
    gruppe: g,
    blick: [0.05, 0.24, 1],
    laeuft: true,
    takt: (_d, t) => (zeichne(t), true),
    regler: { name: 'Höhe der Stufe', wert: 0.8, stelle },
    hinweis:
      'Leuchtdiode, stark vergrößert. Fällt ein Elektron die Stufe hinab, wird genau ihre Höhe zu Licht. Welche Stufe entsteht, bestimmt der Kristall.',
  };
};

const wlan: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    X = -1.15,
    wand = matt('#c9c2b2'),
    WY = 0.62;
  b.nimm(kasten(2.7, 0.1, 2.0, 0.015), holz('#8a7355', '#6e5a41'), [X, 0.05, 0])
    .nimm(kasten(2.7, 1.3, 0.08, 0.01), wand, [X, 0.75, -0.96])
    .nimm(kasten(0.08, 1.3, 2.0, 0.01), wand, [X - 1.31, 0.75, 0]);
  // Sender auf dem Regal, Rechner auf dem Tisch
  const R: V3 = [X - 0.95, WY + 0.12, 0.25],
    L: V3 = [X + 0.95, WY + 0.12, 0.35],
    W: V3 = [X + 0.05, WY + 0.12, -0.9];
  b.nimm(kasten(0.5, 0.42, 0.42, 0.015), holz('#7a5636', '#573a22'), [R[0], 0.31, R[2] - 0.02]).nimm(
    kasten(0.4, 0.07, 0.26, 0.02),
    schwarz(),
    [R[0], 0.56, R[2]],
  );
  for (const s of [-1, 1])
    b.nimm(
      stab([R[0] + s * 0.14, 0.6, R[2] - 0.1], [R[0] + s * 0.17, 0.96, R[2] - 0.12], 0.016, 10),
      schwarz(),
    );
  b.nimm(kasten(0.72, 0.04, 0.5, 0.008), holz('#7a5636', '#573a22'), [L[0], 0.5, L[2]]);
  for (const x of [-0.32, 0.32])
    for (const z of [-0.2, 0.2])
      b.nimm(kasten(0.04, 0.4, 0.04, 0.004), holz('#7a5636', '#573a22'), [L[0] + x, 0.3, L[2] + z]);
  b.nimm(kasten(0.46, 0.025, 0.32, 0.006), alu(), [L[0], 0.535, L[2]], [0, -25, 0]).nimm(
    kasten(0.46, 0.32, 0.02, 0.006),
    alu(),
    [L[0] + 0.075, 0.7, L[2] - 0.16],
    [-14, -25, 0],
  );
  g.add(b.fertig());
  const ND = 44,
    NEC = 62,
    punkte = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.03, 14, 10),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.4,
        emissive: '#ffffff',
        emissiveIntensity: 0.12,
      }),
      ND + NEC,
    ),
    o = new THREE.Object3D(),
    f1 = new THREE.Color('#f0c85a'),
    f2 = new THREE.Color('#3f6f86'),
    v = (p: V3): THREE.Vector3 => new THREE.Vector3(...p),
    dDir = v(R).distanceTo(v(L)),
    dA = v(R).distanceTo(v(W)),
    dEcho = dA + v(W).distanceTo(v(L));
  punkte.userData.unberuecksichtigt = true;
  g.add(punkte);
  const male = anzeige(g, 2.2, 1.65, 1040, [1.6, 1.3, -0.45], -9),
    text = bildtext(g),
    KAN = [1, 2, 4, 8, 16],
    ECHO = 1.4,
    z = zufall(77),
    bits = Array.from({ length: 16 }, () => (z() < 0.5 ? 0 : 1));
  let n = 1;
  const setze = (t: number): void => {
    // Ein Zeichen dauert bei n Kanälen n-mal so lange; unterwegs ist es entsprechend länger
    const LS = 0.42 * Math.min(n, 8),
      zeichen = (d: number): number => bits[(((Math.floor((t * 0.55 - d) / LS) * 5) % 16) + 16) % 16]!;
    for (let i = 0; i < ND + NEC; i++) {
      const echo = i >= ND,
        u = echo ? (i - ND + 0.5) / NEC : (i + 0.5) / ND,
        d = u * (echo ? dEcho : dDir),
        p = echo
          ? d < dA
            ? v(R).lerp(v(W), d / dA)
            : v(W).lerp(v(L), (d - dA) / (dEcho - dA))
          : v(R).lerp(v(L), u);
      o.position.copy(p);
      o.scale.setScalar(echo ? 0.75 : 1);
      o.updateMatrix();
      punkte.setMatrixAt(i, o.matrix);
      punkte.setColorAt(i, zeichen(d) ? f1 : f2);
    }
    punkte.instanceMatrix.needsUpdate = true;
    punkte.instanceColor!.needsUpdate = true;
  };
  const stelle = (s: number): void => {
    n = KAN[Math.round(s * 4)]!;
    const stoer = Math.min(1, ECHO / n);
    male((c, B, H) => {
      const X0 = B * 0.05,
        BB = B * 0.9,
        Y0 = H * 0.2,
        HH = H * 0.5,
        zh = HH / n,
        sb = (BB / 16) * n;
      c.fillStyle = TINTE;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      schrift(c, H * 0.074, 700);
      c.fillText(
        n === 1 ? 'Ein Kanal, kurze Zeichen' : `${n} Kanäle, Zeichen ${n}-mal so lang`,
        X0,
        H * 0.095,
      );
      for (let k = 0; k < n; k++)
        for (let i = 0; i < 16 / n; i++) {
          const a = bits[(k * (16 / n) + i) % 16]!,
            x = X0 + i * sb,
            y = Y0 + k * zh;
          c.fillStyle = a ? '#dcb45a' : '#7f9fae';
          c.fillRect(x + 1.5, y + 1.5, sb - 3, zh - 3);
          c.fillStyle = 'rgba(168,50,31,.78)';
          c.fillRect(x + 1.5, y + 1.5, (sb - 3) * stoer, zh - 3);
          if (n === 1) {
            c.fillStyle = PAPIER;
          }
        }
      c.fillStyle = ROT;
      c.fillRect(X0, H * 0.78, H * 0.055, H * 0.055);
      c.fillStyle = TINTE;
      schrift(c, H * 0.064, 600);
      c.fillText(`vom Echo gestört: ${Math.round(stoer * 100)} Prozent`, X0 + H * 0.085, H * 0.81);
      c.fillStyle = '#6a5a42';
      schrift(c, H * 0.055, 500);
      c.fillText('Zeit', X0, H * 0.925);
      c.strokeStyle = '#6a5a42';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(X0 + B * 0.09, H * 0.925);
      c.lineTo(X0 + BB, H * 0.925);
      c.lineTo(X0 + BB - 14, H * 0.925 - 10);
      c.moveTo(X0 + BB, H * 0.925);
      c.lineTo(X0 + BB - 14, H * 0.925 + 10);
      c.stroke();
    });
    text(
      n === 1
        ? 'Das Echo von der Wand überdeckt jedes Zeichen'
        : n < 8
          ? 'Längere Zeichen: Das Echo stört nur noch den Anfang'
          : 'Den gestörten Anfang lässt man weg, der Rest ist sauber',
    );
    setze(3);
  };
  stelle(0.75);
  return {
    gruppe: g,
    blick: [0.1, 0.42, 1],
    laeuft: true,
    takt: (_d, t) => (setze(t), true),
    regler: { name: 'Kanäle nebeneinander', wert: 0.75, stelle },
    hinweis:
      'In jedem Fall kommen gleich viele Zeichen an. WLAN nutzt seit 1999 im einfachsten Fall 48 Kanäle nebeneinander, spätere Fassungen Hunderte.',
  };
};

const suchmaschine: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    NAMEN = 'ABCDEFGH'.split(''),
    VON: Record<string, string> = { A: 'C', B: 'AF', C: 'D', D: 'C', E: 'AB', F: 'AE', G: 'AH', H: 'AG' },
    ORT: P2[] = [
      [-0.25, 0.1],
      [-1.25, 0.62],
      [0.95, -0.42],
      [1.65, 0.42],
      [-1.75, -0.08],
      [-1.25, -0.72],
      [-0.35, -0.86],
      [-0.2, 0.92],
    ],
    K = 3.4;
  b.nimm(kasten(4.7, 0.1, 2.7, 0.02), dunkelholz(), [0, 0.05, 0]);
  const kanten: P2[] = NAMEN.flatMap((n, i) => VON[n]!.split('').map((m): P2 => [i, NAMEN.indexOf(m)]));
  for (const [i, k] of kanten) {
    const [x0, z0] = ORT[i]!,
      [x1, z1] = ORT[k]!,
      l = Math.hypot(x1 - x0, z1 - z0),
      ux = (x1 - x0) / l,
      uz = (z1 - z0) / l,
      v = kanten.some(([a, e]) => a === k && e === i) ? 0.07 : 0,
      ax = x0 + ux * 0.24 - uz * v,
      az = z0 + uz * 0.24 + ux * v,
      ex = x1 - ux * 0.36 - uz * v,
      ez = z1 - uz * 0.36 + ux * v;
    b.nimm(stab([ax, 0.115, az], [ex, 0.115, ez], 0.014, 8), lack('#97a29f', 0.5)).nimm(
      new THREE.ConeGeometry(0.055, 0.14, 16),
      lack('#c9ccc6', 0.5),
      [ex + ux * 0.05, 0.115, ez + uz * 0.05],
      [90, Math.atan2(ux, uz) / GRAD, 0],
    );
  }
  g.add(b.fertig());
  const farbe = [lack('#d8a441', 0.4), lack('#8f7a4c', 0.5)],
    saeulen = ORT.map(([x, z]) => {
      const m = new THREE.Mesh(zyl(0.2, 0.2, 1, 44, 0.002).translate(0, 0.5, 0), farbe[1]);
      m.position.set(x, 0.1, z);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    }),
    deckel = ORT.map(([x, z], i) => {
      const f = schirm(0.36, 0.36, 160, { durchsichtig: true });
      f.mesh.rotation.x = -Math.PI / 2;
      f.mesh.position.set(x, 1, z);
      g.add(f.mesh);
      f.male((c, B) => {
        c.clearRect(0, 0, B, B);
        c.fillStyle = '#1b2025';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, B * 0.8, 700);
        c.fillText(NAMEN[i]!, B / 2, B * 0.54);
      });
      return f.mesh;
    }),
    werte = ORT.map(() => {
      const f = schirm(0.62, 0.22, 240, { durchsichtig: true });
      g.add(f.mesh);
      return f;
    });
  const kugelM = new THREE.Mesh(new THREE.SphereGeometry(0.085, 30, 20), lack('#c43a24', 0.3)),
    text = bildtext(g);
  kugelM.castShadow = true;
  g.add(kugelM);
  const RUNDE: number[][] = [Array.from({ length: 8 }, () => 1 / 8)];
  for (let r = 0; r < 14; r++) {
    const alt = RUNDE[r]!,
      neu = alt.map(() => 0.15 / 8);
    NAMEN.forEach((n, i) => {
      const v = VON[n]!;
      for (const m of v) neu[NAMEN.indexOf(m)]! += (0.85 * alt[i]!) / v.length;
    });
    RUNDE.push(neu);
  }
  const zW = zufall(5),
    WEG: number[] = [6];
  for (let i = 0; i < 240; i++) {
    const v = VON[NAMEN[WEG[i]!]!]!;
    WEG.push(zW() < 0.15 ? Math.floor(zW() * 8) : NAMEN.indexOf(v[Math.floor(zW() * v.length)]!));
  }
  let h = RUNDE[14]!;
  const laufe = (t: number): void => {
    const u = t * 1.25,
      i = Math.floor(u) % 239,
      f = weich((u % 1) * 1.5),
      a = WEG[i]!,
      e = WEG[i + 1]!,
      y = (k: number): number => 0.19 + h[k]! * K;
    kugelM.position.set(
      ORT[a]![0] + (ORT[e]![0] - ORT[a]![0]) * f,
      y(a) + (y(e) - y(a)) * f + 0.6 * Math.sin(Math.PI * f),
      ORT[a]![1] + (ORT[e]![1] - ORT[a]![1]) * f,
    );
  };
  const stelle = (s: number): void => {
    const r = Math.round(s * 14);
    h = RUNDE[r]!;
    const best = Math.max(...h);
    saeulen.forEach((m, i) => {
      m.scale.y = h[i]! * K;
      m.material = h[i]! > best - 1e-6 && r > 0 ? farbe[0]! : farbe[1]!;
      deckel[i]!.position.y = 0.103 + h[i]! * K;
      const w = werte[i]!;
      w.mesh.position.set(ORT[i]![0], 0.24, ORT[i]![1] + 0.21);
      w.male((c, B, H) => {
        c.clearRect(0, 0, B, H);
        c.fillStyle = '#1b2025';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.62, 700);
        c.fillText(`${Math.round(h[i]! * 100)} %`, B / 2, H * 0.55);
      });
    });
    text(
      r === 0
        ? 'Am Anfang gelten alle Seiten gleich viel'
        : r === 1
          ? 'Runde 1: A führt, denn fünf Seiten verweisen darauf'
          : r < 5
            ? `Runde ${r}: Verweise von wichtigen Seiten zählen mehr`
            : 'D hat nur einen Verweis, aber er kommt von C',
    );
    laufe(2.62);
  };
  stelle(1);
  return {
    gruppe: g,
    blick: [0.05, 0.62, 1],
    naehe: 0.94,
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Runden rechnen', wert: 1, stelle },
    hinweis:
      'Die rote Kugel klickt sich endlos weiter, meist über einen Verweis, manchmal irgendwohin. Die Säulen zeigen, wie viel Prozent ihrer Zeit sie auf jeder Seite verbringt.',
  };
};

const wikipedia: Exponatbau = () => {
  const g = new THREE.Group(),
    male = anzeige(g, 2.3, 1.95, 1150, [0.75, 1.45, -0.2], -4),
    N = 6,
    text = bildtext(g);
  // Seiteninhalt je Fassung: 0 Stummel, 1 mehr Text, 2 Bild, 3 Unsinn, 4 zurückgesetzt, 5 Belege
  const seite = (c: CanvasRenderingContext2D, B: number, H: number, v: number): void => {
    const w = v === 4 ? 2 : v,
      zl = (y: number, b: number, x = 0.06): void => {
        c.fillStyle = 'rgba(42,34,25,.42)';
        c.fillRect(B * x, H * y, B * b, H * 0.017);
      };
    c.fillStyle = '#f6f4ec';
    c.fillRect(0, 0, B, H);
    c.fillStyle = TINTE;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    schrift(c, H * 0.088, 700);
    c.fillText('Faustkeil', B * 0.06, H * 0.095);
    c.fillStyle = 'rgba(42,34,25,.35)';
    c.fillRect(B * 0.06, H * 0.152, B * 0.88, 3);
    const bild = w >= 2,
      n = w === 0 ? 2 : w === 1 ? 7 : 11;
    for (let i = 0; i < n; i++)
      zl(0.2 + i * 0.048, bild && i < 8 ? 0.5 - (i % 3) * 0.02 : 0.86 - (i % 4) * 0.05);
    if (bild) {
      c.fillStyle = '#d9d3c2';
      c.fillRect(B * 0.62, H * 0.19, B * 0.32, H * 0.37);
      c.save();
      c.translate(B * 0.78, H * 0.375);
      c.scale(B * 0.1, H * 0.155);
      c.beginPath();
      c.moveTo(0, -1);
      c.bezierCurveTo(0.55, -0.55, 1.05, 0.15, 0.72, 0.68);
      c.bezierCurveTo(0.45, 1.05, -0.45, 1.05, -0.72, 0.68);
      c.bezierCurveTo(-1.05, 0.15, -0.55, -0.55, 0, -1);
      c.fillStyle = '#7f7664';
      c.fill();
      c.strokeStyle = 'rgba(30,26,20,.5)';
      c.lineWidth = 0.05;
      for (const [a, e, q, r] of [
        [0, -0.9, -0.3, 0.2],
        [-0.3, 0.2, 0.1, 0.85],
        [0.1, -0.6, 0.5, 0.3],
        [0.5, 0.3, 0.1, 0.85],
        [-0.3, 0.2, 0.5, 0.3],
      ] as const) {
        c.beginPath();
        c.moveTo(a, e);
        c.lineTo(q, r);
        c.stroke();
      }
      c.restore();
    }
    if (v === 3) {
      c.save();
      c.translate(B * 0.48, H * 0.45);
      c.rotate(-0.16);
      c.fillStyle = ROT;
      c.textAlign = 'center';
      schrift(c, H * 0.15, 800);
      c.fillText('ICH WAR HIER!!!', 0, 0, B * 0.86);
      schrift(c, H * 0.09, 700);
      c.fillText('haha haha haha', 0, H * 0.15);
      c.restore();
    }
    if (v === 5) {
      c.fillStyle = TINTE;
      schrift(c, H * 0.055, 700);
      c.fillText('Belege', B * 0.06, H * 0.77);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = BLAU;
        schrift(c, H * 0.034, 700);
        c.fillText(`[${i + 1}]`, B * 0.06, H * (0.83 + i * 0.042));
        zl(0.822 + i * 0.042, 0.6 - (i % 3) * 0.07, 0.125);
      }
      c.fillStyle = BLAU;
      schrift(c, H * 0.032, 700);
      for (const [i, x, y] of [
        [1, 0.55, 0.195],
        [2, 0.53, 0.29],
        [3, 0.55, 0.39],
        [4, 0.86, 0.63],
      ] as const)
        c.fillText(`[${i}]`, B * x, H * y);
    }
  };
  // Der Stapel aller früheren Fassungen bleibt liegen
  const blaetter = Array.from({ length: N }, (_, i) => {
    const o = new THREE.Group(),
      f = schirm(0.92, 0.78, 460, { grund: '#f6f4ec', rau: 0.9 });
    f.mesh.rotation.x = -Math.PI / 2;
    f.mesh.position.y = 0.0075;
    o.add(f.mesh);
    teil(
      o,
      (q) =>
        void q
          .nimm(kasten(0.94, 0.012, 0.8, 0.002), stoff('papier', { farbe: '#efeade', farbe2: '#ddd5c3' }))
          .nimm(kasten(0.94, 0.014, 0.04, 0.002), messing(), [0, -0.012, 0.36]),
    );
    o.position.set(-1.35 + i * 0.03, 0.12 + i * 0.105, 0.42 - i * 0.13);
    o.rotation.set(0.16, (((i * 7) % 5) - 2) * 0.035, 0);
    g.add(o);
    f.male((c, B, H) => {
      seite(c, B, H, i);
      c.fillStyle = 'rgba(27,32,37,.82)';
      c.fillRect(B * 0.8, H * 0.84, B * 0.2, H * 0.16);
      c.fillStyle = '#f2f4f2';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.12, 700);
      c.fillText(String(i + 1), B * 0.9, H * 0.925);
    });
    return o;
  });
  teil(g, (q) => void q.nimm(kasten(1.3, 0.08, 1.5, 0.015), dunkelholz(), [-1.28, 0.04, 0.12]));
  const SAGE = [
    'Jemand beginnt mit zwei Sätzen',
    'Eine andere schreibt weiter',
    'Ein Dritter stellt ein Bild dazu',
    'Jemand schmiert darüber',
    'Ein Klick, und die alte Fassung ist wieder da',
    'Behauptungen bekommen Belege',
  ];
  const stelle = (s: number): void => {
    const k = Math.round(s * (N - 1));
    blaetter.forEach((o, i) => (o.visible = i <= k));
    male((c, B, H) => {
      seite(c, B, H, k);
      c.fillStyle = 'rgba(27,32,37,.85)';
      c.fillRect(B * 0.72, 0, B * 0.28, H * 0.075);
      c.fillStyle = '#f2f4f2';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      schrift(c, H * 0.046, 600);
      c.fillText(`Fassung ${k + 1}`, B * 0.86, H * 0.04);
    });
    text(SAGE[k]!);
  };
  stelle(0.6);
  return {
    gruppe: g,
    blick: [-0.05, 0.36, 1],
    regler: { name: 'Fassungen', wert: 0.6, stelle },
    hinweis:
      'Ein ausgedachter Verlauf. Links liegen alle früheren Fassungen, keine geht verloren. Deshalb ist Aufräumen leichter als Zerstören.',
  };
};

const artemisinin: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    S = 0.27,
    C: V3 = [0.75, 1.5, 0],
    gruen = lack('#6f8a4a', 0.6),
    hell = lack('#8fa65e', 0.6),
    X = -1.6;
  // Zweig des Einjährigen Beifußes in einer Flasche
  b.nimm(
    dreh(
      kurve(
        [
          [0.001, 0.02],
          [0.24, 0.03],
          [0.27, 0.12],
          [0.26, 0.5],
          [0.12, 0.66],
          [0.11, 0.86],
          [0.14, 0.88],
        ],
        50,
      ),
      44,
    ),
    klar('#cfe0dc', 0.24),
    [X, 0, 0],
  ).nimm(zyl(0.235, 0.235, 0.36, 40), stoff('glatt', { farbe: '#a9c4b8', rau: 0.08, deckkraft: 0.35 }), [
    X,
    0.22,
    0,
  ]);
  const stiel = linie(
    [
      [X, 0.1, 0],
      [X + 0.02, 0.9, 0],
      [X - 0.03, 1.6, 0.02],
      [X + 0.04, 2.5, -0.02],
    ],
    40,
  );
  b.nimm(
    rohr(stiel, (t) => 0.028 - 0.018 * t, { seg: 8 }),
    gruen,
  );
  const z = zufall(31);
  for (let i = 0; i < 15; i++) {
    // Fiederblatt: Mittelrippe mit paarigen Fiedern, diese wieder mit schmalen Zipfeln
    const u = 0.36 + (i / 15) * 0.62,
      p = stiel[Math.round(u * 40)]!,
      w = i * 137.5 * GRAD,
      l = 0.62 * (1.15 - u) + 0.16,
      blattG = new THREE.Group(),
      q = new Bau();
    q.nimm(
      rohr(
        [
          [0, 0, 0],
          [l * 0.5, l * 0.16, 0],
          [l, l * 0.12, 0],
        ],
        0.007,
        { seg: 5 },
      ),
      gruen,
    );
    const nf = 6;
    for (let k = 1; k <= nf; k++) {
      const v = k / (nf + 0.4),
        fl = l * 0.42 * (1.15 - v),
        y = l * (0.36 * v - 0.24 * v * v);
      for (const s of [-1, 1]) {
        const dx = fl * 0.55,
          dz = s * fl;
        q.nimm(stab([l * v, y, 0], [l * v + dx, y + 0.02, dz], 0.0055, 5), hell);
        for (let m = 1; m <= 4; m++) {
          const e = m / 4.4,
            fx = l * v + dx * e,
            fz = dz * e,
            zl = fl * 0.26 * (1.2 - e);
          for (const r of [-1, 1])
            q.nimm(
              kugel(1, [zl * 0.5, 0.004, 0.012], 8),
              r > 0 ? hell : gruen,
              [fx + zl * 0.42, y + 0.01, fz + r * s * zl * 0.28],
              [0, -s * (r > 0 ? 52 : 4), 0],
            );
        }
      }
    }
    blattG.add(q.fertig());
    blattG.position.set(...p);
    blattG.rotation.set(0, -w, 0.28 + z() * 0.2);
    g.add(blattG);
  }
  staenderF(b, C[0], -0.15, C[1] - 0.55);
  g.add(b.fertig());
  // Das Molekül in seiner berechneten Raumform
  const FARBE = { C: lack('#4a5054', 0.4), O: lack('#c43a24', 0.35), H: lack('#e8e9e5', 0.4) },
    RAD = { C: 0.1, O: 0.1, H: 0.06 },
    mol = new THREE.Group(),
    bindung = new Faeden(BINDUNGEN.length, 0.026, lack('#97a29f', 0.4)),
    bruecke = new Faeden(1, 0.04, leuchte('#e8a83a', 0.35)),
    kugeln = ATOME.map(([e]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(RAD[e], 28, 20), FARBE[e]);
      m.castShadow = true;
      mol.add(m);
      return m;
    });
  mol.position.set(...C);
  mol.rotation.set(-0.35, -0.55, 0.1);
  mol.add(bindung.netz, bruecke.netz);
  g.add(mol);
  const eisen = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 36, 24),
      stoff('glatt', { farbe: '#9a5a34', rau: 0.3, metall: 0.45 }),
    ),
    funken = new Schwarm(mol, 22, 0.022, leuchte('#ffc46a', 0.6), [0, 0, 0]),
    text = bildtext(g),
    M = new THREE.Vector3(
      ...([0, 1, 2].map(
        (k) => ((ATOME[16]![(k + 1) as 1 | 2 | 3] + ATOME[17]![(k + 1) as 1 | 2 | 3]) / 2) * S,
      ) as V3),
    ),
    HER = new THREE.Vector3(0.25, -0.4, 1).normalize();
  eisen.castShadow = true;
  mol.add(eisen);
  let br = 0;
  const laufe = (t: number): void => {
    for (let i = 0; i < 22; i++) {
      const u = (t * 0.7 + i / 22) % 1,
        a = i * 2.4,
        e = (i % 5) - 2;
      funken.setze(
        i,
        br > 0.05 ? [M.x + u * 0.75 * Math.cos(a), M.y + u * 0.75 * Math.sin(a), M.z + 0.12 * e * u] : null,
        br * (1 - u),
      );
    }
  };
  const stelle = (s: number): void => {
    const nah = weich(s / 0.55);
    br = weich((s - 0.55) / 0.3);
    const o1 = new THREE.Vector3(ATOME[16]![1], ATOME[16]![2], ATOME[16]![3]),
      o2 = new THREE.Vector3(ATOME[17]![1], ATOME[17]![2], ATOME[17]![3]),
      ab = o1.clone().sub(o2).normalize(),
      p = ATOME.map(([, x, y, w], i) =>
        new THREE.Vector3(x, y, w)
          .addScaledVector(ab, i === 16 ? 0.75 * br : i === 17 ? -0.75 * br : 0)
          .multiplyScalar(S),
      );
    kugeln.forEach((m, i) => m.position.copy(p[i]!));
    BINDUNGEN.forEach(([i, k], n) => {
      const a = p[i]!,
        e = p[k]!;
      bindung.setze(
        n,
        [a.x, a.y, a.z],
        i === BRUECKE[0] && k === BRUECKE[1] ? [a.x, a.y, a.z] : [e.x, e.y, e.z],
      );
    });
    const a = p[16]!,
      e = p[17]!;
    bruecke.setze(0, [a.x, a.y, a.z], br > 0.02 ? [a.x, a.y, a.z] : [e.x, e.y, e.z]);
    eisen.position.copy(M).addScaledVector(HER, 0.34 + 1.05 * (1 - nah));
    text(
      s < 0.08
        ? 'Zwei Sauerstoffatome bilden eine gespannte Brücke'
        : s < 0.55
          ? 'Eisen aus zersetztem Blut kommt näher'
          : br < 0.95
            ? 'Die Brücke bricht'
            : 'Die Bruchstücke greifen den Erreger von innen an',
    );
    laufe(1);
  };
  stelle(0.3);
  return {
    gruppe: g,
    blick: [0.02, 0.16, 1],
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Eisen nähert sich', wert: 0.3, stelle },
    hinweis:
      'Links ein Zweig des Einjährigen Beifußes, rechts das Molekül aus ihm. In Wirklichkeit ist es etwa einen Millionstel Millimeter groß. Rot ist Sauerstoff, dunkel Kohlenstoff, weiß Wasserstoff, braun das Eisen.',
  };
};
/** Messingstab mit Holzfuß, der ein schwebendes Modell trägt */
/** Dieselbe Funktion als Quelltext und als Maschinencode (gcc für den 80386, mit dem Fehler) */
const summe = (neu: boolean): string[] => [
  'int summe(int *w, int n) {',
  '  int i, s = 0;',
  `  for (i = 0; i ${neu ? '<' : '<='} n; i++)`,
  '    s += w[i];',
  '  return s;',
  '}',
];
const SUMME_MASCHINE =
  '8b 4c 24 04 8b 54 24 08 85 d2 78 17 89 c8 8d 4c 91 04 ba 00 00 00 00 03 10 83 c0 04 39 c8 75 f7 89 d0 c3 ba 00 00 00 00 eb f6'.split(
    ' ',
  );
const freieSoftware: Exponatbau = () => {
  const g = new THREE.Group(),
    b = new Bau(),
    beige = lack('#d5cdb8', 0.55),
    tief = lack('#b3aa93', 0.6),
    X = -0.25,
    Z = 0.1;
  b.nimm(kasten(5.2, 0.08, 3.0, 0.02), dunkelholz(), [0, 0.04, -0.15]);
  // Rechner mit 386er unter dem Bildschirm, Tastatur davor
  b.nimm(kasten(1.75, 0.32, 1.25, 0.03), beige, [X, 0.25, Z])
    .nimm(kasten(0.5, 0.05, 0.02, 0.006), tief, [X + 0.48, 0.32, Z + 0.63])
    .nimm(kasten(0.44, 0.012, 0.02, 0.002), schwarz(), [X + 0.48, 0.32, Z + 0.638])
    .nimm(kasten(0.13, 0.05, 0.03, 0.008), tief, [X - 0.7, 0.2, Z + 0.635]);
  for (let i = 0; i < 9; i++)
    b.nimm(kasten(0.03, 0.14, 0.012, 0.003), tief, [X - 0.5 + i * 0.06, 0.29, Z + 0.63]);
  b.nimm(kasten(1.5, 0.07, 0.52, 0.02), beige, [X, 0.115, Z + 1.02], [4, 0, 0]);
  for (let r = 0; r < 5; r++)
    for (let k = 0; k < 15; k++)
      b.nimm(
        kasten(r === 4 && k > 3 && k < 11 ? 0.09 : 0.078, 0.034, 0.072, 0.01),
        (k + r) % 13 < 2 ? tief : lack('#e6e0d0', 0.55),
        [X - 0.655 + k * 0.0935, 0.165 - r * 0.0063, Z + 0.84 + r * 0.088],
        [4, 0, 0],
      );
  g.add(b.fertig());
  type Schirm = { male: ReturnType<typeof schirm>['male'] };
  /** Röhrenbildschirm: tiefes Gehäuse, eingelassene Scheibe */
  const roehre = (pos: V3, m: number, dreh_: number, px: number): Schirm => {
    const o = teil(
        g,
        (q) => {
          q.nimm(kasten(1.36, 1.1, 0.3, 0.06), beige, [0, 0.72, 0])
            .nimm(kasten(1.16, 0.92, 0.42, 0.1), beige, [0, 0.72, -0.3])
            .nimm(kasten(0.8, 0.64, 0.34, 0.1), beige, [0, 0.7, -0.6])
            .nimm(kasten(1.12, 0.87, 0.02, 0.008), schwarz(), [0, 0.75, 0.145])
            .nimm(zyl(0.3, 0.38, 0.14, 40), tief, [0, 0.09, -0.12])
            .nimm(kugel(0.018, [1, 1, 0.5], 12), leuchte('#7fbf6a', 0.35), [0.55, 0.23, 0.15]);
        },
        pos,
      ),
      s_ = schirm(1.04, 0.79, px, { leuchtet: 0.6, rau: 0.18 });
    o.scale.setScalar(m);
    o.rotation.y = dreh_ * GRAD;
    s_.mesh.position.set(0, 0.75, 0.1575);
    o.add(s_.mesh);
    return { male: s_.male };
  };
  const haupt = roehre([X, 0.41, Z - 0.05], 1, 0, 820),
    ANDERE: { pos: V3; w: number }[] = [
      { pos: [-2.0, 0.08, -0.05], w: 26 },
      { pos: [-1.4, 0.08, -1.05], w: 12 },
      { pos: [0.95, 0.08, -1.05], w: -12 },
      { pos: [1.65, 0.08, -0.1], w: -26 },
    ];
  const klein = ANDERE.map((a) => roehre(a.pos, 0.72, a.w, 420));
  // Leitungen vom großen Rechner zu den anderen
  const wege = ANDERE.map(({ pos: [x, , z] }) => {
    const s0 = Math.sign(x - X);
    return new THREE.CatmullRomCurve3(
      [
        [X + s0 * 0.88, 0.12, Z - 0.35],
        [X + s0 * 1.1, 0.1, Z - 0.45],
        [(X + x) / 2 + s0 * 0.2, 0.1, (Z + z) / 2 - 0.28],
        [x - s0 * 0.1, 0.1, z - 0.12],
      ].map((p) => new THREE.Vector3(...(p as V3))),
    );
  });
  teil(g, (q) => {
    for (const w of wege)
      q.nimm(
        rohr(
          w.getPoints(24).map((v): V3 => [v.x, v.y, v.z]),
          0.016,
          { seg: 8 },
        ),
        lack('#8d9698', 0.5),
      );
  });
  const perlen = new Schwarm(g, 24, 0.045, leuchte('#f3f5f3', 0.35), [X, 0.2, Z]);
  // Davor: Band des GNU-Projekts, Disketten, der Ausdruck von 1991
  teil(
    g,
    (q) => {
      q.nimm(zyl(0.36, 0.36, 0.055, 60), stoff('glatt', { farbe: '#33261f', rau: 0.32 }), [0, 0.05, 0]).nimm(
        zyl(0.17, 0.17, 0.075, 40),
        lack('#cfd3d2', 0.5),
        [0, 0.05, 0],
      );
      for (const y of [0.012, 0.088]) q.nimm(zyl(0.46, 0.46, 0.01, 60), klar('#dfe8e6', 0.22), [0, y, 0]);
    },
    [1.78, 0.08, 0.92],
  );
  const etikett = schirm(0.32, 0.32, 300, { grund: '#d8d0ba', rau: 0.9 });
  etikett.mesh.geometry = new THREE.CircleGeometry(0.16, 48);
  liegend(etikett.mesh, [1.78, 0.176, 0.92], 0);
  g.add(etikett.mesh);
  etikett.male((c, B, H) => {
    c.fillStyle = '#d8d0ba';
    c.fillRect(0, 0, B, H);
    c.fillStyle = TINTE;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    schrift(c, H * 0.17, 700);
    c.fillText('GNU', B / 2, H * 0.3);
    c.fillText('Emacs', B / 2, H * 0.5);
    c.fillStyle = ROT;
    schrift(c, H * 0.14, 700);
    c.fillText('150 $', B / 2, H * 0.72);
  });
  for (const [x, z, w, f] of [
    [0.86, 1.02, 8, '#2f4a63'],
    [1.08, 0.98, -14, '#30312f'],
  ] as const)
    teil(
      g,
      (q) =>
        void q
          .nimm(kasten(0.32, 0.022, 0.33, 0.006), lack(f, 0.5), [0, 0.011, 0])
          .nimm(kasten(0.17, 0.005, 0.1, 0.001), alu(), [0.02, 0.024, -0.11])
          .nimm(kasten(0.25, 0.003, 0.15, 0.001), matt('#ece7d9'), [0, 0.0235, 0.08]),
      [x, x > 1 ? 0.106 : 0.08, z],
    ).rotation.set(x > 1 ? 0.03 : 0, w * GRAD, 0);
  const blatt_ = schirm(1.2, 0.8, 1000, { grund: '#cfc9b8', rau: 0.95 });
  liegend(blatt_.mesh, [-1.82, 0.084, 0.86], 9);
  g.add(blatt_.mesh);
  blatt_.male((c, B, H) => {
    c.fillStyle = '#cfc9b8';
    c.fillRect(0, 0, B, H);
    c.fillStyle = '#b9c4b2';
    for (let i = 0; i < 4; i++) c.fillRect(0, H * (0.12 + i * 0.25), B, H * 0.125);
    c.fillStyle = '#8f897a';
    for (let i = 0; i < 9; i++)
      for (const x of [0.028, 0.972]) {
        c.beginPath();
        c.arc(B * x, H * (0.06 + i * 0.11), H * 0.016, 0, 7);
        c.fill();
      }
    c.fillStyle = TINTE;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    [
      'comp.os.minix, 25 Aug 91',
      '',
      'Hello everybody out there using minix -',
      "I'm doing a (free) operating system (just",
      "a hobby, won't be big and professional",
      'like gnu) for 386(486) AT clones.',
    ].forEach((t, i) => {
      c.font = `${i ? 600 : 700} ${H * 0.074}px ui-monospace, 'DejaVu Sans Mono', Menlo, Consolas, monospace`;
      c.fillText(t, B * 0.07, H * (0.14 + i * 0.145), B * 0.87);
    });
  });
  const text = bildtext(g),
    T = [
      'Nur Maschinenbefehle: Das Programm läuft, aber niemand kann hineinsehen',
      'Der Quelltext liegt bei. Jeder kann ihn lesen',
      'Jemand bemerkt: Die Schleife läuft einmal zu weit',
      '… und ändert ein Zeichen',
      'Wer die Änderung weitergibt, muss sie offen lassen. So bekommen sie alle',
    ],
    MONO = "ui-monospace, 'DejaVu Sans Mono', Menlo, Consolas, monospace",
    GRUND = '#10181a',
    HELL = '#dfe6e2',
    FINDER = 3;
  let nr = 2;
  const zeichneHaupt = (neu: boolean): void =>
    haupt.male((c, B, H) => {
      c.fillStyle = GRUND;
      c.fillRect(0, 0, B, H);
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.fillStyle = HELL;
      if (nr === 0) {
        c.font = `600 ${H * 0.088}px ${MONO}`;
        SUMME_MASCHINE.forEach((z, i) =>
          c.fillText(z, B * (0.07 + (i % 7) * 0.128), H * (0.16 + Math.floor(i / 7) * 0.138)),
        );
        return;
      }
      c.font = `600 ${H * 0.078}px ${MONO}`;
      summe(neu).forEach((z, i) => {
        const y = H * (0.16 + i * 0.138);
        if (i === 2 && neu) {
          c.fillStyle = 'rgba(127,191,106,.3)';
          c.fillRect(B * 0.03, y - H * 0.062, B * 0.94, H * 0.124);
          c.fillStyle = HELL;
        }
        c.fillText(z, B * 0.055, y);
      });
    });
  const zeichneKlein = (i: number, stand: 'maschine' | 'alt' | 'fehler' | 'neu'): void =>
    klein[i]!.male((c, B, H) => {
      c.fillStyle = GRUND;
      c.fillRect(0, 0, B, H);
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      if (stand === 'maschine') {
        c.fillStyle = HELL;
        c.font = `600 ${H * 0.13}px ${MONO}`;
        for (let k = 0; k < 20; k++)
          c.fillText(
            SUMME_MASCHINE[k + i * 4]!,
            B * (0.07 + (k % 4) * 0.225),
            H * (0.15 + Math.floor(k / 4) * 0.175),
          );
        return;
      }
      c.fillStyle = 'rgba(223,230,226,.4)';
      [
        [0.06, 0.62, 0.13],
        [0.12, 0.34, 0.25],
        [0.18, 0.3, 0.73],
        [0.12, 0.32, 0.85],
      ].forEach(([x, l, y]) => c.fillRect(B * x!, H * y!, B * l!, H * 0.035));
      if (stand !== 'alt') {
        c.fillStyle = stand === 'fehler' ? '#a8321f' : '#3f7a4c';
        c.fillRect(0, H * 0.35, B, H * 0.31);
      }
      c.fillStyle = '#f3f5f3';
      c.font = `700 ${H * 0.23}px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(stand === 'neu' ? 'i < n' : 'i <= n', B / 2, H * 0.515);
    });
  const laufe = (t: number): void => {
    // Quelltext geht hinaus (1), die Änderung kommt zurück und geht dann an alle (4)
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 6; k++) {
        const u = (t * 0.45 + k / 6) % 1,
          an = nr === 1 || nr === 4,
          w = wege[i]!,
          q = nr === 4 && i === FINDER ? 1 - u : u;
        const v = an ? w.getPointAt(q) : null;
        perlen.setze(i * 6 + k, v ? [v.x, v.y + 0.035, v.z] : null, k % 2 ? 0.75 : 1);
      }
  };
  const stelle = (s: number): void => {
    nr = Math.round(s * 4);
    zeichneHaupt(nr === 4);
    klein.forEach((_, i) =>
      zeichneKlein(
        i,
        nr === 0
          ? 'maschine'
          : nr === 4
            ? 'neu'
            : i === FINDER && nr > 1
              ? nr === 2
                ? 'fehler'
                : 'neu'
              : 'alt',
      ),
    );
    text(T[nr]!);
    laufe(1.4);
  };
  stelle(0.5);
  return {
    gruppe: g,
    blick: [-0.02, 0.42, 1],
    naehe: 0.86,
    laeuft: true,
    takt: (_d, t) => (laufe(t), true),
    regler: { name: 'Weitergeben', wert: 0.5, stelle },
    hinweis:
      'Die Funktion addiert eine Liste von Zahlen und ist ein Beispiel. Echt sind die Maschinenbefehle, die ein Übersetzer daraus macht, und der Wortlaut auf dem Ausdruck.',
  };
};
function staenderF(b: Bau, x: number, z: number, h: number): void {
  b.nimm(zyl(0.42, 0.45, 0.06, 50), dunkelholz(), [x, 0.03, z]).nimm(
    stab([x, 0.05, z], [x, h, z], 0.022, 12),
    messing(),
  );
}

const exponate: Record<string, Exponatbau> = {
  'freie-software': freieSoftware,
  internet,
  mikroprozessor,
  lcd,
  artemisinin,
  mobiltelefon,
  gui,
  gentechnik,
  mrt,
  pc,
  'public-key': publicKey,
  'lithium-ionen': lithiumIonen,
  '3d-druck': druck3d,
  flash,
  www,
  mems,
  'blaue-led': blaueLed,
  wlan,
  suchmaschine,
  wikipedia,
};
export default exponate;
