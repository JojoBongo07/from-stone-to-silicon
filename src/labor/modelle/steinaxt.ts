/**
 * Ein Beil schlägt eine Kerbe. Der Stiel ist ein Hebel, die Schneide ein Keil, und der Stoff
 * bestimmt, wie schlank dieser Keil sein darf. Alle Größen in SI, Eindringtiefen in Millimetern.
 */
export type Klingenstoff = 'feuerstein' | 'basalt' | 'jadeit' | 'kupfer' | 'bronze' | 'stahl';
export interface Klinge {
  name: string;
  /** Masse des Kopfes in Kilogramm, wie bei erhaltenen Stücken üblich */
  masse: number;
  /** Seitenspannung an der Schneide in MPa, die sie auf Dauer trägt */
  traegt: number;
  /** Streuung der Festigkeit: Stein bricht mal früher, mal später, Metall fast immer gleich */
  streuung: number;
  /** Rundung einer frischen Schneide in Millimetern */
  rundung: number;
  /** Abnutzung je Schlag */
  abnutzung: number;
  stein: boolean;
  /** Minuten zum Nachschleifen */
  schleifen: number;
}
export const KLINGEN: Record<Klingenstoff, Klinge> = {
  feuerstein: {
    name: 'Feuerstein',
    masse: 0.5,
    traegt: 66,
    streuung: 6,
    rundung: 0.14,
    abnutzung: 0.0004,
    stein: true,
    schleifen: 60,
  },
  basalt: {
    name: 'Basalt',
    masse: 0.5,
    traegt: 57,
    streuung: 7,
    rundung: 0.2,
    abnutzung: 0.0009,
    stein: true,
    schleifen: 40,
  },
  jadeit: {
    name: 'Jadeit',
    masse: 0.5,
    traegt: 126,
    streuung: 8,
    rundung: 0.17,
    abnutzung: 0.0004,
    stein: true,
    schleifen: 90,
  },
  kupfer: {
    name: 'Kupfer',
    masse: 0.35,
    traegt: 300,
    streuung: 14,
    rundung: 0.07,
    abnutzung: 0.012,
    stein: false,
    schleifen: 8,
  },
  bronze: {
    name: 'Bronze',
    masse: 0.6,
    traegt: 600,
    streuung: 14,
    rundung: 0.05,
    abnutzung: 0.003,
    stein: false,
    schleifen: 6,
  },
  stahl: {
    name: 'Stahl',
    masse: 0.7,
    traegt: 1300,
    streuung: 14,
    rundung: 0.04,
    abnutzung: 0.0008,
    stein: false,
    schleifen: 5,
  },
};
/** Eine nur geschlagene Schneide trägt feine Risse, an denen der Bruch beginnt */
export const ROH = 0.55;
export const DRUCK = 25,
  REIBUNG = 0.3,
  BREITE = 0.05;
/** Bis zu dieser Tiefe federn die Fasern nur zurück */
export const FEDERT = 1.2;

