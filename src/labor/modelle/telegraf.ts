/**
 * Der Telegraf in drei Teilen: die Zeichen, die Landleitung mit Relais und das Seekabel.
 *
 * Landleitung: Draht mit Widerstand, der an jedem Mast etwas Strom verliert (Gleichstrom, stationär).
 * Seekabel: Thomsons Theorie von 1855. Widerstand und Kapazität sind gleichmäßig verteilt, der Strom
 * breitet sich aus wie Wärme in einem Stab. Alles hängt nur von t / (R·C) ab, und R·C wächst mit dem
 * Quadrat der Länge.
 */
import { klemme } from '../../core/zahlen.ts';

/** Internationales Morsealphabet, vier Zeichen tief lückenlos besetzt */
export const MORSE: Readonly<Record<string, string>> = {
  E: '.',
  T: '-',
  I: '..',
  A: '.-',
  N: '-.',
  M: '--',
  S: '...',
  U: '..-',
  R: '.-.',
  W: '.--',
  D: '-..',
  K: '-.-',
  G: '--.',
  O: '---',
  H: '....',
  V: '...-',
  F: '..-.',
  Ü: '..--',
  L: '.-..',
  Ä: '.-.-',
  P: '.--.',
  J: '.---',
  B: '-...',
  X: '-..-',
  C: '-.-.',
  Y: '-.--',
  Z: '--..',
  Q: '--.-',
  Ö: '---.',
  CH: '----',
};
export const ZEICHEN: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(MORSE).map(([b, z]) => [z, b]),
);
/** Anteil der Buchstaben in den Artikeln dieses Archivs, in Prozent. Umlaute sind als AE, OE, UE gezählt. */
export const HAEUFIG: Readonly<Record<string, number>> = {
  E: 18.1,
  N: 10.1,
  I: 7.0,
  R: 6.9,
  A: 6.5,
  S: 6.5,
  T: 6.3,
  U: 4.5,
  D: 4.5,
  H: 4.3,
  L: 4.1,
  M: 2.8,
  C: 2.7,
  G: 2.6,
  O: 2.5,
  B: 2.1,
  F: 1.9,
  K: 1.6,
  W: 1.5,
  Z: 1.3,
  P: 0.9,
  V: 0.7,
  J: 0.3,
  Y: 0.1,
  X: 0.03,
  Q: 0.02,
};
const ALPHABET = Object.keys(HAEUFIG);

/** Dauer in Takten: Punkt 1, Strich 3, dazwischen je 1 */
export const takteVon = (z: string): number => [...z].reduce((a, q) => a + (q === '-' ? 3 : 1), z.length - 1);
/** Dieselben Zeichen, falsch herum verteilt: seltene Buchstaben bekommen die kurzen */
export const VERKEHRT: Readonly<Record<string, string>> = (() => {
  const kurz = ALPHABET.map((b) => MORSE[b]!).sort((a, b) => takteVon(a) - takteVon(b)),
    selten = [...ALPHABET].sort((a, b) => HAEUFIG[a]! - HAEUFIG[b]!);
  return Object.fromEntries(selten.map((b, i) => [b, kurz[i]!]));
})();
export const sauber = (text: string): string =>
  text
    .toUpperCase()
    .replaceAll('ß', 'SS')
    .replace(/[^A-ZÄÖÜ ]/g, '')
    .replace(/ +/g, ' ')
    .trimStart();

