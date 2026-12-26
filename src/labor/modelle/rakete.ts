/**
 * Flug in der Ebene um eine Erde, die nicht rotiert. Längen in Kilometern, Zeiten in Sekunden,
 * Massen in Tonnen. Die Rakete hat Startmasse, Leermassenanteil und Strahltempo der Größenordnung
 * der R-7, die 1957 Sputnik trug; ihre Stufen sitzen hier aber einfach übereinander.
 */
import { klemme } from '../../core/zahlen.ts';

export const MU = 398600.44;
export const ERDE = 6371;

export interface Bahn {
  /** Höhe des tiefsten und höchsten Punkts über dem Boden; Infinity bei Flucht */
  tief: number;
  hoch: number;
  /** große Halbachse; negativ bei Flucht */
  a: number;
  e: number;
  /** Winkel vom Ort zum erdnächsten Punkt, in Flugrichtung */
  w: number;
  umlauf: number;
}
/** Kegelschnitt aus Abstand vom Erdmittelpunkt, Steig- und Seitwärtstempo */
export function bahn(r: number, vr: number, vt: number): Bahn {
  const en = (vr * vr + vt * vt) / 2 - MU / r,
    h = r * vt,
    p = (h * h) / MU,
    e = Math.sqrt(Math.max(0, 1 + (2 * en * h * h) / (MU * MU)));
  const a = -MU / (2 * en),
    wahr = Math.atan2((vr * h) / MU, p / r - 1);
  return {
    a,
    e,
    tief: p / (1 + e) - ERDE,
    hoch: e < 1 ? p / (1 - e) - ERDE : Infinity,
    w: -wahr,
    umlauf: e < 1 ? 2 * Math.PI * Math.sqrt(a ** 3 / MU) : Infinity,
  };
}
/** Punkte der freien Bahn ab dem Ort, bis sie den Boden trifft, sich schließt oder zu weit fort ist */
export function verlauf(r: number, vr: number, vt: number, weit = 60 * ERDE, n = 240): [number, number][] {
  const b = bahn(r, vr, vt),
    p = (r * vt) ** 2 / MU,
    start = -b.w,
    o: [number, number][] = [];
  // Trifft die Bahn den Boden, werden die Punkte bis dorthin gleichmäßig verteilt
  const auf =
      b.tief < 0
        ? 2 * Math.PI - Math.acos(Math.max(-1, Math.min(1, (p / ERDE - 1) / b.e))) - start
        : Infinity,
    bis = Math.min(2 * Math.PI, ((auf + 4 * Math.PI) % (2 * Math.PI)) * 1.0001 || 2 * Math.PI);
  for (let i = 0; i <= n; i++) {
    const f = (i / n) * bis,
      k = 1 + b.e * Math.cos(start + f);
    if (k <= 0.0005) break;
    const q = p / k;
    if (q > weit) break;
    if (q < ERDE && i) {
      o.push([f, ERDE]);
      break;
    }
    o.push([f, q]);
  }
  return o;
}
export const kreistempo = (hoehe: number): number => Math.sqrt(MU / (ERDE + hoehe));
export const fluchttempo = (hoehe: number): number => Math.SQRT2 * kreistempo(hoehe);

// ---------------------------------------------------------------- Newtons Kanone

/** Newtons sehr hoher Berg */
export const BERG = 500;
export interface Wurf {
  v: number;
  bahn: Bahn;
  ende: 'boden' | 'umlauf' | 'fort';
  /** Strecke am Boden bis zum Aufschlag */
  weite: number;
  weg: [number, number][];
}
export function wirf(v: number): Wurf {
  const r = ERDE + BERG,
    b = bahn(r, 0, Math.max(v, 0.01)),
    weg = verlauf(r, 0, Math.max(v, 0.01), 60 * ERDE, 480),
    z = weg[weg.length - 1]!;
  const ende = b.e >= 1 ? 'fort' : b.tief < 0 ? 'boden' : 'umlauf';
  return { v, bahn: b, ende, weite: ende === 'boden' ? z[0] * ERDE : 0, weg };
}

// ---------------------------------------------------------------- Rakete

export const STARTMASSE = 270;
/** Anteil von Tank, Triebwerk und Hülle an der Masse einer Stufe */
export const LEER = 0.08;
const STRAHL_BODEN = 2.45,
  STRAHL_OBEN = 3.0;
const TEILUNG: Record<number, number[]> = { 1: [1], 2: [0.8, 0.2], 3: [0.75, 0.2, 0.05] };
/** Schub beim Zünden im Verhältnis zum Gewicht */
const SCHUB = [1.5, 1.25, 1.0];

