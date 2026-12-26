/** Zeichnet Kartenkette, Webfach und Stoff. Der Stoff entsteht Reihe um Reihe aus vorgezeichneten Streifen. */
import { weich } from '../../core/zahlen.ts';
import { TISCH, scheibe, schreib, strich } from '../flaeche.tsx';
import { aus, lose, steigt, zuLang, type Muster } from '../modelle/weben.ts';

const PAPPE = '#cbb588',
  PAPPE_ALT = '#8f805f',
  LOCH = '#14181b',
  GARN = '#ddd5c2',
  GARN_TIEF = '#7d776a',
  HOLZ = '#a9773f';

export interface Webreihe {
  z: number;
  n: number;
}
export interface Webstand {
  muster: Muster;
  /** gewebte Reihen, die neueste zuerst */
  reihen: Webreihe[];
  /** nächste Karte, von unten nach oben */
  karte: number;
  /** Fortschritt des laufenden Schusses 0…1 */
  q: number;
  /** Richtung des Schiffchens */
  hin: boolean;
  wenden: boolean;
  /** Zugprobe: Fortschritt 0…1, danach bleibt das Ergebnis stehen */
  zug: number | null;
  marke: [number, number] | null;
}
export interface Rahmen {
  eng: boolean;
  /** Karten: Ecke, Zellmaß, gezeigte Stellen je Richtung */
  kx: number;
  ky: number;
  kz: number;
  sicht: number;
  /** Stoff: Ecke, Breite, Höhe, Fadenabstand, Höhe des Fachs, sichtbare Reihen */
  sx: number;
  sy: number;
  sb: number;
  sh: number;
  p: number;
  fach: number;
  reihen: number;
}
export function rahmen(b: number, h: number, n: number): Rahmen {
  const eng = b < 560,
    sicht = n === 16 ? 16 : n === 5 ? 10 : 8,
    rand = eng ? 12 : 40,
    breit = eng ? b * 0.63 : Math.min(b * 0.46, 480);
  const kz = Math.min((breit - rand - (eng ? 10 : 22)) / sicht, (h - (eng ? 24 : 120)) / sicht),
    kx = rand + (eng ? 4 : 14),
    ky = (h - kz * sicht) / 2 - (eng ? 0 : 14);
  const p = eng ? 6 : 11,
    sx = kx + kz * sicht + (eng ? 22 : 62),
    sb = Math.floor((b - sx - (eng ? 10 : 40)) / p) * p,
    sy = eng ? 8 : 26,
    sh = h - sy - (eng ? 8 : 26),
    fach = eng ? 48 : 104;
  return { eng, kx, ky, kz, sicht, sx, sy, sb, sh, p, fach, reihen: Math.ceil((sh - fach) / p) };
}
/** Welche Stelle der Karten liegt unter dem Zeiger? */
export function stelle(R: Rahmen, x: number, y: number): [number, number] | null {
  const i = Math.floor((x - R.kx) / R.kz),
    j = Math.floor((y - R.ky) / R.kz);
  return i >= 0 && j >= 0 && i < R.sicht && j < R.sicht ? [i, j] : null;
}

