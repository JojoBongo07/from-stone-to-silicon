import { Bau, kugel, rohr, unruhe, type V3 } from './kit.ts';
import { stoff } from './stoff.ts';

/** Vierbeiner als Modellfiguren; Maße in Metern Schulterhöhe */
export type Tierart = 'rind' | 'schaf' | 'ziege' | 'pferd' | 'schwein' | 'hund' | 'kamel' | 'lama';
interface Mass {
  h: number;
  lang: number;
  dick: number;
  hals: number;
  halsWinkel: number;
  kopf: number;
  bein: number;
  farbe: string;
  farbe2: string;
  hoerner?: 'weit' | 'rund';
  hoecker?: boolean;
  maehne?: boolean;
  schwanz?: number;
}
const MASS: Record<Tierart, Mass> = {
  rind: { h: 1.35, lang: 1.55, dick: 0.36, hals: 0.5, halsWinkel: 0.35, kopf: 0.42, bein: 0.62, farbe: '#7d5637', farbe2: '#4e3423', hoerner: 'weit', schwanz: 0.7 },
  schaf: { h: 0.68, lang: 0.78, dick: 0.25, hals: 0.22, halsWinkel: 0.75, kopf: 0.2, bein: 0.3, farbe: '#cdbfa2', farbe2: '#a18f70', hoerner: 'rund', schwanz: 0.12 },
  ziege: { h: 0.7, lang: 0.78, dick: 0.18, hals: 0.3, halsWinkel: 0.95, kopf: 0.2, bein: 0.38, farbe: '#6e5844', farbe2: '#3f322a', hoerner: 'rund', schwanz: 0.1 },
  pferd: { h: 1.45, lang: 1.5, dick: 0.3, hals: 0.75, halsWinkel: 0.95, kopf: 0.5, bein: 0.8, farbe: '#6b4a33', farbe2: '#3b2a20', maehne: true, schwanz: 0.75 },
  schwein: { h: 0.72, lang: 1.0, dick: 0.24, hals: 0.16, halsWinkel: 0.05, kopf: 0.3, bein: 0.3, farbe: '#a07e6a', farbe2: '#6b5145', schwanz: 0.12 },
  hund: { h: 0.55, lang: 0.6, dick: 0.12, hals: 0.2, halsWinkel: 0.8, kopf: 0.19, bein: 0.32, farbe: '#8d7455', farbe2: '#57452f', schwanz: 0.3 },
  kamel: { h: 1.85, lang: 1.5, dick: 0.34, hals: 1.0, halsWinkel: 0.85, kopf: 0.42, bein: 1.05, farbe: '#a88459', farbe2: '#7a5c3b', hoecker: true, schwanz: 0.45 },
  lama: { h: 1.05, lang: 0.95, dick: 0.22, hals: 0.62, halsWinkel: 1.25, kopf: 0.22, bein: 0.55, farbe: '#d0c2a8', farbe2: '#8c7558', schwanz: 0.18 },
};

