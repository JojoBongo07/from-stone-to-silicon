/**
 * Interferenzfarben nach Michel-Lévy.
 *
 * Doppelbrechende Kristalle erscheinen zwischen gekreuzten Polarisatoren farbig, weil sich je
 * nach Gangunterschied Γ einzelne Wellenlängen auslöschen: I(λ) = sin²(πΓ/λ).
 * Dieselbe Physik färbt eine dünne SiO₂-Schicht auf einem Siliziumwafer. Aus dieser Formel
 * entstehen alle Zeitfarben der Anwendung.
 */

export type RGB = [number, number, number];

const lobe = (x: number, m: number, s1: number, s2: number): number => {
  const t = (x - m) * (x < m ? s1 : s2);
  return Math.exp(-0.5 * t * t);
};
// Analytische Näherung der CIE-1931-Normspektralwertfunktionen (Wyman, Sloan & Shirley 2013)
const xBar = (l: number): number =>
  1.056 * lobe(l, 599.8, 0.0264, 0.0323) +
  0.362 * lobe(l, 442.0, 0.0624, 0.0374) -
  0.065 * lobe(l, 501.1, 0.049, 0.0382);
const yBar = (l: number): number =>
  0.821 * lobe(l, 568.8, 0.0213, 0.0247) + 0.286 * lobe(l, 530.9, 0.0613, 0.0322);
const zBar = (l: number): number =>
  1.217 * lobe(l, 437.0, 0.0845, 0.0278) + 0.681 * lobe(l, 459.0, 0.0385, 0.0725);

/** Normlicht D65, 380–780 nm in 10-nm-Schritten */
const D65 = [
  49.98, 54.65, 82.75, 91.49, 93.43, 86.68, 104.86, 117.01, 117.81, 114.86, 115.92, 108.81, 109.35, 107.8,
  104.79, 107.69, 104.41, 104.05, 100.0, 96.33, 95.79, 88.69, 90.01, 89.6, 87.7, 83.29, 83.7, 80.03, 80.21,
  82.28, 78.28, 69.72, 71.61, 74.35, 61.6, 69.89, 75.09, 63.59, 46.42, 66.81, 63.38,
];

/** Lineares sRGB der Interferenzfarbe für den Gangunterschied `gamma` in Nanometern, in den Farbraum entsättigt. */
export function interferenzLinear(gamma: number): RGB {
  let X = 0;
  let Y = 0;
  let Z = 0;
  let N = 0;
  D65.forEach((s, i) => {
    const l = 380 + i * 10;
    const I = Math.sin((Math.PI * gamma) / l) ** 2;
    X += s * I * xBar(l);
    Y += s * I * yBar(l);
    Z += s * I * zBar(l);
    N += s * yBar(l);
  });
  X /= N;
  Y /= N;
  Z /= N;
  const rgb: RGB = [
    3.2406 * X - 1.5372 * Y - 0.4986 * Z,
    -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
    0.0557 * X - 0.204 * Y + 1.057 * Z,
  ];
  let t = 1;
  for (const c of rgb) {
    if (c < 0) t = Math.min(t, Y / (Y - c));
    if (c > 1) t = Math.min(t, (1 - Y) / (c - Y));
  }
  return rgb.map((c) => Math.min(1, Math.max(0, Y + (c - Y) * t))) as RGB;
}

const encode = (c: number): number => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const decode = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export const toHex = (lin: RGB): string =>
  '#' +
  lin
    .map((c) =>
      Math.round(encode(Math.min(1, Math.max(0, c))) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

export const hexToLinear = (hex: string): RGB =>
  [1, 3, 5].map((i) => decode(parseInt(hex.slice(i, i + 2), 16) / 255)) as RGB;

/** OKLCH-Koordinaten [L, C, h°] einer linearen sRGB-Farbe */
export function toOklch([r, g, b]: RGB): RGB {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}

/** Zurück nach sRGB; reduziert die Buntheit, bis die Farbe darstellbar ist. */
export function fromOklch([L, C, h]: RGB): RGB {
  const rad = (h * Math.PI) / 180;
  for (let c = C; c > 0; c -= 0.002) {
    const a = c * Math.cos(rad);
    const b = c * Math.sin(rad);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb: RGB = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    if (rgb.every((v) => v >= -1e-4 && v <= 1.0001)) return rgb;
  }
  const grey = L ** 3;
  return [grey, grey, grey];
}

export interface Zeitfarbe {
  /** physikalische Farbe, unverändert */
  roh: string;
  /** Variante für dunkle Flächen (Feuerstein) */
  flint: string;
  /** Variante für helle Flächen (Kreide), Kontrast ≥ 4,5:1 */
  kreide: string;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Oberflächenfarben: Farbton aus der Physik, Helligkeit auf Lesbarkeit normiert. */
export function zeitfarbe(gamma: number): Zeitfarbe {
  const roh = interferenzLinear(gamma);
  const [L, C, h] = toOklch(roh);
  return {
    roh: toHex(roh),
    flint: toHex(fromOklch([clamp(L, 0.7, 0.87), Math.min(C, 0.145), h])),
    kreide: toHex(fromOklch([clamp(L * 0.62, 0.4, 0.495), Math.min(C, 0.14), h])),
  };
}

export function luminanz(hex: string): number {
  const [r, g, b] = hexToLinear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function kontrast(a: string, b: string): number {
  const [x, y] = [luminanz(a), luminanz(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

/** Nachschlagetabelle 0…2000 nm als RGBA-Bytes (linear) für Shader-Texturen */
export function interferenzLUT(n = 512): Float32Array {
  const data = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const [r, g, b] = interferenzLinear((i / (n - 1)) * 2000);
    data.set([r, g, b, 1], i * 4);
  }
  return data;
}
