import { CATEGORIES, type CategoryId, type EpochId } from '../../content/vocab.ts';
import type { Edge, TechCore } from '../../content/types.ts';

/**
 * Anordnung des Technologiebaums. Waagerecht läuft die Zeit, aber so gedehnt, dass dichte
 * Epochen mehr Platz bekommen; senkrecht liegen Bahnen für die Sachbereiche. Innerhalb einer
 * Bahn sucht sich jeder Knoten die freie Reihe, die seinen Vorläufern am nächsten liegt.
 * Reine Rechnung ohne DOM, damit sie sich mit tausenden Knoten testen lässt.
 */
export const KB = 196;
export const KH = 54;
const LUECKE_X = 26;
const REIHE = KH + 14;
const BAHN_LUFT = 40;

export interface Knoten {
  id: string;
  /** linke obere Ecke */
  x: number;
  y: number;
  bahn: number;
  reihe: number;
  gewicht: 1 | 2 | 3;
}
export interface Bahn {
  kategorie: CategoryId;
  y: number;
  h: number;
}
export interface Abschnitt {
  epoche: EpochId;
  x0: number;
  x1: number;
}
export interface Anordnung {
  knoten: Knoten[];
  nach: Map<string, Knoten>;
  bahnen: Bahn[];
  epochen: Abschnitt[];
  breite: number;
  hoehe: number;
}

/** Gewünschtes Verhältnis von Breite zu Höhe: So füllt die Übersicht einen Bildschirm */
const VERHAELTNIS = 2.05;

/**
 * Probiert mehrere Dichten und nimmt die, deren Umriss dem Wunschverhältnis am nächsten kommt.
 * Dichter gepackt heißt: weniger Breite je Epoche, dafür mehr Reihen in jeder Bahn.
 */
export function ordne(
  techs: readonly TechCore[],
  kanten: readonly Edge[],
  epochen: readonly EpochId[],
  opt: { dichte?: number } = {},
): Anordnung {
  if (opt.dichte !== undefined) return ordneMit(opt.dichte, techs, kanten, epochen);
  let best: Anordnung | null = null,
    abstand = Infinity;
  for (const dichte of [0.36, 0.25, 0.18, 0.13, 0.09, 0.06]) {
    const a = ordneMit(dichte, techs, kanten, epochen);
    const d = Math.abs(Math.log(a.breite / Math.max(a.hoehe, 1) / VERHAELTNIS));
    if (d < abstand) {
      abstand = d;
      best = a;
    } else break;
  }
  return best!;
}

