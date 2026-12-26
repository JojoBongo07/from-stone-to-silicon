import { zufall, zwischen } from '../../core/zufall.ts';
import { FARBEN, type Farbe, type Sicht } from '../modelle/linsen.ts';

/** Zeichnet einen Gegenstand um den Nullpunkt; `m` = Bildpunkte je Einheit des Gegenstands */
export type Ding = (c: CanvasRenderingContext2D, m: number, t: number) => void;
const GRAD = 180 / Math.PI;
const flaechen = new Map<string, HTMLCanvasElement>();
function leinwand(name: string, b: number, h: number): CanvasRenderingContext2D {
  let k = flaechen.get(name);
  if (!k) flaechen.set(name, (k = document.createElement('canvas')));
  if (k.width !== b || k.height !== h) {
    k.width = b;
    k.height = h;
  }
  const c = k.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  return c;
}
const LICHT: Record<Farbe, string> = { rot: '#ff0000', gruen: '#00ff00', blau: '#0000ff' };

/**
 * Das Bild im Auge: Jede Farbe wird für sich vergrößert und über ihren Zerstreuungskreis gemittelt,
 * dann werden die drei Auszüge addiert. So entstehen Unschärfe und Farbsäume wie im echten Gerät.
 */
export function male(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  b: number,
  h: number,
  sicht: Record<Farbe, Sicht>,
  jeGrad: number,
  einheit: number,
  ding: Ding,
  w: { t?: number; hell?: number; proben?: number; blendet?: boolean } = {},
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2),
    B = Math.round(b * dpr),
    H = Math.round(h * dpr);
  const { t = 0, hell = 1, proben = 30, blendet = false } = w;
  const summe = leinwand('summe', B, H);
  summe.clearRect(0, 0, B, H);
  const einfarbig =
    Math.abs(sicht.rot.unschaerfe - sicht.blau.unschaerfe) < 1e-7 &&
    Math.abs(sicht.rot.v - sicht.blau.v) < 1e-7;
  for (const f of einfarbig ? (['gruen'] as const) : FARBEN) {
    const s = sicht[f],
      q = leinwand('quelle', B, H),
      k = leinwand('kanal', B, H);
    q.setTransform(dpr, 0, 0, dpr, B / 2, H / 2);
    if (s.v < 0) q.rotate(Math.PI);
    ding(q, Math.abs(s.v) * jeGrad * einheit, t);
    const r = (s.unschaerfe / 2) * GRAD * jeGrad * dpr,
      n = r < 0.7 ? 1 : Math.min(proben, Math.ceil(5 + r * 1.6));
    for (let i = 0; i < n; i++) {
      // Laufendes Mittel über Punkte in einer Scheibe
      const a = i * 2.39996,
        e = n === 1 ? 0 : r * Math.sqrt((i + 0.5) / n);
      k.globalAlpha = 1 / (i + 1);
      k.drawImage(q.canvas, Math.cos(a) * e, Math.sin(a) * e);
    }
    k.globalAlpha = 1;
    if (!einfarbig) {
      k.globalCompositeOperation = 'multiply';
      k.fillStyle = LICHT[f];
      k.fillRect(0, 0, B, H);
    }
    summe.globalCompositeOperation = 'lighter';
    // Ein Planet ist viel heller, als der Schirm zeigen kann; sein zerstreutes Licht bleibt deshalb sichtbar
    for (let i = blendet && r > 1.5 ? 6 : 1; i > 0; i--) summe.drawImage(k.canvas, 0, 0);
  }
  c.drawImage(summe.canvas, x - b / 2, y - h / 2, b, h);
  if (hell < 1) {
    c.fillStyle = `rgba(8,10,12,${(1 - hell).toFixed(3)})`;
    c.fillRect(x - b / 2, y - h / 2, b, h);
  }
}