export interface Beil {
  stoff: Klingenstoff;
  geschliffen: boolean;
  /** ganzer Schneidenwinkel in Grad */
  winkel: number;
  /** Stiellänge in Metern, 0 = Klinge in der Hand */
  stiel: number;
  /** Zwischenstück aus Geweih */
  futter: boolean;
}
export interface Schwung {
  /** Geschwindigkeit der Schneide */
  v: number;
  energie: number;
  /** Anteil der Schläge, die in der Kerbe landen */
  treffer: number;
  /** Schläge je Minute */
  takt: number;
}
const ARM = 0.62;
/** Der Arm dreht mit begrenzter Kraft und begrenztem Tempo; ein Stiel macht aus derselben Drehung mehr Weg */
export function schwung(stiel: number, masse: number): Schwung {
  const R = ARM + stiel,
    J = 0.45 + masse * R * R + 0.55 * stiel * (ARM + stiel / 2) ** 2;
  let w = 0,
    phi = 0;
  const dt = 0.002;
  while (phi < 2.3 && w < 14) {
    w += (dt * 62 * (1 - w / 14.5)) / J;
    phi += w * dt;
    if (w > 13.9) break;
  }
  const v = w * R * (stiel < 0.05 ? 0.89 : 1);
  return {
    v,
    energie: 0.5 * masse * v * v,
    treffer: Math.exp(-((stiel / 1.15) ** 4)),
    takt: 44 - 14 * stiel,
  };
}
const bogen = (grad: number): number => (grad * Math.PI) / 180;
/** Eindringtiefe in Millimetern: Fasern trennen, Holz zur Seite drücken, Reibung überwinden */
export function tiefe(energie: number, winkel: number, rundung: number): number {
  const a = DRUCK * 1e6 * BREITE * (Math.tan(bogen(winkel / 2)) + REIBUNG),
    b = (30e3 + DRUCK * 1e6 * 2 * rundung * 1e-3) * BREITE;
  return ((-b + Math.sqrt(b * b + 4 * a * energie)) / (2 * a)) * 1000;
}
/** Biegespannung an der Schneide in MPa: Je schlanker der Keil, desto dünner das Material an der Spitze */
export const spannung = (winkel: number): number => (0.75 * DRUCK) / Math.tan(bogen(winkel / 2)) ** 2;
export const tragkraft = (b: Beil): number =>
  KLINGEN[b.stoff].traegt * (KLINGEN[b.stoff].stein && !b.geschliffen ? ROH : 1);
/** Aussicht, dass die Schneide bei einem Schlag nachgibt (Weibull) */
export function bruchgefahr(b: Beil, energie: number): number {
  const m = KLINGEN[b.stoff].streuung,
    x = (spannung(b.winkel) * Math.min(1.35, (energie / 33) ** 0.4) * (b.futter ? 0.94 : 1)) / tragkraft(b);
  return 1 - Math.exp(-0.0011 * x ** m);
}
/** Kleinster Winkel, den die Schneide im Mittel ein paar Hundert Schläge lang aushält */
export function grenzwinkel(b: Beil): number {
  return (2 * Math.atan(Math.sqrt((0.75 * DRUCK) / tragkraft(b))) * 180) / Math.PI;
}
/** Seitendruck auf jede Wange je Newton Schlagkraft */
export const keilkraft = (winkel: number): number =>
  1 / (2 * (Math.sin(bogen(winkel / 2)) + REIBUNG * Math.cos(bogen(winkel / 2))));
/** Holz je treffendem Schlag in Kubikzentimetern */
export const span = (mm: number): number => 0.62 * Math.max(0, mm - FEDERT) ** 2;

// -------------------------------------------------------------- Stamm

export const NT = 84,
  NY = 66;
export interface Treffer {
  /** Winkel am Umfang und Höhe über der Kerbmitte */
  t: number;
  y: number;
  /** Abstand der Schneide von der Stammachse nach dem Schlag */
  r: number;
  cm3: number;
  daneben: boolean;
}
/**
 * Stamm als Höhenfeld: Abstand der Oberfläche von der Achse für jede Richtung und Höhe.
 * Stumpfe Keile brauchen eine weite Kerbe rundum, schlanke kommen mit zwei schmalen aus.
 */
