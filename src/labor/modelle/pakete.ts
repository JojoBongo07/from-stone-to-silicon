/**
 * Paketvermittlung auf der Karte des ARPANET vom Dezember 1970 (Heart u. a. 1978).
 *
 * Kein Knoten kennt die ganze Karte. Jeder fragt reihum seine Nachbarn, wie weit es von ihnen aus
 * zu jedem Ziel ist, und schickt ein Paket dorthin, wo Schlange plus Restweg am kürzesten sind.
 * Der Absender eines Abschnitts behält eine Kopie, bis der nächste Knoten den Empfang bestätigt.
 * Zum Vergleich gibt es die Telefonverbindung: ein Weg, für die ganze Dauer belegt.
 */
import { zufall } from '../../core/zufall.ts';

export interface Knoten {
  id: string;
  name: string;
  /** Lage auf einer Karte von 100 × 72; die Ballungen im Westen und Osten sind auseinandergezogen */
  x: number;
  y: number;
}
export const KNOTEN: Knoten[] = [
  { id: 'sri', name: 'SRI', x: 11, y: 20 },
  { id: 'stanford', name: 'Stanford', x: 27, y: 32 },
  { id: 'ucsb', name: 'UCSB', x: 7, y: 43 },
  { id: 'ucla', name: 'UCLA', x: 22, y: 50 },
  { id: 'rand', name: 'RAND', x: 14, y: 65 },
  { id: 'sdc', name: 'SDC', x: 36, y: 57 },
  { id: 'utah', name: 'Utah', x: 43, y: 21 },
  { id: 'case', name: 'Case', x: 66, y: 33 },
  { id: 'carnegie', name: 'Carnegie', x: 67, y: 56 },
  { id: 'lincoln', name: 'Lincoln', x: 77, y: 9 },
  { id: 'mit', name: 'MIT', x: 92, y: 19 },
  { id: 'bbn', name: 'BBN', x: 84, y: 39 },
  { id: 'harvard', name: 'Harvard', x: 91, y: 57 },
];
const n = (id: string): number => KNOTEN.findIndex((k) => k.id === id);
export const LEITUNGEN: readonly (readonly [number, number])[] = (
  [
    ['sri', 'utah'],
    ['sri', 'stanford'],
    ['sri', 'ucla'],
    ['sri', 'ucsb'],
    ['stanford', 'ucla'],
    ['ucsb', 'ucla'],
    ['ucla', 'rand'],
    ['rand', 'sdc'],
    ['sdc', 'utah'],
    ['utah', 'mit'],
    ['rand', 'bbn'],
    ['case', 'lincoln'],
    ['case', 'carnegie'],
    ['carnegie', 'harvard'],
    ['lincoln', 'mit'],
    ['mit', 'bbn'],
    ['bbn', 'harvard'],
  ] as const
).map(([a, b]) => [n(a), n(b)] as const);

/** Zeichen, die jedes Paket zusätzlich trägt: Absender, Ziel, Nummer, Prüfsumme */
export const KOPF = 4;
/** Zeichen je Sekunde auf einer Leitung, stark verlangsamt */
export const RATE = 12;
/** So oft tauschen Nachbarn ihre Tabellen aus */
export const TAKT = 0.6;
/** Bleibt die Bestätigung so lange aus, wird die Kopie geschickt */
export const WARTE = 0.6;
/** Kosten, die ein wartendes Paket in der Schlange verursacht, gemessen in Abschnitten */
const SCHLANGE = 0.5;
const WEIT = 24;

export type Ort =
  | { art: 'knoten'; k: number; i: number | null; seit: number }
  | { art: 'leitung'; i: number; von: number; s: number; dauer: number; bruch: number | null }
  | { art: 'kopie'; k: number; i: number; bis: number }
  | { art: 'ziel'; zeit: number };
