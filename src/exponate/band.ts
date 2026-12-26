import * as THREE from 'three';
import { zahl } from '../core/time.ts';
import { klemme } from '../core/zahlen.ts';
import { zufall, zwischen } from '../core/zufall.ts';
import { MODELL_T } from '../reise/szenen/modellt.ts';
import {
  GRAD,
  dreh,
  extr,
  kasten,
  kreis,
  kugel,
  kurve,
  quader,
  ring,
  rohr,
  rundeck,
  rundum,
  tuch,
  unruhe,
  verforme,
  zyl,
  Bau,
  type P2,
  type V3,
} from '../three/kit.ts';
import { stab } from '../three/landschaft.ts';
import { figur } from '../three/figuren.ts';
import { stoff } from '../three/stoff.ts';
import type { Exponatbau } from './index.ts';
import { HALB, alu, guss, holz, klar, kupfer, lack, matt, messing, offen, schwarz, stahl } from './stoffe.ts';
import {
  Faeden,
  Schwarm,
  anzeige,
  aufschrift,
  bildnetz,
  bildtext,
  schirm,
  schrift,
  teil,
  weich,
  wickel,
} from './teile.ts';

const exponate: Record<string, Exponatbau> = {
  flugzeug: () => {
    const g = new THREE.Group(),
      fl = new THREE.Group(),
      b = new Bau(),
      f = new Bau(),
      SP = 11.6,
      KT = 1.85,
      HO = 1.8;
    const muslin = stoff('gewebe', {
        farbe: '#e9dfc6',
        farbe2: '#d6caad',
        doppelseitig: true,
        skala: 4,
        relief: 0.2,
      }),
      fichte = holz('#c9a46c', '#9a7446');
    // Maße in Metern, Flugrichtung +z, links ist +x
    let T = 0;
    const pkt = (x: number, y0: number, w: number, d = 0): V3 => {
      const u = x / (SP / 2);
      return [
        x,
        y0 +
          0.1 * Math.sin(Math.PI * Math.min(1, w * 1.25)) -
          0.05 * u * u +
          T * u * Math.abs(u) * w ** 1.2 * 1.05 +
          d,
        KT * (0.5 - w) * (Math.abs(x) > SP / 2 - 0.3 ? 0.94 : 1),
      ];
    };
    const flaechen = [0, HO].map((y0) => {
      const m = new THREE.Mesh(
        tuch(1, 1, (u, w) => pkt((u - 0.5) * SP, y0, w), 44, 8),
        muslin,
      );
      m.castShadow = m.receiveShadow = true;
      fl.add(m);
      return { m, y0 };
    });
    const XS = [-5.5, -4.1, -2.7, -1.25, 0, 1.25, 2.7, 4.1, 5.5],
      streben = new Faeden(18, 0.026, fichte),
      draht = new Faeden(32, 0.008, stahl()),
      rippen = new Faeden(200 + 32, 0.014, fichte);
    fl.add(streben.netz, draht.netz, rippen.netz);
    for (const s of [-1, 1]) {
      f.nimm(stab([s * 0.75, -0.32, -1.1], [s * 0.75, -0.3, 1.4], 0.03, 7), fichte)
        .nimm(stab([s * 0.75, -0.3, 1.4], [s * 0.7, 0.75, 2.7], 0.028, 7), fichte)
        .nimm(stab([s * 0.75, HO, 0.84], [s * 0.7, 0.9, 2.6], 0.02, 6), fichte)
        .nimm(stab([s * 0.75, -0.3, 0.8], [s * 0.75, 0.02, 0.84], 0.024, 6), fichte)
        .nimm(stab([s * 0.75, -0.32, -0.4], [s * 0.75, 0.02, -0.4], 0.024, 6), fichte);
      f.nimm(stab([s * 0.32, HO, -0.5], [s * 0.3, 1.35, -2.4], 0.018, 6), fichte).nimm(
        stab([s * 0.32, 0.02, -0.5], [s * 0.3, 0.35, -2.4], 0.018, 6),
        fichte,
      );
      f.nimm(
        rohr(
          [
            [s * 1.45, 0.98, -1.0],
            [s * 0.98, 0.6, -0.6],
            [-0.5, 0.3, -0.3],
          ],
          0.02,
          { seg: 6 },
        ),
        'eisen',
      )
        .nimm(stab([s * 1.45, 0.02, -0.5], [s * 1.45, 0.98, -0.95], 0.018, 6), 'eisen')
        .nimm(stab([s * 1.45, HO, -0.5], [s * 1.45, 0.98, -0.95], 0.018, 6), 'eisen');
    }
    for (const y0 of [0.62, 1.28])
      f.nimm(
        tuch(1, 1, (v, w) => [(v - 0.5) * 3.4, y0 + 0.04 * Math.sin(Math.PI * w), 2.95 - w * 0.72], 12, 4),
        muslin,
      );
    for (const x of [-1.5, -0.7, 0.7, 1.5]) f.nimm(stab([x, 0.62, 2.7], [x, 1.28, 2.7], 0.016, 6), fichte);
    // Motor rechts, Kühler, Tank
    f.nimm(kasten(0.52, 0.3, 0.62, 0.03), alu(), [-0.5, 0.28, 0.1])
      .nimm(zyl(0.05, 0.05, 1.3, 14), alu(), [-0.2, 0.9, 0.7])
      .nimm(ring(0.17, 0.035, 26, 8), 'guss', [-0.5, 0.28, -0.28])
      .nimm(zyl(0.07, 0.07, 0.5, 16), messing(), [-0.3, HO - 0.25, 0.75], [0, 0, 90]);
    for (let i = 0; i < 4; i++)
      f.nimm(zyl(0.05, 0.05, 0.14, 14), guss('#6d7276'), [-0.68 + i * 0.12, 0.47, 0.1]);
    fl.add(f.fertig());
    // Der Pilot liegt links und verschiebt mit der Hüfte die Seile
    const tuchs = stoff('gewebe', { farbe: '#3a3b40', farbe2: '#2a2b30' }),
      pilot = teil(
        fl,
        (q) =>
          void q
            .nimm(
              rohr(
                [
                  [0, 0.2, 0.7],
                  [0, 0.26, 0.3],
                  [0, 0.24, -0.25],
                ],
                (t) => 0.14 - 0.02 * t,
                { seg: 12 },
              ),
              tuchs,
            )
            .nimm(
              rohr(
                [
                  [0.08, 0.22, -0.25],
                  [0.12, 0.18, -0.75],
                  [0.08, 0.16, -1.15],
                ],
                0.065,
                { seg: 9 },
              ),
              tuchs,
            )
            .nimm(
              rohr(
                [
                  [-0.08, 0.22, -0.25],
                  [-0.12, 0.18, -0.75],
                  [-0.08, 0.16, -1.15],
                ],
                0.065,
                { seg: 9 },
              ),
              tuchs,
            )
            .nimm(
              rohr(
                [
                  [0.14, 0.26, 0.62],
                  [0.28, 0.16, 0.8],
                  [0.22, 0.2, 1.05],
                ],
                0.045,
                { seg: 8 },
              ),
              tuchs,
            )
            .nimm(
              rohr(
                [
                  [-0.14, 0.26, 0.62],
                  [-0.28, 0.16, 0.8],
                  [-0.22, 0.2, 1.05],
                ],
                0.045,
                { seg: 8 },
              ),
              tuchs,
            )
            .nimm(kugel(0.12, [0.9, 1, 1.05], 18), matt('#d8ae8c'), [0, 0.37, 0.9])
            .nimm(
              dreh(
                [
                  [0.17, -0.01],
                  [0.13, 0.02],
                  [0.12, 0.08],
                  [0, 0.1],
                ],
                22,
              ),
              schwarz(),
              [0, 0.42, 0.9],
            ),
        [0.42, 0, 0],
      );
    const ruder = [0.3, -0.3].map((x) =>
      teil(fl, (q) => void q.nimm(quader(0.014, 1.85, 0.6, 'y'), muslin, [0, 0, -0.3]), [x, 0.85, -2.35]),
    );
    const prop = [1, -1].map((s) =>
      teil(
        fl,
        (q) => {
          for (const w of [0, 180])
            q.nimm(
              verforme(kasten(0.2, 1.2, 0.03, 0.012), (v) => {
                const a = 0.75 - 0.4 * (v.y + 0.6),
                  x = v.x;
                v.x = x * Math.cos(a) - v.z * Math.sin(a);
                v.z = x * Math.sin(a) + v.z * Math.cos(a);
              }),
              fichte,
              w ? [0, -0.65, 0] : [0, 0.65, 0],
              [0, 0, w],
            );
          q.nimm(kugel(0.07, [1, 1, 1], 14), fichte);
        },
        [s * 1.45, 0.98, -1.1],
      ),
    );
    // Ständer
    b.nimm(
      dreh(
        [
          [0, 0],
          [1.05, 0],
          [1.05, 0.05],
          [0.98, 0.09],
          [0.06, 0.1],
          [0.045, 0.14],
          [0.035, 1.05],
          [0, 1.05],
        ],
        60,
      ),
      guss('#3a3f43'),
      [0, 0, 0],
    );
    g.add(b.fertig(), fl);
    fl.scale.setScalar(1 / 3.2);
    fl.position.set(0, 1.12, 0);
    fl.rotation.order = 'YXZ';
    const text = bildtext(g);
    const stelle = (s: number): void => {
      T = (s - 0.5) * 2;
      for (const { m, y0 } of flaechen) {
        const p = m.geometry.getAttribute('position'),
          n = tuch(1, 1, (u, w) => pkt((u - 0.5) * SP, y0, w), 44, 8),
          q = n.getAttribute('position');
        for (let i = 0; i < p.count; i++) p.setXYZ(i, q.getX(i), q.getY(i), q.getZ(i));
        p.needsUpdate = true;
        m.geometry.computeVertexNormals();
        n.dispose();
      }
      let k = 0,
        d = 0,
        r = 0;
      XS.forEach((x, i) => {
        for (const w of [0.08, 0.72]) {
          streben.setze(k++, pkt(x, 0, w), pkt(x, HO, w));
          if (i < 8) {
            draht.setze(d++, pkt(x, 0, w), pkt(XS[i + 1]!, HO, w));
            draht.setze(d++, pkt(x, HO, w), pkt(XS[i + 1]!, 0, w));
            for (const y0 of [0, HO])
              rippen.setze(r++, pkt(x, y0, w, -0.012), pkt(XS[i + 1]!, y0, w, -0.012));
          }
        }
      });
      for (const y0 of [0, HO])
        for (let i = 0; i < 25; i++)
          for (let j = 0; j < 4; j++)
            rippen.setze(
              r++,
              pkt((i / 24 - 0.5) * SP, y0, j / 4, 0.014),
              pkt((i / 24 - 0.5) * SP, y0, (j + 1) / 4, 0.014),
            );
      fl.rotation.set(-0.05, 0, -T * 0.36);
      pilot.position.x = 0.42 + T * 0.16;
      ruder.forEach((q) => (q.rotation.y = -T * 0.3));
      text(
        Math.abs(T) < 0.08
          ? 'Beide Flügel tragen gleich viel'
          : T > 0
            ? 'Rechts trägt mehr: Sie neigt sich nach links'
            : 'Links trägt mehr: Sie neigt sich nach rechts',
      );
    };
    stelle(0.92);
    return {
      gruppe: g,
      blick: [0.3, 0.32, 1],
      laeuft: true,
      takt: (dt) => {
        prop.forEach((q, i) => (q.rotation.z += dt * (i ? -9 : 9)));
        return true;
      },
      regler: { name: 'Flügel verwinden', wert: 0.92, stelle },
      hinweis:
        'Der Wright Flyer von 1903. Der Pilot liegt auf dem Bauch und verschiebt mit der Hüfte die Seile zu den Flügelenden, das Seitenruder läuft mit.',
    };
  },

  elektronenroehre: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      X = -0.85,
      z = zufall(31),
      RG = 0.24,
      RA = 0.5,
      N = 200;
    b.nimm(
      dreh(
        [
          [0.42, 0],
          [0.5, 0.02],
          [0.5, 0.42],
          [0.46, 0.46],
          [0, 0.46],
        ],
        48,
      ),
      stoff('glatt', { farbe: '#231a16', rau: 0.25, klarlack: 0.5 }),
      [X, 0.16, 0],
    );
    for (let i = 0; i < 4; i++)
      b.nimm(zyl(0.045, 0.05, 0.17, 14), messing(), [
        X + 0.26 * Math.cos(i * 1.571 + 0.78),
        0.085,
        0.26 * Math.sin(i * 1.571 + 0.78),
      ]);
    b.nimm(
      dreh(
        kurve(
          [
            [0.44, 0.6],
            [0.5, 0.78],
            [0.72, 1.05],
            [0.78, 1.5],
            [0.74, 2.0],
            [0.5, 2.42],
            [0.22, 2.62],
            [0.08, 2.72],
            [0.03, 2.86],
            [0, 2.88],
          ],
          60,
        ),
        60,
      ),
      klar('#dbe8e6', 0.16),
      [X, 0, 0],
    );
    // Blech außen, hinten halb offen; Gitter; Glühfaden
    b.nimm(
      dreh(
        [
          [RA, 1.05],
          [RA, 2.05],
        ],
        60,
        offen(165),
      ),
      stoff('metall', {
        farbe: '#8d9296',
        farbe2: '#6d7276',
        p: [0.2, 0, 0, 0],
        rau: 0.45,
        metall: 0.55,
        doppelseitig: true,
      }),
      [X, 0, 0],
    ).nimm(
      wickel([X, 1.02, 0], [X, 2.08, 0], RG, 17, 0.011, { seg: 8 }),
      stoff('glatt', { farbe: '#d9dcdc', rau: 0.3, metall: 0.5 }),
    );
    for (const s of [-1, 1])
      b.nimm(stab([X + s * RG, 0.62, 0], [X + s * RG, 2.16, 0], 0.015, 8), stahl())
        .nimm(stab([X + s * RA * 0.98, 0.62, -0.08], [X + s * RA * 0.98, 2.12, -0.08], 0.018, 8), stahl())
        .nimm(stab([X + s * 0.05, 0.62, 0], [X + s * 0.05, 1.0, 0], 0.012, 8), stahl());
    for (const y of [0.96, 2.14])
      b.nimm(
        extr(rundeck(1.16, 0.36, 0.12), 0.02),
        stoff('glas', { farbe: '#cfc6a8', deckkraft: 0.45 }),
        [X, y, 0],
        [90, 0, 0],
      );
    g.add(b.fertig());
    const faden = new THREE.Mesh(
        rohr(
          [
            [X - 0.05, 0.98, 0],
            [X - 0.05, 2.0, 0],
            [X, 2.1, 0],
            [X + 0.05, 2.0, 0],
            [X + 0.05, 0.98, 0],
          ],
          0.013,
          { spannung: 0.1, stuecke: 60 },
        ),
        new THREE.MeshStandardMaterial({ color: '#3a1c08', emissive: '#ff9a3a', emissiveIntensity: 1.5 }),
      ),
      licht = new THREE.PointLight('#ffb060', 0.5, 1.6, 2);
    licht.position.set(X, 1.5, 0.3);
    g.add(faden, licht);
    const el = new Schwarm(
        g,
        N,
        0.021,
        new THREE.MeshStandardMaterial({ color: '#a8d4ec', emissive: '#6fb4dc', emissiveIntensity: 0.55 }),
        [X, 1.5, 0],
      ),
      los = Array.from(
        { length: N },
        (_, i) =>
          [
            zwischen(z, 12, 168) * GRAD * (i % 3 === 0 ? -1 : 1),
            zwischen(z, 1.12, 1.98),
            z(),
            zwischen(z, 0.8, 1.3),
          ] as const,
      );
    const strom = (u: number): number => 0.3795 * Math.max(0, u + 10) ** 1.5;
    // Zeigerinstrument und Schrieb: ein kleines Zittern am Gitter, ein großes am Ausgang
    const male = anzeige(g, 1.85, 1.62, 760, [1.35, 1.2, -0.25], -18),
      text = bildtext(g);
    let ug = -4,
      uhr = 0;
    const setze = (t: number): void => {
      const durch = strom(ug) / 12;
      for (let i = 0; i < N; i++) {
        const [w, y, p, v] = los[i]!,
          k = (t * v * 0.55 + p) % 1,
          geht = (i * 0.618) % 1 < durch,
          wende = RG * zwischen(() => (i * 0.37) % 1, 0.62, 0.9);
        const r = geht ? 0.05 + k * (RA - 0.07) : 0.05 + (wende - 0.05) * Math.sin(Math.PI * k);
        el.setze(i, [X + r * Math.cos(w), y + (geht ? 0 : 0.03 * Math.sin(k * 6)), r * Math.sin(w)]);
      }
      if (Math.abs(t - uhr) < 0.06) return;
      uhr = t;
      male((c, B, H) => {
        c.fillStyle = '#2a2219';
        schrift(c, H * 0.064, 600);
        c.textBaseline = 'alphabetic';
        c.textAlign = 'left';
        c.fillText('am Gitter', B * 0.06, H * 0.1);
        c.fillText('an der Platte', B * 0.06, H * 0.42);
        const zug = (y0: number, h: number, f: (x: number) => number, farbe: string): void => {
          c.strokeStyle = 'rgba(42,34,25,.35)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(B * 0.06, y0);
          c.lineTo(B * 0.94, y0);
          c.stroke();
          c.strokeStyle = farbe;
          c.lineWidth = H * 0.012;
          c.beginPath();
          for (let i = 0; i <= 120; i++) c.lineTo(B * (0.06 + 0.88 * (i / 120)), y0 - h * f(i / 120));
          c.stroke();
        };
        const wel = (x: number): number => Math.sin((x * 3 - t * 0.5) * 6.283);
        zug(H * 0.23, H * 0.03, wel, '#3f7fa0');
        zug(H * 0.9, (H * 0.42) / 14.5, (x) => strom(ug + 1.4 * wel(x)), '#b5533c');
      });
    };
    const stelle = (s: number): void => {
      ug = -11 + s * 11;
      uhr = -9;
      const i = strom(ug);
      text(
        i < 0.05
          ? `Gitter ${zahl(ug, 0).replace('-', '−')} Volt: Alle Elektronen kehren um`
          : `Gitter ${zahl(ug, 0).replace('-', '−')} Volt: ${zahl(i, 1)} Milliampere fließen`,
      );
      setze(2.95);
    };
    stelle(0.6);
    return {
      gruppe: g,
      blick: [0.05, 0.2, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Gitter weniger negativ machen', wert: 0.6, stelle },
      hinweis:
        'Eine Triode, vorn aufgeschnitten. Innen glüht der Faden, die Spirale ist das Gitter, das Blech außen fängt die Elektronen.',
    };
  },

  relativitaet: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      m = messing(),
      hz = holz('#6b4c34', '#432e1e'),
      H = 0.92,
      Y0 = 0.42,
      L = 3.3,
      X0 = -1.35,
      C = 1.6,
      XR = -2.3,
      ZB = -0.1,
      ZW = 0.1;
    // Zwei Lichtuhren: Ein Lichtblitz läuft zwischen zwei Spiegeln hin und her
    const uhr = (q: Bau, sockel: boolean): void => {
      for (const s of [-1, 1]) q.nimm(stab([s * 0.2, 0, -0.02], [s * 0.2, H + 0.12, -0.02], 0.014, 10), m);
      for (const [y, d] of [
        [-0.03, 1],
        [H + 0.03, -1],
      ] as const)
        q.nimm(kasten(0.46, 0.05, 0.26, 0.01), m, [0, y - d * 0.03, 0]).nimm(
          kasten(0.36, 0.014, 0.2, 0.002),
          stoff('glatt', { farbe: '#dfe9ec', rau: 0.08, metall: 0.8 }),
          [0, y, 0],
        );
      if (sockel) q.nimm(kasten(0.62, Y0 - 0.08, 0.4, 0.02), hz, [0, -(Y0 - 0.08) / 2 - 0.08, 0]);
    };
    const ruh = teil(g, (q) => uhr(q, true), [XR, Y0, ZB]),
      wagen = teil(
        g,
        (q) => {
          uhr(q, false);
          q.nimm(kasten(0.72, 0.07, 0.36, 0.012), lack('#6f3a2c'), [0, -0.12, 0]);
          for (const x of [-0.24, 0.24])
            for (const s of [-1, 1])
              q.nimm(zyl(0.085, 0.085, 0.035, 26), guss(), [x, -0.2, s * 0.17], [90, 0, 0]);
        },
        [X0, Y0, ZW],
      );
    for (const s of [-1, 1])
      b.nimm(quader(L + 1.0, 0.035, 0.035, 'x'), stahl(), [X0 + L / 2, 0.115, ZW + s * 0.17]);
    for (let i = 0; i < 16; i++)
      b.nimm(kasten(0.1, 0.05, 0.56, 0.008), hz, [X0 - 0.35 + i * ((L + 0.7) / 15), 0.07, ZW]);
    b.nimm(kasten(L + 1.3, 0.05, 0.8, 0.02), matt('#4d5357'), [X0 + L / 2, 0.02, ZW]);
    g.add(b.fertig());
    const hell = new THREE.MeshBasicMaterial({ color: '#ffd98a' }),
      spur = new Faeden(40, 0.012, new THREE.MeshBasicMaterial({ color: '#d9a441' })),
      blitz = [0, 1].map(() => {
        const q = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), hell);
        g.add(q);
        return q;
      });
    g.add(spur.netz);
    const zaehler = [0, 1].map((i) => {
      const s = schirm(0.62, 0.34, 220, { grund: '#efe8d6' }),
        q = new THREE.Group();
      s.mesh.position.z = 0.03;
      q.add(s.mesh);
      teil(q, (w) => void w.nimm(kasten(0.68, 0.4, 0.05, 0.012), hz));
      (i ? wagen : ruh).add(q);
      q.position.set(0, H + 0.33, 0);
      return { male: s.male, q, n: -1 };
    });
    const text = bildtext(g);
    let v = 0.87,
      zeit = 0,
      k = 2;
    const setze = (dt: number): void => {
      zeit += dt;
      if (v * C * zeit > L) zeit = 0;
      const T0 = (2 * H) / C,
        T1 = T0 * k,
        y = (f: number): number => Y0 + H * (1 - Math.abs(2 * (f - Math.floor(f)) - 1)),
        x = X0 + v * C * zeit;
      wagen.position.x = x;
      wagen.scale.x = 1 / k;
      blitz[0]!.position.set(XR, y(zeit / T0), ZB + 0.02);
      blitz[1]!.position.set(x, y(zeit / T1), ZW + 0.02);
      let n = 0,
        a: V3 = [X0, Y0, ZW + 0.02];
      for (let i = 1; i < 39; i++) {
        const t = Math.min(zeit, (i * T1) / 2),
          p: V3 = [X0 + v * C * t, y(t / T1), ZW + 0.02];
        if (t < zeit) p[1] = i % 2 ? Y0 + H : Y0;
        spur.setze(n++, a, p);
        a = p;
      }
      spur.setze(
        n++,
        [XR, Y0, ZB + 0.02],
        [XR, Math.max(Y0 + 0.001, zeit < T0 / 2 ? y(zeit / T0) : Y0 + H), ZB + 0.02],
      );
      zaehler.forEach((q, i) => {
        const z = Math.floor((zeit / (i ? T1 : T0)) * 2);
        q.q.scale.x = i ? k : 1;
        if (z === q.n) return;
        q.n = z;
        q.male((c, B, HH) => {
          c.fillStyle = '#2a2219';
          schrift(c, HH * 0.72, 700);
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(z), B / 2, HH * 0.54);
        });
      });
    };
    const stelle = (s: number): void => {
      v = Math.round(s * 95) / 100;
      k = 1 / Math.sqrt(1 - v * v);
      zeit = 0;
      text(
        v < 0.01
          ? 'Beide Uhren stehen: Sie schlagen gleich schnell'
          : `${Math.round(v * 100)} % der Lichtgeschwindigkeit: 100 Schläge hier, ${Math.round(100 / k)} im Wagen`,
      );
      setze(0.001);
    };
    stelle(0.915);
    return {
      gruppe: g,
      blick: [0.12, 0.3, 1],
      naehe: 0.86,
      laeuft: true,
      takt: (dt) => {
        setze(dt);
        return true;
      },
      regler: { name: 'Schneller fahren', wert: 0.915, stelle },
      hinweis:
        'Beide Blitze sind gleich schnell. Im fahrenden Wagen ist der Weg des Lichts schräg und länger, also schlägt die Uhr seltener. Auch der Wagen selbst wird kürzer.',
    };
  },

  'haber-bosch': () => {
    const g = new THREE.Group(),
      b = new Bau(),
      X = -0.75,
      R = 0.62,
      HR = 2.6,
      U = 0.3,
      eisen = stoff('metall', {
        farbe: '#59636a',
        farbe2: '#434c52',
        p: [0.3, 0, 0, 0],
        rau: 0.5,
        metall: 0.45,
      }),
      weicheisen = stoff('glatt', { farbe: '#b9bfc2', rau: 0.45, metall: 0.45 }),
      kat = stoff('stein', { farbe: '#7a3a28', farbe2: '#54271c', farbe3: '#a2583f', skala: 3, relief: 0.6 });
    // Boschs Doppelrohr: innen weiches Eisen, außen ein dicker Stahlmantel mit feinen Bohrungen
    b.nimm(kasten(2.0, 0.16, 1.5, 0.03), matt('#77756f', 0.95), [X, 0.08, 0]);
    b.nimm(
      dreh(
        [
          [R - 0.17, U],
          [R, U],
          [R, U + HR],
          [R - 0.17, U + HR],
        ],
        60,
        HALB,
      ),
      eisen,
      [X, 0, 0],
    ).nimm(
      dreh(
        [
          [R - 0.21, U],
          [R - 0.17, U],
          [R - 0.17, U + HR],
          [R - 0.21, U + HR],
          [R - 0.21, U],
        ],
        60,
        HALB,
      ),
      weicheisen,
      [X, 0, 0],
    );
    for (const s of [-1, 1]) {
      const loecher = Array.from({ length: 11 }, (_, i): P2[] => {
        const y = -HR / 2 + 0.14 + i * ((HR - 0.28) / 10);
        return [
          [-0.086, y - 0.009],
          [0.086, y - 0.009],
          [0.086, y + 0.009],
          [-0.086, y + 0.009],
        ];
      });
      b.nimm(
        extr(
          [
            [-0.085, -HR / 2],
            [0.085, -HR / 2],
            [0.085, HR / 2],
            [-0.085, HR / 2],
          ],
          0.014,
        ),
        lack('#8d3b2c', 0.6),
        [X + s * (R - 0.085), U + HR / 2, 0],
      );
      for (const l of loecher)
        b.nimm(extr(l, 0.004), matt('#1d1a19'), [X + s * (R - 0.085), U + HR / 2, 0.009]);
      b.nimm(kasten(0.04, HR, 0.014, 0.001), weicheisen, [X + s * (R - 0.19), U + HR / 2, 0]);
    }
    for (const [y, h] of [
      [U - 0.13, 0.15],
      [U + HR, 0.15],
    ] as const) {
      b.nimm(
        dreh(
          [
            [0.14, 0],
            [R + 0.14, 0],
            [R + 0.14, h],
            [0.14, h],
          ],
          60,
        ),
        eisen,
        [X, y, 0],
      );
      rundum(
        12,
        (w) =>
          void b.nimm(zyl(0.045, 0.045, h + 0.12, 6), stahl(), [
            X + (R + 0.06) * Math.cos(w * GRAD),
            y + h / 2,
            (R + 0.06) * Math.sin(w * GRAD),
          ]),
      );
    }
    // Drei Lagen Eisenkörner auf Lochblechen, darunter der Wärmetauscher
    const lagen = [1.02, 1.62, 2.22];
    for (const y of lagen)
      b.nimm(unruhe(zyl(0.36, 0.36, 0.34, 34), 0.03, 14, 3), kat, [X, y + 0.18, 0]).nimm(
        zyl(0.4, 0.4, 0.03, 34),
        messing(),
        [X, y, 0],
      );
    rundum(
      9,
      (w) =>
        void b.nimm(
          stab(
            [X + 0.27 * Math.cos(w * GRAD), U + 0.03, 0.27 * Math.sin(w * GRAD)],
            [X + 0.27 * Math.cos(w * GRAD), 0.92, 0.27 * Math.sin(w * GRAD)],
            0.034,
            10,
          ),
          kupfer(),
        ),
    );
    // Kreislauf: unten hinaus, durch den Abscheider, mit frischem Gas oben wieder hinein
    const UNTEN: V3[] = [
        [X, 0.24, 0.12],
        [X + 0.3, 0.2, 0.62],
        [0.3, 0.2, 0.62],
        [0.95, 0.42, 0.3],
        [0.98, 0.95, 0.12],
      ],
      OBEN: V3[] = [
        [1.3, 1.25, 0.05],
        [1.62, 1.8, 0],
        [1.6, 2.9, 0],
        [1.1, 3.34, 0],
        [-0.2, 3.36, 0],
        [X, 3.2, 0.03],
        [X, 2.95, 0.05],
      ];
    for (const p of [UNTEN, OBEN])
      b.nimm(rohr(p, 0.095, { seg: 16, spannung: 0.35, stuecke: 80 }), klar('#d3dfe2', 0.22));
    b.nimm(
      dreh(
        kurve(
          [
            [0, 0],
            [0.34, 0.02],
            [0.42, 0.14],
            [0.42, 0.9],
            [0.3, 1.08],
            [0.12, 1.14],
          ],
          40,
        ),
        46,
      ),
      klar('#d8e6e2', 0.2),
      [1.12, 0.3, 0.05],
    ).nimm(kasten(0.95, 0.28, 0.95, 0.03), matt('#77756f', 0.95), [1.12, 0.14, 0.05]);
    g.add(b.fertig());
    const spiegel = new THREE.Mesh(
      zyl(0.4, 0.38, 1, 40),
      stoff('glas', { farbe: '#9fc4b4', deckkraft: 0.55 }),
    );
    g.add(spiegel);
    const NM = 64,
      nn = new Schwarm(g, NM * 2, 0.034, lack('#4a78a8', 0.35), [X, 1.5, 0]),
      hh = new Schwarm(g, NM * 3, 0.022, lack('#eceeea', 0.35), [X, 1.5, 0]),
      z = zufall(8),
      los = Array.from({ length: NM }, () => [zwischen(z, -0.24, 0.24), z(), z() * 6] as const);
    const unten = new THREE.CatmullRomCurve3(
        UNTEN.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.35,
      ),
      oben = new THREE.CatmullRomCurve3(
        OBEN.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.35,
      ),
      text = bildtext(g);
    let anteil = 0.2,
      fuell = 0.3;
    const setze = (t: number): void => {
      for (let i = 0; i < NM; i++) {
        const [dx, dy, w] = los[i]!,
          u = (t * 0.075 + i / NM) % 1,
          wird = (i * 0.618) % 1 < anteil;
        let p: V3 | null,
          nh3 = false;
        // 0…0,42 im Reaktor abwärts, bis 0,6 unteres Rohr, dann fällt Ammoniak in den Abscheider, das Gas läuft oben zurück
        if (u < 0.42) {
          const q = u / 0.42;
          p = [X + dx, 2.86 - q * 2.5, 0.4 + 0.03 * Math.sin(w + t)];
          nh3 = wird && q > 0.35 + dy * 0.4;
        } else if (u < 0.6) {
          const v = unten.getPoint((u - 0.42) / 0.18);
          p = [v.x, v.y, v.z];
          nh3 = wird;
        } else if (wird) {
          const q = (u - 0.6) / 0.12;
          p = q < 1 ? [1.0 + dx * 0.8, 1.0 - q * q * (0.68 - fuell * 0.6), 0.1 + dx * 0.5] : null;
          nh3 = true;
        } else {
          const v = oben.getPoint((u - 0.6) / 0.4);
          p = [v.x, v.y, v.z];
        }
        const a = w + t * 2,
          c = Math.cos(a),
          s = Math.sin(a),
          q3 = i % 4 === 0;
        const bei = (x: number, y: number, zz: number): V3 | null =>
          p ? [p[0] + x, p[1] + y, p[2] + zz] : null;
        if (nh3) {
          nn.setze(i * 2, p);
          nn.setze(i * 2 + 1, null);
          for (let k = 0; k < 3; k++)
            hh.setze(i * 3 + k, bei(0.042 * Math.cos(a + k * 2.1), -0.02, 0.042 * Math.sin(a + k * 2.1)));
        } else if (q3) {
          nn.setze(i * 2, bei(0.026 * c, 0.026 * s, 0));
          nn.setze(i * 2 + 1, bei(-0.026 * c, -0.026 * s, 0));
          for (let k = 0; k < 3; k++) hh.setze(i * 3 + k, null);
        } else {
          nn.setze(i * 2, null);
          nn.setze(i * 2 + 1, null);
          hh.setze(i * 3, bei(0.017 * c, 0.017 * s, 0));
          hh.setze(i * 3 + 1, bei(-0.017 * c, -0.017 * s, 0));
          hh.setze(i * 3 + 2, null);
        }
      }
    };
    // Gleichgewicht bei 200 Atmosphären nach Larson und Dodge, dazu eine vereinfachte Geschwindigkeit
    const gleich = (grad: number): number => {
      const T = grad + 273.15,
        K =
          10 ** (2074.8 / T - 2.4943 * Math.log10(T) - 1.256e-4 * T + 1.8564e-7 * T * T + 2.1) * 200 * 0.3248;
      return (1 + 2 * K - Math.sqrt(1 + 4 * K)) / (2 * K);
    };
    const stelle = (s: number): void => {
      const grad = 300 + Math.round(s * 30) * 10,
        x = gleich(grad) * (1 - Math.exp(-2.2 * Math.exp((grad - 450) / 35)));
      anteil = x;
      fuell = klemme(x * 2.6, 0.03, 0.8);
      spiegel.scale.y = fuell;
      spiegel.position.set(1.12, 0.33 + fuell / 2, 0.05);
      text(
        `${grad} Grad: ${grad < 390 ? 'Es passiert kaum etwas, zu langsam' : grad > 530 ? `schnell, aber nur ${Math.round(x * 100)} von 100 bleiben Ammoniak` : `${Math.round(x * 100)} von 100 Teilchen werden Ammoniak`}`,
      );
      setze(2.95);
    };
    stelle(0.5);
    return {
      gruppe: g,
      blick: [0.12, 0.2, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Heizen', wert: 0.5, stelle },
      hinweis:
        'Schnitt durch einen Reaktor bei 200 Atmosphären. Blau ist Stickstoff, weiß Wasserstoff. Im roten Stahlmantel siehst du Boschs feine Bohrungen. Die Geschwindigkeit ist vereinfacht gerechnet.',
    };
  },

  waschmaschine: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      weiss = stoff('glatt', { farbe: '#dfe3e0', rau: 0.35, klarlack: 0.4 }),
      X = 0.95,
      Y = 1.02,
      R = 0.6,
      hz = holz('#8a6844', '#5f4329'),
      z = zufall(12);
    // Rechts die Trommelmaschine, vorn offen; links der Holzbottich mit angeschraubtem Motor
    b.nimm(
      extr(rundeck(1.6, 1.9, 0.08), 0.05, { loecher: [kreis(R + 0.04, 60, 0, 0.02)], fase: 0.012 }),
      weiss,
      [X, 1.0, 0.62],
    );
    for (const s of [-1, 1]) b.nimm(kasten(0.05, 1.86, 1.2, 0.01), weiss, [X + s * 0.77, 1.0, 0.02]);
    b.nimm(kasten(1.58, 0.05, 1.24, 0.01), weiss, [X, 1.93, 0.02])
      .nimm(kasten(1.56, 1.86, 0.04, 0.01), weiss, [X, 1.0, -0.58])
      .nimm(kasten(1.5, 0.08, 1.1, 0.01), guss(), [X, 0.05, 0.02]);
    b.nimm(ring(R + 0.05, 0.035, 80, 12), stahl(), [X, Y, 0.65]).nimm(
      dreh(
        [
          [0, 0],
          [0.09, 0],
          [0.09, 0.05],
          [0.05, 0.06],
          [0, 0.06],
        ],
        30,
      ),
      stahl(),
      [X + 0.55, 1.8, 0.645],
      [90, 0, 0],
    );
    b.nimm(
      dreh(
        [
          [0.5, 0],
          [0.56, 0.6],
          [0.6, 1.0],
        ],
        50,
        {},
      ),
      stoff('dielen', { farbe: '#a5835a', farbe2: '#7d5f3e', p: [0.12, 0, 0.01, 0], doppelseitig: true }),
      [-0.95, 0.42, 0],
    )
      .nimm(zyl(0.52, 0.52, 0.05, 50), hz, [-0.95, 0.46, 0])
      .nimm(
        zyl(0.57, 0.57, 0.02, 50),
        stoff('wasser', { farbe: '#8fb0b8', farbe2: '#c4d6d8' }),
        [-0.95, 1.22, 0],
      );
    for (const [y, r] of [
      [0.62, 0.535],
      [1.2, 0.592],
    ] as const)
      b.nimm(ring(r, 0.018, 70, 8), stahl(), [-0.95, y, 0], [90, 0, 0]);
    rundum(
      4,
      (w) =>
        void b.nimm(
          stab(
            [-0.95 + 0.46 * Math.cos((w + 45) * GRAD), 0, 0.46 * Math.sin((w + 45) * GRAD)],
            [-0.95 + 0.4 * Math.cos((w + 45) * GRAD), 0.5, 0.4 * Math.sin((w + 45) * GRAD)],
            0.04,
            10,
          ),
          hz,
        ),
    );
    b.nimm(zyl(0.15, 0.15, 0.36, 34), guss('#3f4a4f'), [-1.7, 0.42, 0], [0, 0, 90])
      .nimm(kasten(0.6, 0.05, 0.4, 0.01), hz, [-1.6, 0.25, 0])
      .nimm(stab([-1.44, 0, 0.14], [-1.44, 0.24, 0.14], 0.03, 8), hz)
      .nimm(stab([-1.84, 0, 0.14], [-1.84, 0.24, 0.14], 0.03, 8), hz)
      .nimm(stab([-1.84, 0, -0.14], [-1.84, 0.24, -0.14], 0.03, 8), hz);
    b.nimm(stab([-1.46, 0.36, 0.05], [-1.42, 1.5, 0.05], 0.018, 6), 'leder')
      .nimm(stab([-1.46, 0.48, 0.05], [-1.42, 1.62, 0.05], 0.018, 6), 'leder')
      .nimm(zyl(0.12, 0.12, 0.05, 30), guss(), [-1.42, 1.56, 0.05], [0, 0, 90])
      .nimm(kasten(1.1, 0.07, 0.16, 0.01), hz, [-0.95, 1.5, 0.05])
      .nimm(stab([-1.4, 1.56, 0.05], [-0.95, 1.56, 0.05], 0.025, 10), stahl());
    for (const s of [-1, 1])
      b.nimm(stab([-0.95 + s * 0.5, 1.4, 0.05], [-0.95 + s * 0.48, 1.62, 0.05], 0.03, 8), hz);
    g.add(b.fertig());
    const ruehrer = teil(
      g,
      (q) => {
        q.nimm(stab([0, -0.6, 0], [0, 0.3, 0], 0.03, 10), hz);
        for (let i = 0; i < 4; i++)
          q.nimm(
            stab(
              [0.3 * Math.cos(i * 1.571), -0.62, 0.3 * Math.sin(i * 1.571)],
              [0.3 * Math.cos(i * 1.571), -0.12, 0.3 * Math.sin(i * 1.571)],
              0.026,
              8,
            ),
            hz,
          );
      },
      [-0.95, 1.5, 0.05],
    );
    // Trommel mit Löchern und Rippen
    const trommel = teil(
      g,
      (q) => {
        q.nimm(
          dreh(
            [
              [0, 0],
              [R - 0.02, 0],
              [R, 0.02],
              [R, 0.95],
            ],
            80,
          ),
          stoff('metall', {
            farbe: '#b9bec1',
            farbe2: '#94999c',
            p: [0.2, 0, 0, 0],
            rau: 0.35,
            metall: 0.6,
            doppelseitig: true,
          }),
          [0, 0, -0.45],
          [90, 0, 0],
        );
        for (let i = 0; i < 3; i++)
          q.nimm(
            kasten(0.09, 0.14, 0.86, 0.03),
            stahl(),
            [0.53 * Math.cos(i * 2.094), 0.53 * Math.sin(i * 2.094), 0.03],
            [0, 0, i * 120 + 90],
          );
        for (let i = 0; i < 26; i++)
          for (let k = 0; k < 7; k++)
            q.nimm(
              zyl(0.012, 0.012, 0.006, 8),
              matt('#17191a'),
              [
                (R - 0.004) * Math.cos(i * 0.2417 + k * 0.12),
                (R - 0.004) * Math.sin(i * 0.2417 + k * 0.12),
                -0.33 + k * 0.125,
              ],
              [0, 0, (i * 0.2417 + k * 0.12) / GRAD + 90],
            );
      },
      [X, Y, 0],
    );
    const FARBE = [
        '#e9e5da',
        '#7d9bb0',
        '#e2ddd0',
        '#a4574a',
        '#d6c491',
        '#e6e2d8',
        '#5f7f74',
        '#dcd6c8',
        '#8a6f8a',
        '#ece8de',
        '#5a6a7c',
        '#d9cfae',
        '#e4e0d6',
      ],
      RW = 0.44,
      SK = R / 0.25,
      waesche = FARBE.map((f, i) => {
        const o = new THREE.Mesh(
          unruhe(unruhe(kugel(0.125, [1.35, 0.6, 1.4], 40), 0.12, 5.5, i * 7 + 1), 0.03, 16, i),
          stoff('gewebe', { farbe: f, farbe2: f, skala: 5, relief: 0.4 }),
        );
        o.castShadow = true;
        g.add(o);
        return {
          o,
          phi: (i / FARBE.length) * 6.28,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          fest: true,
          dr: z() * 6,
          z: -0.26 + ((i * 5) % 4) * 0.2,
        };
      });
    const text = bildtext(g);
    let upm = 45;
    // Echte Bewegungsgleichung: Ein Stück bleibt liegen, solange die Fliehkraft es an die Wand drückt
    const setze = (dt: number): void => {
      const om = (upm * 2 * Math.PI) / 60,
        zeig = Math.min(om, 10),
        G = 9.81,
        rad = RW / SK,
        q = om / zeig;
      trommel.rotation.z += zeig * dt;
      ruehrer.rotation.y =
        1.1 * Math.sin((ruehrer.userData.t = ((ruehrer.userData.t as number | undefined) ?? 0) + dt) * 3.2);
      for (const w of waesche) {
        const n = Math.ceil(dt / 0.008),
          d = dt / n;
        for (let i = 0; i < n; i++) {
          if (w.fest) {
            w.phi += zeig * d;
            w.x = rad * Math.sin(w.phi);
            w.y = -rad * Math.cos(w.phi);
            // Druck gegen die Wand je Masse; unter null löst sich das Stück
            if (om * om * rad + G * Math.cos(w.phi) < 0 && q < 1.01) {
              w.fest = false;
              w.vx = zeig * rad * Math.cos(w.phi);
              w.vy = zeig * rad * Math.sin(w.phi);
            }
          } else {
            w.vy -= G * d;
            w.x += w.vx * d;
            w.y += w.vy * d;
            if (Math.hypot(w.x, w.y) >= rad && w.x * w.vx + w.y * w.vy > 0) {
              w.fest = true;
              w.phi = Math.atan2(w.x, -w.y);
            }
            w.dr += d * 3;
          }
        }
        w.o.position.set(X + w.x * SK, Y + w.y * SK, w.z);
        w.o.rotation.z = w.fest ? w.phi : w.dr + w.phi;
        const flach = klemme((upm - 70) / 500, 0, 1);
        w.o.scale.set(1 + flach * 0.4, 1 - flach * 0.45, 1 + flach * 0.2);
      }
    };
    const stelle = (s: number): void => {
      upm = Math.round((22 * 55 ** s) / (s > 0.5 ? 10 : 1)) * (s > 0.5 ? 10 : 1);
      const f = (((upm * 2 * Math.PI) / 60) ** 2 * 0.25) / 9.81;
      for (const w of waesche) w.fest = true;
      text(
        f < 0.93
          ? `${upm} Umdrehungen: Die Wäsche fällt, das ersetzt das Reiben`
          : f < 3
            ? `${upm} Umdrehungen: Sie klebt an der Wand`
            : `${zahl(upm, 0)} Umdrehungen: ${zahl(f, 0)}-fache Schwere presst das Wasser hinaus`,
      );
    };
    stelle(0.2);
    for (let i = 0; i < 60; i++) setze(0.03);
    return {
      gruppe: g,
      blick: [-0.12, 0.22, 1],
      laeuft: true,
      takt: (dt) => {
        setze(dt * 0.7);
        return true;
      },
      regler: { name: 'Schneller drehen', wert: 0.2, stelle },
      hinweis:
        'Links ein Bottich mit angeschraubtem Motor, wie um 1910. Rechts eine Trommel mit 50 Zentimetern Durchmesser, ihre Bewegung ist berechnet und verlangsamt.',
    };
  },

  fliessband: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      L = 6.0,
      M = 0.46,
      st = stoff('metall', {
        farbe: '#4d5a58',
        farbe2: '#3b4644',
        p: [0.3, 0, 0, 0],
        rau: 0.6,
        metall: 0.35,
      });
    b.nimm(
      kasten(L + 0.4, 0.06, 2.5, 0.02),
      stoff('dielen', { farbe: '#8a7a62', farbe2: '#73654f', p: [0.22, 0, 0.01, 0] }),
      [0, -0.03, -0.12],
    );
    for (const s of [-1, 1]) b.nimm(kasten(L, 0.06, 0.05, 0.006), st, [0, 0.1, s * 0.2]);
    for (let i = 0; i < 9; i++)
      b.nimm(kasten(0.05, 0.08, 0.5, 0.006), st, [-L / 2 + 0.2 + i * ((L - 0.4) / 8), 0.04, 0]);
    g.add(b.fertig());
    const kette = teil(g, (q) => {
      for (let i = 0; i < 39; i++)
        q.nimm(kasten(0.09, 0.016, 0.05, 0.004), 'schmiedeeisen', [-L / 2 + 0.1 + i * 0.15, 0.085, 0]);
    });
    // Vier Stationen; der Zuwachs je Station stammt aus dem echten Schichtaufbau des Modell T
    const vorlage = MODELL_T.map((f) => {
        const q = new Bau();
        f(q);
        return q.fertig();
      }),
      N = 4,
      AB = L / N,
      STUFE = [[0], [0, 1], [0, 1, 2, 3], [0, 1, 2, 3, 4, 5]],
      NAME = ['Rahmen', 'Motor', 'Räder', 'Aufbau'],
      ZEIT = [2, 9, 3, 6];
    const wagen = STUFE.map((k) => {
      const o = new THREE.Group();
      k.forEach((i) => o.add(vorlage[i]!.clone()));
      o.scale.setScalar(M);
      g.add(o);
      return o;
    });
    const HAUT = ['#d8ae8c', '#8a5a40', '#c99a76', '#e0bb9a', '#6b4632'],
      KLEID = ['#5a6a7c', '#6d6a5c', '#4f5d6b', '#77705e', '#566257'];
    let nr = 0;
    const mann = (x: number, z: number, d: number): THREE.Group =>
      teil(
        g,
        (q) => {
          nr++;
          figur(q, [0, 0, 0], d, {
            groesse: 0.8,
            farbe: HAUT[nr % 5]!,
            gewand: 'hose',
            gewandfarbe: KLEID[nr % 5]!,
            hosenfarbe: '#3c3f42',
            haltung: nr % 2 ? 'arbeiten' : 'buecken',
            haar: 'kurz',
          });
        },
        [x, 0, z],
      );
    const x0 = (i: number): number => -L / 2 + AB * (i + 0.5),
      leute = NAME.map((_, i) => [
        mann(x0(i), 0.72, 180),
        mann(x0(i) + 0.45, -0.7, 0),
        mann(x0(i) - 0.45, -0.7, 0),
      ]);
    const schilder = NAME.map((n, i) => {
      const s = schirm(1.06, 0.42, 360, { grund: '#efe8d6', rau: 0.9 });
      s.mesh.position.set(x0(i), 1.62, -1.12);
      g.add(s.mesh);
      teil(
        g,
        (q) =>
          void q
            .nimm(kasten(1.14, 0.5, 0.04, 0.01), st, [0, 0, -0.03])
            .nimm(stab([0, -1.62, -0.04], [0, -0.2, -0.04], 0.025, 8), st),
        [x0(i), 1.62, -1.12],
      );
      return { n, male: s.male };
    });
    const text = bildtext(g);
    let takt = 9,
      weg = 0.35;
    const setze = (dt: number): void => {
      weg = (weg + dt * (1.1 / takt)) % 1;
      // Halt an der Station, dann Weiterrücken: gleichmäßiger Zug, hier eine Stationslänge je Takt
      wagen.forEach((o, i) => {
        const x = x0(i) + (weg - 0.5) * AB;
        o.position.set(x, 0.08, 0);
        o.visible = Math.abs(x) < L / 2 - 0.42;
      });
      kette.position.x = ((weg * AB) % 0.15) - 0.05;
    };
    const stelle = (s: number): void => {
      const k = Math.round(s * 3),
        teiler = [1, k >= 1 ? (k >= 3 ? 3 : 2) : 1, 1, k >= 2 ? 2 : 1],
        zeit = ZEIT.map((q, i) => q / teiler[i]!);
      takt = Math.max(...zeit);
      const eng = zeit.map((q) => q === takt);
      leute.forEach((q, i) => {
        q[1]!.visible = teiler[i]! >= 2;
        q[2]!.visible = teiler[i]! >= 3;
      });
      schilder.forEach((q, i) =>
        q.male((c, B, H) => {
          c.fillStyle = eng[i] && k < 3 ? '#a8321f' : '#2a2219';
          c.textAlign = 'center';
          schrift(c, H * 0.36, 700);
          c.fillText(q.n, B / 2, H * 0.44);
          schrift(c, H * 0.3, 500);
          c.fillText(`${zahl(zeit[i]!, zeit[i]! % 1 ? 1 : 0)} Minuten`, B / 2, H * 0.84);
        }),
      );
      text(
        [
          'Der Motor braucht neun Minuten: Alle warten auf ihn',
          'Motor geteilt: Jetzt bremst der Aufbau',
          'Aufbau geteilt: Wieder bremst der Motor',
          'Alles geteilt: Alle drei Minuten rollt ein Wagen vom Band',
        ][k]!,
      );
    };
    stelle(0.34);
    setze(0);
    return {
      gruppe: g,
      blick: [0.2, 0.36, 1],
      naehe: 0.92,
      laeuft: true,
      takt: (dt) => {
        setze(dt);
        return true;
      },
      regler: { name: 'Den langsamsten Schritt aufteilen', wert: 0.34, stelle },
      hinweis:
        'Vier Stationen, stark verkürzt, mit erfundenen Minuten. Wirklich zerlegte Ford die Montage in 84 Schritte.',
    };
  },

  czochralski: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      X = -0.35,
      graf = matt('#2b2a2a', 0.6),
      RT = 0.72,
      si = new THREE.MeshStandardMaterial({ color: '#8d959c', roughness: 0.16, metalness: 0.85 });
    // Ofen im Schnitt: Stahlmantel, Dämmung, Heizer, Graphit, Quarztiegel
    b.nimm(
      dreh(
        [
          [1.12, 0],
          [1.2, 0],
          [1.2, 1.55],
          [0.62, 1.85],
          [0.5, 1.95],
          [0.5, 3.1],
          [0.42, 3.1],
          [0.42, 1.9],
          [0.56, 1.8],
          [1.12, 1.5],
          [1.12, 0],
        ],
        70,
        HALB,
      ),
      stoff('metall', { farbe: '#a9b0b3', farbe2: '#8b9295', p: [0.4, 0, 0, 0], rau: 0.4, metall: 0.5 }),
      [X, 0.08, 0],
    )
      .nimm(
        dreh(
          [
            [0.98, 0.1],
            [1.1, 0.1],
            [1.1, 1.36],
            [0.98, 1.36],
            [0.98, 0.1],
          ],
          60,
          HALB,
        ),
        matt('#cfc8b8', 0.95),
        [X, 0.08, 0],
      )
      .nimm(
        dreh(
          [
            [0, 0],
            [1.2, 0],
            [1.2, 0.08],
            [0, 0.08],
          ],
          70,
          HALB,
        ),
        guss(),
        [X, 0, 0],
      );
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI + (i / 14) * Math.PI;
      b.nimm(
        kasten(0.1, 0.92, 0.06, 0.01),
        new THREE.MeshStandardMaterial({
          color: '#5a1f0c',
          emissive: '#ff6a1c',
          emissiveIntensity: 0.38,
          roughness: 0.7,
        }),
        [X + 0.9 * Math.cos(a), 0.78, 0.9 * Math.sin(a)],
        [0, -a / GRAD + 90, 0],
      );
    }
    const topf = (r: number, d: number): P2[] => [
      [0, 0],
      [r * 0.7, 0],
      [r, 0.22],
      [r, 0.88],
      [r - d, 0.88],
      [r - d, 0.24],
      [r * 0.68, d],
      [0, d],
    ];
    b.nimm(dreh(topf(RT + 0.07, 0.07), 60, HALB), graf, [X, 0.32, 0])
      .nimm(dreh(topf(RT, 0.035), 60, HALB), stoff('glatt', { farbe: '#e9ece8', rau: 0.2 }), [X, 0.385, 0])
      .nimm(zyl(0.12, 0.12, 0.28, 30), graf, [X, 0.2, 0]);
    b.nimm(zyl(0.5, 0.5, 0.08, 50), guss('#6d7276'), [X, 3.18, 0]).nimm(
      kasten(0.34, 0.3, 0.3, 0.03),
      guss(),
      [X, 3.36, 0],
    );
    // Daneben: Czochralskis Tintenfass-Versuch von 1916 und fertige Scheiben
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.16, 0],
          [0.2, 0.05],
          [0.22, 0.24],
          [0.19, 0.24],
          [0.17, 0.07],
          [0, 0.05],
        ],
        40,
      ),
      matt('#cfc8b8'),
      [1.45, 0, 0.75],
    ).nimm(
      zyl(0.18, 0.17, 0.02, 40),
      new THREE.MeshStandardMaterial({ color: '#c9cdd0', metalness: 0.8, roughness: 0.15 }),
      [1.45, 0.19, 0.75],
    );
    b.nimm(stab([1.45, 0.5, 0.75], [1.85, 1.05, 0.6], 0.022, 12), holz('#7a4a2c', '#4a2b19'))
      .nimm(
        extr(
          [
            [-0.022, 0.13],
            [0.022, 0.13],
            [0.028, 0.06],
            [0, -0.04],
            [-0.028, 0.06],
          ],
          0.01,
        ),
        stahl(),
        [1.44, 0.41, 0.75],
        [0, 0, -34],
      )
      .nimm(
        stab([1.415, 0.2, 0.75], [1.42, 0.38, 0.75], 0.0065, 6),
        new THREE.MeshStandardMaterial({ color: '#e3e6e8', metalness: 0.7, roughness: 0.2 }),
      );
    for (let i = 0; i < 6; i++)
      b.nimm(zyl(0.36, 0.36, 0.012, 70), si, [1.5, 0.42, -0.2 - i * 0.075], [76, 0, 0]);
    b.nimm(kasten(0.6, 0.09, 0.62, 0.02), schwarz(), [1.5, 0.045, -0.35]);
    g.add(b.fertig());
    const schmelze = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({
          color: '#d98a4a',
          emissive: '#ff8a2c',
          emissiveIntensity: 0.5,
          roughness: 0.12,
          metalness: 0.3,
        }),
      ),
      kristall = new THREE.Mesh(new THREE.BufferGeometry(), si),
      glut = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({
          color: '#d98a4a',
          emissive: '#ff9a3c',
          emissiveIntensity: 0.55,
          roughness: 0.3,
        }),
      ),
      dreher = new THREE.Group(),
      licht = new THREE.PointLight('#ff9a4a', 0.9, 2.6, 2);
    schmelze.receiveShadow = kristall.castShadow = true;
    dreher.position.set(X, 0, 0);
    dreher.add(kristall, glut);
    const seil = teil(dreher, (q) => void q.nimm(stab([0, 0, 0], [0, 1, 0], 0.012, 8), stahl())),
      halter = teil(
        dreher,
        (q) =>
          void q
            .nimm(zyl(0.045, 0.045, 0.12, 6), graf, [0, 0.12, 0])
            .nimm(zyl(0.022, 0.022, 0.14, 8), si, [0, 0.0, 0])
            .nimm(kasten(0.03, 0.05, 0.02, 0.004), lack('#d8d4c8'), [0.05, 0.12, 0]),
      );
    licht.position.set(X, 0.95, 0.9);
    g.add(schmelze, dreher, licht);
    // Umriss des Kristalls von oben nach unten: Keim, Hals, Schulter, Körper, Kegel
    const PROFIL: P2[] = [
        [0.02, 0],
        [0.014, 0.05],
        [0.014, 0.17],
        [0.05, 0.2],
        [0.16, 0.25],
        [0.27, 0.32],
        [0.325, 0.4],
        [0.33, 0.46],
        [0.33, 1.42],
        [0.28, 1.52],
        [0.17, 1.64],
        [0.05, 1.76],
        [0.005, 1.8],
      ],
      GES = 1.8,
      INNEN = RT - 0.05;
    const radius = (l: number): number => {
        for (let i = 1; i < PROFIL.length; i++) {
          const [r1, l1] = PROFIL[i]!,
            [r0, l0] = PROFIL[i - 1]!;
          if (l <= l1) return r0 + ((r1 - r0) * (l - l0)) / (l1 - l0);
        }
        return 0.005;
      },
      volumen = (l: number): number => {
        let v = 0;
        for (let i = 0; i < 60; i++) v += radius(((i + 0.5) / 60) * l) ** 2 * (l / 60);
        return v;
      };
    const text = bildtext(g);
    const stelle = (s: number): void => {
      const l = 0.02 + s * (GES - 0.02),
        hoehe = 0.62 - volumen(l) / INNEN ** 2,
        y = 0.42 + hoehe,
        r = radius(l),
        pr: P2[] = [];
      const n = 70;
      for (let i = 0; i <= n; i++) pr.push([radius(l * (1 - i / n)), (l * i) / n]);
      kristall.geometry.dispose();
      kristall.geometry = dreh([[0, 0], ...pr], 50);
      kristall.position.y = y;
      const h = Math.min(0.09, l * 0.5);
      glut.geometry.dispose();
      glut.geometry = dreh(
        [
          [r + 0.05, -0.012],
          [r + 0.018, 0.006],
          [r + 0.004, 0.03],
          [radius(l - h) + 0.004, h],
        ],
        50,
      );
      glut.position.y = y;
      schmelze.geometry.dispose();
      schmelze.geometry = dreh(
        [
          [0, 0.05],
          [RT * 0.66, 0.05],
          [RT - 0.05, 0.25],
          [INNEN, Math.max(0.26, hoehe)],
          [0, Math.max(0.26, hoehe)],
        ],
        60,
        HALB,
      );
      schmelze.position.set(X, 0.385, 0);
      schmelze.position.y = 0.42 - 0.035;
      halter.position.y = y + l + 0.05;
      seil.position.y = y + l + 0.2;
      seil.scale.y = Math.max(0.01, 3.2 - (y + l + 0.2));
      text(
        l < 0.06
          ? 'Der Keim berührt die Schmelze'
          : l < 0.19
            ? 'Schnell ziehen: ein dünner Hals, in dem Fehler auslaufen'
            : l < 0.42
              ? 'Langsamer ziehen: Der Kristall wird breiter'
              : l < 1.44
                ? 'Gleichmäßig ziehen: Die Dicke bleibt'
                : 'Wieder schneller: Er läuft spitz aus',
      );
    };
    stelle(0.6);
    return {
      gruppe: g,
      blick: [0.2, 0.2, 1],
      laeuft: true,
      takt: (_d, t) => {
        dreher.rotation.y = t * 0.7;
        return true;
      },
      regler: { name: 'Kristall ziehen', wert: 0.6, stelle },
      hinweis:
        'Schnitt durch einen Ofen. Was der Kristall an Silizium aufnimmt, fehlt im Tiegel. Rechts vorn Czochralskis Missgeschick: eine Feder im flüssigen Zinn.',
    };
  },

  quantenmechanik: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#3b3a3c', '#29282a'),
      X = -0.75,
      Y = 1.25,
      R = 0.78,
      XT = 1.05;
    b.nimm(kasten(1.4, 0.09, 0.9, 0.02), hz, [X, 0.045, 0])
      .nimm(stab([X, 0.05, 0], [X, Y - 0.1, 0], 0.022, 12), messing())
      .nimm(kasten(1.35, 0.09, 0.75, 0.02), hz, [XT + 0.25, 0.045, -0.1]);
    // Kern des Wasserstoffs, Treppe der erlaubten Energien
    b.nimm(kugel(0.085, [1, 1, 1], 26), lack('#a83a2a', 0.3), [X, Y, 0]);
    const E = (n: number): number => -13.6 / (n * n),
      hoehe = (e: number): number => 0.35 + ((e + 13.6) / 13.6) * 1.9;
    b.nimm(stab([XT - 0.35, 0.09, -0.1], [XT - 0.35, 2.5, -0.1], 0.02, 10), messing());
    g.add(b.fertig());
    const stufen = [1, 2, 3, 4, 5, 6].map((n) => {
      const m = new THREE.Mesh(
        kasten(0.95, 0.022, 0.3, 0.004),
        new THREE.MeshStandardMaterial({ color: '#8d9296', roughness: 0.45, metalness: 0.3 }),
      );
      m.position.set(XT + 0.14, hoehe(E(n)), -0.1);
      m.castShadow = true;
      g.add(m);
      return m;
    });
    [1, 2, 3].forEach((n) =>
      aufschrift(g, 0.5, 0.17, [XT + 0.88, hoehe(E(n)) + 0.01, -0.1], { steht: true, links: true })(
        `n = ${n}`,
      ),
    );
    const kugelE = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), lack('#4a78a8', 0.3));
    kugelE.castShadow = true;
    g.add(kugelE);
    const NP = 260,
      welle = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.35, metalness: 0.2 }),
      ),
      ringe = new THREE.Mesh(ring(R, 0.006, 120, 6), stahl());
    ringe.position.set(X, Y, 0);
    ringe.rotation.x = 90 * GRAD;
    const ebene = new THREE.Group();
    ebene.position.set(X, Y, 0);
    ebene.rotation.set(0.32, 0, 0.06);
    welle.castShadow = true;
    ringe.position.set(0, 0, 0);
    ebene.add(ringe, welle);
    g.add(ebene);
    // Schlauch von Hand: zwölf Umläufe werden überlagert, nur ganze Wellenzahlen verstärken sich
    const SEG = 7,
      pos = new Float32Array((NP + 1) * SEG * 3),
      nor = new Float32Array((NP + 1) * SEG * 3),
      ix: number[] = [];
    for (let i = 0; i < NP; i++)
      for (let k = 0; k < SEG; k++) {
        const a = i * SEG + k,
          c = i * SEG + ((k + 1) % SEG);
        ix.push(a, a + SEG, c, c, a + SEG, c + SEG);
      }
    welle.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    welle.geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    welle.geometry.setIndex(ix);
    welle.frustumCulled = false;
    let n = 3;
    const UM = 9,
      text = bildtext(g),
      farbe = welle.material as THREE.MeshStandardMaterial,
      hell = new THREE.Color('#e0a83c'),
      blass = new THREE.Color('#5c6062');
    const setze = (t: number): void => {
      const f = (w: number): number => {
        let s = 0;
        for (let k = 0; k < UM; k++) s += Math.cos(n * (w + k * 2 * Math.PI) - t * 1.6);
        return s / UM;
      };
      let max = 0;
      for (let i = 0; i <= NP; i++) {
        const w = (i / NP) * 2 * Math.PI,
          h = f(w) * 0.24,
          cx = R * Math.cos(w),
          cz = R * Math.sin(w),
          dh = ((f(w + 0.01) - f(w - 0.01)) / 0.02) * 0.24,
          tl = Math.hypot(R, dh);
        max = Math.max(max, Math.abs(h));
        // Tangente (−R sin, dh, R cos); Rahmen aus radialer Richtung und Kreuzprodukt
        const rx = Math.cos(w),
          rz = Math.sin(w),
          ux = (Math.sin(w) * dh) / tl,
          uy = R / tl,
          uz = (-Math.cos(w) * dh) / tl;
        for (let k = 0; k < SEG; k++) {
          const a = (k / SEG) * 6.2832,
            c = Math.cos(a),
            s = Math.sin(a),
            q = (i * SEG + k) * 3,
            nx = rx * c + ux * s,
            ny = uy * s,
            nz = rz * c + uz * s;
          pos[q] = cx + nx * 0.02;
          pos[q + 1] = h + ny * 0.02;
          pos[q + 2] = cz + nz * 0.02;
          nor[q] = nx;
          nor[q + 1] = ny;
          nor[q + 2] = nz;
        }
      }
      welle.geometry.getAttribute('position').needsUpdate = welle.geometry.getAttribute(
        'normal',
      ).needsUpdate = true;
      const passt = Math.abs(n - Math.round(n)) < 0.02;
      farbe.color.copy(blass).lerp(hell, passt ? 1 : 0.1);
      stufen.forEach((m, i) => {
        const an = passt && Math.round(n) === i + 1;
        (m.material as THREE.MeshStandardMaterial).color.set(an ? '#e0a83c' : '#8d9296');
      });
      kugelE.visible = passt;
      kugelE.position.set(XT + 0.14, hoehe(E(Math.round(n))) + 0.02, 0.1);
    };
    const stelle = (s: number): void => {
      n = 1 + Math.round(s * 50) / 10;
      const ganz = Math.abs(n - Math.round(n)) < 0.02;
      text(
        ganz
          ? `${Math.round(n)} ${Math.round(n) === 1 ? 'Welle passt' : 'Wellen passen'}, Energie −${zahl(Math.abs(E(Math.round(n))), Math.round(n) > 1 ? 2 : 1)} Elektronenvolt`
          : `${zahl(n, 1)} Wellen passen nicht: Sie löschen sich aus`,
      );
      setze(1);
    };
    stelle(0.4);
    return {
      gruppe: g,
      blick: [0.06, 0.26, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Wellen im Kreis', wert: 0.4, stelle },
      hinweis:
        'De Broglies Bild von 1924, stark vereinfacht. Echte Elektronenwellen füllen den Raum um den Kern, doch die erlaubten Energien stimmen.',
    };
  },

  fluessigrakete: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      X = -0.75,
      st = stahl(),
      rohrs = holz('#5f676b', '#4a5155');
    // Startgerüst aus Rohren
    for (const [x, z] of [
      [-0.62, 0.5],
      [0.62, 0.5],
      [-0.62, -0.5],
      [0.62, -0.5],
    ] as const)
      b.nimm(stab([X + x, 0, z], [X + x * 0.42, 2.3, z * 0.42], 0.022, 10), guss('#6d7276'));
    for (const y of [0.45, 1.5]) {
      const k = 1 - (y / 2.3) * 0.58;
      for (const [p, q] of [
        [
          [-1, 1],
          [1, 1],
        ],
        [
          [1, 1],
          [1, -1],
        ],
        [
          [1, -1],
          [-1, -1],
        ],
        [
          [-1, -1],
          [-1, 1],
        ],
      ] as const)
        b.nimm(
          stab([X + p[0] * 0.62 * k, y, p[1] * 0.5 * k], [X + q[0] * 0.62 * k, y, q[1] * 0.5 * k], 0.016, 8),
          guss('#6d7276'),
        );
    }
    // Rechts die Brennkammer, vergrößert und aufgeschnitten: Der Treibstoff kühlt erst die Wand
    const XK = 1.25,
      YK = 0.62,
      wand: P2[] = [
        [0.42, 0],
        [0.33, 0.24],
        [0.2, 0.5],
        [0.15, 0.62],
        [0.2, 0.76],
        [0.34, 0.92],
        [0.36, 1.05],
        [0.36, 1.55],
      ],
      aussen = (d: number): P2[] => wand.map(([r, y]): P2 => [r + d, y]);
    b.nimm(dreh([...aussen(0.1), ...aussen(0.075).reverse()], 60, HALB), st, [XK, YK, 0])
      .nimm(dreh([...aussen(0.025), ...wand.slice().reverse()], 60, HALB), kupfer(), [XK, YK, 0])
      .nimm(
        dreh(
          [
            [0, 1.55],
            [0.46, 1.55],
            [0.46, 1.68],
            [0, 1.68],
          ],
          60,
          HALB,
        ),
        st,
        [XK, YK, 0],
      );
    for (const s of [-1, 1]) {
      const f = (p: P2[]): P2[] => (s > 0 ? p : p.map(([x, y]): P2 => [-x, y]).reverse());
      b.nimm(extr(f([...aussen(0.1), ...aussen(0.075).reverse()]), 0.012), lack('#8d3b2c', 0.6), [XK, YK, 0])
        .nimm(extr(f([...aussen(0.075), ...aussen(0.025).reverse()]), 0.01), lack('#d9a83e', 0.3), [
          XK,
          YK,
          0,
        ])
        .nimm(extr(f([...aussen(0.025), ...wand.slice().reverse()]), 0.012), kupfer(), [XK, YK, 0]);
    }
    b.nimm(
      rohr(
        [
          [XK - 0.1, YK + 1.66, 0],
          [XK - 0.1, YK + 1.95, 0],
          [XK - 0.3, YK + 2.1, 0],
        ],
        0.05,
        { seg: 14 },
      ),
      lack('#5f8fb8', 0.3),
    )
      .nimm(
        rohr(
          [
            [XK + 0.47, YK + 0.04, 0],
            [XK + 0.66, YK + 0.1, 0],
            [XK + 0.7, YK + 0.6, 0],
            [XK + 0.7, YK + 2.1, 0],
          ],
          0.04,
          { seg: 14 },
        ),
        lack('#d9a83e', 0.3),
      )
      .nimm(
        rohr(
          [
            [XK + 0.4, YK + 1.56, 0],
            [XK + 0.4, YK + 1.76, 0],
            [XK + 0.12, YK + 1.8, 0],
            [XK + 0.1, YK + 1.66, 0],
          ],
          0.035,
          { seg: 12 },
        ),
        lack('#d9a83e', 0.3),
      );
    for (const s of [-1, 1])
      b.nimm(stab([XK + s * 0.42, 0, -0.2], [XK + s * 0.4, YK + 1.5, -0.2], 0.03, 10), guss());
    b.nimm(kasten(1.3, 0.07, 0.8, 0.02), guss('#3a3f43'), [XK, 0.035, -0.1]);
    figur(b, [X - 1.05, 0, 0.35], 40, {
      groesse: 1.05,
      gewand: 'kittel',
      gewandfarbe: '#4b4640',
      hosenfarbe: '#38342f',
      haar: null,
      hut: 'krempe',
      hutfarbe: '#3b3631',
      haltung: 'zeigen',
      farbe: '#d8ae8c',
    });
    g.add(b.fertig());
    const feuer = (c: string, e: number, o: number): THREE.MeshStandardMaterial =>
        new THREE.MeshStandardMaterial({
          color: c,
          emissive: c,
          emissiveIntensity: e,
          transparent: o < 1,
          opacity: o,
          depthWrite: false,
          roughness: 1,
        }),
      brand = new THREE.Mesh(
        dreh(
          kurve(
            [
              [0.01, -0.78],
              [0.2, -0.38],
              [0.36, 0.01],
              [0.3, 0.24],
              [0.17, 0.5],
              [0.125, 0.62],
              [0.17, 0.76],
              [0.3, 0.92],
              [0.33, 1.08],
              [0.32, 1.36],
              [0.2, 1.5],
              [0.01, 1.53],
            ],
            70,
          ),
          48,
        ),
        feuer('#ff9a3c', 0.6, 0.55),
      ),
      kernf = new THREE.Mesh(
        dreh(
          kurve(
            [
              [0.005, -0.5],
              [0.11, -0.2],
              [0.15, 0.06],
              [0.1, 0.4],
              [0.07, 0.62],
              [0.1, 0.8],
              [0.18, 1.0],
              [0.18, 1.2],
              [0.1, 1.4],
              [0.005, 1.46],
            ],
            60,
          ),
          36,
        ),
        feuer('#ffe2a0', 0.75, 0.6),
      );
    for (const q of [brand, kernf]) {
      q.position.set(XK, YK, 0);
      q.userData.unberuecksichtigt = true;
      g.add(q);
    }
    // Die Rakete: Brennkammer oben, Tanks unten, dazwischen nur zwei Rohre
    const ra = teil(
        g,
        (q) => {
          q.nimm(
            dreh(
              [
                [0.075, 1.55],
                [0.045, 1.7],
                [0.03, 1.8],
                [0.06, 1.9],
                [0.065, 2.15],
                [0.03, 2.22],
                [0, 2.24],
              ],
              30,
            ),
            st,
          ).nimm(stab([0, 2.2, 0], [0, 2.38, 0], 0.012, 8), st);
          for (const s of [-1, 1])
            q.nimm(
              rohr(
                [
                  [0, 2.19, 0],
                  [s * 0.12, 2.2, 0],
                  [s * 0.15, 2.1, 0],
                  [s * 0.15, 0.95, 0],
                  [s * 0.13, 0.75, 0],
                ],
                0.013,
                { seg: 8, spannung: 0.2 },
              ),
              st,
            );
          q.nimm(
            dreh(
              [
                [0, 1.0],
                [0.12, 0.86],
                [0.13, 0.86],
              ].reverse() as P2[],
              34,
            ),
            matt('#d5d0c2'),
          )
            .nimm(
              dreh(
                [
                  [0, 0.5],
                  [0.1, 0.52],
                  [0.115, 0.56],
                  [0.115, 0.82],
                  [0, 0.88],
                ],
                34,
              ),
              lack('#c79a3a', 0.35),
            )
            .nimm(
              dreh(
                [
                  [0, 0.04],
                  [0.08, 0.06],
                  [0.115, 0.1],
                  [0.115, 0.42],
                  [0.08, 0.46],
                  [0, 0.48],
                ],
                34,
              ),
              lack('#7fa4c0', 0.35),
            );
          for (let i = 0; i < 3; i++)
            q.nimm(
              stab(
                [0.1 * Math.cos(i * 2.1), 0.08, 0.1 * Math.sin(i * 2.1)],
                [0.1 * Math.cos(i * 2.1), 0.84, 0.1 * Math.sin(i * 2.1)],
                0.008,
                6,
              ),
              rohrs,
            );
        },
        [X, 0.5, 0],
      ),
      strahl = new THREE.Mesh(
        dreh(
          [
            [0.005, -0.62],
            [0.045, -0.3],
            [0.06, 0],
          ],
          24,
        ),
        feuer('#ffb050', 0.8, 0.75),
      );
    strahl.position.set(0, 1.56, 0);
    strahl.userData.unberuecksichtigt = true;
    ra.add(strahl);
    const pf = (f: string, x: number): THREE.Group =>
        teil(
          g,
          (q) =>
            void q
              .nimm(zyl(0.03, 0.03, 1, 16).translate(0, 0.5, 0), lack(f))
              .nimm(zyl(0.085, 0, 0.17, 24).translate(0, 1.08, 0), lack(f)),
          [X + x, 1.35, 0.15],
        ),
      schub = pf('#d9a441', 0.42),
      last = pf('#8fa3ad', 0.62);
    last.rotation.z = Math.PI;
    const text = bildtext(g);
    let flug = 0;
    const setze = (t: number): void => {
      const f = 1 + 0.09 * Math.sin(t * 47) * Math.sin(t * 13);
      strahl.scale.set(1, f, 1);
      brand.scale.set(1, 1, 1);
      kernf.scale.set(f, 1, f);
      ra.position.y = 0.5 + flug + (flug > 0 ? 0.012 * Math.sin(t * 5) : 0.003 * Math.sin(t * 60));
      schub.position.y = last.position.y = 1.35 + flug;
    };
    const stelle = (s: number): void => {
      const gew = 1.32 - 0.62 * s;
      flug = klemme((s - 0.55) / 0.45, 0, 1) ** 1.6 * 0.95;
      schub.scale.set(1, 0.6, 1);
      last.scale.set(1, gew * 0.6, 1);
      text(
        s < 0.5
          ? 'Noch zu schwer: Der Motor brüllt, die Rakete steht'
          : s < 0.6
            ? 'Schub und Gewicht halten sich die Waage'
            : 'Leicht genug: Sie hebt ab',
      );
      setze(1);
    };
    stelle(0.75);
    return {
      gruppe: g,
      blick: [0.1, 0.18, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Treibstoff verbrennen', wert: 0.75, stelle },
      hinweis:
        'Goddards Rakete trug den Motor oben und die Tanks unten. Rechts eine Brennkammer, wie sie später üblich wurde: Der gelbe Treibstoff kühlt zuerst die Wand.',
    };
  },

  fernsehen: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#6f4426', '#43281a'),
      X = 0.6,
      m = messing();
    // Truhe mit gewölbtem Schirm, davor links die Nipkow-Scheibe
    b.nimm(extr(rundeck(2.3, 1.9, 0.12), 0.95, { fase: 0.03 }), hz, [X, 1.12, -0.45]).nimm(
      extr(rundeck(1.72, 1.32, 0.24), 0.07, { loecher: [rundeck(1.56, 1.16, 0.2)], fase: 0.02 }),
      schwarz(),
      [X, 1.3, 0.05],
    );
    for (const s of [-1, 1])
      for (const z of [-0.15, -0.75])
        b.nimm(
          dreh(
            [
              [0.05, 0],
              [0.065, 0.2],
            ],
            20,
          ),
          hz,
          [X + s * 0.95, 0, z],
        );
    for (const x of [-0.62, 0.62])
      b.nimm(
        dreh(
          [
            [0, 0],
            [0.075, 0],
            [0.08, 0.05],
            [0.06, 0.07],
            [0, 0.07],
          ],
          28,
        ),
        m,
        [X + x, 0.42, 0.03],
        [90, 0, 0],
      );
    b.nimm(
      extr(rundeck(0.85, 0.22, 0.04), 0.02),
      stoff('gewebe', { farbe: '#b59c6c', farbe2: '#8f7850', skala: 6 }),
      [X, 0.42, 0.035],
    );
    b.nimm(kasten(0.9, 0.07, 0.55, 0.015), hz, [-1.35, 0.035, 0.35])
      .nimm(stab([-1.35, 0.05, 0.2], [-1.35, 0.88, 0.2], 0.035, 12), guss())
      .nimm(zyl(0.1, 0.1, 0.24, 26), guss('#3f4a4f'), [-1.35, 0.88, 0.14], [90, 0, 0]);
    // Lampe und Bildfenster hinter der Scheibe
    b.nimm(kasten(0.2, 0.2, 0.22, 0.02), schwarz(), [-1.35, 1.42, 0.1]).nimm(
      stab([-1.35, 0.95, 0.08], [-1.35, 1.34, 0.08], 0.02, 8),
      guss(),
    );
    g.add(b.fertig());
    const NL = 30,
      scheibe = teil(
        g,
        (q) => {
          q.nimm(
            extr(kreis(0.72, 90), 0.014, {
              loecher: Array.from({ length: NL }, (_, i) => {
                const a = (i / NL) * 6.2832,
                  r = 0.63 - i * 0.0072;
                return kreis(0.011, 10, r * Math.cos(a), r * Math.sin(a));
              }),
            }),
            schwarz(),
          ).nimm(zyl(0.05, 0.05, 0.05, 20), m, [0, 0, 0.01], [90, 0, 0]);
        },
        [-1.35, 0.88, 0.33],
      ),
      fenster = new THREE.Mesh(
        new THREE.PlaneGeometry(0.18, 0.26),
        new THREE.MeshStandardMaterial({ color: '#40200c', emissive: '#ff9a4a', emissiveIntensity: 0.9 }),
      );
    fenster.position.set(-1.35, 1.42, 0.22);
    g.add(fenster);
    // Aufnahme: ein Porträt, das in Zeilen zerlegt wird
    const W = 256,
      HB = 192,
      quelle = document.createElement('canvas'),
      klein = document.createElement('canvas'),
      qc = quelle.getContext('2d')!,
      kc = klein.getContext('2d')!;
    quelle.width = W;
    quelle.height = HB;
    const el = (f: string, x: number, y: number, a: number, h: number, w = 0): void => {
        qc.fillStyle = f;
        qc.beginPath();
        qc.ellipse(x, y, a, h, w, 0, 7);
        qc.fill();
      },
      v = qc.createLinearGradient(0, 0, W, 0);
    v.addColorStop(0, '#2c3a40');
    v.addColorStop(1, '#6f8288');
    qc.fillStyle = v;
    qc.fillRect(0, 0, W, HB);
    el('#c9d2d2', 128, 214, 84, 58);
    el('#10171a', 128, 92, 47, 58);
    el('#10171a', 128, 132, 50, 34);
    qc.fillStyle = '#aab6b6';
    qc.fillRect(113, 130, 30, 34);
    el('#dfe6e4', 128, 98, 33, 43);
    el('#10171a', 122, 58, 38, 18, -0.16);
    for (const s of [-1, 1]) {
      el('#f6faf8', 128 + s * 13, 92, 7, 3.6);
      el('#10171a', 128 + s * 13, 92, 3.1, 3.6);
      el('#1c2629', 128 + s * 13, 83, 8.5, 1.8, s * 0.12);
      el('#c4cecc', 128 + s * 19, 108, 7, 5);
    }
    el('#a9b5b4', 128, 105, 3.2, 7);
    el('#7c4a48', 128, 121, 9.5, 3.2);
    el('#e9efee', 128, 164, 15, 7);
    const bild = schirm(1.56, 1.16, 700, { grund: '#0b1112', rau: 0.25, leuchtet: 0.8 });
    bild.mesh.geometry.dispose();
    bild.mesh.geometry = bildnetz(
      (u, w) => {
        const x = u * 2 - 1,
          y = w * 2 - 1;
        return [x * 0.78, y * 0.58, 0.075 * (1 - 0.6 * x * x - 0.5 * y * y)];
      },
      24,
      20,
    );
    bild.mesh.position.set(X, 1.3, 0.02);
    g.add(bild.mesh);
    const text = bildtext(g);
    let n = 30,
      uhr = -1;
    const zeichne = (t: number): void => {
      if (Math.abs(t - uhr) < 0.045) return;
      uhr = t;
      const f = (t * 0.3) % 1;
      klein.width = Math.max(24, Math.round(n * 1.33));
      klein.height = n;
      kc.imageSmoothingEnabled = true;
      kc.imageSmoothingQuality = 'high';
      kc.drawImage(quelle, 0, 0, klein.width, n);
      bild.male((c, B, H) => {
        c.fillStyle = '#06090a';
        c.fillRect(0, 0, B, H);
        c.imageSmoothingEnabled = true;
        const z = H / n;
        for (let i = 0; i < n; i++)
          c.drawImage(klein, 0, i, klein.width, 1, 0, i * z, B, n > 200 ? z + 0.6 : z * 0.82);
        // Nachleuchten: Je länger der Strahl fort ist, desto dunkler
        const y = f * H,
          d = c.createLinearGradient(0, y - H, 0, y);
        d.addColorStop(0, 'rgba(6,9,10,.72)');
        d.addColorStop(1, 'rgba(6,9,10,0)');
        c.fillStyle = d;
        c.fillRect(0, y - H, B, H);
        c.save();
        c.translate(0, H);
        c.fillRect(0, y - H, B, H);
        c.restore();
        c.fillStyle = 'rgba(236,250,246,.9)';
        c.fillRect(0, Math.floor(y / z) * z, B * ((f * n) % 1 || 1), Math.max(2, z * 0.82));
      });
    };
    const ZL = [30, 60, 90, 180, 240, 405, 625],
      JAHR = [
        'Bairds Bild von 1926',
        'Schemen',
        'ein Gesicht',
        'Berlin 1936',
        'schon fein',
        'London 1936',
        'Europa bis ins Digitalzeitalter',
      ];
    const stelle = (s: number): void => {
      const i = Math.round(s * 6);
      n = ZL[i]!;
      uhr = -1;
      text(`${n} Zeilen: ${JAHR[i]!}`);
      zeichne(2.1);
    };
    stelle(0.34);
    return {
      gruppe: g,
      blick: [-0.16, 0.2, 1],
      laeuft: true,
      takt: (_d, t) => {
        scheibe.rotation.z = -t * 3.2;
        zeichne(t);
        return true;
      },
      regler: { name: 'Mehr Zeilen', wert: 0.34, stelle },
      hinweis:
        'Der Strahl ist rund achtzigmal verlangsamt. Links eine Lochscheibe nach Paul Nipkow, wie John Logie Baird sie 1926 benutzte: Jedes der dreißig Löcher zieht eine Zeile.',
    };
  },

  penicillin: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      X = -1.2,
      R = 0.92,
      z = zufall(7);
    // Links die Schale mit Staphylokokken und Schimmel, rechts ein Bakterium, zehntausendfach größer
    b.nimm(
      dreh(
        [
          [R, -0.09],
          [R + 0.05, -0.09],
          [R + 0.05, 0.13],
          [R, 0.13],
          [R, -0.06],
          [0, -0.06],
          [0, -0.09],
        ].reverse() as P2[],
        80,
      ),
      klar('#dfeaea', 0.3),
      [X, 1.02, 0],
      [62, 0, 0],
    ).nimm(
      extr(
        [
          [-0.5, 0],
          [0.5, 0],
          [0.42, 0.12],
          [-0.42, 0.12],
        ],
        0.7,
        { fase: 0.01 },
      ),
      guss('#3a3f43'),
      [X, 0, -0.1],
    );
    for (const s of [-1, 1])
      b.nimm(stab([X + s * 0.34, 0.1, 0.12], [X + s * 0.34, 0.34, 0.34], 0.022, 10), stahl()).nimm(
        stab([X + s * 0.34, 0.1, -0.3], [X + s * 0.34, 1.3, -0.32], 0.022, 10),
        stahl(),
      );
    g.add(b.fertig());
    const bild = schirm(2 * R, 2 * R, 720, { grund: '#d3ac60', rau: 0.35, durchsichtig: true }),
      halter = new THREE.Group(),
      kol = Array.from(
        { length: 330 },
        () => [z() * 6.283, Math.sqrt(z()) * 0.465, 0.0045 + z() * 0.0062] as const,
      ),
      spor = Array.from({ length: 340 }, () => [z() * 6.283, Math.sqrt(z()), z()] as const);
    halter.position.set(X, 1.02, 0);
    halter.rotation.x = -28 * GRAD;
    bild.mesh.position.z = -0.045;
    halter.add(bild.mesh);
    g.add(halter);
    // Zellwand als Netz aus Ketten und Brücken auf einer Kapsel
    const XB = 1.12,
      YB = 1.02,
      LB = 0.58,
      RB = 0.46,
      NU = 26,
      NV = 15,
      netz = new Faeden(NU * NV + NU * (NV + 1), 0.0105, matt('#d8c9a0', 0.55)),
      innen = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({
          color: '#6f9a86',
          roughness: 0.35,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
      brocken = new Schwarm(g, 90, 0.035, matt('#cfe0c8', 0.5), [XB, YB, 0]),
      bl = Array.from({ length: 90 }, () => [z() * 2 - 1, z() * 6.283, Math.sqrt(z()), z()] as const),
      enzym = new Schwarm(g, 60, 0.032, lack('#c4632f', 0.35), [XB, YB, 0]),
      kraus = Array.from({ length: NU * (NV + 1) }, () => z());
    innen.castShadow = true;
    g.add(netz.netz, innen);
    const dna = new THREE.Mesh(
      rohr(
        Array.from({ length: 60 }, (_, i): V3 => {
          const a = i * 0.9;
          return [
            XB - 0.42 + (i / 59) * 0.84,
            YB + 0.16 * Math.sin(a) + 0.06 * Math.sin(i * 0.37),
            0.16 * Math.cos(a * 1.1),
          ];
        }),
        0.014,
        { stuecke: 260 },
      ),
      lack('#4a78a8', 0.35),
    );
    g.add(dna);
    const ort = (u: number, w: number, f: number): V3 => {
      const l = LB + RB,
        x = -Math.cos(u * Math.PI) * l * f,
        k = Math.abs(x) - LB * f,
        r = k > 0 ? Math.sqrt(Math.max(0, (RB * f) ** 2 - k * k)) : RB * f;
      return [XB + x, YB + r * Math.sin(w), r * Math.cos(w)];
    };
    const text = bildtext(g);
    let dosis = 0;
    const setze = (t: number): void => {
      const platzt = weich((dosis - 0.72) / 0.28),
        blaeh = 1 + 0.16 * weich((dosis - 0.25) / 0.5) * (1 - platzt) + 0.012 * Math.sin(t * 2);
      let k = 0;
      const beule = (u: number, w: number): number =>
        blaeh +
        0.34 *
          weich((dosis - 0.35) / 0.4) *
          (1 - platzt) *
          Math.exp(-(((u - 0.62) / 0.13) ** 2) - ((w - 0.75) / 0.6) ** 2);
      for (let j = 0; j <= NV; j++)
        for (let i = 0; i < NU; i++) {
          const u = 0.03 + (0.94 * j) / NV,
            w = (i / NU) * 6.2832,
            a = ort(u, w, beule(u, w)),
            fehlt = kraus[j * NU + i]! < dosis * 1.05 - 0.12;
          // Querketten bleiben, die Brücken dazwischen fehlen; beim Platzen reißt auch das Netz auf
          const loch =
            platzt > 0 &&
            Math.hypot((u - 0.62) / 0.2, (((w - 0.75 + 9.42) % 6.2832) - 3.1416) / 0.9) < platzt * 1.4;
          const w2 = ((i + 1) / NU) * 6.2832,
            c = ort(u, w2, beule(u, w2));
          netz.setze(k++, a, loch ? a : c);
          if (j < NV) {
            const u2 = 0.03 + (0.94 * (j + 1)) / NV,
              d = ort(u2, w, beule(u2, w));
            netz.setze(k++, a, fehlt || loch ? a : d);
          }
        }
      bl.forEach(([x, w, r, v], i) => {
        const raus = platzt * weich(platzt * 1.6 - v * 0.6),
          p: V3 = [XB + x * 0.72, YB + r * 0.34 * Math.sin(w + t * 0.2), r * 0.34 * Math.cos(w + t * 0.2)];
        brocken.setze(i, [
          p[0] + raus * (0.3 + v * 0.7),
          p[1] + raus * (0.25 + 0.5 * r) - raus * raus * 0.35 * v,
          p[2] + raus * (0.7 + v * 0.8),
        ]);
      });
      for (let i = 0; i < 60; i++) {
        const [x, w, , v] = bl[i]!,
          da = i / 60 < dosis * 1.1,
          q = (t * 0.12 + v) % 1,
          nah = 1.55 - 0.5 * Math.min(1, q * 1.6),
          p = ort(0.5 + x * 0.46, w, nah * blaeh);
        enzym.setze(i, da ? p : null);
      }
      dna.scale.setScalar(1);
      dna.position.set(platzt * 0.12, platzt * 0.03, platzt * 0.32);
    };
    const stelle = (s: number): void => {
      dosis = s;
      innen.geometry.dispose();
      const f = 0.93 * (1 + 0.16 * weich((s - 0.25) / 0.5) * (1 - weich((s - 0.72) / 0.28)));
      innen.geometry = tuch(1, 1, (u, v) => ort(0.001 + 0.998 * u, v * 6.2832, f), 50, 40);
      (innen.material as THREE.MeshStandardMaterial).opacity = 0.62 - 0.44 * weich((s - 0.75) / 0.25);
      bild.male((c, B) => {
        const hof = 0.1 + 0.2 * s,
          pilz = 0.05 + 0.07 * s,
          mx = B * 0.34,
          my = B * 0.36;
        c.clearRect(0, 0, B, B);
        const v = c.createRadialGradient(B / 2, B / 2, 0, B / 2, B / 2, B * 0.5);
        v.addColorStop(0, '#a8803c');
        v.addColorStop(1, '#8a672c');
        c.fillStyle = v;
        c.beginPath();
        c.arc(B / 2, B / 2, B * 0.498, 0, 7);
        c.fill();
        for (const [a, d, r] of kol) {
          const x = B / 2 + Math.cos(a) * d * B,
            y = B / 2 + Math.sin(a) * d * B,
            q = Math.hypot(x - mx, y - my) / B;
          if (q < hof) continue;
          const rand = q < hof + 0.06;
          c.fillStyle = rand ? 'rgba(250,244,220,.5)' : 'rgba(250,244,220,.95)';
          c.beginPath();
          c.arc(x, y, r * B * (rand ? 0.65 : 1), 0, 7);
          c.fill();
        }
        for (const [a, d, q] of spor) {
          const r = d * pilz * B;
          c.fillStyle =
            d > 0.82 ? 'rgba(238,240,230,.92)' : ['#6d8f7c', '#5b7d70', '#86a58f'][Math.floor(q * 3)]!;
          c.beginPath();
          c.arc(mx + Math.cos(a) * r, my + Math.sin(a) * r, B * (0.006 + q * 0.006), 0, 7);
          c.fill();
        }
      });
      text(
        s < 0.12
          ? 'Ohne Penicillin: Jede neue Kette wird vernetzt, die Wand hält'
          : s < 0.45
            ? 'Penicillin blockiert das Vernetzen: Lücken entstehen'
            : s < 0.78
              ? 'Der Druck von innen wölbt die Wand aus'
              : 'Das Bakterium platzt',
      );
      setze(1);
    };
    stelle(0.62);
    return {
      gruppe: g,
      blick: [0.02, 0.34, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Penicillin zugeben', wert: 0.62, stelle },
      hinweis:
        'Links die Schale: Rund um den Schimmel wächst nichts. Rechts ein Bakterium im Modell, das Netz ist seine Wand. Menschliche Zellen haben keine.',
    };
  },

  nylon: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      hz = holz('#6b4c34', '#432e1e'),
      X = -1.35,
      z = zufall(19),
      m = messing();
    // Becherglas: Wo sich die beiden Flüssigkeiten berühren, entsteht die Haut, die man als Faden abzieht
    b.nimm(
      dreh(
        [
          [0, 0],
          [0.42, 0],
          [0.45, 0.03],
          [0.45, 0.8],
          [0.49, 0.84],
        ],
        60,
      ),
      klar('#e2ecec', 0.2),
      [X, 0.08, 0.1],
    )
      .nimm(zyl(0.43, 0.43, 0.3, 50), stoff('glas', { farbe: '#a9c4cc', deckkraft: 0.55 }), [X, 0.25, 0.1])
      .nimm(zyl(0.43, 0.43, 0.26, 50), stoff('glas', { farbe: '#d8c79a', deckkraft: 0.4 }), [X, 0.535, 0.1])
      .nimm(zyl(0.425, 0.425, 0.012, 50), lack('#f1efe6', 0.4), [X, 0.404, 0.1]);
    b.nimm(kasten(1.3, 0.08, 1.2, 0.02), hz, [X, 0.04, 0.05]);
    for (const s of [-1, 1]) b.nimm(kasten(0.07, 1.75, 0.12, 0.012), hz, [X + s * 0.32, 0.92, -0.5]);
    g.add(b.fertig());
    const spule = teil(
      g,
      (q) => {
        q.nimm(
          zyl(0.17, 0.17, 0.44, 40),
          stoff('gewebe', { farbe: '#f0ede2', farbe2: '#d9d4c4', skala: 8 }),
          [0, 0, 0],
          [0, 0, 90],
        )
          .nimm(stab([-0.42, 0, 0], [0.5, 0, 0], 0.02, 10), m)
          .nimm(stab([0.5, 0, 0], [0.5, 0.22, 0], 0.016, 8), m)
          .nimm(zyl(0.024, 0.024, 0.12, 14), hz, [0.55, 0.22, 0], [0, 0, 90]);
        for (const s of [-1, 1]) q.nimm(zyl(0.24, 0.24, 0.02, 44), hz, [s * 0.23, 0, 0], [0, 0, 90]);
      },
      [X, 1.72, -0.42],
    );
    const faden = new THREE.Mesh(
      rohr(
        [
          [X, 0.41, 0.1],
          [X + 0.01, 0.8, 0.06],
          [X, 1.3, -0.1],
          [X, 1.66, -0.25],
        ],
        (t) => 0.03 - 0.016 * Math.min(1, t * 2.4),
        { seg: 10 },
      ),
      lack('#f1efe6', 0.35),
    );
    faden.castShadow = true;
    g.add(faden);
    // Lupe auf den Faden: wirre Ketten, die sich beim Strecken ausrichten und Brücken bilden
    const XF = 0.85,
      YF = 1.0,
      NK = 13,
      SEG = 26,
      ket = new Faeden(NK * SEG, 0.0145, lack('#c9a25a', 0.4)),
      brue = new Faeden(60, 0.007, matt('#7fa0a8', 0.6)),
      huelle = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 60, 1, true), klar('#eef0e8', 0.12)),
      enden = [0, 1].map(() =>
        teil(g, (q) => void q.nimm(zyl(1, 1, 0.05, 50), stahl(), [0, 0, 0], [0, 0, 90])),
      ),
      los = Array.from({ length: NK }, (_, i) => {
        const a = i === 0 ? 0 : i * 2.399,
          r = i === 0 ? 0 : Math.sqrt(i / NK) * 0.84;
        return { y: r * Math.sin(a), z: r * Math.cos(a), f: Array.from({ length: 6 }, () => z() * 2 - 1) };
      }),
      punkt = new Schwarm(g, 60 * 2, 0.021, lack('#7fa0a8', 0.35), [XF, YF, 0]);
    g.add(ket.netz, brue.netz, huelle);
    const text = bildtext(g),
      stuetze = teil(
        g,
        (q) =>
          void q
            .nimm(kasten(2.7, 0.08, 0.7, 0.02), hz, [XF, 0.04, 0])
            .nimm(
              quader(0.05, 1, 0.05, 'y').translate(0, 0.5, 0),
              hz,
              [XF - 1.24, 0.05, -0.02],
              [0, 0, 0],
              [1, 0.92, 1],
            )
            .nimm(
              quader(0.05, 1, 0.05, 'y').translate(0, 0.5, 0),
              hz,
              [XF + 1.24, 0.05, -0.02],
              [0, 0, 0],
              [1, 0.92, 1],
            ),
      );
    void stuetze;
    const stelle = (s: number): void => {
      const st = 1 + 3 * s,
        L = 0.62 + 0.62 * s,
        RD = 0.56 / Math.sqrt(1 + 1.1 * s),
        wirr = (1 - s) ** 1.3;
      const kette = (i: number, u: number): V3 => {
        const q = los[i]!,
          [a, c, d, e, f, h] = q.f as [number, number, number, number, number, number],
          y = q.y + wirr * (0.55 * Math.sin(u * 7 + a * 6) * c + 0.4 * Math.sin(u * 13 + d * 6) * e),
          zz = q.z + wirr * (0.55 * Math.sin(u * 8 + f * 6) * h + 0.4 * Math.cos(u * 12 + a * 6) * d),
          n = Math.max(1, Math.hypot(y, zz) / 0.93),
          x = (u * 2 - 1) * 0.94 + wirr * 0.24 * Math.sin(u * 15 + e * 6);
        return [XF + klemme(x, -0.95, 0.95) * L, YF + (y / n) * RD, (zz / n) * RD];
      };
      let k = 0;
      for (let i = 0; i < NK; i++)
        for (let j = 0; j < SEG; j++) ket.setze(k++, kette(i, j / SEG), kette(i, (j + 1) / SEG));
      // Wasserstoffbrücken zwischen benachbarten Ketten, sobald sie nebeneinander liegen
      for (let i = 0; i < 60; i++) {
        const a = i % NK,
          c = [...Array(NK).keys()]
            .filter((q) => q !== a)
            .sort(
              (q, w) =>
                Math.hypot(los[q]!.y - los[a]!.y, los[q]!.z - los[a]!.z) -
                Math.hypot(los[w]!.y - los[a]!.y, los[w]!.z - los[a]!.z),
            )[i % 2]!,
          u = 0.08 + ((i * 0.618) % 1) * 0.84,
          an = i / 60 < s * 1.05 - 0.12,
          p = kette(a, u),
          q = kette(c, u);
        brue.setze(i, p, an ? q : p);
        punkt.setze(i * 2, an ? p : null);
        punkt.setze(i * 2 + 1, an ? q : null);
      }
      huelle.rotation.z = Math.PI / 2;
      huelle.position.set(XF, YF, 0);
      huelle.scale.set(RD * 1.06, L * 2, RD * 1.06);
      enden.forEach((o, i) => {
        o.position.set(XF + (i ? 1 : -1) * L, YF, 0);
        o.scale.set(1, RD * 1.08, RD * 1.08);
      });
      text(
        s < 0.1
          ? 'Frisch aus der Düse: wirre Ketten, der Faden ist weich'
          : s < 0.9
            ? `Auf das ${zahl(st, 1)}-Fache gezogen: Die Ketten richten sich aus`
            : 'Auf das Vierfache gezogen: Die Ketten halten einander fest',
      );
    };
    stelle(0.72);
    return {
      gruppe: g,
      blick: [0.02, 0.26, 1],
      laeuft: true,
      takt: (_d, t) => {
        spule.rotation.x = t * 1.1;
        return true;
      },
      regler: { name: 'Faden strecken', wert: 0.72, stelle },
      hinweis:
        'Links der berühmte Schauversuch: Zwei Flüssigkeiten berühren sich, dazwischen wächst eine Haut. Rechts ein Stück Faden, millionenfach vergrößert, Dicke und Länge gestaucht.',
    };
  },

  radar: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      st = stahl(),
      XA = -1.75;
    // Küste und Meer als Sockel
    b.nimm(kasten(4.8, 0.12, 1.7, 0.03), matt('#2f4a57', 0.5), [0.25, 0.06, -0.55]).nimm(
      unruhe(
        extr(
          [
            [-2.2, 0],
            [-1.35, 0],
            [-1.5, 0.16],
            [-1.95, 0.22],
            [-2.2, 0.2],
          ],
          1.72,
          { fase: 0.03 },
        ),
        0.02,
        4,
        2,
      ),
      stoff('erde', { farbe: '#6f7a4c', farbe2: '#8a8a5c' }),
      [0.05, 0.08, -0.55],
    );
    // Antenne auf dem Turm, Sender dahinter
    for (const [x, z] of [
      [-0.16, 0.16],
      [0.16, 0.16],
      [-0.16, -0.16],
      [0.16, -0.16],
    ] as const)
      b.nimm(stab([XA + x, 0.24, -0.55 + z], [XA + x * 0.5, 1.18, -0.55 + z * 0.5], 0.018, 8), st);
    for (const y of [0.5, 0.8])
      for (const [x, z] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ] as const) {
        const k = 0.16 * (1 - ((y - 0.24) / 0.94) * 0.5);
        b.nimm(
          stab(
            [XA + (x || -1) * k, y, -0.55 + (z || -1) * k],
            [XA + (x || 1) * k, y, -0.55 + (z || 1) * k],
            0.011,
            6,
          ),
          st,
        );
      }
    b.nimm(kasten(0.3, 0.06, 0.3, 0.01), guss(), [XA, 1.2, -0.55])
      .nimm(
        verforme(extr(rundeck(1.0, 0.56, 0.1), 0.02), (v) => {
          v.z += 0.42 * (v.x * v.x + v.y * v.y);
        }),
        stoff('raster', {
          farbe: '#b9bec0',
          farbe2: '#a9aeb0',
          farbe3: '#4a5054',
          p: [0.05, 0.05, 0.012, 0],
        }),
        [XA + 0.02, 1.52, -0.55],
        [0, 90, 0],
      )
      .nimm(stab([XA + 0.02, 1.52, -0.55], [XA + 0.32, 1.52, -0.55], 0.014, 8), st)
      .nimm(kasten(0.04, 0.12, 0.09, 0.01), messing(), [XA + 0.33, 1.52, -0.55])
      .nimm(stab([XA, 1.22, -0.55], [XA, 1.5, -0.55], 0.03, 10), st);
    // Vorn das Magnetron, aufgeschnitten: Kupferblock mit acht Hohlräumen
    const XM = -1.35,
      schl = (i: number): P2[] => {
        const a = i * 0.7854,
          c = Math.cos(a),
          s = Math.sin(a),
          p: P2[] = [],
          t = 0.022;
        p.push([0.13 * c - t * s, 0.13 * s + t * c]);
        for (let k = 0; k <= 16; k++) {
          const w = a + Math.PI - 0.34 - (k / 16) * (6.2832 - 0.68);
          p.push([0.285 * c + 0.068 * Math.cos(w), 0.285 * s + 0.068 * Math.sin(w)]);
        }
        p.push([0.13 * c + t * s, 0.13 * s - t * c]);
        return p;
      };
    const loch: P2[] = [];
    for (let i = 0; i < 8; i++) {
      const q = schl(i).reverse();
      loch.push(...q);
    }
    b.nimm(extr(kreis(0.44, 80), 0.26, { loecher: [loch] }), kupfer(), [XM, 0.56, 0.72])
      .nimm(zyl(0.062, 0.062, 0.24, 30), matt('#cfc8b4'), [XM, 0.56, 0.72], [90, 0, 0])
      .nimm(
        extr(
          [
            [-0.3, 0],
            [0.3, 0],
            [0.24, 0.16],
            [-0.24, 0.16],
          ],
          0.3,
          { fase: 0.01 },
        ),
        guss('#3a3f43'),
        [XM, 0, 0.72],
      );
    for (const s of [-1, 1])
      b.nimm(stab([XM, 0.56, 0.72 + s * 0.12], [XM, 0.56, 0.72 + s * 0.24], 0.012, 8), messing());
    g.add(b.fertig());
    // Flugzeug, das der Schieber fortbewegt
    const flieger = teil(
      g,
      (q) => {
        const f = lack('#8d958c', 0.5);
        q.nimm(
          rohr(
            [
              [-0.3, 0, 0],
              [0.05, 0.02, 0],
              [0.34, 0, 0],
            ],
            (t) => 0.018 + 0.036 * Math.sin(Math.PI * (0.18 + t * 0.7)),
            { seg: 14 },
          ),
          f,
        )
          .nimm(
            extr(
              [
                [-0.05, -0.5],
                [0.05, -0.52],
                [0.1, 0],
                [0.05, 0.52],
                [-0.05, 0.5],
                [-0.09, 0],
              ],
              0.018,
              { fase: 0.005 },
            ),
            f,
            [0.06, 0.0, 0],
            [90, 0, 0],
          )
          .nimm(
            extr(
              [
                [-0.04, -0.18],
                [0.03, -0.18],
                [0.05, 0],
                [0.03, 0.18],
                [-0.04, 0.18],
                [-0.05, 0],
              ],
              0.012,
            ),
            f,
            [-0.27, 0.015, 0],
            [90, 0, 0],
          )
          .nimm(
            extr(
              [
                [-0.33, 0],
                [-0.22, 0],
                [-0.28, 0.14],
                [-0.34, 0.14],
              ],
              0.012,
            ),
            f,
          );
        for (const s of [-1, 1]) q.nimm(kugel(0.032, [2.4, 1, 1], 14), f, [0.11, 0, s * 0.19]);
      },
      [1.5, 1.6, -0.55],
    );
    const wellen = [0, 1].map((k) => {
      const o = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(
          ring(1, 0.014, 40, 6, 0.62),
          new THREE.MeshStandardMaterial({
            color: k ? '#8fb6c8' : '#e0a83c',
            transparent: true,
            depthWrite: false,
          }),
        );
        m.rotation.z = -0.31;
        m.userData.i = i;
        m.userData.unberuecksichtigt = true;
        o.add(m);
      }
      g.add(o);
      return o;
    });
    // Sichtgerät
    const X2 = 1.05,
      sg = teil(
        g,
        (q) =>
          void q
            .nimm(
              kasten(1.75, 0.98, 0.42, 0.03),
              stoff('glatt', { farbe: '#3a4244', rau: 0.55 }),
              [0, 0.49, -0.24],
            )
            .nimm(
              extr(rundeck(1.46, 0.68, 0.08), 0.04, { loecher: [rundeck(1.32, 0.54, 0.05)], fase: 0.01 }),
              schwarz(),
              [0, 0.56, -0.02],
            )
            .nimm(zyl(0.035, 0.035, 0.05, 20), schwarz(), [-0.5, 0.12, -0.02], [90, 0, 0])
            .nimm(zyl(0.035, 0.035, 0.05, 20), schwarz(), [-0.35, 0.12, -0.02], [90, 0, 0]),
        [X2, 0, 0.98],
      ),
      schirmA = schirm(1.34, 0.56, 520, { grund: '#06120c', rau: 0.3, leuchtet: 0.85 });
    schirmA.mesh.position.set(0, 0.56, -0.018);
    sg.add(schirmA.mesh);
    const text = bildtext(g),
      z = zufall(5),
      rausch = Array.from({ length: 160 }, () => z());
    let km = 90,
      uhr = -1;
    const XS = XA + 0.34,
      XF = (d: number): number => XS + 0.55 + (d / 150) * 2.75,
      P = 3.0,
      setze = (t: number): void => {
        const xf = XF(km),
          weg = xf - XS,
          v = (2 * (XF(150) - XS)) / (P * 0.92),
          s = ((t + 0.55) % P) * v,
          hin = s < weg,
          zur = s >= weg && s < 2 * weg;
        flieger.position.x = xf;
        flieger.position.y = 1.58 + 0.02 * Math.sin(t);
        wellen.forEach((o, k) => {
          o.visible = k ? zur : hin;
          const r = k ? s - weg : s;
          o.position.set(k ? xf : XS, 1.52, -0.55);
          o.rotation.y = k ? Math.PI : 0;
          o.children.forEach((c) => {
            const q = Math.max(0.02, r - (c.userData.i as number) * 0.07);
            c.scale.setScalar(q);
            ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity =
              (k ? 0.75 : 0.95) * (1 - 0.18 * q);
          });
        });
        if (Math.abs(t - uhr) < 0.04) return;
        uhr = t;
        schirmA.male((c, B, H) => {
          const X = (d: number): number => B * (0.06 + (0.88 * d) / 160),
            y0 = H * 0.7,
            jetzt = (s / v / (P * 0.92)) * 150;
          c.fillStyle = '#06120c';
          c.fillRect(0, 0, B, H);
          c.strokeStyle = 'rgba(120,200,150,.22)';
          c.lineWidth = 2;
          c.fillStyle = 'rgba(160,225,185,.85)';
          schrift(c, H * 0.12, 500);
          c.textAlign = 'center';
          for (const d of [0, 50, 100, 150]) {
            c.beginPath();
            c.moveTo(X(d), H * 0.12);
            c.lineTo(X(d), y0);
            c.stroke();
            c.fillText(d === 150 ? '150 km' : String(d), X(d), H * 0.9);
          }
          c.strokeStyle = '#9ff0bc';
          c.lineWidth = H * 0.014;
          c.beginPath();
          for (let i = 0; i <= 320; i++) {
            const d = (i / 320) * 160,
              sen = Math.exp(-(((d - 2) / 1.6) ** 2)),
              echo = Math.exp(-(((d - km) / 2.2) ** 2)) * (jetzt >= km || t % P < 0.4 ? 1 : 0.35);
            c.lineTo(
              X(d),
              y0 -
                H * (0.5 * sen + 0.36 * echo * (1.15 - km / 260)) -
                H * 0.02 * (rausch[(i + Math.floor(t * 12) * 7) % 160]! - 0.5),
            );
          }
          c.stroke();
          if (jetzt < 160) {
            c.fillStyle = '#e6fff0';
            c.beginPath();
            c.arc(X(jetzt), y0, H * 0.025, 0, 7);
            c.fill();
          }
        });
      };
    const stelle = (s: number): void => {
      km = 15 + Math.round(s * 27) * 5;
      uhr = -1;
      text(`${km} Kilometer: Das Echo kommt nach ${zahl((2 * km) / 299.792, 2)} Tausendstelsekunden`);
      setze(2.95);
    };
    stelle(0.75);
    return {
      gruppe: g,
      blick: [0.06, 0.32, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Flugzeug entfernen', wert: 0.75, stelle },
      hinweis:
        'Der Impuls ist rund dreitausendfach verlangsamt. Vorn links ein Magnetron: In den Hohlräumen des Kupferblocks entstehen die kurzen Wellen.',
    };
  },

  strahltriebwerk: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      Y = 1.35,
      st = stahl(),
      alt = stoff('metall', {
        farbe: '#c0a277',
        farbe2: '#9a7a50',
        p: [0.2, 0, 0, 0],
        rau: 0.4,
        metall: 0.6,
      });
    // Achse in x, Luft strömt von links nach rechts. Kernmantel hinten halb, davor alles offen
    const mantel = (p: P2[], q: Bau, m: THREE.Material): void =>
        void q.nimm(dreh(p, 70, HALB), m, [0, 0, 0], [0, 0, -90]),
      rk = 0.36;
    const kern: P2[] = [
      [rk, -0.95],
      [0.33, -0.5],
      [0.24, -0.02],
      [0.3, 0.12],
      [0.34, 0.3],
      [0.3, 0.55],
      [0.32, 0.72],
      [0.36, 1.0],
      [0.27, 1.38],
    ];
    const G = teil(
      g,
      (q) => {
        mantel(
          [...kern.map(([r, x]): P2 => [r + 0.03, x]), ...kern.slice().reverse()],
          q,
          stoff('metall', {
            farbe: '#a9b0b3',
            farbe2: '#8b9295',
            p: [0.3, 0, 0, 0],
            rau: 0.4,
            metall: 0.55,
            doppelseitig: true,
          }),
        );
        q.nimm(
          extr(
            [
              ...kern.map(([r, x]): P2 => [x, r + 0.03]),
              ...kern
                .slice()
                .reverse()
                .map(([r, x]): P2 => [x, r]),
            ],
            0.012,
          ),
          lack('#8d3b2c', 0.6),
        ).nimm(
          extr(
            [
              ...kern.map(([r, x]): P2 => [x, -r]),
              ...kern
                .slice()
                .reverse()
                .map(([r, x]): P2 => [x, -r - 0.03]),
            ],
            0.012,
          ),
          lack('#8d3b2c', 0.6),
        );
        for (let i = 0; i < 10; i++) {
          const a = Math.PI + ((i + 0.5) / 10) * Math.PI;
          q.nimm(
            zyl(0.05, 0.035, 0.24, 14),
            alt,
            [0.24, 0.25 * Math.cos(a - Math.PI / 2), -Math.abs(0.25 * Math.sin(a - Math.PI / 2))],
            [0, 0, -90],
          );
        }
      },
      [0, Y, 0],
    );
    void G;
    // Läufer: Verdichterstufen werden kleiner, Turbinenstufen größer
    const schaufelrad = (
      q: Bau,
      x: number,
      r0: number,
      r1: number,
      n: number,
      w: number,
      m: THREE.Material,
      tief = 0.05,
    ): void => {
      q.nimm(zyl(r0, r0, tief * 1.1, 40), m, [x, 0, 0], [0, 0, 90]);
      rundum(
        n,
        (a) =>
          void q.nimm(
            verforme(kasten(tief, r1 - r0, 0.008, 0.002).translate(0, (r1 + r0) / 2, 0), (v) => {
              const k = w * GRAD * (0.6 + (0.8 * (v.y - r0)) / (r1 - r0)),
                xx = v.x;
              v.x = xx * Math.cos(k) - v.z * Math.sin(k);
              v.z = xx * Math.sin(k) + v.z * Math.cos(k);
            }),
            m,
            [x, 0, 0],
            [a, 0, 0],
          ),
      );
    };
    const laeufer = teil(
      g,
      (q) => {
        q.nimm(stab([-1.3, 0, 0], [1.02, 0, 0], 0.05, 20), st);
        for (let i = 0; i < 8; i++) {
          const u = i / 7,
            r1 = rk - 0.02 - 0.105 * u;
          schaufelrad(q, -0.84 + u * 0.78, 0.11 + 0.055 * u, r1, 20 + i * 2, 38, st, 0.05 - 0.014 * u);
        }
        for (let i = 0; i < 4; i++)
          schaufelrad(q, 0.52 + i * 0.13, 0.17 - i * 0.012, 0.285 + i * 0.016, 26, -44, alt, 0.055);
        q.nimm(
          dreh(
            [
              [0.16, 0],
              [0.1, 0.24],
              [0, 0.42],
            ],
            36,
          ),
          alt,
          [1.0, 0, 0],
          [0, 0, -90],
        );
      },
      [0, Y, 0],
    );
    const geblaese = teil(
      g,
      (q) => {
        q.nimm(
          dreh(
            kurve(
              [
                [0, 0],
                [0.05, 0.02],
                [0.13, 0.14],
                [0.17, 0.3],
              ],
              20,
            ),
            40,
          ),
          schwarz(),
          [-1.58, 0, 0],
          [0, 0, -90],
        );
        rundum(
          20,
          (a) =>
            void q.nimm(
              verforme(kasten(0.2, 0.84, 0.012, 0.004).translate(0, 0.58, 0), (v) => {
                const k = (18 + 42 * ((v.y - 0.16) / 0.84)) * GRAD,
                  xx = v.x * (0.8 + 0.4 * Math.sin(((v.y - 0.16) / 0.84) * 2.6));
                v.x = xx * Math.cos(k) - v.z * Math.sin(k);
                v.z = xx * Math.sin(k) + v.z * Math.cos(k);
              }),
              stoff('glatt', { farbe: '#59646a', rau: 0.3, metall: 0.5 }),
              [-1.24, 0, 0],
              [a, 0, 0],
            ),
        );
      },
      [0, Y, 0],
    );
    const haube = new THREE.Mesh(
        new THREE.BufferGeometry(),
        stoff('glatt', { farbe: '#dfe3e2', rau: 0.3, klarlack: 0.4, doppelseitig: true }),
      ),
      feuer = new THREE.Mesh(
        dreh(
          kurve(
            [
              [0.19, 0.12],
              [0.29, 0.22],
              [0.3, 0.36],
              [0.24, 0.46],
              [0.18, 0.4],
              [0.17, 0.2],
              [0.19, 0.12],
            ],
            40,
          ),
          60,
          HALB,
        ),
        new THREE.MeshStandardMaterial({
          color: '#ff9a3c',
          emissive: '#ff8a2c',
          emissiveIntensity: 0.65,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
      licht = new THREE.PointLight('#ff9a4a', 0.7, 1.4, 2);
    feuer.position.set(0, Y, 0);
    feuer.rotation.z = -Math.PI / 2;
    licht.position.set(0.3, Y, 0.5);
    haube.position.set(0, Y, 0);
    haube.rotation.z = -Math.PI / 2;
    haube.castShadow = true;
    g.add(haube, feuer, licht);
    b.nimm(kasten(1.7, 0.09, 0.9, 0.02), guss('#3a3f43'), [0.05, 0.045, -0.2]).nimm(
      stab([0.05, 0.05, -0.3], [0.05, Y - 0.2, -0.3], 0.05, 14),
      guss(),
    );
    g.add(b.fertig());
    const NL = 170,
      kalt = new Schwarm(g, NL, 0.022, lack('#8fb6c8', 0.4), [0, Y, 0]),
      heiss = new Schwarm(
        g,
        70,
        0.022,
        new THREE.MeshStandardMaterial({ color: '#ff9a4a', emissive: '#ff7a20', emissiveIntensity: 0.4 }),
        [0, Y, 0],
      ),
      z = zufall(23),
      los = Array.from({ length: NL + 70 }, () => [z(), z(), zwischen(z, -1.5, 1.5), z()] as const),
      text = bildtext(g);
    let bv = 5,
      ra = 0.8;
    const setze = (t: number): void => {
      laeufer.rotation.x = -t * 5;
      geblaese.rotation.x = -t * 2.2;
      for (let i = 0; i < NL + 70; i++) {
        const [p, r, w, v] = los[i]!,
          innen = i >= NL,
          u = (t * (innen ? 0.34 + 0.05 * v : 0.24 + 0.04 * v) + p) % 1,
          x = -2.0 + u * 4.1,
          c = Math.sin(w),
          s = Math.cos(w);
        if (innen) {
          const k = kern.findIndex((q) => q[1] > x),
            rr =
              x < -0.95
                ? rk
                : k < 0
                  ? 0.26
                  : k === 0
                    ? rk
                    : kern[k - 1]![0] +
                      ((kern[k]![0] - kern[k - 1]![0]) * (x - kern[k - 1]![1])) /
                        (kern[k]![1] - kern[k - 1]![1]),
            q = rr * (0.62 + 0.32 * r),
            warm = x > 0.22;
          heiss.setze(i - NL, warm ? [x, Y + q * c, q * s] : null);
          if (i - NL < 40) kalt.setze(i - NL, !warm ? [x, Y + q * c, q * s] : null);
          continue;
        }
        if (i < 40) continue;
        const da = bv > 0.2 && (i - 40) / (NL - 40) < 0.2 + bv / 12,
          q = 0.42 + (ra - 0.45) * r;
        kalt.setze(i, da ? [x, Y + Math.max(0.41, q) * c, Math.max(0.41, q) * s] : null);
      }
    };
    const stelle = (s: number): void => {
      bv = Math.round(s * 12);
      ra = bv < 1 ? 0 : 0.36 * Math.sqrt(1 + bv * 0.52);
      geblaese.visible = haube.visible = bv >= 1;
      geblaese.scale.set(1, ra / 0.98, ra / 0.98);
      haube.geometry.dispose();
      const a = ra + 0.03,
        pr: P2[] = kurve(
          [
            [a + 0.02, -1.62],
            [a + 0.1, -1.6],
            [a + 0.13, -1.3],
            [a + 0.1, -0.7],
            [a + 0.02, -0.15],
          ],
          30,
        ),
        inn: P2[] = kurve(
          [
            [a, -0.15],
            [a + 0.03, -0.7],
            [a, -1.3],
            [a - 0.01, -1.55],
            [a + 0.02, -1.62],
          ],
          30,
        );
      haube.geometry = dreh(
        [...inn, ...pr.slice(1)].map(([r, y]): P2 => [Math.max(0.05, r), y]),
        70,
        HALB,
      );
      text(
        bv < 1
          ? 'Nur der heiße Strahl: laut und durstig'
          : `${bv} zu 1 am Kern vorbei: ${bv < 4 ? 'etwas sparsamer' : bv < 8 ? 'Großraumjets um 1970' : 'leise und sparsam wie heute'}`,
      );
      setze(2.95);
    };
    stelle(0.75);
    return {
      gruppe: g,
      blick: [-0.32, 0.2, 1],
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Mehr Luft am Kern vorbeiführen', wert: 0.75, stelle },
      hinweis:
        'Schnitt durch ein Triebwerk. Von links: Gebläse, Verdichter, Brennkammer, Turbine. Die Turbine treibt über die Welle alles an, was davor sitzt.',
    };
  },

  kernspaltung: () => {
    const g = new THREE.Group(),
      b = new Bau(),
      XK = -1.35,
      YK = 1.1,
      NN = 150,
      z = zufall(92),
      X0 = 0.05,
      DX = 0.42,
      GEN = 6;
    b.nimm(kasten(1.5, 0.08, 0.9, 0.02), guss('#3a3f43'), [XK, 0.04, 0]).nimm(
      kasten(2.6, 0.08, 0.9, 0.02),
      guss('#3a3f43'),
      [X0 + DX * 2.5, 0.04, 0],
    );
    for (const s of [-1, 1])
      b.nimm(
        stab([X0 + DX * 2.5 + s * 1.22, 0.05, -0.3], [X0 + DX * 2.5 + s * 1.22, 2.4, -0.3], 0.025, 10),
        stahl(),
      );
    b.nimm(kasten(2.55, 0.05, 0.12, 0.01), stahl(), [X0 + DX * 2.5, 2.4, -0.3]);
    g.add(b.fertig());
    // Links ein Urankern als Tropfen aus Protonen (rot) und Neutronen (grau)
    // Kernteilchen stoßen sich ab, bis sie den Tropfen gleichmäßig füllen
    const p92 = Array.from({ length: NN }, () => {
      const w = z() * 6.283,
        y = z() * 2 - 1,
        r = Math.cbrt(z()) * 0.95,
        q = Math.sqrt(1 - y * y);
      return [r * q * Math.cos(w), r * y, r * q * Math.sin(w)] as V3;
    });
    for (let k = 0; k < 40; k++)
      for (let i = 0; i < NN; i++) {
        const a = p92[i]!;
        for (let j = 0; j < i; j++) {
          const c = p92[j]!,
            dx = a[0] - c[0],
            dy = a[1] - c[1],
            dz = a[2] - c[2],
            d = Math.hypot(dx, dy, dz) || 0.01,
            f = 0.29 - d;
          if (f > 0) {
            const q = (0.3 * f) / d;
            a[0] += dx * q;
            a[1] += dy * q;
            a[2] += dz * q;
            c[0] -= dx * q;
            c[1] -= dy * q;
            c[2] -= dz * q;
          }
        }
        const r = Math.hypot(...a);
        if (r > 1) {
          a[0] /= r;
          a[1] /= r;
          a[2] /= r;
        }
      }
    const prot = new Schwarm(g, NN, 0.074, lack('#a83a2a', 0.35), [XK, YK, 0]),
      neut = new Schwarm(g, NN + 4, 0.074, lack('#9aa3a8', 0.35), [XK, YK, 0]),
      blitz = new THREE.PointLight('#ffe0a0', 0, 2.2, 2),
      RK = 0.46;
    blitz.position.set(XK, YK, 0.5);
    g.add(blitz);
    // Rechts sechs Runden der Kettenreaktion hinter Steuerstäben
    const NK = 90,
      kerne = new Schwarm(g, NK, 0.052, lack('#e0a83c', 0.35), [X0 + DX, 1.2, 0]),
      aus = new Schwarm(g, NK, 0.03, lack('#9aa3a8', 0.4), [X0 + DX, 1.2, 0]),
      wege = new Faeden(NK, 0.007, matt('#8d9aa0', 0.6)),
      flug = new Schwarm(
        g,
        NK,
        0.024,
        new THREE.MeshStandardMaterial({ color: '#f4f6f4', emissive: '#c9d6da', emissiveIntensity: 0.5 }),
        [X0 + DX, 1.2, 0],
      ),
      staebe = teil(
        g,
        (q) => {
          for (let i = 0; i < GEN - 1; i++)
            q.nimm(zyl(0.06, 0.06, 1.8, 22), stoff('glatt', { farbe: '#56646c', rau: 0.35, metall: 0.4 }), [
              X0 + DX * (i + 0.5),
              1.05,
              -0.3,
            ]).nimm(zyl(0.018, 0.018, 0.5, 10), stahl(), [X0 + DX * (i + 0.5), 2.18, -0.3]);
        },
        [0, 0.12, 0],
      );
    g.add(wege.netz);
    const text = bildtext(g);
    let baum: { x: number; y: number; z: number; gen: number; eltern: number }[] = [],
      k = 1;
    const setze = (t: number): void => {
      const u = ((t + 0.95) % 6) / 6,
        an = weich((u - 0.2) / 0.28),
        auf = weich((u - 0.46) / 0.12),
        weg = klemme((u - 0.52) / 0.48, 0, 1),
        wab = u > 0.18 && u < 0.5 ? 0.16 * Math.sin((u - 0.18) * 46) * (u - 0.1) * 2.2 : 0;
      p92.forEach(([x, y, w], i) => {
        const s = x < 0 ? -1 : 1,
          e = 1 + 0.75 * an + wab,
          d = 1 - 0.26 * an - wab * 0.5,
          hals = 1 - 0.55 * an * Math.exp(-((x * 3.2) ** 2));
        const tr: V3 = [x * e, y * d * hals, w * d * hals],
          fr: V3 = [s * (0.98 + weg * 1.05) + (x - s * 0.5) * 1.5, y * 0.79, w * 0.79],
          q = (n: 0 | 1 | 2): number => (tr[n] + (fr[n] - tr[n]) * auf) * RK,
          ort: V3 = [XK + q(0), YK + q(1), q(2)],
          sicht = weg < 0.94 ? 1 : (1 - weg) / 0.06;
        prot.setze(i, i % 5 < 2 ? ort : null, sicht);
        neut.setze(i, i % 5 < 2 ? null : ort, sicht);
      });
      neut.setze(NN, u < 0.2 ? [XK - 1.0 + (u / 0.2) * 0.62, YK, 0.0] : null);
      for (let i = 0; i < 3; i++) {
        const a = [70, -62, 118][i]! * GRAD;
        neut.setze(
          NN + 1 + i,
          auf > 0.4 && weg < 0.94
            ? [XK + Math.cos(a) * weg * 1.3, YK + Math.sin(a) * weg * 1.1, 0.12 + 0.35 * weg]
            : null,
        );
      }
      blitz.intensity = 1.5 * auf * (1 - weg) ** 3;
      const gt = ((t * 0.9 + 3.4) % (GEN + 1.6)) - 0.6;
      baum.forEach((n, i) => {
        const da = gt >= n.gen - 0.02,
          puls = da ? 1 + 0.5 * Math.max(0, 1 - (gt - n.gen) * 2.5) : 0;
        kerne.setze(i, da ? [n.x, n.y, n.z] : null, puls);
        aus.setze(i, da ? null : [n.x, n.y, n.z]);
        const e = n.eltern < 0 ? null : baum[n.eltern]!,
          f = gt - n.gen + 1;
        flug.setze(
          i,
          e && f > 0 && f < 1 ? [e.x + (n.x - e.x) * f, e.y + (n.y - e.y) * f, e.z + (n.z - e.z) * f] : null,
        );
      });
      for (let i = baum.length; i < NK; i++) {
        kerne.setze(i, null);
        aus.setze(i, null);
        flug.setze(i, null);
      }
    };
    const stelle = (s: number): void => {
      k = 0.5 + Math.round(s * 10) / 10;
      staebe.position.y = 0.12 + s * 1.0;
      baum = [];
      let vor = [-1],
        soll = 2;
      for (let q = 0; q < GEN; q++) {
        const n = q === 0 ? 2 : Math.max(0, Math.round((soll *= k))),
          diese: number[] = [];
        for (let i = 0; i < n && baum.length < NK; i++) {
          const e = q === 0 ? -1 : (vor[Math.floor((i * vor.length) / n)] ?? -1);
          if (q > 0 && e < 0) break;
          diese.push(baum.length);
          baum.push({
            x: X0 + q * DX,
            y: 1.28 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * Math.min(2.0, 0.42 + n * 0.115)),
            z: (i % 2) * 0.12,
            gen: q,
            eltern: e,
          });
        }
        vor = diese;
      }
      for (let i = 0; i < NK; i++) {
        const n = baum[i],
          e = n && n.eltern >= 0 ? baum[n.eltern]! : null;
        wege.setze(i, e ? [e.x, e.y, e.z] : [X0 + DX, 1.2, 0], n && e ? [n.x, n.y, n.z] : [X0 + DX, 1.2, 0]);
      }
      text(
        k < 0.95
          ? `Aus zehn Spaltungen folgen ${Math.round(k * 10)}: Die Kette stirbt ab`
          : k < 1.05
            ? 'Aus einer Spaltung folgt genau eine: So läuft ein Reaktor'
            : `Aus zehn Spaltungen folgen ${Math.round(k * 10)}: Die Kette wächst und wächst`,
      );
      setze(2.95);
    };
    stelle(0.8);
    return {
      gruppe: g,
      blick: [0.03, 0.22, 1],
      naehe: 0.9,
      laeuft: true,
      takt: (_d, t) => (setze(t), true),
      regler: { name: 'Steuerstäbe herausziehen', wert: 0.8, stelle },
      hinweis:
        'Links ein Kern aus Uran 235: Ein Neutron bringt ihn zum Schwingen, bis er reißt. Rechts sechs Runden einer Kettenreaktion. Die Stäbe schlucken Neutronen.',
    };
  },
};
export default exponate;
