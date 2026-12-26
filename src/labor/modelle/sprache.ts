/**
 * Ein Sprachmodell der einfachsten Art: Es zählt nach, welches Wort in seinen Texten auf die letzten
 * Wörter folgte. Claude Shannon beschrieb das Verfahren 1948 und schlug dafür in Büchern nach.
 */
export interface Leseprobe {
  titel: string;
  absaetze: readonly string[];
}
export interface Korpus {
  /** Wortliste; die Nummer eines Worts ist sein Platz darin. 0 ist der Absatzwechsel */
  worte: string[];
  nummer: Map<string, number>;
  /** Der ganze Text als Folge von Nummern und dazu, aus welcher Leseprobe er stammt */
  folge: Int32Array;
  herkunft: Int16Array;
  titel: string[];
  /** Fundstellen je Wort */
  stellen: number[][];
  /** Wörter ohne Satzzeichen */
  umfang: number;
}
const TEILE =
  /(?:v|n)\.[ \u00a0\u202f]Chr\.|z\.[ \u00a0\u202f]B\.|\p{L}[\p{L}\p{N}]*(?:[-’'][\p{L}\p{N}]+)*-?|\p{N}+(?:[.,:\u00a0\u202f ]\p{N}{2,3}(?!\p{N})|[.,]\p{N}+)*|[.,:;?!()„“–%°]/gu;
export const zerlege = (text: string): string[] => text.match(TEILE) ?? [];
export const istWort = (w: string): boolean => /[\p{L}\p{N}]/u.test(w);
const ENDE = new Set(['.', '?', '!']);
export const satzende = (w: string): boolean => ENDE.has(w);

export function lies(proben: readonly Leseprobe[]): Korpus {
  const worte = ['¶'],
    nummer = new Map([['¶', 0]]),
    folge: number[] = [0],
    herkunft: number[] = [0],
    stellen: number[][] = [[0]];
  let umfang = 0;
  proben.forEach((p, i) => {
    for (const a of p.absaetze) {
      for (const w of [...zerlege(a), '¶']) {
        let n = nummer.get(w);
        if (n === undefined) {
          n = worte.length;
          worte.push(w);
          nummer.set(w, n);
          stellen.push([]);
        }
        stellen[n]!.push(folge.length);
        folge.push(n);
        herkunft.push(i);
        if (n && istWort(w)) umfang++;
      }
    }
  });
  return {
    worte,
    nummer,
    folge: Int32Array.from(folge),
    herkunft: Int16Array.from(herkunft),
    titel: proben.map((p) => p.titel),
    stellen,
    umfang,
  };
}
export interface Fortsetzungen {
  /** So viele Wörter Gedächtnis konnten tatsächlich benutzt werden */
  tiefe: number;
  /** Mögliche nächste Wörter, die häufigsten zuerst */
  wahl: { wort: number; zahl: number }[];
  summe: number;
}
/** Was folgte im Text auf die letzten `gedaechtnis` Wörter? Findet sich nichts, wird das Gedächtnis kürzer. */
export function fortsetzungen(k: Korpus, davor: readonly number[], gedaechtnis: number): Fortsetzungen {
  for (let tiefe = Math.min(gedaechtnis, davor.length); tiefe >= 0; tiefe--) {
    const zahl = new Map<number, number>(),
      kontext = davor.slice(davor.length - tiefe);
    const nimm = (i: number): void => {
      const w = k.folge[i]!;
      if (i < k.folge.length) zahl.set(w, (zahl.get(w) ?? 0) + 1);
    };
    if (!tiefe) for (let i = 1; i < k.folge.length; i++) nimm(i);
    else
      for (const i of k.stellen[kontext[tiefe - 1]!] ?? []) {
        let passt = i + 1 < k.folge.length;
        for (let q = 1; passt && q < tiefe; q++) passt = k.folge[i - q] === kontext[tiefe - 1 - q];
        if (passt) nimm(i + 1);
      }
    // Ohne Gedächtnis ist der Absatzwechsel kein sinnvolles Wort
    if (!tiefe) zahl.delete(0);
    if (zahl.size) {
      const wahl = [...zahl]
        .map(([wort, n]) => ({ wort, zahl: n }))
        .sort((a, b) => b.zahl - a.zahl || a.wort - b.wort);
      return { tiefe, wahl, summe: wahl.reduce((s, w) => s + w.zahl, 0) };
    }
  }
  return { tiefe: 0, wahl: [], summe: 0 };
}
/** Wahrscheinlichkeiten nach Wagemut (Temperatur): 0 nimmt immer das häufigste, über 1 bekommen seltene Wörter mehr Gewicht */
export function verteile(wahl: readonly { zahl: number }[], wagemut: number): number[] {
  if (!wahl.length) return [];
  if (wagemut <= 0) return wahl.map((_, i) => (i ? 0 : 1));
  const g = wahl.map((w) => (w.zahl / wahl[0]!.zahl) ** (1 / wagemut)),
    s = g.reduce((a, b) => a + b, 0);
  return g.map((x) => x / s);
}
export function ziehe(p: readonly number[], r: number): number {
  let rest = r;
  for (let i = 0; i < p.length; i++) {
    rest -= p[i]!;
    if (rest <= 0) return i;
  }
  return p.length - 1;
}
export interface Abschrift {
  von: number;
  bis: number;
  /** Wörter ohne Satzzeichen */
  laenge: number;
  /** Nummer der Leseprobe */
  aus: number;
}
/** Stellen des Textes, die genauso in einer Leseprobe stehen, von hinten nach vorn zusammengesucht */
export function abschriften(k: Korpus, text: readonly number[], mindestens = 6): Abschrift[] {
  let aktiv = new Map<number, number>();
  const lauf: { n: number; ort: number }[] = [];
  for (const w of text) {
    const neu = new Map<number, number>();
    let n = 0,
      ort = 0;
    for (const p of w ? k.stellen[w]! : []) {
      const l = (aktiv.get(p - 1) ?? 0) + 1;
      neu.set(p, l);
      if (l > n) [n, ort] = [l, p];
    }
    lauf.push({ n, ort });
    aktiv = neu;
  }
  const l: Abschrift[] = [];
  for (let i = text.length - 1; i >= 0;) {
    const { n, ort } = lauf[i]!,
      laenge = text.slice(i - n + 1, i + 1).filter((w) => istWort(k.worte[w]!)).length;
    if (laenge >= mindestens) l.push({ von: i - n + 1, bis: i, laenge, aus: k.herkunft[ort]! });
    i -= laenge >= mindestens ? n : 1;
  }
  return l.reverse();
}
/** Dreht sich der Text im Kreis? Gibt die Länge der Runde zurück, sonst 0 */
export function schleife(text: readonly number[], runden = 3): number {
  for (let l = 2; l <= Math.floor(text.length / runden); l++) {
    let gleich = true;
    for (let i = 1; gleich && i <= l * (runden - 1); i++)
      gleich = text[text.length - i] === text[text.length - i - l];
    if (gleich) return l;
  }
  return 0;
}
/** Anteil der Textstellen, an denen nach so vielen Wörtern Gedächtnis nur noch ein einziges Wort möglich ist */
export function eindeutig(k: Korpus, tiefe: number): number {
  if (!tiefe) return 0;
  const erste = new Map<string, number>(),
    mehr = new Set<string>(),
    schluessel: string[] = [];
  for (let i = tiefe; i < k.folge.length; i++) {
    let s = '';
    for (let q = tiefe; q >= 1; q--) s += `${k.folge[i - q]} `;
    schluessel.push(s);
    const da = erste.get(s);
    if (da === undefined) erste.set(s, k.folge[i]!);
    else if (da !== k.folge[i]) mehr.add(s);
  }
  return schluessel.filter((s) => !mehr.has(s)).length / schluessel.length;
}
const OHNE_DAVOR = new Set(['.', ',', ':', ';', '?', '!', ')', '“', '%', '°']),
  OHNE_DANACH = new Set(['(', '„']);
/** Kommt zwischen diese beiden ein Leerzeichen? */
export const luft = (a: string | undefined, b: string): boolean =>
  a !== undefined && a !== '¶' && !OHNE_DAVOR.has(b) && !OHNE_DANACH.has(a);
