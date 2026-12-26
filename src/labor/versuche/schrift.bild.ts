/** Zeichnet Zahlen in sieben Schriften, jede auf ihrem eigenen Stoff */
import { zufall } from '../../core/zufall.ts';
import { TISCH, flaeche, scheibe, schreib, strich } from '../flaeche.tsx';
import type { Stelle, SystemId } from '../modelle/zahlschrift.ts';

type C = CanvasRenderingContext2D;
type P = readonly [number, number];
export interface Kasten {
  x: number;
  y: number;
  b: number;
  h: number;
}
export interface Zeichenwahl {
  /** kleines Vorschaubild ohne Beschriftung */
  mini?: boolean;
  /** Stellenwerte dazuschreiben */
  werte?: boolean;
  /** hervorgehobene Stelle */
  gewaehlt?: number | null;
  /** erste Stelle ist noch unbenutzt und lädt zum Antippen ein */
  offen?: boolean;
  /** verschiebt eine Stelle, solange sich die Zahl bewegt */
  rueck?: (i: number, feld: Kasten) => P;
}
interface Teil {
  feld: Kasten;
  male: () => void;
  wo: { x: number; y: number; mitte: boolean };
  /** Mitte für das Plus der unbenutzten Stelle */
  kern: P;
}
const gross = (w: number): string => w.toLocaleString('de-DE').replace(/\./g, '\u202f');

/** Untergrund mit Körnung und weichem Lichteinfall von links oben */
function blatt(
  c: C,
  k: Kasten,
  farbe: string,
  hell: string,
  dunkel: string,
  r: number,
  wild: number,
  mini?: boolean,
): void {
  const z = zufall(7);
  c.save();
  if (!mini) {
    c.shadowColor = 'rgba(0,0,0,.45)';
    c.shadowBlur = 22;
    c.shadowOffsetY = 10;
  }
  const g = c.createLinearGradient(k.x, k.y, k.x + k.b * 0.5, k.y + k.h);
  g.addColorStop(0, hell);
  g.addColorStop(0.4, farbe);
  g.addColorStop(1, dunkel);
  c.fillStyle = g;
  c.beginPath();
  if (wild) {
    // Von Hand geformter Rand
    const n = 26;
    const p = Array.from({ length: n }, (_, i): P => {
      const a = (i / n) * Math.PI * 2,
        x = Math.cos(a),
        y = Math.sin(a),
        q = (Math.abs(x) ** 7 + Math.abs(y) ** 7) ** (-1 / 7),
        w = 1 + (z() - 0.5) * wild;
      return [k.x + k.b / 2 + x * q * (k.b / 2) * w, k.y + k.h / 2 + y * q * (k.h / 2) * w];
    });
    p.forEach((a, i) => {
      const b = p[(i + 1) % n]!,
        e = p[(i + 2) % n]!;
      if (!i) c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      c.quadraticCurveTo(b[0], b[1], (b[0] + e[0]) / 2, (b[1] + e[1]) / 2);
    });
    c.closePath();
  } else c.roundRect(k.x, k.y, k.b, k.h, r);
  c.fill();
  c.shadowColor = 'transparent';
  if (!mini) {
    c.clip();
    c.globalAlpha = 0.09;
    for (let i = 0; i < 420; i++)
      scheibe(c, k.x + z() * k.b, k.y + z() * k.h, 0.6 + z() * 2.2, z() < 0.5 ? '#000' : '#fff');
  }
  c.restore();
}