const streifen = new Map<string, HTMLCanvasElement>();
/** Eine Reihe Stoff als fertiges Bild. Was darüber und darunter liegt, bestimmt die Schatten der Kettfäden */
function reihenbild(
  m: Muster,
  y: number,
  kette: number,
  schuss: boolean,
  faeden: number,
  p: number,
  dpr: number,
  farbe: string,
): HTMLCanvasElement {
  const n = m.n,
    q = (k: number): number => m.z[((k % n) + n) % n]!,
    key = `${n}|${q(y)}|${q(y - 1)}|${q(y + 1)}|${kette}|${schuss}|${faeden}|${p}|${dpr}|${farbe}`;
  const da = streifen.get(key);
  if (da) return da;
  if (streifen.size > 400) streifen.clear();
  const cv = document.createElement('canvas'),
    g = p * dpr;
  cv.width = Math.round(faeden * g);
  cv.height = Math.round(g);
  const c = cv.getContext('2d')!;
  const oben = (x: number, k: number): boolean =>
    schuss || (steigt(m, x, k) && !((kette >> (((x % n) + n) % n)) & 1));
  for (let x = 0; x < faeden; x++) {
    const X = x * g;
    if (oben(x, y)) {
      c.fillStyle = GARN;
      c.fillRect(X + g * 0.05, 0, g * 0.9, g);
      c.fillStyle = 'rgba(255,255,255,.5)';
      c.fillRect(X + g * 0.27, 0, g * 0.2, g);
      c.fillStyle = 'rgba(20,16,8,.26)';
      c.fillRect(X + g * 0.74, 0, g * 0.21, g);
      c.fillStyle = 'rgba(12,10,6,.42)';
      if (!oben(x, y - 1)) c.fillRect(X + g * 0.05, 0, g * 0.9, g * 0.2);
      if (!oben(x, y + 1)) c.fillRect(X + g * 0.05, g * 0.8, g * 0.9, g * 0.2);
    } else {
      c.fillStyle = farbe;
      c.fillRect(X, g * 0.05, g, g * 0.9);
      c.fillStyle = 'rgba(255,255,255,.34)';
      c.fillRect(X, g * 0.24, g, g * 0.18);
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.fillRect(X, g * 0.72, g, g * 0.23);
      c.fillStyle = 'rgba(0,0,0,.46)';
      if (oben(x - 1, y)) c.fillRect(X, g * 0.05, g * 0.2, g * 0.9);
      if (oben(x + 1, y)) c.fillRect(X + g * 0.8, g * 0.05, g * 0.2, g * 0.9);
    }
  }
  streifen.set(key, cv);
  return cv;
}

export function zeichne(c: CanvasRenderingContext2D, b: number, h: number, w: Webstand, farbe: string): void {
  const R = rahmen(b, h, w.muster.n);
  c.fillStyle = TISCH.grund;
  c.fillRect(0, 0, b, h);
  karten(c, R, w);
  // Die Rückseite zeigt dasselbe Gewebe gespiegelt, und wo vorn die Kette liegt, liegt hinten der Schuss
  stoff(
    c,
    R,
    w.wenden
      ? {
          ...w,
          muster: kehrseite(w.muster),
          reihen: w.reihen.map((r) => ({
            n: r.n,
            z: kehrseite({ n: r.n, z: Array.from({ length: r.n }, () => r.z) }).z[0]!,
          })),
          hin: !w.hin,
        }
      : w,
    farbe,
  );
}

const kehrseite = (m: Muster): Muster => aus(m.n, (x, y) => !steigt(m, m.n - 1 - x, y));