export interface Paket {
  nr: number;
  text: string;
  /** Stelle des ersten Zeichens in der Nachricht */
  ab: number;
  weg: number[];
  ort: Ort;
}
export interface Nachricht {
  art: 'pakete';
  text: string;
  von: number;
  nach: number;
  start: number;
  ende: number | null;
  pakete: Paket[];
  /** Pakete, die auf einem Abschnitt verloren gingen und neu geschickt wurden */
  verluste: number;
  /** gekappte Leitungen, auf oder vor denen gerade Pakete dieser Nachricht waren */
  kappungen: Set<number>;
}
export interface Gespraech {
  art: 'leitung';
  text: string;
  von: number;
  nach: number;
  start: number;
  /** Knoten und Leitungen des belegten Weges; leer, wenn keiner frei war */
  weg: number[];
  kanten: number[];
  offen: number;
  stand: 'aufbau' | 'offen' | 'getrennt' | 'fertig' | 'besetzt';
  /** Zeichen, die am Ziel ankamen; durch Rauschen verfälschte stehen als falsche Buchstaben darin */
  da: string;
  falsch: number;
  ende: number | null;
}
export const nachbar = (i: number, k: number): number =>
  LEITUNGEN[i]![0] === k ? LEITUNGEN[i]![1] : LEITUNGEN[i]![0];
export const anschluesse: readonly (readonly number[])[] = KNOTEN.map((_, k) =>
  LEITUNGEN.flatMap(([a, b], i) => (a === k || b === k ? [i] : [])),
);
export const laenge = (i: number): number => {
  const a = KNOTEN[LEITUNGEN[i]![0]]!,
    b = KNOTEN[LEITUNGEN[i]![1]]!;
  return Math.hypot(a.x - b.x, a.y - b.y);
};
/** Laufzeit auf der Leitung, unabhängig von der Länge des Pakets */
export const laufzeit = (i: number): number => 0.18 + laenge(i) * 0.005;

export class Netz {
  uhr = 0;
  readonly kaputt = new Set<number>();
  /** Wahrscheinlichkeit, dass ein Zeichen auf einem Abschnitt gestört wird */
  rauschen = 0;
  nachricht: Nachricht | Gespraech | null = null;
  /** gehoert[k][i][z]: was der Nachbar an Leitung i dem Knoten k zuletzt über sein Ziel z gesagt hat */
  private gehoert: number[][][];
  private takt = 0;
  private readonly frei: [number, number][] = LEITUNGEN.map(() => [0, 0]);
  private z: () => number;
  constructor(seed = 1) {
    this.z = zufall(seed);
    this.gehoert = KNOTEN.map(() => LEITUNGEN.map(() => KNOTEN.map(() => WEIT)));
    for (let i = 0; i < 14; i++) this.tausche();
  }

  /** Beste Entfernung von k nach z und die Leitung dorthin; `ohne` schließt eine Leitung aus */
  beste(
    k: number,
    z: number,
    ohne: number | null = null,
    mitSchlange = true,
  ): { d: number; i: number | null } {
    if (k === z) return { d: 0, i: null };
    let d = WEIT,
      i: number | null = null;
    for (const e of anschluesse[k]!) {
      if (e === ohne || this.kaputt.has(e)) continue;
      const w = 1 + this.gehoert[k]![e]![z]! + (mitSchlange ? SCHLANGE * this.schlange(k, e) : 0);
      if (w < d - 1e-9) {
        d = w;
        i = e;
      }
    }
    return { d, i };
  }
  schlange(k: number, i: number): number {
    let w = this.frei[i]![LEITUNGEN[i]![0] === k ? 0 : 1] > this.uhr ? 1 : 0;
    if (this.nachricht?.art === 'pakete')
      for (const p of this.nachricht.pakete)
        if (p.ort.art === 'knoten' && p.ort.k === k && p.ort.i === i) w++;
    return w;
  }
  /** Ein Umlauf: Alle nennen gleichzeitig ihren Nachbarn die eigenen Entfernungen */
  private tausche(): void {
    const eigen = KNOTEN.map((_, k) => KNOTEN.map((_, z) => this.beste(k, z)));
    this.gehoert = KNOTEN.map((_, k) =>
      LEITUNGEN.map(([a, b], i) => {
        if ((a !== k && b !== k) || this.kaputt.has(i)) return KNOTEN.map(() => WEIT);
        const m = nachbar(i, k);
        // Wer selbst über k geht, bietet k diesen Weg nicht an
        return KNOTEN.map((_, z) => (eigen[m]![z]!.i === i ? WEIT : eigen[m]![z]!.d));
      }),
    );
    if (this.nachricht?.art === 'pakete')
      for (const p of this.nachricht.pakete)
        if (p.ort.art === 'knoten' && p.ort.i === null) this.leite(p, p.ort.k, null);
  }

