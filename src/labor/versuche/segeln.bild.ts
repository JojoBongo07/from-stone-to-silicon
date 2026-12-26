/** Eine Bucht von oben: Seekarte mit Uferlinien, Boot mit Kräften in einer Lupe. Orte in Seemeilen, y nach Norden. */
import { klemme } from '../../core/zahlen.ts';
import { zufall } from '../../core/zufall.ts';
import { TISCH, pfeil, scheibe, schreib, strich } from '../flaeche.tsx';
import { WIND, type Boot, type BootId, type Kraefte, type Lage } from '../modelle/segeln.ts';

export type Ort = readonly [number, number];
export const START: Ort = [-0.2, -1.93],
  ZIEL: Ort = [0.2, 1.97];
const HOCH = 4.9,
  G = Math.PI / 180,
  ENDE = 2.3;
/** Uferlinie links (−1) und rechts (+1) auf der Höhe y */
export const ufer = (y: number, s: 1 | -1): number => {
  const a = Math.min(1, Math.abs(y) / ENDE);
  return (
    s *
    Math.max(
      0,
      1.7 * Math.sqrt(1 - a ** 8) +
        (1 - a ** 3) *
          (0.13 * Math.sin(y * 2.1 + s * 1.3) +
            0.07 * Math.sin(y * 5.3 + s * 2.2) +
            0.03 * Math.sin(y * 11 + s)),
    )
  );
};
export const imWasser = ([x, y]: Ort, rand = 0.05): boolean =>
  Math.abs(y) < ENDE - rand && x > ufer(y, -1) + rand && x < ufer(y, 1) - rand;

export interface Karte {
  px: number;
  x: (o: Ort) => number;
  y: (o: Ort) => number;
}
export const karte = (b: number, h: number): Karte => {
  const px = Math.min(h / HOCH, b / 3.9);
  return { px, x: (o) => b / 2 + o[0] * px, y: (o) => h / 2 - o[1] * px };
};
export const ort = (k: Karte, b: number, h: number, x: number, y: number): Ort => [
  (x - b / 2) / k.px,
  (h / 2 - y) / k.px,
];

const HOLZ = '#8b6a49',
  DECK = '#b08d66',
  TUCH = '#f0eadb',
  FUGE = '#5f452e';
