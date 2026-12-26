/**
 * Eine Krankheit läuft durch eine Siedlung. Jeder Kranke steckt an jedem Tag im Mittel gleich viele
 * andere an, meist Nachbarn, manchmal jemanden weit weg. Wer geimpft oder genesen ist, gibt nichts weiter.
 * Die Rechnung mit Empfänglichen, Kranken und Genesenen geht auf Kermack und McKendrick (1927) zurück.
 */
import { zufall } from '../../core/zufall.ts';

export const SPALTEN = 36,
  ZEILEN = 25,
  LEUTE = SPALTEN * ZEILEN;
export interface Krankheit {
  id: 'grippe' | 'pocken' | 'masern';
  /** So viele steckt ein Kranker an, wenn niemand geschützt ist */
  r0: number;
  /** Tage bis zum Ansteckendsein und Dauer der Ansteckung */
  stumm: number;
  krank: number;
  /** Anteil der Ansteckungen weit weg statt in der Nachbarschaft */
  fern: number;
}
export const KRANKHEITEN: readonly Krankheit[] = [
  { id: 'grippe', r0: 1.8, stumm: 2, krank: 4, fern: 0.4 },
  { id: 'pocken', r0: 5, stumm: 12, krank: 8, fern: 0.12 },
  { id: 'masern', r0: 15, stumm: 10, krank: 8, fern: 0.4 },
];
/** frei: ungeschützt, stumm: angesteckt, aber noch nicht ansteckend */
export const L = { frei: 0, geimpft: 1, stumm: 2, krank: 3, genesen: 4 } as const;
export type Lage = (typeof L)[keyof typeof L];

export interface Tag {
  krank: number;
  stumm: number;
  je: number;
}
export class Siedlung {
  readonly lage = new Uint8Array(LEUTE);
  /** Tag, an dem der jetzige Zustand begann */
  readonly seit = new Int16Array(LEUTE);
  /** von wem angesteckt, −1 = niemand */
  readonly von = new Int16Array(LEUTE).fill(-1);
  /** Im Ring geimpfte, am Tag der Impfung */
  readonly ringTag = new Int16Array(LEUTE).fill(-1);
  tag = 0;
  verlauf: Tag[] = [];
  impfungen: number;
  private readonly z: () => number;
  readonly k: Krankheit;
  readonly ring: boolean;
  constructor(k: Krankheit, anteil: number, ring: boolean, seed: number) {
    this.k = k;
    this.ring = ring;
    this.z = zufall(seed);
    const reihe = Array.from({ length: LEUTE }, (_, i) => i);
    for (let i = LEUTE - 1; i > 0; i--) {
      const j = Math.floor(this.z() * (i + 1));
      [reihe[i], reihe[j]] = [reihe[j]!, reihe[i]!];
    }
    this.impfungen = Math.round(anteil * LEUTE);
    for (let i = 0; i < this.impfungen; i++) this.lage[reihe[i]!] = L.geimpft;
    // Drei Reisende bringen die Krankheit mit, immer dorthin, wo jemand ungeschützt ist
    for (const i of reihe.filter((q) => this.lage[q] === L.frei).slice(0, 3)) this.lage[i] = L.krank;
    this.zaehle();
  }
  private zaehle(): void {
    let krank = 0,
      stumm = 0,
      je = 0;
    for (const l of this.lage) {
      if (l === L.krank) krank++;
      if (l === L.stumm) stumm++;
      if (l >= L.stumm) je++;
    }
    this.verlauf.push({ krank, stumm, je });
  }
  get jetzt(): Tag {
    return this.verlauf[this.verlauf.length - 1]!;
  }
  get vorbei(): boolean {
    return this.jetzt.krank + this.jetzt.stumm === 0;
  }
  /** Zahl der Ansteckungen folgt einer Poisson-Verteilung */
  private poisson(m: number): number {
    const g = Math.exp(-m);
    let k = 0,
      p = this.z();
    while (p > g) {
      k++;
      p *= this.z();
    }
    return k;
  }
  private treffe(i: number): number {
    if (this.z() < this.k.fern) return Math.floor(this.z() * LEUTE);
    const x = i % SPALTEN,
      y = Math.floor(i / SPALTEN);
    for (;;) {
      const dx = Math.round((this.z() * 2 - 1) * NAH),
        dy = Math.round((this.z() * 2 - 1) * NAH);
      if (dx || dy) return ((y + dy + ZEILEN) % ZEILEN) * SPALTEN + ((x + dx + SPALTEN) % SPALTEN);
    }
  }
  schritt(): void {
    this.tag++;
    const neu: [number, number][] = [];
    for (let i = 0; i < LEUTE; i++) {
      const l = this.lage[i]!,
        alt = this.tag - this.seit[i]!;
      if (l === L.krank) {
        for (let n = this.poisson(this.k.r0 / this.k.krank); n > 0; n--) neu.push([this.treffe(i), i]);
        if (alt >= this.k.krank) this.setze(i, L.genesen);
      } else if (l === L.stumm && alt >= this.k.stumm) this.setze(i, L.krank);
    }
    for (const [i, von] of neu)
      if (this.lage[i] === L.frei) {
        this.setze(i, L.stumm);
        this.von[i] = von;
      }
    if (this.ring) this.ringimpfung();
    this.zaehle();
  }
  private setze(i: number, l: Lage): void {
    this.lage[i] = l;
    this.seit[i] = this.tag;
  }
  /** Zwei Tage nach Ausbruch ist ein Fall gefunden. Alle ringsum werden geimpft, auch frisch Angesteckte: Bis etwa vier Tage danach schützt die Pockenimpfung noch */
  private ringimpfung(): void {
    for (let i = 0; i < LEUTE; i++) {
      if (this.lage[i] !== L.krank || this.tag - this.seit[i]! !== 2) continue;
      const x = i % SPALTEN,
        y = Math.floor(i / SPALTEN);
      for (let dy = -RING; dy <= RING; dy++)
        for (let dx = -RING; dx <= RING; dx++) {
          const j = ((y + dy + ZEILEN) % ZEILEN) * SPALTEN + ((x + dx + SPALTEN) % SPALTEN),
            l = this.lage[j]!;
          const frisch = l === L.stumm && this.tag - this.seit[j]! <= 4;
          if (l !== L.frei && !frisch) continue;
          this.setze(j, L.geimpft);
          this.ringTag[j] = this.tag;
          this.impfungen++;
        }
    }
  }
  /** Anteil der anfangs Ungeschützten, die krank wurden */
  get getroffen(): number {
    return this.jetzt.je;
  }
}
export const NAH = 3,
  RING = 3;

/** Schwelle, ab der eine Krankheit nicht mehr wachsen kann */
export const schwelle = (r0: number): number => 1 - 1 / r0;
/** Endgröße nach Kermack und McKendrick: Anteil aller, die krank werden, wenn `geimpft` geschützt sind */
export function endgroesse(r0: number, geimpft: number): number {
  const s = 1 - geimpft;
  let z = s;
  for (let i = 0; i < 400; i++) z = s * (1 - Math.exp(-r0 * z));
  return z < 1e-4 ? 0 : z;
}