/* ---- Keilschrift ---- */
/** Senkrechter Keil: drei Flächen eines eingedrückten Griffels */
function keil(c: C, x: number, y: number, l: number, kopf: number): void {
  const w = kopf / 2,
    t = kopf * 0.55;
  flaeche(
    c,
    [
      [x - w, y],
      [x + w, y],
      [x, y + t],
    ],
    '#3f2a18',
  );
  flaeche(
    c,
    [
      [x - w, y],
      [x, y + t],
      [x, y + l],
      [x - w * 0.2, y + t * 1.5],
    ],
    '#5d4128',
  );
  flaeche(
    c,
    [
      [x + w, y],
      [x + w * 0.2, y + t * 1.5],
      [x, y + l],
      [x, y + t],
    ],
    '#e6ca9f',
  );
}
function winkel(c: C, x: number, y: number, s: number): void {
  flaeche(
    c,
    [
      [x, y],
      [x + s * 0.62, y - s * 0.5],
      [x + s * 0.4, y],
    ],
    '#46301c',
  );
  flaeche(
    c,
    [
      [x, y],
      [x + s * 0.4, y],
      [x + s * 0.62, y + s * 0.5],
    ],
    '#e6ca9f',
  );
  flaeche(
    c,
    [
      [x + s * 0.62, y - s * 0.5],
      [x + s * 0.4, y],
      [x + s * 0.62, y + s * 0.5],
    ],
    '#6b4b2e',
  );
}
const zehner = (z: number): number => Math.floor(z / 10),
  hakenSp = (n: number): number => (n > 3 ? Math.ceil(n / 2) : n),
  keilSp = (n: number): number => Math.min(3, n);
const keilbreite = (z: number): number =>
  hakenSp(zehner(z)) * 0.36 + keilSp(z % 10) * 0.25 + (z >= 10 && z % 10 ? 0.08 : 0);
function keilziffer(c: C, x: number, y: number, s: number, z: number): void {
  const t = zehner(z),
    e = z % 10,
    sp = hakenSp(t),
    zwei = t > 3;
  for (let i = 0; i < t; i++)
    winkel(
      c,
      x + (i % sp) * s * 0.36 + (zwei && i >= sp ? s * 0.1 : 0),
      y + (zwei ? (i < sp ? -0.24 : 0.24) * s : 0),
      s * (zwei ? 0.48 : 0.56),
    );
  const x0 = x + (sp * 0.36 + (t && e ? 0.08 : 0) + 0.125) * s,
    zeilen = Math.ceil(e / 3),
    l = (s * 0.96) / zeilen;
  for (let i = 0; i < e; i++)
    keil(c, x0 + (i % 3) * s * 0.25, y - s * 0.48 + Math.floor(i / 3) * l, l * 0.98, s * 0.21);
}

/* ---- Ägypten ---- */
function hieroglyphe(c: C, wert: number, x: number, y: number, s: number): void {
  c.save();
  c.strokeStyle = c.fillStyle = '#2a1d12';
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = s * 0.11;
  c.beginPath();
  if (wert === 1) {
    c.moveTo(x, y - s * 0.4);
    c.lineTo(x, y + s * 0.4);
  } else if (wert === 10) {
    // Bügel, eine Fußfessel für Rinder
    c.moveTo(x - s * 0.26, y + s * 0.4);
    c.lineTo(x - s * 0.26, y - s * 0.12);
    c.arc(x, y - s * 0.12, s * 0.26, Math.PI, 0);
    c.lineTo(x + s * 0.26, y + s * 0.4);
  } else if (wert === 100) {
    // Aufgerolltes Seil
    c.lineWidth = s * 0.085;
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        a = -0.9 + t * Math.PI * 3.9,
        r = s * (0.04 + 0.32 * t),
        px = x + Math.cos(a) * r,
        py = y - s * 0.06 + Math.sin(a) * r;
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.quadraticCurveTo(x + s * 0.3, y + s * 0.3, x + s * 0.36, y + s * 0.42);
  } else {
    // Lotuspflanze: gebogener Wurzelstock, Stängel, eingekerbtes Blatt
    c.lineWidth = s * 0.075;
    c.moveTo(x - s * 0.3, y + s * 0.3);
    c.bezierCurveTo(x - s * 0.26, y + s * 0.5, x + s * 0.06, y + s * 0.5, x + s * 0.07, y + s * 0.2);
    c.quadraticCurveTo(x + s * 0.07, y, x, y - s * 0.12);
    c.stroke();
    c.beginPath();
    c.moveTo(x, y - s * 0.06);
    c.bezierCurveTo(x - s * 0.22, y - s * 0.08, x - s * 0.38, y - s * 0.22, x - s * 0.4, y - s * 0.44);
    c.lineTo(x - s * 0.2, y - s * 0.36);
    c.lineTo(x, y - s * 0.47);
    c.lineTo(x + s * 0.2, y - s * 0.36);
    c.lineTo(x + s * 0.4, y - s * 0.44);
    c.bezierCurveTo(x + s * 0.38, y - s * 0.22, x + s * 0.22, y - s * 0.08, x, y - s * 0.06);
    c.fill();
    c.restore();
    return;
  }
  c.stroke();
  c.restore();
}
/** Bis zu neun gleiche Zeichen in höchstens drei Zeilen */
const gitter = (n: number): { sp: number; zl: number } =>
  n <= 3 ? { sp: n, zl: 1 } : n === 4 ? { sp: 2, zl: 2 } : n <= 6 ? { sp: 3, zl: 2 } : { sp: 3, zl: 3 };

