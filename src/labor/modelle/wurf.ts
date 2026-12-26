/**
 * Speer aus der Hand, Speerschleuder und Bogen nach derselben Formel: Die Arbeit verteilt sich auf
 * das Geschoss und auf alles, was mitbewegt werden muss. Klopsteg nannte diesen Ballast beim Bogen
 * die virtuelle Masse; Cross fand beim Werfen dasselbe für Hand und Unterarm.
 *
 * Abgeglichen mit Messungen: 800 g aus der Hand geübt rund 17 m/s (Milks 2019), ungeübt 9,8 m/s,
 * 200 g mit der Schleuder ungeübt 16,2 m/s (Bebber 2023), selten über 35 m/s (Whittaker 2017).
 */
export type Geraet = 'hand' | 'schleuder' | 'bogen';
export type Werfer = 'neu' | 'geuebt';

/** Mitbewegte Masse in Kilogramm */
export const BALLAST: Record<Geraet, number> = { hand: 0.65, schleuder: 0.33, bogen: 0.02 };
/** Arbeit eines Wurfs in Joule */
export const WURFARBEIT: Record<Werfer, number> = { neu: 70, geuebt: 210 };
/** Voller Auszug der Sehne in Metern */
export const AUSZUG = 0.55;
/** Beschleunigungsweg der Hand */
const ARMWEG = 1.3;
/** So viel schneller als die Hand bewegt sich der Haken der Schleuder */
export const HEBEL = 1.6;
/** Was gebogenes Holz beim Zurückschnellen nicht wieder hergibt */
const INNERE_REIBUNG = 0.15;
const G = 9.81;

/** Zugkraft der Sehne; u ist der Auszug von 0 bis 1, `voll` die Kraft bei vollem Auszug */
export const zugkraft = (voll: number, u: number): number => voll * (1.15 * u - 0.15 * u * u);
/** Arbeit, die beim Spannen im Bogen steckt: die Fläche unter der Zugkraft */
export const spannarbeit = (voll: number, u: number): number =>
  voll * AUSZUG * (0.575 * u * u - 0.05 * u ** 3);

export interface Schuss {
  geraet: Geraet;
  werfer: Werfer;
  /** Masse des Geschosses in kg */
  m: number;
  /** Zugkraft des Bogens in Newton und Auszug 0 bis 1 */
  zug: number;
  u: number;
}
export const arbeit = (s: Schuss): number =>
  s.geraet === 'bogen' ? spannarbeit(s.zug, s.u) * (1 - INNERE_REIBUNG) : WURFARBEIT[s.werfer];
/** Anteil der Arbeit, der im Geschoss landet */
export const anteil = (g: Geraet, m: number): number => m / (m + BALLAST[g]);
export const tempo = (s: Schuss): number => Math.sqrt((2 * arbeit(s)) / (s.m + BALLAST[s.geraet]));
/** So lange wird das Geschoss beschleunigt, in Sekunden */
export function dauer(s: Schuss): number {
  const v = Math.max(0.1, tempo(s));
  // Die Bogenkraft fällt bis null ab wie bei einer Viertelschwingung, der Arm schiebt gleichmäßig
  return s.geraet === 'bogen'
    ? ((Math.PI / 2) * AUSZUG * s.u) / v
    : (2 * ARMWEG) / (s.geraet === 'schleuder' ? v / HEBEL : v);
}

/** Schaftlänge und Durchmesser für eine Masse: schwere Speere sind länger und dicker */
export const laenge = (m: number): number => 0.8 * (m / 0.025) ** 0.28;
export const durchmesser = (m: number): number => Math.sqrt((4 * m) / (Math.PI * 600 * laenge(m)));
export const hoeheVon = (g: Geraet): number => (g === 'bogen' ? 1.5 : 1.85);

export interface Flug {
  /** x, y, t in Metern und Sekunden, alle 10 ms */
  p: [number, number, number][];
  weite: number;
  dauer: number;
  gipfel: number;
}
/** Flugbahn mit Luftwiderstand; der Winkel in Grad */
export function flug(v: number, winkel: number, m: number, hoehe: number): Flug {
  const a = (winkel * Math.PI) / 180,
    d = durchmesser(m),
    k = (0.5 * 1.2 * 2 * Math.PI * d * d) / 4 / m,
    dt = 0.01,
    p: Flug['p'] = [[0, hoehe, 0]];
  let x = 0,
    y = hoehe,
    vx = v * Math.cos(a),
    vy = v * Math.sin(a),
    t = 0,
    gipfel = hoehe;
  while (y > 0 && t < 30) {
    const q = Math.hypot(vx, vy);
    vx -= k * q * vx * dt;
    vy -= (G + k * q * vy) * dt;
    const x1 = x + vx * dt,
      y1 = y + vy * dt;
    if (y1 <= 0) {
      const f = y / (y - y1);
      p.push([x + (x1 - x) * f, 0, t + dt * f]);
      break;
    }
    x = x1;
    y = y1;
    t += dt;
    gipfel = Math.max(gipfel, y);
    p.push([x, y, t]);
  }
  const e = p[p.length - 1]!;
  return { p, weite: e[0], dauer: e[2], gipfel };
}

export const SCHEIBE = { hoehe: 1.2, r: 0.6 };
/** Höhe der Bahn an einer Stelle, oder null, wenn sie vorher endet */
export function hoeheBei(f: Flug, x: number): number | null {
  const i = f.p.findIndex((q) => q[0] >= x);
  if (i < 1) return null;
  const a = f.p[i - 1]!,
    b = f.p[i]!;
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
}
export function trifft(f: Flug, x: number): boolean {
  const h = hoeheBei(f, x);
  return h !== null && Math.abs(h - SCHEIBE.hoehe) <= SCHEIBE.r;
}
