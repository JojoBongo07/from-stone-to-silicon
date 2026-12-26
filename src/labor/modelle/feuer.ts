/**
 * Vom kalten Holz zum brennenden Scheit: Glut gewinnen (Reiben oder Schlagen), im Nest anblasen, Holz nachlegen.
 * Einheiten: Meter, Kilogramm, Sekunden, Watt, Grad Celsius.
 */
import { klemme, weich } from '../../core/zahlen.ts';

export const LUFT = 15;

// ---------- Reiben ----------
export type Holzart = 'weich' | 'hart';
export const HOLZ: Record<Holzart, { dichte: number; leitung: number; abrieb: number }> = {
  weich: { dichte: 460, leitung: 0.13, abrieb: 1 },
  hart: { dichte: 720, leitung: 0.21, abrieb: 0.3 },
};
/** Wasser je Kilogramm trockenes Holz */
export const NASS = 0.45,
  TROCKEN = 0.08;
const N = 24,
  WAERME = 1700,
  VERDAMPFEN = 2.3e6;
/** Halbmesser der Halbkugel, die Wärme so ableitet wie die Bohrerspitze von 14 mm Durchmesser */
const R0 = 0.0045;
const R = Array.from({ length: N + 1 }, (_, i) => R0 + (0.0004 * (1.16 ** i - 1)) / 0.16);
/** So viel Bohrmehl muss in der Kerbe liegen, so heiß muss die oberste Schicht sein */
export const MEHL = 0.15,
  GLIMMT = 250,
  SCHICHT = 0.1;
/** Dauerleistung der Arme und Vorrat darüber hinaus */
export const AUSDAUER = 26,
  VORRAT = 900;
const REIBUNG = 0.45;

/** Reibungsleistung an der Spitze: zwei Drittel der Randgeschwindigkeit im Mittel */
export const reibung = (druck: number, tempo: number): number => (2 / 3) * REIBUNG * druck * tempo;
/** Bei zu viel Druck rutscht die Schnur auf der Spindel durch */
export const schlupf = (druck: number): number => 0.65 * weich((druck - 75) / 35);
/** Was die Arme leisten müssen: Reibung an Spitze, Griff und Schnur, dazu das Halten des Drucks */
export const muehe = (druck: number, tempo: number): number =>
  1.4 * reibung(druck, tempo) + 0.0028 * druck ** 2;

export class Bohrer {
  readonly holz: Holzart;
  readonly feucht: number;
  /** Schalen um die Spitze: Temperatur und Wasser */
  private readonly T = new Float64Array(N).fill(LUFT);
  private readonly w = new Float64Array(N);
  /** Bohrmehl in Gramm, davon verkohlt, und die Temperatur der obersten Schicht */
  mehl = 0;
  schwarz = 0;
  haufen = LUFT;
  kraft = VORRAT;
  zeit = 0;
  glut = false;
  constructor(holz: Holzart, feucht: number) {
    this.holz = holz;
    this.feucht = feucht;
    this.w.fill(feucht);
  }
  get spitze(): number {
    return this.T[0]!;
  }
  /** Dampf an der Spitze, 0 bis 1 */
  dampf = 0;
  schritt(dt: number, druck: number, tempo: number): void {
    const h = HOLZ[this.holz],
      n = Math.max(1, Math.ceil(dt / 0.05)),
      d = dt / n;
    const v = tempo * (1 - schlupf(druck));
    for (let k = 0; k < n; k++) this.teil(d, druck, v, h, tempo ? muehe(druck, tempo) : 0);
  }
  private teil(dt: number, druck: number, tempo: number, h: (typeof HOLZ)[Holzart], last: number): void {
    const { T, w } = this;
    this.zeit += dt;
    this.kraft = klemme((this.kraft + (AUSDAUER - last) * dt) / VORRAT) * VORRAT;
    // Verkohltes Holz zerfällt zu feinem Staub, frisches nur zu groben Spänen, nasses schmiert
    const nass = klemme(this.feucht / 0.4),
      reif = weich((T[0]! - 170) / 130),
      strom = 1.15e-4 * h.abrieb * druck * tempo * (0.25 + 0.75 * reif) * (1 - 0.8 * nass);
    const q = new Float64Array(N);
    q[0]! += tempo ? reibung(druck, tempo) : 0;
    q[0]! -= (0.006 + (strom / 1000) * WAERME) * (T[0]! - LUFT);
    // Über 330 Grad zersetzt sich das Holz immer schneller, Gas und Rauch tragen die Wärme fort
    q[0]! -= 0.0012 * Math.max(0, T[0]! - 330) ** 2;
    // Nasses Holz saugt aus den Fasern Wasser nach, solange es welches hat
    const nach = T[0]! > 98 ? (15 + 0.14 * (T[0]! - 98)) * nass * weich((T[0]! - 98) / 6) : 0;
    q[0]! -= nach;
    let da = nach;
    for (let i = 0; i < N; i++) {
      const c = this.w[i]! > 0.02 ? h.leitung + 0.35 * w[i]! : h.leitung,
        a = R[i]!,
        b = i === N - 1 ? R[i]! * 1.4 : (R[i]! + R[i + 1]!) / 2 + (R[i + 1]! - R[i]!) / 2;
      const f = (4 * Math.PI * c * (T[i]! - (i === N - 1 ? LUFT : T[i + 1]!))) / (1 / a - 1 / b);
      q[i]! -= f;
      if (i < N - 1) q[i + 1]! += f;
    }
    for (let i = 0; i < N; i++) {
      const m = (4 / 3) * Math.PI * (R[i + 1]! ** 3 - R[i]! ** 3) * h.dichte,
        c = m * (WAERME + 4190 * w[i]!);
      let t = T[i]! + (q[i]! * dt) / c;
      // Bei hundert Grad geht die Wärme erst in den Dampf
      if (t > 100 && w[i]! > 0) {
        const weg = Math.min(w[i]!, ((t - 100) * c) / (m * VERDAMPFEN));
        w[i]! -= weg;
        t -= (weg * m * VERDAMPFEN) / c;
        da += (weg * m * VERDAMPFEN) / dt;
      }
      T[i] = t;
    }
    this.dampf += (klemme(da / 14) - this.dampf) * Math.min(1, dt * 3);
    const neu = strom * dt,
      s = Math.min(SCHICHT, Math.max(this.mehl, 0.004));
    this.mehl += neu;
    this.schwarz += neu * weich((T[0]! - 200) / 110);
    this.haufen += (neu / (s + neu)) * (T[0]! - this.haufen) - ((this.haufen - LUFT) / 110) * dt;
    if (!this.glut && this.mehl > MEHL && this.haufen > GLIMMT) this.glut = true;
    if (this.glut) this.haufen += (560 - this.haufen) * Math.min(1, dt * 0.9);
  }
}