export interface Stufe {
  leer: number;
  sprit: number;
  voll: number;
  /** Kilonewton im Vakuum */
  schub: number;
}
export function baue(stufen: number, nutzlast: number): Stufe[] {
  const m = TEILUNG[stufen]!.map((t) => t * STARTMASSE);
  return m.map((x, i) => {
    const ueber = m.slice(i).reduce((a, b) => a + b, 0) + nutzlast;
    return {
      leer: x * LEER,
      sprit: x * (1 - LEER),
      voll: x * (1 - LEER),
      schub: SCHUB[i]! * ueber * 9.80665,
    };
  });
}
/** Tempo, das der Treibstoff im leeren Raum brächte (Ziolkowski) */
export function tempovorrat(stufen: Stufe[], nutzlast: number): number {
  let v = 0;
  stufen.forEach((s, i) => {
    const rest = stufen.slice(i + 1).reduce((a, x) => a + x.leer + x.sprit, nutzlast);
    v += STRAHL_OBEN * Math.log((rest + s.leer + s.sprit) / (rest + s.leer));
  });
  return v;
}
export interface Huelle {
  winkel: number;
  r: number;
  vr: number;
  vt: number;
}
export class Flug {
  zeit = 0;
  /** Winkel am Erdmittelpunkt seit dem Start, Abstand vom Mittelpunkt, Steig- und Seitwärtstempo */
  winkel = 0;
  r = ERDE;
  vr = 0;
  vt = 0;
  stufe = 0;
  an = true;
  /** Neigung des Schubs gegen die Senkrechte in Grad */
  neigung = 0;
  hoechste = 0;
  stand: 'flug' | 'umlauf' | 'boden' = 'flug';
  readonly stufen: Stufe[];
  readonly nutzlast: number;
  /** abgeworfene Stufen, sie fallen weiter */
  readonly huellen: Huelle[] = [];
  readonly spur: [number, number][] = [[0, ERDE]];
  constructor(stufen: number, nutzlast: number) {
    this.stufen = baue(stufen, nutzlast);
    this.nutzlast = nutzlast;
  }
  get hoehe(): number {
    return this.r - ERDE;
  }
  get masse(): number {
    return this.stufen.slice(this.stufe).reduce((a, s) => a + s.leer + s.sprit, this.nutzlast);
  }
  get treibstoff(): number {
    return this.stufen.reduce((a, s) => a + s.sprit, 0);
  }
  get bahn(): Bahn {
    return bahn(this.r, this.vr, Math.max(this.vt, 1e-4));
  }
  /** Schubbeschleunigung in km/s² */
  get schub(): number {
    const s = this.stufen[this.stufe];
    if (!this.an || !s || s.sprit <= 0) return 0;
    const luft = Math.exp(-this.hoehe / 7.2);
    return (s.schub * (1 - luft * (1 - STRAHL_BODEN / STRAHL_OBEN))) / this.masse / 1000;
  }
  schritt(dt: number): void {
    if (this.stand === 'boden') return;
    this.zeit += dt;
    const s = this.stufen[this.stufe],
      a = this.schub;
    if (s && a > 0) {
      s.sprit = Math.max(0, s.sprit - (s.schub / STRAHL_OBEN / 1000) * dt);
      if (s.sprit <= 0) {
        if (this.stufe < this.stufen.length - 1) {
          this.huellen.push({ winkel: this.winkel, r: this.r, vr: this.vr - 0.01, vt: this.vt });
          this.stufe++;
        } else this.an = false;
      }
    }
    const v = Math.hypot(this.vr, this.vt),
      dichte = 1.225 * Math.exp(-Math.max(0, this.hoehe) / 7.2);
    // Luftwiderstand mit cw·A = 6 m²; Tempo in m/s, Masse in kg, Ergebnis in km/s²
    const brems = this.hoehe < 140 ? (0.5 * dichte * (v * 1000) ** 2 * 6) / (this.masse * 1000) / 1000 : 0;
    const w = (this.neigung * Math.PI) / 180,
      ex = v > 1e-6 ? this.vr / v : 0,
      ey = v > 1e-6 ? this.vt / v : 0;
    const ar = a * Math.cos(w) - brems * ex - MU / this.r ** 2 + this.vt ** 2 / this.r,
      at = a * Math.sin(w) - brems * ey - (this.vr * this.vt) / this.r;
    this.vr += ar * dt;
    this.vt += at * dt;
    this.r += this.vr * dt;
    this.winkel += (this.vt / this.r) * dt;
    if (this.r < ERDE) {
      if (this.zeit < 3) {
        this.r = ERDE;
        this.vr = Math.max(0, this.vr);
      } else {
        this.r = ERDE;
        this.stand = 'boden';
        this.an = false;
      }
    }
    this.hoechste = Math.max(this.hoechste, this.hoehe);
    for (const h of this.huellen) {
      if (h.r <= ERDE) continue;
      const q = 0.5 * 1.225 * Math.exp(-(h.r - ERDE) / 7.2) * Math.hypot(h.vr, h.vt) * 2;
      h.vr += (-MU / h.r ** 2 + h.vt ** 2 / h.r - h.vr * q) * dt;
      h.vt += (-(h.vr * h.vt) / h.r - h.vt * q) * dt;
      h.r += h.vr * dt;
      h.winkel += (h.vt / h.r) * dt;
    }
    if (this.stand === 'flug') {
      const tief = this.bahn.tief;
      if (tief >= 180 || (!this.an && tief >= 120)) {
        this.an = false;
        this.stand = 'umlauf';
      }
    }
    const l = this.spur[this.spur.length - 1]!;
    if (
      Math.hypot((this.winkel - l[0]) * ERDE, this.r - l[1]) > 0.05 + this.hoehe * 0.03 &&
      this.spur.length < 1200
    )
      this.spur.push([this.winkel, this.r]);
  }
  /** Neigung, die ein einfacher Autopilot jetzt wählen würde */
  empfehlung(): number {
    const h = this.hoehe;
    if (h < 0.6) return 0;
    const frueh = 78 * klemme((h - 0.6) / 75, 0, 1) ** 0.5;
    if (h < 75) return frueh;
    // Oben: gerade so viel Schub nach oben, dass die Rakete bei gut 200 Kilometern ausschwebt
    const a = this.schub;
    if (a <= 0) return 90;
    const soll = klemme((205 - h) / 70, -0.4, 1.5),
      fehlt = MU / this.r ** 2 - this.vt ** 2 / this.r + (soll - this.vr) / 18;
    return klemme(90 - (Math.asin(klemme(fehlt / a, -0.5, 0.95)) * 180) / Math.PI, 25, 105);
  }
}
