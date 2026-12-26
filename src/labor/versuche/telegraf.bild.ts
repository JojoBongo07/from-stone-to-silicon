/** Bilder zum Telegrafen: Landleitung, Papierstreifen, Zeichenbaum über der Zeit und das Kabel im Meer */
import { klemme, weich } from '../../core/zahlen.ts';
import { TISCH, flaeche, scheibe, schreib, strich } from '../flaeche.tsx';
import {
  HAEUFIG,
  LEITUNG,
  ZEICHEN,
  ankunft,
  empfang,
  spannung,
  strom,
  takteVon,
  type Empfaenger,
} from '../modelle/telegraf.ts';

type C = CanvasRenderingContext2D;
type P = readonly [number, number];
export interface Feld {
  x: number;
  y: number;
  b: number;
  h: number;
}
const kiste = (c: C, x: number, y: number, b: number, h: number, farbe: string): void => {
  c.fillStyle = farbe;
  c.fillRect(x, y, b, h);
};

/* ---- Zeichenbaum: nach rechts läuft die Zeit, jeder Buchstabe steht dort, wo sein Zeichen endet ---- */
interface Knoten {
  z: string;
  b: string;
  /** Beginn und Ende des letzten Striches in Takten */
  von: number;
  bis: number;
  y: number;
}
const reihe = (z: string): number =>
  ([...z].reduce((a, q) => a * 2 + (q === '-' ? 1 : 0), 0) + 0.5) / 2 ** z.length;
const KNOTEN: Knoten[] = Object.keys(ZEICHEN)
  .sort((a, b) => b.length - a.length)
  .map((z) => ({
    z,
    b: ZEICHEN[z]!,
    von: takteVon(z) - (z.endsWith('-') ? 3 : 1),
    bis: takteVon(z),
    y: reihe(z),
  }));
const NACH = new Map(KNOTEN.map((k) => [k.z, k]));
/** Ab dieser Haltezeit in Takten wird aus dem Punkt ein Strich */
export const GRENZE = 1.7;