function karten(c: CanvasRenderingContext2D, R: Rahmen, w: Webstand): void {
  const { n } = w.muster,
    { kx, ky, kz, sicht } = R,
    rand = R.eng ? 4 : 14,
    luft = R.eng ? 1.5 : 3;
  // Schnüre, die die Karten zur Kette nähen
  for (const x of [kx + kz * 0.5, kx + kz * (sicht - 0.5)])
    strich(
      c,
      [
        [x, ky - (R.eng ? 8 : 26)],
        [x, ky + kz * sicht + (R.eng ? 8 : 26)],
      ],
      '#6d5f45',
      R.eng ? 1.5 : 2.5,
    );
  for (let y = 0; y < sicht; y++) {
    const erste = y < n,
      Y = ky + y * kz;
    c.fillStyle = erste ? PAPPE : PAPPE_ALT;
    c.fillRect(kx - rand, Y + luft / 2, kz * sicht + rand * 2, kz - luft);
    for (let x = 0; x < sicht; x++) {
      const X = kx + (x + 0.5) * kz,
        heft = erste && x < n;
      if (steigt(w.muster, x, y)) scheibe(c, X, Y + kz / 2, kz * 0.31, LOCH);
      else scheibe(c, X, Y + kz / 2, Math.max(0.9, kz * 0.055), heft ? '#7e6c45' : '#5f543c');
      if (!heft && erste) {
        // Rechts vom Rapport ist die Karte nur Wiederholung
        c.fillStyle = 'rgba(27,32,37,.34)';
        c.fillRect(X - kz / 2, Y + luft / 2, kz + (x === sicht - 1 ? rand : 0), kz - luft);
      }
    }
  }
  if (n < sicht) {
    c.strokeStyle = TISCH.weiss;
    c.lineWidth = 2;
    c.strokeRect(kx - 1, ky - 1, n * kz + 2, n * kz + 2);
  }
  // Die Karte, die gerade abgetastet wird
  const a = w.karte % sicht,
    Y = ky + (sicht - 1 - a) * kz;
  c.fillStyle = TISCH.weiss;
  c.beginPath();
  const X = kx + kz * sicht + rand + (R.eng ? 3 : 8),
    d = R.eng ? 5 : 9;
  c.moveTo(X, Y + kz / 2);
  c.lineTo(X + d, Y + kz / 2 - d * 0.75);
  c.lineTo(X + d, Y + kz / 2 + d * 0.75);
  c.fill();
  if (w.marke) {
    c.strokeStyle = LOCH;
    c.lineWidth = 5;
    c.strokeRect(kx + w.marke[0] * kz + 2, ky + w.marke[1] * kz + 2, kz - 4, kz - 4);
    c.strokeStyle = TISCH.weiss;
    c.lineWidth = 2;
    c.strokeRect(kx + w.marke[0] * kz + 2, ky + w.marke[1] * kz + 2, kz - 4, kz - 4);
  }
  if (R.eng) return;
  const yl = ky + kz * sicht + 46;
  scheibe(c, kx - 6, yl, 6, LOCH, PAPPE, 2);
  const l = schreib(c, 'Loch: Kettfaden steigt', kx + 8, yl, { farbe: TISCH.leise });
  // Wird es neben dem Stoff zu schmal, rückt der zweite Eintrag eine Zeile tiefer
  const zwei = 'kein Loch: er bleibt unten',
    neben = kx + l + 52 + c.measureText(zwei).width < R.sx - 10,
    x2 = neben ? kx + l + 52 : kx + 8,
    y2 = neben ? yl : yl + 20;
  scheibe(c, neben ? x2 - 12 : kx - 6, y2, 2.4, PAPPE);
  schreib(c, zwei, x2, y2, { farbe: TISCH.leise });
}