/** Blickrichtung ist +x bei Drehung 0 */
export function tier(b: Bau, art: Tierart, pos: V3, drehung = 0, opt: { mass?: number; farbe?: string; frisst?: boolean; schritt?: number } = {}): void {
  const m = MASS[art], s = opt.mass ?? 1;
  const f = stoff('fell', { farbe: opt.farbe ?? m.farbe, farbe2: m.farbe2, skala: 0.8 / m.h, relief: art === 'schaf' ? 1.6 : 0.5 });
  const nimm = (g: Parameters<Bau['nimm']>[0], st: Parameters<Bau['nimm']>[1] = f): void => void b.nimm(g, st, pos, [0, drehung, 0], s);
  const y = m.h - m.dick;
  const L = m.lang / 2;
  nimm(unruhe(rohr([[-L, y + 0.02, 0], [-L * 0.5, y, 0], [L * 0.35, y - 0.02, 0], [L, y + 0.03, 0]], (t) => m.dick * (0.82 + 0.26 * Math.sin(Math.PI * t) + (art === 'schaf' ? 0.14 : 0)), { seg: 14, stuecke: 16 }), m.dick * 0.06, 3 / m.dick, 5));
  if (m.hoecker) nimm(kugel(m.dick * 0.72, [1.1, 1.1, 0.8], 12).translate(-0.05, y + m.dick * 1.02, 0));
  const w = opt.frisst ? -0.95 : m.halsWinkel;
  const hx = L + Math.cos(w) * m.hals, hy = y + 0.05 + Math.sin(w) * m.hals;
  nimm(rohr([[L * 0.72, y + 0.02, 0], [L + Math.cos(w) * m.hals * 0.45, y + 0.08 + Math.sin(w) * m.hals * 0.42, 0], [hx, hy, 0]], (t) => m.dick * (0.68 - 0.3 * t), { seg: 10 }));
  const kw = opt.frisst ? -1.2 : -0.42;
  const kx = hx + Math.cos(kw) * m.kopf, ky = hy + Math.sin(kw) * m.kopf;
  nimm(rohr([[hx - 0.03 * m.h, hy + 0.02 * m.h, 0], [(hx + kx) / 2, (hy + ky) / 2 + m.kopf * 0.04, 0], [kx, ky, 0]], (t) => m.kopf * (0.27 - 0.11 * t), { seg: 10 }));
  for (const z of [-1, 1]) {
    nimm(kugel(m.kopf * 0.16, [0.4, 1.1, 0.9], 8).translate(hx - 0.02 * m.h, hy + m.kopf * 0.24, z * m.kopf * 0.26));
    if (m.hoerner === 'weit') nimm(rohr([[hx, hy + m.kopf * 0.2, z * 0.06], [hx + 0.03, hy + m.kopf * 0.34, z * 0.26], [hx + 0.14, hy + m.kopf * 0.75, z * 0.34]], (t) => 0.03 * (1 - 0.8 * t), { seg: 7 }), 'horn');
    if (m.hoerner === 'rund') nimm(rohr([[hx, hy + m.kopf * 0.25, z * 0.035], [hx - m.kopf * 0.3, hy + m.kopf * 0.62, z * 0.08], [hx - m.kopf * 0.72, hy + m.kopf * 0.42, z * 0.14]], (t) => 0.02 * (1 - 0.7 * t), { seg: 6 }), 'horn');
    const q = opt.schritt ?? 0;
    for (const [i, x] of [-L * 0.82, L * 0.78].entries()) {
      const v = q * (i ? z : -z) * m.bein * 0.45;
      nimm(rohr([[x, y - m.dick * 0.3, z * m.dick * 0.52], [x + (i ? 0.02 : -0.05) * m.h + v * 0.4, m.bein * 0.52, z * m.dick * 0.5], [x + v, 0.02, z * m.dick * 0.5]], (t) => m.dick * (0.36 - 0.22 * t), { seg: 8 }));
    }
  }
  if (m.maehne) nimm(rohr([[L * 0.8, y + m.dick * 0.9, 0], [L + Math.cos(w) * m.hals * 0.5 - 0.1, y + 0.2 + Math.sin(w) * m.hals * 0.6, 0], [hx - 0.06, hy + 0.12, 0]], 0.055, { seg: 6, flach: 0.4 }), stoff('fell', { farbe: '#2a201a', farbe2: '#171210' }));
  if (m.schwanz) nimm(rohr([[-L * 0.98, y + m.dick * 0.5, 0], [-L - 0.1 * m.h, y, 0], [-L - 0.08 * m.h, y - m.schwanz, 0]], (t) => m.dick * (0.09 + (m.maehne ? 0.14 * t : 0)), { seg: 6 }), m.maehne ? stoff('fell', { farbe: '#2a201a', farbe2: '#171210' }) : f);
}