export class Stamm {
  readonly R: number;
  readonly H: number;
  readonly r: Float32Array;
  readonly ziel: Float32Array;
  readonly voll: number;
  weg = 0;
  schlaege = 0;
  readonly durchmesser: number;
  readonly rundum: boolean;
  constructor(durchmesser: number, rundum: boolean) {
    this.durchmesser = durchmesser;
    this.rundum = rundum;
    const R = (this.R = durchmesser / 2);
    this.H = R * 1.5 + 0.02;
    this.r = new Float32Array(NT * NY).fill(R);
    this.ziel = new Float32Array(NT * NY);
    let summe = 0;
    for (let j = 0; j < NY; j++) {
      const y = this.hoehe(j);
      for (let i = 0; i < NT; i++) {
        const c = Math.cos(this.winkel(i));
        let z = R;
        if (rundum) z = Math.min(R, R * (0.2 + (0.8 * Math.abs(y)) / (R * 1.22)));
        else if (c > 0.02) z = Math.min(R, (R * 0.02 + (y > 0 ? y * 0.8 : -y * 2.4)) / c);
        else if (c < -0.02)
          z = Math.min(R, (R * 0.16 + (y > 0.06 * R ? (y - 0.06 * R) * 0.9 : (0.06 * R - y) * 2.4)) / -c);
        this.ziel[j * NT + i] = z;
        summe += (R * R - z * z) / 2;
      }
    }
    this.voll = summe * this.zelle;
  }
  /** Raumwinkel mal Höhe einer Zelle */
  get zelle(): number {
    return ((2 * Math.PI) / NT) * ((2 * this.H) / (NY - 1));
  }
  winkel = (i: number): number => (i / NT) * Math.PI * 2;
  hoehe = (j: number): number => (j / (NY - 1) - 0.5) * 2 * this.H;
  get fortschritt(): number {
    return Math.min(1, this.weg / (this.voll * 0.9));
  }
  /** Anteil, der auf einer Seite schon aus der Kerbe ist */
  seite(vorn: boolean): number {
    let voll = 0,
      rest = 0;
    for (let k = 0; k < this.r.length; k++) {
      if (Math.cos(this.winkel(k % NT)) > 0 !== vorn) continue;
      const z = this.ziel[k]! ** 2;
      voll += this.R * this.R - z;
      rest += this.r[k]! ** 2 - z;
    }
    return 1 - rest / voll;
  }
  get gefallen(): boolean {
    return this.fortschritt >= 1;
  }
  /** `front`: Richtung, aus der gerade geschlagen wird */
  schlag(cm3: number, mm: number, trifft: boolean, z: () => number, front: number): Treffer {
    this.schlaege++;
    const { R, H } = this;
    if (!trifft) {
      const t = front + (z() - 0.5) * 0.7,
        y = (z() < 0.5 ? -1 : 1) * H * (1.02 + z() * 0.1);
      return { t, y, r: R, cm3: 0, daneben: true };
    }
    // Stelle mit dem meisten Holz vor dem Ziel, in Reichweite der Schneide
    let best = -1,
      bi = 0,
      bj = 0;
    for (let n = 0; n < 90; n++) {
      const t = front + (z() + z() - 1) * (this.rundum ? 0.8 : 1.15),
        i = ((Math.round((t / (Math.PI * 2)) * NT) % NT) + NT) % NT,
        j = 1 + Math.floor(z() * (NY - 2)),
        k = j * NT + i;
      const d = (this.r[k]! - this.ziel[k]!) * (0.75 + 0.25 * z());
      if (d > best) [best, bi, bj] = [d, i, j];
    }
    const t0 = this.winkel(bi),
      y0 = this.hoehe(bj),
      ab = this.r[bj * NT + bi]!;
    const ha = (BREITE / 2 / Math.max(ab, R * 0.35)) * 1.1,
      hy = Math.min(R * 0.5, 0.006 + mm * 0.0028);
    // Spandicke so, dass das Volumen stimmt
    const dick = Math.min(R * 0.4, (cm3 * 1e-6) / (BREITE * 2 * hy * 0.52));
    const boden = Math.max(0, ab - dick);
    let weg = 0;
    const di = Math.ceil((ha / (Math.PI * 2)) * NT),
      dj = Math.ceil((hy / (2 * H)) * (NY - 1));
    for (let b = -dj; b <= dj; b++) {
      const j = bj + b;
      if (j < 0 || j >= NY) continue;
      const u = (this.hoehe(j) - y0) / hy;
      for (let a = -di; a <= di; a++) {
        const i = (((bi + a) % NT) + NT) % NT,
          w = (a * Math.PI * 2) / NT / ha;
        if (Math.abs(w) > 1 || Math.abs(u) > 1) continue;
        const k = j * NT + i,
          alt = this.r[k]!;
        // ebene Schnittfläche, zu den Rändern hin auslaufend
        const neu = Math.max(
          this.ziel[k]!,
          Math.min(alt, boden + dick * (0.95 * Math.abs(u) ** 1.4 + 0.55 * w * w)),
        );
        if (neu < alt) {
          weg += ((alt * alt - neu * neu) / 2) * this.zelle;
          this.r[k] = neu;
        }
      }
    }
    this.weg += weg;
    return { t: t0, y: y0, r: boden, cm3: weg * 1e6, daneben: false };
  }
}
/** Schlank genug, um mit zwei schmalen Kerben auszukommen? */
export const brauchtRundum = (winkel: number): boolean => winkel > 38;
/** Rundum wandert man um den Stamm, sonst wechselt man nach der halben Arbeit die Seite */
const naechsteSeite = (s: Stamm, front: number): number =>
  s.rundum ? front + 0.05 : front || (s.schlaege % 4 === 0 && s.seite(true) > 0.86) ? Math.PI : 0;
