import { zufall } from '../core/zufall.ts';
import type { Schicht } from './typen.ts';

/** Dicke einer Schicht: je mehr Menschen, desto mächtiger */
export const dicke = (m: number): number => 0.45 + Math.log10(Math.max(10, m) / 10);
/** Grenzen der Schichten von 0 bis 1 */
export function grenzen(l: readonly Schicht[]): number[] {
  const d = l.map((s) => dicke(s.m)),
    g = d.reduce((a, b) => a + b, 0) || 1,
    aus = [0];
  for (const x of d) aus.push(aus.at(-1)! + x / g);
  return aus;
}
export const schichtBei = (l: readonly Schicht[], t: number): number => {
  const g = grenzen(l);
  return Math.min(l.length - 1, Math.max(0, g.findIndex((x) => x > t) - 1));
};

type Block = (x: number, y: number, w: number, t: number) => void;
/** Eine Schicht von `a` bis `a + d`; `block` übersetzt Länge und Breite in die Lage im Bild */
function schicht(
  c: CanvasRenderingContext2D,
  block: Block,
  a: number,
  d: number,
  breite: number,
  s: Schicht,
  i: number,
  farbe: string,
): void {
  const z = zufall(i * 7 + 3);
  c.fillStyle = farbe;
  c.globalAlpha = 1;
  block(a, 0, d + 0.6, breite);
  // Körner: jede Schicht hat ihr eigenes Muster
  for (let n = 0, m = Math.min(420, Math.ceil((d * breite) / 26)); n < m; n++) {
    c.fillStyle = z() < 0.5 ? '#000' : '#fff';
    c.globalAlpha = z() * 0.22;
    const r = 1.2 + z() * 3.4;
    block(a + z() * Math.max(0, d - r), z() * breite, Math.min(r * (0.6 + z()), d), r);
  }
  if (s.not === 'hunger') {
    c.globalAlpha = 0.78;
    c.fillStyle = '#0d1013';
    block(a + d * 0.2, 0, Math.max(1, d * 0.6), breite);
  }
  if (s.not === 'seuche') {
    c.globalAlpha = 0.85;
    c.fillStyle = '#f2f4f2';
    for (let n = 0; n < breite / 5; n++)
      block(a + d * (0.2 + 0.5 * z()), n * 5 + z() * 3, Math.min(2, d * 0.6), 2);
  }
  c.globalAlpha = 0.5;
  c.fillStyle = '#0d1013';
  if (d > 2.5) block(a + d - 0.5, 0, 1, breite);
  c.globalAlpha = 1;
}

/**
 * Zeichnet den Bohrkern des Tals als Streifen. Farbe: Zeit der jüngsten Fertigkeit. Dunkle Bänder:
 * Hunger. Helle Sprenkel: Seuche.
 */
export function zeichneKern(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  l: readonly Schicht[],
  farbe: (k: number) => string,
): void {
  c.clearRect(0, 0, b, h);
  const g = grenzen(l);
  l.forEach((s, i) =>
    schicht(
      c,
      (x, y, w, t) => c.fillRect(x, y, w, t),
      g[i]! * b,
      (g[i + 1]! - g[i]!) * b,
      h,
      s,
      i,
      farbe(s.k),
    ),
  );
}

/** Der stehende Kern: jüngste Schicht oben, `je` Pixel je Dickeneinheit. Liefert die Höhe der obersten Schicht. */
export function zeichneSaeule(
  c: CanvasRenderingContext2D,
  b: number,
  h: number,
  l: readonly Schicht[],
  farbe: (k: number) => string,
  je: number,
): number {
  const z = zufall(5);
  let y = 0;
  for (let i = l.length - 1; i >= 0 && y < h; i--) {
    const d = dicke(l[i]!.m) * je,
      oben = y;
    schicht(
      c,
      (x, q, w, t) => c.fillRect(q, oben + d - (x - oben) - w, t, w),
      oben,
      d,
      b,
      l[i]!,
      i,
      farbe(l[i]!.k),
    );
    y += d;
  }
  // Darunter Feuerstein: die Millionen Jahre davor
  c.fillStyle = '#343b42';
  c.fillRect(0, y, b, h);
  for (let n = 0; n < (b * (h - y)) / 70; n++) {
    const q = z();
    c.fillStyle = q < 0.55 ? '#1b2025' : q < 0.93 ? '#56606a' : '#97a29f';
    c.globalAlpha = 0.15 + z() * 0.5;
    c.fillRect(z() * b, y + z() * (h - y), 2 + z() * 13, 1 + z() * 5);
  }
  c.globalAlpha = 1;
  return l.length ? dicke(l.at(-1)!.m) * je : 0;
}
