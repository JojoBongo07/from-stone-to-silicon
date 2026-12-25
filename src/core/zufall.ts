/** Kleiner, reproduzierbarer Zufallsgenerator (mulberry32) */
export type Zufall = () => number;

export function zufall(seed: number): Zufall {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Startwert aus einem Text */
export function saat(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const zwischen = (z: Zufall, a: number, b: number): number => a + (b - a) * z();
export const waehle = <T>(z: Zufall, liste: readonly T[]): T => liste[Math.floor(z() * liste.length)]!;

/** Wertrauschen in 3D, Ergebnis 0…1 */
function hash(x: number, y: number, z: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function rausch(x: number, y: number, z = 0): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const f = (t: number): number => t * t * (3 - 2 * t);
  const u = f(x - ix), v = f(y - iy), w = f(z - iz);
  const m = (a: number, b: number, t: number): number => a + (b - a) * t;
  return m(
    m(m(hash(ix, iy, iz), hash(ix + 1, iy, iz), u), m(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), u), v),
    m(m(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), u), m(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), u), v),
    w,
  );
}
export const gebirge = (x: number, y: number, z = 0): number =>
  rausch(x, y, z) * 0.52 + rausch(x * 2.03 + 7, y * 2.03 + 3, z * 2.03) * 0.26 + rausch(x * 4.1 + 1, y * 4.1 + 9, z * 4.1) * 0.14 + rausch(x * 8.3, y * 8.3, z * 8.3 + 5) * 0.08;
