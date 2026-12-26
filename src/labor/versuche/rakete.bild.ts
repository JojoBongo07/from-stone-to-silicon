import { geoOrthographic, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { TISCH, flaeche, schreib, strich } from '../flaeche.tsx';
import { ERDE, type Flug } from '../modelle/rakete.ts';

type C = CanvasRenderingContext2D;
type P = [number, number];
const GRAD = Math.PI / 180;

/**
 * Die Erde von der Seite: Der Startplatz liegt oben am Rand der Scheibe, geflogen wird nach rechts.
 * Blickrichtung ist die Senkrechte auf Startplatz und Flugrichtung.
 */
export function globus(
  land: GeoPermissibleObjects,
  lon: number,
  lat: number,
  richtung: number,
  px = 1400,
): HTMLCanvasElement {
  const l = lon * GRAD,
    f = lat * GRAD,
    a = richtung * GRAD;
  const p = [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)] as const;
  const ost = [-Math.sin(l), Math.cos(l), 0] as const,
    nord = [-Math.sin(f) * Math.cos(l), -Math.sin(f) * Math.sin(l), Math.cos(f)] as const;
  const d = [0, 1, 2].map((i) => Math.cos(a) * nord[i as 0]! + Math.sin(a) * ost[i as 0]!) as [
    number,
    number,
    number,
  ];
  const v = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]] as const;
  const k = document.createElement('canvas');
  k.width = k.height = px;
  const c = k.getContext('2d')!,
    R = px / 2;
  c.translate(R, R);
  c.beginPath();
  c.arc(0, 0, R, 0, 7);
  c.fillStyle = '#2b3a41';
  c.fill();
  c.clip();
  // Der Nordpol erscheint bei d3 oben; hier gehört er dorthin, wo er vom Startplatz aus liegt
  c.rotate(Math.atan2(d[2], p[2]));
  const proj = geoOrthographic()
    .scale(R)
    .translate([0, 0])
    .rotate([-Math.atan2(v[1], v[0]) / GRAD, -Math.asin(v[2]) / GRAD, 0]);
  c.beginPath();
  geoPath(proj, c)(land);
  c.fillStyle = '#5a6a62';
  c.fill();
  c.setTransform(1, 0, 0, 1, 0, 0);
  // Sonne von links oben, Nacht rechts unten
  const g = c.createRadialGradient(R * 0.62, R * 0.5, R * 0.3, R * 0.75, R * 0.7, R * 1.5);
  g.addColorStop(0, 'rgba(18,22,26,0)');
  g.addColorStop(1, 'rgba(18,22,26,.78)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(R, R, R, 0, 7);
  c.fill();
  return k;
}

/** Ausschnitt der Welt auf dem Tisch: Mitte in Kilometern, Bildpunkte je Kilometer */
export interface Blick {
  x: number;
  y: number;
  k: number;
}
export const ort = (w: number, r: number): P => [r * Math.sin(w), r * Math.cos(w)];
/** Ausschnitt, in den alle Punkte passen */
export function fasse(
  p: P[],
  b: number,
  h: number,
  rand: { l: number; r: number; o: number; u: number },
  kleinst: number,
): Blick {
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (const [x, y] of p) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const B = b - rand.l - rand.r,
    H = h - rand.o - rand.u,
    k = Math.min(B / Math.max(kleinst, x1 - x0), H / Math.max(kleinst, y1 - y0));
  return {
    x: (x0 + x1) / 2 - (rand.l - rand.r) / 2 / k,
    y: Math.max((y0 + y1) / 2, y0 + H / 2 / k) + (rand.o - rand.u) / 2 / k,
    k,
  };
}
export const aufBild =
  (z: Blick, b: number, h: number) =>
  (x: number, y: number): P => [b / 2 + (x - z.x) * z.k, h / 2 - (y - z.y) * z.k];