/* ---- Rechenstäbchen ---- */
function stab(c: C, x: number, y: number, l: number, d: number, liegend: boolean, mini?: boolean): void {
  const b = liegend ? l : d,
    h = liegend ? d : l,
    g = liegend
      ? c.createLinearGradient(0, y - h / 2, 0, y + h / 2)
      : c.createLinearGradient(x - b / 2, 0, x + b / 2, 0);
  g.addColorStop(0, '#f0dcae');
  g.addColorStop(0.45, '#d3b276');
  g.addColorStop(1, '#8a6a3b');
  c.save();
  if (!mini) {
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = d * 0.6;
    c.shadowOffsetX = c.shadowOffsetY = d * 0.22;
  }
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(x - b / 2, y - h / 2, b, h, d * 0.3);
  c.fill();
  c.restore();
}
function staebchen(c: C, x: number, y: number, s: number, z: number, liegend: boolean, mini?: boolean): void {
  const d = s * 0.085,
    n = z > 5 ? z - 5 : z,
    l = s * 0.76,
    ab = z > 5 ? s * 0.12 : 0,
    w = s * 0.165;
  for (let i = 0; i < n; i++) {
    const v = (i - (n - 1) / 2) * w;
    if (liegend) stab(c, x, y + v + ab, l, d, true, mini);
    else stab(c, x + v, y + ab, l - ab, d, false, mini);
  }
  if (z <= 5) return;
  // Das quer gelegte Stäbchen zählt fünf
  if (liegend) stab(c, x, y + ab - ((n - 1) / 2) * w - s * 0.23, s * 0.34, d, false, mini);
  else stab(c, x, y + ab - (l - ab) / 2 - d * 0.6, l, d, true, mini);
}

/* ---- Maya ---- */
function maya(c: C, x: number, y: number, s: number, z: number): void {
  const p = z % 5,
    q = Math.floor(z / 5),
    hoehe = q * 0.2 + (p ? 0.24 : 0),
    r = s * 0.085,
    farbe = '#7a2418';
  if (!z) {
    // Muschel für die leere Stelle
    c.strokeStyle = farbe;
    c.lineWidth = Math.max(0.8, s * 0.045);
    c.beginPath();
    c.ellipse(x, y, s * 0.42, s * 0.21, 0, 0, 7);
    c.stroke();
    c.save();
    c.clip();
    for (const v of [-0.62, -0.42, -0.22]) {
      c.beginPath();
      c.ellipse(x + v * s, y, s * 0.42, s * 0.3, 0, -1.2, 1.2);
      c.stroke();
    }
    c.restore();
    return;
  }
  let v = y - (hoehe / 2) * s;
  if (p) {
    for (let i = 0; i < p; i++) scheibe(c, x + (i - (p - 1) / 2) * s * 0.26, v + r, r, farbe);
    v += s * 0.24;
  }
  for (let i = 0; i < q; i++) {
    c.fillStyle = farbe;
    c.beginPath();
    c.roundRect(x - s * 0.52, v + i * s * 0.2 + s * 0.02, s * 1.04, s * 0.13, s * 0.05);
    c.fill();
  }
}