/** Boot von oben, Bug nach -y, Länge 1 */
function rumpf(c: CanvasRenderingContext2D, id: BootId): void {
  const form = (w: number, bug: number, heck: number, farbe: string, m = 1): void => {
    c.beginPath();
    c.moveTo(-bug * m, -0.5 * m);
    c.bezierCurveTo(-w * 1.05 * m, -0.3 * m, -w * 1.12 * m, 0.08 * m, -w * m, 0.24 * m);
    c.quadraticCurveTo(-w * 0.8 * m, 0.42 * m, -heck * m, 0.5 * m);
    c.lineTo(heck * m, 0.5 * m);
    c.quadraticCurveTo(w * 0.8 * m, 0.42 * m, w * m, 0.24 * m);
    c.bezierCurveTo(w * 1.12 * m, 0.08 * m, w * 1.05 * m, -0.3 * m, bug * m, -0.5 * m);
    c.closePath();
    c.fillStyle = farbe;
    c.fill();
  };
  const linie = (x0: number, y0: number, x1: number, y1: number, farbe: string, dick: number): void => {
    c.strokeStyle = farbe;
    c.lineWidth = dick;
    c.setLineDash([]);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  };
  if (id === 'kanu') {
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * 0.14, 0);
      form(0.042, 0.004, 0.004, HOLZ);
      form(0.042, 0.004, 0.004, '#5b4330', 0.8);
      c.restore();
    }
    for (const y of [-0.24, -0.1, 0.04, 0.18, 0.3]) linie(-0.18, y, 0.18, y, FUGE, 0.016);
    c.fillStyle = DECK;
    c.fillRect(-0.105, -0.14, 0.21, 0.36);
    for (let i = 1; i < 6; i++) linie(-0.105 + i * 0.035, -0.14, -0.105 + i * 0.035, 0.22, FUGE, 0.004);
    return;
  }
  if (id === 'yacht') {
    form(0.15, 0.002, 0.1, '#dfe4e1');
    form(0.15, 0.002, 0.1, '#c3cbc8', 0.86);
    c.fillStyle = '#7d8a88';
    c.fillRect(-0.055, 0.2, 0.11, 0.2);
    c.fillRect(-0.05, -0.12, 0.1, 0.2);
    return;
  }
  const [w, bug, heck] =
    id === 'fluss' ? [0.115, 0.05, 0.05] : id === 'latein' ? [0.14, 0.002, 0.07] : [0.165, 0.004, 0.012];
  form(w!, bug!, heck!, HOLZ);
  form(w!, bug!, heck!, DECK, 0.86);
  c.save();
  c.beginPath();
  c.rect(-w!, -0.4, 2 * w!, 0.8);
  c.clip();
  for (let i = -3; i <= 3; i++) linie((i * w!) / 3.6, -0.36, (i * w!) / 3.6, 0.36, FUGE, 0.004);
  c.restore();
  linie(-w! * 0.8, 0.27, w! * 0.8, 0.27, FUGE, 0.02);
}
/** Segel als Sichel von oben. Gibt den Punkt zurück, an dem die Kraft angreift */
function segel(
  c: CanvasRenderingContext2D,
  boot: Boot,
  lee: number,
  stellung: number,
  anstellung: number,
  t: number,
): [number, number] {
  const [mast, lang, vorn] = {
    rah: [-0.03, 0.5, 0.5],
    latein: [-0.1, 0.66, 0.36],
    krebs: [-0.1, 0.62, 0.42],
    hoch: [-0.1, 0.46, 0],
  }[boot.segel] as [number, number, number];
  const d: [number, number] = [Math.sin(stellung * G) * lee, Math.cos(stellung * G)],
    n: [number, number] = [Math.cos(stellung * G) * lee, -Math.sin(stellung * G)];
  const zeichne = (x0: number, y0: number, l: number, bauch: number): void => {
    const voll = klemme(anstellung / 12, 0, 1),
      P = (s: number, tief: number): [number, number] => [
        x0 + d[0] * l * s + n[0] * tief,
        y0 + d[1] * l * s + n[1] * tief,
      ];
    const kante: [number, number][] = Array.from({ length: 15 }, (_, i) => {
      const s = i / 14,
        rund = Math.sin(Math.PI * s ** 0.8);
      return P(s, l * (bauch * voll * rund + (1 - voll) * 0.055 * Math.sin(s * 11 - t * 17) * s));
    });
    c.beginPath();
    kante.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (boot.segel !== 'hoch') c.lineTo(...P(1, -0.012));
    c.lineTo(...P(0, -0.012));
    c.closePath();
    c.fillStyle = TUCH;
    c.fill();
    c.strokeStyle = '#fbf8f0';
    c.lineWidth = 0.02;
    c.lineJoin = 'round';
    c.setLineDash([]);
    c.stroke();
    if (boot.segel !== 'hoch') {
      c.strokeStyle = '#6a4d33';
      c.lineWidth = 0.022;
      c.beginPath();
      c.moveTo(...P(-0.03, -0.014));
      c.lineTo(...P(1.03, -0.014));
      c.stroke();
    }
  };
  const x0 = -d[0] * lang * vorn,
    y0 = mast - d[1] * lang * vorn;
  if (boot.segel === 'hoch') zeichne(0, -0.47, 0.36, 0.14);
  zeichne(x0, y0, lang, boot.segel === 'krebs' ? 0.2 : 0.16);
  c.fillStyle = '#4b3524';
  c.beginPath();
  c.arc(0, mast, 0.024, 0, 7);
  c.fill();
  return [x0 + d[0] * lang * 0.45 + n[0] * 0.05, y0 + d[1] * lang * 0.45 + n[1] * 0.05];
}

export interface Bild {
  id: BootId;
  boot: Boot;
  ort: Ort;
  kurs: number;
  lage: Lage;
  kraft: Kraefte;
  spur: readonly Ort[];
  alte: readonly (readonly Ort[])[];
  /** Kurs, den die Hand gerade zeigt */
  ziel: Ort | null;
  land: boolean;
}
const fahnen = (() => {
  const z = zufall(5);
  return Array.from({ length: 64 }, () => [z() * 2 - 1, z(), 0.6 + z() * 0.8, z()] as const);
})();