function stoff(c: CanvasRenderingContext2D, R: Rahmen, w: Webstand, farbe: string): void {
  const { sx, sy, sb, sh, p, fach } = R,
    faeden = Math.round(sb / p),
    dpr = Math.min(window.devicePixelRatio || 1, 2),
    kante = sy + fach,
    n = w.muster.n;
  const jetzt = n - 1 - (w.karte % n),
    offen = w.q < 0.72 ? 1 : 1 - weich((w.q - 0.72) / 0.14) * (1 - weich((w.q - 0.9) / 0.1));
  c.save();
  c.beginPath();
  c.rect(sx - (R.eng ? 8 : 34), sy, sb + (R.eng ? 16 : 68), sh);
  c.clip();
  // Das Fach: gesenkte Fäden, Schiffchen, gehobene Fäden
  const oben = (x: number): boolean => steigt(w.muster, x, jetzt),
    mitte = kante - fach * 0.5,
    faden = (x: number, hoch: boolean): void => {
      const X = sx + (x + 0.5) * p,
        d = p * (hoch ? 0.62 + 0.2 * offen : 0.62 - 0.14 * offen);
      c.fillStyle = hoch ? GARN : GARN_TIEF;
      c.fillRect(X - d / 2, sy, d, fach);
    };
  c.fillStyle = TISCH.schatten;
  c.fillRect(sx, sy, sb, fach);
  for (let x = 0; x < faeden; x++) if (!oben(x)) faden(x, false);
  const t = weich(w.q / 0.7),
    sl = R.eng ? 34 : 92,
    dick = R.eng ? 9 : 19,
    lauf = sx - sl * 0.6 + t * (sb + sl * 1.2),
    X = w.hin ? lauf : 2 * sx + sb - lauf,
    y0 = mitte + weich((w.q - 0.72) / 0.18) * (kante - mitte);
  if (w.q > 0)
    strich(
      c,
      [
        [w.hin ? sx : sx + sb, y0],
        [w.q > 0.7 ? (w.hin ? sx + sb : sx) : X, y0],
      ],
      farbe,
      p * 0.7,
    );
  if (w.q < 0.72) {
    c.fillStyle = HOLZ;
    c.beginPath();
    c.moveTo(X - sl / 2, mitte);
    c.quadraticCurveTo(X - sl * 0.3, mitte - dick * 0.62, X, mitte - dick * 0.56);
    c.quadraticCurveTo(X + sl * 0.3, mitte - dick * 0.62, X + sl / 2, mitte);
    c.quadraticCurveTo(X + sl * 0.3, mitte + dick * 0.62, X, mitte + dick * 0.56);
    c.quadraticCurveTo(X - sl * 0.3, mitte + dick * 0.62, X - sl / 2, mitte);
    c.fill();
    c.fillStyle = farbe;
    c.fillRect(X - sl * 0.2, mitte - dick * 0.26, sl * 0.4, dick * 0.52);
  }
  for (let x = 0; x < faeden; x++)
    if (oben(x)) {
      const Xf = sx + (x + 0.5) * p;
      if (Math.abs(Xf - X) < sl / 2 && w.q < 0.72) {
        c.fillStyle = 'rgba(0,0,0,.4)';
        c.fillRect(Xf + p * 0.3, mitte - dick * 0.5, p * 0.3, dick);
      }
      faden(x, true);
    }
  c.fillStyle = 'rgba(0,0,0,.35)';
  c.fillRect(sx, kante - 4, sb, 4);

  // Zugprobe: Was nicht eingebunden ist, rutscht heraus
  const zug = w.zug,
    frei = zug === null ? null : lose(w.muster),
    z = zug ?? 0;
  const ruck = frei ? 0 : Math.sin(Math.PI * Math.min(1, z)) * 0.03,
    dehn = 1 + ruck;
  c.save();
  c.translate(sx + sb / 2, 0);
  c.scale(dehn, 1);
  c.translate(-sx - sb / 2, 0);
  const anschlag = w.q > 0.9 ? (w.q - 0.9) * 10 * p : 0;
  const sicht = Math.min(w.reihen.length, R.reihen);
  // Kettfäden, die noch auf Schuss warten
  c.fillStyle = TISCH.schatten;
  c.fillRect(sx, kante, sb, sh - fach);
  for (let x = 0; x < faeden; x++) {
    c.fillStyle = GARN_TIEF;
    c.fillRect(
      sx + (x + 0.25) * p,
      kante + sicht * p + anschlag,
      p * 0.5,
      Math.max(0, sh - fach - sicht * p),
    );
  }
  for (let k = 0; k < sicht; k++) {
    const r = w.reihen[k]!,
      m = stoffreihe(w, k),
      Y = kante + k * p + anschlag;
    const lz = frei && r.n === n && m.z[1] === w.muster.z[(((jetzt + 1 + k) % n) + n) % n];
    const kl = lz ? frei.kette : 0,
      sl_ = lz ? !!((frei.schuss >> ((jetzt + 1 + k) % n)) & 1) : false;
    c.drawImage(reihenbild(m, 1, kl, sl_, faeden, p, dpr, farbe), sx, Y, sb, p + 0.4);
    if (sl_) {
      const s = (k % 2 ? 1 : -1) * z * z * sb * 0.82;
      strich(
        c,
        [
          [sx + s, Y + p / 2 + z * 5],
          [sx + sb * 0.5 + s, Y + p / 2 + z * (6 + (k % 3) * 7)],
          [sx + sb + s, Y + p / 2 + z * 4],
        ],
        farbe,
        p * 0.8,
      );
    }
  }
  if (frei?.kette)
    for (let x = 0; x < faeden; x++)
      if ((frei.kette >> (x % n)) & 1)
        strich(
          c,
          [
            [sx + (x + 0.5) * p, kante + z * z * sh * 0.66],
            [sx + (x + 0.5) * p + z * ((x % 5) - 2) * 3, sy + sh + z * z * sh],
          ],
          GARN,
          p * 0.8,
        );
  if (zug !== null && !frei) schlaufen(c, R, w, Math.min(1, z), jetzt, farbe);
  c.restore();
  c.restore();
  // Zwei Klemmen ziehen am Rand
  if (zug !== null && z < 1)
    for (const s of [-1, 1]) {
      const X0 = s < 0 ? sx : sx + sb,
        Y = kante + (sh - fach) * 0.4,
        weg = Math.sin(Math.PI * z) * (R.eng ? 5 : 16) * s;
      c.fillStyle = TISCH.hell;
      c.fillRect(
        X0 + weg - (s < 0 ? (R.eng ? 7 : 16) : 0),
        Y - (R.eng ? 26 : 60),
        R.eng ? 7 : 16,
        R.eng ? 52 : 120,
      );
    }
}
/** Gewebte Reihe k mit ihren Nachbarn als Muster aus drei Zeilen, damit die Schatten stimmen */
function stoffreihe(w: Webstand, k: number): Muster {
  const r = w.reihen[k]!,
    um = [w.reihen[k - 1] ?? r, r, w.reihen[k + 1] ?? r].map((q) => (q.n === r.n ? q.z : r.z));
  // steigt() rechnet beide Richtungen modulo n; die drei Zeilen stehen deshalb vorn
  return { n: r.n, z: [...um, ...Array.from({ length: Math.max(0, r.n - 3) }, () => r.z)] };
}