export function zeichneBaum(
  c: C,
  k: Feld,
  w: { zeichen: string; druck: number | null; fertig: string | null; farbe: string; eng: boolean },
): void {
  const { eng, farbe } = w,
    u = k.b / 16.6,
    hoch = k.h - (eng ? 15 : 34),
    X = (t: number): number => k.x + (t + 1) * u,
    Y = (y: number): number => k.y + y * hoch,
    start: P = [X(-1) + (eng ? 5 : 9), Y(0.5)],
    m = eng ? 1 : klemme(hoch / 320, 0.62, 1),
    dick = eng ? 2.6 : 5 * m;
  const ziel = w.druck === null ? w.zeichen : w.zeichen + (w.druck < GRENZE ? '.' : '-'),
    hell = (z: string): boolean => ziel.startsWith(z) || w.fertig === z || !!w.fertig?.startsWith(z);
  // Senkrechte alle zwei Takte: Buchstaben gleicher Dauer stehen untereinander
  for (let t = 1; t <= 15; t += 2) {
    strich(
      c,
      [
        [X(t), k.y],
        [X(t), k.y + hoch],
      ],
      TISCH.feld,
      1,
    );
    schreib(c, String(t), X(t), k.y + k.h - (eng ? 5 : 20), {
      g: eng ? 9.5 : 12,
      mitte: true,
      farbe: TISCH.leise,
    });
  }
  if (!eng)
    schreib(c, 'Takte, bis der Buchstabe fertig ist', X(15), k.y + k.h - 3, {
      g: 12,
      rechts: true,
      farbe: TISCH.leise,
    });
  for (const an of [false, true])
    for (const q of KNOTEN) {
      if (hell(q.z) !== an) continue;
      const eltern = NACH.get(q.z.slice(0, -1)),
        a: P = eltern ? [X(eltern.bis), Y(eltern.y)] : start,
        y = Y(q.y),
        f = an ? farbe : TISCH.hell;
      c.strokeStyle = an ? farbe : TISCH.linie;
      c.lineWidth = an ? 2 : 1.2;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.bezierCurveTo(a[0] + u * 0.6, a[1], X(q.von) - u * 0.7, y, X(q.von), y);
      c.stroke();
      c.lineCap = 'butt';
      strich(
        c,
        [
          [X(q.von), y],
          [X(q.bis), y],
        ],
        f,
        dick,
      );
    }
  scheibe(c, start[0], start[1], eng ? 3 : 5, TISCH.leise);
  for (const q of KNOTEN) {
    // `m` schrumpft Kreise und Schrift, wenn die Zeilen enger stehen
    const h = HAEUFIG[q.b] ?? 0,
      r = Math.max(eng ? 2.4 : 4 * m, Math.sqrt(h) * (eng ? 2.75 : 5.7 * m)),
      x = X(q.bis),
      y = Y(q.y),
      an = hell(q.z),
      voll = w.fertig === q.z || (w.druck === null && ziel === q.z),
      innen = r > (eng ? 6.5 : 10 * m);
    scheibe(c, x, y, r, voll ? farbe : an ? TISCH.leise : TISCH.feld2, TISCH.grund, 1.5);
    // Stehen die Zeilen zu eng, zeigt sich ein langes Zeichen erst, wenn es als Nächstes kommen kann
    if (hoch < 150 && q.z.length > 3 && q.z.slice(0, -1) !== ziel && !an) continue;
    // Von mittleren Knoten gehen Äste ab, dort steht der Buchstabe darüber
    const drueber = !innen && q.z.length < 4;
    schreib(
      c,
      q.b === 'CH' ? 'Ch' : q.b,
      innen || drueber ? x : x + r + (eng ? 2.5 : 5),
      drueber ? y - r - (eng ? 5 : 9 * m) : y + 0.5,
      {
        g: innen
          ? Math.max(eng ? 0 : 10.5, Math.min(r * 1.15, eng ? 13 : 24))
          : eng
            ? 9.5
            : Math.max(10.5, 13.5 * m),
        mitte: innen || drueber,
        fett: 620,
        farbe: innen && (voll || an) ? TISCH.grund : an ? farbe : TISCH.kreide,
      },
    );
  }
  // Die Marke läuft mit, solange die Taste unten ist
  if (w.druck !== null) {
    const q = NACH.get(ziel),
      e = q ? klemme(w.druck, 0, q.bis - q.von) : 0;
    if (q) scheibe(c, X(q.von + e), Y(q.y), eng ? 4.5 : 8, TISCH.kreide, TISCH.grund, 2);
  }
}

/* ---- Papierstreifen ---- */
export interface Marke {
  an: number;
  lang: number;
}
export function zeichneBand(
  c: C,
  k: Feld,
  w: {
    marken: readonly Marke[];
    kopf: number;
    worte: readonly { bei: number; b: string }[];
    eng: boolean;
    leer: string;
  },
): void {
  const u = w.eng ? 7 : 13,
    x1 = k.x + k.b,
    m = k.y + k.h * 0.5,
    X = (t: number): number => x1 - (w.kopf - t) * u - (w.eng ? 8 : 16);
  kiste(c, k.x, k.y, k.b, k.h, '#dfe2da');
  c.save();
  c.beginPath();
  c.rect(k.x, k.y - 40, k.b, k.h + 80);
  c.clip();
  for (const q of w.marken) kiste(c, X(q.an), m - k.h * 0.1, Math.max(1, q.lang * u), k.h * 0.2, '#22282c');
  for (const q of w.worte)
    schreib(c, q.b, X(q.bei), k.y + k.h * 0.84, {
      g: w.eng ? 9.5 : 13,
      mitte: true,
      fett: 640,
      farbe: '#4d5a60',
    });
  c.restore();
  if (!w.marken.length)
    schreib(c, w.leer, k.x + k.b / 2, m, { g: w.eng ? 11 : 14, mitte: true, farbe: '#5b6770' });
  // Schreibrad am rechten Rand
  scheibe(c, x1 - (w.eng ? 8 : 16), k.y - (w.eng ? 3 : 6), w.eng ? 5 : 9, '#8b6a35', '#c9a468', 2);
}

