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
import type { Exponatbau } from './index.ts';
import { aehre } from './saat.ts';
import { HALB, alu, guss, holz, klar, kupfer, lack, matt, messing, schwarz, seide, stahl } from './stoffe.ts';
import { Faeden, Schwarm, anzeige, aufschrift, bildtext, schirm, schrift, teil, weich } from './teile.ts';

const gold = (): THREE.Material =>
  stoff('metall', { farbe: '#d9b25a', farbe2: '#a8823a', p: [0.1, 0, 0, 0], rau: 0.28, metall: 0.75 });
const TINTE = '#2a2219',
  ROT = '#a8321f';
/** Leuchtender Werkstoff, dessen Stärke sich ändern lässt */
const leuchte = (f: string, e = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: e, roughness: 0.4 });

/** Rechteck als Umriss, gegen den Uhrzeigersinn */
const rechteckLoch = (b: number, h: number): P2[] => [
  [-b / 2, -h / 2],
  [b / 2, -h / 2],
  [b / 2, h / 2],
  [-b / 2, h / 2],
];

const exponate: Record<string, Exponatbau> = {
  turingmaschine: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#6b4c34', '#432e1e'),
      m = messing(),
      ZB = 0.4,
      NZ = 11,
      Y = 0.95;
    // Band in einer Schiene, das unter einem festen Kopf vorbeirückt; dahinter die Regeltafel
    b.nimm(kasten(NZ * ZB + 0.5, 0.1, 0.5, 0.02), hz, [0, Y - 0.32, 0])
      .nimm(kasten(NZ * ZB + 0.5, 0.05, 0.05, 0.01), m, [0, Y - 0.245, 0.09])
      .nimm(kasten(NZ * ZB + 0.5, 0.05, 0.05, 0.01), m, [0, Y + 0.245, 0.02]);
    for (const s of [-1, 1]) {
      b.nimm(zyl(0.13, 0.13, 0.5, 34), stoff('papier', { farbe: '#efe8d6', farbe2: '#d9cfb6' }), [
        (s * (NZ * ZB)) / 2 + s * 0.12,
        Y,
        -0.1,
      ]).nimm(
        stab(
          [(s * (NZ * ZB)) / 2 + s * 0.12, Y - 0.32, -0.1],
          [(s * (NZ * ZB)) / 2 + s * 0.12, Y + 0.33, -0.1],
          0.03,
          12,
        ),
        m,
      );
      for (const z of [-0.18, 0.18])
        b.nimm(kasten(0.09, Y - 0.36, 0.09, 0.012), hz, [s * 1.9, (Y - 0.36) / 2, z]);
    }
    // Kopf
    b.nimm(kasten(0.52, 0.18, 0.3, 0.02), guss('#3f4a4f'), [0, Y + 0.42, 0.06])
      .nimm(
        extr(
          [
            [-0.21, 0.21],
            [0.21, 0.21],
            [0.21, -0.23],
            [-0.21, -0.23],
          ],
          0.03,
          {
            loecher: [
              [
                [-0.18, 0.18],
                [0.18, 0.18],
                [0.18, -0.2],
                [-0.18, -0.2],
              ],
            ],
          },
        ),
        m,
        [0, Y, 0.1],
      )
      .nimm(stab([0, Y + 0.5, 0.0], [0, Y + 0.5, -0.5], 0.03, 10), m)
      .nimm(stab([0, 0, -0.5], [0, Y + 0.52, -0.5], 0.035, 12), m);
    g.add(b.fertig());
    const band = schirm(NZ * ZB, 0.4, 1500, { grund: '#efe8d6', rau: 0.9 }),
      schild = schirm(0.86, 0.24, 320, { grund: '#efe8d6' }),
      male = anzeige(g, 3.0, 1.22, 1100, [0, 2.32, -0.5], 0);
    band.mesh.position.set(0, Y, 0.045);
    schild.mesh.position.set(0, Y + 0.44, 0.225);
    g.add(band.mesh, schild.mesh);
    // Maschine „plus eins“: erst ans rechte Ende laufen, dann von rechts nach links übertragen
    type Zeile = [string, string, string, string, string];
    const REGELN: Zeile[] = [
      ['Suchen', '0', '0', 'rechts', 'Suchen'],
      ['Suchen', '1', '1', 'rechts', 'Suchen'],
      ['Suchen', ' ', ' ', 'links', 'Addieren'],
      ['Addieren', '1', '0', 'links', 'Addieren'],
      ['Addieren', '0', '1', 'halt', 'Fertig'],
      ['Addieren', ' ', '1', 'halt', 'Fertig'],
    ];
    const start: Record<number, string> = { 0: '1', 1: '0', 2: '1', 3: '1' },
      lauf: { band: Record<number, string>; ort: number; zustand: string; regel: number }[] = [];
    {
      let bd = { ...start },
        ort = 0,
        zu = 'Suchen';
      for (let i = 0; i < 30; i++) {
        const r = REGELN.findIndex((q) => q[0] === zu && q[1] === (bd[ort] ?? ' '));
        lauf.push({ band: bd, ort, zustand: zu, regel: r });
        if (r < 0) break;
        const q = REGELN[r]!;
        bd = { ...bd, [ort]: q[2] };
        ort += q[3] === 'rechts' ? 1 : q[3] === 'links' ? -1 : 0;
        zu = q[4];
      }
    }
    const text = bildtext(g);
    const stelle = (s: number): void => {
      const p = s * (lauf.length - 1),
        i = Math.min(lauf.length - 1, Math.floor(p + 0.02)),
        f = weich((p - i) * 1.6 - 0.5),
        z = lauf[i]!,
        n = lauf[Math.min(lauf.length - 1, i + 1)]!,
        mitte = z.ort + (n.ort - z.ort) * f,
        bd = f > 0.02 ? n.band : z.band;
      band.male((c, B, H) => {
        const w = B / NZ;
        c.fillStyle = '#efe8d6';
        c.fillRect(0, 0, B, H);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        for (let k = Math.floor(mitte) - 7; k <= mitte + 7; k++) {
          const x = B / 2 + (k - mitte) * w;
          c.strokeStyle = 'rgba(42,34,25,.55)';
          c.lineWidth = 3;
          c.strokeRect(x - w / 2, 3, w, H - 6);
          const t = bd[k] ?? '';
          c.fillStyle = t === '1' ? TINTE : '#8a7a62';
          schrift(c, H * 0.68, 600);
          c.fillText(t, x, H * 0.54);
        }
      });
      schild.male((c, B, H) => {
        c.fillStyle = '#efe8d6';
        c.fillRect(0, 0, B, H);
        c.fillStyle = TINTE;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.62, 600);
        c.fillText(z.zustand, B / 2, H * 0.54);
      });
      male((c, B, H) => {
        const SP = [0.045, 0.3, 0.44, 0.6, 0.75],
          h = H / 7.6;
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = '#7a6a52';
        schrift(c, h * 0.5, 500);
        ['Zustand', 'liest', 'schreibt', 'geht', 'neuer Zustand'].forEach((t, k) =>
          c.fillText(t, B * SP[k]!, h * 0.75),
        );
        REGELN.forEach((q, r) => {
          const y = h * (1.85 + r);
          if (r === z.regel) {
            c.fillStyle = 'rgba(217,164,65,.5)';
            c.fillRect(B * 0.025, y - h * 0.47, B * 0.95, h * 0.92);
          }
          c.fillStyle = TINTE;
          schrift(c, h * 0.58, r === z.regel ? 700 : 400);
          q.forEach((t, k) => c.fillText(t === ' ' ? 'leer' : t === 'halt' ? 'hält an' : t, B * SP[k]!, y));
        });
      });
      const q = REGELN[z.regel];
      text(
        !q
          ? 'Fertig: Aus 1011 wurde 1100, aus elf also zwölf'
          : `Liest ${q[1] === ' ' ? 'ein leeres Feld' : q[1]}, schreibt ${q[2] === ' ' ? 'nichts' : q[2]}, ${q[3] === 'halt' ? 'hält an' : `geht nach ${q[3]}`}`,
      );
    };
    stelle(0.75);
    return {
      gruppe: g,
      blick: [0.12, 0.22, 1],
      regler: { name: 'Schritt für Schritt', wert: 0.75, stelle },
      hinweis:
        'Diese Maschine kann nur eins: zu einer Zahl aus Nullen und Einsen eins dazuzählen. Sechs Regeln genügen.',
    };
  },

  schaltalgebra: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#6b4c34', '#432e1e'),
      m = messing(),
      draht = leuchte('#6a4a32'),
      an = [0, 1].map(() => leuchte('#8a5a34')),
      arme: { o: THREE.Group; k: number }[] = [],
      lampen: THREE.MeshStandardMaterial[] = [],
      lichter: THREE.PointLight[] = [];
    // Zwei Grundbretter: links Relais hintereinander (UND), rechts nebeneinander (ODER)
    const relais = (x: number, y: number, k: number, sx = 0.02, sy = 0.3): void => {
      b.nimm(kasten(0.36, 0.05, 0.3, 0.01), guss('#3f4a4f'), [x, y - 0.27, 0.16])
        .nimm(zyl(0.075, 0.075, 0.24, 30), seide('#7a3c2c', '#54261b'), [x - 0.05, y - 0.13, 0.16])
        .nimm(zyl(0.1, 0.1, 0.02, 30), schwarz(), [x - 0.05, y - 0.005, 0.16])
        .nimm(zyl(0.03, 0.03, 0.04, 20), stahl(), [x - 0.05, y + 0.02, 0.16])
        .nimm(kasten(0.03, 0.34, 0.12, 0.006), stahl(), [x + 0.12, y - 0.1, 0.16]);
      b.nimm(stab([x - 0.2, y - 0.26, 0.16], [x - 0.2, y + 0.075, 0.16], 0.012, 8), m).nimm(
        kugel(0.024, [1, 0.7, 1], 14),
        m,
        [x - 0.2, y + 0.075, 0.16],
      );
      arme.push({
        k,
        o: teil(
          g,
          (q) =>
            void q
              .nimm(kasten(0.36, 0.022, 0.1, 0.005), stahl(), [-0.17, 0, 0])
              .nimm(kugel(0.022, [1, 0.6, 1], 12), m, [-0.32, -0.016, 0]),
          [x + 0.12, y + 0.075, 0.16],
        ),
      });
      const s = schirm(0.2, 0.2, 90, { grund: '#efe8d6' });
      s.male((c, B, H) => {
        c.fillStyle = TINTE;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.8, 700);
        c.fillText('AB'[k]!, B / 2, H * 0.55);
      });
      s.mesh.position.set(x + sx, y + sy, 0.06);
      g.add(s.mesh);
    };
    const kreisl = (p: V3[], mat: THREE.Material): void =>
      void b.nimm(rohr(p, 0.017, { spannung: 0.02, seg: 7, stuecke: 90 }), mat);
    for (const [i, X] of [
      [0, -1.28],
      [1, 1.28],
    ] as const) {
      b.nimm(extr(rundeck(2.3, 1.75, 0.04), 0.07, { fase: 0.012 }), hz, [X, 1.12, 0]).nimm(
        kasten(2.0, 0.08, 0.7, 0.02),
        hz,
        [X, 0.04, 0],
      );
      for (const s of [-1, 1]) b.nimm(kasten(0.09, 0.4, 0.09, 0.01), hz, [X + s * 0.8, 0.2, -0.02]);
      // Batterie links unten, Lampe rechts
      for (let k = 0; k < 2; k++)
        b.nimm(zyl(0.09, 0.09, 0.3, 30), lack('#8d4436'), [X - 0.95 + k * 0.2, 0.55, 0.16]).nimm(
          zyl(0.03, 0.03, 0.05, 14),
          m,
          [X - 0.95 + k * 0.2, 0.72, 0.16],
        );
      const l = leuchte('#d8cfa8', 0.02),
        li = new THREE.PointLight('#ffd890', 0, 1.6, 2);
      lampen.push(l);
      lichter.push(li);
      b.nimm(zyl(0.07, 0.09, 0.1, 24), schwarz(), [X + 0.86, 0.92, 0.14]).nimm(
        dreh(
          kurve(
            [
              [0.05, 0],
              [0.07, 0.05],
              [0.13, 0.17],
              [0.1, 0.29],
              [0, 0.33],
            ],
            24,
          ),
          30,
        ),
        l,
        [X + 0.86, 0.96, 0.14],
      );
      li.position.set(X + 0.86, 1.15, 0.42);
      g.add(li);
      kreisl(
        [
          [X - 0.95, 0.74, 0.16],
          [X - 0.95, i ? 1.2 : 1.2, 0.1],
        ],
        an[i]!,
      );
      kreisl(
        [
          [X + 0.86, 0.88, 0.1],
          [X + 0.86, 0.42, 0.08],
          [X - 0.75, 0.42, 0.08],
          [X - 0.75, 0.74, 0.16],
        ],
        an[i]!,
      );
    }
    // UND: ein Weg durch beide Kontakte
    relais(-1.62, 1.2, 0);
    relais(-0.92, 1.2, 1);
    kreisl(
      [
        [-2.23, 1.2, 0.1],
        [-1.95, 1.2, 0.1],
        [-1.82, 1.2, 0.14],
        [-1.82, 1.27, 0.16],
      ],
      an[0]!,
    );
    kreisl(
      [
        [-1.5, 1.27, 0.16],
        [-1.4, 1.27, 0.12],
        [-1.24, 1.27, 0.12],
        [-1.12, 1.27, 0.16],
      ],
      an[0]!,
    );
    kreisl(
      [
        [-0.8, 1.27, 0.16],
        [-0.62, 1.27, 0.12],
        [-0.42, 1.27, 0.1],
        [-0.42, 1.24, 0.12],
      ],
      an[0]!,
    );
    // ODER: zwei Wege nebeneinander
    relais(1.24, 1.62, 0, 0.42, -0.14);
    relais(1.24, 0.98, 1, 0.42, -0.14);
    for (const y of [1.62, 0.98]) {
      kreisl(
        [
          [0.33, 1.2, 0.1],
          [0.6, 1.2, 0.1],
          [0.72, y + 0.075, 0.12],
          [1.04, y + 0.075, 0.16],
        ],
        draht,
      );
      kreisl(
        [
          [1.36, y + 0.075, 0.16],
          [1.75, y + 0.075, 0.12],
          [1.95, 1.3, 0.1],
          [2.14, 1.26, 0.12],
        ],
        draht,
      );
    }
    g.add(b.fertig());
    const text = bildtext(g),
      titel = [
        [-1.28, 'UND'],
        [1.28, 'ODER'],
      ] as const;
    titel.forEach(([x, t]) => aufschrift(g, 0.9, 0.26, [x, 0.21, 0.36], { steht: true })(t));
    const stelle = (s: number): void => {
      const k = Math.round(s * 3),
        A = k === 1 || k === 3,
        B = k >= 2,
        W = ['aus', 'an'],
        und = A && B,
        oder = A || B;
      for (const { o, k: q } of arme) o.rotation.z = (q ? B : A) ? 0 : -0.3;
      [und, oder].forEach((e, i) => {
        lampen[i]!.emissiveIntensity = e ? 0.75 : 0.02;
        lampen[i]!.color.set(e ? '#ffe2a0' : '#8f8a76');
        lichter[i]!.intensity = e ? 1.1 : 0;
      });
      an[0]!.emissiveIntensity = und ? 0.35 : 0;
      an[0]!.color.set(und ? '#e08a3a' : '#7a5238');
      draht.emissiveIntensity = an[1]!.emissiveIntensity = oder ? 0.35 : 0;
      draht.color.set(oder ? '#e08a3a' : '#7a5238');
      an[1]!.color.set(oder ? '#e08a3a' : '#7a5238');
      text(
        `A ist ${W[+A]}, B ist ${W[+B]}: ${und ? 'Beide Lampen leuchten' : oder ? 'Nur ODER leuchtet' : 'Alles bleibt dunkel'}`,
      );
    };
    stelle(0.34);
    return {
      gruppe: g,
      blick: [0.05, 0.24, 1],
      naehe: 0.92,
      regler: { name: 'Relais einschalten', wert: 0.34, stelle },
      hinweis:
        'Jede Spule zieht einen kleinen Stahlarm an und schließt so den Kontakt. Links müssen beide schließen, rechts genügt einer.',
    };
  },

  computer: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      sch = stoff('glatt', { farbe: '#22282b', rau: 0.55 }),
      text = bildtext(g);
    // ENIAC in der Mitte: ein Akkumulator, zehn Stellen zu je zehn Lampen, darunter Schalter und Kabel
    b.nimm(kasten(1.7, 2.1, 0.5, 0.02), sch, [0, 1.1, -0.2]).nimm(
      kasten(1.72, 0.09, 0.56, 0.01),
      schwarz(),
      [0, 0.045, -0.2],
    );
    for (let q = 0; q < 2; q++)
      for (let i = 0; i < 9; i++)
        b.nimm(
          zyl(0.035, 0.04, 0.03, 18),
          schwarz(),
          [-0.66 + i * 0.165, 0.98 - q * 0.14, 0.065],
          [90, 0, 0],
        ).nimm(
          kasten(0.008, 0.045, 0.012, 0.001),
          matt('#e8e4d6'),
          [-0.66 + i * 0.165, 0.98 - q * 0.14, 0.083],
          [0, 0, ((i * 53 + q * 31) % 140) - 70],
        );
    const z = zufall(46),
      KF = ['#8a7a5a', '#b0a07a', '#5d5a50', '#a4703a', '#6b6f5e'];
    for (let q = 0; q < 3; q++)
      b.nimm(kasten(1.6, 0.05, 0.03, 0.006), guss('#5a6165'), [0, 0.68 - q * 0.17, 0.06]);
    for (let i = 0; i < 13; i++) {
      const x0 = zwischen(z, -0.74, 0.74),
        x1 = klemme(x0 + zwischen(z, -0.7, 0.7), -0.76, 0.76),
        y0 = 0.68 - 0.17 * Math.floor(z() * 3),
        y1 = 0.68 - 0.17 * Math.floor(z() * 3),
        d = 0.16 + z() * 0.12;
      b.nimm(
        rohr(
          [
            [x0, y0, 0.08],
            [x0, y0 - 0.03, 0.16],
            [(x0 + x1) / 2, Math.min(y0, y1) - 0.14 - z() * 0.1, d + 0.06],
            [x1, y1 - 0.03, 0.16],
            [x1, y1, 0.08],
          ],
          0.013,
          { seg: 7 },
        ),
        lack(KF[i % 5]!, 0.7),
      );
    }
    // Links Zuses Z3: Relaisschrank und gelochter Filmstreifen als Programm
    b.nimm(
      kasten(0.95, 1.75, 0.45, 0.02),
      stoff('glatt', { farbe: '#5a5f56', rau: 0.6 }),
      [-1.75, 0.93, -0.25],
    ).nimm(kasten(0.97, 0.08, 0.5, 0.01), schwarz(), [-1.75, 0.04, -0.25]);
    for (let r = 0; r < 9; r++)
      for (let i = 0; i < 9; i++)
        b.nimm(kasten(0.07, 0.1, 0.05, 0.006), i % 3 === r % 3 ? kupfer() : guss('#8d9296'), [
          -2.13 + i * 0.095,
          0.62 + r * 0.128,
          0.0,
        ]);
    b.nimm(
      kasten(0.62, 0.34, 0.34, 0.015),
      stoff('glatt', { farbe: '#4a4e46', rau: 0.6 }),
      [-1.75, 0.17, 0.42],
    ).nimm(kasten(0.2, 0.06, 0.16, 0.01), stahl(), [-1.75, 0.37, 0.42]);
    // Rechts Colossus: Lochstreifen in Schleifen über Rollen
    const RX = 1.72,
      rollen: [number, number][] = [];
    for (const s of [-1, 1])
      b.nimm(kasten(0.05, 1.75, 0.05, 0.008), alu(), [RX + s * 0.5, 0.9, 0.05]).nimm(
        kasten(0.05, 1.75, 0.05, 0.008),
        alu(),
        [RX + s * 0.5, 0.9, -0.4],
      );
    for (const y of [0.06, 1.75]) b.nimm(kasten(1.05, 0.05, 0.5, 0.008), alu(), [RX, y, -0.17]);
    for (let r = 0; r < 4; r++) for (const s of [-1, 1]) rollen.push([RX + s * 0.36, 0.3 + r * 0.4]);
    g.add(b.fertig());
    const raeder = rollen.map(([x, y]) =>
      teil(
        g,
        (q) => {
          q.nimm(ring(0.085, 0.014, 32, 8), alu()).nimm(
            zyl(0.02, 0.02, 0.12, 12),
            stahl(),
            [0, 0, -0.03],
            [90, 0, 0],
          );
          for (let i = 0; i < 4; i++)
            q.nimm(
              stab([0, 0, 0], [0.08 * Math.cos(i * 1.571), 0.08 * Math.sin(i * 1.571), 0], 0.008, 6),
              alu(),
            );
        },
        [x, y, 0.08],
      ),
    );
    const streifen = (b1: number, h: number, px: number): ReturnType<typeof schirm> => {
        const s = schirm(b1, h, px, { grund: '#e9dfc4', rau: 0.9 });
        g.add(s.mesh);
        return s;
      },
      lb = rollen
        .filter((_, i) => i % 2 === 0)
        .map(([, y], i) => {
          const s = streifen(0.72, 0.055, 500);
          s.mesh.position.set(RX, y + 0.092, 0.08);
          s.mesh.rotation.x = 0;
          const u = streifen(0.72, 0.055, 500);
          u.mesh.position.set(RX, y - 0.092, 0.08);
          return { s, u, i };
        }),
      film = streifen(0.17, 0.95, 90);
    film.mesh.position.set(-1.75, 0.86, 0.44);
    const lampen = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.0235, 12, 8),
        new THREE.MeshBasicMaterial({ color: '#ffffff' }),
        100,
      ),
      o = new THREE.Object3D(),
      hell = new THREE.Color('#ffab5a'),
      dunkel = new THREE.Color('#3a2418');
    for (let i = 0; i < 100; i++) {
      o.position.set(-0.63 + (i % 10) * 0.14, 1.22 + Math.floor(i / 10) * 0.087, 0.06);
      o.updateMatrix();
      lampen.setMatrixAt(i, o.matrix);
    }
    g.add(lampen);
    const schilder = (
      [
        [-1.75, 'Z3, Berlin'],
        [0, 'ENIAC, Philadelphia'],
        [RX, 'Colossus, Bletchley Park'],
      ] as const
    ).map(([x, n], i) => {
      const br = [1.06, 1.5, 1.36][i]!,
        s = schirm(br, 0.4, 480, { grund: '#efe8d6', rau: 0.9 });
      s.mesh.position.set(x, i === 1 ? 2.42 : 2.08, 0.05);
      g.add(s.mesh);
      teil(
        g,
        (q) =>
          void q
            .nimm(kasten(br + 0.06, 0.46, 0.04, 0.01), holz('#6b4c34', '#432e1e'), [0, 0, -0.025])
            .nimm(kasten(0.06, 0.25, 0.04, 0.005), holz('#6b4c34', '#432e1e'), [0, -0.2, -0.06]),
        [x, i === 1 ? 2.42 : 2.08, 0.05],
      );
      return { n, male: s.male };
    });
    let sek = 1;
    const laufe = (t: number): void => {
      for (const { s, u, i } of lb)
        for (const [q, v] of [
          [s, 1],
          [u, -1],
        ] as const)
          q.male((c, B, H) => {
            c.fillStyle = '#e9dfc4';
            c.fillRect(0, 0, B, H);
            c.fillStyle = '#4a4030';
            const w = B / 26,
              d = (((t * 5 * v) % 1) + 1) % 1;
            for (let k = -1; k < 27; k++) {
              const n = Math.floor(t * 5 * v) - k;
              for (let r = 0; r < 5; r++)
                if (((n * 7919 + r * 104729 + i * 31) >>> 2) & 1) {
                  c.beginPath();
                  c.arc((k + d) * w, H * (0.15 + r * 0.175), H * 0.06, 0, 7);
                  c.fill();
                }
            }
          });
      raeder.forEach((r) => (r.rotation.z = -t * 6));
    };
    const stelle = (s: number): void => {
      sek = Math.round(s * 10);
      const n = sek * 5000,
        zu = Math.floor(sek / 0.8),
        ziffern = String(n * 7).padStart(10, '0');
      for (let i = 0; i < 100; i++)
        lampen.setColorAt(i, Number(ziffern[i % 10]) === Math.floor(i / 10) ? hell : dunkel);
      lampen.instanceColor!.needsUpdate = true;
      film.male((c, B, H) => {
        c.fillStyle = '#3a3128';
        c.fillRect(0, 0, B, H);
        c.fillStyle = '#d8cdb0';
        const r = 26;
        for (let k = 0; k < r; k++) {
          const y = ((k + 0.5) / r) * H;
          for (const x of [0.08, 0.92]) {
            c.beginPath();
            c.arc(B * x, y, B * 0.035, 0, 7);
            c.fill();
          }
          for (let q = 0; q < 8; q++)
            if ((((k + zu) * 7919 + q * 7717) >>> 3) & 1) {
              c.beginPath();
              c.arc(B * (0.2 + q * 0.086), y, B * 0.036, 0, 7);
              c.fill();
            }
        }
      });
      schilder.forEach((q, i) =>
        q.male((c, B, H) => {
          c.fillStyle = '#efe8d6';
          c.fillRect(0, 0, B, H);
          c.textAlign = 'center';
          c.fillStyle = TINTE;
          schrift(c, H * 0.23, 600);
          c.fillText(q.n, B / 2, H * 0.32);
          schrift(c, H * (i === 1 ? 0.33 : 0.27), 700);
          c.fillText(
            i === 0
              ? `${zu} ${zu === 1 ? 'Addition' : 'Additionen'}`
              : i === 1
                ? `${zahl(n, 0)} Additionen`
                : `${zahl(n, 0)} Zeichen`,
            B / 2,
            H * 0.78,
          );
        }),
      );
      text(
        sek === 0
          ? 'Alle drei Maschinen stehen'
          : `Nach ${sek} ${sek === 1 ? 'Sekunde' : 'Sekunden'}: Röhren schalten tausendfach schneller`,
      );
      laufe(1);
    };
    stelle(0.3);
    return {
      gruppe: g,
      blick: [0.02, 0.24, 1],
      naehe: 0.92,
      laeuft: true,
      takt: (_d, t) => (laufe(t), true),
      regler: { name: 'Sekunden vergehen lassen', wert: 0.3, stelle },
      hinweis:
        'Drei Maschinen in stark verkleinerten Ausschnitten. Die Z3 rechnete mit Relais, ENIAC und Colossus mit Röhren.',
    };
  },

  speicherprogramm: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#6b4c34', '#432e1e'),
      hell = holz('#b0885a', '#8a673f'),
      m = messing(),
      H = 0.33,
      NF = 8,
      X = -0.7,
      Y = (i: number): number => 2.72 - i * H;
    // Ein Regal mit acht nummerierten Fächern ist der Speicher; rechts das Rechenwerk mit einem einzigen Ablagefeld
    b.nimm(kasten(2.75, NF * H + 0.14, 0.05, 0.01), hz, [X, 0.2 + (NF * H) / 2 + 0.06, -0.42]);
    for (const s of [-1, 1])
      b.nimm(kasten(0.06, NF * H + 0.3, 0.6, 0.01), hz, [X + s * 1.38, 0.15 + (NF * H) / 2, -0.15]);
    for (let i = 0; i <= NF; i++)
      b.nimm(kasten(2.72, 0.035, 0.56, 0.006), hz, [X, 2.72 + H / 2 - i * H, -0.15]);
    b.nimm(kasten(1.25, 1.0, 0.7, 0.03), guss('#3f4a4f'), [1.72, 1.35, -0.1]).nimm(
      kasten(1.3, 0.08, 0.8, 0.02),
      hz,
      [1.72, 0.8, -0.1],
    );
    for (const sx of [-1, 1])
      for (const z of [-0.36, 0.16]) b.nimm(kasten(0.08, 0.78, 0.08, 0.01), hz, [1.72 + sx * 0.52, 0.39, z]);
    b.nimm(stab([X - 1.62, 0.1, 0.1], [X - 1.62, 2.98, 0.1], 0.02, 10), m).nimm(
      kasten(0.4, 0.05, 0.4, 0.01),
      hz,
      [X - 1.62, 0.08, 0.1],
    );
    g.add(b.fertig());
    const lade = Array.from({ length: NF }, (_, i) => {
      const o = teil(
          g,
          (q) =>
            void q.nimm(
              kasten(2.62, H - 0.06, 0.5, 0.012),
              i > 5 ? hell : holz('#8c6a45', '#67492d'),
              [0, 0, -0.16],
            ),
          [X, Y(i), 0],
        ),
        s = schirm(2.5, H - 0.1, 1100, { grund: '#efe8d6', rau: 0.9 });
      s.mesh.position.set(0, 0, 0.096);
      o.add(s.mesh);
      return { o, male: s.male };
    });
    const zeiger = teil(
        g,
        (q) =>
          void q
            .nimm(
              extr(
                [
                  [0, -0.05],
                  [0.16, -0.05],
                  [0.16, -0.11],
                  [0.3, 0],
                  [0.16, 0.11],
                  [0.16, 0.05],
                  [0, 0.05],
                ],
                0.05,
                { fase: 0.01 },
              ),
              lack('#d9a441', 0.35),
            )
            .nimm(zyl(0.05, 0.05, 0.12, 20), m, [0, 0, 0]),
        [X - 1.62, Y(0), 0.1],
      ),
      reg = schirm(1.0, 0.72, 420, { grund: '#efe8d6', rau: 0.9 }),
      text = bildtext(g);
    reg.mesh.position.set(1.72, 1.36, 0.256);
    g.add(reg.mesh);
    // Kleiner Rechner mit vier Befehlen: 1 hole, 2 addiere, 3 speichere, 4 springe; zweite Ziffer ist die Zelle
    const START = [16, 27, 36, 40, 0, 0, 0, 5],
      WORT = ['', 'Hole Zelle', 'Addiere Zelle', 'Speichere in Zelle', 'Springe zu Zelle'];
    const lauf: { z: number; sp: number[]; r: number }[] = [];
    {
      let sp = START.slice(),
        z = 0,
        r = 0;
      for (let i = 0; i < 25; i++) {
        lauf.push({ z, sp, r });
        const w = sp[z]!,
          op = Math.floor(w / 10),
          a = w % 10;
        z++;
        if (op === 1) r = sp[a]!;
        else if (op === 2) r += sp[a]!;
        else if (op === 3) {
          sp = sp.slice();
          sp[a] = r;
        } else if (op === 4) z = a;
      }
    }
    const stelle = (s: number): void => {
      const p = s * (lauf.length - 1),
        i = Math.min(lauf.length - 1, Math.floor(p + 0.02)),
        q = lauf[i]!,
        w = q.sp[q.z]!,
        op = Math.floor(w / 10),
        a = w % 10,
        n = lauf[Math.min(lauf.length - 1, i + 1)]!,
        f = weich((p - i) * 1.8 - 0.8);
      zeiger.position.y = Y(q.z) + (Y(n.z) - Y(q.z)) * f;
      const nach = f > 0.02 ? n : q;
      lade.forEach(({ o, male }, k) => {
        o.position.z = k === q.z ? 0.16 * (1 - f) : k === a && op !== 4 ? 0.12 : 0;
        male((c, B, HH) => {
          const v = nach.sp[k]!,
            bf = k < 4;
          c.fillStyle = k === q.z ? '#f3d99a' : '#efe8d6';
          c.fillRect(0, 0, B, HH);
          c.textBaseline = 'middle';
          c.textAlign = 'left';
          c.fillStyle = '#8a7a62';
          schrift(c, HH * 0.46, 500);
          c.fillText(String(k), B * 0.025, HH * 0.54);
          c.fillStyle = TINTE;
          schrift(c, HH * 0.72, 700);
          c.fillText(k === 4 || k === 5 ? '' : String(v), B * 0.12, HH * 0.55);
          schrift(c, HH * 0.5, 400);
          c.fillStyle = '#5a4c3a';
          c.fillText(
            bf
              ? `${WORT[Math.floor(v / 10)]} ${v % 10}`
              : k === 6
                ? 'Ergebnis'
                : k === 7
                  ? 'eine Zahl'
                  : 'leer',
            B * 0.32,
            HH * 0.55,
          );
        });
      });
      reg.male((c, B, HH) => {
        c.fillStyle = '#efe8d6';
        c.fillRect(0, 0, B, HH);
        c.textAlign = 'center';
        c.fillStyle = '#5a4c3a';
        schrift(c, HH * 0.17, 500);
        c.fillText('im Rechenwerk', B / 2, HH * 0.24);
        c.fillStyle = TINTE;
        schrift(c, HH * 0.52, 700);
        c.fillText(String(nach.r), B / 2, HH * 0.78);
      });
      text(`Zelle ${q.z} enthält ${w}. Das heißt: ${WORT[op]} ${a}`);
    };
    stelle(0.42);
    return {
      gruppe: g,
      blick: [0.1, 0.22, 1],
      naehe: 0.95,
      regler: { name: 'Befehl für Befehl', wert: 0.42, stelle },
      hinweis:
        'Befehle und Zahlen liegen im selben Regal und sehen gleich aus. Der gelbe Zeiger ist der Befehlszähler. Dieses Programm zählt immer wieder fünf dazu.',
    };
  },

  transistor: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      ge = stoff('glatt', { farbe: '#8f979e', rau: 0.28, metall: 0.6, deckkraft: 0.45 }),
      au = gold();
    // Nachbau des Punktkontakt-Transistors, etwa vierzigfach vergrößert
    b.nimm(kasten(2.3, 0.14, 1.2, 0.02), m, [0, 0.07, 0]).nimm(
      kasten(1.7, 0.42, 0.7, 0.012),
      ge,
      [0, 0.36, 0],
    );
    b.nimm(
      extr(
        [
          [-0.62, 1.12],
          [0.62, 1.12],
          [0.045, 0],
          [-0.045, 0],
        ],
        0.34,
        { fase: 0.012 },
      ),
      stoff('kunststoff', { farbe: '#dfe4df', deckkraft: 0.7 }),
      [0, 0.58, 0],
    );
    for (const s of [-1, 1]) {
      b.nimm(kasten(1.27, 0.022, 0.36, 0.006), au, [s * 0.345, 1.14, 0], [0, 0, s * 62.8]).nimm(
        kasten(0.05, 0.03, 0.36, 0.006),
        au,
        [s * 0.045, 0.585, 0],
      );
      b.nimm(
        rohr(
          [
            [s * 0.62, 1.68, 0.05],
            [s * 0.9, 1.82, 0.12],
            [s * 1.28, 1.6, 0.25],
            [s * 1.42, 0.9, 0.4],
            [s * 1.6, 0.34, 0.5],
          ],
          0.02,
          { seg: 9 },
        ),
        au,
      );
    }
    // Bügel und die zurechtgebogene Büroklammer als Feder
    b.nimm(kasten(0.12, 2.45, 0.2, 0.015), m, [-0.98, 1.3, -0.42])
      .nimm(kasten(1.2, 0.12, 0.2, 0.015), m, [-0.44, 2.48, -0.42])
      .nimm(
        rohr(
          [
            [0.05, 2.48, -0.42],
            [0.1, 2.5, -0.2],
            [0.0, 2.44, 0.0],
            [-0.13, 2.32, 0],
            [0.13, 2.2, 0],
            [-0.13, 2.08, 0],
            [0.13, 1.96, 0],
            [0.0, 1.84, 0],
            [0, 1.7, 0],
          ],
          0.022,
          { seg: 10 },
        ),
        stahl(),
      );
    g.add(b.fertig());
    // Zwei Zeigerinstrumente: ein schwacher Strom hinein, ein starker hinaus
    const uhr = (x: number, t: string): THREE.Group => {
      const s = schirm(0.74, 0.5, 300, { grund: '#efe8d6', rau: 0.8 }),
        q = new THREE.Group();
      teil(q, (w) => void w.nimm(kasten(0.9, 0.78, 0.34, 0.03), schwarz(), [0, 0.39, -0.18]));
      s.mesh.position.set(0, 0.45, 0.0);
      s.mesh.position.z = -0.006;
      s.male((c, B, H) => {
        c.fillStyle = TINTE;
        c.strokeStyle = TINTE;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(B / 2, H * 0.92, H * 0.66, -2.5, -0.64);
        c.stroke();
        for (let i = 0; i <= 10; i++) {
          const a = -2.5 + i * 0.186;
          c.beginPath();
          c.moveTo(B / 2 + Math.cos(a) * H * 0.66, H * 0.92 + Math.sin(a) * H * 0.66);
          c.lineTo(
            B / 2 + Math.cos(a) * H * (i % 5 ? 0.6 : 0.55),
            H * 0.92 + Math.sin(a) * H * (i % 5 ? 0.6 : 0.55),
          );
          c.stroke();
        }
        c.textAlign = 'center';
        schrift(c, H * 0.19, 600);
        c.fillText(t, B / 2, H * 0.62);
      });
      q.add(s.mesh);
      q.position.set(x, 0, 0.62);
      q.rotation.y = -x * 0.12;
      g.add(q);
      return teil(
        q,
        (w) => void w.nimm(kasten(0.014, 0.32, 0.008, 0.001).translate(0, 0.17, 0), lack(ROT)),
        [0, 0.235, 0.012],
      );
    };
    const zeiger = [uhr(-1.75, 'hinein'), uhr(1.75, 'heraus')],
      text = bildtext(g);
    const N = 70,
      hin = new Schwarm(g, N, 0.026, leuchte('#f0c060', 0.35), [0, 0.4, 0]),
      z = zufall(47),
      los = Array.from({ length: N }, () => [z(), z(), z() - 0.5, zwischen(z, 0.8, 1.2)] as const);
    let i1 = 0.5;
    const setze = (t: number): void =>
      los.forEach(([p, q, w, v], i) => {
        const u = (t * 0.32 * v + p) % 1,
          an = i / N < i1;
        hin.setze(
          i,
          an
            ? [
                -0.05 + 0.1 * u + 0.18 * Math.sin(Math.PI * u) * (q - 0.5) * 2,
                0.55 - Math.sin(Math.PI * u) * (0.06 + 0.24 * q),
                w * 0.3,
              ]
            : null,
          0.8,
        );
      });
    const stelle = (s: number): void => {
      i1 = s;
      zeiger[0]!.rotation.z = 0.93 - s * 0.34;
      zeiger[1]!.rotation.z = 0.93 - s * 1.86;
      text(
        s < 0.05
          ? 'Kein Strom am linken Kontakt: Der rechte sperrt'
          : s < 0.5
            ? 'Ein wenig Strom links öffnet den Weg nach rechts'
            : 'Etwas mehr links, viel mehr rechts: Er verstärkt',
      );
      setze(2);
    };
    stelle(0.6);
    return {
      gruppe: g,
      blick: [0.2, 0.24, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Strom am linken Kontakt', wert: 0.6, stelle },
      hinweis:
        'Der Aufbau vom Dezember 1947, stark vergrößert. Der Kristall ist hier durchscheinend, damit du die Ladungen siehst.',
    };
  },

  informationstheorie: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#3b3a3c', '#29282a'),
      m = messing(),
      BR = 3.2,
      HO = 1.55,
      Y0 = 0.62,
      Hf = (p: number): number => (p <= 0 || p >= 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p))),
      X = (p: number): number => (p - 0.5) * BR;
    // Shannons Bogen: Überraschung in Bit über der Wahrscheinlichkeit
    b.nimm(kasten(BR + 0.5, 0.1, 1.5, 0.02), hz, [0, 0.05, 0.3])
      .nimm(kasten(BR + 0.3, Y0 - 0.1, 0.14, 0.01), hz, [0, Y0 / 2 + 0.05, -0.2])
      .nimm(
        rohr(
          Array.from({ length: 61 }, (_, i): V3 => [X(i / 60), Y0 + HO * Hf(i / 60), -0.2]),
          0.03,
          { seg: 12, stuecke: 180 },
        ),
        m,
      )
      .nimm(kasten(BR + 0.3, 0.03, 0.16, 0.004), m, [0, Y0, -0.2]);
    g.add(b.fertig());
    (
      [
        [0, '0 %'],
        [0.5, '50 %'],
        [1, '100 %'],
      ] as const
    ).forEach(([p, t]) => aufschrift(g, 0.6, 0.17, [X(p), Y0 - 0.17, -0.118], { steht: true })(t));
    aufschrift(g, 0.7, 0.18, [X(0.5) + 0.05, Y0 + HO + 0.16, -0.2], { steht: true })('1 Bit');
    const perle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 28, 18), lack(ROT, 0.3)),
      lot = new THREE.Mesh(zyl(0.012, 0.012, 1, 10).translate(0, 0.5, 0), lack(ROT, 0.4));
    perle.castShadow = true;
    g.add(perle, lot);
    // Vierundzwanzig Antworten, wie sie bei dieser Wahrscheinlichkeit fallen könnten
    const NA = 24,
      z = zufall(48),
      los = Array.from({ length: NA }, (_, i) => ({ v: (i + 0.5) / NA, r: z() }))
        .sort((a, c) => a.r - c.r)
        .map((q) => q.v),
      plaetchen = los.map((_, i) => {
        const o = new THREE.Group();
        teil(
          o,
          (q) =>
            void q
              .nimm(zyl(0.105, 0.105, 0.025, 40).translate(0, 0.0125, 0), lack('#e4e8e5', 0.4))
              .nimm(zyl(0.105, 0.105, 0.025, 40).translate(0, -0.0125, 0), lack('#1b2025', 0.4)),
        );
        o.position.set(-1.43 + (i % 12) * 0.26, 0.126, 0.42 + Math.floor(i / 12) * 0.28);
        g.add(o);
        return o;
      }),
      text = bildtext(g);
    const stelle = (s: number): void => {
      const p = klemme(Math.round(s * 100) / 100, 0, 1),
        h = Hf(p);
      perle.position.set(X(p), Y0 + HO * h, -0.2);
      lot.position.set(X(p), Y0, -0.2);
      lot.scale.y = Math.max(0.001, HO * h);
      plaetchen.forEach((o, i) => (o.rotation.x = los[i]! < p ? 0 : Math.PI));
      text(
        p === 0 || p === 1
          ? 'Die Antwort steht fest: keine Überraschung, 0 Bit'
          : p === 0.5
            ? 'Ja und nein gleich wahrscheinlich: 1 Bit je Antwort'
            : `Ja zu ${Math.round(p * 100)} Prozent: im Schnitt ${zahl(h, 2)} Bit je Antwort`,
      );
    };
    stelle(0.88);
    return {
      gruppe: g,
      blick: [0.08, 0.36, 1],
      regler: { name: 'Wie wahrscheinlich ist ein Ja', wert: 0.88, stelle },
      hinweis:
        'Weiß heißt Ja, schwarz Nein. Je vorhersehbarer die Antworten, desto weniger Information steckt in jeder einzelnen.',
    };
  },

  programmiersprache: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#3b3a3c', '#29282a'),
      m = messing(),
      male = anzeige(g, 1.5, 0.62, 620, [-1.55, 1.5, 0.1], 14);
    b.nimm(kasten(1.6, 0.09, 0.8, 0.02), hz, [0.15, 0.045, -0.1]).nimm(
      kasten(1.35, 0.09, 1.0, 0.02),
      hz,
      [1.85, 0.045, 0.1],
    );
    // Zerlegungsbaum: Wurzel oben, Blätter unten
    const KN: { t: string; p: V3; e: number }[] = [
      { t: '=', p: [0.15, 2.3, -0.1], e: -1 },
      { t: 'C', p: [-0.32, 1.62, -0.1], e: 0 },
      { t: '+', p: [0.6, 1.62, -0.1], e: 0 },
      { t: 'A', p: [0.26, 0.9, -0.1], e: 2 },
      { t: 'B', p: [0.96, 0.9, -0.1], e: 2 },
    ];
    b.nimm(stab([0.15, 0.08, -0.22], [0.15, 2.3, -0.22], 0.022, 10), m);
    g.add(b.fertig());
    const faeden = new Faeden(4, 0.018, m),
      knoten = KN.map(({ t, p }) => {
        const o = new THREE.Group(),
          s = schirm(0.4, 0.4, 170, { durchsichtig: true });
        teil(o, (q) => void q.nimm(zyl(0.23, 0.23, 0.06, 44), lack('#e4e8e5', 0.5), [0, 0, 0], [90, 0, 0]));
        s.male((c, B, H) => {
          c.fillStyle = TINTE;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          schrift(c, H * 0.72, 600);
          c.fillText(t, B / 2, H * 0.55);
        });
        s.mesh.position.z = 0.033;
        o.add(s.mesh);
        const r = new THREE.Mesh(ring(0.235, 0.022, 50, 8), lack('#d9a441', 0.35));
        o.add(r);
        o.position.set(...p);
        g.add(o);
        return { o, r };
      });
    g.add(faeden.netz);
    // Vier Lochkarten fallen heraus, eine je Maschinenbefehl
    const BEFEHL: [string, string, number][] = [
        ['Hole A', '0001 1010', 3],
        ['Hole B', '0001 1011', 4],
        ['Addiere', '0010 0000', 2],
        ['Speichere in C', '0011 1100', 1],
      ],
      karten = BEFEHL.map(([t, bits]) => {
        const s = schirm(1.24, 0.5, 460, { grund: '#e9dcb8', rau: 0.9 }),
          o = new THREE.Group();
        s.male((c, B, H) => {
          c.fillStyle = TINTE;
          c.textBaseline = 'middle';
          schrift(c, H * 0.26, 600);
          c.fillText(t, B * 0.06, H * 0.26);
          schrift(c, H * 0.16, 500);
          c.textAlign = 'right';
          c.fillStyle = '#7a6a4a';
          c.fillText(bits, B * 0.95, H * 0.27);
          bits
            .replace(' ', '')
            .split('')
            .forEach((q, i) => {
              c.fillStyle = q === '1' ? '#17130f' : 'rgba(23,19,15,.16)';
              c.fillRect(B * (0.07 + i * 0.11), H * 0.5, B * 0.05, H * 0.34);
            });
        });
        s.mesh.position.z = 0.008;
        o.add(s.mesh);
        teil(
          o,
          (q) =>
            void q.nimm(
              kasten(1.26, 0.52, 0.012, 0.002),
              stoff('papier', { farbe: '#e9dcb8', farbe2: '#d0bf92' }),
            ),
        );
        g.add(o);
        return o;
      }),
      text = bildtext(g);
    const stelle = (s: number): void => {
      const k = Math.round(s * 8),
        TEXT = [
          'Ein Mensch schreibt eine Zeile',
          'Der Compiler sucht das Gleichheitszeichen',
          'Links steht das Ziel, rechts eine Rechnung',
          'Die Rechnung zerfällt in A plus B',
          'Der Baum steht, nun wird übersetzt',
          'A liegt ganz unten, also zuerst holen',
          'Dann B dazuholen',
          'Beide addieren',
          'Das Ergebnis in C ablegen: fertig',
        ];
      const da = [1, 2, 2, 3, 3],
        jetzt = k >= 5 ? BEFEHL[k - 5]![2] : -1;
      knoten.forEach(({ o, r }, i) => {
        o.visible = k >= da[i]!;
        r.visible = i === jetzt || (k < 4 && k === da[i]);
      });
      KN.forEach((q, i) => {
        if (q.e < 0) return;
        const a = KN[q.e]!.p,
          d = k >= da[i]!;
        faeden.setze(i - 1, a, d ? q.p : a);
      });
      karten.forEach((o, i) => {
        const an = k >= 5 + i;
        o.visible = an;
        o.position.set(1.85, 2.02 - i * 0.6, 0.1 + i * 0.12);
        o.rotation.set(-0.16, -0.2, 0);
      });
      male((c, B, H) => {
        c.fillStyle = TINTE;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.44, 500);
        const w = B * 0.15,
          zeichen = ['C', '=', 'A', '+', 'B'],
          ent = [1, 0, 3, 2, 4];
        zeichen.forEach((t, i) => {
          const kn = ent[i]!,
            an = k >= da[kn]! && k < 5 ? k === da[kn] : kn === jetzt;
          if (an) {
            c.fillStyle = 'rgba(217,164,65,.55)';
            c.fillRect(B / 2 + (i - 2) * w - w * 0.45, H * 0.2, w * 0.9, H * 0.6);
          }
          c.fillStyle = TINTE;
          c.fillText(t, B / 2 + (i - 2) * w, H * 0.52);
        });
      });
      text(TEXT[k]!);
    };
    stelle(0.88);
    return {
      gruppe: g,
      blick: [0.06, 0.24, 1],
      regler: { name: 'Übersetzen', wert: 0.88, stelle },
      hinweis:
        'Links die Zeile, wie ein Mensch sie schreibt, in der Mitte ihre Struktur, rechts Befehle für die Maschine. Die Bitmuster sind ausgedacht.',
    };
  },

  antibabypille: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      X = -1.25,
      Y = 1.05,
      R = 0.92,
      weiss = stoff('kunststoff', { farbe: '#e9e6dd' }),
      rosa = lack('#d7a59a', 0.4),
      male = anzeige(g, 2.0, 1.75, 860, [1.15, 1.32, -0.15], -10);
    // Drehscheibe für 28 Tage, 21 davon mit Tablette
    b.nimm(
      dreh(
        [
          [0, -0.05],
          [R, -0.05],
          [R + 0.03, -0.02],
          [R + 0.03, 0.02],
          [R, 0.05],
          [0, 0.05],
        ],
        90,
      ),
      weiss,
      [X, Y, 0],
      [70, 0, 0],
    ).nimm(
      extr(
        [
          [-0.55, 0],
          [0.55, 0],
          [0.42, 0.14],
          [-0.42, 0.14],
        ],
        0.7,
        { fase: 0.012 },
      ),
      guss('#3a3f43'),
      [X, 0, -0.05],
    );
    g.add(b.fertig());
    const scheibe = new THREE.Group(),
      WT = (i: number): number => Math.PI / 2 - (i / 28) * 2 * Math.PI;
    scheibe.position.set(X, Y, 0);
    scheibe.rotation.x = -20 * GRAD;
    g.add(scheibe);
    teil(scheibe, (q) => {
      for (let i = 0; i < 28; i++)
        q.nimm(ring(0.066, 0.008, 28, 6), stoff('kunststoff', { farbe: '#cfcabd' }), [
          0.76 * Math.cos(WT(i)),
          0.76 * Math.sin(WT(i)),
          0.052,
        ]);
    });
    const pillen = Array.from({ length: 21 }, (_, i) =>
        teil(scheibe, (q) => void q.nimm(kugel(0.05, [1, 1, 0.5], 18), rosa), [
          0.76 * Math.cos(WT(i)),
          0.76 * Math.sin(WT(i)),
          0.07,
        ]),
      ),
      zeiger = teil(
        scheibe,
        (q) =>
          void q
            .nimm(
              extr(
                [
                  [-0.03, -0.05],
                  [0.03, -0.05],
                  [0.012, 0.6],
                  [-0.012, 0.6],
                ],
                0.02,
                { fase: 0.004 },
              ),
              lack(ROT),
            )
            .nimm(zyl(0.06, 0.06, 0.05, 26), messing(), [0, 0, 0.01], [90, 0, 0]),
        [0, 0, 0.07],
      ),
      tagschild = schirm(0.62, 0.3, 220, { durchsichtig: true });
    scheibe.add(tagschild.mesh);
    const text = bildtext(g),
      gl = (x: number, m0: number, w: number): number => Math.exp(-(((x - m0) / w) ** 2));
    // Schematisch: Die Hirnanhangdrüse löst den Eisprung mit einem Hormonstoß um Tag 14 aus
    const lh = (d: number): number => 0.14 + 0.82 * gl(d, 13.4, 1.0),
      flach = (d: number): number => 0.13 + 0.015 * Math.sin(d * 1.4);
    const stelle = (s: number): void => {
      const tag = 1 + Math.round(s * 27);
      pillen.forEach((o, i) => (o.visible = i >= tag));
      zeiger.rotation.z = -((tag - 1) / 28) * 2 * Math.PI;
      tagschild.mesh.position.set(-0.4 * Math.cos(WT(tag - 1)), -0.34 * Math.sin(WT(tag - 1)), 0.056);
      tagschild.male((c, B, H) => {
        c.clearRect(0, 0, B, H);
        c.fillStyle = TINTE;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.62, 600);
        c.fillText(`Tag ${tag}`, B / 2, H * 0.55);
      });
      male((c, B, H) => {
        const XT = (d: number): number => B * (0.07 + (0.88 * (d - 1)) / 27);
        (
          [
            ['ohne Pille', 0.44, lh],
            ['mit Pille', 0.92, flach],
          ] as const
        ).forEach(([t, y, f], r) => {
          const y0 = H * y,
            h = H * 0.3;
          c.fillStyle = TINTE;
          c.textAlign = 'left';
          schrift(c, H * 0.062, 600);
          c.fillText(t, B * 0.07, y0 - h * 1.12);
          c.strokeStyle = 'rgba(42,34,25,.45)';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(B * 0.07, y0);
          c.lineTo(B * 0.95, y0);
          c.stroke();
          c.strokeStyle = r ? '#3f7a5c' : ROT;
          c.lineWidth = H * 0.012;
          c.beginPath();
          for (let d = 1; d <= 28; d += 0.2) c.lineTo(XT(d), y0 - h * f(d));
          c.stroke();
          c.fillStyle = r ? '#3f7a5c' : ROT;
          c.beginPath();
          c.arc(XT(tag), y0 - h * f(tag), H * 0.02, 0, 7);
          c.fill();
          if (!r && tag >= 14) {
            c.fillStyle = '#d9a441';
            c.strokeStyle = TINTE;
            c.lineWidth = 3;
            const x = XT(Math.min(tag, 17)) + B * 0.045;
            c.beginPath();
            c.arc(x, y0 - h * 0.62, H * 0.028, 0, 7);
            c.fill();
            c.stroke();
            c.fillStyle = TINTE;
            schrift(c, H * 0.052, 500);
            c.fillText('Eizelle', x + H * 0.045, y0 - h * 0.57);
          }
        });
      });
      text(
        tag < 12
          ? 'Bis hierher sehen beide Kurven gleich aus'
          : tag < 14
            ? 'Ohne Pille steigt jetzt das Hormon steil an'
            : tag < 18
              ? 'Der Hormonstoß löst den Eisprung aus, mit Pille bleibt er weg'
              : tag <= 21
                ? 'Mit Pille wird keine Eizelle frei'
                : 'Sieben Tage Pause, dann beginnt es von vorn',
      );
    };
    stelle(0.5);
    return {
      gruppe: g,
      blick: [0.02, 0.22, 1],
      regler: { name: 'Tag für Tag', wert: 0.5, stelle },
      hinweis:
        'Die Kurven zeigen schematisch das Hormon, das den Eisprung auslöst. Einundzwanzig Tage Tabletten, sieben Tage Pause: So wurde es bald üblich. Die erste Drehscheibe von 1963 hielt zwanzig.',
    };
  },
  dna: () => {
    const g = new THREE.Group(),
      N = 26,
      DY = 0.112,
      R = 0.33,
      Y0 = 0.3,
      W = 34 * GRAD,
      FARBE: Record<string, string> = { A: '#b5523f', T: '#d0b04a', G: '#4f8a6a', C: '#4a7ea3' },
      PAAR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' },
      z = zufall(53),
      folge = Array.from({ length: N }, () => 'ATGC'[Math.floor(z() * 4)]!),
      weiss = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
    // Vier Stränge: 0 und 1 sind die alten, 2 und 3 die neu gebauten Partner
    const holm = new Faeden(4 * (N - 1), 0.045, weiss),
      perlen = new Schwarm(g, 4 * N, 0.052, weiss, [0, 1, 0]),
      sprosse = new Faeden(4 * N, 0.034, weiss),
      farbe = new THREE.Color();
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < N; i++) {
        const b = k === 0 || k === 3 ? folge[i]! : PAAR[folge[i]!]!;
        sprosse.netz.setColorAt(k * N + i, farbe.set(FARBE[b]!));
        perlen.netz.setColorAt(k * N + i, farbe.set(k < 2 ? '#d9ddda' : '#e0b660'));
        if (i) holm.netz.setColorAt(k * (N - 1) + i - 1, farbe.set(k < 2 ? '#d9ddda' : '#e0b660'));
      }
    g.add(holm.netz, sprosse.netz);
    teil(g, (q) => {
      q.nimm(zyl(0.75, 0.8, 0.1, 60), holz('#3b3a3c', '#29282a'), [0, 0.05, 0]).nimm(
        ring(0.36, 0.02, 50, 8),
        messing(),
        [0, 0.11, 0],
        [90, 0, 0],
      );
      for (const s of [0, 146])
        q.nimm(
          stab(
            [R * Math.cos(s * GRAD), 0.1, R * Math.sin(s * GRAD)],
            [R * Math.cos(s * GRAD), Y0, R * Math.sin(s * GRAD)],
            0.018,
            8,
          ),
          messing(),
        );
    });
    const text = bildtext(g),
      ort = (i: number, k: number, cx: number, w: number): V3 => {
        const a = i * W + (k ? 146 * GRAD : 0) + w;
        return [cx + R * Math.cos(a), Y0 + i * DY, R * Math.sin(a)];
      },
      mitte = (a: V3, c: V3): V3 => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    const stelle = (s: number): void => {
      const F = N + 1 - s * (N + 12);
      for (let i = 0; i < N; i++) {
        const o = 0.66 * weich((i - F) / 8),
          da = i > F + 3.5,
          P0 = ort(i, 0, -o, 0),
          Q0 = ort(i, 1, -o, 0),
          P1 = ort(i, 0, o, 0),
          Q1 = ort(i, 1, o, 0),
          M0 = mitte(P0, Q0),
          M1 = mitte(P1, Q1),
          st: [V3, V3, boolean][] = [
            [P0, M0, true],
            [Q1, M1, true],
            [Q0, M0, da],
            [P1, M1, da],
          ];
        st.forEach(([p, m, an], k) => {
          perlen.setze(k * N + i, an ? p : null);
          sprosse.setze(k * N + i, an ? p : m, m);
          if (i) {
            const vor = i - 1,
              ov = 0.66 * weich((vor - F) / 8),
              pv = ort(vor, k === 0 || k === 3 ? 0 : 1, k === 0 || k === 2 ? -ov : ov, 0),
              dv = k < 2 || vor > F + 3.5;
            holm.setze(k * (N - 1) + vor, an && dv ? pv : p, p);
          }
        });
      }
      text(
        s < 0.08
          ? 'Rot liegt stets bei Gelb, Grün stets bei Blau'
          : s < 0.92
            ? 'Jede Hälfte zeigt, was ihr fehlt'
            : 'Aus einem Strang sind zwei gleiche geworden',
      );
    };
    stelle(0.55);
    return {
      gruppe: g,
      blick: [0.05, 0.16, 1],
      naehe: 0.92,
      regler: { name: 'Leiter öffnen', wert: 0.55, stelle },
      hinweis: 'Rot ist A, Gelb ist T, Grün ist G, Blau ist C. Die goldenen Stränge baut die Zelle neu.',
    };
  },

  solarzelle: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#3b3a3c', '#29282a'),
      X = -0.65,
      BR = 2.5,
      T = 1.15,
      Y0 = 0.62,
      HP = 0.72,
      HN = 0.2,
      YO = Y0 + HP + HN;
    // Stark vergrößerter Schnitt: dunkle Schicht mit Elektronenüberschuss oben, helle mit Mangel unten
    b.nimm(kasten(BR + 0.3, 0.1, T + 0.3, 0.02), hz, [X, 0.05, 0]);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        b.nimm(zyl(0.05, 0.05, Y0 - 0.16, 16), messing(), [X + sx * 1.1, (Y0 - 0.06) / 2 + 0.05, sz * 0.45]);
    b.nimm(kasten(BR, 0.06, T, 0.006), alu(), [X, Y0 - 0.03, 0])
      .nimm(
        kasten(BR, HP, T, 0.006),
        stoff('glatt', { farbe: '#8fa0b5', rau: 0.25, metall: 0.2, deckkraft: 0.4 }),
        [X, Y0 + HP / 2, 0],
      )
      .nimm(
        kasten(BR, HN, T, 0.006),
        stoff('glatt', { farbe: '#27407a', rau: 0.2, metall: 0.3, deckkraft: 0.72 }),
        [X, Y0 + HP + HN / 2, 0],
      );
    for (let i = 0; i < 5; i++) b.nimm(kasten(0.07, 0.05, T, 0.008), alu(), [X - 1 + i * 0.5, YO + 0.026, 0]);
    b.nimm(kasten(BR - 0.2, 0.055, 0.09, 0.008), alu(), [X, YO + 0.028, T / 2 - 0.09]);
    const MX = 1.65,
      weg: V3[] = [
        [X + 1.1, YO + 0.06, T / 2 - 0.09],
        [X + 1.5, YO + 0.35, 0.4],
        [1.2, 1.35, 0.2],
        [MX - 0.12, 0.98, 0.1],
        [MX, 0.72, 0.1],
        [MX - 0.1, 0.46, 0.1],
        [1.15, 0.24, 0.2],
        [X + 1.5, 0.3, 0.3],
        [X + 1.2, Y0 - 0.03, 0.3],
      ];
    b.nimm(rohr(weg.slice(0, 4), 0.022, { seg: 8 }), lack('#a8321f', 0.5)).nimm(
      rohr(weg.slice(5), 0.022, { seg: 8 }),
      lack('#2b3136', 0.5),
    );
    b.nimm(kasten(0.7, 0.08, 0.7, 0.02), hz, [MX, 0.04, 0])
      .nimm(kasten(0.1, 0.9, 0.16, 0.012), hz, [MX, 0.5, -0.12])
      .nimm(zyl(0.2, 0.2, 0.42, 34), guss('#3f4a4f'), [MX, 1.0, -0.02], [90, 0, 0])
      .nimm(zyl(0.03, 0.03, 0.3, 14), stahl(), [MX, 1.0, 0.3], [90, 0, 0]);
    g.add(b.fertig());
    const rad = teil(
      g,
      (q) => {
        q.nimm(zyl(0.06, 0.06, 0.08, 20), messing(), [0, 0, 0], [90, 0, 0]);
        for (let i = 0; i < 4; i++)
          q.nimm(
            extr(
              kurve(
                [
                  [0.05, 0],
                  [0.12, 0.3],
                  [0.16, 0.6],
                  [0.04, 0.66],
                  [-0.06, 0.3],
                  [-0.05, 0],
                ],
                24,
              ),
              0.014,
            ),
            lack(['#d9a441', '#e4e8e5'][i % 2]!, 0.45),
            [0, 0, 0],
            [0, 18, i * 90],
          );
      },
      [MX, 1.0, 0.43],
    );
    const kurveW = new THREE.CatmullRomCurve3(
        weg.map((q) => new THREE.Vector3(...q)),
        false,
        'centripetal',
      ),
      NE = 26,
      el = new Schwarm(g, NE, 0.036, lack('#f2f4f2', 0.3), [X, 1, 0]),
      loch = new Schwarm(g, NE, 0.03, schwarz(), [X, 1, 0]),
      licht = new Faeden(NE, 0.012, new THREE.MeshBasicMaterial({ color: '#ffdf8a' })),
      z = zufall(54),
      los = Array.from({ length: NE }, (_, i) => ({
        p: (i + 0.5) / NE,
        x: X + zwischen(z, -1.1, 1.1),
        y: Y0 + zwischen(z, 0.2, 0.6),
        q: zwischen(z, -0.3, 0.5),
      })),
      text = bildtext(g),
      v = new THREE.Vector3();
    licht.netz.userData.unberuecksichtigt = true;
    g.add(licht.netz);
    let hell = 0.8,
      winkel = 0;
    const setze = (t: number): void =>
      los.forEach(({ p, x, y, q }, i) => {
        const an = (i * 0.618) % 1 < hell,
          u = (((t * 0.16 + p) % 1) + 1) % 1,
          start: V3 = [x, y, q];
        const a = u / 0.14,
          y0 = YO + 1.25,
          yp = y0 + (y - y0) * a;
        licht.setze(
          i,
          an && a < 1 ? [x - 0.12 * (1 - a), yp + 0.24, q] : start,
          an && a < 1 ? [x - 0.12 * (1 - a) + 0.02, yp, q] : start,
        );
        loch.setze(i, an && u >= 0.14 && u < 0.97 ? start : null);
        if (!an || u < 0.14) return el.setze(i, null);
        if (u < 0.36) {
          const f = weich((u - 0.14) / 0.22),
            zx = X - 1 + Math.round((x - X + 1) / 0.5) * 0.5;
          return el.setze(i, [x + (zx - x) * f, y + (YO + 0.06 - y) * f ** 0.8, q]);
        }
        if (u < 0.92) {
          kurveW.getPointAt((u - 0.36) / 0.56, v);
          return el.setze(i, [v.x, v.y, v.z + 0.03]);
        }
        const f = weich((u - 0.92) / 0.08);
        el.setze(i, [X + 1.2 + (x - X - 1.2) * f, Y0 + (y - Y0) * f, 0.3 + (q - 0.3) * f]);
      });
    const stelle = (s: number): void => {
      hell = s;
      text(
        s < 0.04
          ? 'Im Dunkeln fließt kein Strom'
          : s < 0.5
            ? 'Wenig Licht, wenig Strom'
            : 'Jedes Lichtteilchen schlägt ein Elektron frei',
      );
      setze(2);
    };
    stelle(0.8);
    return {
      gruppe: g,
      blick: [0.12, 0.26, 1],
      laeuft: true,
      takt: (dt, t) => {
        winkel += dt * 7 * hell;
        rad.rotation.z = winkel;
        setze(t);
        return true;
      },
      regler: { name: 'Helligkeit', wert: 0.8, stelle },
      hinweis:
        'Weiß sind die freien Elektronen, schwarz die Lücken, die sie hinterlassen. Über den Draht kehren sie zurück und treiben unterwegs den Motor.',
    };
  },

  kernkraftwerk: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      st = stahl(),
      be = stoff('beton', { farbe: '#a9aba6', farbe2: '#999b96', p: [0, 0, 0, 0] }),
      XR = -1.72,
      XS = -0.68,
      XT = 1.12,
      heiss = lack('#a8452f', 0.4),
      kuehl = lack('#4a7187', 0.4),
      dampf = lack('#c9d0d1', 0.4),
      HB = { von: Math.PI, bis: Math.PI * 2 };
    b.nimm(kasten(5.1, 0.1, 1.7, 0.02), stoff('glatt', { farbe: '#3a4046', rau: 0.8 }), [0.1, 0.05, 0]);
    // Schutzhülle, vorn aufgeschnitten
    const hx = -1.2,
      RH = 1.18,
      bogenA: P2[] = [
        [RH, 0],
        ...Array.from({ length: 19 }, (_, i): P2 => [
          RH * Math.cos(((i / 18) * Math.PI) / 2),
          1.45 + RH * 0.86 * Math.sin(((i / 18) * Math.PI) / 2),
        ]),
      ],
      bogenI: P2[] = bogenA.map(([x, y]) => [Math.max(0, x - 0.1), y > 1.45 ? 1.45 + (y - 1.45) * 0.905 : y]);
    b.nimm(dreh(bogenA, 60, HB), be, [hx, 0.1, 0]).nimm(dreh([...bogenI].reverse(), 60, HB), be, [
      hx,
      0.1,
      0,
    ]);
    const ganz = (k: P2[]): P2[] => [...k, ...[...k].reverse().map(([x, y]): P2 => [-x, y])];
    b.nimm(extr([...ganz(bogenA), ...ganz(bogenI).reverse()], 0.012), matt('#c3c5c0'), [hx, 0.1, 0]);
    // Reaktor: Druckbehälter mit Brennstäben; daneben der Dampferzeuger
    const topf = (r: number, y0: number, y1: number): P2[] => [
      [0, y0],
      [r * 0.6, y0 + r * 0.14],
      [r, y0 + r * 0.6],
      [r, y1 - r * 0.6],
      [r * 0.6, y1 - r * 0.14],
      [0, y1],
    ];
    for (const [x, r, y0, y1] of [
      [XR, 0.33, 0.35, 1.5],
      [XS, 0.27, 0.5, 2.0],
    ] as const) {
      const a = kurve(topf(r, y0, y1), 30),
        i = kurve(topf(r - 0.05, y0 + 0.05, y1 - 0.05), 30);
      b.nimm(dreh(a, 40, HB), st, [x, 0, 0])
        .nimm(dreh([...i].reverse(), 40, HB), st, [x, 0, 0])
        .nimm(extr([...ganz(a), ...ganz(i).reverse()], 0.012), alu(), [x, 0, 0]);
      for (const s of [-1, 1])
        b.nimm(kasten(0.08, y0 + 0.1 - 0.1, 0.12, 0.01), guss(), [
          x + s * r * 0.7,
          (y0 + 0.1) / 2 + 0.05,
          -0.12,
        ]);
    }
    const glut = leuchte('#c8622a', 0.3);
    for (let i = 0; i < 6; i++) b.nimm(zyl(0.021, 0.021, 0.56, 12), glut, [XR - 0.2 + i * 0.08, 0.83, -0.06]);
    for (let i = 0; i < 3; i++)
      b.nimm(
        rohr(
          [
            [XS - 0.07 - i * 0.045, 0.72, -0.04],
            [XS - 0.07 - i * 0.045, 1.2 + i * 0.05, -0.04],
            [XS, 1.3 + i * 0.09, -0.04],
            [XS + 0.07 + i * 0.045, 1.2 + i * 0.05, -0.04],
            [XS + 0.07 + i * 0.045, 0.72, -0.04],
          ],
          0.016,
          { seg: 8, stuecke: 60 },
        ),
        kupfer(),
      );
    const heissW: V3[] = [
        [XR + 0.1, 1.17, 0],
        [XR + 0.34, 1.17, 0.04],
        [XR + 0.55, 1.1, 0.06],
        [XS - 0.42, 0.68, 0.06],
        [XS - 0.24, 0.62, 0.02],
      ],
      kaltW: V3[] = [
        [XS + 0.2, 0.62, 0.02],
        [XS + 0.16, 0.3, 0.08],
        [XS - 0.3, 0.26, 0.1],
        [XR + 0.5, 0.3, 0.08],
        [XR + 0.33, 0.52, 0.04],
        [XR + 0.1, 0.52, 0],
      ];
    const YT = 1.35,
      dampfW: V3[] = [
        [XS, 1.96, 0],
        [XS, 2.2, 0],
        [XS + 0.2, 2.28, 0],
        [hx + RH + 0.1, 2.05, 0.05],
        [XT - 0.75, 1.75, 0.05],
        [XT - 0.42, YT + 0.2, 0.02],
      ],
      wasserW: V3[] = [
        [XT, 0.42, 0.1],
        [XT - 0.5, 0.3, 0.22],
        [hx + RH + 0.05, 0.55, 0.2],
        [XS + 0.62, 1.05, 0.12],
        [XS + 0.26, 1.05, 0],
      ];
    b.nimm(rohr(heissW, 0.055, { seg: 14 }), heiss)
      .nimm(rohr(kaltW, 0.055, { seg: 14 }), kuehl)
      .nimm(rohr(dampfW, 0.05, { seg: 14 }), dampf)
      .nimm(rohr(wasserW, 0.04, { seg: 12 }), kuehl)
      .nimm(kugel(0.13, [1, 1, 1], 24), guss('#3f4a4f'), [XS - 0.42, 0.27, 0.1])
      .nimm(zyl(0.07, 0.07, 0.22, 20), guss('#3f4a4f'), [XS - 0.42, 0.45, 0.1]);
    // Turbine, Generator und Kondensator
    const gh = kurve(
      [
        [0.2, -0.46],
        [0.24, -0.4],
        [0.42, 0.34],
        [0.43, 0.42],
        [0.36, 0.46],
      ],
      26,
    );
    b.nimm(dreh(gh, 40, HB), guss('#5d6f74'), [XT, YT, 0], [0, 0, -90])
      .nimm(
        extr(
          [...gh.map(([r, y]): P2 => [y, r]), ...[...gh].reverse().map(([r, y]): P2 => [y, r - 0.05])],
          0.012,
        ),
        alu(),
        [XT, YT, 0],
      )
      .nimm(
        extr(
          [
            ...gh.map(([r, y]): P2 => [y, -r]),
            ...[...gh].reverse().map(([r, y]): P2 => [y, 0.05 - r]),
          ].reverse(),
          0.012,
        ),
        alu(),
        [XT, YT, 0],
      );
    b.nimm(kasten(0.72, 0.46, 0.7, 0.03), guss('#5d6f74'), [XT + 0.05, 0.55, -0.12])
      .nimm(zyl(0.3, 0.3, 0.62, 40), lack('#5f7f8c', 0.45), [XT + 1.05, YT, 0], [0, 0, 90])
      .nimm(kasten(0.5, 0.95, 0.5, 0.02), be, [XT + 1.05, 0.57, 0])
      .nimm(kasten(0.2, 0.62, 0.2, 0.01), be, [XT + 0.2, 0.9, -0.25]);
    for (let i = 0; i < 4; i++)
      b.nimm(ring(0.302, 0.012, 40, 8), guss('#3f4a4f'), [XT + 0.84 + i * 0.14, YT, 0], [0, 90, 0]);
    b.nimm(
      rohr(
        [
          [XT + 0.35, 0.5, 0.2],
          [XT + 0.7, 0.42, 0.45],
          [XT + 1.35, 0.3, 0.55],
        ],
        0.045,
        { seg: 12 },
      ),
      kuehl,
    );
    g.add(b.fertig());
    const laeufer = teil(
        g,
        (q) => {
          q.nimm(zyl(0.035, 0.035, 1.5, 18), stahl(), [0.25, 0, 0], [0, 0, 90]);
          [0.17, 0.21, 0.26, 0.31, 0.36].forEach((r, i) => {
            for (let k = 0; k < 14; k++)
              q.nimm(
                kasten(0.02, r - 0.03, 0.05, 0.002).translate(0, r / 2 + 0.02, 0),
                stahl(),
                [-0.32 + i * 0.16, 0, 0],
                [k * (360 / 14), 0, 0],
              );
          });
        },
        [XT, YT, 0],
      ),
      staebe = teil(
        g,
        (q) => {
          q.nimm(kasten(0.48, 0.03, 0.1, 0.006), st, [0, 0.62, 0]);
          for (let i = 0; i < 5; i++)
            q.nimm(zyl(0.017, 0.017, 1.24, 10), schwarz(), [-0.16 + i * 0.08, 0, 0]);
        },
        [XR, 1.2, -0.02],
      );
    const bahn = (p: V3[]): THREE.CatmullRomCurve3 =>
        new THREE.CatmullRomCurve3(
          p.map((q) => new THREE.Vector3(...q)),
          false,
          'centripetal',
        ),
      wege = [
        [bahn(heissW), '#f0b48a'],
        [bahn(kaltW), '#a9c9d8'],
        [bahn(dampfW), '#ffffff'],
        [bahn(wasserW), '#a9c9d8'],
      ] as const,
      tropfen = wege.map(([w, f]) => ({ w, s: new Schwarm(g, 9, 0.03, leuchte(f, 0.25), [0, 1, 0]) })),
      v = new THREE.Vector3(),
      text = bildtext(g);
    let P = 0.7,
      winkel = 0,
      lauf = 0;
    const setze = (): void => {
      laeufer.rotation.x = winkel;
      tropfen.forEach(({ w, s }, k) => {
        for (let i = 0; i < 9; i++) {
          w.getPointAt((lauf * (k === 2 ? 1.6 : 1) + i / 9) % 1, v);
          s.setze(i, [v.x, v.y, v.z + 0.045]);
        }
      });
    };
    const stelle = (s: number): void => {
      P = 1 - s;
      staebe.position.y = 1.78 - s * 0.34;
      glut.emissiveIntensity = 0.04 + 0.42 * P;
      glut.color.set(P < 0.05 ? '#6a5a4c' : '#c8622a');
      text(
        P < 0.03
          ? 'Stäbe unten: abgeschaltet, doch der Kern bleibt warm'
          : `${Math.round(P * 100)} Prozent Leistung, das Reaktorwasser bleibt in der Hülle`,
      );
      setze();
    };
    stelle(0.25);
    return {
      gruppe: g,
      blick: [0.05, 0.26, 1],
      naehe: 0.88,
      laeuft: true,
      takt: (dt) => {
        winkel -= dt * (0.4 + 6 * P);
        lauf += dt * (0.02 + 0.16 * P);
        setze();
        return true;
      },
      regler: { name: 'Steuerstäbe einfahren', wert: 0.25, stelle },
      hinweis:
        'Aufgeschnittenes Schema eines Druckwasserreaktors. Zwei getrennte Kreisläufe: Rot und Blau bleiben in der Hülle, nur Dampf aus dem zweiten erreicht die Turbine.',
    };
  },

  fotolithografie: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      T = 1.3,
      Y0 = 0.3,
      HS = 0.62,
      HO = 0.15,
      HL = 0.18,
      FELD: [number, number, boolean][] = [
        [-1.25, -0.72, false],
        [-0.72, -0.28, true],
        [-0.28, 0.28, false],
        [0.28, 0.72, true],
        [0.72, 1.25, false],
      ],
      si = stoff('glatt', { farbe: '#59636d', rau: 0.28, metall: 0.5 });
    b.nimm(kasten(2.9, 0.12, 1.7, 0.02), holz('#3b3a3c', '#29282a'), [0, 0.06, 0]).nimm(
      kasten(2.5, HS, T, 0.004),
      si,
      [0, Y0 + HS / 2, 0],
    );
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        b.nimm(zyl(0.05, 0.05, Y0 - 0.12, 14), messing(), [sx * 1.05, (Y0 - 0.12) / 2 + 0.12, sz * 0.5]);
    g.add(b.fertig());
    const streifen = (y: number, h: number, mat: (offen: boolean) => THREE.Material, dz = 0): THREE.Group[] =>
      FELD.map(([x0, x1, o]) =>
        teil(
          g,
          (q) =>
            void q.nimm(kasten(x1 - x0 - 0.002, h, T + dz, 0.003), mat(o), [(x0 + x1) / 2, y + h / 2, 0]),
        ),
      );
    const YO = Y0 + HS,
      oxid = streifen(YO, HO, () =>
        stoff('glatt', { farbe: '#8d7fb5', rau: 0.15, metall: 0.1, deckkraft: 0.85 }),
      ),
      weicher = new THREE.MeshStandardMaterial({ color: '#c2703f', roughness: 0.4 }),
      harz = lack('#c2703f', 0.4),
      lackS = streifen(YO + HO, HL, (o) => (o ? weicher : harz)),
      metall = FELD.filter((f) => f[2]).map(([x0, x1]) =>
        teil(
          g,
          (q) =>
            void q.nimm(kasten(x1 - x0, HO + 0.05, T, 0.006), alu(), [
              (x0 + x1) / 2,
              YO + (HO + 0.05) / 2,
              0,
            ]),
        ),
      );
    const dotiert = FELD.filter((f) => f[2]).map(([x0, x1]) =>
      teil(
        g,
        (q) =>
          void q.nimm(
            extr(
              kurve(
                [
                  [x0 - 0.05, YO + 0.001],
                  [x0 - 0.03, YO - 0.13],
                  [(x0 + x1) / 2, YO - 0.2],
                  [x1 + 0.03, YO - 0.13],
                  [x1 + 0.05, YO + 0.001],
                ],
                24,
              ),
              0.012,
            ),
            lack('#d9a441', 0.4),
            [0, 0, T / 2 + 0.004],
          ),
      ),
    );
    // Maske mit Chromstreifen, darüber das Licht
    const YM = 2.05,
      maske = teil(
        g,
        (q) => {
          q.nimm(kasten(2.7, 0.06, T + 0.1, 0.006), klar(), [0, 0, 0]);
          for (const [x0, x1, o] of FELD)
            if (!o)
              q.nimm(
                kasten(x1 - x0, 0.012, T + 0.06, 0.002),
                stoff('glatt', { farbe: '#2b3136', rau: 0.25, metall: 0.6 }),
                [(x0 + x1) / 2, 0.038, 0],
              );
          for (const s of [-1, 1]) q.nimm(kasten(0.05, 0.1, T + 0.2, 0.01), messing(), [s * 1.37, 0, 0]);
        },
        [0, YM, 0],
      ),
      lichtM = new THREE.MeshBasicMaterial({
        color: '#e8d8ff',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      strahl = new THREE.Group();
    for (const [x0, x1, o] of FELD)
      if (o) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, YM - YO - HO - HL, T), lichtM);
        m.position.set((x0 + x1) / 2, (YM + YO + HO + HL) / 2, 0);
        strahl.add(m);
      }
    {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.42, T),
        new THREE.MeshBasicMaterial({
          color: '#e8d8ff',
          transparent: true,
          opacity: 0.07,
          depthWrite: false,
        }),
      );
      m.position.set(0, YM + 0.27, 0);
      strahl.add(m);
    }
    g.add(strahl);
    const regen = new Schwarm(g, 26, 0.026, lack('#d9a441', 0.35), [0, 1.5, 0]),
      z = zufall(57),
      los = Array.from({ length: 26 }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * 0.5 + zwischen(z, -0.2, 0.2),
        q: zwischen(z, -0.6, 0.6),
        p: z(),
      })),
      namen = (
        [
          ['Silizium', Y0 + HS * 0.42],
          ['Glas', YO + HO / 2],
          ['Lack', YO + HO + HL / 2],
        ] as const
      ).map(([n, y]) => {
        const a = aufschrift(g, 0.62, 0.155, [1.6, y, T / 2], { steht: true, links: true });
        return (an: boolean) => a(an ? n : '');
      }),
      text = bildtext(g);
    let schritt = 2;
    const setze = (t: number): void =>
      los.forEach(({ x, q, p }, i) => {
        const u = (t * 0.5 + p) % 1;
        regen.setze(i, schritt === 5 ? [x, YO + 1.3 * (1 - u), q] : null);
      });
    const TEXT = [
      'In feuchter Hitze wächst Glas auf dem Silizium',
      'Darüber kommt ein lichtempfindlicher Lack',
      'Licht fällt durch die Maske und macht den Lack weich',
      'Die weichen Stellen wäscht man weg',
      'Säure frisst das Glas, aber nur in den Fenstern',
      'Lack ab: Fremdatome dringen in die Fenster ein',
      'Metall hinein, und alles beginnt von vorn',
    ];
    const stelle = (s: number): void => {
      const k = Math.round(s * 6);
      schritt = k;
      FELD.forEach(([, , o], i) => {
        oxid[i]!.visible = !(o && k >= 4);
        lackS[i]!.visible = k >= 1 && k <= 4 && !(o && k >= 3);
      });
      weicher.color.set(k === 2 ? '#f0c8a0' : '#c2703f');
      maske.visible = k === 2 || k === 1;
      maske.position.y = k === 1 ? YM + 0.5 : YM;
      strahl.visible = k === 2;
      dotiert.forEach((o) => (o.visible = k >= 5));
      metall.forEach((o) => (o.visible = k === 6));
      namen[2]!(k >= 1 && k <= 4);
      namen[0]!(true);
      namen[1]!(true);
      text(TEXT[k]!);
      setze(2);
    };
    stelle(2 / 6);
    return {
      gruppe: g,
      blick: [0.14, 0.32, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), schritt === 5),
      regler: { name: 'Arbeitsschritte', wert: 2 / 6, stelle },
      hinweis:
        'Ein winziger Ausschnitt einer Scheibe, millionenfach vergrößert. Die Schichten sind zu dick gezeichnet.',
    };
  },

  container: () => {
    const g = new THREE.Group(),
      L = 2.6,
      B = 1.04,
      H = 1.1,
      rot = lack('#8f4433', 0.55),
      rahmen = lack('#7a3729', 0.55),
      dunkel = matt('#17191b'),
      X = -0.55;
    // Gewellte Wand: Trapezprofil, senkrecht gezogen
    const welle = (l: number, n: number): P2[] => {
      const v: P2[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n - 0.5) * l,
          w = l / n;
        v.push([a, 0], [a + w * 0.3, 0], [a + w * 0.5, 0.035], [a + w * 0.8, 0.035]);
      }
      v.push([l / 2, 0]);
      return [...v, ...[...v].reverse().map(([x, y]): P2 => [x, y - 0.014])];
    };
    const kiste = teil(
      g,
      (q) => {
        for (const s of [-1, 1])
          q.nimm(extr(welle(L - 0.16, 22), H - 0.16, {}), rot, [0, H / 2, s * (B / 2 - 0.035)], [-90, 0, 0]);
        q.nimm(extr(welle(B - 0.16, 9), H - 0.16, {}), rot, [L / 2 - 0.05, H / 2, 0], [-90, 0, 90])
          .nimm(kasten(L - 0.1, 0.02, B - 0.1, 0.004), rot, [0, H - 0.05, 0])
          .nimm(kasten(L - 0.1, 0.05, B - 0.1, 0.004), rahmen, [0, 0.06, 0]);
        for (const y of [0.05, H - 0.05])
          for (const s of [-1, 1])
            q.nimm(kasten(L, 0.07, 0.06, 0.008), rahmen, [0, y, s * (B / 2 - 0.03)]).nimm(
              kasten(0.06, 0.07, B, 0.008),
              rahmen,
              [s * (L / 2 - 0.03), y, 0],
            );
        for (const x of [-1, 1])
          for (const s of [-1, 1]) {
            q.nimm(kasten(0.08, H - 0.1, 0.08, 0.008), rahmen, [
              x * (L / 2 - 0.04),
              H / 2,
              s * (B / 2 - 0.04),
            ]);
            for (const y of [0.05, H - 0.05]) {
              const p: V3 = [x * (L / 2 - 0.06), y, s * (B / 2 - 0.055)];
              q.nimm(kasten(0.135, 0.105, 0.125, 0.012), guss('#4b4f53'), p)
                .nimm(extr(rundeck(0.07, 0.036, 0.017), 0.006), dunkel, [p[0], p[1], s * (B / 2 + 0.0085)])
                .nimm(
                  extr(rundeck(0.07, 0.036, 0.017), 0.006),
                  dunkel,
                  [p[0], p[1] + 0.052, p[2]],
                  [90, 0, 0],
                );
            }
          }
        // Türen mit Verriegelungsstangen
        for (const s of [-1, 1]) {
          q.nimm(kasten(0.03, H - 0.18, B / 2 - 0.09, 0.006), rot, [
            -L / 2 + 0.03,
            H / 2,
            s * (B / 4 - 0.025),
          ]);
          for (const w of [0.14, 0.34])
            q.nimm(stab([-L / 2 - 0.005, 0.1, s * w], [-L / 2 - 0.005, H - 0.1, s * w], 0.012, 8), stahl());
        }
      },
      [X, 0.36, 0],
    );
    // Fahrgestell
    const b = new Bau(),
      st = guss('#2f3438');
    for (const s of [-1, 1]) b.nimm(kasten(L + 0.1, 0.1, 0.08, 0.01), st, [X, 0.3, s * 0.3]);
    for (const x of [-1, 0, 1]) b.nimm(kasten(0.1, 0.07, B, 0.01), st, [X + x * (L / 2 - 0.08), 0.315, 0]);
    for (const x of [-0.95, -0.55, 0.75])
      for (const s of [-1, 1])
        b.nimm(
          zyl(0.17, 0.17, 0.12, 34, 0.015),
          stoff('gummi', { farbe: '#26282a' }),
          [X + x, 0.17, s * 0.42],
          [90, 0, 0],
        ).nimm(zyl(0.08, 0.08, 0.13, 24, 0.01), alu(), [X + x, 0.17, s * 0.42], [90, 0, 0]);
    // Rechts eine einzelne Ecke, vergrößert und aufgeschnitten
    const EX = 1.75,
      EY = 0.72,
      E = 0.86;
    b.nimm(kasten(1.15, 0.1, 1.1, 0.02), holz('#3b3a3c', '#29282a'), [EX, 0.05, 0]).nimm(
      kasten(0.3, 0.2, 0.4, 0.02),
      st,
      [EX, 0.2, -0.1],
    );
    b.nimm(kasten(E, E, 0.06, 0.01), guss('#5a6165'), [EX, EY, -0.4])
      .nimm(kasten(0.07, E, E, 0.01), guss('#5a6165'), [EX - E / 2 + 0.035, EY, 0])
      .nimm(kasten(0.07, E, E, 0.01), guss('#5a6165'), [EX + E / 2 - 0.035, EY, 0])
      .nimm(kasten(E, 0.08, E, 0.01), guss('#5a6165'), [EX, EY - E / 2 + 0.04, 0]);
    b.nimm(
      extr(rechteckLoch(E, E), 0.11, { loecher: [rundeck(0.56, 0.27, 0.12).reverse()] }),
      guss('#5a6165'),
      [EX, EY + E / 2 - 0.055, 0],
      [90, 0, 0],
    );
    g.add(b.fertig());
    const zapfenForm = (q: Bau, k: number): void =>
      void q
        .nimm(
          extr(rundeck(0.5 * k, 0.21 * k, 0.09 * k), 0.17 * k, { fase: 0.02 * k }),
          messing(),
          [0, -0.3 * k, 0],
          [90, 0, 0],
        )
        .nimm(zyl(0.09 * k, 0.09 * k, 0.4 * k, 20), stahl(), [0, -0.06 * k, 0]);
    const greifer = teil(
        g,
        (q) => {
          for (const s of [-1, 1])
            q.nimm(kasten(L, 0.09, 0.09, 0.01), lack('#d9a441', 0.45), [0, 0.09, s * 0.3]);
          for (const x of [-1, 1])
            q.nimm(kasten(0.14, 0.09, B - 0.02, 0.01), lack('#d9a441', 0.45), [x * (L / 2 - 0.06), 0.09, 0]);
          q.nimm(kasten(0.7, 0.2, 0.62, 0.02), lack('#d9a441', 0.45), [0, 0.17, 0]);
          for (const x of [-1, 1])
            for (const s of [-1, 1])
              q.nimm(stab([x * 0.28, 0.25, s * 0.24], [x * 0.2, 2.2, s * 0.2], 0.011, 6), stahl());
        },
        [X, 2.2, 0],
      ),
      kleine = [-1, 1].flatMap((x) =>
        [-1, 1].map((s) =>
          teil(greifer, (q) => zapfenForm(q, 0.13), [x * (L / 2 - 0.06), 0.045, s * (B / 2 - 0.055)]),
        ),
      ),
      gross = teil(
        g,
        (q) => {
          zapfenForm(q, 1);
          q.nimm(kasten(0.72, 0.12, 0.4, 0.02), lack('#d9a441', 0.45), [0, 0.18, 0]).nimm(
            stab([0, 0.2, 0], [0, 0.42, 0], 0.05, 16),
            stahl(),
          );
        },
        [EX, 1.4, 0],
      ),
      text = bildtext(g);
    greifer.children.forEach((o) =>
      o.traverse((q) => {
        if (q instanceof THREE.Mesh && q.material === stahl()) q.userData.unberuecksichtigt = true;
      }),
    );
    const stelle = (s: number): void => {
      const ab = weich(s / 0.35),
        zu = weich((s - 0.38) / 0.2),
        auf = weich((s - 0.62) / 0.38);
      kiste.position.y = 0.36 + 0.62 * auf;
      greifer.position.y = 0.36 + H + 0.62 * (1 - ab) + 0.62 * auf;
      kleine.forEach((o) => (o.rotation.y = (zu * Math.PI) / 2));
      gross.position.y = EY + E / 2 + 0.02 + 0.5 * (1 - ab);
      gross.rotation.y = (zu * Math.PI) / 2;
      text(
        s < 0.33
          ? 'Der Greifer senkt sich auf die vier Ecken'
          : s < 0.6
            ? 'Vier Zapfen drehen sich um neunzig Grad'
            : 'Verriegelt: Was in der Kiste steckt, ist dem Kran egal',
      );
    };
    stelle(0.72);
    return {
      gruppe: g,
      blick: [-0.28, 0.3, 1],
      naehe: 0.94,
      regler: { name: 'Greifen und heben', wert: 0.72, stelle },
      hinweis:
        'Rechts eine der acht genormten Ecken, vergrößert und vorn offen. Überall auf der Welt passt derselbe Zapfen hinein.',
    };
  },

  festplatte: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      N = 50,
      R = 1.05,
      X = -0.45,
      Y0 = 0.32,
      DY = 0.026,
      st = stahl(),
      XA = 1.12;
    b.nimm(kasten(3.4, 0.12, 2.3, 0.02), guss('#3a4247'), [0.1, 0.06, -0.05])
      .nimm(zyl(0.2, 0.24, 0.16, 34), guss('#4b4f53'), [X, 0.2, 0])
      .nimm(zyl(0.07, 0.07, 2.25, 26), st, [X, 1.2, 0])
      .nimm(kasten(0.16, 2.2, 0.1, 0.012), st, [XA + 0.32, 1.2, -0.12])
      .nimm(kasten(0.16, 2.2, 0.1, 0.012), st, [XA + 0.32, 1.2, 0.12])
      .nimm(kasten(0.36, 0.08, 0.5, 0.012), guss('#4b4f53'), [XA + 0.32, 2.3, 0]);
    g.add(b.fertig());
    const platten = new THREE.InstancedMesh(
        zyl(R, R, 0.009, 90),
        stoff('glatt', { farbe: '#8a5a3c', rau: 0.3, metall: 0.25 }),
        N,
      ),
      o = new THREE.Object3D(),
      spur = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.012, 8, 100).rotateX(Math.PI / 2),
        leuchte('#ffd27a', 0.6),
      ),
      bits = new Schwarm(g, 40, 0.017, lack('#fff3d6', 0.4), [X, 1, 0]),
      arm = teil(g, (q) => {
        q.nimm(kasten(0.34, 0.2, 0.4, 0.015), guss('#5d6f74'), [0.32, 0, 0]);
      }),
      gabel = teil(arm, (q) => {
        for (const y of [-1, 1])
          q.nimm(kasten(1.15, 0.016, 0.07, 0.003), alu(), [-0.42, y * 0.045, 0]).nimm(
            kasten(0.09, 0.022, 0.06, 0.003),
            messing(),
            [-0.95, y * 0.026, 0],
          );
        q.nimm(kasten(0.2, 0.13, 0.09, 0.01), alu(), [0.2, 0, 0]);
      }),
      text = bildtext(g);
    platten.castShadow = true;
    platten.receiveShadow = true;
    g.add(platten, spur);
    // Rund um die gewählte Scheibe rücken die Nachbarn auseinander, sonst sähe man nichts
    let scheibe = 30,
      track = 40;
    const Y = (i: number): number => {
      const d = i - scheibe;
      return Y0 + i * DY + (d > 0 ? 0.42 : d === 0 ? 0 : -0.0) + 0.06;
    };
    const setze = (t: number): void => {
      const r = R - 0.1 - (track / 99) * 0.52,
        y = Y(scheibe) + 0.02;
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 6.283 - t * 2.2;
        bits.setze(i, (i * 7919) % 5 < 3 ? [X + r * Math.cos(a), y, r * Math.sin(a)] : null);
      }
    };
    const stelle = (s: number): void => {
      scheibe = Math.min(N - 1, Math.floor(s * N));
      track = Math.floor((s * N - scheibe) * 99.9);
      for (let i = 0; i < N; i++) {
        o.position.set(X, Y(i), 0);
        o.updateMatrix();
        platten.setMatrixAt(i, o.matrix);
      }
      platten.instanceMatrix.needsUpdate = true;
      platten.computeBoundingSphere();
      const r = R - 0.1 - (track / 99) * 0.52,
        y = Y(scheibe);
      spur.scale.set(r, 1, r);
      spur.position.set(X, y + 0.008, 0);
      arm.position.set(XA, y, 0);
      gabel.position.x = X + r - XA + 0.95;
      text(`Scheibe ${scheibe + 1}, Spur ${track + 1}: Der Arm fährt direkt dorthin`);
      setze(1);
    };
    stelle(0.565);
    return {
      gruppe: g,
      blick: [0.1, 0.42, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Eintrag suchen', wert: 0.565, stelle },
      hinweis:
        'Fünfzig Scheiben, ein Arm. Über der gewählten Scheibe ist der Stapel hier aufgeklappt, damit du die Spur siehst.',
    };
  },

  perceptron: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(58),
      male = anzeige(g, 2.35, 1.95, 980, [-0.75, 1.45, -0.1], 8);
    // Zwei Gruppen von Beispielen, trennbar durch eine Gerade
    const pkt: { x: number; y: number; k: 1 | -1 }[] = [];
    while (pkt.length < 22) {
      const x = zwischen(z, -0.92, 0.92),
        y = zwischen(z, -0.88, 0.88),
        q = 0.62 * x + 0.78 * y - 0.05;
      if (
        Math.abs(q) > 0.13 &&
        pkt.filter((p) => p.k === (q > 0 ? 1 : -1)).length < 11 &&
        pkt.every((p) => Math.hypot(p.x - x, p.y - y) > 0.21)
      )
        pkt.push({ x, y, k: q > 0 ? 1 : -1 });
    }
    const lauf: { w: V3; i: number; falsch: number }[] = [],
      fehl = (w: V3): number => pkt.filter((p) => (w[0] * p.x + w[1] * p.y + w[2]) * p.k <= 0).length;
    {
      let w: V3 = [0.5, -0.45, 0.25];
      lauf.push({ w, i: -1, falsch: fehl(w) });
      for (let r = 0; r < 60 && lauf[lauf.length - 1]!.falsch; r++)
        for (let i = 0; i < pkt.length; i++) {
          const p = pkt[i]!;
          if ((w[0] * p.x + w[1] * p.y + w[2]) * p.k <= 0) {
            w = [w[0] + 0.16 * p.k * p.x, w[1] + 0.16 * p.k * p.y, w[2] + 0.16 * p.k * 0.55];
            lauf.push({ w, i, falsch: fehl(w) });
            if (!fehl(w)) break;
          }
        }
    }
    // Drei Drehregler sind die Gewichte
    b.nimm(
      kasten(1.0, 2.2, 0.35, 0.02),
      stoff('glatt', { farbe: '#39444a', rau: 0.6 }),
      [1.45, 1.16, -0.15],
    ).nimm(kasten(1.1, 0.08, 0.5, 0.02), schwarz(), [1.45, 0.04, -0.15]);
    g.add(b.fertig());
    const regler = ['quer', 'hoch', 'Schwelle'].map((n, i) => {
        const y = 1.92 - i * 0.66,
          s = schirm(0.9, 0.62, 300, { grund: '#efe8d6' });
        s.mesh.position.set(1.45, y, 0.027);
        s.male((c, B, H) => {
          c.fillStyle = '#efe8d6';
          c.fillRect(0, 0, B, H);
          c.strokeStyle = TINTE;
          c.lineWidth = 3;
          for (let k = 0; k <= 12; k++) {
            const a = (k / 12 - 0.5) * 4.7 - Math.PI / 2;
            c.beginPath();
            c.moveTo(B * 0.36 + Math.cos(a) * H * 0.36, H * 0.5 + Math.sin(a) * H * 0.36);
            c.lineTo(B * 0.36 + Math.cos(a) * H * 0.43, H * 0.5 + Math.sin(a) * H * 0.43);
            c.stroke();
          }
          c.fillStyle = TINTE;
          c.textAlign = 'center';
          schrift(c, H * 0.125, 500);
          c.fillText(n, B * 0.805, H * 0.545);
        });
        g.add(s.mesh);
        return teil(
          g,
          (q) =>
            void q
              .nimm(zyl(0.17, 0.18, 0.1, 40), schwarz(), [0, 0, 0.04], [90, 0, 0])
              .nimm(kasten(0.02, 0.15, 0.012, 0.002), matt('#f2f4f2'), [0, 0.085, 0.092]),
          [1.45 - 0.126, y, 0.03],
        );
      }),
      text = bildtext(g);
    const stelle = (s: number): void => {
      const n = Math.round(s * (lauf.length - 1)),
        { w, i: jetzt, falsch } = lauf[n]!;
      regler.forEach((o, i) => (o.rotation.z = -klemme(w[i]! / 1.1, -1, 1) * 2.3));
      male((c, B, H) => {
        const X = (x: number): number => B * (0.5 + x * 0.47),
          Y = (y: number): number => H * (0.5 - y * 0.46),
          n2 = w[0] ** 2 + w[1] ** 2 || 1,
          px = (-w[2] * w[0]) / n2,
          py = (-w[2] * w[1]) / n2,
          dx = -w[1] / Math.sqrt(n2),
          dy = w[0] / Math.sqrt(n2);
        c.save();
        c.beginPath();
        c.rect(B * 0.01, H * 0.01, B * 0.98, H * 0.98);
        c.clip();
        c.fillStyle = 'rgba(217,164,65,.28)';
        c.beginPath();
        c.moveTo(X(px + dx * 3), Y(py + dy * 3));
        c.lineTo(X(px - dx * 3), Y(py - dy * 3));
        c.lineTo(X(px - dx * 3 + w[0] * 9), Y(py - dy * 3 + w[1] * 9));
        c.lineTo(X(px + dx * 3 + w[0] * 9), Y(py + dy * 3 + w[1] * 9));
        c.closePath();
        c.fill();
        c.strokeStyle = TINTE;
        c.lineWidth = H * 0.009;
        c.beginPath();
        c.moveTo(X(px + dx * 3), Y(py + dy * 3));
        c.lineTo(X(px - dx * 3), Y(py - dy * 3));
        c.stroke();
        c.restore();
        pkt.forEach((p, i) => {
          const x = X(p.x),
            y = Y(p.y),
            r = H * 0.026,
            f = (w[0] * p.x + w[1] * p.y + w[2]) * p.k <= 0;
          c.fillStyle = p.k > 0 ? '#c07a22' : '#24363f';
          c.beginPath();
          if (p.k > 0) c.arc(x, y, r, 0, 7);
          else c.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76);
          c.fill();
          if (f || i === jetzt) {
            c.strokeStyle = f ? ROT : TINTE;
            c.lineWidth = H * 0.007;
            c.beginPath();
            c.arc(x, y, r * 1.9, 0, 7);
            c.stroke();
          }
        });
      });
      text(
        n === 0
          ? `Noch nichts gelernt: ${falsch} von ${pkt.length} liegen falsch`
          : falsch
            ? `${n} ${n === 1 ? 'Fehler' : 'Fehler'} gemacht, ${n} Mal nachgestellt: noch ${falsch} falsch`
            : 'Alle richtig: Die Linie trennt die beiden Gruppen',
      );
    };
    stelle(0.5);
    return {
      gruppe: g,
      blick: [0.02, 0.18, 1],
      regler: { name: 'Aus Fehlern lernen', wert: 0.5, stelle },
      hinweis:
        'Runde und eckige Punkte sollen auf verschiedene Seiten. Nach jedem Fehler drehen sich die drei Regler ein kleines Stück.',
    };
  },
  ic: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#3b3a3c', '#29282a'),
      X = [-1.75, 0, 1.75],
      Y = 0.42;
    // Dieselbe kleine Schaltung dreimal: gelötet, in einem Kristall mit losen Drähten, gedruckt
    const art = (['#aeb6bb', '#b98a4c', '#c9a13c', '#b87345'] as const).map((f) => leuchte(f)),
      gelb = art[3]!,
      [tr, wi, ko] = art as [
        THREE.MeshStandardMaterial,
        THREE.MeshStandardMaterial,
        THREE.MeshStandardMaterial,
        THREE.MeshStandardMaterial,
      ],
      gd = leuchte('#d9b25a'),
      al = leuchte('#c2c7ca'),
      si = [leuchte('#7f8a92'), leuchte('#8f7a66'), leuchte('#8c8250')] as const,
      pl = [leuchte('#6a7f9c'), leuchte('#7d6a8c'), leuchte('#6f8a7a')] as const,
      GRUPPE = [
        [tr, si[0], pl[0]],
        [wi, si[1], pl[1]],
        [ko, si[2], pl[2]],
        [gelb, gd, al],
      ],
      GRUND = GRUPPE.map((q) => q.map((m) => m.color.clone()));
    for (const x of X) b.nimm(kasten(1.5, Y - 0.08, 1.3, 0.02), hz, [x, (Y - 0.08) / 2, 0]);
    // Lötbrett
    const bx = X[0]!;
    b.nimm(kasten(1.3, 0.05, 1.05, 0.01), stoff('glatt', { farbe: '#6b5236', rau: 0.7 }), [bx, Y - 0.05, 0]);
    for (const [x, z] of [
      [-0.36, -0.18],
      [0.34, -0.18],
    ] as const) {
      b.nimm(zyl(0.13, 0.13, 0.17, 30, 0.015), tr, [bx + x, Y + 0.2, z]).nimm(
        zyl(0.155, 0.155, 0.02, 30),
        tr,
        [bx + x, Y + 0.115, z],
      );
      for (let i = 0; i < 3; i++)
        b.nimm(
          stab([bx + x + (i - 1) * 0.06, Y - 0.03, z], [bx + x + (i - 1) * 0.06, Y + 0.12, z], 0.008, 6),
          alu(),
        );
    }
    for (const [x, z, w] of [
      [-0.02, -0.4, 0],
      [-0.4, 0.22, 90],
      [0.4, 0.22, 90],
    ] as const) {
      b.nimm(zyl(0.05, 0.05, 0.26, 20, 0.02), wi, [bx + x, Y + 0.05, z], [90, 0, w === 90 ? 0 : 90]);
      for (let i = 0; i < 3; i++)
        b.nimm(
          zyl(0.0515, 0.0515, 0.022, 20),
          lack(['#8f2f22', '#2a2a2a', '#d0b04a'][i]!),
          w ? [bx + x, Y + 0.05, z - 0.07 + i * 0.055] : [bx - 0.09 + i * 0.055, Y + 0.05, z],
          w ? [90, 0, 0] : [0, 0, 90],
        );
    }
    for (const x of [-0.1, 0.12]) b.nimm(kugel(0.1, [0.45, 1, 1], 20), ko, [bx + x, Y + 0.13, 0.12]);
    for (const p of [
      [
        [-0.36, -0.18],
        [-0.36, -0.4],
        [-0.16, -0.4],
      ],
      [
        [0.34, -0.18],
        [0.34, -0.4],
        [0.12, -0.4],
      ],
      [
        [-0.3, -0.18],
        [-0.1, 0.04],
        [0.12, 0.02],
        [0.28, -0.18],
      ],
      [
        [-0.42, -0.18],
        [-0.4, 0.08],
      ],
      [
        [0.4, -0.18],
        [0.4, 0.08],
      ],
      [
        [-0.4, 0.36],
        [-0.4, 0.45],
        [0.4, 0.45],
        [0.4, 0.36],
      ],
      [
        [-0.1, 0.22],
        [-0.1, 0.45],
      ],
      [
        [0.12, 0.22],
        [0.12, 0.45],
      ],
    ])
      b.nimm(
        rohr(
          p.map(([x, z], i): V3 => [bx + x!, Y - 0.005 + (i && i < p.length - 1 ? 0.03 : 0), z!]),
          0.016,
          { seg: 7, spannung: 0.1 },
        ),
        gelb,
      );
    // Kilbys Stab aus Germanium, elf Millimeter lang
    const kx = X[1]!;
    b.nimm(kasten(1.35, 0.03, 0.95, 0.004), klar(), [kx, Y - 0.06, 0]);
    b.nimm(kasten(0.34, 0.09, 0.2, 0.01), si[0], [kx - 0.27, Y, 0])
      .nimm(kasten(0.3, 0.09, 0.12, 0.01), si[1], [kx + 0.05, Y, 0.04])
      .nimm(kasten(0.26, 0.09, 0.2, 0.01), si[2], [kx + 0.33, Y, 0])
      .nimm(kasten(0.14, 0.05, 0.1, 0.012), schwarz(), [kx - 0.27, Y + 0.06, 0]);
    for (const [x, z] of [
      [-0.55, -0.3],
      [-0.55, 0.3],
      [0.55, -0.3],
      [0.55, 0.3],
    ] as const)
      b.nimm(kasten(0.2, 0.02, 0.26, 0.004), al, [kx + x, Y - 0.035, z]);
    for (const [x0, z0, x1, z1, h] of [
      [-0.55, -0.3, -0.34, -0.03, 0.3],
      [-0.55, 0.3, -0.3, 0.05, 0.24],
      [-0.2, 0.02, 0.0, 0.05, 0.22],
      [0.12, 0.05, 0.3, 0.03, 0.26],
      [0.55, -0.3, 0.4, -0.04, 0.34],
      [0.55, 0.3, 0.36, 0.06, 0.22],
      [-0.2, -0.05, 0.26, -0.05, 0.4],
    ] as const)
      b.nimm(
        rohr(
          [
            [kx + x0, Y + (Math.abs(x0) > 0.5 ? -0.02 : 0.05), z0],
            [kx + x0 * 0.8 + x1 * 0.2, Y + h * 0.8, z0 * 0.8 + z1 * 0.2],
            [kx + (x0 + x1) / 2, Y + h, (z0 + z1) / 2],
            [kx + x0 * 0.2 + x1 * 0.8, Y + h * 0.8, z0 * 0.2 + z1 * 0.8],
            [kx + x1, Y + 0.05, z1],
          ],
          0.0085,
          { seg: 7 },
        ),
        gd,
      );
    // Noyces flacher Chip: alles liegt unter Glas, die Leitungen sind aufgedampft
    const nx = X[2]!;
    b.nimm(kasten(1.1, 0.07, 1.0, 0.006), stoff('glatt', { farbe: '#3b4752', rau: 0.2, metall: 0.5 }), [
      nx,
      Y - 0.04,
      0,
    ]);
    const fleck = (x: number, z: number, w: number, t: number, m: THREE.Material, h = 0.012, y = 0): void =>
      void b.nimm(kasten(w, h, t, 0.003), m, [nx + x, Y + y, z]);
    for (const x of [-0.3, 0.3]) {
      fleck(x, -0.22, 0.26, 0.26, pl[0]);
      fleck(x, -0.22, 0.16, 0.16, tr, 0.012, 0.008);
      fleck(x + 0.03, -0.22, 0.06, 0.08, pl[0], 0.012, 0.016);
      fleck(x, 0.2, 0.07, 0.34, pl[1]);
    }
    fleck(0, -0.4, 0.3, 0.06, pl[1]);
    fleck(0, 0.16, 0.24, 0.3, pl[2]);
    for (const [x, z, w, t] of [
      [-0.3, -0.05, 0.05, 0.16],
      [0.3, -0.05, 0.05, 0.16],
      [0, 0.42, 0.95, 0.05],
      [0, -0.22, 0.42, 0.045],
      [-0.3, 0.395, 0.05, 0.06],
      [0.3, 0.395, 0.05, 0.06],
      [0, 0.345, 0.05, 0.14],
      [-0.3, -0.38, 0.05, 0.12],
      [0.3, -0.38, 0.05, 0.12],
      [-0.21, -0.42, 0.18, 0.045],
      [0.21, -0.42, 0.18, 0.045],
      [-0.47, -0.22, 0.1, 0.1],
      [0.47, -0.22, 0.1, 0.1],
      [-0.47, 0.42, 0.1, 0.1],
      [0.47, 0.42, 0.1, 0.1],
    ] as const)
      fleck(x, z, w, t, al, 0.014, 0.02);
    g.add(b.fertig());
    (['Gelötet', 'Kilby 1958', 'Noyce 1959'] as const).forEach((t, i) =>
      aufschrift(g, 1.3, 0.2, [X[i]!, 0.18, 0.66], { steht: true })(t),
    );
    const text = bildtext(g),
      TEXT = [
        'Transistor: Dose, Kristallstück, Fleck im Silizium',
        'Widerstand: Röllchen, schmaler Steg, schmale Bahn',
        'Kondensator: Tropfen, Grenzschicht, dünne Fläche',
        'Leitung: gelöteter Draht, loser Golddraht, Aufdruck',
      ];
    const stelle = (s: number): void => {
      const k = Math.round(s * 3);
      GRUPPE.forEach((q, i) =>
        q.forEach((m, j) => {
          m.color.copy(GRUND[i]![j]!);
          if (i === k) m.color.set('#f0b04a');
          m.emissive.set('#e08a2a');
          m.emissiveIntensity = i === k ? 0.3 : 0;
        }),
      );
      if (k === 3) tr.color.copy(GRUND[0]![0]!);
      text(TEXT[k]!);
    };
    stelle(1);
    return {
      gruppe: g,
      blick: [0.04, 0.62, 1],
      naehe: 0.88,
      regler: { name: 'Bauteil hervorheben', wert: 1, stelle },
      hinweis:
        'Alle drei Stücke sind auf gleiche Größe gebracht. Das Lötbrett maß einige Zentimeter, Kilbys Stab gut einen, Noyces Chip nur Millimeter.',
    };
  },

  mosfet: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#3b3a3c', '#29282a'),
      m = messing(),
      T = 1.0,
      Y0 = 0.36,
      HS = 0.86,
      YO = Y0 + HS,
      X = -0.35,
      HG = 0.08;
    b.nimm(kasten(3.6, 0.1, 1.5, 0.02), hz, [0.25, 0.05, 0]);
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
        [0.42, 0.001],
        [0.45, -0.2],
        [0.6, -0.36],
        [0.95, -0.38],
        [1.15, -0.3],
        [1.2, 0.001],
      ],
      26,
    );
    for (const s of [-1, 1]) {
      b.nimm(
        extr(
          wanne.map(([x, y]): P2 => [s * x, y]),
          T - 0.012,
        ),
        stoff('glatt', { farbe: '#3b5f9a', rau: 0.3, deckkraft: 0.62 }),
        [X, YO - 0.002, 0],
      ).nimm(kasten(0.42, 0.1, T, 0.008), alu(), [X + s * 0.86, YO + 0.05, 0]);
    }
    b.nimm(kasten(1.0, HG, T, 0.004), stoff('glatt', { farbe: '#cfe6e2', rau: 0.08, deckkraft: 0.55 }), [
      X,
      YO + HG / 2,
      0,
    ]).nimm(kasten(0.96, 0.16, T, 0.012), kupfer(), [X, YO + HG + 0.08, 0]);
    // Stromkreis: links hinein, rechts über die Lampe zurück
    const LX = 1.55,
      l = leuchte('#d8cfa8', 0.02),
      li = new THREE.PointLight('#ffd890', 0, 2, 2);
    b.nimm(
      rohr(
        [
          [X + 0.86, YO + 0.1, 0.1],
          [X + 0.95, YO + 0.4, 0.15],
          [1.1, YO + 0.36, 0.15],
          [LX - 0.05, 0.98, 0.1],
          [LX, 0.72, 0],
        ],
        0.02,
        { seg: 8 },
      ),
      lack('#a8321f', 0.5),
    ).nimm(
      rohr(
        [
          [X - 0.86, YO + 0.1, 0.1],
          [X - 0.98, YO + 0.42, 0.15],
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
    );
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
    // Zuleitung zur Steuerelektrode: ein Schieber hebt die Spannung
    const gate = teil(
        g,
        (q) =>
          void q
            .nimm(
              rohr(
                [
                  [X, YO + HG + 0.16, 0],
                  [X, YO + 0.5, 0],
                  [X, YO + 0.78, 0],
                ],
                0.02,
                { seg: 8 },
              ),
              kupfer(),
            )
            .nimm(kugel(0.07, [1, 1, 1], 24), m, [X, YO + 0.8, 0]),
      ),
      schild = schirm(0.9, 0.3, 320, { grund: '#efe8d6', rau: 0.9 }),
      z = zufall(59);
    void gate;
    schild.mesh.position.set(X + 0.58, YO + 0.8, 0);
    g.add(schild.mesh);
    const NW = 44,
      NK = 46,
      el = new Schwarm(g, NW + NK, 0.026, lack('#f2f4f2', 0.3), [X, 1, 0]),
      plus = new Schwarm(g, 12, 0.032, lack(ROT, 0.4), [X, YO + HG + 0.08, 0]),
      wol = Array.from({ length: NW }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * zwischen(z, 0.55, 1.08),
        y: -zwischen(z, 0.05, 0.3),
        q: zwischen(z, -0.44, 0.46),
        p: z() * 6,
      })),
      kan = Array.from({ length: NK }, () => ({
        u: z(),
        y: -zwischen(z, 0.3, 0.8),
        q: zwischen(z, -0.42, 0.47),
      })),
      text = bildtext(g);
    let U = 0.8;
    const setze = (t: number): void => {
      wol.forEach((w, i) =>
        el.setze(i, [X + w.x + 0.02 * Math.sin(t * 3 + w.p), YO + w.y + 0.02 * Math.cos(t * 2.6 + w.p), w.q]),
      );
      const auf = klemme((U - 0.38) / 0.12, 0, 1),
        dicht = weich(U / 0.42);
      kan.forEach((k, i) => {
        const da = i / NK < 0.12 + 0.95 * dicht * U,
          f = weich(U * 2.2 - (i % 7) * 0.05),
          u = auf > 0.5 ? (k.u + t * 0.35 * (0.4 + U)) % 1 : k.u,
          y = k.y + (-0.025 - ((i * 37) % 10) * 0.004 * (1 - U) - k.y) * f;
        el.setze(
          NW + i,
          da ? [X + (auf > 0.5 ? -0.62 + 1.24 * u : -0.38 + 0.76 * u), YO + y, k.q] : null,
          0.9,
        );
      });
      for (let i = 0; i < 12; i++)
        plus.setze(
          i,
          i < Math.round(U * 12) ? [X - 0.4 + (i % 6) * 0.16, YO + HG + 0.03, i < 6 ? 0.49 : 0.2] : null,
        );
    };
    const stelle = (s: number): void => {
      U = s;
      const an = klemme((s - 0.42) / 0.5, 0, 1);
      l.emissiveIntensity = 0.02 + 0.8 * an;
      l.color.set(an > 0 ? '#ffe2a0' : '#8f8a76');
      li.intensity = 1.2 * an;
      schild.male((c, B, H) => {
        c.fillStyle = '#efe8d6';
        c.fillRect(0, 0, B, H);
        c.fillStyle = TINTE;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        schrift(c, H * 0.58, 600);
        c.fillText(`${zahl(s * 5, 1)} Volt`, B / 2, H * 0.55);
      });
      text(
        s < 0.05
          ? 'Ohne Spannung gibt es keinen Weg von links nach rechts'
          : s < 0.42
            ? 'Das Feld zieht Elektronen unter das Glas'
            : 'Der Kanal steht: Elektronen strömen nach rechts',
      );
      setze(2);
    };
    stelle(0.8);
    return {
      gruppe: g,
      blick: [0.12, 0.24, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Spannung an der Elektrode', wert: 0.8, stelle },
      hinweis:
        'Weiß sind Elektronen, Rot die Ladung auf der Steuerelektrode. Durch das Glas dazwischen fließt nichts. Spannungen und Größen sind gerundet.',
    };
  },

  laser: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#3b3a3c', '#29282a'),
      X = -0.75,
      Y = 1.12,
      L = 2.0,
      RR = 0.17,
      st = stahl(),
      rubin = new THREE.MeshPhysicalMaterial({
        color: '#d2183a',
        roughness: 0.08,
        transparent: true,
        opacity: 0.55,
        emissive: '#c01a38',
        emissiveIntensity: 0.1,
      }),
      blitz = leuchte('#e8ecee', 0.1),
      licht = new THREE.PointLight('#fff2e0', 0, 3, 2);
    b.nimm(kasten(2.7, 0.12, 1.2, 0.02), hz, [X, 0.06, 0]);
    for (const s of [-1, 1])
      b.nimm(kasten(0.14, Y - 0.62, 0.7, 0.012), guss('#3f4a4f'), [X + s * 0.95, (Y - 0.62) / 2 + 0.1, -0.1]);
    // Hülle nur hinten: ein polierter Halbzylinder wirft das Blitzlicht auf den Stab
    b.nimm(
      dreh(
        [
          [0.64, -1.05],
          [0.68, -1.05],
          [0.68, 1.05],
          [0.64, 1.05],
        ],
        50,
        HALB,
      ),
      alu(),
      [X, Y, 0],
      [0, 0, -90],
    ).nimm(
      dreh(
        [
          [0.64, 1.05],
          [0.64, -1.05],
        ],
        50,
        HALB,
      ),
      alu(),
      [X, Y, 0],
      [0, 0, -90],
    );
    for (const s of [-1, 1])
      b.nimm(
        dreh(
          [
            [RR + 0.02, -0.03],
            [0.68, -0.03],
            [0.68, 0.03],
            [RR + 0.02, 0.03],
          ],
          50,
          HALB,
        ),
        guss('#5d6f74'),
        [X + s * 1.05, Y, 0],
        [0, 0, -90],
      );
    b.nimm(
      rohr(
        Array.from({ length: 121 }, (_, i): V3 => {
          const a = (i / 120) * 6 * 2 * Math.PI;
          return [X - 0.85 + (i / 120) * 1.7, Y + 0.4 * Math.cos(a), 0.4 * Math.sin(a)];
        }),
        0.055,
        { seg: 12, stuecke: 320 },
      ),
      blitz,
    );
    for (const s of [-1, 1])
      b.nimm(
        rohr(
          [
            [X + s * 0.85, Y + 0.4, 0],
            [X + s * 0.98, Y + 0.7, -0.1],
            [X + s * 1.0, Y + 0.86, -0.3],
          ],
          0.025,
          { seg: 8 },
        ),
        schwarz(),
      );
    b.nimm(zyl(RR + 0.012, RR + 0.012, 0.03, 40), st, [X - L / 2 - 0.02, Y, 0], [0, 0, 90]).nimm(
      zyl(RR + 0.012, RR + 0.012, 0.02, 40),
      stoff('glatt', { farbe: '#dfe6e8', rau: 0.05, metall: 0.8, deckkraft: 0.6 }),
      [X + L / 2 + 0.015, Y, 0],
      [0, 0, 90],
    );
    // Schirm, auf den der Strahl trifft
    const SX = 2.1;
    b.nimm(kasten(0.05, 1.1, 0.9, 0.01), matt('#e8e4d6'), [SX, Y, 0])
      .nimm(kasten(0.5, 0.08, 0.9, 0.02), hz, [SX, 0.04, 0])
      .nimm(kasten(0.07, 0.6, 0.12, 0.01), hz, [SX + 0.04, 0.34, 0]);
    const stabM = new THREE.Mesh(zyl(RR, RR, L, 48), rubin);
    stabM.position.set(X, Y, 0);
    stabM.rotation.z = Math.PI / 2;
    licht.position.set(X, Y, 0.9);
    g.add(b.fertig(), stabM, licht);
    const strahl = new THREE.Mesh(
        zyl(0.028, 0.028, SX - X - L / 2 - 0.05, 16),
        new THREE.MeshBasicMaterial({ color: '#ff5a64' }),
      ),
      punkt = new THREE.Mesh(
        new THREE.CircleGeometry(0.075, 40),
        new THREE.MeshBasicMaterial({ color: '#ff8a8a' }),
      );
    strahl.position.set((X + L / 2 + SX) / 2, Y, 0);
    strahl.rotation.z = Math.PI / 2;
    punkt.position.set(SX - 0.03, Y, 0);
    punkt.rotation.y = -Math.PI / 2;
    g.add(strahl, punkt);
    const NA = 46,
      NP = 26,
      z = zufall(60),
      atome = new Schwarm(g, NA, 0.024, leuchte('#ffe0c0', 0.5), [X, Y, 0]),
      los = Array.from({ length: NA }, () => {
        const a = z() * 6.283,
          r = Math.sqrt(z()) * (RR - 0.03);
        return { x: zwischen(z, -0.94, 0.94), y: r * Math.cos(a), q: r * Math.sin(a), p: z() };
      }),
      photonen = new Faeden(NP, 0.011, new THREE.MeshBasicMaterial({ color: '#ff9a9a' })),
      pl = Array.from({ length: NP }, () => ({
        x: zwischen(z, -0.9, 0.9),
        p: z(),
        a: z() * 6.283,
        h: zwischen(z, -0.9, 0.9),
      })),
      text = bildtext(g);
    photonen.netz.userData.unberuecksichtigt = true;
    g.add(photonen.netz);
    let E = 0.8;
    const setze = (t: number): void => {
      const an = E > 0.5,
        puls = 0.75 + 0.25 * Math.sin(t * 9);
      los.forEach((q, i) =>
        atome.setze(i, [X + q.x, Y + q.y, q.q], q.p < E * 1.05 ? 0.9 + 0.35 * Math.sin(t * 7 + i) : 0.32),
      );
      pl.forEach((q, i) => {
        if (i / NP > (an ? 0.3 + E * 0.7 : E * 0.7)) return photonen.setze(i, [X, Y, 0], [X, Y, 0]);
        if (an) {
          const u = (t * 0.9 + q.p) % 2,
            x = X + (u < 1 ? -1 + 2 * u : 3 - 2 * u) * 0.94,
            r = 0.1 * Math.sqrt((i * 0.618) % 1);
          photonen.setze(
            i,
            [x - 0.06, Y + r * Math.cos(q.a), r * Math.sin(q.a)],
            [x + 0.06, Y + r * Math.cos(q.a), r * Math.sin(q.a)],
          );
        } else {
          const u = (t * 0.6 + q.p) % 1,
            d: V3 = [q.h * 0.6, Math.sin(q.a), Math.abs(Math.cos(q.a)) * 0.9],
            s0 = 0.1 + u * 0.9;
          photonen.setze(
            i,
            [X + q.x + d[0] * s0, Y + d[1] * s0 * 0.7, d[2] * s0 * 0.7],
            [X + q.x + d[0] * (s0 + 0.09), Y + d[1] * (s0 + 0.09) * 0.7, d[2] * (s0 + 0.09) * 0.7],
          );
        }
      });
      strahl.visible = punkt.visible = an;
      strahl.scale.set(0.55 + E * 0.6 * puls, 1, 0.55 + E * 0.6 * puls);
      punkt.scale.setScalar(0.6 + E * 0.6 * puls);
    };
    const stelle = (s: number): void => {
      E = s;
      blitz.emissiveIntensity = 0.05 + 0.75 * s;
      licht.intensity = 1.6 * s;
      rubin.emissiveIntensity = 0.05 + 0.45 * s;
      text(
        s < 0.05
          ? 'Ohne Blitz ist der Rubin nur ein roter Stein'
          : s <= 0.5
            ? 'Zu schwach: Der Rubin leuchtet in alle Richtungen'
            : 'Stark genug: Das Licht schaukelt sich auf und tritt aus',
      );
      setze(2);
    };
    stelle(0.85);
    return {
      gruppe: g,
      blick: [0.08, 0.22, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Energie des Blitzes', wert: 0.85, stelle },
      hinweis:
        'Maimans Aufbau, vergrößert und vorn offen. Links ein voller, rechts ein etwas durchlässiger Spiegel. Helle Punkte sind angeregte Atome.',
    };
  },

  roboter: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      lk = stoff('glatt', { farbe: '#c9ccc6', rau: 0.45 }),
      gr = guss('#4b545a'),
      st = stahl(),
      X = -0.1,
      Z = -0.1,
      Y = 1.12;
    b.nimm(kasten(1.0, 0.62, 0.95, 0.03), lk, [X, 0.31, Z]).nimm(zyl(0.34, 0.36, 0.14, 44), gr, [X, 0.69, Z]);
    // Druckgussmaschine links, Wasserbecken rechts
    b.nimm(kasten(0.34, 1.25, 0.95, 0.02), gr, [-2.15, 0.625, Z])
      .nimm(kasten(0.3, 0.95, 0.85, 0.02), gr, [-1.5, 0.475, Z - 0.62])
      .nimm(kasten(0.9, 0.16, 1.2, 0.02), gr, [-1.85, 0.08, Z - 0.1])
      .nimm(kasten(0.12, 0.62, 0.62, 0.015), st, [-1.92, 0.95, Z]);
    for (const s of [-1, 1])
      b.nimm(zyl(0.04, 0.04, 0.55, 16), st, [-1.75, 0.95 + s * 0.24, Z - 0.26], [0, 0, 90]);
    for (const [x, z, w, t] of [
      [0, 0.41, 0.9, 0.06],
      [0, -0.41, 0.9, 0.06],
      [0.42, 0, 0.06, 0.86],
      [-0.42, 0, 0.06, 0.86],
    ] as const)
      b.nimm(kasten(w, 0.6, t, 0.01), stoff('glatt', { farbe: '#5f7f8c', rau: 0.5 }), [
        1.55 + x,
        0.3,
        0.35 + z,
      ]);
    b.nimm(
      kasten(0.8, 0.02, 0.78, 0.003, 'y'),
      stoff('wasser', { farbe: '#5a8494', deckkraft: 0.75 }),
      [1.55, 0.47, 0.35],
    );
    g.add(b.fertig());
    const male = anzeige(g, 1.55, 0.98, 700, [1.35, 1.72, -0.95], -8);
    const dreher = new THREE.Group(),
      arm = new THREE.Group(),
      auszug = new THREE.Group();
    dreher.position.set(X, 0.76, Z);
    arm.position.y = Y - 0.76;
    dreher.add(arm);
    arm.add(auszug);
    g.add(dreher);
    teil(dreher, (q) => {
      for (const s of [-1, 1])
        q.nimm(
          extr(
            [
              [-0.2, 0],
              [0.2, 0],
              [0.12, 0.46],
              [-0.12, 0.46],
            ],
            0.07,
            { fase: 0.01 },
          ),
          gr,
          [0, 0, s * 0.27],
        );
      q.nimm(zyl(0.05, 0.05, 0.64, 20), st, [0, 0.36, 0], [90, 0, 0]);
    });
    teil(
      arm,
      (q) =>
        void q
          .nimm(kasten(1.35, 0.36, 0.42, 0.03), lk, [0.02, 0, 0])
          .nimm(kasten(0.08, 0.4, 0.46, 0.02), gr, [0.68, 0, 0])
          .nimm(kasten(0.5, 0.02, 0.3, 0.004), gr, [-0.25, 0.185, 0]),
    );
    teil(auszug, (q) => {
      for (const s of [-1, 1]) q.nimm(zyl(0.045, 0.045, 1.2, 18), st, [0.3, 0, s * 0.1], [0, 0, 90]);
      q.nimm(kasten(0.16, 0.2, 0.3, 0.015), gr, [0.92, 0, 0])
        .nimm(zyl(0.07, 0.07, 0.12, 22), st, [1.05, 0, 0], [0, 0, 90])
        .nimm(kasten(0.07, 0.12, 0.3, 0.01), gr, [1.13, 0, 0]);
    });
    const backen = [-1, 1].map((s) =>
        teil(
          auszug,
          (q) =>
            void q
              .nimm(kasten(0.28, 0.08, 0.035, 0.006), st, [0.14, 0, 0])
              .nimm(kasten(0.05, 0.08, 0.06, 0.006), st, [0.27, 0, -s * 0.02]),
          [1.15, 0, s * 0.13],
        ),
      ),
      glutM = new THREE.MeshStandardMaterial({
        color: '#d0672a',
        emissive: '#ff7a1e',
        emissiveIntensity: 0.4,
        roughness: 0.6,
      }),
      stueck = new THREE.Group();
    teil(
      stueck,
      (q) =>
        void q.nimm(
          extr(
            kurve(
              [
                [-0.16, -0.05],
                [-0.05, -0.07],
                [0.0, -0.17],
                [0.1, -0.15],
                [0.17, 0],
                [0.1, 0.15],
                [0.0, 0.17],
                [-0.05, 0.07],
                [-0.16, 0.05],
              ],
              40,
            ),
            0.12,
            { fase: 0.015 },
          ),
          glutM,
          [0, 0, 0],
          [0, 90, 0],
        ),
    );
    g.add(stueck);
    // Aufgezeichnetes Programm: Zeit, Drehung, Neigung, Auszug, Greifer (1 = zu)
    const PROG: [number, number, number, number, number][] = [
      [0, 90, 6, 0.05, 0],
      [0.12, 180, -4, 0.05, 0],
      [0.22, 180, -5, 0.36, 0],
      [0.28, 180, -5, 0.36, 1],
      [0.38, 180, -4, 0.02, 1],
      [0.56, -15, 2, 0.05, 1],
      [0.64, -15, -21, 0.3, 1],
      [0.74, -15, -21, 0.3, 1],
      [0.82, -15, 4, 0.12, 1],
      [0.9, 40, 0, 0.12, 1],
      [0.93, 40, 0, 0.12, 0],
      [1, 90, 6, 0.05, 0],
    ];
    const lage = (u: number): number[] => {
      let i = 0;
      while (i < PROG.length - 2 && PROG[i + 1]![0] < u) i++;
      const a = PROG[i]!,
        c = PROG[i + 1]!,
        f = weich((u - a[0]) / (c[0] - a[0]));
      return [1, 2, 3, 4].map((k) => a[k]! + (c[k]! - a[k]!) * f);
    };
    const NAME = ['Drehung', 'Neigung', 'Auszug', 'Greifer'],
      norm = [
        (v: number) => (v + 15) / 195,
        (v: number) => (v + 21) / 27,
        (v: number) => v / 0.36,
        (v: number) => v,
      ],
      ofen: V3 = [-1.72, 0.98, Z],
      text = bildtext(g),
      v = new THREE.Vector3();
    const dampf = new Schwarm(
      g,
      14,
      0.07,
      new THREE.MeshStandardMaterial({
        color: '#e8eef0',
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
      [1.5, 0.6, 0.35],
    );
    let phase = 0.62,
      zuletzt = -1;
    const setze = (t: number): void => {
      const u = (((phase + (t - 3) * 0.06) % 1) + 1) % 1,
        [d, n, a, gg] = lage(u) as [number, number, number, number];
      dreher.rotation.y = d * GRAD;
      arm.rotation.z = n * GRAD;
      auszug.position.x = a;
      backen.forEach((o, i) => (o.position.z = (i ? 1 : -1) * (0.17 - 0.07 * gg)));
      g.updateMatrixWorld(true);
      const nass = u > 0.62 && u < 0.99,
        haelt = u > 0.27 && u < 0.925;
      if (haelt) {
        auszug.localToWorld(v.set(1.42, 0, 0));
        g.worldToLocal(v);
        stueck.position.copy(v);
        stueck.rotation.set(0, d * GRAD, n * GRAD);
      } else if (u >= 0.925) {
        stueck.position.y = Math.max(0.12, stueck.position.y);
      } else {
        stueck.position.set(...ofen);
        stueck.rotation.set(0, 0, 0);
      }
      stueck.visible = !(u >= 0.95 || u < 0.03);
      const k = klemme((u - 0.62) / 0.1, 0, 1);
      glutM.emissiveIntensity = 0.42 * (1 - k);
      glutM.color.set(nass && k > 0.5 ? '#6d7378' : '#d0672a');
      for (let i = 0; i < 14; i++) {
        const p = (t * 0.7 + i / 14) % 1;
        dampf.setze(
          i,
          u > 0.61 && u < 0.8
            ? [1.42 + 0.28 * Math.sin(i * 2.4), 0.52 + p * 0.75, 0.4 + 0.2 * Math.cos(i * 1.7)]
            : null,
          0.6 + p * 1.3,
        );
      }
      const q = Math.round(u * 240);
      if (q === zuletzt) return;
      zuletzt = q;
      male((c, B, H) => {
        NAME.forEach((nn, r) => {
          const y0 = H * (0.235 + r * 0.24),
            h = H * 0.15;
          c.fillStyle = TINTE;
          c.textAlign = 'left';
          c.textBaseline = 'middle';
          schrift(c, H * 0.082, 500);
          c.fillText(nn, B * 0.04, y0 - h / 2);
          c.strokeStyle = 'rgba(42,34,25,.3)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(B * 0.33, y0);
          c.lineTo(B * 0.96, y0);
          c.stroke();
          c.strokeStyle = '#3f5a6a';
          c.lineWidth = H * 0.012;
          c.beginPath();
          for (let i = 0; i <= 120; i++)
            c.lineTo(B * (0.33 + 0.63 * (i / 120)), y0 - h * norm[r]!(lage(i / 120)[r]!));
          c.stroke();
          c.fillStyle = ROT;
          c.beginPath();
          c.arc(B * (0.33 + 0.63 * u), y0 - h * norm[r]!(lage(u)[r]!), H * 0.021, 0, 7);
          c.fill();
        });
      });
      text(
        u < 0.22
          ? 'Schwenken und in die offene Form greifen'
          : u < 0.4
            ? 'Zupacken und das glühende Teil herausziehen'
            : u < 0.6
              ? 'Hinüber zum Becken, genau wie aufgezeichnet'
              : u < 0.8
                ? 'Abschrecken im Wasser'
                : 'Ablegen, dann alles von vorn, tausendmal gleich',
      );
    };
    const stelle = (s: number): void => {
      phase = s;
      zuletzt = -1;
      setze(3);
    };
    stelle(0.36);
    return {
      gruppe: g,
      blick: [0.1, 0.34, 1],
      naehe: 0.95,
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Programm vorspulen', wert: 0.36, stelle },
      hinweis:
        'Die vier Kurven sind sein Gedächtnis: Für jeden Schritt ist die Stellung jedes Gelenks gespeichert.',
    };
  },

  touchscreen: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      BR = 2.7,
      T = 1.6,
      NX = 13,
      NZ = 8,
      YG = 1.12,
      hz = holz('#3b3a3c', '#29282a');
    b.nimm(kasten(BR + 0.3, 0.12, T + 0.3, 0.02), hz, [0, 0.06, 0]);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        b.nimm(zyl(0.03, 0.03, YG - 0.1, 16), m, [
          sx * (BR / 2 + 0.03),
          (YG - 0.1) / 2 + 0.1,
          sz * (T / 2 + 0.03),
        ]);
    b.nimm(
      kasten(BR + 0.14, 0.05, T + 0.14, 0.02),
      stoff('glatt', { farbe: '#cfe0e4', rau: 0.05, deckkraft: 0.22 }),
      [0, YG, 0],
    );
    const X = (i: number): number => ((i + 0.5) / NX - 0.5) * BR,
      Q = (k: number): number => ((k + 0.5) / NZ - 0.5) * T,
      lx = stoff('glatt', { farbe: '#c99a4a', rau: 0.3, metall: 0.4 }),
      lz = stoff('glatt', { farbe: '#5f8ca3', rau: 0.3, metall: 0.4 });
    for (let i = 0; i < NX; i++) b.nimm(kasten(0.026, 0.008, T, 0.002), lx, [X(i), YG - 0.05, 0]);
    for (let k = 0; k < NZ; k++) b.nimm(kasten(BR, 0.008, 0.026, 0.002), lz, [0, YG - 0.09, Q(k)]);
    g.add(b.fertig());
    // Unten: das Messbild des Chips, eine Säule je Kreuzung
    const saeulen = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.15, 1, 0.15).translate(0, 0.5, 0),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }),
        NX * NZ,
      ),
      o = new THREE.Object3D(),
      f = new THREE.Color(),
      kalt = new THREE.Color('#4a555c'),
      warm = new THREE.Color('#f0b04a');
    saeulen.castShadow = saeulen.receiveShadow = true;
    g.add(saeulen);
    const haut = stoff('glatt', { farbe: '#a8704f', rau: 0.6 }),
      finger = [0, 1].map(() =>
        teil(
          g,
          (q) => {
            q.nimm(
              dreh(
                kurve(
                  [
                    [0, 0],
                    [0.09, 0.012],
                    [0.155, 0.08],
                    [0.175, 0.24],
                    [0.165, 0.5],
                    [0.18, 0.75],
                    [0.17, 1.15],
                    [0.16, 1.3],
                  ],
                  40,
                ),
                34,
              ),
              haut,
            ).nimm(
              kugel(0.115, [1, 1.35, 0.25], 20),
              stoff('glatt', { farbe: '#d9a78a', rau: 0.3 }),
              [0, 0.24, -0.142],
            );
          },
          [0, YG + 0.026, 0],
        ),
      ),
      kreise = [0, 1].map(() => {
        const r = new THREE.Mesh(ring(0.13, 0.016, 44, 8), lack(ROT, 0.4));
        r.rotation.x = Math.PI / 2;
        g.add(r);
        return r;
      }),
      text = bildtext(g);
    finger.forEach((q, i) => q.rotation.set(-0.35, 0, i ? -0.3 : 0.3));
    const stelle = (s: number): void => {
      const a = 0.28 + 1.7 * s,
        P: [number, number][] = [
          [-a / 2, 0.12 - 0.12 * s],
          [a / 2, -0.06 + 0.02 * s],
        ];
      finger.forEach((q, i) => {
        q.position.x = P[i]![0];
        q.position.z = P[i]![1];
      });
      const wert = new Float32Array(NX * NZ);
      for (let i = 0; i < NX; i++)
        for (let k = 0; k < NZ; k++)
          wert[i * NZ + k] = Math.min(
            1,
            P.reduce((w, [x, z]) => w + Math.exp(-((X(i) - x) ** 2 + (Q(k) - z) ** 2) / 0.034), 0),
          );
      for (let i = 0; i < NX * NZ; i++) {
        const w = wert[i]!;
        o.position.set(X(Math.floor(i / NZ)), 0.12, Q(i % NZ));
        o.scale.set(1, 0.03 + 0.62 * w, 1);
        o.updateMatrix();
        saeulen.setMatrixAt(i, o.matrix);
        saeulen.setColorAt(i, f.copy(kalt).lerp(warm, w));
      }
      saeulen.instanceMatrix.needsUpdate = true;
      saeulen.instanceColor!.needsUpdate = true;
      // Schwerpunkt der Säulen je Fingerhälfte
      const mitte = P.map((p, j) => {
        let sx = 0,
          sz = 0,
          sw = 0;
        for (let i = 0; i < NX; i++)
          for (let k = 0; k < NZ; k++) {
            const d = Math.hypot(X(i) - p[0], Q(k) - p[1]),
              e = Math.hypot(X(i) - P[1 - j]![0], Q(k) - P[1 - j]![1]);
            if (d > e) continue;
            const w = wert[i * NZ + k]!;
            if (w < 0.06) continue;
            sx += X(i) * w;
            sz += Q(k) * w;
            sw += w;
          }
        return [sx / (sw || 1), sz / (sw || 1)] as const;
      });
      kreise.forEach((q, i) => q.position.set(mitte[i]![0], 0.84, mitte[i]![1]));
      const cm = Math.hypot(mitte[0]![0] - mitte[1]![0], mitte[0]![1] - mitte[1]![1]) * 2.4;
      text(
        s < 0.06
          ? `Zwei Finger, dicht beisammen: ${zahl(cm, 1)} Zentimeter`
          : `Errechneter Abstand der Finger: ${zahl(cm, 1)} Zentimeter`,
      );
    };
    stelle(0.55);
    return {
      gruppe: g,
      blick: [0.12, 0.42, 1],
      regler: { name: 'Finger spreizen', wert: 0.55, stelle },
      hinweis:
        'Unter dem Glas kreuzen sich zwei Lagen Leiterbahnen. Die Säulen zeigen, wie viel Ladung der Finger an jeder Kreuzung abzieht. Rot ist die errechnete Mitte.',
    };
  },

  glasfaser: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#3b3a3c', '#29282a'),
      R = 1.45,
      A = 0.095,
      M = 0.19,
      Y0 = 0.62,
      N1 = 1.5,
      N2 = 1.4,
      KRIT = Math.asin(N2 / N1);
    b.nimm(kasten(3.7, 0.12, 1.0, 0.02), hz, [0, 0.06, 0])
      .nimm(kasten(0.6, 0.4, 0.55, 0.03), guss('#3f4a4f'), [-R, 0.32, 0])
      .nimm(kasten(0.6, 0.4, 0.55, 0.03), guss('#3f4a4f'), [R, 0.32, 0]);
    g.add(b.fertig());
    const mantel = new THREE.Mesh(
        ring(R, M, 120, 30, Math.PI),
        stoff('glatt', { farbe: '#bcd6dc', rau: 0.05, deckkraft: 0.2 }),
      ),
      kern = new THREE.Mesh(
        ring(R, A, 120, 24, Math.PI),
        stoff('glatt', { farbe: '#8fd0dc', rau: 0.05, deckkraft: 0.4 }),
      );
    mantel.position.y = kern.position.y = Y0;
    g.add(mantel, kern);
    // Der Strahl wird in der Bildebene wirklich verfolgt: Kreisbögen als Wände, Snellius an der Grenze
    interface Lauf {
      p: P2[];
      aus: [P2, P2][];
      heil: boolean;
    }
    const verfolge = (w: number): Lauf => {
      let x = -R,
        y = 0,
        dx = Math.sin(w),
        dy = Math.cos(w);
      const p: P2[] = [[x, y]],
        aus: [P2, P2][] = [];
      let heil = true;
      for (let k = 0; k < 40; k++) {
        let best = Infinity,
          r = 0;
        for (const q of [R + A, R - A]) {
          const h = x * dx + y * dy,
            c = x * x + y * y - q * q,
            D = h * h - c;
          if (D < 0) continue;
          for (const t of [-h - Math.sqrt(D), -h + Math.sqrt(D)])
            if (t > 1e-4 && t < best) {
              best = t;
              r = q;
            }
        }
        if (!Number.isFinite(best)) break;
        const nx0 = x + dx * best,
          ny0 = y + dy * best;
        if (ny0 < 0) {
          const t = -y / dy;
          p.push([x + dx * t, 0]);
          break;
        }
        x = nx0;
        y = ny0;
        p.push([x, y]);
        const s = r > R ? 1 : -1,
          nx = (s * x) / r,
          ny = (s * y) / r,
          c1 = dx * nx + dy * ny,
          ein = Math.acos(klemme(c1, -1, 1));
        if (ein < KRIT) {
          const v = N1 / N2,
            c2 = Math.sqrt(1 - v * v * (1 - c1 * c1)),
            ax = v * dx + (c2 - v * c1) * nx,
            ay = v * dy + (c2 - v * c1) * ny;
          aus.push([
            [x, y],
            [x + ax * 0.75, y + ay * 0.75],
          ]);
          heil = false;
          if (aus.length > 2) break;
        }
        dx -= 2 * c1 * nx;
        dy -= 2 * c1 * ny;
      }
      return { p, aus, heil };
    };
    const rotM = new THREE.MeshBasicMaterial({ color: '#ff7a5a' }),
      blassM = new THREE.MeshBasicMaterial({ color: '#c9604a', transparent: true, opacity: 0.7 }),
      weg = new Faeden(42, 0.013, rotM),
      raus = new Faeden(3, 0.011, blassM),
      pulse = new Schwarm(g, 24, 0.036, new THREE.MeshBasicMaterial({ color: '#ffd9c4' }), [-R, Y0, 0]),
      lampe = leuchte('#8f8a76'),
      li = new THREE.PointLight('#ff9a70', 0, 1.6, 2),
      text = bildtext(g),
      sender = teil(
        g,
        (q) =>
          void q
            .nimm(zyl(0.11, 0.11, 0.3, 26), messing(), [0, -0.17, 0])
            .nimm(zyl(0.05, 0.05, 0.06, 18), schwarz(), [0, 0, 0]),
        [-R, Y0 - 0.02, 0],
      );
    raus.netz.userData.unberuecksichtigt = true;
    teil(
      g,
      (q) =>
        void q
          .nimm(kugel(0.1, [1, 1, 1], 24), lampe, [R + 0.02, 0.4, 0.3])
          .nimm(zyl(0.12, 0.12, 0.05, 26), messing(), [R + 0.02, 0.4, 0.275], [90, 0, 0]),
    );
    li.position.set(R, 0.5, 0.7);
    g.add(weg.netz, raus.netz, li);
    let lauf = verfolge(0),
      laengen: number[] = [],
      gesamt = 1;
    const setze = (t: number): void => {
      for (let i = 0; i < 24; i++) {
        const s = ((t * 0.55 + Math.floor(i / 3) / 8 + (i % 3) * 0.018) % 1) * gesamt;
        let k = 0,
          r = s;
        while (k < laengen.length - 1 && r > laengen[k]!) r -= laengen[k++]!;
        const a = lauf.p[k]!,
          c = lauf.p[k + 1] ?? a,
          f = klemme(r / (laengen[k] || 1), 0, 1);
        pulse.setze(
          i,
          [a[0] + (c[0] - a[0]) * f, Y0 + a[1] + (c[1] - a[1]) * f, 0],
          lauf.heil ? 1 : 1 - 0.8 * (s / gesamt),
        );
      }
    };
    const stelle = (s: number): void => {
      const w = s * 16;
      lauf = verfolge(w * GRAD);
      sender.rotation.z = -w * GRAD * 1.5;
      laengen = lauf.p.slice(1).map((q, i) => Math.hypot(q[0] - lauf.p[i]![0], q[1] - lauf.p[i]![1]));
      gesamt = laengen.reduce((a, c) => a + c, 0) || 1;
      for (let i = 0; i < 42; i++) {
        const a = lauf.p[Math.min(i, lauf.p.length - 1)]!,
          c = lauf.p[Math.min(i + 1, lauf.p.length - 1)]!;
        weg.setze(i, [a[0], Y0 + a[1], 0], [c[0], Y0 + c[1], 0]);
      }
      for (let i = 0; i < 3; i++) {
        const q = lauf.aus[i];
        raus.setze(
          i,
          q ? [q[0][0], Y0 + q[0][1], 0] : [0, Y0, 0],
          q ? [q[1][0], Y0 + q[1][1], 0] : [0, Y0, 0],
        );
      }
      lampe.color.set(lauf.heil ? '#ffb08a' : '#6b675a');
      lampe.emissive.set('#ff8a5a');
      lampe.emissiveIntensity = lauf.heil ? 0.6 : 0;
      li.intensity = lauf.heil ? 0.7 : 0;
      text(
        lauf.heil
          ? 'Flach genug: Die Grenze wirft alles Licht zurück'
          : 'Zu steil: Das Licht bricht durch den Mantel aus',
      );
      setze(2);
    };
    stelle(0.2);
    return {
      gruppe: g,
      blick: [0.06, 0.16, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Schräger hineinleuchten', wert: 0.2, stelle },
      hinweis:
        'Innen der Kern, außen der Mantel. Der Weg des Lichts ist berechnet, der Unterschied zwischen beiden Gläsern hier stark übertrieben.',
    };
  },

  'gruene-revolution': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      z = zufall(66),
      halm = lack('#c2a258', 0.7),
      gruen = lack('#8f9a4a', 0.7),
      text = bildtext(g);
    for (const x of [-1.2, 1.2])
      b.nimm(
        unruhe(kasten(2.1, 0.22, 1.3, 0.05), 0.025, 6, x > 0 ? 3 : 5),
        stoff('erde', { farbe: '#5f4a37', farbe2: '#4a3929' }),
        [x, 0.11, 0],
      );
    g.add(b.fertig());
    interface Halm {
      o: THREE.Group;
      ae: THREE.Group;
      fall: number;
      dreh: number;
      hoch: boolean;
    }
    const pflanzen: Halm[] = [],
      setzeHalm = (x: number, q: number, h: number, hoch: boolean): void => {
        const o = teil(
          g,
          (w) => {
            w.nimm(
              rohr(
                [
                  [0, 0, 0],
                  [0.01, h * 0.5, 0.01],
                  [0, h, 0],
                ],
                (t) => (hoch ? 0.017 : 0.024) * (1 - 0.3 * t),
                { seg: 7 },
              ),
              halm,
            );
            for (let i = 0; i < 2; i++) {
              const y = h * (0.3 + i * 0.27),
                a = z() * 6.283,
                l = 0.34;
              w.nimm(
                rohr(
                  [
                    [0, y, 0],
                    [Math.cos(a) * l * 0.4, y + 0.16, Math.sin(a) * l * 0.4],
                    [Math.cos(a) * l, y + 0.04, Math.sin(a) * l],
                  ],
                  (t) => 0.02 * (1 - 0.85 * t),
                  { seg: 5, flach: 0.35 },
                ),
                gruen,
              );
            }
          },
          [x, 0.2, q],
        );
        const ae = teil(o, (w) => aehre(w, [0, 0, 0], [0, 0, 0], { lang: 0.42, grannen: 0.24, reihen: 7 }), [
          0,
          h - 0.04,
          0,
        ]);
        pflanzen.push({ o, ae, fall: zwischen(z, 0.85, 1.15), dreh: zwischen(z, -0.5, 0.5), hoch });
      };
    for (let i = 0; i < 9; i++)
      setzeHalm(
        -1.95 + (i % 5) * 0.38 + (i > 4 ? 0.19 : 0),
        i > 4 ? -0.3 : 0.25,
        zwischen(z, 1.62, 1.78),
        true,
      );
    for (let i = 0; i < 9; i++)
      setzeHalm(
        0.45 + (i % 5) * 0.38 + (i > 4 ? 0.19 : 0),
        i > 4 ? -0.3 : 0.25,
        zwischen(z, 0.86, 0.96),
        false,
      );
    // Korn vor den Beeten: gleich große Schalen, unterschiedlich voll
    const haufen = [-1.2, 1.2].map((x) => {
      teil(
        g,
        (q) =>
          void q.nimm(
            dreh(
              kurve(
                [
                  [0.0, 0.0],
                  [0.2, 0.0],
                  [0.36, 0.09],
                  [0.4, 0.15],
                  [0.375, 0.15],
                  [0.33, 0.1],
                  [0.18, 0.03],
                  [0, 0.025],
                ],
                30,
              ),
              44,
            ),
            holz('#8c6a45', '#67492d'),
            [x, 0.0, 0.92],
          ),
      );
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.33, 34, 14, 0, 6.2832, 0, Math.PI / 2),
        lack('#c99a44', 0.75),
      );
      m.position.set(x, 0.09, 0.92);
      g.add(m);
      return m;
    });
    const stelle = (s: number): void => {
      const um = weich((s - 0.5) / 0.28);
      pflanzen.forEach((p, i) => {
        const k = p.hoch ? 0.72 + 0.6 * s : 0.86 + 0.95 * s,
          neig = p.hoch ? 0.05 + 0.1 * s + um * 1.12 * p.fall : 0.03 + 0.05 * s;
        p.ae.scale.set(k * (0.95 + 0.1 * Math.sin(i)), k, k);
        p.o.rotation.set(p.dreh * neig * 0.6, 0, p.hoch ? -neig : neig * Math.sin(i * 2.1));
      });
      const e = [s < 0.5 ? 0.34 + 0.4 * s : 0.54 - 0.3 * um, 0.42 + 0.8 * s];
      haufen.forEach((m, i) =>
        m.scale.set(0.75 + 0.25 * Math.min(1, e[i]!), 0.9 * e[i]!, 0.75 + 0.25 * Math.min(1, e[i]!)),
      );
      text(
        s < 0.06
          ? 'Ohne Dünger tragen beide Sorten kleine Ähren'
          : s < 0.55
            ? 'Mit Dünger werden die Ähren schwerer'
            : 'Viel Dünger: Der hohe Weizen knickt um, der kurze steht',
      );
    };
    stelle(0.85);
    return {
      gruppe: g,
      blick: [0.05, 0.24, 1],
      naehe: 0.95,
      regler: { name: 'Dünger', wert: 0.85, stelle },
      hinweis:
        'Links eine alte, hohe Sorte, rechts Zwergweizen. Die Schalen zeigen vereinfacht, wie viel Korn übrig bleibt.',
    };
  },
};
export default exponate;