// ---------- Schlagen ----------
export type Stein = 'feuerstein' | 'pyrit' | 'stahl';
export type Zunder = 'schwamm' | 'gras';
/** Funken je Schlag, ob sie nachbrennen, und wie oft ein Schlag den Zunder trifft und zündet */
export const SCHLAG: Record<Stein, { funken: [number, number]; brennt: boolean; chance: number }> = {
  feuerstein: { funken: [1, 4], brennt: false, chance: 0 },
  pyrit: { funken: [3, 9], brennt: true, chance: 0.13 },
  stahl: { funken: [8, 18], brennt: true, chance: 0.35 },
};
export function schlag(stein: Stein, zunder: Zunder, z: () => number): { funken: number; glut: boolean } {
  const s = SCHLAG[stein];
  return {
    funken: Math.round(s.funken[0] + z() * (s.funken[1] - s.funken[0])),
    glut: z() < (zunder === 'schwamm' ? s.chance : 0),
  };
}

// ---------- Anblasen ----------
/** Ein glimmendes Stück Glut im trockenen Nest. Wind bringt Sauerstoff und nimmt Wärme mit */
export class Nest {
  T = 520;
  /** Rest der Glut */
  glut = 1;
  /** wie weit das Nest um die Glut herum erhitzt ist, bei 1 schlagen Flammen heraus */
  reif = 0;
  zeit = 0;
  get flamme(): boolean {
    return this.reif >= 1;
  }
  get aus(): boolean {
    return this.glut <= 0 || this.T < 300;
  }
  /** Wärme aus der Glut und Verlust an die Luft bei der Windgeschwindigkeit v in m/s, in Grad je Sekunde */
  static gewinn = (v: number, T: number): number => (24 + 85 * weich(v / 2.5)) * weich((T - 250) / 260);
  static verlust = (v: number, T: number): number =>
    ((T - LUFT) / 600) * (15 + 24 * v) + 17 * ((T + 273) / 900) ** 4;
  schritt(dt: number, v: number): void {
    if (this.flamme || this.aus) return;
    this.zeit += dt;
    const g = Nest.gewinn(v, this.T);
    this.T += (g - Nest.verlust(v, this.T)) * dt;
    this.glut = klemme(this.glut - (g / 105 / 26) * dt);
    // Erst über etwa 600 Grad gibt das Nest genug brennbares Gas ab
    this.reif = klemme(this.reif + (this.T > 590 ? klemme((this.T - 590) / 90) / 5.5 : -0.12) * dt);
  }
}