export function zeichne(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  t: number,
  l: Bild,
  farbe: string,
): void {
  const k = karte(b, h),
    eng = b < 560,
    P = (o: Ort): [number, number] => [k.x(o), k.y(o)];
  c.fillStyle = '#39413f';
  c.fillRect(0, 0, b, h);
  const rand: [number, number][] = [];
  for (let y = -ENDE; y <= ENDE + 1e-6; y += 0.05) rand.push(P([ufer(y, -1), y]));
  for (let y = ENDE; y >= -ENDE - 1e-6; y -= 0.05) rand.push(P([ufer(y, 1), y]));
  const see = new Path2D();
  rand.forEach(([x, y], i) => (i ? see.lineTo(x, y) : see.moveTo(x, y)));
  see.closePath();
  const linien = (weiten: readonly number[], grund: string, strichfarbe: (i: number) => string): void => {
    c.lineJoin = 'round';
    c.setLineDash([]);
    weiten.forEach((w, i) => {
      c.strokeStyle = strichfarbe(i);
      c.lineWidth = 2 * w + 1.6;
      c.stroke(see);
      c.strokeStyle = grund;
      c.lineWidth = 2 * w - 0.4;
      c.stroke(see);
    });
  };
  // Höhenlinien an Land, Wasserlinien im Meer, wie auf gestochenen Karten
  linien(eng ? [30, 16] : [64, 40, 20], '#39413f', () => '#4a5451');
  c.save();
  c.clip(see);
  c.fillStyle = '#1a2229';
  c.fillRect(0, 0, b, h);
  linien(
    eng ? [9, 5, 2] : [22, 14.5, 8.5, 4],
    '#1a2229',
    (i) => ['#232e36', '#2a3740', '#33424c', '#40525d'][i + (eng ? 1 : 0)]!,
  );
  const LANG = eng ? 20 : 44;
  for (const [x, y, v, p] of fahnen) {
    const yy = ((y * h + t * v * (eng ? 46 : 92)) % (h + LANG * 2)) - LANG,
      xx = b / 2 + x * 1.8 * k.px,
      g = c.createLinearGradient(0, yy, 0, yy + LANG * v);
    g.addColorStop(0, 'rgba(169,180,177,0)');
    g.addColorStop(1, `rgba(169,180,177,${(0.24 + p * 0.3).toFixed(2)})`);
    c.strokeStyle = g;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(xx, yy);
    c.lineTo(xx, yy + LANG * v);
    c.stroke();
  }
  for (const s of l.alte) strich(c, s.map(P), 'rgba(169,180,177,.42)', 1.3, [2, 5]);
  if (l.spur.length > 1) strich(c, l.spur.map(P), farbe, eng ? 1.8 : 2.6);
  c.restore();
  c.setLineDash([]);
  c.strokeStyle = '#8d9a96';
  c.lineWidth = 1.4;
  c.stroke(see);
  // Zwei Häfen mit Mole
  const hafen = (o: Ort, oben: 1 | -1, name: string): void => {
    const [x, y] = P(o),
      kai = k.y([0, oben * (ENDE + 0.03)]);
    strich(
      c,
      [
        [x + (eng ? 7 : 15), kai],
        [x + (eng ? 7 : 15), y + oben * (eng ? 3 : 6)],
      ],
      '#a9a08f',
      eng ? 4 : 8,
    );
    scheibe(c, x, y, eng ? 3.5 : 6, name === 'Hafen' ? TISCH.weiss : null, TISCH.kreide, 1.6);
    schreib(c, name, x + (eng ? 14 : 30), y - oben * (eng ? 0 : 2), { g: eng ? 13 : 16, fett: 600 });
  };
  hafen(ZIEL, 1, 'Hafen');
  hafen(START, -1, 'Start');
  // Wind an Land links oben
  const wx = eng ? 20 : 48,
    wy = eng ? 16 : 40,
    wl = eng ? 30 : 66;
  pfeil(c, wx, wy, wx, wy + wl, TISCH.kreide, eng ? 2 : 3);
  schreib(c, 'Wind', wx + (eng ? 10 : 18), wy + wl * 0.36, { g: eng ? 13 : 15, fett: 600 });
  if (!eng) schreib(c, `${WIND} Knoten`, wx + 18, wy + wl * 0.36 + 21, { g: 14, farbe: TISCH.leise });

  const lee = l.kurs < 0 ? -1 : 1,
    setze = (x: number, y: number, L: number): void => {
      c.save();
      c.translate(x, y);
      c.rotate(l.kurs * G);
      c.scale(L, L);
    };
  const [bx, by] = P(l.ort),
    L = eng ? 34 : 62;
  if (l.ziel) strich(c, [[bx, by], P(l.ziel)], 'rgba(228,232,229,.5)', 1, [3, 5]);
  setze(bx, by, L);
  rumpf(c, l.id);
  segel(c, l.boot, lee, l.kraft.stellung, l.kraft.anstellung, t);
  c.restore();

  // ---- Lupe ----
  const R = eng ? 47 : Math.min(118, h * 0.155),
    lx = R + (eng ? 5 : 16),
    ly = h - R - (eng ? 5 : 16),
    M = R * 1.18;
  c.save();
  c.beginPath();
  c.arc(lx, ly, R, 0, 7);
  c.fillStyle = '#1d262d';
  c.fill();
  c.clip();
  // Wasser zieht am Rumpf vorbei, entgegen der wirklichen Bewegung
  const w = l.kurs * G,
    fx = Math.sin(w) * l.lage.v + Math.cos(w) * lee * l.lage.u,
    fy = -Math.cos(w) * l.lage.v + Math.sin(w) * lee * l.lage.u,
    f = Math.hypot(fx, fy) || 1;
  for (const [x, y, v, p] of fahnen.slice(0, 26)) {
    const q = ((p * 2.6 * R + t * f * (eng ? 5 : 11)) % (2.6 * R)) - 1.3 * R,
      seit = (x + (y - 0.5) * 0.3) * R,
      dx = -fx / f,
      dy = -fy / f,
      len = klemme(f / 5, 0.1, 1.4) * R * 0.13 * v;
    strich(
      c,
      [
        [lx + dx * q - dy * seit, ly + dy * q + dx * seit],
        [lx + dx * (q + len) - dy * seit, ly + dy * (q + len) + dx * seit],
      ],
      '#3a4a55',
      1.4,
    );
  }
  setze(lx, ly, M);
  rumpf(c, l.id);
  const [sx, sy] = segel(c, l.boot, lee, l.kraft.stellung, l.kraft.anstellung, t);
  c.restore();
  const zu = (x: number, y: number): [number, number] => [
    lx + M * (x * Math.cos(w) - y * Math.sin(w)),
    ly + M * (x * Math.sin(w) + y * Math.cos(w)),
  ];
  const [ax, ay] = zu(sx, sy),
    S = (R * 1.22) / (Math.hypot(l.kraft.vor, l.kraft.seite) + 230),
    quer = l.kraft.seite * lee * S,
    vor = l.kraft.vor * S;
  const dreh = (x: number, y: number): [number, number] => [
    x * Math.cos(w) - y * Math.sin(w),
    x * Math.sin(w) + y * Math.cos(w),
  ];
  const [qx, qy] = dreh(quer, 0),
    [vx, vy] = dreh(0, -vor),
    dick = eng ? 2 : 3;
  if (Math.hypot(quer, vor) > 5) {
    strich(
      c,
      [
        [ax + vx, ay + vy],
        [ax + qx + vx, ay + qy + vy],
        [ax + qx, ay + qy],
      ],
      'rgba(228,232,229,.45)',
      1,
      [3, 3],
    );
    c.setLineDash([]);
    pfeil(c, ax, ay, ax + qx + vx, ay + qy + vy, TISCH.weiss, dick + 0.4);
  }
  if (Math.abs(quer) > 5) pfeil(c, ax, ay, ax + qx, ay + qy, '#93a8b3', dick);
  if (Math.abs(vor) > 5) pfeil(c, ax, ay, ax + vx, ay + vy, farbe, dick + 0.8);
  c.restore();
  scheibe(c, lx, ly, R, null, '#8d9a96', 1.4);
  if (!eng) {
    const name = (text: string, x: number, y: number, dx: number, dy: number, f2: string): void => {
      const n = Math.hypot(dx, dy) || 1,
        ex = x + dx + (dx / n) * 9,
        ey = y + dy + (dy / n) * 15,
        links = dx / n <= -0.5;
      // Am linken Bildrand ist neben der Pfeilspitze kein Platz, dann steht der Name darüber
      if (links && ex < 70) schreib(c, text, 10, ey - 17, { g: 13, farbe: f2, fett: 560, hof: '#1d262d' });
      else
        schreib(c, text, ex, ey, {
          g: 13,
          farbe: f2,
          fett: 560,
          mitte: Math.abs(dx / n) < 0.5,
          rechts: links,
          hof: '#1d262d',
        });
    };
    if (Math.abs(vor) > 14) name('vorwärts', ax, ay, vx, vy, farbe);
    if (Math.abs(quer) > 14) name('zur Seite', ax, ay, qx, qy, '#c0ccd0');
  }
}