/** So stumpf darf eine Schneide werden, bis man sie von selbst nachschleift */
const STUMPF = 0.6;

export interface Schlagbild extends Treffer {
  mm: number;
  /** Schneide in diesem Schlag ausgebrochen oder verbogen */
  gibtNach: boolean;
}
/** Ein Stamm und ein Beil: zählt Schläge, Arbeitszeit und verbrauchte Schneiden */
export class Versuch {
  readonly beil: Beil;
  readonly stamm: Stamm;
  readonly schwung: Schwung;
  readonly zufall: () => number;
  rundung: number;
  minuten = 0;
  geschliffen = 0;
  /** Schläge seit dem letzten Schliff */
  heil = 0;
  kaputt = false;
  front = 0;
  constructor(beil: Beil, durchmesser: number, zufall: () => number) {
    this.beil = beil;
    this.zufall = zufall;
    this.stamm = new Stamm(durchmesser, brauchtRundum(beil.winkel));
    this.schwung = schwung(beil.stiel, KLINGEN[beil.stoff].masse);
    this.rundung = KLINGEN[beil.stoff].rundung;
  }
  get mm(): number {
    return tiefe(this.schwung.energie, this.beil.winkel, this.rundung);
  }
  get stumpf(): boolean {
    return this.rundung > KLINGEN[this.beil.stoff].rundung + STUMPF;
  }
  schlag(): Schlagbild {
    const { stamm, zufall: z } = this,
      mm = this.mm;
    const t = stamm.schlag(span(mm), mm, z() < this.schwung.treffer, z, this.front);
    this.front = naechsteSeite(stamm, this.front);
    this.rundung += KLINGEN[this.beil.stoff].abnutzung;
    this.minuten += 1 / this.schwung.takt;
    const gibtNach = z() < bruchgefahr(this.beil, this.schwung.energie);
    if (gibtNach) this.kaputt = true;
    else this.heil++;
    return { ...t, mm, gibtNach };
  }
  schleife(): void {
    const k = KLINGEN[this.beil.stoff];
    this.minuten += k.schleifen;
    this.geschliffen++;
    this.rundung = k.rundung;
    this.heil = 0;
    this.kaputt = false;
  }
}
/** Fällt einen Stamm ohne Darstellung, für Vergleiche und Tests */
export function faelle(
  b: Beil,
  durchmesser: number,
  z: () => number,
  hoechstens = 6000,
): { schlaege: number; minuten: number; geschliffen: number; gefaellt: boolean } {
  const v = new Versuch(b, durchmesser, z);
  while (!v.stamm.gefallen && v.stamm.schlaege < hoechstens) {
    v.schlag();
    if (v.kaputt || v.stumpf) v.schleife();
  }
  return {
    schlaege: v.stamm.schlaege,
    minuten: v.minuten,
    geschliffen: v.geschliffen,
    gefaellt: v.stamm.gefallen,
  };
}