// ---------- Holz nachlegen ----------
export type Brennholz = 'reisig' | 'aeste' | 'scheit';
/** d Durchmesser, m Masse und A Oberfläche einer Handvoll, brand Abbrand je Fläche in kg/m²s */
export const HOLZSTOSS: Record<Brennholz, { d: number; m: number; a: number; brand: number }> = {
  reisig: { d: 0.004, m: 0.04, a: 0.08, brand: 0.0085 },
  aeste: { d: 0.022, m: 0.3, a: 0.11, brand: 0.0075 },
  scheit: { d: 0.09, m: 1.5, a: 0.13, brand: 0.006 },
};
const STUFEN: readonly Brennholz[] = ['reisig', 'aeste', 'scheit'];
const HEIZWERT = 14e6,
  ZUENDET = 330;
/** Wärme je Fläche, bis Holz dieser Dicke von selbst weiterflammt. Dickes braucht erst eine Kohleschicht */
export const zuendwaerme = (d: number): number => 500 * WAERME * ZUENDET * Math.min(d / 4, 0.006);
export interface Stueck {
  art: Brennholz;
  /** Anteil der nötigen Zündwärme */
  warm: number;
  brennt: boolean;
  /** verbleibender Anteil */
  rest: number;
  /** glühende Kohle */
  kohle: number;
}
export class Feuer {
  readonly holz: Stueck[] = [];
  /** Rest des brennenden Nestes, 0 = noch nicht entzündet */
  nest = 0;
  zeit = 0;
  leistung = 0;
  angezuendet = false;
  lege(art: Brennholz): void {
    this.holz.push({ art, warm: 0, brennt: false, rest: 1, kohle: 0 });
  }
  zuende(): void {
    this.nest = 1;
    this.angezuendet = true;
  }
  get aus(): boolean {
    return this.angezuendet && this.nest <= 0 && !this.holz.some((s) => s.brennt);
  }
  zaehle = (art: Brennholz, brennt = false): number =>
    this.holz.filter((s) => s.art === art && s.rest > 0 && (!brennt || s.brennt)).length;
  schritt(dt: number): void {
    const n = Math.max(1, Math.ceil(dt / 0.25));
    for (let k = 0; k < n; k++) this.teil(dt / n);
  }
  private teil(dt: number): void {
    if (!this.angezuendet) return;
    this.zeit += dt;
    let P = 0,
      G = 0;
    const kalt = { reisig: 0, aeste: 0, scheit: 0 };
    if (this.nest > 0) {
      P += 7000 * weich(this.nest * 5);
      this.nest = Math.max(0, this.nest - dt / 32);
    }
    for (const s of this.holz) {
      const h = HOLZSTOSS[s.art];
      if (s.brennt) P += h.a * h.brand * HEIZWERT * weich(s.rest * 6);
      else if (s.rest > 0) for (const a of STUFEN.slice(STUFEN.indexOf(s.art))) kalt[a] += h.a * (1 - s.warm);
      G += s.kohle * 3200;
    }
    this.leistung = P;
    // Bestrahlung in W/m²: sättigt bei großen Flammen. Kaltes Holz gleicher oder geringerer Dicke liegt darunter und nimmt Wärme weg
    const voll = (36000 * (P + G)) / (P + G + 5500),
      scheite = this.zaehle('scheit', true);
    for (const s of this.holz) {
      const h = HOLZSTOSS[s.art],
        q = voll / (1 + Math.max(0, kalt[s.art] - 0.2) * 2.2);
      s.kohle = Math.max(0, s.kohle - dt / 260);
      if (s.rest <= 0) continue;
      // Zwei brennende Scheite strahlen sich gegenseitig an, einer allein kühlt aus
      const eigen = P > 0 && s.brennt ? (h.a * h.brand * HEIZWERT * q) / (P + G) : 0;
      const fremd = q - eigen + (s.art === 'scheit' && s.brennt && scheite > 1 ? 9000 : 0);
      if (!s.brennt) {
        s.warm = klemme(s.warm + ((q - 4500) * dt) / zuendwaerme(h.d));
        if (s.warm >= 1) s.brennt = true;
      } else {
        const vor = s.rest;
        s.rest = Math.max(0, s.rest - ((h.a * h.brand) / h.m) * dt);
        s.kohle = Math.min(1, s.kohle + (vor - s.rest) * (s.art === 'reisig' ? 0.12 : 0.9));
        if (s.art === 'scheit' && fremd < 8000) {
          s.warm -= dt / 45;
          if (s.warm <= 0) s.brennt = false;
        } else s.warm = Math.min(1, s.warm + dt / 20);
        if (s.rest <= 0) s.brennt = false;
      }
    }
    if (this.aus) this.leistung = 0;
  }
}
