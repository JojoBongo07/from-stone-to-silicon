import * as THREE from 'three';
import { Bau, dreh, kugel, rohr, type Geo, type P2, type V3 } from './kit.ts';
import { stoff } from './stoff.ts';

/**
 * Menschen als schlichte Modellfiguren, wie man sie aus Architekturmodellen kennt: Haltung und
 * Größe sind genau, Gesichter bleiben offen. Wir wissen selten, wie jemand aussah.
 *
 * Eine Haltung nennt Hüfte, Oberkörper, Hände und Füße. Ellbogen und Knie ergeben sich.
 */
export interface Haltung {
  huefte: V3;
  /** Schultermitte */
  schulter: V3;
  /** Blickrichtung des Kopfes, Versatz zur Schulter */
  kopf?: V3;
  haende: [V3, V3];
  fuesse: [V3, V3];
  /** Knie zeigen eher nach vorn (1) oder außen (0) */
  knie?: number;
}
export const HALTUNG = {
  stehen: {
    huefte: [0, 0.92, 0],
    schulter: [0, 1.42, 0.01],
    haende: [
      [0.25, 0.84, 0.07],
      [-0.25, 0.84, 0.05],
    ],
    fuesse: [
      [0.11, 0, 0.02],
      [-0.11, 0, -0.03],
    ],
  },
  gehen: {
    huefte: [0, 0.9, 0],
    schulter: [0, 1.4, 0.05],
    haende: [
      [0.23, 0.92, -0.18],
      [-0.23, 0.94, 0.26],
    ],
    fuesse: [
      [0.09, 0, 0.32],
      [-0.09, 0.05, -0.34],
    ],
  },
  tragen: {
    huefte: [0, 0.9, 0],
    schulter: [0, 1.4, 0],
    haende: [
      [0.2, 1.12, 0.34],
      [-0.2, 1.12, 0.34],
    ],
    fuesse: [
      [0.1, 0, 0.16],
      [-0.1, 0, -0.16],
    ],
  },
  schulterlast: {
    huefte: [0, 0.9, 0],
    schulter: [0, 1.38, 0.05],
    haende: [
      [0.22, 1.5, 0.14],
      [-0.24, 0.9, 0.08],
    ],
    fuesse: [
      [0.1, 0, 0.26],
      [-0.1, 0.02, -0.24],
    ],
  },
  zeigen: {
    huefte: [0, 0.92, 0],
    schulter: [0, 1.42, 0],
    haende: [
      [0.42, 1.42, 0.5],
      [-0.26, 0.86, 0.04],
    ],
    fuesse: [
      [0.12, 0, 0.05],
      [-0.12, 0, -0.05],
    ],
  },
  heben: {
    huefte: [0, 0.9, 0],
    schulter: [0, 1.4, 0],
    haende: [
      [0.2, 1.86, 0.16],
      [-0.2, 1.86, 0.16],
    ],
    fuesse: [
      [0.14, 0, 0.05],
      [-0.14, 0, -0.1],
    ],
  },
  schlagen: {
    huefte: [0, 0.88, -0.04],
    schulter: [0, 1.34, 0.1],
    haende: [
      [0.24, 1.76, 0.1],
      [-0.12, 1.02, 0.44],
    ],
    fuesse: [
      [0.16, 0, 0.18],
      [-0.16, 0, -0.2],
    ],
  },
  arbeiten: {
    huefte: [0, 0.9, -0.05],
    schulter: [0, 1.36, 0.1],
    haende: [
      [0.18, 1.02, 0.42],
      [-0.18, 1.02, 0.42],
    ],
    fuesse: [
      [0.12, 0, 0.06],
      [-0.12, 0, -0.1],
    ],
  },
  buecken: {
    huefte: [0, 0.88, -0.16],
    schulter: [0, 1.0, 0.32],
    haende: [
      [0.16, 0.34, 0.52],
      [-0.16, 0.34, 0.5],
    ],
    fuesse: [
      [0.15, 0, 0.04],
      [-0.15, 0, -0.1],
    ],
  },
  hocken: {
    huefte: [0, 0.24, -0.12],
    schulter: [0, 0.72, 0.06],
    haende: [
      [0.16, 0.42, 0.44],
      [-0.14, 0.4, 0.42],
    ],
    fuesse: [
      [0.17, 0, 0.12],
      [-0.17, 0, 0.12],
    ],
    knie: 0.9,
  },
  hockenschlag: {
    huefte: [0, 0.24, -0.12],
    schulter: [0, 0.72, 0.06],
    haende: [
      [0.2, 0.82, 0.36],
      [-0.12, 0.34, 0.42],
    ],
    fuesse: [
      [0.17, 0, 0.12],
      [-0.17, 0, 0.12],
    ],
    knie: 0.9,
  },
  sitzen: {
    huefte: [0, 0.12, -0.1],
    schulter: [0, 0.6, -0.04],
    haende: [
      [0.22, 0.34, 0.3],
      [-0.2, 0.32, 0.32],
    ],
    fuesse: [
      [0.24, 0, 0.42],
      [-0.24, 0, 0.42],
    ],
    knie: 0.6,
  },
  schneidersitz: {
    huefte: [0, 0.12, -0.08],
    schulter: [0, 0.6, -0.02],
    haende: [
      [0.16, 0.3, 0.26],
      [-0.16, 0.3, 0.26],
    ],
    fuesse: [
      [-0.14, 0.05, 0.24],
      [0.14, 0.05, 0.2],
    ],
    knie: 0,
  },
  hochsitz: {
    huefte: [0, 0.48, 0],
    schulter: [0, 0.98, 0.03],
    haende: [
      [0.18, 0.74, 0.38],
      [-0.18, 0.74, 0.38],
    ],
    fuesse: [
      [0.13, 0, 0.42],
      [-0.13, 0, 0.42],
    ],
    knie: 1,
  },
  knien: {
    huefte: [0, 0.42, -0.1],
    schulter: [0, 0.9, 0.04],
    haende: [
      [0.16, 0.42, 0.42],
      [-0.16, 0.42, 0.42],
    ],
    fuesse: [
      [0.12, 0.04, -0.4],
      [-0.12, 0.04, -0.4],
    ],
    knie: 1,
  },
} satisfies Record<string, Haltung>;
export type Haltungsname = keyof typeof HALTUNG;