/* ---- Leitung über Land ---- */
const haus = (c: C, x: number, y: number, g: number, licht: string | null): void => {
  kiste(c, x - g * 0.5, y - g * 0.62, g, g * 0.62, '#4a555d');
  flaeche(
    c,
    [
      [x - g * 0.62, y - g * 0.6],
      [x, y - g * 1.05],
      [x + g * 0.62, y - g * 0.6],
    ],
    '#39444c',
  );
  kiste(c, x - g * 0.13, y - g * 0.46, g * 0.26, g * 0.26, licht ?? '#2a3138');
};
export function zeichneLeitung(
  c: C,
  k: Feld,
  w: {
    km: number;
    relais: number;
    zellen: number;
    nass: boolean;
    druck: boolean;
    farbe: string;
    eng: boolean;
    t: number;
  },
): void {
  const { eng, farbe, relais } = w,
    n = relais + 1,
    y0 = k.y + k.h - (eng ? 14 : 26),
    g = eng ? 17 : 34,
    mast = eng ? 34 : 74,
    xa = k.x + g * 0.8,
    xb = k.x + k.b - g * 0.8,
    X = (s: number): number => xa + (s / n) * (xb - xa),
    ende = strom(w.zellen, w.km / n, w.nass),
    da = ende >= LEITUNG.noetig;
  if (w.nass) {
    c.strokeStyle = TISCH.feld2;
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < (eng ? 50 : 110); i++) {
      const x = k.x + ((i * 97.3 + w.t * 60) % k.b),
        y = k.y + ((i * 53.7 + w.t * 420) % (k.h - (eng ? 16 : 30)));
      c.moveTo(x, y);
      c.lineTo(x - 2.5, y + (eng ? 6 : 11));
    }
    c.stroke();
  }
  strich(
    c,
    [
      [k.x, y0],
      [k.x + k.b, y0],
    ],
    TISCH.hell,
    1.5,
  );
  const masten = Math.max(2, Math.round((eng ? 12 : 18) / n));
  for (let h = 0; h < n; h++) {
    // Ein Relais schaltet nur weiter, wenn bei ihm genug ankommt
    const fliesst = w.druck && (h === 0 || da);
    for (let i = 0; i <= masten; i++) {
      const x = X(h + i / masten),
        rand = i === 0 || i === masten;
      strich(
        c,
        [
          [x, y0],
          [x, y0 - mast * (rand ? 0.86 : 1)],
        ],
        '#6d5b42',
        eng ? 1.6 : 3,
      );
      strich(
        c,
        [
          [x - g * 0.13, y0 - mast * (rand ? 0.8 : 0.93)],
          [x + g * 0.13, y0 - mast * (rand ? 0.8 : 0.93)],
        ],
        '#6d5b42',
        eng ? 1.4 : 2.4,
      );
      if (!i) continue;
      const xv = X(h + (i - 1) / masten),
        s = (i - 0.5) / masten,
        staerke = strom(w.zellen, w.km / n, w.nass, s) / LEITUNG.noetig,
        ya = y0 - mast * (i === 1 ? 0.8 : 0.93),
        ye = y0 - mast * (rand ? 0.8 : 0.93);
      c.strokeStyle = fliesst ? farbe : TISCH.hell;
      c.lineWidth = fliesst ? klemme(staerke * (eng ? 1.1 : 1.9), 0.8, eng ? 5 : 9) : eng ? 1 : 1.5;
      c.beginPath();
      c.moveTo(xv, ya);
      c.quadraticCurveTo((xv + x) / 2, (ya + ye) / 2 + mast * 0.16, x, ye);
      c.stroke();
      // Bei Regen kriecht an jedem Mast etwas Strom in die Erde
      if (fliesst && w.nass) {
        const weg = (w.t * 1.4 + i * 0.37) % 1;
        scheibe(c, x, y0 - mast * 0.85 * (1 - weg), klemme(staerke * 0.8, 0.8, eng ? 1.8 : 3), farbe);
      }
    }
  }
  for (let h = 0; h <= n; h++) haus(c, X(h), y0, g, w.druck && (h === 0 || da) ? farbe : null);
  const gr = eng ? 10 : 13,
    yt = y0 + (eng ? 8 : 15);
  schreib(c, 'Du', X(0), yt, { g: gr, mitte: true, farbe: TISCH.leise });
  schreib(c, `${w.km} km`, X(n), yt, { g: gr, mitte: false, rechts: true, farbe: TISCH.leise });
  for (let h = 1; h < n; h++)
    if (!eng || relais < 5) schreib(c, 'Relais', X(h), yt, { g: gr, mitte: true, farbe: TISCH.leise });
}