function schlaufen(
  c: CanvasRenderingContext2D,
  R: Rahmen,
  w: Webstand,
  z: number,
  jetzt: number,
  farbe: string,
): void {
  const { n } = w.muster,
    { sx, sy, sb, p, fach } = R,
    kante = sy + fach,
    faeden = Math.round(sb / p),
    sicht = Math.min(w.reihen.length, R.reihen);
  for (const f of zuLang(w.muster).filter((s) => s.vorn && s.l < Infinity)) {
    if (f.schuss)
      for (let k = (((f.i - jetzt - 1) % n) + n) % n; k < sicht; k += n)
        for (let x = f.von - n; x < faeden; x += n) {
          const X0 = sx + x * p,
            X1 = X0 + f.l * p,
            Y = kante + (k + 0.5) * p;
          if (X1 <= sx || X0 >= sx + sb) continue;
          schlaufe(c, X0, Y, X1, Y, 0, f.l * p * 0.42 * z, farbe, p);
        }
    else
      for (let x = f.i; x < faeden; x += n)
        for (let k = ((((f.von - jetzt - 1) % n) + n) % n) - n; k < sicht; k += n) {
          const Y0 = kante + k * p,
            Y1 = Y0 + f.l * p,
            X = sx + (x + 0.5) * p;
          if (Y1 <= kante) continue;
          schlaufe(c, X, Math.max(kante, Y0), X, Y1, f.l * p * 0.42 * z, 0, GARN, p);
        }
  }
}
function schlaufe(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  dx: number,
  dy: number,
  farbe: string,
  p: number,
): void {
  for (const [f, d, s] of [
    ['rgba(0,0,0,.5)', p * 1.05, 2],
    [farbe, p * 0.72, 0],
  ] as const) {
    c.strokeStyle = f;
    c.lineWidth = d;
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2 + dx * 2 + s, (y0 + y1) / 2 + dy * 2 + s, x1, y1);
    c.stroke();
  }
}