function ordneMit(
  dichte: number,
  techs: readonly TechCore[],
  kanten: readonly Edge[],
  epochen: readonly EpochId[],
): Anordnung {
  const vorhanden = new Set(techs.map((t) => t.id));
  const eltern = new Map<string, { id: string; hart: boolean }[]>();
  for (const k of kanten) {
    if (k.typ === 'parallel' || !vorhanden.has(k.a) || !vorhanden.has(k.b)) continue;
    const e = { id: k.a, hart: k.typ === 'technisch' };
    const l = eltern.get(k.b);
    if (l) l.push(e);
    else eltern.set(k.b, [e]);
  }
  const sortiert = [...techs].sort((a, b) => a.jahr - b.jahr || (a.id < b.id ? -1 : 1));
  const x = new Map<string, number>();
  const abschnitte: Abschnitt[] = [];
  let cursor = 0;

  for (const ep of epochen) {
    const l = sortiert.filter((t) => t.epoche === ep);
    if (!l.length) continue;
    const start = cursor;
    const spanne = Math.max(KB * 1.15, l.length * KB * dichte);
    const j0 = l[0]!.jahr,
      j1 = l[l.length - 1]!.jahr;
    let ende = start + spanne;
    // Innerhalb einer Epoche bleibt die Zeitfolge lesbar: Jüngeres steht nie links von Älterem
    let vorher = start,
      jahrVorher = -Infinity,
      reihe = start;
    l.forEach((t, i) => {
      const rang = l.length > 1 ? i / (l.length - 1) : 0;
      const zeit = j1 > j0 ? (t.jahr - j0) / (j1 - j0) : rang;
      let px = start + (rang * 0.72 + zeit * 0.28) * Math.max(0, spanne - KB);
      for (const e of eltern.get(t.id) ?? []) {
        const v = x.get(e.id);
        // Technische Voraussetzungen stehen vollständig links, Einflüsse mindestens ein Stück
        if (v !== undefined) px = Math.max(px, v + (e.hart ? KB * 0.62 : KB * 0.3));
      }
      if (t.jahr > jahrVorher) {
        reihe = vorher;
        jahrVorher = t.jahr;
      }
      px = Math.max(px, reihe);
      vorher = Math.max(vorher, px);
      x.set(t.id, px);
      ende = Math.max(ende, px + KB);
    });
    ende += LUECKE_X;
    abschnitte.push({ epoche: ep, x0: start, x1: ende });
    cursor = ende;
  }

  const reiheVon = new Map<string, number>();
  const bahnVon = new Map<string, number>(techs.map((t) => [t.id, CATEGORIES.indexOf(t.kategorie)]));
  const reihen: number[] = [];
  CATEGORIES.forEach((k, b) => {
    const l = sortiert.filter((t) => t.kategorie === k).sort((p, q) => x.get(p.id)! - x.get(q.id)!);
    const frei: number[] = [];
    for (const t of l) {
      const px = x.get(t.id)!;
      // Wunschreihe aus der eigenen Bahn; Vorläufer in anderen Bahnen ziehen an den Rand
      let wunsch = 0,
        n = 0;
      for (const e of eltern.get(t.id) ?? []) {
        const eb = bahnVon.get(e.id)!;
        if (eb === b) wunsch += reiheVon.get(e.id) ?? 0;
        else wunsch += eb < b ? 0 : Math.max(frei.length - 1, 0);
        n++;
      }
      wunsch = n ? wunsch / n : 0;
      let best = -1,
        guete = Infinity;
      for (let r = 0; r < frei.length; r++) {
        if (frei[r]! > px) continue;
        const g = Math.abs(r - wunsch) + (px - frei[r]!) * 0.00002;
        if (g < guete) {
          guete = g;
          best = r;
        }
      }
      if (best < 0) {
        best = frei.length;
        frei.push(0);
      }
      frei[best] = px + KB + LUECKE_X;
      reiheVon.set(t.id, best);
    }
    reihen[b] = frei.length;
  });

  const bahnen: Bahn[] = [];
  const bahnIndex: number[] = [];
  let y = 0;
  CATEGORIES.forEach((kategorie, b) => {
    const n = reihen[b]!;
    if (!n) return;
    bahnIndex[b] = bahnen.length;
    const h = n * REIHE + BAHN_LUFT;
    bahnen.push({ kategorie, y, h });
    y += h;
  });
  const knoten = sortiert.map((t): Knoten => {
    const b = bahnIndex[bahnVon.get(t.id)!]!;
    const r = reiheVon.get(t.id)!;
    return {
      id: t.id,
      x: x.get(t.id)!,
      y: bahnen[b]!.y + BAHN_LUFT / 2 + r * REIHE + 7,
      bahn: b,
      reihe: r,
      gewicht: t.gewicht,
    };
  });
  return {
    knoten,
    nach: new Map(knoten.map((k) => [k.id, k])),
    bahnen,
    epochen: abschnitte,
    breite: cursor,
    hoehe: y,
  };
}

/** Kontrollpunkte der Kante von k zu z: [x0,y0, x1,y1, x2,y2, x3,y3] */
export function kurve(
  k: { x: number; y: number },
  z: { x: number; y: number },
): [number, number, number, number, number, number, number, number] {
  const y0 = k.y + KH / 2,
    y1 = z.y + KH / 2;
  if (z.x >= k.x + KB + 8) {
    const x0 = k.x + KB,
      x1 = z.x;
    const d = Math.min(Math.max((x1 - x0) * 0.45, 26), 320);
    return [x0, y0, x0 + d, y0, x1 - d, y1, x1, y1];
  }
  // Überlappung in der Zeit: von der Unter- oder Oberkante zur linken Seite
  const runter = y1 > y0;
  const x0 = Math.min(k.x + KB * 0.5, Math.max(k.x + 14, z.x - 18));
  const s = runter ? k.y + KH : k.y;
  const d = Math.min(Math.abs(y1 - s) * 0.7 + 8, 140);
  return [x0, s, x0, s + (runter ? d : -d), z.x - 26, y1, z.x, y1];
}

export function kurvenpunkt(c: readonly number[], t: number): [number, number] {
  const u = 1 - t,
    a = u * u * u,
    b = 3 * u * u * t,
    d = 3 * u * t * t,
    e = t * t * t;
  return [a * c[0]! + b * c[2]! + d * c[4]! + e * c[6]!, a * c[1]! + b * c[3]! + d * c[5]! + e * c[7]!];
}