/** Boden oder Höhenlinie als Linienzug quer durchs Bild */
function kreisbogen(z: Blick, b: number, h: number, r: number): P[] {
  const S = aufBild(z, b, h),
    o: P[] = [],
    von = Math.max(-r, z.x - b / z.k),
    bis = Math.min(r, z.x + b / z.k);
  for (let i = 0; i <= 80; i++) {
    const x = von + ((bis - von) * i) / 80;
    o.push(S(x, Math.sqrt(Math.max(0, r * r - x * x))));
  }
  return o;
}
export function welt(
  c: C,
  b: number,
  h: number,
  z: Blick,
  bild: HTMLCanvasElement | null,
  g: number,
  linie: boolean,
): void {
  const S = aufBild(z, b, h),
    R = ERDE * z.k,
    [mx, my] = S(0, 0);
  if (R < 5200) {
    // Ganze Erde mit Lufthülle
    for (const [d, a] of [
      [100, 0.1],
      [50, 0.16],
      [20, 0.22],
    ] as const) {
      c.beginPath();
      c.arc(mx, my, R + Math.max(d * z.k, d / 22), 0, 7);
      c.fillStyle = `rgba(150,196,206,${a})`;
      c.fill();
    }
    c.beginPath();
    c.arc(mx, my, R, 0, 7);
    c.fillStyle = '#28353b';
    c.fill();
    if (bild) {
      c.globalAlpha = R < 1300 ? 1 : Math.max(0, 1 - (R - 1300) / 3000);
      c.imageSmoothingQuality = 'high';
      c.drawImage(bild, mx - R, my - R, R * 2, R * 2);
      c.globalAlpha = 1;
    }
  } else {
    for (const d of [100, 70, 45, 25, 10]) {
      const o = kreisbogen(z, b, h, ERDE + d);
      flaeche(c, [...o, [b + 9, h + 9], [-9, h + 9]], 'rgba(120,168,180,.085)');
    }
    const u = kreisbogen(z, b, h, ERDE);
    flaeche(c, [...u, [u[u.length - 1]![0], h + 9999], [u[0]![0], h + 9999]], '#2f3a3a');
    strich(c, u, '#6d7b75', 1.5);
  }
  if (linie && z.k * 100 > 46) {
    const o = kreisbogen(z, b, h, ERDE + 100),
      i = o.findIndex(([x]) => x > b * 0.62);
    strich(c, o, TISCH.hell, 1, [3, 6]);
    if (i > 0 && o[i]![1] > 20 && o[i]![1] < h - 10)
      schreib(c, '100 km', Math.min(b - 60, o[i]![0]), o[i]![1] - g * 0.9, { g, farbe: TISCH.leise });
  }
}