/* ---- Kabel im Meer ---- */
/** Meeresboden zwischen Neufundland und Irland, 0 bis 1 vom Ufer aus, stark überhöht */
const boden = (x: number): number => {
  const ufer = Math.min(weich(klemme(x / 0.17, 0, 1)), weich(klemme((1 - x) / 0.13, 0, 1)));
  return (
    ufer * (0.9 + 0.05 * Math.sin(x * 19) * Math.sin(x * 7 + 1) - 0.2 * Math.exp(-(((x - 0.56) / 0.1) ** 2)))
  );
};
export interface Fahrt {
  takte: readonly boolean[];
  T: number;
  k: number;
  t: number;
  wer: Empfaenger;
  farbe: string;
  eng: boolean;
}
export function zeichneMeer(c: C, k: Feld, w: Fahrt & { km: number; ganz: boolean }): void {
  const { eng, farbe } = w,
    ys = k.y + k.h * 0.36,
    tief = k.h * 0.52,
    breit = k.b * 0.74 * klemme(w.km / 3430, 0.12, 1.02),
    xa = k.x + k.b * 0.13,
    xb = xa + breit,
    X = (s: number): number => xa + s * breit,
    Y = (s: number): number => ys + 2 + boden(s) * tief,
    N = 60,
    g = eng ? 17 : 34;
  kiste(c, k.x, ys, k.b, k.y + k.h - ys, '#20303a');
  strich(
    c,
    [
      [k.x, ys],
      [k.x + k.b, ys],
    ],
    '#4d6673',
    1.5,
  );
  const grund: P[] = Array.from({ length: N + 1 }, (_, i) => [X(i / N), Y(i / N)]);
  flaeche(
    c,
    [
      [k.x, ys - k.h * 0.1],
      [xa - g * 0.5, ys - k.h * 0.08],
      [xa, ys],
      ...grund,
      [xb, ys],
      [xb + g * 0.5, ys - k.h * 0.08],
      [k.x + k.b, ys - k.h * 0.1],
      [k.x + k.b, k.y + k.h],
      [k.x, k.y + k.h],
    ],
    '#2e3a3c',
  );
  // Spannung im Kabel als Welle, die unterwegs zerfließt
  const v = spannung(w.t, w.takte, w.T, w.k, N),
    hoch = k.h * 0.3;
  flaeche(c, [...grund, ...v.map((q, i): P => [X(i / N), Y(i / N) - q * hoch]).reverse()], farbe);
  strich(c, grund, '#10151a', eng ? 2.4 : 4);
  strich(c, grund, '#c98d55', eng ? 1 : 1.8);
  const an = w.t >= 0 && (w.takte[Math.floor(w.t / w.T)] ?? false),
    gr = eng ? 10 : 13;
  haus(c, xa - g * 0.9, ys - k.h * 0.085, g, an ? farbe : null);
  haus(c, xb + g * 0.9, ys - k.h * 0.085, g, null);
  schreib(
    c,
    w.ganz ? 'Neufundland' : 'Sender',
    Math.max(k.x + (eng ? 8 : 14), xa - g * 1.4),
    k.y + (eng ? 9 : 20),
    { g: gr, farbe: TISCH.leise },
  );
  schreib(c, w.ganz ? 'Irland' : 'Empfänger', xb + g * 0.9, k.y + (eng ? 9 : 20), {
    g: gr,
    mitte: true,
    farbe: TISCH.leise,
  });
  schreib(c, `${w.km} km Kabel`, (xa + xb) / 2, ys - (eng ? 9 : 16), {
    g: gr,
    mitte: true,
    farbe: TISCH.leise,
  });
  // Zeiger drüben: Der Lichtfleck wandert mit dem Strom
  const I = klemme(empfang(w.t, w.takte, w.T, w.k), 0, 1),
    xz = Math.min(xb + g * 2.1, k.x + k.b - (eng ? 10 : 22)),
    z0 = ys - (eng ? 6 : 8),
    zh = (k.h * 0.36 - (eng ? 14 : 24)) * 0.94;
  strich(
    c,
    [
      [xz, z0],
      [xz, z0 - zh],
    ],
    TISCH.hell,
    eng ? 3 : 5,
  );
  if (w.wer === 'relais')
    strich(
      c,
      [
        [xz - (eng ? 6 : 10), z0 - zh / 2],
        [xz + (eng ? 6 : 10), z0 - zh / 2],
      ],
      TISCH.kreide,
      1.5,
    );
  scheibe(c, xz, z0 - zh * I, eng ? 3.6 : 6, TISCH.weiss);
}
/** Gesendet, angekommen, gelesen über derselben Zeitachse */
export function zeichneEmpfang(
  c: C,
  k: Feld,
  w: Fahrt & {
    gelesen: readonly boolean[];
    versatz: number;
    ende: number;
    worte: readonly { bei: number; b: string; gut: boolean }[];
  },
): void {
  const { eng, farbe, takte, T } = w,
    links = eng ? 56 : 92,
    X = (t: number): number => k.x + links + (t / w.ende) * (k.b - links),
    hb = eng ? 7 : 13,
    gr = eng ? 10 : 13,
    y1 = k.y + hb,
    y2 = k.y + k.h - (eng ? 20 : 38),
    oben = y1 + (eng ? 8 : 16),
    unten = y2 - (eng ? 8 : 14),
    H = unten - oben;
  schreib(c, 'Gesendet', k.x, y1, { g: gr, farbe: TISCH.leise });
  schreib(c, 'Kommt an', k.x, (oben + unten) / 2, { g: gr, farbe: TISCH.leise });
  schreib(c, 'Gelesen', k.x, y2, { g: gr, farbe: TISCH.leise });
  takte.forEach(
    (an, i) =>
      an &&
      i * T < w.t &&
      kiste(c, X(i * T), y1 - hb / 2, X(Math.min((i + 1) * T, w.t)) - X(i * T) + 0.5, hb, TISCH.leise),
  );
  strich(
    c,
    [
      [X(0), unten],
      [X(w.ende), unten],
    ],
    TISCH.linie,
    1.2,
  );
  const N = eng ? 150 : 320,
    bis = Math.min(w.t, w.ende),
    p: P[] = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * w.ende;
    if (t > bis) break;
    p.push([X(t), unten - klemme(empfang(t, takte, T, w.k), 0, 1) * H]);
  }
  if (p.length > 1) {
    flaeche(c, [[X(0), unten], ...p, [p.at(-1)![0], unten]], `${farbe}40`);
    strich(c, p, farbe, eng ? 2 : 3);
  }
  if (w.wer === 'relais') {
    strich(
      c,
      [
        [X(0), (oben + unten) / 2],
        [X(w.ende), (oben + unten) / 2],
      ],
      TISCH.kreide,
      1.2,
      [5, 5],
    );
    if (!eng)
      schreib(c, 'hier zieht das Relais an', X(w.ende), (oben + unten) / 2 - 10, {
        g: 12,
        rechts: true,
        farbe: TISCH.leise,
      });
  }
  w.gelesen.forEach((an, i) => {
    const a = i * T + w.versatz,
      e = a + T;
    if (e > w.t) return;
    if (an) kiste(c, X(a), y2 - hb / 2, X(e) - X(a) + 0.5, hb, farbe);
    // Falsch gelesene Takte bekommen einen Rahmen, die Form trägt die Bedeutung
    if (an !== takte[i]) {
      c.strokeStyle = TISCH.weiss;
      c.lineWidth = eng ? 1.2 : 1.8;
      c.strokeRect(X(a) + 1, y2 - hb / 2 - 2, Math.max(2, X(e) - X(a) - 2), hb + 4);
    }
  });
  for (const q of w.worte)
    if (q.bei + w.versatz <= w.t)
      schreib(c, q.b, X(q.bei + w.versatz), y2 + (eng ? 13 : 23), {
        g: eng ? 11 : 16,
        mitte: true,
        fett: 680,
        farbe: q.gut ? farbe : TISCH.weiss,
      });
}
/** Wie lange der halbe Strom braucht */
export const halbzeit = (k: number): number => {
  let a = 0,
    b = k;
  for (let i = 0; i < 30; i++) {
    const m = (a + b) / 2;
    if (ankunft(m, k) < 0.5) a = m;
    else b = m;
  }
  return a;
};