/** Taste gedrückt oder nicht, Takt für Takt: drei Takte Pause nach einem Buchstaben, sieben nach einem Wort */
export function tasten(text: string, tafel: Readonly<Record<string, string>> = MORSE): boolean[] {
  const aus: boolean[] = [],
    pause = (n: number): void => void aus.push(...Array.from({ length: n }, () => false));
  sauber(text)
    .trim()
    .split(' ')
    .forEach((wort, w) => {
      if (w) pause(7);
      [...wort].forEach((b, i) => {
        if (i) pause(3);
        [...(tafel[b] ?? '')].forEach((q, k) => {
          if (k) pause(1);
          for (let j = 0; j < (q === '-' ? 3 : 1); j++) aus.push(true);
        });
      });
    });
  return aus;
}
export interface Buchstabe {
  b: string;
  von: number;
  bis: number;
  /** Ein Wortabstand geht voraus */
  neu: boolean;
}
/** Liest eine Folge von Takten zurück; was kein Zeichen ergibt, wird zum Fragezeichen */
export function buchstaben(takte: readonly boolean[]): Buchstabe[] {
  const aus: Buchstabe[] = [];
  let z = '',
    von = 0,
    bis = 0,
    neu = false;
  const schluss = (): void => {
    if (z) aus.push({ b: ZEICHEN[z] ?? '?', von, bis, neu });
    z = '';
  };
  for (let i = 0; i < takte.length;) {
    let n = i;
    while (n < takte.length && takte[n] === takte[i]) n++;
    if (takte[i]) {
      if (!z) von = i;
      z += n - i > 1 ? '-' : '.';
      bis = n;
    } else if (n - i > 1) {
      schluss();
      neu = n - i > 5 && aus.length > 0;
    }
    i = n;
  }
  schluss();
  return aus;
}
export const lesen = (takte: readonly boolean[]): string =>
  buchstaben(takte)
    .map((q) => (q.neu ? ' ' : '') + q.b)
    .join('');

/* ---- Landleitung ---- */
/**
 * Eisendraht zu 400 Pfund je Meile: 8,3 Ohm je Kilometer. Ein Relais bekam in der Praxis 10 Milliampere.
 * Zelle nach Daniell: Volt und Innenwiderstand; Relaisspule in Ohm.
 */
export const LEITUNG = { ohm: 8.3, spule: 150, volt: 1.07, innen: 2, noetig: 10 } as const;
/** Isolation gegen Erde in Ohm mal Kilometer. Bei Regen galten 200 000 Ohm mal Meile als das Beste, was zu halten war. */
export const isolation = (nass: boolean): number => (nass ? 0.32e6 : 20e6);
/** Strom in Milliampere an der Stelle x (0 = Batterie, 1 = Empfänger) einer Teilstrecke */
export function strom(zellen: number, km: number, nass: boolean, x = 1): number {
  const g = 1 / isolation(nass),
    k = Math.sqrt(LEITUNG.ohm * g),
    z = Math.sqrt(LEITUNG.ohm / g),
    l = Math.max(0.01, km),
    { spule } = LEITUNG;
  const vorn = Math.cosh(k * l) * spule + z * Math.sinh(k * l),
    hinein = (Math.sinh(k * l) / z) * spule + Math.cosh(k * l);
  const ende = (zellen * LEITUNG.volt) / (vorn + zellen * LEITUNG.innen * hinein),
    rest = k * l * (1 - x);
  return 1000 * ende * ((Math.sinh(rest) / z) * spule + Math.cosh(rest));
}
export const kommtAn = (zellen: number, km: number, relais: number, nass: boolean): boolean =>
  strom(zellen, km / (relais + 1), nass) >= LEITUNG.noetig;

/* ---- Seekabel ---- */
/**
 * Atlantikkabel von 1866: Ohm und Farad je Kilometer, Länge in Kilometern. Errechnet aus 300 Pfund Kupfer
 * und 400 Pfund Guttapercha je Seemeile.
 */
export const KABEL = { ohm: 2.15, farad: 0.19e-6, lang: 3430 } as const;
export const rc = (km: number): number => KABEL.ohm * KABEL.farad * km * km;
/** Ein Wort hat im Schnitt 50 Takte; so viele Sekunden dauert einer */
export const taktzeit = (woerter: number): number => 1.2 / woerter;