const TEIL: Record<number, [number, number][]> = {
  // Länge und Durchmesser je Stufe, von unten nach oben, bezogen auf die Gesamtlänge
  1: [[0.84, 0.13]],
  2: [
    [0.55, 0.13],
    [0.29, 0.095],
  ],
  3: [
    [0.52, 0.13],
    [0.22, 0.095],
    [0.12, 0.075],
  ],
};
/** Die Rakete im Schnitt: Der Füllstand der Tanks ist zu sehen. `w` = Neigung in Bogenmaß */
export function rakete(
  c: C,
  x: number,
  y: number,
  lang: number,
  w: number,
  f: Flug,
  farbe: string,
  t: number,
  fein: boolean,
): void {
  const teile = TEIL[f.stufen.length]!,
    bleibt = teile.slice(f.stufe).reduce((a, [l]) => a + l, 0);
  c.save();
  c.translate(x, y);
  c.rotate(w);
  let u = ((bleibt + 0.16) * lang) / 2;
  const dick = lang * teile[f.stufe]![1];
  if (f.zeit > 0 && f.schub > 0) {
    const l =
        lang *
        (0.34 + 0.05 * Math.sin(t * 47) + 0.03 * Math.sin(t * 91)) *
        (1 + Math.min(0.5, f.hoehe / 160)),
      b = dick * (0.42 + Math.min(0.5, f.hoehe / 200));
    const g = c.createLinearGradient(0, u, 0, u + l);
    g.addColorStop(0, '#fff3d2');
    g.addColorStop(0.3, '#ffbe62');
    g.addColorStop(1, 'rgba(232,110,50,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-dick * 0.3, u);
    c.quadraticCurveTo(-b, u + l * 0.5, 0, u + l);
    c.quadraticCurveTo(b, u + l * 0.5, dick * 0.3, u);
    c.fill();
  }
  teile.slice(f.stufe).forEach(([l, d], i) => {
    const s = f.stufen[f.stufe + i]!,
      L = l * lang,
      D = d * lang,
      rand = fein ? 1.5 : 0.8;
    c.fillStyle = TISCH.leise;
    flaeche(
      c,
      [
        [-D * 0.28, u],
        [D * 0.28, u],
        [D * 0.2, u - L * 0.06],
        [-D * 0.2, u - L * 0.06],
      ],
      TISCH.leise,
    );
    c.fillStyle = fein ? '#11151a' : TISCH.kreide;
    c.strokeStyle = TISCH.kreide;
    c.lineWidth = rand;
    c.beginPath();
    c.rect(-D / 2, u - L, D, L * 0.95);
    c.fill();
    if (fein) {
      const voll = L * 0.95 - 4,
        n = voll * (s.sprit / s.voll);
      c.fillStyle = farbe;
      c.fillRect(-D / 2 + 2, u - L * 0.05 - 2 - n, D - 4, n);
      c.stroke();
    }
    u -= L;
  });
  const D = teile[teile.length - 1]![1] * lang;
  c.beginPath();
  c.moveTo(-D / 2, u);
  c.quadraticCurveTo(-D * 0.42, u - lang * 0.1, 0, u - lang * 0.16);
  c.quadraticCurveTo(D * 0.42, u - lang * 0.1, D / 2, u);
  c.closePath();
  c.fillStyle = TISCH.kreide;
  c.fill();
  c.restore();
}
/** Lagekreis: Rakete in Nahaufnahme, außen der Vorschlag des Lotsen */
export function lagekreis(
  c: C,
  x: number,
  y: number,
  R: number,
  f: Flug,
  farbe: string,
  t: number,
  rat: number | null,
  g: number,
): void {
  c.beginPath();
  c.arc(x, y, R, 0, 7);
  c.fillStyle = 'rgba(17,21,26,.82)';
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = TISCH.hell;
  c.stroke();
  for (let w = 0; w <= 90; w += 15) {
    const [s, k] = [Math.sin(w * GRAD), -Math.cos(w * GRAD)],
      l = w % 45 ? 5 : 9;
    strich(
      c,
      [
        [x + s * R, y + k * R],
        [x + s * (R - l), y + k * (R - l)],
      ],
      TISCH.leise,
      1.5,
    );
  }
  if (rat !== null) {
    const w = rat * GRAD,
      s = Math.sin(w),
      k = -Math.cos(w),
      q = 0.1;
    flaeche(
      c,
      [
        [x + s * (R - 3), y + k * (R - 3)],
        [x + Math.sin(w - q) * (R + 13), y - Math.cos(w - q) * (R + 13)],
        [x + Math.sin(w + q) * (R + 13), y - Math.cos(w + q) * (R + 13)],
      ],
      farbe,
    );
  }
  c.save();
  c.beginPath();
  c.arc(x, y, R - 1, 0, 7);
  c.clip();
  rakete(c, x, y, R * 1.5, f.neigung * GRAD, f, farbe, t, true);
  c.restore();
  schreib(c, 'hinauf', x, y - R - g * (rat !== null && rat < 24 ? 2 : 1), {
    g,
    mitte: true,
    farbe: TISCH.leise,
  });
  schreib(c, 'seitwärts', x + R + (rat !== null && rat > 66 && rat < 112 ? 18 : 7), y, {
    g,
    farbe: TISCH.leise,
  });
}