/* ---- Quipu ---- */
function schnur(c: C, x: number, y0: number, y1: number, d: number, farbe: string, dunkel: string): void {
  c.save();
  c.fillStyle = farbe;
  c.fillRect(x - d / 2, y0, d, y1 - y0);
  c.beginPath();
  c.rect(x - d / 2, y0, d, y1 - y0);
  c.clip();
  for (let y = y0 - d; y < y1 + d; y += d * 0.7)
    strich(
      c,
      [
        [x - d / 2, y + d * 0.55],
        [x + d / 2, y],
      ],
      dunkel,
      Math.max(0.6, d * 0.14),
    );
  c.restore();
}
/** Wulst eines Knotens mit Licht von links oben */
function wulst(c: C, x: number, y: number, rx: number, ry: number, farbe: string, dunkel: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(-0.2);
  c.fillStyle = farbe;
  c.strokeStyle = dunkel;
  c.lineWidth = Math.max(0.8, rx * 0.12);
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, 7);
  c.fill();
  c.stroke();
  c.fillStyle = 'rgba(255,248,226,.5)';
  c.beginPath();
  c.ellipse(-rx * 0.3, -ry * 0.34, rx * 0.4, ry * 0.24, 0, 0, 7);
  c.fill();
  c.restore();
}
/** Ein einfacher Knoten, oder ein langer mit mehreren Windungen */
function knoten(c: C, x: number, y: number, d: number, farbe: string, dunkel: string, windungen = 1): void {
  if (windungen === 1) return wulst(c, x, y, d * 1.35, d * 0.8, farbe, dunkel);
  for (let i = 0; i < windungen; i++)
    wulst(c, x, y + (i - (windungen - 1) / 2) * d * 0.72, d * 1.25, d * 0.44, farbe, dunkel);
}
function achterknoten(c: C, x: number, y: number, d: number, farbe: string, dunkel: string): void {
  for (const [r, w] of [
    [d * 0.72, dunkel],
    [d * 0.46, farbe],
  ] as const)
    for (const seite of [-1, 1]) {
      c.strokeStyle = w;
      c.lineWidth = r;
      c.beginPath();
      c.ellipse(x, y + seite * d * 0.78, d * 0.95, d * 0.66, 0, 0, 7);
      c.stroke();
    }
}