/** Thomsons Ankunftskurve: Anteil des vollen Stroms, der t Sekunden nach dem Tastendruck drüben ankommt */
export function ankunft(t: number, k: number): number {
  const x = t / k;
  if (x <= 0.004) return 0;
  let s = 0;
  if (x < 0.12) {
    for (let n = 1; n < 7; n += 2) s += Math.exp((-n * n) / (4 * x));
    return (2 / Math.sqrt(Math.PI * x)) * s;
  }
  for (let n = 1; n < 8; n++) s += (n % 2 ? -1 : 1) * Math.exp(-n * n * Math.PI * Math.PI * x);
  return 1 + 2 * s;
}
/** Strom am Empfänger, während die Folge gesendet wird; T = Sekunden je Takt */
export function empfang(t: number, takte: readonly boolean[], T: number, k: number): number {
  let s = 0,
    vor = false;
  for (let i = 0; i <= takte.length && i * T < t; i++) {
    const an = takte[i] ?? false;
    if (an !== vor) s += (an ? 1 : -1) * ankunft(t - i * T, k);
    vor = an;
  }
  return s;
}
/** Spannung entlang des Kabels, 0 bis 1, an n + 1 Stellen */
export function spannung(t: number, takte: readonly boolean[], T: number, k: number, n = 48): number[] {
  const G = 36,
    a = new Float64Array(G + 1);
  let vor = false;
  for (let i = 0; i <= takte.length && i * T <= t; i++) {
    const an = takte[i] ?? false;
    if (an !== vor)
      for (let g = 1; g <= G; g++)
        a[g]! += (an ? 1 : -1) * Math.exp((-g * g * Math.PI * Math.PI * (t - i * T)) / k);
    vor = an;
  }
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = i / n;
    let v = vor ? 1 - x : 0;
    for (let g = 1; g <= G; g++) v -= (2 / (g * Math.PI)) * Math.sin(g * Math.PI * x) * a[g]!;
    return klemme(v, 0, 1);
  });
}
export type Empfaenger = 'relais' | 'spiegel';
/**
 * Das Relais kennt nur eine feste Schwelle. Wer dem Lichtfleck zusieht, achtet auf seine Bewegung: Steigt er
 * schneller oder fällt er langsamer, als er es von allein täte, ist drüben die Taste unten.
 */
function deute(takte: readonly boolean[], T: number, k: number, wer: Empfaenger, versatz: number): boolean[] {
  const kriecht = 1 - Math.exp((-Math.PI * Math.PI * T) / k);
  return takte.map((_, i) => {
    if (wer === 'relais') return empfang(versatz + (i + 0.5) * T, takte, T, k) > 0.5;
    const a = empfang(versatz + i * T, takte, T, k),
      b = empfang(versatz + (i + 1) * T, takte, T, k);
    return b - a > (0.5 - a) * kriecht;
  });
}
/** Was der Empfänger aus dem verschmierten Strom herausliest. Er kennt die Verzögerung des Kabels. */
export function gelesen(
  takte: readonly boolean[],
  T: number,
  k: number,
  wer: Empfaenger,
): { takte: boolean[]; versatz: number; fehler: number } {
  let beste = { takte: [] as boolean[], versatz: 0, fehler: Infinity };
  for (let i = 0; i <= 40; i++) {
    const versatz = (i / 40) * 0.45 * k,
      p = deute(takte, T, k, wer, versatz),
      fehler = p.reduce((s, x, j) => s + (x === takte[j] ? 0 : 1), 0);
    if (fehler < beste.fehler) beste = { takte: p, versatz, fehler };
  }
  return beste;
}
/** Höchstes Tempo in Wörtern je Minute, bei dem jeder Takt richtig ankommt */
export function grenze(takte: readonly boolean[], k: number, wer: Empfaenger): number {
  let beste = 0;
  for (let i = 0; i <= 120; i++) {
    const w = 0.2 * 1000 ** (i / 120);
    if (gelesen(takte, taktzeit(w), k, wer).fehler) break;
    beste = w;
  }
  return beste;
}