const V = (v: V3): THREE.Vector3 => new THREE.Vector3(...v);
/** Zwischengelenk zweier gleich langer Glieder, geknickt in Richtung `hin` */
function gelenk(a: THREE.Vector3, c: THREE.Vector3, l: number, hin: THREE.Vector3): THREE.Vector3 {
  const m = a.clone().add(c).multiplyScalar(0.5);
  const d = a.distanceTo(c) / 2;
  const h = Math.sqrt(Math.max(0, l * l - d * d));
  const achse = c.clone().sub(a).normalize();
  const q = hin.clone().addScaledVector(achse, -hin.dot(achse));
  if (q.lengthSq() < 1e-6) q.set(0, 0, 1);
  return m.addScaledVector(q.normalize(), h);
}
const glied = (p: THREE.Vector3[], r: (t: number) => number, seg = 9): Geo =>
  rohr(
    p.map((q) => [q.x, q.y, q.z] as V3),
    r,
    { seg, stuecke: 8, zu: false, spannung: 0.3 },
  );

export interface FigurWahl {
  /** Körpergröße in Metern */
  groesse?: number;
  farbe?: string;
  /** „kittel“ ist ein knielanger Mantel über einer Hose. */
  gewand?: 'kurz' | 'lang' | 'schurz' | 'hose' | 'kittel' | null;
  gewandfarbe?: string;
  hosenfarbe?: string;
  /** Ohne Angabe nach Standort verschieden; `null` lässt den Kopf kahl. */
  haar?: 'kurz' | 'lang' | 'knoten' | null;
  haarfarbe?: string;
  /** Ohne Angabe barfuß, zur Hose dunkle Schuhe. */
  schuhe?: string | null;
  haltung?: Haltungsname | Haltung;
  hut?: 'spitz' | 'krempe' | 'tuch' | 'helm' | null;
  hutfarbe?: string;
}