const weit = 4000;
/** Einheit: Grad am Himmel */
export const schiff: Ding = (c, m) => {
  c.fillStyle = '#c3ced0';
  c.fillRect(-weit, -weit, weit * 2, weit * 2);
  c.fillStyle = '#5f7a80';
  c.fillRect(-weit, 0, weit * 2, weit);
  c.save();
  c.scale(m, m);
  const f = (p: [number, number][], farbe: string): void => {
    c.fillStyle = farbe;
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  for (let i = 1; i < 9; i++)
    f(
      [
        [-0.6 + (i % 3) * 0.3, 0.012 * i * i * 0.3],
        [0.3 + (i % 4) * 0.12, 0.012 * i * i * 0.3],
        [0.3 + (i % 4) * 0.12, 0.012 * i * i * 0.3 + 0.0025],
        [-0.6 + (i % 3) * 0.3, 0.012 * i * i * 0.3 + 0.0025],
      ],
      '#7d959a',
    );
  const mast = (x: number, h: number): void =>
    f(
      [
        [x - 0.0022, 0],
        [x - 0.0012, -h],
        [x + 0.0012, -h],
        [x + 0.0022, 0],
      ],
      '#3b2c20',
    );
  mast(-0.1, 0.23);
  mast(0.0, 0.29);
  mast(0.095, 0.2);
  const segel = (x: number, y: number, b: number, h: number, bauch: number): void => {
    c.fillStyle = '#ece4cf';
    c.beginPath();
    c.moveTo(x - b * 0.42, y - h);
    c.quadraticCurveTo(x, y - h - 0.002, x + b * 0.42, y - h);
    c.quadraticCurveTo(x + b * 0.5 + bauch, y - h / 2, x + b * 0.5, y);
    c.quadraticCurveTo(x, y - 0.008, x - b * 0.5, y);
    c.quadraticCurveTo(x - b * 0.42 + bauch, y - h / 2, x - b * 0.42, y - h);
    c.fill();
  };
  for (const [x, h, k] of [
    [-0.1, 0.23, 0.9],
    [0, 0.29, 1.12],
    [0.095, 0.2, 0.72],
  ] as const) {
    segel(x + 0.004, -0.045, 0.092 * k, 0.07 * k, 0.012);
    segel(x + 0.004, -0.05 - 0.075 * k, 0.076 * k, 0.065 * k, 0.01);
    if (k > 0.8) segel(x + 0.004, -0.055 - 0.145 * k, 0.055 * k, 0.045 * k, 0.007);
    f(
      [
        [x, -h],
        [x + 0.034, -h + 0.004],
        [x + 0.034, -h + 0.009],
        [x, -h + 0.006],
      ],
      '#b2402c',
    );
    f(
      [
        [x, -h + 0.006],
        [x + 0.034, -h + 0.009],
        [x + 0.034, -h + 0.014],
        [x, -h + 0.012],
      ],
      '#f2eee2',
    );
    f(
      [
        [x, -h + 0.012],
        [x + 0.034, -h + 0.014],
        [x + 0.034, -h + 0.019],
        [x, -h + 0.018],
      ],
      '#2f4f7c',
    );
  }
  f(
    [
      [-0.165, -0.02],
      [-0.15, 0.012],
      [0.12, 0.014],
      [0.15, -0.012],
      [0.158, -0.045],
      [0.115, -0.04],
      [0.1, -0.018],
      [-0.12, -0.012],
      [-0.2, -0.034],
    ],
    '#4b3423',
  );
  f(
    [
      [-0.14, -0.006],
      [0.14, -0.012],
      [0.139, -0.006],
      [-0.14, 0],
    ],
    '#c79a55',
  );
  for (let i = 0; i < 9; i++)
    f(
      [
        [-0.11 + i * 0.024, 0.001],
        [-0.103 + i * 0.024, 0.001],
        [-0.103 + i * 0.024, 0.007],
        [-0.11 + i * 0.024, 0.007],
      ],
      '#1d1511',
    );
  c.restore();
};

const JR = 22.5 / 3600;
/** Einheit: Grad am Himmel. Die vier Monde stehen in ihren wahren mittleren Abständen. */
export const jupiter: Ding = (c, m) => {
  c.fillStyle = '#000000';
  c.fillRect(-weit, -weit, weit * 2, weit * 2);
  const z = zufall(12);
  for (let i = 0; i < 14; i++) {
    c.fillStyle = `rgba(210,220,235,${0.25 + z() * 0.4})`;
    c.beginPath();
    c.arc(zwischen(z, -0.55, 0.55) * m, zwischen(z, -0.55, 0.55) * m, 0.9, 0, 7);
    c.fill();
  }
  for (const [a, y] of [
    [-5.9, 0.2],
    [9.4, -0.3],
    [-15, 0.5],
    [22.6, -0.9],
  ] as const) {
    c.fillStyle = '#eef1f6';
    c.beginPath();
    c.arc(a * JR * m, y * JR * m, Math.max(1.15, 1.2 + m * 0.0006), 0, 7);
    c.fill();
  }
  const r = Math.max(1.5, JR * m);
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.clip();
  c.fillStyle = '#efdcba';
  c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = '#b98d62';
  c.fillRect(-r, -r * 0.36, r * 2, r * 0.24);
  c.fillRect(-r, r * 0.16, r * 2, r * 0.22);
  c.fillStyle = 'rgba(150,120,95,.5)';
  c.fillRect(-r, -r, r * 2, r * 0.3);
  c.fillRect(-r, r * 0.74, r * 2, r * 0.3);
  c.restore();
};

/** Einheit: Mikrometer. Dünner Schnitt durch Kork, Zellen von rund 25 Mikrometern */
export const kork: Ding = (c, m) => {
  c.fillStyle = '#15110d';
  c.fillRect(-weit, -weit, weit * 2, weit * 2);
  const h = 21,
    weite = Math.min(900, weit / Math.max(m, 0.2)),
    n = Math.min(60, Math.ceil(weite / h));
  for (let j = -n; j <= n; j++) {
    const y = j * h + 5 * Math.sin(j * 1.7);
    for (let i = -n; i <= n; i++) {
      const s = Math.sin(i * 12.9 + j * 78.2) * 43758.5,
        q = s - Math.floor(s),
        x = i * 27 + (j % 2) * 13 + 7 * q,
        b = 22 + 5 * q;
      if (Math.abs(x * m) > 900 || Math.abs(y * m) > 900) continue;
      c.fillStyle = `rgb(${196 + 40 * q},${168 + 38 * q},${122 + 40 * q})`;
      c.beginPath();
      c.roundRect(x * m, y * m, b * m, (h - 3.4) * m, 4.5 * m);
      c.fill();
    }
  }
};

const TIERE = ((): { x: number; y: number; l: number; w: number; art: number; v: number }[] => {
  const z = zufall(77);
  return Array.from({ length: 150 }, () => ({
    x: zwischen(z, -130, 130),
    y: zwischen(z, -130, 130),
    l: zwischen(z, 2.2, 5.5),
    w: z() * 6.28,
    art: z(),
    v: zwischen(z, 0.4, 2.4),
  }));
})();
/** Einheit: Mikrometer. Zahnbelag: Stäbchen, Kugeln und Schrauben */
export const belag: Ding = (c, m, t) => {
  c.fillStyle = '#d9d3bd';
  c.fillRect(-weit, -weit, weit * 2, weit * 2);
  const z = zufall(5);
  for (let i = 0; i < 26; i++) {
    c.fillStyle = `rgba(150,138,104,${0.12 + z() * 0.16})`;
    c.beginPath();
    c.ellipse(
      zwischen(z, -140, 140) * m,
      zwischen(z, -140, 140) * m,
      zwischen(z, 6, 22) * m,
      zwischen(z, 4, 14) * m,
      z() * 3,
      0,
      7,
    );
    c.fill();
  }
  c.strokeStyle = c.fillStyle = '#4c4632';
  c.lineCap = 'round';
  for (const a of TIERE) {
    const w = a.w + Math.sin(t * 0.7 * a.v + a.l * 9) * 0.5,
      x = (a.x + Math.cos(a.w) * Math.sin(t * 0.22 * a.v + a.w * 3) * 5) * m,
      y = (a.y + Math.sin(a.w) * Math.sin(t * 0.22 * a.v + a.w * 3) * 5) * m;
    if (Math.abs(x) > 900 || Math.abs(y) > 900) continue;
    c.save();
    c.translate(x, y);
    c.rotate(w);
    c.lineWidth = (a.art < 0.15 ? 0.45 : 0.9) * m;
    c.beginPath();
    if (a.art < 0.15)
      for (let i = 0; i <= 24; i++)
        c.lineTo((i / 24 - 0.5) * a.l * 2.2 * m, Math.sin(i * 0.9 + t * 6) * 0.8 * m);
    else if (a.art < 0.4) c.arc(0, 0, 0.35 * m, 0, 7);
    else {
      c.moveTo((-a.l / 2) * m, 0);
      c.lineTo((a.l / 2) * m, 0);
    }
    c.stroke();
    c.restore();
  }
};

const ZEILEN = [
  'Es ist noch nicht zwanzig Jahre her,',
  'dass man die Kunst fand, Brillen',
  'zu machen, die gut sehen lassen:',
  'eine der besten und nötigsten',
  'Künste, die die Welt besitzt.',
  '',
  'Giordano da Pisa, 1306',
];
/** Einheit: Meter auf dem Papier, geteilt durch den Abstand = Bogenmaß */
export const brief: Ding = (c, m) => {
  c.fillStyle = '#2b2620';
  c.fillRect(-weit, -weit, weit * 2, weit * 2);
  c.save();
  c.scale(m, m);
  c.fillStyle = '#ece5d2';
  c.fillRect(-0.05, -0.034, 0.1, 0.068);
  c.fillStyle = '#231d17';
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  ZEILEN.forEach((z, i) => {
    // Kleine Schriftgrade zeichnet der Browser nur skaliert sauber
    c.save();
    c.translate(-0.041, -0.02 + i * 0.0076);
    c.scale(0.0047 / 100, 0.0047 / 100);
    c.font = `${i === 6 ? 400 : 460} ${i === 6 ? 84 : 100}px 'Literata Variable', Georgia, serif`;
    c.fillText(z, 0, 0);
    c.restore();
  });
  c.restore();
};