  /** Zerlegt den Text in Pakete und stellt sie beim Absender an */
  sende(text: string, groesse: number, von = n('ucla'), nach = n('mit')): Nachricht {
    const m: Nachricht = {
      art: 'pakete',
      text,
      von,
      nach,
      start: this.uhr,
      ende: null,
      pakete: [],
      verluste: 0,
      kappungen: new Set(),
    };
    this.nachricht = m;
    for (let ab = 0, nr = 1; ab < text.length; ab += groesse, nr++) {
      const p: Paket = {
        nr,
        text: text.slice(ab, ab + groesse),
        ab,
        weg: [von],
        ort: { art: 'knoten', k: von, i: null, seit: this.uhr },
      };
      m.pakete.push(p);
      this.leite(p, von, null);
    }
    return m;
  }
  private leite(p: Paket, k: number, herkunft: number | null): void {
    const z = this.nachricht!.nach;
    let { d, i } = this.beste(k, z, herkunft);
    if (d >= WEIT) ({ d, i } = this.beste(k, z));
    p.ort = {
      art: 'knoten',
      k,
      i: d >= WEIT ? null : i,
      seit: p.ort.art === 'knoten' && p.ort.k === k ? p.ort.seit : this.uhr,
    };
  }

  /** Baut wie beim Telefon einen festen Weg auf; er bleibt belegt, bis alles gesagt ist */
  rufe(text: string, von = n('ucla'), nach = n('mit')): Gespraech {
    const vor = new Map<number, number>(),
      reihe = [von];
    const da = new Set([von]);
    for (const k of reihe)
      for (const i of anschluesse[k]!) {
        const m = nachbar(i, k);
        if (this.kaputt.has(i) || da.has(m)) continue;
        da.add(m);
        vor.set(m, i);
        reihe.push(m);
      }
    const weg = [nach],
      kanten: number[] = [];
    if (da.has(nach))
      for (let k = nach; k !== von; k = weg[0]!) {
        const i = vor.get(k)!;
        kanten.unshift(i);
        weg.unshift(nachbar(i, k));
      }
    const lauf = kanten.reduce((s, i) => s + laufzeit(i), 0);
    const g: Gespraech = {
      art: 'leitung',
      text,
      von,
      nach,
      start: this.uhr,
      weg: kanten.length ? weg : [],
      kanten,
      offen: this.uhr + lauf * 2 + 0.6,
      stand: kanten.length ? 'aufbau' : 'besetzt',
      da: '',
      falsch: 0,
      ende: null,
    };
    this.nachricht = g;
    return g;
  }
  /** Zeit, die ein Zeichen vom Absender zum Ziel braucht */
  static verzug = (g: Gespraech): number => g.kanten.reduce((s, i) => s + laufzeit(i), 0);

  kappe(i: number): void {
    if (this.kaputt.has(i)) return;
    this.kaputt.add(i);
    const m = this.nachricht;
    if (!m || m.ende !== null) return;
    if (m.art === 'leitung') {
      if (m.kanten.includes(i) && (m.stand === 'aufbau' || m.stand === 'offen')) {
        m.stand = 'getrennt';
        m.ende = this.uhr;
      }
      return;
    }
    for (const p of m.pakete) {
      const o = p.ort;
      if (o.art === 'leitung' && o.i === i) {
        p.ort = { art: 'kopie', k: o.von, i, bis: this.uhr + WARTE };
        m.verluste++;
        m.kappungen.add(i);
      } else if (o.art === 'knoten' && o.i === i) {
        m.kappungen.add(i);
        this.leite(p, o.k, null);
      }
    }
  }
  flicke(i: number): void {
    this.kaputt.delete(i);
  }