/** Setzt eine Figur in den Bau. Rückgabe: Lage der Hände in Szenenmaßen. */
export function figur(b: Bau, pos: V3, dreh_: number, w: FigurWahl = {}): [V3, V3] {
  const h: Haltung = typeof w.haltung === 'object' ? w.haltung : HALTUNG[w.haltung ?? 'stehen'];
  const s = (w.groesse ?? 1.68) / 1.68;
  const haut = stoff('glatt', { farbe: w.farbe ?? '#7d5a43', rau: 0.8, skala: 1 });
  const tuchstoff = stoff('gewebe', {
    farbe: w.gewandfarbe ?? '#a58d68',
    farbe2: w.gewandfarbe ?? '#a58d68',
    skala: 3,
    relief: 0.3,
  });
  const rot: V3 = [0, dreh_, 0];
  const nimm = (g: Geo, m: THREE.Material): void => void b.nimm(g, m, pos, rot, s);
  const los = Math.abs(Math.sin(pos[0] * 12.9898 + pos[2] * 78.233) * 43758.5453) % 1;
  const bekleidet =
    w.gewand === 'kurz' || w.gewand === 'lang' || w.gewand === 'hose' || w.gewand === 'kittel';
  const beinstoff =
    w.gewand === 'hose'
      ? tuchstoff
      : w.gewand === 'kittel'
        ? stoff('gewebe', {
            farbe: w.hosenfarbe ?? '#3b3a3c',
            farbe2: w.hosenfarbe ?? '#3b3a3c',
            skala: 3,
            relief: 0.3,
          })
        : haut;
  const schuh = w.schuhe === undefined ? (beinstoff === haut ? null : '#2a2320') : w.schuhe;
  const hu = V(h.huefte),
    sch = V(h.schulter);
  const knie = h.knie ?? 1;
  h.fuesse.forEach((f, i) => {
    const seite = i ? -1 : 1;
    const a = hu.clone().add(new THREE.Vector3(0.085 * seite, 0, 0)),
      e = V(f).add(new THREE.Vector3(0, 0.06, 0));
    const k = gelenk(a, e, 0.43, new THREE.Vector3(seite * (1.1 - knie), 0.25, knie));
    nimm(
      glied([a, a.clone().lerp(k, 0.5), k, k.clone().lerp(e, 0.5), e], (t) => 0.082 - 0.044 * t),
      beinstoff,
    );
    const fuss = kugel(schuh ? 0.062 : 0.055, [0.8, 0.62, 1.9], 8);
    fuss.translate(e.x, e.y - 0.026, e.z + 0.06);
    nimm(fuss, schuh ? stoff('glatt', { farbe: schuh, rau: 0.5 }) : haut);
  });
  // Rumpf
  const mitte = hu
    .clone()
    .lerp(sch, 0.5)
    .add(new THREE.Vector3(0, 0, 0.015));
  nimm(
    rohr(
      [
        [hu.x, hu.y - 0.06, hu.z],
        [mitte.x, mitte.y, mitte.z],
        [sch.x, sch.y - 0.02, sch.z],
        [sch.x, sch.y + 0.07, sch.z + 0.005],
      ],
      (t) => 0.128 - 0.02 * Math.sin(t * 5) - 0.068 * Math.max(0, t - 0.7) * 3.3,
      { seg: 12, stuecke: 12, flach: 0.72 },
    ),
    bekleidet ? tuchstoff : haut,
  );
  const ko = sch.clone().add(V(h.kopf ?? [0, 0.235, 0.035]));
  const schaedel = kugel(0.105, [0.86, 1.12, 0.98], 14);
  schaedel.translate(ko.x, ko.y, ko.z);
  nimm(schaedel, haut);
  const nase = kugel(0.02, [0.72, 1.15, 1], 6);
  nase.translate(ko.x, ko.y - 0.012, ko.z + 0.1);
  nimm(nase, haut);
  // Haar: eine Kappe, die das Gesicht frei lässt; unter Tuch und Helm verschwindet sie
  const frisur = w.haar === undefined ? (los < 0.5 ? 'kurz' : los < 0.78 ? 'lang' : 'knoten') : w.haar;
  if (frisur && w.hut !== 'tuch' && w.hut !== 'helm') {
    const hm = stoff('glatt', {
      farbe: w.haarfarbe ?? ['#1b1512', '#2a1e17', '#14100e', '#392819'][Math.floor(los * 97) % 4]!,
      rau: 0.9,
    });
    const kappe = kugel(0.11, [0.9, 1.06, 0.93], 12);
    kappe.translate(ko.x, ko.y + 0.022, ko.z - 0.021);
    nimm(kappe, hm);
    if (frisur === 'lang')
      nimm(
        rohr(
          [
            [ko.x, ko.y + 0.05, ko.z - 0.05],
            [ko.x, ko.y - 0.06, ko.z - 0.075],
            [ko.x, ko.y - 0.19, ko.z - 0.085],
          ],
          (t) => 0.085 - 0.03 * t,
          { seg: 10, stuecke: 6 },
        ),
        hm,
      );
    if (frisur === 'knoten') {
      const knoten = kugel(0.05, [1, 1, 0.9], 8);
      knoten.translate(ko.x, ko.y + 0.01, ko.z - 0.135);
      nimm(knoten, hm);
    }
  }
  // Arme
  h.haende.forEach((q, i) => {
    const seite = i ? -1 : 1;
    const a = sch.clone().add(new THREE.Vector3(0.165 * seite, -0.02, 0)),
      e = V(q);
    const l = Math.max(0.28, a.distanceTo(e) / 2 + 0.002);
    const el = gelenk(a, e, l, new THREE.Vector3(seite * 0.5, -0.8, -0.6));
    nimm(
      glied(
        [a.clone().add(new THREE.Vector3(-0.05 * seite, 0.012, 0)), a, el, el.clone().lerp(e, 0.5), e],
        (t) => 0.052 - 0.022 * t,
        8,
      ),
      bekleidet ? tuchstoff : haut,
    );
    const hand = kugel(0.042, [0.8, 1.1, 0.9], 8);
    hand.translate(e.x, e.y, e.z);
    nimm(hand, haut);
  });
  // Rock oder Kittel hängt von der Hüfte
  if (w.gewand && w.gewand !== 'hose' && hu.y > 0.4) {
    const lang =
      w.gewand === 'lang' ? 0.8 : w.gewand === 'schurz' ? 0.4 : w.gewand === 'kittel' ? 0.52 : 0.46;
    const saum = 0.135 + 0.15 * lang,
      p: P2[] = [[0.132, 0]];
    for (let i = 0; i <= 5; i++) p.push([0.172 + (saum - 0.172) * (i / 5), -0.05 - (lang - 0.05) * (i / 5)]);
    const rock = dreh(p.reverse(), 18);
    // Der Stoff folgt dem Schritt: So weit die Beine ausgreifen, so weit steht der Saum vor
    const schritt = Math.max(...h.fuesse.map((f) => Math.abs(f[2] - hu.z))) / 0.86,
      orte = rock.getAttribute('position');
    for (let i = 0; i < orte.count; i++)
      orte.setZ(
        i,
        orte.getZ(i) *
          Math.max(0.84, (schritt * -orte.getY(i) + 0.08) / Math.hypot(orte.getX(i), orte.getZ(i), 1e-6)),
      );
    rock.computeVertexNormals();
    rock.translate(hu.x, hu.y + 0.05, hu.z);
    nimm(
      rock,
      stoff('gewebe', {
        farbe: w.gewandfarbe ?? '#a58d68',
        farbe2: w.gewandfarbe ?? '#a58d68',
        skala: 3,
        relief: 0.3,
        doppelseitig: true,
      }),
    );
  }
  if (w.hut) {
    const hf = stoff(w.hut === 'helm' ? 'kunststoff' : 'gewebe', {
      farbe: w.hutfarbe ?? '#b8a073',
      farbe2: w.hutfarbe ?? '#b8a073',
      doppelseitig: true,
    });
    const profil: Record<NonNullable<FigurWahl['hut']>, P2[]> = {
      spitz: [
        [0.27, -0.02],
        [0.14, 0.09],
        [0.01, 0.17],
      ],
      krempe: [
        [0.2, 0],
        [0.11, 0.01],
        [0.1, 0.09],
        [0.01, 0.11],
      ],
      tuch: [
        [0.115, -0.06],
        [0.12, 0.02],
        [0.09, 0.09],
        [0.01, 0.115],
      ],
      helm: [
        [0.13, -0.01],
        [0.125, 0.04],
        [0.085, 0.1],
        [0.01, 0.125],
      ],
    };
    const g = dreh(profil[w.hut], 16);
    g.translate(ko.x, ko.y + 0.045, ko.z);
    nimm(g, hf);
  }
  const c = Math.cos((dreh_ * Math.PI) / 180),
    sn = Math.sin((dreh_ * Math.PI) / 180);
  return h.haende.map((q): V3 => [
    pos[0] + (q[0] * c + q[2] * sn) * s,
    pos[1] + q[1] * s,
    pos[2] + (-q[0] * sn + q[2] * c) * s,
  ]) as [V3, V3];
}