/** Zeichnet die Zahl in den Kasten und gibt zurück, wo welche Stelle liegt */
export function zeichneZahl(
  c: C,
  id: SystemId,
  st: readonly Stelle[],
  k: Kasten,
  w: Zeichenwahl = {},
): Kasten[] {
  const { mini, werte, gewaehlt, offen } = w,
    n = st.length,
    m: Kasten = { ...k, h: k.h - (mini ? 0 : 34) },
    teile: Teil[] = [];
  const mitteX = m.x + m.b / 2,
    mitteY = m.y + m.h / 2,
    textY = k.y + k.h - 9;
  const frei = (i: number): boolean => !!offen && i === 0;
  /** Nimmt eine Stelle in einer Zeile auf */
  const spalte = (x: number, b: number, rand: number, male: () => void): void =>
    void teile.push({
      feld: { x: x - rand, y: m.y, b: b + 2 * rand, h: m.h },
      male,
      wo: { x: x + b / 2, y: textY, mitte: true },
      kern: [x + b / 2, mitteY],
    });

  if (id === 'keil') {
    blatt(c, m, '#b8946a', '#d8b98d', '#8d6c49', 20, 0.022, mini);
    const abstand = 0.42,
      breite = st.map((q) => Math.max(0.42, keilbreite(q.ziffer))),
      summe = breite.reduce((a, q) => a + q, 0) + (n - 1) * abstand,
      s = Math.min(m.h * 0.6, (m.b * 0.86) / Math.max(1.4, summe));
    let x = mitteX - (summe * s) / 2;
    st.forEach((q, i) => {
      const b = breite[i]! * s,
        x0 = x + (b - keilbreite(q.ziffer) * s) / 2;
      spalte(x, b, (abstand * s) / 2, () => keilziffer(c, x0, mitteY, s, q.ziffer));
      x += b + abstand * s;
    });
  } else if (id === 'aegypten') {
    blatt(c, m, '#d3b77c', '#e6d09c', '#b7985c', 3, 0, mini);
    if (!mini) {
      c.save();
      c.globalAlpha = 0.13;
      for (let y = m.y + 5; y < m.y + m.h; y += 7)
        strich(
          c,
          [
            [m.x, y],
            [m.x + m.b, y + Math.sin(y) * 1.5],
          ],
          '#6b4a1c',
          1,
        );
      for (let x = m.x + 9; x < m.x + m.b; x += 23)
        strich(
          c,
          [
            [x, m.y],
            [x + Math.sin(x) * 2, m.y + m.h],
          ],
          '#fff3cf',
          2,
        );
      c.restore();
    }
    // Eine Gruppe, die nicht vorkommt, steht auch nicht da. Zum Antippen bleibt ihr hier ein schmaler Platz.
    const da = st.map((q, i) => ({ q, i })).filter(({ q }) => q.ziffer || !mini),
      sp = da.map(({ q }) => (q.ziffer ? gitter(q.ziffer).sp * 0.78 : 0.5)),
      zl = Math.max(1, ...st.map((q) => gitter(q.ziffer).zl));
    const summe = sp.reduce((a, q) => a + q + 0.4, -0.4),
      s = Math.min((m.h * 0.84) / zl, (m.b * 0.92) / Math.max(2.4, summe), m.h * 0.42);
    let x = mitteX - (summe * s) / 2;
    da.forEach(({ q }, j) => {
      const g = gitter(q.ziffer),
        b = sp[j]! * s,
        x0 = x;
      spalte(x, b, 0.2 * s, () => {
        for (let l = 0; l < q.ziffer; l++) {
          const zeile = Math.floor(l / g.sp),
            inZeile = Math.min(g.sp, q.ziffer - zeile * g.sp);
          hieroglyphe(
            c,
            q.wert,
            x0 + b / 2 + ((l % g.sp) - (inZeile - 1) / 2) * 0.78 * s,
            mitteY + (zeile - (g.zl - 1) / 2) * s,
            s * 0.92,
          );
        }
      });
      x += b + 0.4 * s;
    });
  } else if (id === 'staebchen') {
    blatt(c, m, '#5c2f2a', '#74403a', '#3f1f1c', 4, 0, mini);
    const s = Math.min(m.h * 0.72, (m.b * 0.92) / Math.max(2, n)),
      x0 = mitteX - (n * s) / 2;
    st.forEach((q, i) => {
      const x = x0 + i * s;
      strich(
        c,
        [
          [x + s * 0.02, mitteY - s * 0.54],
          [x + s * 0.98, mitteY - s * 0.54],
          [x + s * 0.98, mitteY + s * 0.54],
          [x + s * 0.02, mitteY + s * 0.54],
        ],
        'rgba(240,220,174,.24)',
        1,
        [],
        true,
      );
      // Einer stehen, Zehner liegen, Hunderter stehen wieder: So verschwimmen die Stellen nicht
      spalte(x, s, 0, () => staebchen(c, x + s / 2, mitteY, s * 0.92, q.ziffer, (n - 1 - i) % 2 === 1, mini));
    });
  } else if (id === 'maya') {
    const b = Math.min(m.b, k.h * (mini ? 1 : 0.82)),
      f = { x: mitteX - b / 2, y: k.y, b, h: k.h - (mini ? 0 : 8) };
    blatt(c, f, '#e2d6b8', '#f1e8d0', '#c7b68f', 4, 0, mini);
    const zh = (f.h * 0.94) / Math.max(2, n),
      s = Math.min(zh * 0.98, f.b * 0.62),
      oben = f.y + (f.h - n * zh) / 2;
    st.forEach((q, i) => {
      const y = oben + (i + 0.5) * zh;
      if (i && !mini)
        strich(
          c,
          [
            [f.x + f.b * 0.1, y - zh / 2],
            [f.x + f.b * 0.9, y - zh / 2],
          ],
          'rgba(122,36,24,.25)',
          1,
        );
      teile.push({
        feld: { x: f.x, y: y - zh / 2, b: f.b, h: zh },
        male: () => maya(c, mitteX, y, s, q.ziffer),
        wo: { x: f.x + f.b + 18, y, mitte: false },
        kern: [mitteX, y],
      });
    });
  } else if (id === 'quipu') {
    const y0 = k.y + k.h * 0.07,
      y1 = k.y + k.h * (mini ? 1 : 0.98),
      dick = Math.max(mini ? 3 : 6, Math.min(k.h * 0.026, 15)),
      F = '#dccaa6',
      D = '#5f4c2e',
      weit = Math.min(k.b * 0.48, k.h * 0.95);
    // Hauptschnur und die Schnüre der Nachbarn
    if (!mini)
      for (const [dx, f, d, l] of [
        [-0.88, '#6b5a45', '#40352a', 0.72],
        [-0.6, '#8a6f52', '#54422f', 0.9],
        [-0.32, '#5a4c40', '#372e27', 0.62],
        [0.88, '#7d5a44', '#4b3528', 0.84],
      ] as const) {
        const z = zufall(Math.round(dx * 100) + 97),
          X = mitteX + dx * weit;
        c.save();
        c.globalAlpha = 0.45;
        schnur(c, X, y0, y0 + (y1 - y0) * l, dick * 0.62, f, d);
        for (let j = 0; j < 3; j++)
          for (let i = 0, a = Math.floor(z() * 5); i < a; i++)
            knoten(c, X, y0 + (y1 - y0) * (0.16 + j * 0.17) + i * dick * 1.05, dick * 0.62, f, d);
        c.restore();
      }
    c.save();
    c.translate(mitteX, y0);
    c.rotate(-Math.PI / 2);
    schnur(c, 0, -weit, weit, dick * 1.35, '#a8906a', '#5d4b32');
    c.restore();
    schnur(c, mitteX, y0, y1, dick * (mini ? 0.5 : 0.72), '#b9a47c', '#6d5836');
    knoten(c, mitteX, y0, dick, F, D);
    const anfang = y0 + dick * 2.6,
      zh = (y1 - anfang - dick) / n;
    st.forEach((q, i) => {
      const y = anfang + (i + 0.5) * zh,
        eng = Math.min(dick * 1.7, (zh * 0.94) / Math.max(mini ? 1 : 5, q.ziffer));
      const male = (): void => {
        if (q.wert > 1)
          for (let j = 0; j < q.ziffer; j++)
            knoten(c, mitteX, y + (j - (q.ziffer - 1) / 2) * eng, Math.min(dick, eng * 0.62), F, D);
        else if (q.ziffer === 1) achterknoten(c, mitteX, y, Math.min(dick * 0.9, zh * 0.26), F, D);
        else if (q.ziffer)
          knoten(c, mitteX, y, Math.min(dick, (zh * 0.94) / (q.ziffer * 0.72)), F, D, q.ziffer);
      };
      teile.push({
        feld: { x: mitteX - 34, y: y - zh / 2, b: 68, h: zh },
        male,
        wo: { x: mitteX + dick * 1.4 + 22, y, mitte: false },
        kern: [mitteX, y],
      });
    });
  } else if (id === 'binaer') {
    const s = Math.min(m.h * 0.42, (m.b * 0.98) / Math.max(4, n)),
      x0 = mitteX - (n * s) / 2,
      r = s * 0.42;
    st.forEach((q, i) => {
      const x = x0 + (i + 0.5) * s;
      teile.push({
        feld: { x: x - s / 2, y: mitteY - s, b: s, h: 2 * s },
        male: () => {
          c.fillStyle = q.ziffer ? TISCH.kreide : TISCH.feld2;
          c.fillRect(x - r, mitteY - r, 2 * r, 2 * r);
          strich(
            c,
            [
              [x - r, mitteY - r],
              [x + r, mitteY - r],
              [x + r, mitteY + r],
              [x - r, mitteY + r],
            ],
            q.ziffer ? TISCH.kreide : TISCH.hell,
            mini ? 0.7 : 1.5,
            [],
            true,
          );
          if (!mini && !frei(i))
            schreib(c, String(q.ziffer), x, mitteY, {
              g: Math.min(34, s * 0.44),
              mitte: true,
              fett: 640,
              farbe: q.ziffer ? '#1b2025' : TISCH.leise,
            });
        },
        wo: { x, y: mitteY + r + (n > 8 ? 15 : 20), mitte: true },
        kern: [x, mitteY],
      });
    });
  } else {
    blatt(c, m, '#e4e8e5', '#f2f4f2', '#cfd6d2', 3, 0, mini);
    const s = Math.min(m.h * 0.74, (m.b * 0.86) / Math.max(1.6, n * 0.64)),
      x0 = mitteX - (n * s * 0.64) / 2;
    st.forEach((q, i) => {
      const x = x0 + (i + 0.5) * s * 0.64;
      spalte(x - s * 0.32, s * 0.64, 0, () => {
        if (!frei(i))
          schreib(c, String(q.ziffer), x, mitteY, { g: s, mitte: true, fett: 560, farbe: '#1b2025' });
      });
    });
  }

  // Bei vielen Stellen bleibt nur Platz für den Stellenwert selbst
  const knapp = id === 'binaer';
  teile.forEach((t, i) => {
    const q = st[i]!,
      an = gewaehlt === i,
      weg = w.rueck?.(i, t.feld);
    if (an) {
      const f = t.feld;
      c.fillStyle =
        id === 'keil' || id === 'aegypten' || id === 'maya' || id === 'ziffern'
          ? 'rgba(20,14,8,.09)'
          : 'rgba(228,232,229,.09)';
      c.fillRect(f.x, f.y, f.b, f.h);
    }
    c.save();
    if (weg) c.translate(weg[0], weg[1]);
    if (!(frei(i) && id === 'maya')) t.male();
    c.restore();
    const hell = id === 'keil' || id === 'aegypten' || id === 'maya' || id === 'ziffern';
    if (!mini && (frei(i) || (id === 'aegypten' && !q.ziffer))) {
      const [x, y] = t.kern,
        a = Math.min(9, t.feld.b * 0.2),
        f = hell ? 'rgba(40,28,16,.42)' : TISCH.leise;
      strich(
        c,
        [
          [x - a, y],
          [x + a, y],
        ],
        f,
        2,
      );
      strich(
        c,
        [
          [x, y - a],
          [x, y + a],
        ],
        f,
        2,
      );
    }
    if (werte && !frei(i))
      schreib(c, knapp ? gross(q.wert) : `${gross(q.ziffer)} × ${gross(q.wert)}`, t.wo.x, t.wo.y, {
        g: knapp ? Math.min(14, Math.max(8.5, t.feld.b * 0.34)) : 14,
        mitte: t.wo.mitte,
        farbe: an ? TISCH.kreide : TISCH.leise,
        fett: an ? 660 : 460,
      });
  });
  return teile.map((t) => t.feld);
}