  schritt(dt: number): void {
    this.uhr += dt;
    this.takt += dt;
    if (this.takt >= TAKT) {
      this.takt -= TAKT;
      this.tausche();
    }
    const m = this.nachricht;
    if (!m || m.ende !== null) return;
    if (m.art === 'leitung') return this.sprich(m);
    for (const p of m.pakete) {
      const o = p.ort;
      if (o.art === 'leitung') {
        o.s += dt / o.dauer;
        if (o.bruch !== null && o.s >= o.bruch) {
          p.ort = { art: 'kopie', k: o.von, i: o.i, bis: this.uhr + WARTE };
          m.verluste++;
        } else if (o.s >= 1) {
          const k = nachbar(o.i, o.von);
          p.weg.push(k);
          if (k === m.nach) p.ort = { art: 'ziel', zeit: this.uhr };
          else {
            p.ort = { art: 'knoten', k, i: null, seit: this.uhr };
            this.leite(p, k, o.i);
          }
        }
      } else if (o.art === 'kopie' && this.uhr >= o.bis) this.leite(p, o.k, null);
    }
    // Freie Leitungen holen sich das nächste Paket aus ihrer Schlange
    LEITUNGEN.forEach((l, i) => {
      if (!this.kaputt.has(i))
        for (const r of [0, 1] as const) {
          if (this.frei[i]![r] > this.uhr) continue;
          let erstes: Paket | null = null;
          for (const p of m.pakete)
            if (
              p.ort.art === 'knoten' &&
              p.ort.k === l[r] &&
              p.ort.i === i &&
              (!erstes || p.ort.seit < (erstes.ort as { seit: number }).seit)
            )
              erstes = p;
          if (!erstes) continue;
          const zeichen = KOPF + erstes.text.length,
            senden = zeichen / RATE;
          this.frei[i]![r] = this.uhr + senden;
          const heil = (1 - this.rauschen) ** zeichen;
          erstes.ort = {
            art: 'leitung',
            i,
            von: l[r],
            s: 0,
            dauer: senden + laufzeit(i),
            bruch: this.z() < heil ? null : 0.15 + this.z() * 0.8,
          };
        }
    });
    if (m.pakete.every((p) => p.ort.art === 'ziel')) m.ende = this.uhr;
  }
  private sprich(g: Gespraech): void {
    if (g.stand === 'aufbau' && this.uhr >= g.offen) g.stand = 'offen';
    if (g.stand !== 'offen') return;
    const soll = Math.min(g.text.length, Math.floor((this.uhr - g.offen - Netz.verzug(g)) * RATE));
    while (g.da.length < soll) {
      const c = g.text[g.da.length]!,
        gestoert = this.z() > (1 - this.rauschen) ** g.kanten.length;
      if (gestoert) g.falsch++;
      g.da += gestoert ? String.fromCharCode(97 + Math.floor(this.z() * 26)) : c;
    }
    if (g.da.length >= g.text.length) {
      g.stand = 'fertig';
      g.ende = this.uhr;
    }
  }
}

/** Verschiedene Wege, auf denen die Pakete einer Nachricht ans Ziel kamen */
export const wege = (m: Nachricht): string[] => [
  ...new Set(m.pakete.filter((p) => p.ort.art === 'ziel').map((p) => p.weg.join('-'))),
];
/** Reihenfolge, in der die Pakete ankamen */
export const ankunft = (m: Nachricht): number[] =>
  m.pakete
    .filter((p) => p.ort.art === 'ziel')
    .sort((a, b) => (a.ort as { zeit: number }).zeit - (b.ort as { zeit: number }).zeit)
    .map((p) => p.nr);

/** Mittlere Dauer einer Nachricht aus vielen Sendungen im ungestörten Netz */
export function messe(text: string, groesse: number, rauschen: number, mal = 40): number {
  let summe = 0;
  for (let s = 0; s < mal; s++) {
    const w = new Netz(s * 7 + 3);
    w.rauschen = rauschen;
    const m = w.sende(text, groesse);
    while (m.ende === null && w.uhr < 240) w.schritt(0.05);
    summe += (m.ende ?? w.uhr) - m.start;
  }
  return summe / mal;
}
